"use client";

import { useState, useEffect } from "react";

type BatchSubTab =
  | "glossary"
  | "overview"
  | "workflow"
  | "architecture"
  | "pitfalls"
  | "quiz";

interface WorkflowNode {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  kind: "start" | "process" | "decision" | "loop" | "end";
  javaApi: string;
  input: string;
  output: string;
  deepMechanism: string;
  stepCode: string;
  failureAndRecovery: string;
  productionNote: string;
  branches?: {
    condition: string;
    tone: "ok" | "warn" | "err";
    outcome: string;
  }[];
}

const NON_RESIDENT_WORKFLOW: WorkflowNode[] = [
  {
    id: "nr-1",
    step: "1",
    title: "Trigger theo lịch (Scheduler)",
    subtitle: "Cron / JP1 / Control-M / Kubernetes CronJob",
    kind: "start",
    javaApi: "java -Xmx1g -jar billing-batch.jar --businessDate=2026-12-16",
    input: "Lịch cố định (VD: 02:00 AM mỗi ngày) + tham số businessDate",
    output: "Hệ điều hành spawn tiến trình JVM mới (PID mới)",
    deepMechanism:
      "Hệ thống vận hành bên ngoài (Enterprise Job Scheduler như JP1, Control-M, Autosys hoặc Kubernetes CronJob) đóng vai trò bộ lập lịch trung tâm. Khi đến giờ hẹn (hoặc khi job tiền nhiệm kết thúc với Exit Code = 0), Scheduler tạo một tiến trình hệ điều hành hoàn toàn mới và truyền tham số nghiệp vụ (như `businessDate`, `region`) qua dòng lệnh.",
    stepCode: `# Ví dụ lệnh chạy thực tế từ Cron / JP1 / K8s CronJob:
java -Xms512m -Xmx2g \\
  -XX:+UseG1GC \\
  -jar /app/billing-batch.jar \\
  --spring.profiles.active=prod \\
  businessDate=2026-12-16`,
    failureAndRecovery:
      "Nếu Job ngày hôm trước bị treo quá 24h, Scheduler có thể khởi chạy chồng 2 tiến trình cùng lúc gây đụng độ dữ liệu. Khắc phục: luôn bật `concurrencyPolicy: Forbid` trên K8s CronJob hoặc Lock file / DB Lock ở đầu job.",
    productionNote:
      "Trên K8s luôn đặt `concurrencyPolicy: Forbid` và `startingDeadlineSeconds` để kiểm soát chính xác hành vi nếu Cluster bị bận lúc 02:00 sáng.",
  },
  {
    id: "nr-2",
    step: "2",
    title: "Khởi động JVM & Spring Context (Cold Start)",
    subtitle: "Mất ~3–8 giây nạp Class, Bean, HikariCP Pool",
    kind: "process",
    javaApi: "SpringApplication.run() -> JobLauncherApplicationRunner",
    input: "application.yml (web-application-type: none)",
    output: "Spring ApplicationContext + DataSource + JobRepository sẵn sàng",
    deepMechanism:
      "JVM khởi tạo Heap/Metaspace, ClassLoader nạp hàng nghìn class của Spring Boot, Hibernate/MyBatis và JDBC Driver. Tiếp theo Spring IoC khởi tạo `HikariCP` (chỉ cần `maximum-pool-size: 3–5` cho batch đơn luồng để tiết kiệm tài nguyên DB!), khởi tạo `JobRepository` và tìm Bean `Job` cần chạy.",
    stepCode: `# application-prod.yml tối ưu cho Non-Resident Batch:
spring:
  main:
    web-application-type: none   # Không bật Tomcat -> tiết kiệm RAM & khởi động nhanh
  datasource:
    hikari:
      maximum-pool-size: 4       # Batch đơn luồng không cần pool lớn!
  batch:
    job:
      name: billingJob           # Chỉ chạy đúng Job được chỉ định`,
    failureAndRecovery:
      "Nếu DB đang bảo trì khiến HikariCP không kết nối được lúc khởi động, Spring Boot fail-fast và thoát với Exit Code = 1 -> Scheduler lập tức gửi cảnh báo (PagerDuty/Slack) và tự retry theo `backoffLimit`.",
    productionNote:
      "Vì tốn 3–8 giây Cold Start và JIT chưa kịp warm-up, TUYỆT ĐỐI không dùng Non-Resident cho tác vụ cần chạy mỗi vài giây.",
  },
  {
    id: "nr-3",
    step: "3",
    title: "Kiểm tra JobRepository (Đã chạy xong chưa?)",
    subtitle: "Đối chiếu JobParameters trong bảng BATCH_JOB_INSTANCE",
    kind: "decision",
    javaApi: "jobLauncher.run(job, params) -> jobRepository.createJobExecution()",
    input: "Job Name + JobParameters (VD: businessDate=2026-12-16)",
    output: "JobExecution mới (STARTED) hoặc chặn chạy trùng",
    deepMechanism:
      "Spring Batch băm `JobName + Identifying JobParameters` thành khóa tra cứu trong `BATCH_JOB_INSTANCE`. Nếu đã có `JobExecution` mang trạng thái `COMPLETED` -> chặn cứng không cho chạy lại (bảo vệ chống tính lãi/chốt sổ 2 lần). Nếu lần trước `FAILED` -> tạo `JobExecution` mới cho CÙNG `JobInstance` để chuẩn bị Restart từ checkpoint cũ!",
    stepCode: `// Spring Batch tự động thực thi kiểm tra này bên trong SimpleJobLauncher:
JobExecution lastExecution = jobRepository.getLastJobExecution(job.getName(), jobParameters);
if (lastExecution != null && lastExecution.getStatus() == BatchStatus.COMPLETED) {
    throw new JobInstanceAlreadyCompleteException(
        "A job instance already exists and is complete for parameters=" + jobParameters
    );
}`,
    failureAndRecovery:
      "Nếu lần trước job bị kill đột ngột (`SIGKILL`) khiến trạng thái kẹt ở `STARTED` trong `BATCH_JOB_EXECUTION`, lần chạy sau sẽ báo `JobExecutionAlreadyRunningException`. Cần cập nhật trạng thái job cũ sang `FAILED` (hoặc `ABANDONED`) rồi mới Restart.",
    productionNote:
      "Cơ chế này bảo vệ chống chạy nhầm 2 lần cùng ngày. Chỉ dùng `RunIdIncrementer` khi nghiệp vụ thực sự cho phép chạy lặp nhiều lần cùng tham số.",
    branches: [
      {
        condition: "Đã COMPLETED trước đó",
        tone: "err",
        outcome: "Ném JobInstanceAlreadyCompleteException -> Dừng ngay!",
      },
      {
        condition: "Chưa chạy hoặc lần trước FAILED",
        tone: "ok",
        outcome: "Tạo JobExecution (STARTED) -> Đọc Checkpoint nếu là Restart",
      },
    ],
  },
  {
    id: "nr-4",
    step: "4",
    title: "Vòng lặp Chunk Processing (1 Chunk = 1 @Transactional)",
    subtitle: "ItemReader (Streaming) → ItemProcessor → ItemWriter (JDBC Batch)",
    kind: "loop",
    javaApi: "StepBuilder.chunk(1000, txManager).faultTolerant().retry().skip()",
    input: "Đọc từng mẻ 1.000 dòng (RAM luôn thấp dù file 10 triệu dòng)",
    output: "Commit 1.000 dòng + Lưu Checkpoint vào BATCH_STEP_EXECUTION_CONTEXT",
    deepMechanism:
      "Thay vì mở 1 Transaction khổng lồ cho 3 triệu dòng (gây tràn Undo Log & khóa toàn bộ bảng), Spring Batch cắt thành từng Chunk 1.000 dòng. Mỗi Chunk mở 1 `@Transactional` riêng: `ItemReader` đọc streaming từng dòng (dùng Keyset Pagination hoặc Cursor, không load `findAll()` vào RAM) -> `ItemProcessor` validate/tính toán -> `ItemWriter` bắn 1 lệnh JDBC Batch (`rewriteBatchedStatements=true`) -> `COMMIT` + lưu mốc Checkpoint!",
    stepCode: `// ItemWriter chuẩn hiệu năng cao (JDBC Batch — nhanh gấp 20–50 lần JPA save() lẻ!):
@Bean
public JdbcBatchItemWriter<Invoice> invoiceWriter(DataSource dataSource) {
    return new JdbcBatchItemWriterBuilder<Invoice>()
        .dataSource(dataSource)
        .sql("""
            INSERT INTO invoices (order_id, amount, billed_date)
            VALUES (:orderId, :amount, :billedDate)
            ON CONFLICT (order_id) DO NOTHING  -- Đảm bảo Idempotency khi Restart!
        """)
        .beanMapped()
        .build();
}`,
    failureAndRecovery:
      "Nếu dòng 2.350 lỗi: (1) Nếu là lỗi tạm thời (`Deadlock`), `RetryPolicy` thử lại 3 lần. (2) Nếu là lỗi dữ liệu cho phép bỏ qua (`SkipPolicy`), Spring Batch rollback Chunk 3 và bật **Scan Mode** (`chunkSize=1`) để skip đúng dòng 2.350, commit 999 dòng còn lại. (3) Nếu lỗi nặng -> rollback Chunk 3, giữ nguyên 2.000 dòng đầu; khi Restart chạy tiếp từ dòng 2.001!",
    productionNote:
      "Luôn bật `reWriteBatchedInserts=true` (PostgreSQL) hoặc `rewriteBatchedStatements=true` (MySQL) trên JDBC URL để `JdbcBatchItemWriter` thực sự gộp thành Multi-Row INSERT.",
    branches: [
      {
        condition: "Thành công",
        tone: "ok",
        outcome: "COMMIT TX -> Lưu Checkpoint -> Đọc Chunk tiếp theo",
      },
      {
        condition: "Lỗi tạm thời (Deadlock)",
        tone: "warn",
        outcome: "RetryPolicy tự thử lại tối đa 3 lần",
      },
      {
        condition: "Lỗi 1 dòng (Skip-able)",
        tone: "warn",
        outcome: "Scan Mode (chunkSize=1) -> Skip dòng lỗi & commit 999 dòng đúng",
      },
      {
        condition: "Lỗi nghiêm trọng",
        tone: "err",
        outcome: "ROLLBACK Chunk hiện tại -> Đánh dấu Job FAILED",
      },
    ],
  },
  {
    id: "nr-5",
    step: "5",
    title: "Cập nhật Metadata & Đóng tài nguyên",
    subtitle: "Ghi COMPLETED / FAILED vào BATCH_JOB_EXECUTION + đóng HikariCP",
    kind: "process",
    javaApi: "JobExecutionListener.afterJob() -> SpringApplication.exit(ctx)",
    input: "Kết quả các Step (readCount, writeCount, skipCount, exitStatus)",
    output: "ExitCode nguyên (0 = thành công, != 0 = thất bại)",
    deepMechanism:
      "Sau khi toàn bộ các Step kết thúc, Spring Batch gọi `JobExecutionListener.afterJob(jobExecution)` để ghi log tổng kết (số dòng đọc, ghi, bỏ qua, thời gian chạy) và gửi thông báo vận hành. Sau đó `SpringApplication.exit(ctx)` đóng Spring Context và đóng toàn bộ kết nối trong HikariCP.",
    stepCode: `@Component
public class BillingJobListener implements JobExecutionListener {
    @Override
    public void afterJob(JobExecution execution) {
        log.info("Job {} finished with status={} in {}ms",
            execution.getJobInstance().getJobName(),
            execution.getStatus(),
            Duration.between(execution.getStartTime(), execution.getEndTime()).toMillis());
        if (execution.getStatus() == BatchStatus.FAILED) {
            alertService.notifySlack("Billing batch FAILED! ExecutionId=" + execution.getId());
        }
    }
}`,
    failureAndRecovery:
      "Nếu không truyền kết quả của `SpringApplication.exit(ctx)` vào `System.exit(...)`, tiến trình Java có thể vẫn trả Exit Code = 0 dù Job FAILED — khiến đội vận hành không hay biết sự cố!",
    productionNote:
      "Có thể tùy biến `ExitCodeMapper` để trả mã riêng (VD: `0` = OK, `4` = Completed with Skips/Warning, `8` = Failed) rất phổ biến trong hệ thống tài chính Nhật (JP1).",
  },
  {
    id: "nr-6",
    step: "6",
    title: "Tắt hẳn JVM — Giải phóng 100% RAM",
    subtitle: "System.exit(exitCode) -> Scheduler nhận mã thoát",
    kind: "end",
    javaApi: "System.exit(SpringApplication.exit(ctx))",
    input: "ExitCode từ Spring Boot",
    output: "Tiến trình OS kết thúc sạch sẽ (0 MB RAM khi rảnh)",
    deepMechanism:
      "Tiến trình JVM chấm dứt hoàn toàn. Toàn bộ bộ nhớ Heap, Metaspace, File Descriptor và kết nối DB đều được hệ điều hành thu hồi tức thì. Trên Kubernetes, Pod chuyển sang trạng thái `Completed` và giải phóng CPU/RAM cho các service online ban ngày.",
    stepCode: `public static void main(String[] args) {
    ConfigurableApplicationContext ctx =
        SpringApplication.run(NonResidentBillingApp.class, args);
    int exitCode = SpringApplication.exit(ctx);
    System.exit(exitCode); // Trả đúng mã lỗi cho Cron / JP1 / K8s CronJob
}`,
    failureAndRecovery:
      "Đảm bảo không có non-daemon thread nào bị treo (VD: `ExecutorService` quên gọi `shutdown()`), nếu không JVM sẽ đứng mãi không chịu thoát dù Job đã xong!",
    productionNote:
      "Ưu điểm lớn nhất của Non-Resident: miễn nhiễm hoàn toàn với Memory Leak tích tụ dài ngày và tối ưu hóa chi phí hạ tầng Cloud khi chạy theo lịch.",
  },
];

const RESIDENT_WORKFLOW: WorkflowNode[] = [
  {
    id: "r-1",
    step: "1",
    title: "Khởi động JVM & Spring Context 1 lần duy nhất",
    subtitle: "Kubernetes Deployment (Replicas 1..N) / Systemd Daemon 24/7",
    kind: "start",
    javaApi: "SpringApplication.run(ResidentBatchApp.class, args)",
    input: "Deploy container -> JVM bật và nằm thường trú trong RAM",
    output: "HikariCP Pool + Scheduled ThreadPool + JIT Warmed Up sẵn sàng",
    deepMechanism:
      "Khác với Non-Resident, Resident Batch được triển khai như một dịch vụ nền dài hạn (`K8s Deployment` với `replicas: 2..N`). JVM khởi động 1 lần duy nhất, nạp Spring Context, giữ sẵn kết nối HikariCP và bật **Liveness/Readiness Probe** (qua Spring Boot Actuator) để Kubernetes giám sát sức khỏe 24/7.",
    stepCode: `# application-resident.yml:
spring:
  batch:
    job:
      enabled: false   # TẮT tự chạy job lúc boot! Chờ Poller kích hoạt.
  lifecycle:
    timeout-per-shutdown-phase: 60s
management:
  endpoint:
    health:
      probes:
        enabled: true  # Cho K8s liveness/readiness probe`,
    failureAndRecovery:
      "Nếu 1 Pod bị lỗi bộ nhớ (`OOMKilled`), Kubernetes Deployment tự động khởi tạo Pod thay thế trong vài giây, đồng thời các Pod còn lại vẫn tiếp tục xử lý hàng đợi không gián đoạn!",
    productionNote:
      "Chỉ tốn chi phí khởi động 1 lần duy nhất lúc deploy; các yêu cầu xử lý sau đó phản hồi tức thì trong vài mili-giây và tận dụng trọn vẹn tối ưu JIT.",
  },
  {
    id: "r-2",
    step: "2",
    title: "Kiểm tra cờ sống (Graceful Shutdown Check)",
    subtitle: "Kiểm tra `accepting.get()` trước mỗi chu kỳ Poll",
    kind: "decision",
    javaApi: "@PreDestroy -> accepting.set(false)",
    input: "Tín hiệu OS (SIGTERM khi K8s rolling update / scale down)",
    output: "Tiếp tục poll hoặc dừng nhận việc mới an toàn",
    deepMechanism:
      "Trước mỗi chu kỳ lấy việc mới, Worker kiểm tra cờ nguyên tử `AtomicBoolean accepting`. Khi Kubernetes thực hiện Rolling Update hoặc Scale Down, nó gửi tín hiệu `SIGTERM` vào JVM -> Spring gọi `@PreDestroy` gạt cờ `accepting = false` -> Worker ngừng nhận job mới nhưng vẫn hoàn thành nốt Chunk đang chạy dở rồi mới đóng Context!",
    stepCode: `private final AtomicBoolean accepting = new AtomicBoolean(true);

@PreDestroy
public void initiateGracefulShutdown() {
    log.info("Nhận SIGTERM -> Ngừng poll job mới, chờ job hiện tại hoàn tất...");
    accepting.set(false);
}`,
    failureAndRecovery:
      "Nếu không có bước kiểm tra này + cấu hình `terminationGracePeriodSeconds` đủ lớn trên K8s, Pod sẽ bị `SIGKILL` cắt ngang khi đang ghi file/DB gây kẹt bản ghi ở `PROCESSING`.",
    productionNote:
      "Luôn đặt `terminationGracePeriodSeconds` trên K8s lớn hơn `spring.lifecycle.timeout-per-shutdown-phase` ít nhất 15–30 giây.",
    branches: [
      {
        condition: "Nhận SIGTERM (accepting == false)",
        tone: "warn",
        outcome: "Ngừng nhận job mới -> Chờ job đang chạy xong hẳn -> Tắt êm (Exit 0)",
      },
      {
        condition: "Đang hoạt động bình thường",
        tone: "ok",
        outcome: "Đi tới bước Poll hàng đợi DB / Kafka",
      },
    ],
  },
  {
    id: "r-3",
    step: "3",
    title: "Poll bảng hàng đợi (DB Queue / Kafka) + Thu hồi Zombie",
    subtitle: "SELECT ... WHERE PENDING OR (PROCESSING & quá hạn locked_until) FOR UPDATE SKIP LOCKED",
    kind: "decision",
    javaApi: "@Scheduled(fixedDelay = 3000) -> requestRepo.claimNextPendingJob()",
    input: "Bảng `batch_requests` do Web App chèn vào (status = PENDING)",
    output: "0 bản ghi (rảnh) hoặc 1 bản ghi đã được khóa riêng cho Pod này",
    deepMechanism:
      "Đây là trái tim của mô hình **Resident Asynchronous Polling** (TERASOLUNA Batch 5): Web App chỉ `INSERT` yêu cầu vào bảng `batch_requests` rồi trả `202 Accepted` ngay lập tức. Các Resident Pod chạy câu SQL nguyên tử dùng `FOR UPDATE SKIP LOCKED` để vừa khóa dòng chưa ai nhận, vừa **tự động thu hồi Zombie Job** (bản ghi của Pod khác bị crash quá hạn `locked_until`).",
    stepCode: `-- Claim 1 việc nguyên tử trong 1 câu SQL (an toàn tuyệt đối với N Pods):
UPDATE batch_requests
SET status = 'PROCESSING',
    worker_id = :podName,
    locked_until = NOW() + INTERVAL '5 minutes'
WHERE id = (
    SELECT id FROM batch_requests
    WHERE status = 'PENDING'
       OR (status = 'PROCESSING' AND locked_until < NOW())
    ORDER BY id ASC LIMIT 1
    FOR UPDATE SKIP LOCKED
)
RETURNING *;`,
    failureAndRecovery:
      "Nếu không có bản ghi nào (`Optional.empty()`), Poller thoát ngay về trạng thái ngủ — **TUYỆT ĐỐI KHÔNG** gọi `JobLauncher.run()` để tránh sinh hàng trăm nghìn dòng rác trong `BATCH_JOB_EXECUTION`!",
    productionNote:
      "Dùng `fixedDelay` (chờ chạy xong rồi mới đếm 3 giây) thay vì `fixedRate` để tránh dồn việc trên cùng 1 thread.",
    branches: [
      {
        condition: "Không có việc (Empty)",
        tone: "warn",
        outcome: "Thoát ngay & ngủ 3 giây — KHÔNG gọi JobLauncher (tránh phình JobRepository!)",
      },
      {
        condition: "Claim được 1 việc (id = 501)",
        tone: "ok",
        outcome: "Đổi status='PROCESSING', worker_id=pod-1, locked_until=NOW()+5m",
      },
    ],
  },
  {
    id: "r-4",
    step: "4",
    title: "Khởi chạy Job với @StepScope Beans mới",
    subtitle: "JobLauncher.run(exportJob, params(requestId=501))",
    kind: "process",
    javaApi: "@StepScope FlatFileItemReader / JdbcPagingItemReader",
    input: "JobParameters chứa requestId duy nhất của bản ghi vừa claim",
    output: "Các Bean Reader/Writer mới tinh (không dính state từ job trước)",
    deepMechanism:
      "Vì JVM sống 24/7 và chạy hàng nghìn lượt Job liên tiếp, mọi Bean Singleton mặc định sẽ giữ lại biến đếm/trạng thái của lượt chạy cũ. Gắn `@StepScope` bắt Spring tạo một **AOP Proxy sinh instance hoàn toàn mới** khi Step bắt đầu, tiêm động `requestId` từ `JobParameters`, và tiêu hủy sạch ngay khi Step kết thúc!",
    stepCode: `JobParameters params = new JobParametersBuilder()
    .addLong("requestId", req.getId())           // Khóa định danh JobInstance
    .addString("userId", req.getUserId())
    .addLong("attempt", req.getRetryCount())     // Cho phép chạy lại nếu retry
    .toJobParameters();

JobExecution exec = jobLauncher.run(exportReportJob, params);`,
    failureAndRecovery:
      "Nếu quên `@StepScope` trên `ItemReader` có state (VD: đường dẫn file hoặc offset), User B có thể nhận nhầm file báo cáo của User A hoặc bị rò rỉ bộ nhớ!",
    productionNote:
      "Với các micro-batch cực nhẹ (chỉ 1–50 dòng), có thể cân nhắc dùng Worker/Service thuần kết hợp `TransactionTemplate` thay vì Spring Batch `JobLauncher` để giảm tải ghi bảng `BATCH_*`.",
  },
  {
    id: "r-5",
    step: "5",
    title: "Xử lý Micro-batch / Chunk + Gia hạn Lease (Heartbeat)",
    subtitle: "Streaming Chunk -> Ghi DB / Xuất File S3 + Heartbeat cập nhật `locked_until`",
    kind: "loop",
    javaApi: "Chunk(500) + Scheduled Heartbeat renewLease(id)",
    input: "Dữ liệu của yêu cầu #501",
    output: "Kết quả xử lý (File báo cáo / Dữ liệu đã đồng bộ)",
    deepMechanism:
      "Step xử lý dữ liệu theo từng Chunk 500 dòng streaming (đọc DB -> xuất Excel/PDF lên S3 hoặc đồng bộ sang hệ thống khác). Song song đó, nếu job dự kiến có thể chạy lâu hơn thời hạn Lease (`5 phút`), một luồng Heartbeat nhẹ định kỳ cập nhật `locked_until = NOW() + 5m` để khẳng định Pod vẫn sống.",
    stepCode: `// Gia hạn Lease nếu job đang xử lý khối lượng lớn:
@Transactional
public void renewLease(Long requestId, String workerId) {
    jdbcTemplate.update(
        "UPDATE batch_requests SET locked_until = NOW() + INTERVAL '5 minutes' " +
        "WHERE id = ? AND worker_id = ? AND status = 'PROCESSING'",
        requestId, workerId
    );
}`,
    failureAndRecovery:
      "Nếu job lỗi do bên thứ 3 (VD: S3 timeout), tăng `retry_count` và đặt lại `status = 'PENDING'` với `locked_until = NOW() + backoff`. Nếu vượt `max_retries = 3`, chuyển sang `FAILED` (Dead Letter) và báo cảnh báo!",
    productionNote:
      "Thiết kế mọi bước ghi kết quả (upload file tên cố định theo `requestId`, `UPSERT` DB) đều có tính **Idempotent** để an toàn tuyệt đối khi có thu hồi Zombie Job.",
    branches: [
      {
        condition: "Xử lý thành công",
        tone: "ok",
        outcome: "UPDATE batch_requests SET status='DONE' -> Gửi thông báo User",
      },
      {
        condition: "Lỗi tạm thời / Hết retry",
        tone: "err",
        outcome: "Retry với backoff hoặc đánh dấu FAILED + ghi error_msg",
      },
    ],
  },
  {
    id: "r-6",
    step: "6",
    title: "Hủy @StepScope & Quay lại vòng lặp chờ (JVM VẪN SỐNG)",
    subtitle: "Giải phóng tài nguyên lượt chạy -> Quay về Bước 2",
    kind: "end",
    javaApi: "StepSynchronizationManager.close() -> Loop back to Step 2",
    input: "Job hoàn tất",
    output: "JVM vẫn sống 24/7, sẵn sàng nhận yêu cầu kế tiếp sau 0ms Cold Start",
    deepMechanism:
      "Spring tự động đóng và hủy toàn bộ `@StepScope` bean, xóa sạch `ThreadLocal` và trả kết nối về HikariCP. Bộ thu gom rác (G1GC/ZGC) dọn vùng Young Gen. Tiến trình JVM tiếp tục sống mượt mà và quay ngược về Bước 2 để phục vụ yêu cầu tiếp theo ngay lập tức!",
    stepCode: `// Khuyến nghị: Kết hợp 1 Non-Resident CronJob chạy 03:00 sáng mỗi ngày
// để dọn sạch các bản ghi đã xong quá 30 ngày, giữ bảng luôn nhỏ & nhanh:
DELETE FROM batch_requests
WHERE status IN ('DONE', 'FAILED')
  AND updated_at < NOW() - INTERVAL '30 days';`,
    failureAndRecovery:
      "Theo dõi biểu đồ **Old Gen Heap** sau mỗi 24 giờ trên Grafana: nếu đáy Heap sau mỗi lần Full GC cứ tăng dần theo đường chéo -> có Memory Leak cần chụp Heap Dump (`jmap`) kiểm tra ngay!",
    productionNote:
      "Trong thực tế Production, các hệ thống lớn thường **kết hợp cả hai**: Resident Batch xử lý các yêu cầu bất đồng bộ ban ngày + Non-Resident CronJob chạy ban đêm để đối soát và dọn dẹp metadata!",
  },
];

const TIMELINE_24H_COMPARISON = [
  {
    scenario: "Chạy 1 lần/ngày (2 triệu dòng lúc 02:00 sáng)",
    nonResident:
      "Bật JVM 1 lần (tốn 5s), chạy 20 phút, tắt JVM. 23h40p còn lại tốn 0 MB RAM. An toàn OOM 100%.",
    resident:
      "Nuôi JVM tốn 1 GB RAM cả 24h chỉ để làm việc 20 phút -> lãng phí 98% tài nguyên.",
    winner: "Non-Resident thắng tuyệt đối",
  },
  {
    scenario: "Chạy 2.000 yêu cầu lẻ/ngày (User bấm xuất báo cáo bất kỳ lúc nào)",
    nonResident:
      "Khởi động JVM 2.000 lần × 5s = 10.000 giây (~2.8 giờ CPU chỉ để boot Spring Context!), user phải chờ lâu.",
    resident:
      "Boot JVM 1 lần duy nhất (5s). 2.000 yêu cầu xử lý gần tức thì (< 1–3s), tận dụng JIT tối đa.",
    winner: "Resident thắng tuyệt đối",
  },
  {
    scenario: "Hệ thống Enterprise chuẩn (Ngân hàng / TMĐT)",
    nonResident:
      "Dùng cho chốt sổ cuối ngày, đối soát, purge bảng BATCH_* & batch_requests.",
    resident:
      "Dùng cho xuất file/gửi email/xử lý đơn bất đồng bộ ban ngày (2–3 Pods + SKIP LOCKED).",
    winner: "Kết hợp cả 2 mô hình!",
  },
];

interface BatchGlossaryItem {
  term: string;
  category: "Spring Batch Core" | "Resident Pattern" | "Fault Tolerance";
  definition: string;
  analogy: string;
  sourceUrl: string;
  sourceLabel: string;
}

const BATCH_GLOSSARY: BatchGlossaryItem[] = [
  {
    term: "Job -> JobInstance -> JobExecution",
    category: "Spring Batch Core",
    definition:
      "• Job: Bản thiết kế tổng thể (VD: `billingJob`).\n• JobInstance: 1 lần chạy logic ứng với 1 bộ `JobParameters` duy nhất (VD: `billingJob` cho ngày `2026-12-16`).\n• JobExecution: 1 lần thử chạy vật lý của JobInstance đó. Nếu lần 1 bị FAILED ở dòng 5.000, lần chạy lại (Restart) sẽ tạo JobExecution #2 thuộc CÙNG JobInstance đó và chạy tiếp từ dòng 5.001!",
    analogy:
      "Job là 'Đề thi', JobInstance là 'Kỳ thi tháng 12', JobExecution là 'Lần thi thứ 1 (rớt) / Lần thi lại thứ 2 (đậu)'.",
    sourceLabel: "Spring Batch Docs — Domain Language of Batch",
    sourceUrl: "https://docs.spring.io/spring-batch/reference/domain.html",
  },
  {
    term: "Chunk-Oriented Processing vs Tasklet",
    category: "Spring Batch Core",
    definition:
      "• Chunk (`ItemReader -> ItemProcessor -> ItemWriter`): Đọc từng dòng, gom đủ `chunkSize` (VD: 1.000 dòng) rồi ghi 1 lượt trong ĐÚNG 1 Transaction (`@Transactional`). Cực kỳ tiết kiệm RAM (xử lý 10 triệu dòng chỉ tốn vài chục MB RAM!).\n• Tasklet: Thực thi 1 tác vụ đơn lẻ trong 1 hàm `execute()` (VD: xóa file tạm, gọi Stored Procedure, dọn bảng log).",
    analogy:
      "Chunk giống xe cút kít xúc từng mẻ 1.000 viên gạch rồi chở 1 chuyến; Tasklet giống việc quét dọn sân bãi trước/sau khi xây.",
    sourceLabel: "Spring Batch Docs — Chunk-Oriented Processing",
    sourceUrl:
      "https://docs.spring.io/spring-batch/reference/step/chunk-oriented-processing.html",
  },
  {
    term: "JobRepository (Metadata Tables BATCH_*)",
    category: "Spring Batch Core",
    definition:
      "Kho lưu trạng thái mọi Job/Step xuống DB (`BATCH_JOB_INSTANCE`, `BATCH_JOB_EXECUTION`, `BATCH_STEP_EXECUTION`, `BATCH_STEP_EXECUTION_CONTEXT`). Nhờ bảng này Spring Batch biết chính xác job trước đã xử lý tới dòng thứ mấy để Restart không bị trùng.",
    analogy:
      "Cuốn sổ nhật ký công trường ghi lại hôm nay đã xây tới tầng mấy, để ngày mai thợ đến làm tiếp đúng chỗ đó.",
    sourceLabel: "Spring Batch Docs — Meta-Data Schema",
    sourceUrl: "https://docs.spring.io/spring-batch/reference/schema-appendix.html",
  },
  {
    term: "@StepScope & @JobScope (Late Binding)",
    category: "Resident Pattern",
    definition:
      "Bình thường Bean Spring là Singleton (sống suốt đời JVM). Trong Resident Batch, nếu `ItemReader` là Singleton sẽ giữ trạng thái file/cursor của lần chạy trước -> hỏng lần chạy sau! Gắn `@StepScope` giúp Spring tạo instance MỚI cho mỗi lần Step chạy và tiêm động `#{jobParameters['fileName']}`.",
    analogy:
      "Dùng cốc giấy 1 lần (`@StepScope`) cho mỗi lượt khách thay vì dùng chung 1 chiếc cốc không rửa (`Singleton`) trong quán mở 24/7.",
    sourceLabel: "Spring Batch Docs — Late Binding of Job & Step Attributes",
    sourceUrl: "https://docs.spring.io/spring-batch/reference/step/late-binding.html",
  },
  {
    term: "FOR UPDATE SKIP LOCKED",
    category: "Resident Pattern",
    definition:
      "Cú pháp SQL chuẩn trên PostgreSQL / MySQL 8+ / Oracle cho phép nhiều Resident Worker cùng poll 1 bảng hàng đợi (`batch_requests`): Worker nào khóa dòng nào thì các Worker khác lập tức BỎ QUA dòng đang khóa và lấy dòng tiếp theo mà không phải đứng chờ hay lấy trùng!",
    analogy:
      "Nhiều nhân viên cùng nhặt đơn hàng trên băng chuyền: ai cầm đơn nào thì người sau tự động với lấy đơn kế tiếp, không ai giằng nhau cùng 1 đơn.",
    sourceLabel: "PostgreSQL Docs — Row-Level Locks (SKIP LOCKED)",
    sourceUrl: "https://www.postgresql.org/docs/current/explicit-locking.html",
  },
  {
    term: "Fault Tolerance: SkipPolicy & RetryPolicy",
    category: "Fault Tolerance",
    definition:
      "Trong batch 1 triệu dòng, nếu dòng thứ 800.000 bị sai format CSV (`FlatFileParseException`), ta không muốn hủy cả job -> dùng `.skip(FlatFileParseException.class).skipLimit(100)` để bỏ qua & ghi log lỗi. Nếu gặp lỗi mạng tạm thời (`DeadlockLoserDataAccessException`), dùng `.retry(...).retryLimit(3)`.",
    analogy:
      "Dây chuyền đóng gói gặp 1 quả táo hỏng thì gạt sang thùng lỗi (Skip) chứ không tắt cả nhà máy; kẹt băng chuyền nhẹ thì thử đẩy lại 3 lần (Retry).",
    sourceLabel: "Spring Batch Docs — Configuring Skip & Retry Logic",
    sourceUrl:
      "https://docs.spring.io/spring-batch/reference/step/chunk-oriented-processing/configuring-skip.html",
  },
  {
    term: "Idempotency (Tính bất biến khi chạy lại)",
    category: "Fault Tolerance",
    definition:
      "Thiết kế sao cho cùng 1 bản ghi/job dù có vô tình chạy lại 2 lần (do retry, restart, hoặc crash sau khi ghi DB nhưng chưa kịp đánh dấu DONE) thì kết quả cuối cùng vẫn ĐÚNG y hệt như chạy 1 lần (dùng `UNIQUE KEY`, `INSERT ... ON CONFLICT DO NOTHING`, hoặc bảng `processed_events`).",
    analogy:
      "Bấm nút gọi thang máy 5 lần thì thang máy cũng chỉ đến đón đúng 1 lần chứ không sinh ra 5 thang máy.",
    sourceLabel: "TERASOLUNA Batch 5.8 Docs — Ch06 Restart & Re-processing (JP)",
    sourceUrl:
      "https://terasoluna-batch.github.io/guideline/current/ja/Ch06_index.html",
  },
  {
    term: "Zombie Job & Lease Timeout (Heartbeat)",
    category: "Resident Pattern",
    definition:
      "Khi một Pod Resident đang xử lý bản ghi (`status = PROCESSING`) bị sập đột ngột (OOMKilled / mất điện), bản ghi đó sẽ kẹt mãi ở `PROCESSING` (Zombie). Giải pháp: Lưu thêm cột `locked_until = NOW() + 5 phút` và gia hạn định kỳ (heartbeat); nếu quá hạn mà chưa DONE, worker khác sẽ tự động thu hồi để chạy lại!",
    analogy:
      "Mượn sách thư viện có hạn trả: nếu người mượn biến mất quá hạn mà không gia hạn, hệ thống tự động hủy lượt giữ để người khác xử lý.",
    sourceLabel: "TERASOLUNA Batch 5.8 Docs — Ch08 Asynchronous / Resident Batch (JP)",
    sourceUrl:
      "https://terasoluna-batch.github.io/guideline/current/ja/Ch08_index.html",
  },
];

const COMPARISON_ROWS = [
  {
    feature: "Vòng đời JVM (Process Lifecycle)",
    nonResident:
      "Khởi động JVM mới mỗi lần chạy -> chạy xong Job -> tắt hẳn JVM (System.exit), trả 100% RAM về hệ điều hành.",
    resident:
      "JVM khởi động 1 lần và sống thường trú 24/7 ở chế độ nền (Daemon), liên tục chờ sự kiện hoặc poll dữ liệu mới.",
  },
  {
    feature: "Tên gọi chuẩn (Nhật / Enterprise)",
    nonResident:
      "Non-Resident (非常駐 — Hi-jōchū) / Synchronous / Scheduled Batch",
    resident:
      "Resident (常駐 — Jōchū) / Daemon / Asynchronous Polling Batch",
  },
  {
    feature: "Cơ chế kích hoạt (Trigger)",
    nonResident:
      "Theo lịch cố định: OS Cron, JP1, Control-M, Autosys, Kubernetes CronJob.",
    resident:
      "Liên tục / Event-driven: DB Queue Polling (`SKIP LOCKED`), Kafka/RabbitMQ/JMS, File Watcher.",
  },
  {
    feature: "Chi phí khởi động & JIT Warm-up",
    nonResident:
      "Cao (tốn 3–10 giây khởi động JVM + Spring Context; JIT chưa kịp tối ưu nếu job ngắn).",
    resident:
      "Rất thấp (chỉ tốn 1 lần lúc start server; JIT đã warm-up sẵn -> các micro-batch sau chạy siêu nhanh).",
  },
  {
    feature: "Độ trễ xử lý (Latency)",
    nonResident: "Phút / Giờ / Hàng đêm (Nightly batch).",
    resident: "Gần thời gian thực (Near real-time: vài trăm ms đến vài giây).",
  },
  {
    feature: "Rủi ro Memory Leak (OOM)",
    nonResident:
      "Thấp — JVM tắt ngay sau khi xong job, giải phóng sạch toàn bộ Heap/Metaspace.",
    resident:
      "Cao — JVM sống nhiều tuần/tháng; cần `@StepScope`, tránh static cache phình to & theo dõi GC chặt chẽ.",
  },
  {
    feature: "Triển khai Docker / Kubernetes",
    nonResident:
      "Kubernetes `CronJob` / `Job` (`restartPolicy: OnFailure`, xong việc pod về `Completed`).",
    resident:
      "Kubernetes `Deployment` (`replicas >= 1`, cần Liveness/Readiness Probe & `terminationGracePeriodSeconds`).",
  },
  {
    feature: "Bài toán phù hợp nhất",
    nonResident:
      "Chốt sổ cuối ngày, tính hóa đơn cuối tháng, báo cáo lớn, migrate hàng triệu bản ghi.",
    resident:
      "Xử lý yêu cầu bất đồng bộ từ Web (xuất PDF/Excel theo yêu cầu user, đồng bộ kho, gửi thông báo liên tục).",
  },
];

const PITFALLS = [
  {
    id: "pit-1",
    tag: "Resident",
    severity: "Critical",
    title: "1. Memory Leak tích tụ dài ngày gây OutOfMemoryError (OOM)",
    problem:
      "Vì JVM sống liên tục hàng tuần/tháng, mọi lỗi nhỏ như giữ trạng thái trên Singleton Bean, quên `ThreadLocal.remove()`, hay quên đóng `InputStream`/JDBC Cursor sẽ tích tụ dần cho đến khi sập Heap.",
    solution:
      "Gắn `@StepScope` / `@JobScope` cho mọi `ItemReader`/`ItemWriter` có state; dùng `JdbcPagingItemReader` hoặc `JdbcCursorItemReader` (streaming) thay vì load cả bảng vào `List`; theo dõi Heap/GC qua Actuator + Prometheus.",
  },
  {
    id: "pit-2",
    tag: "Resident",
    severity: "High",
    title: "2. Phình to bảng metadata `BATCH_JOB_EXECUTION` trong JobRepository",
    problem:
      "Nếu Resident Batch poll DB mỗi 5 giây và mỗi lần đều gọi `JobLauncher.run()`, bảng `BATCH_JOB_EXECUTION` & `BATCH_STEP_EXECUTION` sẽ sinh ra ~17.280 dòng/ngày (~500.000 dòng/tháng), làm chậm toàn bộ DB!",
    solution:
      "Chỉ gọi `JobLauncher.run()` khi thực sự CÓ bản ghi `PENDING` (tuyệt đối không tạo `JobExecution` cho các vòng poll rỗng), đồng thời lập lịch job dọn dẹp (purge) metadata cũ hơn 30–90 ngày.",
  },
  {
    id: "pit-3",
    tag: "Resident",
    severity: "Critical",
    title: "3. Race Condition: 2 Instance cùng lấy trùng 1 bản ghi yêu cầu",
    problem:
      "Khi scale Resident Batch lên 2–3 Pods để chịu tải, 2 Pod cùng chạy `SELECT * FROM batch_requests WHERE status = 'PENDING'` tại cùng thời điểm -> xử lý trùng lặp 1 yêu cầu hai lần (trừ tiền đôi / xuất 2 hóa đơn)!",
    solution:
      "Dùng `SELECT ... FROM batch_requests WHERE status = 'PENDING' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED` (PostgreSQL / MySQL 8+), hoặc dùng Atomic Update `UPDATE ... SET status='PROCESSING', worker_id=? WHERE id=? AND status='PENDING'`.",
  },
  {
    id: "pit-4",
    tag: "Resident",
    severity: "High",
    title: "4. Đứt Chunk giữa chừng khi Deploy nếu thiếu Graceful Shutdown",
    problem:
      "Khi Kubernetes deploy bản mới sẽ gửi `SIGTERM` rồi 30 giây sau ép chết (`SIGKILL`). Nếu vòng lặp polling không bắt `SIGTERM`, nó đang xử lý dở chunk thì bị giết ngang -> để lại dữ liệu dở dang!",
    solution:
      "Cấu hình `spring.lifecycle.timeout-per-shutdown-phase=60s` + K8s `terminationGracePeriodSeconds: 90`; dùng cờ `AtomicBoolean accepting` trong `@PreDestroy` để ngừng lấy việc mới và chờ chunk đang chạy commit xong hẳn rồi mới thoát.",
  },
  {
    id: "pit-5",
    tag: "Resident",
    severity: "Critical",
    title: "5. Zombie Job (Kẹt mãi ở `PROCESSING`) khi Pod bị OOMKilled / Mất điện",
    problem:
      "Nếu Pod Resident bị giết đột ngột (`SIGKILL` / `OOMKilled`) mà không kịp chạy `@PreDestroy`, bản ghi đã đánh dấu `PROCESSING` sẽ kẹt vĩnh viễn ở đó — không worker nào lấy lại được!",
    solution:
      "Thiết kế cột `locked_until` (Lease Timeout, VD: `NOW() + 5 minutes`) kèm Heartbeat gia hạn nếu job chạy lâu. Câu query poll lấy cả `(status = 'PENDING') OR (status = 'PROCESSING' AND locked_until < NOW())` để tự phục hồi Zombie Job!",
  },
  {
    id: "pit-6",
    tag: "Non-Resident",
    severity: "High",
    title: "6. Cold Start lặp liên tục & Quên trả Exit Code cho Job Scheduler",
    problem:
      "(a) Nếu lên lịch Non-Resident chạy mỗi 10 giây, JVM chưa kịp warm-up JIT đã tắt -> lãng phí CPU cực lớn. (b) Nếu bắt Exception trong `main()` mà không trả mã lỗi khác `0`, JP1 / Control-M / K8s CronJob tưởng job thành công và không gửi cảnh báo!",
    solution:
      "Nếu tần suất < 1–5 phút/lần hãy chuyển sang Resident. Với Non-Resident, luôn dùng `System.exit(SpringApplication.exit(ctx))` để Spring Boot ánh xạ `BatchStatus.FAILED` thành OS Exit Code khác 0.",
  },
  {
    id: "pit-7",
    tag: "Cả hai",
    severity: "High",
    title: "7. `JobInstanceAlreadyCompleteException` & Chạy lại bị trùng dữ liệu",
    problem:
      "Spring Batch cấm chạy lại cùng 1 `JobInstance` (cùng `JobParameters`) khi nó đã `COMPLETED`. Ngược lại, khi Restart một job bị `FAILED` giữa chừng, nếu `ItemWriter` không có tính Idempotent, 1 số bản ghi có thể bị chèn 2 lần!",
    solution:
      "Truyền `JobParameters` phân biệt rõ cho từng lượt chạy (VD: `businessDate` cho Non-Resident, `requestId` cho Resident — chỉ dùng `RunIdIncrementer` khi thực sự muốn chạy lặp). Luôn thiết kế `ItemWriter` Idempotent (`UPSERT` / `UNIQUE KEY`).",
  },
];

const BATCH_QUIZ = [
  {
    id: "bq-1",
    question:
      "Hệ thống ngân hàng cần chạy tác vụ chốt sổ lãi suất cuối ngày lúc 01:00 sáng cho 3 triệu tài khoản. Mô hình nào phù hợp hơn?",
    options: [
      "Resident Batch chạy liên tục 24/7 chỉ để đợi tới 01:00 sáng",
      "Non-Resident Batch (K8s CronJob / JP1) bật JVM lúc 01:00, chạy Chunk 1.000 dòng/TX, xong tắt hẳn JVM giải phóng RAM",
      "Chạy trực tiếp trên luồng HTTP Controller của Web Server",
      "Tắt JobRepository để chạy nhanh hơn",
    ],
    correctIndex: 1,
    explanation:
      "Tác vụ nặng chạy 1 lần/ngày theo lịch cố định là bài toán kinh điển của Non-Resident Batch: không tốn RAM nuôi JVM 23 tiếng còn lại và không lo Memory Leak dài ngày.",
  },
  {
    id: "bq-2",
    question:
      "Khi scale Resident Batch lên 3 Pods cùng poll bảng `batch_requests`, câu lệnh SQL nào chuẩn nhất để KHÔNG BAO GIỜ 2 Pod lấy trùng 1 bản ghi?",
    options: [
      "SELECT * FROM batch_requests WHERE status = 'PENDING' LIMIT 1",
      "SELECT * FROM batch_requests WHERE status = 'PENDING' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED",
      "Dùng từ khóa synchronized trong Java trên hàm poll()",
      "Dùng @Transactional(readOnly = true)",
    ],
    correctIndex: 1,
    explanation:
      "`synchronized` chỉ khóa trong 1 JVM (vô dụng khi có 3 Pods!). `FOR UPDATE SKIP LOCKED` khóa ngay ở tầng Database và cho phép Pod khác nhảy qua dòng đang khóa để lấy dòng tiếp theo ngay lập tức.",
  },
  {
    id: "bq-3",
    question:
      "Trong Spring Batch Chunk Processing với `chunkSize = 1000`, chuyện gì xảy ra nếu dòng thứ 2.350 gặp lỗi không thể skip?",
    options: [
      "Toàn bộ 2.350 dòng bị rollback hết từ đầu",
      "2.000 dòng đầu (Chunk 1 & 2) ĐÃ COMMIT; chỉ Chunk 3 (dòng 2.001–2.350) bị rollback. Khi Restart, Spring Batch tiếp tục từ dòng 2.001!",
      "Chỉ dòng 2.350 bị rollback, 349 dòng trước đó trong Chunk 3 vẫn commit",
      "Spring Batch tự xóa bảng JobRepository",
    ],
    correctIndex: 1,
    explanation:
      "Mỗi Chunk là 1 Transaction độc lập! Chunk 1 (1–1000) và Chunk 2 (1001–2000) đã commit bền vững và được lưu checkpoint vào `BATCH_STEP_EXECUTION_CONTEXT`.",
  },
  {
    id: "bq-4",
    question:
      "Tại sao Resident Batch polling mỗi 3 giây KHÔNG nên gọi `JobLauncher.run()` khi không có bản ghi PENDING nào?",
    options: [
      "Vì Spring Batch sẽ ném NullPointerException",
      "Vì mỗi lần gọi JobLauncher.run() đều ghi nhiều dòng vào bảng BATCH_JOB_EXECUTION / BATCH_STEP_EXECUTION gây phình to DB rất nhanh",
      "Vì JobLauncher chỉ được gọi tối đa 10 lần",
      "Vì không ảnh hưởng gì cả",
    ],
    correctIndex: 1,
    explanation:
      "Poll mỗi 3 giây = 28.800 lần/ngày (~864.000 JobExecution/tháng!). Phải kiểm tra có bản ghi PENDING trước rồi mới khởi chạy Job.",
  },
];

interface BatchSimStep {
  step: string;
  actor: string;
  methodCall: string;
  detail: string;
  jvmState: string;
  dbState: string;
}

const NON_RESIDENT_FLOW_STEPS: BatchSimStep[] = [
  {
    step: "Bước 1",
    actor: "OS Scheduler (Cron / JP1 / K8s CronJob)",
    methodCall: "java -Xmx1g -jar billing-batch.jar --businessDate=2026-12-16",
    detail:
      "Đúng 02:00 sáng, Scheduler gọi lệnh khởi chạy một tiến trình OS mới. Hệ điều hành cấp phát RAM và bật một JVM hoàn toàn mới (Cold Start).",
    jvmState: "STARTING (Khởi tạo JVM + ClassLoader)",
    dbState: "Chưa kết nối DB",
  },
  {
    step: "Bước 2",
    actor: "Spring Boot Bootstrap",
    methodCall: "SpringApplication.run() -> JobLauncherApplicationRunner.run()",
    detail:
      "Spring tạo ApplicationContext, mở HikariCP Connection Pool, quét toàn bộ Bean `Job`/`Step`, rồi `JobLauncherApplicationRunner` tự động tìm Job để kích hoạt.",
    jvmState: "RUNNING (Spring Context Ready ~3–8s)",
    dbState: "HikariCP mở sẵn connection tới DB",
  },
  {
    step: "Bước 3",
    actor: "JobLauncher & JobRepository",
    methodCall: "jobLauncher.run(billingJob, jobParams) -> jobRepository.createJobExecution()",
    detail:
      "Kiểm tra `JobParameters` (`businessDate=2026-12-16`) trong bảng `BATCH_JOB_INSTANCE`. Nếu đã `COMPLETED` -> chặn chạy trùng (`JobInstanceAlreadyCompleteException`). Nếu hợp lệ -> ghi `status = STARTED` vào `BATCH_JOB_EXECUTION`.",
    jvmState: "RUNNING (JobExecution #101 STARTED)",
    dbState: "INSERT BATCH_JOB_EXECUTION (STARTED)",
  },
  {
    step: "Bước 4",
    actor: "Step & ItemReader (Streaming)",
    methodCall: "chunkProvider.provide() -> reader.read() (lặp 1.000 lần)",
    detail:
      "Mở `@Transactional` cho Chunk #1. `JdbcPagingItemReader` hoặc `FlatFileItemReader` đọc từng dòng một (KHÔNG load toàn bộ 3 triệu dòng vào RAM) cho tới khi gom đủ `chunkSize = 1000` phần tử.",
    jvmState: "RUNNING (Chunk #1 trong RAM: ~1000 object)",
    dbState: "BEGIN TX (Conn #1) -> SELECT ... LIMIT 1000",
  },
  {
    step: "Bước 5",
    actor: "ItemProcessor & ItemWriter",
    methodCall: "processor.process(item) -> writer.write(Chunk<Invoice>)",
    detail:
      "Biến đổi từng `Order` -> `Invoice` (tính thuế, kiểm tra nghiệp vụ). Nếu processor trả `null` -> lọc bỏ dòng đó. Sau khi đủ 1.000 dòng, gọi `writer.write()` 1 lần duy nhất bằng **JDBC Batch Insert/Update** (`addBatch()` + `executeBatch()`).",
    jvmState: "RUNNING (Chunk #1 viết xong 1.000 dòng)",
    dbState: "JDBC Batch INSERT/UPDATE 1000 rows",
  },
  {
    step: "Bước 6",
    actor: "PlatformTransactionManager & Checkpoint",
    methodCall: "txManager.commit() + jobRepository.updateExecutionContext()",
    detail:
      "Commit toàn bộ 1.000 dòng của Chunk #1 xuống đĩa ĐỒNG THỜI cập nhật `read_count = 1000` vào `BATCH_STEP_EXECUTION_CONTEXT`. Lặp lại Bước 4–6 cho tới khi `reader.read()` trả `null` (hết dữ liệu).",
    jvmState: "RUNNING (Giải phóng Chunk #1, sang Chunk #2)",
    dbState: "COMMIT TX #1 | Checkpoint = 1000",
  },
  {
    step: "Bước 7",
    actor: "ExitCodeGenerator & OS Exit",
    methodCall: "System.exit(SpringApplication.exit(ctx))",
    detail:
      "Ghi `COMPLETED` (hoặc `FAILED`) vào `BATCH_JOB_EXECUTION`, đóng HikariCP pool, tắt hẳn JVM và trả OS Exit Code (`0` = OK, `!= 0` = Error) về cho JP1/Control-M/K8s CronJob. 100% RAM được trả về hệ điều hành!",
    jvmState: "TERMINATED (Exit Code = 0, RAM = 0 MB)",
    dbState: "UPDATE BATCH_JOB_EXECUTION (COMPLETED)",
  },
];

const RESIDENT_FLOW_STEPS: BatchSimStep[] = [
  {
    step: "Bước 1",
    actor: "Kubernetes Deployment / Systemd Daemon",
    methodCall: "java -Xmx1g -jar export-resident.jar (Chạy 1 lần duy nhất)",
    detail:
      "Pod khởi động JVM và Spring Context **1 lần duy nhất** lúc deploy. JVM ở trạng thái thường trú (Daemon 24/7), JIT Compiler dần warm-up tối ưu tốc độ mã máy.",
    jvmState: "RESIDENT 24/7 (Context Loaded, Warmed Up)",
    dbState: "HikariCP giữ pool connection ổn định",
  },
  {
    step: "Bước 2",
    actor: "Web App / Online Service (Producer)",
    methodCall: "INSERT INTO batch_requests (job_name, payload, status) VALUES (..., 'PENDING')",
    detail:
      "Người dùng bấm nút 'Xuất báo cáo Excel 50.000 dòng' trên Web. Web App KHÔNG xử lý trực tiếp trên luồng HTTP mà chỉ chèn 1 dòng yêu cầu vào bảng `batch_requests` (hoặc đẩy message vào Kafka) rồi trả ngay `202 Accepted`.",
    jvmState: "RESIDENT 24/7 (Chờ tới chu kỳ poll)",
    dbState: "batch_requests có 1 dòng PENDING (id=501)",
  },
  {
    step: "Bước 3",
    actor: "Resident Poller (Worker Pod 1..N)",
    methodCall: "@Scheduled(fixedDelay = 3000) -> claimNextPendingJob()",
    detail:
      "Mỗi 3 giây, các Resident Pod chạy câu SQL `FOR UPDATE SKIP LOCKED` để nhận việc. Pod #1 khóa và đổi dòng `id=501` sang `PROCESSING` + `locked_until = NOW() + 5m`; Pod #2 và #3 tự động bỏ qua dòng này!",
    jvmState: "RESIDENT 24/7 (Pod #1 đã Claim id=501)",
    dbState: "id=501 -> PROCESSING (worker=pod-1, lease=5m)",
  },
  {
    step: "Bước 4",
    actor: "JobLauncher + @StepScope Bean Creation",
    methodCall: "jobLauncher.run(exportJob, params(requestId=501))",
    detail:
      "Vì CÓ việc thật (không phải poll rỗng), Poller gọi `jobLauncher.run()` với `JobParameters` chứa `requestId=501`. Spring tạo **instance mới hoàn toàn** cho các Bean `@StepScope` (Reader/Writer) để không dính dữ liệu rác của lần chạy trước!",
    jvmState: "RESIDENT 24/7 (Tạo @StepScope beans cho #501)",
    dbState: "INSERT BATCH_JOB_EXECUTION (STARTED)",
  },
  {
    step: "Bước 5",
    actor: "Chunk Processing + Lease Heartbeat",
    methodCall: "Reader -> Processor -> Writer (chunk 500) + renewLease()",
    detail:
      "Xử lý từng chunk 500 dòng streaming ra file Excel/S3 (không ngốn RAM). Nếu job chạy lâu hơn 2 phút, thread Heartbeat gia hạn thêm `locked_until` để các Pod khác không tưởng nhầm là Zombie Job.",
    jvmState: "RESIDENT 24/7 (Đang xử lý Chunk -> S3)",
    dbState: "Chunk commits + gia hạn locked_until",
  },
  {
    step: "Bước 6",
    actor: "Cleanup & Quay lại vòng lặp chờ",
    methodCall: "requestRepo.markDone(501) -> Destroy @StepScope beans",
    detail:
      "Đánh dấu `id=501` thành `DONE`, gửi thông báo cho user tải file, hủy toàn bộ `@StepScope` bean để GC thu gom RAM. **JVM KHÔNG TẮT** mà quay lại Bước 3 ngủ 3 giây rồi poll yêu cầu kế tiếp!",
    jvmState: "RESIDENT 24/7 (Idle — sẵn sàng nhận việc sau ~0ms)",
    dbState: "id=501 -> DONE | BATCH_JOB_EXECUTION -> COMPLETED",
  },
  {
    step: "Bước 7 (Khi Deploy)",
    actor: "Graceful Shutdown Handler",
    methodCall: "K8s SIGTERM -> @PreDestroy accepting.set(false)",
    detail:
      "Khi deploy phiên bản mới, K8s gửi `SIGTERM`. Poller bật cờ ngừng nhận `id` mới, chờ job `id=501` đang chạy commit xong Chunk cuối cùng rồi mới tắt JVM an toàn!",
    jvmState: "GRACEFUL SHUTDOWN -> EXITED CLEANLY",
    dbState: "Không có Chunk nào bị đứt giữa chừng",
  },
];

const CHUNK_SCAN_MODE_CODE = `// Cơ chế hoạt động thực tế bên trong Spring Batch ChunkOrientedTasklet + FaultTolerantChunkProcessor:
while (hasMoreData) {
    // MỖI VÒNG LẶP = 1 TRANSACTION ĐỘC LẬP (@Transactional)
    txManager.execute(() -> {
        List<I> inputs = new ArrayList<>(chunkSize);
        for (int i = 0; i < chunkSize; i++) {
            I item = itemReader.read();         // 1. Đọc từng dòng (streaming)
            if (item == null) break;
            inputs.add(item);
        }

        List<O> outputs = new ArrayList<>();
        for (I in : inputs) {
            O out = itemProcessor.process(in);  // 2. Xử lý / validate từng dòng
            if (out != null) outputs.add(out);  //    (trả null = lọc bỏ dòng này)
        }

        itemWriter.write(new Chunk<>(outputs)); // 3. Ghi 1 lượt (JDBC Batch)
        // 4. Lưu vị trí con trỏ vào BATCH_STEP_EXECUTION_CONTEXT rồi COMMIT!
    });

    // ⚡ CƠ CHẾ SCAN MODE (Ít người biết khi dùng .skip() ở bước write):
    // Nếu itemWriter.write(1000 dòng) ném lỗi skip-able (VD: DuplicateKeyException ở 1 dòng),
    // DB không biết dòng nào trong 1000 dòng gây lỗi -> Spring Batch TỰ ĐỘNG:
    //   (a) Rollback cả chunk 1000 dòng,
    //   (b) Chuyển sang SCAN MODE: tách chunk thành 1000 transaction nhỏ (chunkSize = 1),
    //   (c) Chạy từng dòng 1-by-1 để tìm ĐÚNG dòng lỗi -> Skip dòng đó & Commit 999 dòng đúng!
}`;

const OFFICIAL_SOURCES = [
  {
    title: "TERASOLUNA Batch Framework 5.8 — Architecture & Async (Resident) Batch",
    desc: "Tài liệu chuẩn công nghiệp của NTT DATA (xây trên Spring Batch) phân loại chi tiết Synchronous (Non-Resident) và Asynchronous Polling (Resident) Batch (Chương 2 & Chương 8).",
    url: "https://terasoluna-batch.github.io/guideline/current/ja/Ch02_index.html",
  },
  {
    title: "Spring Batch 5 Official Reference Documentation",
    desc: "Tài liệu gốc từ Spring về Domain Language (Job/JobInstance/JobExecution), Chunk Processing, @StepScope, Skip/Retry & Restartability.",
    url: "https://docs.spring.io/spring-batch/reference/",
  },
  {
    title: "Kubernetes Official Docs — CronJob vs Deployment & Graceful Shutdown",
    desc: "Hướng dẫn chạy tác vụ định kỳ (Non-Resident -> CronJob) so với tiến trình thường trú liên tục (Resident -> Deployment + SIGTERM).",
    url: "https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/",
  },
  {
    title: "PostgreSQL Official Docs — Explicit Locking (FOR UPDATE SKIP LOCKED)",
    desc: "Kỹ thuật chuẩn để nhiều Resident Batch worker cùng poll 1 bảng hàng đợi DB mà không bao giờ đụng nhau.",
    url: "https://www.postgresql.org/docs/current/explicit-locking.html",
  },
];

export default function BatchJobTab() {
  const [subTab, setSubTab] = useState<BatchSubTab>("workflow");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Visual Workflow Interactive State
  const [wfTab, setWfTab] = useState<"non-resident" | "resident">(
    "non-resident"
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string>("nr-1");

  const activeWfNodes =
    wfTab === "non-resident" ? NON_RESIDENT_WORKFLOW : RESIDENT_WORKFLOW;
  const activeWfNode =
    activeWfNodes.find((n) => n.id === selectedNodeId) || activeWfNodes[0];

  // Interactive Flow Simulator state
  const [simMode, setSimMode] = useState<"non-resident" | "resident">(
    "non-resident"
  );
  const [simStepIdx, setSimStepIdx] = useState<number>(0);
  const [simPlaying, setSimPlaying] = useState<boolean>(false);

  const activeSimSteps =
    simMode === "non-resident" ? NON_RESIDENT_FLOW_STEPS : RESIDENT_FLOW_STEPS;
  const activeSimStep = activeSimSteps[simStepIdx] || activeSimSteps[0];

  useEffect(() => {
    if (!simPlaying) return;
    const t = setInterval(() => {
      setSimStepIdx((prev) => {
        if (prev >= activeSimSteps.length - 1) {
          setSimPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2400);
    return () => clearInterval(t);
  }, [simPlaying, activeSimSteps.length]);

  // Interactive Decision Helper
  const [frequency, setFrequency] = useState<"daily" | "minutes" | "seconds">(
    "daily"
  );
  const [volume, setVolume] = useState<"huge" | "small">("huge");
  const [trigger, setTrigger] = useState<"schedule" | "event">("schedule");

  const recommendation = (() => {
    let residentScore = 0;
    if (frequency === "seconds") residentScore += 2;
    else if (frequency === "minutes") residentScore += 1;
    if (volume === "small") residentScore += 1;
    if (trigger === "event") residentScore += 2;

    if (residentScore >= 3) {
      return {
        pick: "Resident Batch (Thường trú — 常駐)",
        color: "#8b5cf6",
        reason:
          "Bài toán có tần suất cao / kích hoạt theo sự kiện và yêu cầu độ trễ thấp. Giữ JVM chạy nền giúp loại bỏ 3–10 giây chi phí khởi động JVM/Spring Context ở mỗi lần chạy và tận dụng JIT đã warm-up.",
        infra:
          "Spring Boot Daemon / Kubernetes Deployment + DB Polling (`FOR UPDATE SKIP LOCKED` + `locked_until`) hoặc Kafka Consumer.",
      };
    }
    return {
      pick: "Non-Resident Batch (Không thường trú — 非常駐)",
      color: "#3b82f6",
      reason:
        "Bài toán chạy theo lịch cố định (hàng ngày/giờ) với khối lượng dữ liệu lớn. Bật JVM lên xử lý Chunk rồi tắt hẳn giúp giải phóng 100% RAM khi không chạy và miễn nhiễm với Memory Leak dài ngày.",
      infra:
        "Spring Batch CLI Jar + `System.exit(SpringApplication.exit(ctx))` + Cron / JP1 / Control-M / Kubernetes CronJob.",
    };
  })();

  const quizCorrect = BATCH_QUIZ.filter(
    (q) => quizAnswers[q.id] === q.correctIndex
  ).length;

  return (
    <div className="tx-container">
      {/* Banner */}
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">
            ⚙️ ENTERPRISE JAVA BATCH ARCHITECTURE (SPRING BATCH 5 / TERASOLUNA)
          </div>
          <h2 className="algo-overview-title">
            Resident (Thường trú) vs Non-Resident (Không thường trú) Batch Job
          </h2>
          <p className="algo-overview-subtitle">
            Cẩm nang đầy đủ từ thuật ngữ cốt lõi, so sánh kiến trúc JVM, Chunk Transaction Boundary, SQL `SKIP LOCKED`, Kubernetes YAML đến 7 cạm bẫy Production & Quiz kiểm tra.
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="academy-mode-tabs">
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "glossary" ? "active" : ""}`}
          onClick={() => setSubTab("glossary")}
        >
          📖 0. Từ điển Batch ({BATCH_GLOSSARY.length})
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "overview" ? "active" : ""}`}
          onClick={() => setSubTab("overview")}
        >
          ⚖️ 1. So sánh & Chọn nhanh
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "workflow" ? "active" : ""}`}
          onClick={() => setSubTab("workflow")}
        >
          🔀 2. Workflow Trực Quan
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "architecture" ? "active" : ""}`}
          onClick={() => setSubTab("architecture")}
        >
          🔄 3. Mô phỏng, Chunk TX & Code
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "pitfalls" ? "active" : ""}`}
          onClick={() => setSubTab("pitfalls")}
        >
          ⚠️ 4. 7 Cạm bẫy Production
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "quiz" ? "active" : ""}`}
          onClick={() => setSubTab("quiz")}
        >
          🧠 5. Quiz ({BATCH_QUIZ.length})
        </button>
      </div>

      {/* ═══════════════════════════════════════════
          SUB-TAB 0: GLOSSARY
      ═══════════════════════════════════════════ */}
      {subTab === "glossary" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              📖 8 Khái niệm nền tảng bắt buộc biết trong Java Batch (Spring Batch 5 / TERASOLUNA)
            </h4>
            <div className="tx-attr-grid">
              {BATCH_GLOSSARY.map((g) => (
                <div key={g.term} className="tx-attr-card">
                  <div className="tx-attr-top">
                    <strong style={{ color: "var(--text-primary)", fontSize: "15px" }}>
                      {g.term}
                    </strong>
                    <span className="algo-pattern-tag">{g.category}</span>
                  </div>
                  <p className="practice-desc" style={{ whiteSpace: "pre-line" }}>
                    {g.definition}
                  </p>
                  <div className="academy-callout callout-tip">
                    💡 <strong>Ví dụ dễ hiểu:</strong> {g.analogy}
                  </div>
                  <a
                    href={g.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="algo-knowledge-link"
                    style={{ alignSelf: "flex-start", textDecoration: "none" }}
                  >
                    🔗 Nguồn: {g.sourceLabel} ↗
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          SUB-TAB 1: OVERVIEW, COMPARISON & HELPER
      ═══════════════════════════════════════════ */}
      {subTab === "overview" && (
        <div className="tx-section-stack">
          <div className="tx-attr-grid">
            <div className="tx-attr-card">
              <div className="tx-attr-top">
                <strong style={{ color: "#93c5fd", fontSize: "16px" }}>
                  ⏱️ Non-Resident Batch (Không thường trú · 非常駐)
                </strong>
                <span className="algo-pattern-tag">Short-lived JVM</span>
              </div>
              <p className="practice-desc">
                Mỗi khi đến giờ chạy (do Cron, JP1, Control-M hoặc K8s CronJob kích hoạt), hệ điều hành <strong>khởi động một tiến trình JVM hoàn toàn mới</strong>, nạp Spring Context, chạy xong Spring Batch Job (Chunk / Tasklet), ghi trạng thái vào <code>JobRepository</code> rồi <strong>tắt hẳn JVM</strong>.
              </p>
              <div className="academy-callout callout-info">
                💡 <strong>Ví dụ đời thường:</strong> Thuê xe tải chở hàng lúc 2 giờ sáng; chở xong trả xe, không tốn tiền thuê bãi đỗ ban ngày.
              </div>
            </div>

            <div className="tx-attr-card">
              <div className="tx-attr-top">
                <strong style={{ color: "#c4b5fd", fontSize: "16px" }}>
                  🔄 Resident Batch (Thường trú · 常駐)
                </strong>
                <span className="algo-pattern-tag">Long-running Daemon</span>
              </div>
              <p className="practice-desc">
                Tiến trình JVM được bật lên 1 lần và <strong>nằm thường trú 24/7 trong RAM</strong>. Sau khi xử lý xong 1 yêu cầu, JVM KHÔNG tắt mà tiếp tục vòng lặp <strong>Polling bảng hàng đợi DB</strong> hoặc <strong>lắng nghe Message Queue (Kafka/JMS)</strong> để xử lý gần thời gian thực.
              </p>
              <div className="academy-callout callout-tip">
                💡 <strong>Ví dụ đời thường:</strong> Nhân viên trực tổng đài 24/7 — có cuộc gọi (đơn hàng/yêu cầu xuất file) là nhấc máy xử lý ngay trong tích tắc, không mất công đi từ nhà đến công ty mỗi lần có khách!
              </div>
            </div>
          </div>

          {/* Interactive Decision Helper */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              🧭 Công cụ chọn nhanh: Bài toán của bạn nên dùng Resident hay Non-Resident?
            </h4>
            <div className="tx-builder-grid">
              <div className="tx-builder-controls">
                <label className="tx-field">
                  <span>1. Tần suất chạy</span>
                  <select
                    className="tx-select"
                    value={frequency}
                    onChange={(e) =>
                      setFrequency(
                        e.target.value as "daily" | "minutes" | "seconds"
                      )
                    }
                  >
                    <option value="daily">Hàng ngày / Hàng tuần / Cuối tháng</option>
                    <option value="minutes">Mỗi 5 – 30 phút</option>
                    <option value="seconds">Liên tục (mỗi vài giây / tức thời)</option>
                  </select>
                </label>

                <label className="tx-field">
                  <span>2. Cơ chế kích hoạt (Trigger)</span>
                  <select
                    className="tx-select"
                    value={trigger}
                    onChange={(e) =>
                      setTrigger(e.target.value as "schedule" | "event")
                    }
                  >
                    <option value="schedule">Lịch cố định (Time-based Schedule)</option>
                    <option value="event">Theo yêu cầu user / DB Queue / Kafka Event</option>
                  </select>
                </label>

                <label className="tx-field">
                  <span>3. Khối lượng dữ liệu mỗi lần chạy</span>
                  <select
                    className="tx-select"
                    value={volume}
                    onChange={(e) =>
                      setVolume(e.target.value as "huge" | "small")
                    }
                  >
                    <option value="huge">Lớn (hàng trăm nghìn – hàng triệu dòng)</option>
                    <option value="small">Nhỏ / Micro-batch (từng yêu cầu lẻ)</option>
                  </select>
                </label>
              </div>

              <div className="tx-builder-preview">
                <div
                  className="tx-attr-card"
                  style={{ borderColor: recommendation.color }}
                >
                  <span className="algo-mins">KHUYẾN NGHỊ KIẾN TRÚC</span>
                  <h4
                    className="academy-sec-heading"
                    style={{ color: recommendation.color }}
                  >
                    🎯 {recommendation.pick}
                  </h4>
                  <p className="practice-desc">{recommendation.reason}</p>
                  <div className="academy-callout callout-tip">
                    🏗️ <strong>Hạ tầng đề xuất:</strong> {recommendation.infra}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 8-Criteria Comparison Table */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              ⚖️ Bảng so sánh chi tiết 8 tiêu chí: Non-Resident vs Resident
            </h4>
            <div className="academy-table-scroll">
              <table className="academy-bigo-table">
                <thead>
                  <tr>
                    <th>Tiêu chí</th>
                    <th>Non-Resident Batch (非常駐)</th>
                    <th>Resident Batch (常駐)</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((r) => (
                    <tr key={r.feature}>
                      <td style={{ whiteSpace: "normal", minWidth: "170px" }}>
                        <strong>{r.feature}</strong>
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "240px" }}>
                        {r.nonResident}
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "240px" }}>
                        {r.resident}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          SUB-TAB 2: VISUAL INTERACTIVE WORKFLOW DIAGRAM
      ═══════════════════════════════════════════ */}
      {subTab === "workflow" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <div>
                <h4 className="practice-sec-title">
                  🔀 Sơ đồ Workflow Trực Quan — Click vào từng bước để xem chi tiết Input / Output / Java API
                </h4>
                <p className="algo-overview-subtitle" style={{ marginTop: "4px" }}>
                  So sánh luồng sống <strong>Bật → Chạy → Tắt (Non-Resident)</strong> và luồng vòng lặp thường trú <strong>Sống 24/7 → Poll → Xử lý → Lặp lại (Resident)</strong>.
                </p>
              </div>
              <div className="algo-filter-pills">
                <button
                  type="button"
                  className={`kb-filter-pill ${wfTab === "non-resident" ? "active" : ""}`}
                  onClick={() => {
                    setWfTab("non-resident");
                    setSelectedNodeId(NON_RESIDENT_WORKFLOW[0].id);
                  }}
                >
                  ⏱️ Workflow Non-Resident
                </button>
                <button
                  type="button"
                  className={`kb-filter-pill ${wfTab === "resident" ? "active" : ""}`}
                  onClick={() => {
                    setWfTab("resident");
                    setSelectedNodeId(RESIDENT_WORKFLOW[0].id);
                  }}
                >
                  🔄 Workflow Resident
                </button>
              </div>
            </div>

            <div className="wf-layout">
              {/* Left: Visual Flowchart */}
              <div className="wf-canvas">
                {activeWfNodes.map((node, idx) => {
                  const isSelected = node.id === activeWfNode.id;
                  return (
                    <div key={node.id} className="wf-step-wrap">
                      <button
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        className={`wf-node kind-${node.kind} ${isSelected ? "selected" : ""}`}
                      >
                        <div className="wf-node-head">
                          <span className="wf-step-num">Bước {node.step}</span>
                          <span className="wf-kind-pill">
                            {node.kind === "start" && "🚀 START"}
                            {node.kind === "process" && "⚙️ PROCESS"}
                            {node.kind === "decision" && "◇ DECISION"}
                            {node.kind === "loop" && "🔁 CHUNK LOOP"}
                            {node.kind === "end" &&
                              (wfTab === "non-resident"
                                ? "🛑 EXIT JVM"
                                : "↩️ LOOP 24/7")}
                          </span>
                        </div>
                        <div className="wf-node-title">{node.title}</div>
                        <div className="wf-node-sub">{node.subtitle}</div>

                        {node.branches && (
                          <div className="wf-branches">
                            {node.branches.map((b, bIdx) => (
                              <div
                                key={bIdx}
                                className={`wf-branch tone-${b.tone}`}
                              >
                                <strong>{b.condition}:</strong> {b.outcome}
                              </div>
                            ))}
                          </div>
                        )}
                      </button>

                      {idx < activeWfNodes.length - 1 && (
                        <div className="wf-arrow">↓</div>
                      )}
                    </div>
                  );
                })}
                {wfTab === "resident" && (
                  <div className="wf-loopback-banner">
                    ↩️ JVM KHÔNG TẮT — Quay lại Bước 2 (Kiểm tra SIGTERM → Poll chu kỳ tiếp theo)
                  </div>
                )}
              </div>

              {/* Right: Node Inspector Panel */}
              <div className="wf-inspector">
                <div className="practice-detail-badges">
                  <span className="algo-pattern-tag">
                    {wfTab === "non-resident"
                      ? "Non-Resident"
                      : "Resident (Daemon)"}
                  </span>
                  <span className="practice-tier tier-starter">
                    Bước {activeWfNode.step} / {activeWfNodes.length}
                  </span>
                </div>
                <h4 className="academy-sec-heading">{activeWfNode.title}</h4>
                <p className="practice-desc">{activeWfNode.subtitle}</p>

                <div className="tx-method-item">
                  <span className="viz-var-name">🔬 Cơ chế vận hành chi tiết</span>
                  <p className="tx-method-desc">{activeWfNode.deepMechanism}</p>
                </div>

                <div className="tx-method-item">
                  <span className="viz-var-name">☕ Java / Spring Batch API</span>
                  <code className="tx-method-sig">{activeWfNode.javaApi}</code>
                </div>

                <div className="tx-method-item">
                  <span className="viz-var-name">📥 Đầu vào (Input)</span>
                  <p className="tx-method-desc">{activeWfNode.input}</p>
                </div>

                <div className="tx-method-item">
                  <span className="viz-var-name">📤 Đầu ra (Output)</span>
                  <p className="tx-method-desc">{activeWfNode.output}</p>
                </div>

                <div>
                  <div className="qna-code-header">
                    <span className="qna-code-lang">
                      💻 Code / SQL / Config chạy tại Bước {activeWfNode.step}
                    </span>
                  </div>
                  <pre className="code-block" style={{ maxHeight: "260px" }}>
                    <code>{activeWfNode.stepCode}</code>
                  </pre>
                </div>

                <div className="algo-hint-box">
                  <strong>🚨 Nếu sập ngay tại bước này (Failure & Recovery):</strong>{" "}
                  {activeWfNode.failureAndRecovery}
                </div>

                <div className="academy-callout callout-tip">
                  💡 <strong>Lưu ý vận hành Production:</strong>{" "}
                  {activeWfNode.productionNote}
                </div>

                <div className="viz-controls">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={activeWfNodes.indexOf(activeWfNode) === 0}
                    onClick={() => {
                      const i = activeWfNodes.indexOf(activeWfNode);
                      if (i > 0) setSelectedNodeId(activeWfNodes[i - 1].id);
                    }}
                  >
                    ◀ Bước trước
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={
                      activeWfNodes.indexOf(activeWfNode) ===
                      activeWfNodes.length - 1
                    }
                    onClick={() => {
                      const i = activeWfNodes.indexOf(activeWfNode);
                      if (i < activeWfNodes.length - 1)
                        setSelectedNodeId(activeWfNodes[i + 1].id);
                    }}
                  >
                    Bước tiếp ▶
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 24-Hour Operating Cost & Performance Comparison */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              📊 Đối chiếu vận hành 24 giờ thực tế: Khi nào Non-Resident / Resident thắng?
            </h4>
            <div className="academy-table-scroll">
              <table className="academy-bigo-table">
                <thead>
                  <tr>
                    <th>Kịch bản vận hành thực tế</th>
                    <th>Non-Resident (Bật → Tắt)</th>
                    <th>Resident (Sống 24/7)</th>
                    <th>Kết luận</th>
                  </tr>
                </thead>
                <tbody>
                  {TIMELINE_24H_COMPARISON.map((row) => (
                    <tr key={row.scenario}>
                      <td style={{ whiteSpace: "normal", minWidth: "180px" }}>
                        <strong>{row.scenario}</strong>
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "220px" }}>
                        {row.nonResident}
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "220px" }}>
                        {row.resident}
                      </td>
                      <td style={{ whiteSpace: "normal", color: "#6ee7b7", fontWeight: 700 }}>
                        {row.winner}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          SUB-TAB 3: ARCHITECTURE FLOW, CHUNK TX, SQL & K8S CODE
      ═══════════════════════════════════════════ */}
      {subTab === "architecture" && (
        <div className="tx-section-stack">
          {/* Interactive Step-by-Step Flow Simulator */}
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">
                🎬 Mô phỏng chạy từng bước: Phương thức hoạt động Non-Resident vs Resident
              </h4>
              <div className="algo-filter-pills">
                <button
                  type="button"
                  className={`kb-filter-pill ${simMode === "non-resident" ? "active" : ""}`}
                  onClick={() => {
                    setSimPlaying(false);
                    setSimMode("non-resident");
                    setSimStepIdx(0);
                  }}
                >
                  ⏱️ Non-Resident (7 bước)
                </button>
                <button
                  type="button"
                  className={`kb-filter-pill ${simMode === "resident" ? "active" : ""}`}
                  onClick={() => {
                    setSimPlaying(false);
                    setSimMode("resident");
                    setSimStepIdx(0);
                  }}
                >
                  🔄 Resident (7 bước)
                </button>
              </div>
            </div>

            <div className="tx-sim-header">
              <strong style={{ color: "var(--text-primary)", fontSize: "16px" }}>
                {activeSimStep.step} · {activeSimStep.actor}
              </strong>
              <code className="tx-method-sig">{activeSimStep.methodCall}</code>
            </div>

            <div className="viz-step-desc">{activeSimStep.detail}</div>

            <div className="tx-sim-boxes">
              <div className="practice-mini-card">
                <div className="viz-var-name">☕ Trạng thái Tiến trình JVM</div>
                <div className="tx-sim-val">{activeSimStep.jvmState}</div>
              </div>
              <div className="practice-mini-card">
                <div className="viz-var-name">🗄️ Trạng thái Database / Queue</div>
                <div className="tx-sim-val">{activeSimStep.dbState}</div>
              </div>
            </div>

            <div className="viz-controls">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={simStepIdx === 0}
                onClick={() => {
                  setSimPlaying(false);
                  setSimStepIdx((p) => Math.max(0, p - 1));
                }}
              >
                ◀ Lùi
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (simStepIdx >= activeSimSteps.length - 1) {
                    setSimStepIdx(0);
                    setSimPlaying(true);
                  } else {
                    setSimPlaying((p) => !p);
                  }
                }}
              >
                {simPlaying ? "⏸ Tạm dừng" : "▶ Tự chạy"}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={simStepIdx >= activeSimSteps.length - 1}
                onClick={() => {
                  setSimPlaying(false);
                  setSimStepIdx((p) =>
                    Math.min(activeSimSteps.length - 1, p + 1)
                  );
                }}
              >
                Tiếp ▶ ({simStepIdx + 1}/{activeSimSteps.length})
              </button>
            </div>
          </div>

          {/* Full Step-by-Step Breakdown Table of Active Mode */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              📋 Bảng giải phẫu đầy đủ 7 bước ({simMode === "non-resident" ? "Non-Resident Batch" : "Resident Batch"})
            </h4>
            <div className="tx-methods-list">
              {activeSimSteps.map((s, idx) => (
                <div
                  key={s.step}
                  className="tx-method-item"
                  style={
                    idx === simStepIdx
                      ? { borderColor: "var(--accent-primary)" }
                      : undefined
                  }
                >
                  <div className="tx-attr-top">
                    <span className="algo-pattern-tag">
                      {s.step} · {s.actor}
                    </span>
                    <code className="tx-method-sig">{s.methodCall}</code>
                  </div>
                  <p className="tx-method-desc" style={{ marginTop: "4px" }}>
                    {s.detail}
                  </p>
                  <code className="tx-example-line" style={{ marginTop: "4px" }}>
                    JVM: {s.jvmState} | DB: {s.dbState}
                  </code>
                </div>
              ))}
            </div>
          </div>

          <div className="academy-diagram-box">
            <div className="academy-box-label">
              📡 1. Sơ đồ kiến trúc tổng quan: Non-Resident vs Resident
            </div>
            <pre className="academy-ascii-tree">{`[A] NON-RESIDENT BATCH (Bật -> Chạy -> Tắt)
    Cron / JP1 / K8s CronJob  ──(02:00 AM)──►  [Start JVM + Spring Context (~5s)]
         │
         ▼
    JobLauncher.run(billingJob) ──► Step (Chunk = 1000 dòng / 1 Transaction)
         │                                 └──► Lưu checkpoint vào JobRepository (BATCH_*)
         ▼
    System.exit(exitCode) ──► Tắt hẳn JVM, trả 100% RAM về OS!

────────────────────────────────────────────────────────────────────────────────────────

[B] RESIDENT BATCH (JVM sống 24/7 — Async DB Polling + Lease Timeout)
    Web App ──(INSERT status='PENDING')──► [Bảng DB: batch_requests]
                                                    ▲
                                                    │ (SELECT ... FOR UPDATE SKIP LOCKED)
    [Resident Pod 1..N (JVM sống 24/7)] ────────────┘
         ├─ Không có việc ──► Ngủ 3s (KHÔNG gọi JobLauncher -> tránh phình JobRepository!)
         ├─ Có việc       ──► UPDATE status='PROCESSING', locked_until=NOW()+5m
         │                    ──► Chạy Step (@StepScope) -> UPDATE status='DONE'
         └─ Nhận SIGTERM  ──► Ngừng lấy việc mới, chờ chunk hiện tại commit -> Tắt an toàn!`}</pre>
          </div>

          {/* Chunk Processing & Transaction Boundary Diagram */}
          <div className="academy-diagram-box">
            <div className="academy-box-label">
              🔁 2. Bên trong 1 Spring Batch Chunk Step (Cơ chế Transaction, Restartability & Scan Mode)
            </div>
            <pre className="academy-ascii-tree">{`Step (chunkSize = 1000) với 3.500 bản ghi:
  ┌─ Chunk 1 (dòng 1..1000)    [BEGIN TX] -> Read x1000 -> Process x1000 -> Write(batch 1000) -> [COMMIT TX + Save Checkpoint]
  ├─ Chunk 2 (dòng 1001..2000) [BEGIN TX] -> Read x1000 -> Process x1000 -> Write(batch 1000) -> [COMMIT TX + Save Checkpoint]
  ├─ Chunk 3 (dòng 2001..3000) [BEGIN TX] -> Lỗi ở dòng 2.350! -> [ROLLBACK CHUNK 3] -> JobStatus = FAILED
  └─ (Khi Restart Job cùng JobParameters): Spring Batch đọc Checkpoint (2000) -> Bỏ qua Chunk 1 & 2, chạy tiếp từ dòng 2.001!`}</pre>
          </div>

          {/* Deep Mechanism: ChunkOrientedTasklet & Scan Mode */}
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">
                🔬 Mổ xẻ phương thức hoạt động của Chunk Loop & Scan Mode khi gặp lỗi Write
              </h4>
              <a
                href="https://docs.spring.io/spring-batch/reference/step/chunk-oriented-processing.html"
                target="_blank"
                rel="noreferrer"
                className="algo-knowledge-link"
                style={{ textDecoration: "none" }}
              >
                🔗 Spring Batch Chunk Architecture Docs ↗
              </a>
            </div>
            <pre className="code-block" style={{ borderRadius: "10px" }}>
              <code>{CHUNK_SCAN_MODE_CODE}</code>
            </pre>
          </div>

          {/* Code 1: Spring Batch 5 Chunk Step + Fault Tolerance */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              ☕ Code 1: Cấu hình Step Chunk-Oriented + @StepScope + Skip/Retry (Spring Batch 5)
            </h4>
            <pre className="code-block" style={{ borderRadius: "10px" }}>
              <code>{`@Configuration
public class BillingJobConfig {

    @Bean
    public Step billingStep(JobRepository jobRepo,
                            PlatformTransactionManager txManager,
                            ItemReader<Order> reader,
                            ItemProcessor<Order, Invoice> processor,
                            ItemWriter<Invoice> writer) {
        return new StepBuilder("billingStep", jobRepo)
            .<Order, Invoice>chunk(1000, txManager)   // 1000 dòng = 1 DB Transaction!
            .reader(reader)
            .processor(processor)
            .writer(writer)
            .faultTolerant()
            .retryLimit(3).retry(DeadlockLoserDataAccessException.class) // Tự thử lại khi đụng lock DB
            .skipLimit(100).skip(FlatFileParseException.class)           // Bỏ qua dòng CSV lỗi
            .build();
    }

    // BẮT BUỘC dùng @StepScope cho Reader/Writer có state (đặc biệt trong Resident Batch!)
    @Bean
    @StepScope
    public FlatFileItemReader<Order> orderReader(
            @Value("#{jobParameters['inputFile']}") String inputFile) {
        return new FlatFileItemReaderBuilder<Order>()
            .name("orderReader")
            .resource(new FileSystemResource(inputFile))
            .delimited().names("id", "userId", "amount")
            .targetType(Order.class)
            .build();
    }
}`}</code>
            </pre>
          </div>

          {/* Code 2: Resident SQL Queue + Poller */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              ☕ Code 2: Resident Batch — Schema bảng hàng đợi DB + Claim bằng `FOR UPDATE SKIP LOCKED` + Zombie Recovery
            </h4>
            <pre className="code-block" style={{ borderRadius: "10px" }}>
              <code>{`-- PostgreSQL / MySQL 8+ Queue Table cho Resident Batch:
CREATE TABLE batch_requests (
    id           BIGSERIAL PRIMARY KEY,
    job_name     VARCHAR(100) NOT NULL,
    payload      JSONB        NOT NULL,
    status       VARCHAR(20)  NOT NULL DEFAULT 'PENDING', -- PENDING | PROCESSING | DONE | FAILED
    worker_id    VARCHAR(64),
    locked_until TIMESTAMP,                               -- Chống Zombie Job nếu Pod crash!
    created_at   TIMESTAMP    NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_batch_req_poll ON batch_requests (status, locked_until, id);

-- Câu SQL Claim 1 việc an toàn đa Pod (KHÔNG BAO GIỜ 2 Pod lấy trùng 1 dòng):
UPDATE batch_requests
SET status = 'PROCESSING',
    worker_id = :workerId,
    locked_until = NOW() + INTERVAL '5 minutes'
WHERE id = (
    SELECT id FROM batch_requests
    WHERE status = 'PENDING'
       OR (status = 'PROCESSING' AND locked_until < NOW()) -- Tự thu hồi Zombie Job!
    ORDER BY id ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED
)
RETURNING *;`}</code>
            </pre>
          </div>

          {/* Code 3: Kubernetes CronJob vs Deployment */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              ☸️ Code 3: So sánh triển khai thực tế trên Kubernetes (CronJob vs Deployment)
            </h4>
            <div className="tx-attr-grid">
              <div className="tx-attr-card">
                <strong style={{ color: "#93c5fd" }}>
                  Non-Resident → K8s CronJob (Chạy 02:00 sáng rồi tắt)
                </strong>
                <pre className="code-block" style={{ borderRadius: "8px" }}>
                  <code>{`apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-billing-batch
spec:
  schedule: "0 2 * * *"
  concurrencyPolicy: Forbid   # Cấm chạy chồng 2 lần!
  jobTemplate:
    spec:
      backoffLimit: 2
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: billing
              image: myrepo/billing-batch:1.0
              env:
                - name: SPRING_MAIN_WEB_APPLICATION_TYPE
                  value: "none"`}</code>
                </pre>
              </div>

              <div className="tx-attr-card">
                <strong style={{ color: "#c4b5fd" }}>
                  Resident → K8s Deployment (Sống 24/7 + Graceful Shutdown)
                </strong>
                <pre className="code-block" style={{ borderRadius: "8px" }}>
                  <code>{`apiVersion: apps/v1
kind: Deployment
metadata:
  name: async-export-resident-batch
spec:
  replicas: 3                 # 3 Pod cùng poll bằng SKIP LOCKED!
  template:
    spec:
      terminationGracePeriodSeconds: 90 # Chờ chunk đang chạy xong hẳn
      containers:
        - name: export-worker
          image: myrepo/export-resident:1.0
          resources:
            limits:
              memory: "1Gi"   # Bắt buộc giới hạn & theo dõi OOM!`}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          SUB-TAB 3: 7 PRODUCTION PITFALLS
      ═══════════════════════════════════════════ */}
      {subTab === "pitfalls" && (
        <div className="tx-section-stack">
          {PITFALLS.map((p) => (
            <div key={p.id} className="mock-setup-card">
              <div className="practice-detail-badges" style={{ marginBottom: 0 }}>
                <span className="algo-pattern-tag">{p.tag}</span>
                <span className="practice-tier tier-hard">{p.severity}</span>
              </div>
              <h4 className="academy-sec-heading">{p.title}</h4>
              <div className="algo-hint-box">
                <strong>🚨 Vấn đề thực tế:</strong> {p.problem}
              </div>
              <div className="academy-callout callout-tip">
                ✅ <strong>Cách xử lý chuẩn Production:</strong> {p.solution}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ═══════════════════════════════════════════
          SUB-TAB 4: QUIZ
      ═══════════════════════════════════════════ */}
      {subTab === "quiz" && (
        <div className="tx-section-stack">
          <div className="academy-quiz-score">
            <span>
              Điểm hiện tại:{" "}
              <strong>
                {quizCorrect}/{BATCH_QUIZ.length} câu đúng
              </strong>
            </span>
            <button
              type="button"
              className="algo-text-btn"
              onClick={() => setQuizAnswers({})}
            >
              Làm lại Quiz
            </button>
          </div>

          {BATCH_QUIZ.map((q, qIdx) => {
            const chosen = quizAnswers[q.id];
            const answered = chosen !== undefined;
            return (
              <div key={q.id} className="academy-quiz-card">
                <div className="academy-quiz-q">
                  Câu {qIdx + 1}: {q.question}
                </div>
                <div className="academy-quiz-opts">
                  {q.options.map((opt, oIdx) => {
                    let cls = "academy-opt-btn";
                    if (answered) {
                      if (oIdx === q.correctIndex) cls += " correct";
                      else if (oIdx === chosen) cls += " wrong";
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        className={cls}
                        onClick={() =>
                          setQuizAnswers((prev) => ({
                            ...prev,
                            [q.id]: oIdx,
                          }))
                        }
                      >
                        <span className="academy-opt-letter">
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <div className="academy-quiz-exp">
                    <strong>Giải thích:</strong> {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Official References */}
      <div className="mock-setup-card">
        <h4 className="practice-sec-title">
          ✅ Nguồn tài liệu chính thức & đáng tin cậy (Official References)
        </h4>
        <div className="tx-attr-grid">
          {OFFICIAL_SOURCES.map((src) => (
            <a
              key={src.url}
              href={src.url}
              target="_blank"
              rel="noreferrer"
              className="tx-attr-card"
              style={{ textDecoration: "none" }}
            >
              <strong style={{ color: "#93c5fd", fontSize: "14px" }}>
                🔗 {src.title} ↗
              </strong>
              <p className="practice-desc">{src.desc}</p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
