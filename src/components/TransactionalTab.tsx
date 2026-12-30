"use client";

import { useState, useEffect } from "react";

type SubTab =
  | "playbook"
  | "glossary"
  | "history-flow"
  | "attributes"
  | "internals"
  | "simulator"
  | "quiz";

interface HistoryEra {
  era: string;
  year: string;
  title: string;
  context: string;
  howItWorked: string;
  painPoint: string;
  legacyImpact: string;
  code: string;
  sourceLabel: string;
  sourceUrl: string;
}

const BEFORE_AFTER_COMPARISON = [
  {
    criterion: "Cách mở & đóng Transaction",
    before: "Tự gọi conn.setAutoCommit(false), commit(), rollback(), close() trong try/catch/finally ở từng hàm.",
    after: "Gắn 1 dòng @Transactional; Spring AOP Proxy tự động mở/commit/rollback/cleanup.",
  },
  {
    criterion: "Chia sẻ Connection giữa các DAO/Repo",
    before: "Phải truyền tay tham số `Connection conn` qua tất cả các tầng Service -> DAO -> Helper.",
    after: "Tự động chia sẻ ngầm qua ThreadLocal (TransactionSynchronizationManager), chữ ký hàm sạch hoàn toàn.",
  },
  {
    criterion: "Chuyển đổi công nghệ DB (JDBC -> JPA)",
    before: "Phải viết lại toàn bộ code quản lý Connection/Session ở mọi Service.",
    after: "Chỉ đổi Bean PlatformTransactionManager (DataSourceTransactionManager -> JpaTransactionManager), code Service giữ nguyên 100%.",
  },
  {
    criterion: "Rủi ro rò rỉ kết nối (Connection Leak)",
    before: "Rất cao: chỉ cần quên close() trong 1 nhánh catch/return là cạn Connection Pool.",
    after: "Gần như bằng 0: TransactionAspectSupport luôn giải phóng ThreadLocal và trả Connection về HikariCP ở khối finally.",
  },
  {
    criterion: "Viết Unit Test",
    before: "Với EJB cũ phải dựng cả Application Server (WebLogic/JBoss); với JDBC phải mock Connection phức tạp.",
    after: "Service là POJO thuần -> Unit Test bằng JUnit/Mockito chạy trong vài mili-giây.",
  },
  {
    criterion: "Xử lý Transaction lồng nhau (Nested)",
    before: "Tự quản lý tay cờ trạng thái, Savepoint, hoặc mở Connection thứ 2 cực kỳ dễ gây bug.",
    after: "Khai báo trực tiếp bằng Propagation (REQUIRED, REQUIRES_NEW, NESTED).",
  },
];

const TX_HISTORY_ERAS: HistoryEra[] = [
  {
    era: "Kỷ nguyên 1",
    year: "1997 — JDBC 1.0 / 2.0",
    title: "Quản lý Transaction thủ công bằng Raw JDBC",
    context:
      "Giai đoạn đầu của Java doanh nghiệp, JDBC cung cấp API thấp làm việc trực tiếp với Database Driver. Chưa có khái niệm IoC Container hay AOP.",
    howItWorked:
      "Mỗi khi cần đảm bảo 2 câu lệnh SQL cùng thành công hoặc cùng hủy, lập trình viên phải tự xin `Connection` từ `DriverManager`/`DataSource`, tự gọi `conn.setAutoCommit(false)`, truyền biến `conn` xuống từng hàm DAO, rồi tự viết khối `try / catch / finally` lồng nhau để `commit()`, `rollback()` và `close()`.",
    painPoint:
      "1) 30–40 dòng boilerplate lặp lại ở mọi nghiệp vụ. 2) Nếu `conn.rollback()` tự nó ném `SQLException` hoặc quên đóng `PreparedStatement`/`Connection`, DB bị rò rỉ kết nối (Connection Leak) và sập sau vài giờ chạy. 3) Chữ ký mọi hàm DAO đều bị ô nhiễm bởi tham số `Connection conn`.",
    legacyImpact:
      "Dù lỗi thời trong code ứng dụng, cơ chế `setAutoCommit(false) -> commit() -> rollback()` của JDBC VẪN là nền móng vật lý mà Spring `@Transactional` gọi bên dưới ngày nay.",
    code: `// Cách làm TRƯỚC ĐÂY (Raw JDBC thuần — dài dòng & rất dễ rò rỉ connection):
Connection conn = null;
try {
    conn = dataSource.getConnection();
    conn.setAutoCommit(false);              // 1. Tự tắt autoCommit
    orderDao.insert(conn, order);           // 2. Phải truyền tay conn vào từng DAO!
    walletDao.debit(conn, userId, amount);  // 3. Quên truyền conn -> chạy khác TX!
    conn.commit();                          // 4. Tự commit
} catch (SQLException ex) {
    if (conn != null) {
        try { conn.rollback(); } catch (SQLException ignored) {} // 5. Tự rollback
    }
    throw new RuntimeException(ex);
} finally {
    if (conn != null) {
        try { conn.close(); } catch (SQLException ignored) {}    // 6. Tự đóng
    }
}`,
    sourceLabel: "Oracle Java Docs — JDBC Transactions",
    sourceUrl: "https://docs.oracle.com/javase/tutorial/jdbc/basics/transactions.html",
  },
  {
    era: "Kỷ nguyên 2",
    year: "1999–2002 — J2EE / EJB 1.x–2.x",
    title: "EJB Container-Managed Transactions (CMT) & XML khổng lồ",
    context:
      "Để giải quyết code JDBC lặp lại và hỗ trợ giao dịch phân tán (JTA / 2-Phase Commit), Sun Microsystems ra mắt EJB (Enterprise JavaBeans) chạy trong Application Server (WebLogic, WebSphere, JBoss).",
    howItWorked:
      "Application Server tạo một lớp bọc quanh EJB Bean và đọc luật Transaction từ file XML `ejb-jar.xml` (Container-Managed Transactions). Lập trình viên khai báo `<trans-attribute>Required</trans-attribute>` thay vì viết JDBC thủ công.",
    painPoint:
      "Bắt buộc class phải kế thừa interface nặng nề của EJB (`SessionBean`, `EJBHome`, `EJBObject`), phải đóng gói EAR/WAR deploy lên server nặng hàng trăm MB khởi động mất vài phút, và gần như không thể chạy Unit Test bên ngoài container. Chính nỗi đau này đã khiến **Rod Johnson** viết cuốn *Expert One-on-One J2EE Design and Development* (2002) và tạo ra Spring!",
    legacyImpact:
      "Các thuật ngữ `Required`, `RequiresNew`, `Supports`, `Mandatory`, `NotSupported`, `Never` và quy tắc **chỉ tự rollback với Unchecked Exception** của Spring ngày nay thực chất được kế thừa trực tiếp từ chuẩn EJB CMT!",
    code: `<!-- Trước đây phải cấu hình XML dài dòng trong ejb-jar.xml -->
<assembly-descriptor>
  <container-transaction>
    <method>
      <ejb-name>OrderServiceBean</ejb-name>
      <method-name>checkout</method-name>
    </method>
    <trans-attribute>Required</trans-attribute>
  </container-transaction>
</assembly-descriptor>`,
    sourceLabel: "Spring Framework Overview — History of Spring (Rod Johnson)",
    sourceUrl: "https://docs.spring.io/spring-framework/reference/overview.html#overview-history",
  },
  {
    era: "Kỷ nguyên 3",
    year: "2003–2005 — Spring 1.x",
    title: "Spring AOP Proxy + XML (<tx:advice>) trên POJO thuần",
    context:
      "Spring 1.0 (2004) ra đời với triết lý đột phá: mang sức mạnh quản lý Transaction khai báo (Declarative) của EJB xuống các class Java thuần (POJO) chạy nhẹ trên Tomcat.",
    howItWorked:
      "Spring giới thiệu 2 trụ cột kiến trúc còn sống đến tận hôm nay: (1) Strategy Pattern `PlatformTransactionManager` trừu tượng hóa JDBC, Hibernate, JTA; và (2) **AOP Proxy** (`TransactionProxyFactoryBean` / `<tx:advice>`) chặn lời gọi hàm để mở và đóng TX tự động.",
    painPoint:
      "Code Java đã cực kỳ sạch và dễ test bằng JUnit, nhưng cấu hình Transaction vẫn nằm tách biệt trong file `applicationContext.xml` dựa trên pattern tên hàm (`get*`, `save*`). Khi dev đổi tên hàm trong Java mà quên sửa XML, Transaction âm thầm biến mất!",
    legacyImpact:
      "Định hình hoàn chỉnh kiến trúc AOP Proxy + `PlatformTransactionManager` + `TransactionSynchronizationManager` (ThreadLocal).",
    code: `<!-- Spring 1.x / 2.0 XML Declarative Transaction -->
<tx:advice id="txAdvice" transaction-manager="txManager">
  <tx:attributes>
    <tx:method name="get*" read-only="true"/>
    <tx:method name="*" propagation="REQUIRED"/>
  </tx:attributes>
</tx:advice>
<aop:config>
  <aop:pointcut id="serviceOps" expression="execution(* com.app.service.*.*(..))"/>
  <aop:advisor advice-ref="txAdvice" pointcut-ref="serviceOps"/>
</aop:config>`,
    sourceLabel: "Spring Framework Docs — Understanding AOP Transaction Model",
    sourceUrl: "https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-decl-explained.html",
  },
  {
    era: "Kỷ nguyên 4",
    year: "2006–Nay — Spring 2.0+ / Spring Boot 3 & Java 21",
    title: "@Transactional Annotation, HikariCP & Auto-Configuration",
    context:
      "Java 5 ra mắt Annotation (2004) mở đường cho Spring 2.0 (2006) giới thiệu `@Transactional`. Đến thời Spring Boot, toàn bộ hạ tầng `HikariCP` + `JpaTransactionManager` + CGLIB Proxy được tự động bật sẵn.",
    howItWorked:
      "Chỉ cần đặt `@Transactional` ngay trên method hoặc class Java. Spring Boot tự quét bean, sinh CGLIB Proxy lúc khởi động, mượn Connection từ HikariCP, gắn vào ThreadLocal và xử lý trọn vẹn vòng đời giao dịch. Với hệ thống Non-blocking/WebFlux (Spring 5.2+), Spring bổ sung thêm `ReactiveTransactionManager`.",
    painPoint:
      "Vì quá tiện lợi nên lập trình viên dễ coi nó như 'phép màu' mà quên mất cơ chế Proxy & Connection Pool bên dưới -> hay dính bẫy Self-Invocation, Checked Exception không rollback, gọi HTTP API trong TX làm cạn HikariCP, hoặc `REQUIRES_NEW` gây Pool Deadlock.",
    legacyImpact:
      "Trở thành tiêu chuẩn công nghiệp cho Java Backend. Hiểu rõ lịch sử từ JDBC -> EJB -> Spring AOP giúp bạn giải thích được MỌI hành vi kỳ lạ của `@Transactional` trong phòng phỏng vấn!",
    code: `// Hiện đại (Spring Boot 3): 1 dòng duy nhất thay cho 40 dòng JDBC & XML!
@Service
public class OrderService {
    @Transactional(rollbackFor = Exception.class, timeout = 15)
    public void checkout(Order order) {
        orderRepo.save(order);
        walletRepo.debit(order.getUserId(), order.getTotal());
    }
}`,
    sourceLabel: "Spring Framework Official Docs — Using @Transactional",
    sourceUrl: "https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html",
  },
];

interface DetailedFlowStep {
  step: string;
  actor: string;
  methodCall: string;
  whatHappens: string;
  sqlOrResource: string;
}

const PROPAGATION_MATRIX = [
  {
    mode: "REQUIRED (Mặc định)",
    noOuterTx: "Mở TX mới (Conn #1)",
    hasOuterTx: "Tham gia TX cha (dùng chung Conn #1)",
    connections: "1 Connection",
    childThrows:
      "Đánh dấu TX chung là rollback-only -> cả cha & con đều rollback (cha catch vẫn bị UnexpectedRollbackException)",
    useCase: "90% nghiệp vụ CRUD, đặt hàng, thanh toán.",
  },
  {
    mode: "REQUIRES_NEW",
    noOuterTx: "Mở TX mới (Conn #1)",
    hasOuterTx: "Tạm dừng (suspend) TX cha, mở TX mới trên Conn #2 độc lập",
    connections: "2 Connections đồng thời!",
    childThrows:
      "Chỉ TX con rollback. TX cha nếu try-catch vẫn commit bình thường.",
    useCase:
      "Ghi Audit Log, lịch sử gọi API, lưu trạng thái lỗi thanh toán kể cả khi TX chính hủy.",
  },
  {
    mode: "NESTED",
    noOuterTx: "Mở TX mới (Conn #1)",
    hasOuterTx: "Tạo JDBC Savepoint trên CÙNG Conn #1 của TX cha",
    connections: "1 Connection",
    childThrows:
      "Rollback về Savepoint (cha vẫn commit phần trước được). Nếu cha rollback -> con cũng mất theo.",
    useCase:
      "Batch import từng dòng (lỗi 1 dòng quay về Savepoint), chỉ hỗ trợ tốt với JDBC.",
  },
  {
    mode: "SUPPORTS",
    noOuterTx: "Chạy KHÔNG có TX (autoCommit=true)",
    hasOuterTx: "Tham gia TX cha",
    connections: "0 hoặc 1",
    childThrows:
      "Nếu có TX cha -> rollback TX cha; nếu không -> không rollback.",
    useCase: "Hàm đọc thuần túy không bắt buộc phải có TX.",
  },
  {
    mode: "MANDATORY",
    noOuterTx: "Ném IllegalTransactionStateException ngay lập tức",
    hasOuterTx: "Tham gia TX cha",
    connections: "1 (dùng của cha)",
    childThrows: "Đánh dấu rollback-only trên TX cha.",
    useCase:
      "Hàm nội bộ (VD: trừ số dư) bắt buộc chỉ được gọi bên trong 1 TX đã mở sẵn.",
  },
  {
    mode: "NOT_SUPPORTED",
    noOuterTx: "Chạy KHÔNG có TX",
    hasOuterTx: "Tạm dừng (suspend) TX cha, chạy không TX rồi khôi phục TX cha",
    connections: "Giữ Conn cha ở trạng thái suspended",
    childThrows: "Hàm con không có TX để rollback.",
    useCase:
      "Đoạn xử lý đọc báo cáo nặng hoặc tác vụ không cần TX nằm giữa luồng lớn.",
  },
  {
    mode: "NEVER",
    noOuterTx: "Chạy KHÔNG có TX",
    hasOuterTx: "Ném IllegalTransactionStateException ngay lập tức",
    connections: "0",
    childThrows: "Không có TX.",
    useCase:
      "Chặn tuyệt đối việc gọi hàm (VD: gọi HTTP dài / DDL) bên trong một TX đang mở.",
  },
];

const SPRING_SOURCE_TRACE = `// Mã nguồn rút gọn trung thực từ Spring Framework:
// org.springframework.transaction.interceptor.TransactionAspectSupport
protected Object invokeWithinTransaction(Method method, Class<?> targetClass, InvocationCallback invocation) {
    // 1. Đọc metadata từ @Transactional (propagation, isolation, rollbackFor, timeout...)
    TransactionAttribute txAttr = getTransactionAttributeSource().getTransactionAttribute(method, targetClass);
    PlatformTransactionManager tm = determineTransactionManager(txAttr);

    // 2. Mở TX mới HOẶC tham gia TX cũ (cũng là nơi gắn Connection vào ThreadLocal!)
    TransactionInfo txInfo = createTransactionIfNecessary(tm, txAttr, joinpointIdentification);

    Object retVal;
    try {
        // 3. CHẠY CODE NGHIỆP VỤ THẬT CỦA BẠN (OrderService.checkout)
        retVal = invocation.proceedWithInvocation();
    } catch (Throwable ex) {
        // 4A. Có Exception -> kiểm tra txAttr.rollbackOn(ex):
        //     - true (RuntimeException / Error / khớp rollbackFor) -> tm.rollback(txInfo.status)
        //     - false (Checked Exception không khai báo rollbackFor) -> tm.commit(txInfo.status) !!
        completeTransactionAfterThrowing(txInfo, ex);
        throw ex;
    } finally {
        // 5. LUÔN khôi phục ThreadLocal cũ (nếu lồng nhau) hoặc xóa sạch ThreadLocal
        cleanupTransactionInfo(txInfo);
    }

    // 4B. Không có Exception -> tm.commit(txInfo.status):
    //     - Nếu status.isRollbackOnly() == true -> rollback & ném UnexpectedRollbackException!
    //     - Nếu status.isNewTransaction() == true -> Hibernate flush() + conn.commit() + trả HikariCP
    commitTransactionAfterReturning(txInfo);
    return retVal;
}`;

const DB_ENGINE_INTERNALS = [
  {
    stage: "1. Khi nhận BEGIN / setAutoCommit(false)",
    detail:
      "Database cấp một Transaction ID (TXID) cho phiên làm việc trên Conn #1. Ở mức REPEATABLE READ (MySQL InnoDB) hoặc READ COMMITTED (PostgreSQL), DB khởi tạo MVCC Read View (bức ảnh chụp trạng thái dữ liệu tại thời điểm đó để đảm bảo cô lập).",
  },
  {
    stage: "2. Khi chạy UPDATE wallets SET balance = balance - 100 WHERE id = 5",
    detail:
      "• DB gắn Row-level Exclusive Lock (X-Lock) lên đúng dòng id = 5 (TX khác muốn UPDATE dòng 5 phải xếp hàng chờ, nhưng TX khác chạy SELECT vẫn đọc được bản cũ không bị chặn!).\n• Ghi giá trị cũ (balance = 500) vào Undo Log (để sẵn sàng hoàn tác nếu ROLLBACK, và phục vụ MVCC cho các TX khác đọc).\n• Ghi thay đổi mới (balance = 400) vào Buffer Pool (RAM) và Redo Log / WAL (Write-Ahead Log).",
  },
  {
    stage: "3A. Khi nhận COMMIT",
    detail:
      "DB chỉ cần ghi tuần tự bản ghi COMMIT xuống WAL / Redo Log trên đĩa (fsync — cực nhanh vì ghi tuần tự, đạt tính Durability của ACID!), sau đó nhả toàn bộ Row Lock (X-Lock) ngay lập tức để các TX đang xếp hàng chạy tiếp.",
  },
  {
    stage: "3B. Khi nhận ROLLBACK",
    detail:
      "DB đọc ngược Undo Log, khôi phục balance từ 400 về lại 500 trong Buffer Pool, đánh dấu TXID là đã hủy, và nhả toàn bộ Row Lock (X-Lock).",
  },
];

const TX_END_TO_END_FLOW: DetailedFlowStep[] = [
  {
    step: "Bước 1",
    actor: "HTTP Request -> Controller",
    methodCall: "orderService.checkout(order)",
    whatHappens:
      "Tomcat cấp 1 Worker Thread (VD: `http-nio-8080-exec-1`). Controller gọi `orderService.checkout()`, nhưng bean được Spring tiêm vào thực chất là **CGLIB Proxy** (`OrderService$$SpringCGLIB$$0`), không phải instance `OrderService` gốc.",
    sqlOrResource: "RAM: Chưa mượn Connection nào từ HikariCP (Pool 10/10 rảnh).",
  },
  {
    step: "Bước 2",
    actor: "Spring AOP Proxy",
    methodCall: "TransactionInterceptor.invoke() -> invokeWithinTransaction()",
    whatHappens:
      "Proxy chặn cuộc gọi, đọc toàn bộ metadata của `@Transactional` (`propagation`, `isolation`, `readOnly`, `timeout`, `rollbackFor`) thông qua `AnnotationTransactionAttributeSource`.",
    sqlOrResource: "Metadata: RuleBasedTransactionAttribute(REQUIRED, timeout=15s).",
  },
  {
    step: "Bước 3",
    actor: "PlatformTransactionManager",
    methodCall: "JpaTransactionManager.getTransaction(txAttr) -> doBegin()",
    whatHappens:
      "Kiểm tra `ThreadLocal` thấy chưa có TX -> quyết định tạo TX mới (`isNewTransaction = true`). Mượn 1 physical Connection từ **HikariCP**, tạo Hibernate `EntityManager` (`Session`), tắt `autoCommit` và áp dụng `isolation` / `readOnly`.",
    sqlOrResource: "JDBC/DB: conn.setAutoCommit(false);  BEGIN; (HikariCP còn 9/10 rảnh)",
  },
  {
    step: "Bước 4",
    actor: "TransactionSynchronizationManager",
    methodCall: "bindResource(dataSource, connHolder) & bindResource(emf, emHolder)",
    whatHappens:
      "Gắn `ConnectionHolder` và `EntityManagerHolder` vào **`ThreadLocal`** của đúng luồng `http-nio-8080-exec-1`. Đây là cầu nối giúp mọi Repository bên dưới tự tìm thấy cùng 1 Connection mà không cần truyền tham số.",
    sqlOrResource: "ThreadLocal[exec-1] = { DataSource -> Conn#1, EMF -> EM#1 }",
  },
  {
    step: "Bước 5",
    actor: "Target Bean (OrderService)",
    methodCall: "orderRepo.save(order)  &  walletRepo.debit(...)",
    whatHappens:
      "Chạy code nghiệp vụ thật của bạn. Các Repository gọi `getResource()` lấy đúng `EM#1` & `Conn#1` từ ThreadLocal. Lưu ý cơ chế **Write-Behind của Hibernate**: các thay đổi trên Entity được gom tạm trong `PersistenceContext` (chưa chắc đã bắn `UPDATE` ngay lập tức, trừ khi dùng `GenerationType.IDENTITY` cần bắn `INSERT` ngay để lấy ID).",
    sqlOrResource: "PersistenceContext giữ Entity 'Order' & 'Wallet' (Dirty Checking bật).",
  },
  {
    step: "Bước 6A (Thành công)",
    actor: "Hibernate Flush & Commit",
    methodCall: "commitTransactionAfterReturning() -> JpaTransactionManager.commit()",
    whatHappens:
      "Hàm chạy xong không ném lỗi. Trước khi commit, Spring kiểm tra `isRollbackOnly()`. Nếu `false` và `isNewTransaction() == true`: Hibernate chạy **`flush()`** (so sánh Dirty Checking, đẩy toàn bộ câu `INSERT`/`UPDATE` xuống DB trên `Conn#1`), sau đó gọi `conn.commit()` ghi bền vững xuống đĩa!",
    sqlOrResource: "SQL: INSERT INTO orders...; UPDATE wallets...; COMMIT;",
  },
  {
    step: "Bước 6B (Có lỗi)",
    actor: "Rollback Handler",
    methodCall: "completeTransactionAfterThrowing() -> rollbackOn(ex)",
    whatHappens:
      "Nếu có Exception thoát ra khỏi hàm, Spring kiểm tra `rollbackOn(ex)` (mặc định `true` với `RuntimeException`/`Error`, hoặc khớp `rollbackFor`). Nếu khớp -> bỏ qua flush, gọi `conn.rollback()` hủy sạch mọi SQL đã chạy trên `Conn#1`. Nếu là Checked Exception không khai báo `rollbackFor` -> Spring VẪN GỌI `commit()`!",
    sqlOrResource: "SQL: ROLLBACK; (Toàn bộ thay đổi trên Conn#1 bị hủy sạch).",
  },
  {
    step: "Bước 7",
    actor: "Post-Commit Event Hooks",
    methodCall: "TransactionSynchronization.afterCommit() / afterCompletion()",
    whatHappens:
      "Ngay sau khi `COMMIT` thành công (hoặc sau khi `ROLLBACK`), Spring kích hoạt các listener đã đăng ký qua `@TransactionalEventListener(phase = AFTER_COMMIT / AFTER_ROLLBACK)` để gửi Email hoặc bắn Kafka Event an toàn.",
    sqlOrResource: "Event: Kích hoạt OrderCreatedEvent sau khi DB đã chắc chắn lưu.",
  },
  {
    step: "Bước 8 (Finally)",
    actor: "Resource Cleanup",
    methodCall: "cleanupAfterCompletion() -> unbindResource() -> conn.close()",
    whatHappens:
      "Chạy trong khối `finally` (luôn thực thi dù thành công hay lỗi): đóng `EntityManager`, gọi `unbindResource()` xóa sạch `ThreadLocal` (tránh leak sang request sau của Tomcat), khôi phục `autoCommit = true` và trả `Conn#1` về lại **HikariCP**.",
    sqlOrResource: "ThreadLocal[exec-1] = EMPTY | HikariCP Pool: 10/10 rảnh trở lại.",
  },
];

interface GlossaryItem {
  term: string;
  aka: string;
  category: "Cơ bản" | "Spring Core" | "Database & Pool" | "Concurrency";
  definition: string;
  analogy: string;
  sourceLabel: string;
  sourceUrl: string;
}

const TX_GLOSSARY: GlossaryItem[] = [
  {
    term: "TX (Transaction — Giao dịch)",
    aka: "Giao dịch cơ sở dữ liệu / ACID",
    category: "Cơ bản",
    definition:
      "TX là viết tắt của Transaction — một nhóm các câu lệnh SQL (INSERT, UPDATE, DELETE) được gom thành 1 khối thống nhất theo nguyên tắc 'được ăn cả, ngã về không' (All-or-Nothing). Nếu mọi câu lệnh thành công -> lưu tất cả (Commit). Nếu 1 câu bị lỗi -> hủy sạch toàn bộ (Rollback).",
    analogy:
      "Ví dụ chuyển khoản: Trừ 500k ở tài khoản A và cộng 500k vào tài khoản B. Không bao giờ được phép trừ xong A mà mất điện không cộng cho B.",
    sourceLabel: "PostgreSQL Docs — Transactions",
    sourceUrl: "https://www.postgresql.org/docs/current/tutorial-transactions.html",
  },
  {
    term: "HikariCP (Connection Pool)",
    aka: "Hồ chứa kết nối Database mặc định của Spring Boot",
    category: "Database & Pool",
    definition:
      "HikariCP là thư viện quản lý Connection Pool siêu nhanh (mặc định trong Spring Boot). Thay vì mỗi request phải mở 1 kết nối TCP mới tới DB (tốn 20–100ms), HikariCP mở sẵn một 'hồ' kết nối (mặc định 10 connection). Khi hàm @Transactional chạy, nó mượn 1 connection từ hồ; chạy xong thì trả lại hồ cho người khác dùng.",
    analogy:
      "Giống bãi xe chung có 10 chiếc xe (mặc định maximumPoolSize=10). Nếu 10 người mượn xe đi chơi lâu (gọi HTTP API 5 giây trong @Transactional), người thứ 11 đến sẽ phải đứng chờ đến khi hết giờ (Connection is not available).",
    sourceLabel: "HikariCP Official GitHub & Pool Sizing Wiki",
    sourceUrl: "https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing",
  },
  {
    term: "ACID",
    aka: "4 tính chất vàng của Transaction",
    category: "Cơ bản",
    definition:
      "Atomicity (nguyên tử: tất cả hoặc không gì cả), Consistency (nhất quán: dữ liệu luôn thỏa ràng buộc), Isolation (cô lập: các TX chạy song song không dẫm chân nhau), Durability (bền vững: đã commit thì mất điện vẫn còn trên ổ cứng).",
    analogy:
      "4 cam kết an toàn của ngân hàng để tiền của bạn không bao giờ bốc hơi hay bị cộng đôi khi hàng nghìn người giao dịch cùng lúc.",
    sourceLabel: "MySQL InnoDB Docs — ACID Model",
    sourceUrl: "https://dev.mysql.com/doc/refman/8.4/en/mysql-acid.html",
  },
  {
    term: "JDBC Connection & autoCommit",
    aka: "Kết nối vật lý tới Database",
    category: "Database & Pool",
    definition:
      "Mặc định khi kết nối DB, `autoCommit = true` — tức mỗi câu SQL chạy xong là lưu vĩnh viễn ngay lập tức, không thể hoàn tác. Khi vào @Transactional, Spring gọi `conn.setAutoCommit(false)` để gom mọi câu SQL lại, chờ cuối hàm mới quyết định `commit()` hay `rollback()`.",
    analogy:
      "autoCommit=true giống gõ văn bản tự lưu đè liên tục không có Ctrl+Z; autoCommit=false giống chế độ nháp, xong xuôi mới bấm Lưu (Commit) hoặc Hủy (Rollback).",
    sourceLabel: "Oracle Java Tutorials — JDBC Transactions",
    sourceUrl: "https://docs.oracle.com/javase/tutorial/jdbc/basics/transactions.html",
  },
  {
    term: "Spring AOP Proxy (CGLIB)",
    aka: "Lớp vỏ bọc trung gian quanh Bean",
    category: "Spring Core",
    definition:
      "Khi một @Service có @Transactional, Spring không đưa trực tiếp object gốc cho Controller, mà tạo 1 lớp con bọc bên ngoài (Proxy). Mọi lời gọi từ bên ngoài đều đi qua Proxy này để Spring chèn code mở TX trước khi chạy hàm và commit/rollback sau khi hàm xong.",
    analogy:
      "Giống người bảo vệ đứng trước cửa phòng: ai từ ngoài bước vào đều phải quẹt thẻ mở TX. Nếu người ở TRONG phòng tự gọi nhau (`this.method()`), họ không đi qua cửa nên bảo vệ không biết!",
    sourceLabel: "Spring Framework Docs — AOP Proxies",
    sourceUrl: "https://docs.spring.io/spring-framework/reference/core/aop/proxying.html",
  },
  {
    term: "Self-Invocation (this.method())",
    aka: "Tự gọi hàm trong cùng class",
    category: "Spring Core",
    definition:
      "Hiện tượng hàm A gọi trực tiếp hàm B (có gắn @Transactional) bên trong cùng một class bằng `this.B()`. Vì lời gọi đi thẳng trong object thật mà bỏ qua Spring AOP Proxy, annotation @Transactional trên hàm B sẽ hoàn toàn bị lờ đi.",
    analogy:
      "Gọi nội bộ trong nhà mà không ra ngoài cổng đi vào lại -> không đi qua chốt kiểm tra Proxy.",
    sourceLabel: "Spring Framework Docs — Declarative TX Proxying",
    sourceUrl: "https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html",
  },
  {
    term: "ThreadLocal",
    aka: "Biến cục bộ riêng của từng luồng (Thread)",
    category: "Spring Core",
    definition:
      "Cấu trúc bộ nhớ của Java cho phép mỗi Thread giữ một bản sao dữ liệu riêng biệt. Spring lưu JDBC Connection đang mở vào ThreadLocal (qua TransactionSynchronizationManager) để mọi Repository trong cùng 1 request tự động dùng chung đúng 1 Connection đó.",
    analogy:
      "Giống mỗi nhân viên (Thread) có 1 chiếc cặp riêng. Nếu bạn mở luồng mới (@Async / new Thread), nhân viên mới có chiếc cặp trống rỗng -> không thấy Transaction của nhân viên cũ!",
    sourceLabel: "Oracle JDK 21 Javadoc — ThreadLocal",
    sourceUrl: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html",
  },
  {
    term: "Dirty Checking & Persistence Context",
    aka: "Cơ chế tự động theo dõi thay đổi của Hibernate / JPA",
    category: "Database & Pool",
    definition:
      "Khi load 1 Entity trong @Transactional, Hibernate giữ bản gốc (snapshot) trong bộ nhớ (Persistence Context). Lúc sắp commit, Hibernate so sánh Entity hiện tại với bản gốc (Dirty Checking) — nếu có field đổi, tự bắn câu SQL UPDATE. Đặt `readOnly = true` sẽ tắt cơ chế này để tiết kiệm RAM/CPU.",
    analogy:
      "Nếu bạn chỉ đọc báo (GET) thì không cần photocopy sẵn một bản dự phòng để cuối buổi so xem có viết bậy lên báo không.",
    sourceLabel: "Hibernate ORM User Guide — Persistence Context",
    sourceUrl: "https://docs.jboss.org/hibernate/orm/current/userguide/html_single/Hibernate_User_Guide.html#pc",
  },
  {
    term: "Checked vs Unchecked Exception",
    aka: "Quy tắc tự động Rollback của Spring",
    category: "Cơ bản",
    definition:
      "Unchecked Exception kế thừa `RuntimeException` (NullPointerException, IllegalArgumentException...) -> Spring TỰ ĐỘNG rollback. Checked Exception kế thừa trực tiếp `Exception` (IOException, SQLException...) -> Spring mặc định KHÔNG rollback trừ khi bạn ghi `rollbackFor = Exception.class`.",
    analogy:
      "Mặc định Spring chỉ hủy giao dịch khi gặp 'tai nạn bất ngờ' (RuntimeException), còn 'lỗi có báo trước' (Checked Exception) bạn phải dặn rõ `rollbackFor = Exception.class`.",
    sourceLabel: "Spring Framework Docs — Rolling Back a Declarative TX",
    sourceUrl: "https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html",
  },
  {
    term: "Savepoint (Propagation.NESTED)",
    aka: "Điểm lưu cục bộ trong cùng 1 Transaction",
    category: "Database & Pool",
    definition:
      "Mốc đánh dấu nằm giữa một Transaction (trên cùng 1 Connection). Nếu bước sau bị lỗi, DB có thể rollback ngược về đúng mốc Savepoint đó mà không hủy các bước đã làm trước Savepoint.",
    analogy:
      "Giống điểm Checkpoint trong game: chết ở màn 2 thì quay lại Checkpoint màn 2 chứ không phải chơi lại từ đầu game.",
    sourceLabel: "Spring Framework Docs — Transaction Propagation",
    sourceUrl: "https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html",
  },
  {
    term: "Race Condition & Locking",
    aka: "Optimistic Lock (@Version) vs Pessimistic Lock (FOR UPDATE)",
    category: "Concurrency",
    definition:
      "Race Condition xảy ra khi 2 request cùng đọc 1 số dư (100k) và cùng trừ tiền dẫn đến sai lệch. Optimistic Lock dùng cột `@Version` để phát hiện xung đột lúc ghi (ít xung đột). Pessimistic Lock dùng `SELECT ... FOR UPDATE` khóa cứng dòng dữ liệu cho tới khi TX xong (xung đột cao).",
    analogy:
      "Pessimistic Lock giống khóa trái cửa phòng họp (người khác phải đợi ngoài); Optimistic Lock giống Google Docs (ai cũng sửa được, nhưng nếu ai lưu trước thì người sau bị báo xung đột để tải lại).",
    sourceLabel: "Hibernate ORM User Guide — Locking",
    sourceUrl: "https://docs.jboss.org/hibernate/orm/current/userguide/html_single/Hibernate_User_Guide.html#locking",
  },
  {
    term: "Read Replica (Master / Slave DB)",
    aka: "Tách luồng Đọc / Ghi Database",
    category: "Database & Pool",
    definition:
      "Kiến trúc dùng 1 DB chính (Master) chuyên xử lý lệnh ghi (INSERT/UPDATE/DELETE) và nhiều DB bản sao (Read Replica) chuyên phục vụ lệnh đọc (SELECT). Kết hợp `@Transactional(readOnly = true)` giúp Spring tự đẩy các query đọc sang Replica để giảm tải cho Master.",
    analogy:
      "1 quầy thu ngân chuyên ghi sổ (Master) và nhiều bảng thông báo photo sẵn cho khách đứng xem (Read Replica).",
    sourceLabel: "Vlad Mihalcea — Read-Write & Read-Only Routing",
    sourceUrl: "https://vladmihalcea.com/read-write-read-only-transaction-routing-spring/",
  },
];

const OFFICIAL_REFERENCES = [
  {
    title: "Spring Framework Official Reference — Transaction Management",
    desc: "Tài liệu gốc từ đội ngũ Spring: AOP Proxy, @Transactional, Propagation, Rollback rules, TransactionTemplate & Event Listeners.",
    url: "https://docs.spring.io/spring-framework/reference/data-access/transaction.html",
  },
  {
    title: "HikariCP Official Wiki — About Pool Sizing",
    desc: "Giải thích công thức tính kích thước Connection Pool và lý do giữ kết nối lâu gây cạn pool / deadlock.",
    url: "https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing",
  },
  {
    title: "PostgreSQL Official Docs — Concurrency Control & Isolation",
    desc: "Tài liệu chuẩn về MVCC, Dirty Read, Non-Repeatable Read, Phantom Read và 4 mức Isolation.",
    url: "https://www.postgresql.org/docs/current/transaction-iso.html",
  },
  {
    title: "MySQL 8.4 Reference — InnoDB Transaction Model & Locking",
    desc: "Cơ chế REPEATABLE READ mặc định, Gap Lock, Next-Key Lock và phòng tránh Deadlock trong InnoDB.",
    url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html",
  },
  {
    title: "Hibernate ORM Official User Guide — Persistence Context & Locking",
    desc: "Giải thích Dirty Checking, FlushMode, Optimistic (@Version) và Pessimistic Locking trong JPA/Hibernate.",
    url: "https://docs.jboss.org/hibernate/orm/current/userguide/html_single/Hibernate_User_Guide.html",
  },
  {
    title: "Oracle Java JDBC Official Tutorial — Using Transactions",
    desc: "Cách hoạt động của Connection.setAutoCommit(false), commit(), rollback() và Savepoint ở tầng JDBC.",
    url: "https://docs.oracle.com/javase/tutorial/jdbc/basics/transactions.html",
  },
];

interface AttrDoc {
  name: string;
  defaultVal: string;
  type: string;
  summary: string;
  pitfall: string;
  example: string;
}

const TX_ATTRIBUTES: AttrDoc[] = [
  {
    name: "propagation",
    defaultVal: "Propagation.REQUIRED",
    type: "Enum (7 mức)",
    summary:
      "Quy định cách hàm ứng xử khi bên ngoài đã có hoặc chưa có Transaction: REQUIRED (tham gia/mở mới), REQUIRES_NEW (tạm dừng TX cũ, mở TX + Connection mới độc lập), NESTED (tạo JDBC Savepoint trên cùng Connection), SUPPORTS, MANDATORY, NOT_SUPPORTED, NEVER.",
    pitfall:
      "Hàm con REQUIRED ném RuntimeException sẽ đánh dấu TX chung là rollback-only; dù hàm cha try-catch nuốt lỗi, lúc commit vẫn ném UnexpectedRollbackException!",
    example: "@Transactional(propagation = Propagation.REQUIRES_NEW)",
  },
  {
    name: "isolation",
    defaultVal: "Isolation.DEFAULT",
    type: "Enum (5 mức)",
    summary:
      "Mức cô lập giữa các transaction đồng thời: READ_UNCOMMITTED, READ_COMMITTED (mặc định PostgreSQL/Oracle), REPEATABLE_READ (mặc định MySQL InnoDB), SERIALIZABLE.",
    pitfall:
      "READ_COMMITTED vẫn có thể dính Non-Repeatable Read và Phantom Read; còn SERIALIZABLE giảm thông lượng rất mạnh.",
    example: "@Transactional(isolation = Isolation.REPEATABLE_READ)",
  },
  {
    name: "rollbackFor / noRollbackFor",
    defaultVal: "RuntimeException & Error",
    type: "Class<? extends Throwable>[]",
    summary:
      "Chỉ định những loại Exception bắt buộc rollback (hoặc miễn rollback). Mặc định Spring CHỈ tự rollback với Unchecked Exception, KHÔNG rollback Checked Exception.",
    pitfall:
      "Ném IOException hoặc custom Checked Exception mà quên rollbackFor = Exception.class -> Spring VẪN COMMIT dữ liệu hỏng!",
    example: "@Transactional(rollbackFor = Exception.class)",
  },
  {
    name: "readOnly",
    defaultVal: "false",
    type: "boolean",
    summary:
      "Đánh dấu giao dịch chỉ đọc. Hibernate chuyển FlushMode.MANUAL, tắt Dirty Checking và không tạo snapshot Entity (tiết kiệm RAM/CPU), JDBC setReadOnly(true), hỗ trợ định tuyến sang Read Replica.",
    pitfall:
      "Quên đặt readOnly = true ở các hàm GET danh sách lớn làm Hibernate tốn nhiều RAM để lưu snapshot không cần thiết.",
    example: "@Transactional(readOnly = true)",
  },
  {
    name: "timeout",
    defaultVal: "-1 (theo DB)",
    type: "int (giây)",
    summary:
      "Thời gian tối đa (giây) transaction được phép chạy trước khi Spring tự hủy và ném TransactionTimedOutException.",
    pitfall:
      "Không đặt timeout khiến query chậm hoặc lock kéo dài giữ chặt HikariCP connection và làm sập các API khác.",
    example: "@Transactional(timeout = 10)",
  },
  {
    name: "transactionManager / value",
    defaultVal: '"" (Bean mặc định)',
    type: "String",
    summary:
      "Chỉ định tên bean PlatformTransactionManager cụ thể khi ứng dụng kết nối nhiều DataSource / Database khác nhau.",
    pitfall:
      "Khi có 2 DataSource mà không chỉ định tên transactionManager, transaction sẽ mở trên DB mặc định thay vì DB đích!",
    example: '@Transactional("billingTransactionManager")',
  },
];

interface CoreClassDoc {
  className: string;
  role: string;
  javadocUrl: string;
  methods: { sig: string; desc: string }[];
}

const CORE_CLASSES: CoreClassDoc[] = [
  {
    className: "TransactionInterceptor & TransactionAspectSupport",
    role: "Bộ chặn AOP bọc quanh Bean (Proxy) — nhạc trưởng điều phối vòng đời Transaction",
    javadocUrl:
      "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/interceptor/TransactionInterceptor.html",
    methods: [
      {
        sig: "invoke(MethodInvocation invocation)",
        desc: "Chặn mọi lời gọi từ bên ngoài vào Proxy bean có gắn @Transactional.",
      },
      {
        sig: "invokeWithinTransaction(method, targetClass, invocation)",
        desc: "Đọc metadata @Transactional -> mở/tham gia TX -> chạy thân hàm nghiệp vụ -> commit hoặc rollback -> dọn dẹp ThreadLocal ở khối finally.",
      },
      {
        sig: "TransactionAspectSupport.currentTransactionStatus()",
        desc: "Hàm static lấy TransactionStatus hiện tại — dùng để gọi .setRollbackOnly() khi bạn phải try-catch lỗi mà vẫn muốn rollback.",
      },
    ],
  },
  {
    className: "PlatformTransactionManager",
    role: "Interface quản lý giao dịch trực tiếp với DB (JpaTransactionManager / DataSourceTransactionManager)",
    javadocUrl:
      "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/PlatformTransactionManager.html",
    methods: [
      {
        sig: "getTransaction(TransactionDefinition def)",
        desc: "Dựa vào Propagation để mở TX mới (lấy Connection từ HikariCP, setAutoCommit(false)), tham gia TX hiện tại, hoặc suspend() TX cũ.",
      },
      {
        sig: "commit(TransactionStatus status)",
        desc: "Nếu isRollbackOnly() = true -> chuyển sang rollback. Nếu isNewTransaction() = true -> flush Hibernate + conn.commit() + trả Connection về pool.",
      },
      {
        sig: "rollback(TransactionStatus status)",
        desc: "Nếu là TX gốc (isNewTransaction) -> gọi conn.rollback(). Nếu là hàm con tham gia TX cha -> đánh dấu setRollbackOnly() lên TX chung.",
      },
    ],
  },
  {
    className: "TransactionStatus",
    role: "Đại diện trạng thái sống của giao dịch hiện tại",
    javadocUrl:
      "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/TransactionStatus.html",
    methods: [
      {
        sig: "isNewTransaction()",
        desc: "true nếu hàm hiện tại là người khởi tạo TX (chịu trách nhiệm commit/rollback vật lý); false nếu chỉ tham gia TX của hàm cha.",
      },
      {
        sig: "setRollbackOnly() / isRollbackOnly()",
        desc: "Đánh dấu hoặc kiểm tra cờ bắt buộc rollback mà không cần ném Exception ra ngoài.",
      },
      {
        sig: "createSavepoint() / rollbackToSavepoint(sp)",
        desc: "Cơ chế nền của Propagation.NESTED để rollback cục bộ về mốc Savepoint trên cùng 1 JDBC Connection.",
      },
    ],
  },
  {
    className: "TransactionSynchronizationManager",
    role: "Kho ThreadLocal giữ JDBC Connection & các callback đồng bộ theo từng Thread",
    javadocUrl:
      "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/support/TransactionSynchronizationManager.html",
    methods: [
      {
        sig: "bindResource(dataSource, connHolder)",
        desc: "Gắn JDBC Connection vào ThreadLocal của luồng hiện tại để mọi Repository gọi trong cùng Thread dùng chung đúng 1 Connection.",
      },
      {
        sig: "getResource(dataSource)",
        desc: "Repository gọi hàm này để lấy lại đúng Connection đang mở (đây là lý do mở @Async / new Thread sẽ làm mất TX!).",
      },
      {
        sig: "isActualTransactionActive()",
        desc: "Trả về true nếu dòng code hiện tại thực sự nằm trong 1 TX đang hoạt động — cực kỳ hữu ích khi debug lỗi self-invocation!",
      },
      {
        sig: "registerSynchronization(sync)",
        desc: "Đăng ký hook chạy vào các mốc beforeCommit, afterCommit, afterCompletion (nền tảng của @TransactionalEventListener).",
      },
    ],
  },
  {
    className: "TransactionTemplate",
    role: "Điều khiển Transaction bằng code (Programmatic) để bó hẹp phạm vi giữ DB Connection",
    javadocUrl:
      "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/support/TransactionTemplate.html",
    methods: [
      {
        sig: "execute(TransactionCallback<T> action)",
        desc: "Mở TX, chạy lambda trả về kết quả T, tự commit/rollback — tách lời gọi HTTP API / Kafka ra ngoài TX để không cạn HikariCP.",
      },
      {
        sig: "executeWithoutResult(Consumer<TransactionStatus>)",
        desc: "Giống execute() nhưng dùng cho khối lệnh void không cần trả giá trị.",
      },
    ],
  },
];

interface SimStep {
  title: string;
  detail: string;
  proxyState: string;
  threadLocal: string;
  connections: string[];
  dbStatus: "IDLE" | "ACTIVE" | "SUSPENDED + ACTIVE" | "COMMITTED" | "ROLLED BACK" | "NO TX (AUTO-COMMIT)";
}

interface SimScenario {
  id: string;
  label: string;
  steps: SimStep[];
}

const SIM_SCENARIOS: SimScenario[] = [
  {
    id: "normal-required",
    label: "✅ Luồng chuẩn REQUIRED (Commit & Rollback)",
    steps: [
      {
        title: "1. Controller gọi orderService.checkout(order)",
        detail:
          "Lời gọi từ bên ngoài đi qua Spring AOP Proxy (OrderService$$SpringCGLIB) chứ không gọi thẳng vào object thật.",
        proxyState: "TransactionInterceptor.invoke() chặn cuộc gọi",
        threadLocal: "Trống",
        connections: ["HikariCP Pool: 10/10 rảnh"],
        dbStatus: "IDLE",
      },
      {
        title: "2. PlatformTransactionManager.getTransaction()",
        detail:
          "Chưa có TX -> mượn Conn #1 từ HikariCP, gọi conn.setAutoCommit(false), rồi bind Conn #1 vào ThreadLocal.",
        proxyState: "Mở TX mới (isNewTransaction = true)",
        threadLocal: "DataSource -> Conn #1 (autoCommit=false)",
        connections: ["Conn #1: Đang giữ bởi Thread-1 (9/10 rảnh)"],
        dbStatus: "ACTIVE",
      },
      {
        title: "3. Chạy orderRepo.save() & walletRepo.debit()",
        detail:
          "Cả 2 Repository gọi TransactionSynchronizationManager.getResource() -> lấy chung đúng Conn #1. Dữ liệu chỉ nằm tạm trong TX chưa commit.",
        proxyState: "Đang thực thi thân hàm checkout()",
        threadLocal: "DataSource -> Conn #1 (2 lệnh SQL chờ commit)",
        connections: ["Conn #1: INSERT orders + UPDATE wallets"],
        dbStatus: "ACTIVE",
      },
      {
        title: "4. Kết thúc hàm: Commit (hoặc Rollback nếu ném RuntimeException)",
        detail:
          "Không có lỗi -> Hibernate flush() -> conn.commit() ghi đồng thời cả 2 bảng. Finally: xóa ThreadLocal và trả Conn #1 về HikariCP!",
        proxyState: "commitTransactionAfterReturning() + cleanup()",
        threadLocal: "Đã giải phóng (unbindResource)",
        connections: ["HikariCP Pool: 10/10 rảnh"],
        dbStatus: "COMMITTED",
      },
    ],
  },
  {
    id: "self-invocation",
    label: "⚠️ Bẫy Self-Invocation (this.method())",
    steps: [
      {
        title: "1. Controller gọi checkout() (KHÔNG có @Transactional)",
        detail:
          "Lời gọi đi qua Proxy, nhưng hàm checkout() không có @Transactional nên Proxy cho đi thẳng vào Target Object.",
        proxyState: "Pass-through (không mở TX)",
        threadLocal: "Trống",
        connections: ["HikariCP Pool: 10/10 rảnh"],
        dbStatus: "NO TX (AUTO-COMMIT)",
      },
      {
        title: "2. checkout() gọi this.processPayment() (CÓ @Transactional)",
        detail:
          "VÌ gọi qua `this`, lời gọi đi THẲNG nội bộ trong Target Object, hoàn toàn BỎ QUA AOP Proxy! TransactionInterceptor KHÔNG bao giờ được gọi.",
        proxyState: "BỊ BỎ QUA! (Proxy không hay biết)",
        threadLocal: "Trống (isActualTransactionActive() == false)",
        connections: ["Mỗi câu SQL tự mượn conn với autoCommit=true"],
        dbStatus: "NO TX (AUTO-COMMIT)",
      },
      {
        title: "3. walletRepo.debit() chạy xong -> deductInventory() ném lỗi!",
        detail:
          "Vì autoCommit=true, lệnh trừ tiền ví đã COMMIT VĨNH VIỄN xuống DB trước khi lỗi xảy ra -> Khách mất tiền mà không có đơn hàng!",
        proxyState: "Không có TX để rollback!",
        threadLocal: "Trống",
        connections: ["Tiền đã trừ KHÔNG thể hoàn tác"],
        dbStatus: "NO TX (AUTO-COMMIT)",
      },
    ],
  },
  {
    id: "requires-new",
    label: "🔀 REQUIRED gọi REQUIRES_NEW (2 Connections)",
    steps: [
      {
        title: "1. Hàm cha placeOrder() mở TX #1 (REQUIRED)",
        detail:
          "Mượn Conn #1 từ HikariCP và bind vào ThreadLocal. Lưu tạm đơn hàng trên Conn #1.",
        proxyState: "TX #1 đang chạy (Conn #1)",
        threadLocal: "DataSource -> Conn #1 (TX #1)",
        connections: ["Conn #1: ACTIVE (TX #1)"],
        dbStatus: "ACTIVE",
      },
      {
        title: "2. Gọi auditLogService.saveAudit() (REQUIRES_NEW)",
        detail:
          "Spring TẠM DỪNG (suspend) TX #1 (NHƯNG VẪN GIỮ Conn #1!), đồng thời mượn thêm Conn #2 từ HikariCP để mở TX #2 độc lập!",
        proxyState: "TX #1 SUSPENDED | TX #2 ACTIVE",
        threadLocal: "DataSource -> Conn #2 (TX #2)",
        connections: [
          "Conn #1: SUSPENDED (vẫn bị giữ!)",
          "Conn #2: ACTIVE (TX #2)",
        ],
        dbStatus: "SUSPENDED + ACTIVE",
      },
      {
        title: "3. TX #2 commit Audit Log -> Khôi phục (resume) TX #1",
        detail:
          "Conn #2 commit và trả về pool. ThreadLocal khôi phục lại Conn #1. Kể cả sau đó TX #1 bị rollback, bản ghi Audit Log của TX #2 VẪN CÒN NGUYÊN trong DB!",
        proxyState: "TX #2 COMMITTED | TX #1 RESUMED",
        threadLocal: "DataSource -> Conn #1 (TX #1)",
        connections: ["Conn #1: ACTIVE (Conn #2 đã trả pool)"],
        dbStatus: "COMMITTED",
      },
    ],
  },
];

interface TxQuizQuestion {
  id: string;
  title: string;
  code?: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

const TX_QUIZ_QUESTIONS: TxQuizQuestion[] = [
  {
    id: "txq-1",
    title:
      "Hàm `process()` (không có @Transactional) gọi `this.saveOrder()` (có @Transactional) trong cùng 1 Service. Điều gì xảy ra nếu dòng thứ 2 trong `saveOrder()` ném RuntimeException?",
    code: `@Service
public class OrderService {
    public void process(Order o) {
        this.saveOrder(o); // <-- gọi nội bộ
    }
    @Transactional
    public void saveOrder(Order o) {
        orderRepo.save(o);
        throw new RuntimeException("Boom!");
    }
}`,
    options: [
      "Roll back sạch sẽ vì RuntimeException là Unchecked Exception.",
      "KHÔNG có transaction nào được mở (self-invocation bỏ qua AOP Proxy) -> orderRepo.save(o) đã tự commit (auto-commit) và KHÔNG bị rollback!",
      "Spring ném lỗi BeanCreationException lúc khởi động.",
      "Hibernate tự động bật REQUIRES_NEW để cứu.",
    ],
    correctIdx: 1,
    explanation:
      "Gọi `this.saveOrder(o)` đi trực tiếp trên target object, hoàn toàn bỏ qua Spring AOP Proxy (`TransactionInterceptor`). Vì vậy `@Transactional` bị vô hiệu hóa âm thầm!",
  },
  {
    id: "txq-2",
    title:
      "Hàm cha (`REQUIRED`) gọi hàm con (`REQUIRED`) ở Service khác. Hàm con ném `RuntimeException`, nhưng hàm cha dùng `try { child(); } catch (Exception e) {}` để nuốt lỗi và kết thúc bình thường. Kết quả là gì?",
    options: [
      "Hàm cha commit thành công vì đã catch lỗi của hàm con.",
      "Chỉ hàm con bị rollback, dữ liệu của hàm cha vẫn commit.",
      "Khi hàm cha cố commit, Spring ném `UnexpectedRollbackException` và rollback TOÀN BỘ cả cha lẫn con!",
      "DB tự động tạo Savepoint để tách cha và con.",
    ],
    correctIdx: 2,
    explanation:
      "Cả cha và con dùng chung 1 transaction vật lý (`REQUIRED`). Khi con ném RuntimeException, Spring đánh dấu `rollbackOnly = true`. Lúc cha cố commit, Spring phát hiện cờ `rollbackOnly` nên ném `UnexpectedRollbackException`!",
  },
  {
    id: "txq-3",
    title:
      "Bên trong `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`, bạn gọi `statsRepo.save(...)` trên hàm chỉ gắn `@Transactional` (mặc định `REQUIRED`). Điều gì xảy ra?",
    options: [
      "Ghi DB thành công bình thường.",
      "Câu lệnh `save()` KHÔNG bao giờ được commit xuống DB (hoặc bị bỏ qua) vì transaction cũ đã kết thúc ở pha AFTER_COMMIT — bắt buộc phải dùng `Propagation.REQUIRES_NEW`!",
      "Spring tự động nâng cấp lên `SERIALIZABLE`.",
      "HikariCP ném lỗi Deadlock ngay lập tức.",
    ],
    correctIdx: 1,
    explanation:
      "Ở pha `AFTER_COMMIT`, transaction gốc đã commit xong nhưng ngữ cảnh đồng bộ hóa vẫn còn gắn trên thread nên `REQUIRED` không mở TX mới. Muốn ghi DB trong `AFTER_COMMIT` bắt buộc dùng `@Transactional(propagation = Propagation.REQUIRES_NEW)` (hoặc `@Async`).",
  },
  {
    id: "txq-4",
    title:
      "Hàm gắn `@Transactional` (không truyền tham số gì thêm) gọi `userRepo.save(u)` rồi ném `new IOException(\"S3 error\")`. Kết quả trong DB là gì?",
    options: [
      "User bị rollback vì có Exception xảy ra.",
      "User VẪN ĐƯỢC COMMIT vào DB vì `IOException` là Checked Exception!",
      "Spring tự retry 3 lần trước khi rollback.",
      "JVM dừng đột ngột.",
    ],
    correctIdx: 1,
    explanation:
      "Mặc định Spring `@Transactional` chỉ tự rollback với `RuntimeException` và `Error`. Với Checked Exception (`IOException`, `SQLException`...), bạn phải khai báo rõ `@Transactional(rollbackFor = Exception.class)`.",
  },
  {
    id: "txq-5",
    title:
      "HikariCP có `maximum-pool-size = 10`. Có 10 request đồng thời chạy vào hàm cha (`REQUIRED`), và bên trong hàm cha gọi hàm con (`REQUIRES_NEW`) ở Service khác. Rủi ro lớn nhất là gì?",
    options: [
      "Hàm con tự dùng lại Connection của hàm cha nên không sao.",
      "Connection Pool Deadlock: cả 10 hàm cha giữ chặt 10 connection và cùng đứng chờ Connection thứ 2 cho `REQUIRES_NEW` -> treo sạch tới khi hết `connectionTimeout`!",
      "Hibernate tự tắt L1 Cache.",
      "Spring tự tăng pool size lên 20.",
    ],
    correctIdx: 1,
    explanation:
      "`REQUIRES_NEW` tạm dừng TX #1 nhưng KHÔNG trả Connection #1 về pool mà đòi mượn thêm Connection #2. Khi 10 luồng đồng thời làm vậy trên pool 10 connection -> 100% deadlock!",
  },
  {
    id: "txq-6",
    title:
      "Trong cùng 1 `@Transactional`, bạn gọi `userRepo.delete(oldUser)` rồi ngay dòng dưới gọi `userRepo.save(newUser)` có **cùng email (UNIQUE constraint)**. Tại sao Hibernate lại ném `DataIntegrityViolationException`?",
    options: [
      "Vì MySQL không hỗ trợ xóa và thêm trong cùng 1 transaction.",
      "Vì thứ tự thực thi SQL mặc định của Hibernate lúc Flush là `INSERT -> UPDATE -> DELETE`, nên `INSERT` chạy TRƯỚC `DELETE`!",
      "Vì `@Transactional` mặc định là `readOnly = true`.",
      "Vì HikariCP đảo ngược thứ tự câu SQL.",
    ],
    correctIdx: 1,
    explanation:
      "Hibernate `ActionQueue` sắp xếp thứ tự SQL lúc flush là INSERT -> UPDATE -> DELETE. Để ép xóa trước khi chèn cùng unique key, bạn phải gọi `userRepo.flush()` ngay sau `delete()`!",
  },
  {
    id: "txq-7",
    title: "Class gắn `@Transactional(readOnly = true, timeout = 5)`. Một method trong class gắn thêm `@Transactional` (không tham số). Method đó chạy với cấu hình nào?",
    options: [
      "readOnly = true, timeout = 5 (merge từ class).",
      "readOnly = false, timeout = -1: annotation ở method GHI ĐÈ HOÀN TOÀN annotation ở class, không merge từng thuộc tính.",
      "Spring ném lỗi khởi động vì khai báo trùng.",
      "readOnly = true nhưng timeout = -1.",
    ],
    correctIdx: 1,
    explanation:
      "AnnotationTransactionAttributeSource chọn annotation cụ thể nhất (method > class > interface method > interface) và dùng nguyên bản, không gộp. Muốn giữ timeout phải khai báo lại ở method.",
  },
  {
    id: "txq-8",
    title: "Bạn gọi `Thread.sleep(10_000)` trong hàm `@Transactional(timeout = 3)` và không chạm DB trong lúc ngủ. Điều gì xảy ra?",
    options: [
      "Spring interrupt luồng sau đúng 3 giây.",
      "Không có gì xảy ra trong lúc ngủ: timeout chỉ được kiểm tra khi chạm DB (statement kế tiếp sẽ ném TransactionTimedOutException).",
      "HikariCP tự trả connection về pool sau 3 giây.",
      "JVM ném StackOverflowError.",
    ],
    correctIdx: 1,
    explanation:
      "Spring chỉ tính deadline và áp dụng qua Statement.setQueryTimeout / kiểm tra khi lấy statement. Nó không ngắt code Java thuần, và connection vẫn bị giữ suốt 10 giây.",
  },
  {
    id: "txq-9",
    title: "Hàm có `@Transactional` bắt `DataIntegrityViolationException` (vi phạm UNIQUE) bằng try/catch rồi tiếp tục `repo.save(other)`. Vấn đề là gì?",
    options: [
      "Không vấn đề gì, TX vẫn dùng bình thường.",
      "Với JPA/Hibernate, session thường đã ở trạng thái không nhất quán và TX bị đánh dấu rollback-only; tiếp tục dùng sẽ lỗi hoặc cuối cùng rollback. Nên bắt lỗi ở ngoài ranh giới TX hoặc dùng TX riêng (REQUIRES_NEW).",
      "Spring tự mở TX mới cho câu save tiếp theo.",
      "DB tự tạo Savepoint.",
    ],
    correctIdx: 1,
    explanation:
      "Sau lỗi constraint, Hibernate Session không còn đáng tin và Postgres còn đánh dấu TX là aborted (`current transaction is aborted`). Cách đúng: bắt ở facade bên ngoài, hoặc để phần có thể lỗi chạy trong REQUIRES_NEW/NESTED (JDBC).",
  },
  {
    id: "txq-10",
    title: "Controller gọi service `@Transactional`, rồi sau đó gọi HTTP sang hệ thống khác 3 giây. `spring.jpa.open-in-view` để mặc định (true). Rủi ro?",
    options: [
      "Không có rủi ro vì TX đã commit.",
      "EntityManager (và có thể cả DB connection) có thể bị giữ tới hết request, làm cạn HikariCP khi tải cao. Nên đặt open-in-view=false và trả DTO.",
      "Chỉ ảnh hưởng tốc độ JSON.",
      "Spring tự đóng connection ngay khi TX commit.",
    ],
    correctIdx: 1,
    explanation:
      "OSIV giữ EntityManager suốt vòng đời request. Tắt nó để connection trả về pool ngay khi rời @Transactional, đồng thời lộ rõ chỗ lazy-loading thiếu fetch.",
  },
  {
    id: "txq-11",
    title: "Hai luồng cùng đọc `balance = 100`, cùng trừ 100 trong `@Transactional` (READ_COMMITTED) bằng `wallet.setBalance(balance - 100)`. Kết quả?",
    options: [
      "Một luồng bị Spring chặn tự động.",
      "Lost Update: cả hai đều commit, balance có thể còn 0 nhưng đã trừ 200. Cần Atomic UPDATE có điều kiện, @Version hoặc FOR UPDATE.",
      "Hibernate luôn ném OptimisticLockException.",
      "DB tự động chuyển sang SERIALIZABLE.",
    ],
    correctIdx: 1,
    explanation:
      "@Transactional chỉ bảo đảm nguyên tử, không tự khóa dòng. Không có @Version/khóa thì read-modify-write bị Lost Update.",
  },
  {
    id: "txq-12",
    title: "Bạn đặt `@Retryable` BÊN TRONG cùng method với `@Transactional` (cùng bean, thứ tự advisor mặc định có thể để Transactional bọc ngoài). Retry sau deadlock sẽ ra sao?",
    options: [
      "Mỗi lần retry là một TX mới, luôn đúng.",
      "Nếu Transactional bọc ngoài Retry, các lần retry chạy trong cùng một TX đã bị rollback-only/aborted nên thất bại tiếp. Retry phải bọc NGOÀI Transactional (dùng @Order hoặc tách bean).",
      "Spring Retry tự tắt Transactional.",
      "Retry chỉ chạy một lần.",
    ],
    correctIdx: 1,
    explanation:
      "Để mỗi lần thử có TX mới thì advisor retry phải ở vòng ngoài. Đặt Retryable ở bean gọi (facade) hoặc chỉnh @Order của hai advisor.",
  },
];

interface PlaybookRow {
  scenario: string;
  recommend: string;
  why: string;
}

const TX_PLAYBOOK: PlaybookRow[] = [
  {
    scenario: "API chỉ đọc (GET list/detail)",
    recommend: "@Transactional(readOnly = true) ở class Service",
    why: "Tắt dirty checking, FlushMode.MANUAL, có thể định tuyến sang Read Replica.",
  },
  {
    scenario: "Ghi audit log dù nghiệp vụ chính rollback",
    recommend: "Bean riêng + Propagation.REQUIRES_NEW",
    why: "TX độc lập trên connection thứ 2. Nhớ pool size >= threads x 2 để tránh deadlock pool.",
  },
  {
    scenario: "Gọi HTTP/Email/AI bên ngoài kèm ghi DB",
    recommend: "TransactionTemplate: TX ngắn trước và sau, gọi mạng ở ngoài",
    why: "Không giữ connection HikariCP trong lúc chờ I/O.",
  },
  {
    scenario: "Bắn Kafka/Email sau khi ghi DB",
    recommend: "@TransactionalEventListener(AFTER_COMMIT) hoặc Transactional Outbox",
    why: "Tránh gửi sự kiện của TX sau này bị rollback. Outbox chống mất event khi app crash.",
  },
  {
    scenario: "Trừ tiền / giảm tồn kho đồng thời",
    recommend: "UPDATE ... WHERE balance >= :amt (Atomic) → @Version → FOR UPDATE",
    why: "Thứ tự ưu tiên từ nhẹ đến nặng. Khóa nhiều dòng thì luôn theo thứ tự ID tăng dần.",
  },
  {
    scenario: "Batch insert/update hàng trăm nghìn dòng",
    recommend: "Chunk 500-1000 + flush()/clear() hoặc JdbcTemplate.batchUpdate",
    why: "Tránh phình Persistence Context gây OOM.",
  },
  {
    scenario: "Hai database trong một ứng dụng",
    recommend: "2 TransactionManager + @Transactional(\"qualifier\")",
    why: "ChainedTransactionManager đã deprecated. Dùng Outbox/Saga nếu cần nhất quán liên dịch vụ.",
  },
  {
    scenario: "Client có thể retry request thanh toán",
    recommend: "Idempotency-Key + UNIQUE constraint trong cùng TX",
    why: "Commit thành công nhưng mất phản hồi sẽ không gây xử lý 2 lần.",
  },
];

const TX_CHECKLIST: string[] = [
  "Import đúng org.springframework.transaction.annotation.Transactional (không phải jakarta).",
  "Method public, gọi qua bean khác (không self-invocation, không private/final/static).",
  "Có rollbackFor = Exception.class nếu dùng checked exception, hoặc exception nghiệp vụ kế thừa RuntimeException.",
  "Không nuốt exception bằng try/catch trong hàm @Transactional (hoặc gọi setRollbackOnly).",
  "Không gọi HTTP/Email/File/AI trong TX; scope TX càng ngắn càng tốt.",
  "spring.jpa.open-in-view=false; trả DTO thay vì entity từ controller.",
  "HikariCP: đặt connection-timeout (3-5s), leak-detection-threshold (5s ở môi trường test), pool size theo công thức, không tăng bừa.",
  "Đặt timeout nhiều lớp: lock_timeout < @Transactional timeout < HTTP timeout.",
  "Có retry (bên ngoài TX) cho deadlock/serialization failure và listener/consumer idempotent.",
  "Test hành vi bằng DB thật (Testcontainers), flush()/clear() trong test, không tin vào H2.",
  "Bật log TransactionInterceptor TRACE khi nghi ngờ TX không chạy.",
  "Với đa luồng/@Async/Virtual Threads/WebFlux: nhớ TX không tự truyền sang luồng khác.",
];

interface Props {
  onOpenDeepDiveQnA: () => void;
}

export default function TransactionalTab({ onOpenDeepDiveQnA }: Props) {
  const [subTab, setSubTab] = useState<SubTab>("glossary");
  const [glossarySearch, setGlossarySearch] = useState("");

  // Interactive Annotation Builder state
  const [prop, setProp] = useState("REQUIRED");
  const [iso, setIso] = useState("DEFAULT");
  const [readOnly, setReadOnly] = useState(false);
  const [rollbackAll, setRollbackAll] = useState(true);
  const [timeoutSec, setTimeoutSec] = useState("30");

  // Simulator state
  const [simId, setSimId] = useState(SIM_SCENARIOS[0].id);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const answeredCount = Object.keys(quizAnswers).length;
  const correctCount = TX_QUIZ_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIdx
  ).length;

  const scenario =
    SIM_SCENARIOS.find((s) => s.id === simId) || SIM_SCENARIOS[0];
  const step = scenario.steps[stepIdx] || scenario.steps[0];

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= scenario.steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2200);
    return () => clearInterval(t);
  }, [playing, scenario.steps.length]);

  const generatedAnnotation = (() => {
    const parts: string[] = [];
    if (prop !== "REQUIRED") parts.push(`propagation = Propagation.${prop}`);
    if (iso !== "DEFAULT") parts.push(`isolation = Isolation.${iso}`);
    if (readOnly) parts.push("readOnly = true");
    if (rollbackAll) parts.push("rollbackFor = Exception.class");
    if (timeoutSec && Number(timeoutSec) > 0)
      parts.push(`timeout = ${timeoutSec}`);
    return parts.length === 0
      ? "@Transactional"
      : `@Transactional(\n    ${parts.join(",\n    ")}\n)`;
  })();

  return (
    <div className="tx-container">
      {/* Banner */}
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">🔐 SPRING TRANSACTION INTERNALS</div>
          <h2 className="algo-overview-title">
            Mổ Xẻ Toàn Diện @Transactional Trong Spring Boot
          </h2>
          <p className="algo-overview-subtitle">
            Phân tích từng thuộc tính cấu hình, từng class & hàm lõi (`PlatformTransactionManager`, `TransactionStatus`, `ThreadLocal`) và mô phỏng trực quan luồng Proxy & HikariCP.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onOpenDeepDiveQnA}
        >
          📚 Mở 48 câu Q&A Deep Dive ↗
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="academy-mode-tabs">
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "glossary" ? "active" : ""}`}
          onClick={() => setSubTab("glossary")}
        >
          📖 0. Từ điển Khái niệm ({TX_GLOSSARY.length})
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "history-flow" ? "active" : ""}`}
          onClick={() => setSubTab("history-flow")}
        >
          📜 1. Lịch sử & Flow hoạt động
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "attributes" ? "active" : ""}`}
          onClick={() => setSubTab("attributes")}
        >
          🎛️ 2. Thuộc tính & Builder
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "internals" ? "active" : ""}`}
          onClick={() => setSubTab("internals")}
        >
          ⚙️ 3. Mổ xẻ Class & Hàm lõi
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "simulator" ? "active" : ""}`}
          onClick={() => setSubTab("simulator")}
        >
          🎬 4. Mô phỏng Proxy & HikariCP
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "quiz" ? "active" : ""}`}
          onClick={() => setSubTab("quiz")}
        >
          🧪 5. Quiz Thực Chiến ({TX_QUIZ_QUESTIONS.length})
        </button>
        <button
          type="button"
          className={`academy-mode-btn ${subTab === "playbook" ? "active" : ""}`}
          onClick={() => setSubTab("playbook")}
        >
          🧭 6. Playbook & Checklist
        </button>
      </div>

      {/* ═══════════════════════════════════════════
          SUB-TAB 0: GLOSSARY (DEFINE KHÁI NIỆM)
      ═══════════════════════════════════════════ */}
      {subTab === "glossary" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">
                📖 Giải thích thuật ngữ nền tảng (Dành cho người mới & ôn phỏng vấn)
              </h4>
              <input
                type="text"
                className="practice-search-input"
                placeholder="Tra nhanh: HikariCP, TX, Proxy, ThreadLocal, ACID..."
                value={glossarySearch}
                onChange={(e) => setGlossarySearch(e.target.value)}
              />
            </div>
            <div className="tx-attr-grid">
              {TX_GLOSSARY.filter((g) => {
                if (!glossarySearch.trim()) return true;
                const q = glossarySearch.toLowerCase();
                return (
                  g.term.toLowerCase().includes(q) ||
                  g.aka.toLowerCase().includes(q) ||
                  g.definition.toLowerCase().includes(q) ||
                  g.analogy.toLowerCase().includes(q)
                );
              }).map((g) => (
                <div key={g.term} className="tx-attr-card">
                  <div className="tx-attr-top">
                    <strong style={{ color: "var(--text-primary)", fontSize: "15px" }}>
                      {g.term}
                    </strong>
                    <span className="algo-pattern-tag">{g.category}</span>
                  </div>
                  <div className="algo-mins">{g.aka}</div>
                  <p className="practice-desc">{g.definition}</p>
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
          SUB-TAB 1: LỊCH SỬ HÌNH THÀNH & FLOW HOẠT ĐỘNG (CHI TIẾT)
      ═══════════════════════════════════════════ */}
      {subTab === "history-flow" && (
        <div className="tx-section-stack">
          {/* 1. Why @Transactional exists */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              🎯 4 Lý do cốt lõi tại sao @Transactional ra đời
            </h4>
            <div className="tx-attr-grid">
              <div className="practice-mini-card">
                <strong>1. Tách biệt Nghiệp vụ & Hạ tầng (AOP)</strong>
                <p className="practice-desc" style={{ marginTop: "6px" }}>
                  Code nghiệp vụ chỉ tập trung vào lưu đơn/trừ tiền, không bị rác bởi 30–40 dòng <code>try/catch/rollback/close</code> lặp lại ở mọi hàm.
                </p>
              </div>
              <div className="practice-mini-card">
                <strong>2. Độc lập công nghệ Database</strong>
                <p className="practice-desc" style={{ marginTop: "6px" }}>
                  Nhờ abstraction <code>PlatformTransactionManager</code>, cùng 1 annotation <code>@Transactional</code> chạy được cho cả JDBC, JPA/Hibernate lẫn JTA.
                </p>
              </div>
              <div className="practice-mini-card">
                <strong>3. Không phải truyền tay Connection</strong>
                <p className="practice-desc" style={{ marginTop: "6px" }}>
                  Nhờ <code>ThreadLocal</code>, 5 Repository gọi trong cùng 1 Service tự động dùng chung đúng 1 Connection mà chữ ký hàm vẫn sạch đẹp.
                </p>
              </div>
              <div className="practice-mini-card">
                <strong>4. An toàn tài nguyên tuyệt đối</strong>
                <p className="practice-desc" style={{ marginTop: "6px" }}>
                  Spring đảm bảo luôn dọn <code>ThreadLocal</code> và trả Connection về HikariCP trong khối <code>finally</code>, loại bỏ lỗi rò rỉ kết nối.
                </p>
              </div>
            </div>
          </div>

          {/* 2. Before vs After Comparison Table */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              ⚖️ Bảng so sánh trực diện: Trước đây (JDBC / EJB) vs Hiện tại (@Transactional)
            </h4>
            <div className="academy-table-scroll">
              <table className="academy-bigo-table">
                <thead>
                  <tr>
                    <th>Tiêu chí</th>
                    <th>Trước đây (Raw JDBC / EJB cũ)</th>
                    <th>Hiện tại (Spring @Transactional)</th>
                  </tr>
                </thead>
                <tbody>
                  {BEFORE_AFTER_COMPARISON.map((row) => (
                    <tr key={row.criterion}>
                      <td style={{ whiteSpace: "normal", minWidth: "170px" }}>
                        <strong>{row.criterion}</strong>
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "240px" }}>
                        {row.before}
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "240px", color: "#a7f3d0" }}>
                        {row.after}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. 4 Historical Eras (Expanded) */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              🕰️ Lịch sử hình thành qua 4 kỷ nguyên (1997 → Nay)
            </h4>
            <div className="tx-section-stack">
              {TX_HISTORY_ERAS.map((item) => (
                <div key={item.era} className="tx-attr-card">
                  <div className="practice-hint-header">
                    <div className="practice-detail-badges" style={{ marginBottom: 0 }}>
                      <span className="algo-pattern-tag">{item.era}</span>
                      <span className="practice-tier tier-starter">{item.year}</span>
                    </div>
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="algo-knowledge-link"
                      style={{ textDecoration: "none" }}
                    >
                      🔗 Nguồn: {item.sourceLabel} ↗
                    </a>
                  </div>
                  <h4 className="academy-sec-heading">{item.title}</h4>
                  <p className="practice-desc">
                    <strong>Bối cảnh:</strong> {item.context}
                  </p>
                  <p className="practice-desc">
                    <strong>Cách hoạt động:</strong> {item.howItWorked}
                  </p>
                  <div className="algo-hint-box">
                    <strong>⚠️ Điểm đau / Hạn chế:</strong> {item.painPoint}
                  </div>
                  <div className="academy-callout callout-info">
                    🏛️ <strong>Di sản để lại cho ngày nay:</strong> {item.legacyImpact}
                  </div>
                  <pre className="code-block" style={{ borderRadius: "10px" }}>
                    <code>{item.code}</code>
                  </pre>
                </div>
              ))}
            </div>
          </div>

          {/* 4. End-to-End Sequence Diagram + 9 Detailed Steps */}
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">
                🔄 Sơ đồ Sequence & Flow hoạt động End-to-End của @Transactional (9 bước)
              </h4>
              <a
                href="https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-decl-explained.html"
                target="_blank"
                rel="noreferrer"
                className="algo-knowledge-link"
                style={{ textDecoration: "none" }}
              >
                🔗 Nguồn: Spring Framework TX Flow Docs ↗
              </a>
            </div>

            <div className="academy-diagram-box">
              <div className="academy-box-label">
                📡 Sequence Diagram từ HTTP Request đến Database Commit/Rollback
              </div>
              <pre className="academy-ascii-tree">{`Controller        AOP Proxy          TxManager          HikariCP        ThreadLocal       OrderService        Database
    │                 │                  │                 │                 │                 │                 │
    │── checkout() ──►│                  │                 │                 │                 │                 │
    │                 │── getTx() ──────►│                 │                 │                 │                 │
    │                 │                  │── getConn() ───►│ (mượn Conn#1)   │                 │                 │
    │                 │                  │── setAutoCommit(false) ──────────────────────────────────────────────►│
    │                 │                  │── bindResource(Conn#1) ──────────►│                 │                 │
    │                 │──────────────────────── proceed() ────────────────────────────────────►│                 │
    │                 │                  │                 │                 │◄─ getResource()─│ (save & debit)  │
    │                 │                  │                 │                 │                 │── SQL (flush) ─►│
    │                 │◄──────────────────────── return / throw ───────────────────────────────│                 │
    │                 │── commit() / rollback() ──────────►│────────────────────────────────────────────────────►│
    │                 │                  │── afterCommit() (Event Listeners) │                 │                 │
    │                 │                  │── unbindResource() ──────────────►│                 │                 │
    │                 │                  │── close() ─────►│ (trả Conn#1)    │                 │                 │
    │◄── Response ────│                  │                 │                 │                 │                 │`}</pre>
            </div>

            <div className="tx-methods-list">
              {TX_END_TO_END_FLOW.map((f) => (
                <div key={f.step} className="tx-method-item">
                  <div className="tx-attr-top">
                    <span className="algo-pattern-tag">
                      {f.step} · {f.actor}
                    </span>
                    <code className="tx-method-sig">{f.methodCall}</code>
                  </div>
                  <p className="tx-method-desc" style={{ marginTop: "6px" }}>
                    {f.whatHappens}
                  </p>
                  <code className="tx-example-line" style={{ marginTop: "4px" }}>
                    {f.sqlOrResource}
                  </code>
                </div>
              ))}
            </div>

            <div className="academy-callout callout-tip">
              💡 <strong>Chi tiết nâng cao (Hibernate Write-Behind Flush):</strong> Khi bạn gọi <code>wallet.setBalance(...)</code> trong Bước 5, Hibernate KHÔNG bắn câu <code>UPDATE</code> ngay dòng đó mà gom lại trong Persistence Context chờ tới Bước 6A (<code>flush()</code> trước khi <code>COMMIT</code>) mới gửi 1 lượt xuống DB để tối ưu mạng. Riêng <code>INSERT</code> với <code>GenerationType.IDENTITY</code> (MySQL <code>AUTO_INCREMENT</code>) phải chạy ngay để DB cấp phát ID.
            </div>
          </div>

          {/* 5. Spring Source Code Dissection */}
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">
                🧬 Mổ xẻ mã nguồn thật bên trong Spring (TransactionAspectSupport.invokeWithinTransaction)
              </h4>
              <a
                href="https://github.com/spring-projects/spring-framework/blob/main/spring-tx/src/main/java/org/springframework/transaction/interceptor/TransactionAspectSupport.java"
                target="_blank"
                rel="noreferrer"
                className="algo-knowledge-link"
                style={{ textDecoration: "none" }}
              >
                🔗 Xem Source GitHub chính thức của Spring ↗
              </a>
            </div>
            <p className="practice-desc">
              Đọc đoạn mã nguồn cốt lõi này bạn sẽ hiểu ngay <strong>100% cơ chế</strong>: tại sao Checked Exception lại vẫn gọi <code>commit()</code>, tại sao <code>try/catch</code> làm mất rollback, và tại sao <code>ThreadLocal</code> luôn được dọn trong <code>finally</code>:
            </p>
            <pre className="code-block" style={{ borderRadius: "10px" }}>
              <code>{SPRING_SOURCE_TRACE}</code>
            </pre>
          </div>

          {/* 6. Full 7-Propagation Decision Matrix */}
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">
                🌳 Ma trận quyết định 7 mức Propagation (Connection & Lan tỏa Rollback)
              </h4>
              <a
                href="https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html"
                target="_blank"
                rel="noreferrer"
                className="algo-knowledge-link"
                style={{ textDecoration: "none" }}
              >
                🔗 Spring Propagation Reference ↗
              </a>
            </div>
            <div className="academy-table-scroll">
              <table className="academy-bigo-table">
                <thead>
                  <tr>
                    <th>Propagation</th>
                    <th>Chưa có TX cha</th>
                    <th>Đã có TX cha</th>
                    <th>Số HikariCP Conn</th>
                    <th>Khi hàm con ném lỗi</th>
                    <th>Ứng dụng thực tế</th>
                  </tr>
                </thead>
                <tbody>
                  {PROPAGATION_MATRIX.map((row) => (
                    <tr key={row.mode}>
                      <td>
                        <code>{row.mode}</code>
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "140px" }}>
                        {row.noOuterTx}
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "170px" }}>
                        {row.hasOuterTx}
                      </td>
                      <td>
                        <strong>{row.connections}</strong>
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "200px" }}>
                        {row.childThrows}
                      </td>
                      <td style={{ whiteSpace: "normal", minWidth: "180px" }}>
                        {row.useCase}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 7. Inside Database Engine (WAL, Undo Log, MVCC, Row Locks) */}
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">
                🔬 Bên dưới Database Engine (PostgreSQL / MySQL InnoDB) làm gì trong từng bước?
              </h4>
              <a
                href="https://www.postgresql.org/docs/current/wal-intro.html"
                target="_blank"
                rel="noreferrer"
                className="algo-knowledge-link"
                style={{ textDecoration: "none" }}
              >
                🔗 PostgreSQL WAL & MVCC Docs ↗
              </a>
            </div>
            <div className="tx-methods-list">
              {DB_ENGINE_INTERNALS.map((db) => (
                <div key={db.stage} className="tx-method-item">
                  <code className="tx-method-sig">{db.stage}</code>
                  <p
                    className="tx-method-desc"
                    style={{ whiteSpace: "pre-line", marginTop: "4px" }}
                  >
                    {db.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 8. Production Concurrency: 100 Concurrent Requests vs HikariCP */}
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">
                ⚡ Thực tế Production: 100 Request gọi cùng lúc vào 10 HikariCP Connections
              </h4>
              <a
                href="https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing"
                target="_blank"
                rel="noreferrer"
                className="algo-knowledge-link"
                style={{ textDecoration: "none" }}
              >
                🔗 HikariCP Pool Sizing Wiki ↗
              </a>
            </div>
            <div className="academy-diagram-box">
              <pre className="academy-ascii-tree">{`[100 HTTP Requests] ──► [Tomcat Thread Pool: 200 threads]
                                │
                                ▼
                    [HikariCP Pool: 10 Connections]
                     ├─ 10 Threads ĐANG giữ Conn #1..#10 chạy @Transactional
                     └─ 90 Threads ĐỨNG XẾP HÀNG chờ (tối đa connectionTimeout = 30s)

   • Nếu mỗi @Transactional chỉ chạy DB mất 20ms:
     10 connections / 0.02s = 500 TPS (90 request chờ xong trong < 0.2 giây -> MƯỢT!)

   • Nếu bạn gọi HTTP API / gửi Email mất 2 giây (2000ms) TRONG @Transactional:
     10 connections / 2.0s  = 5 TPS   (90 request xếp hàng 18 giây -> TIMEOUT & SẬP WEB!)`}</pre>
            </div>
            <div className="academy-callout callout-warning">
              ⚠️ <strong>Quy tắc vàng Kiến trúc sư (Little&apos;s Law):</strong> Tốc độ chịu tải tối đa của hệ thống = <code>HikariCP Pool Size / Thời gian giữ Transaction</code>. Muốn chịu tải cao, đừng tăng bừa Pool Size lên 200 (sẽ làm DB quá tải Context Switch) — hãy <strong>rút ngắn tối đa thời gian sống của `@Transactional`</strong> xuống vài mili-giây!
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          SUB-TAB 2: ATTRIBUTES + LIVE BUILDER
      ═══════════════════════════════════════════ */}
      {subTab === "attributes" && (
        <div className="tx-section-stack">
          {/* Live Builder */}
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              🛠️ Cấu hình thử @Transactional & Xem cảnh báo Production
            </h4>
            <div className="tx-builder-grid">
              <div className="tx-builder-controls">
                <label className="tx-field">
                  <span>Propagation</span>
                  <select
                    value={prop}
                    onChange={(e) => setProp(e.target.value)}
                    className="tx-select"
                  >
                    {[
                      "REQUIRED",
                      "REQUIRES_NEW",
                      "NESTED",
                      "SUPPORTS",
                      "MANDATORY",
                      "NOT_SUPPORTED",
                      "NEVER",
                    ].map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="tx-field">
                  <span>Isolation</span>
                  <select
                    value={iso}
                    onChange={(e) => setIso(e.target.value)}
                    className="tx-select"
                  >
                    {[
                      "DEFAULT",
                      "READ_COMMITTED",
                      "REPEATABLE_READ",
                      "SERIALIZABLE",
                      "READ_UNCOMMITTED",
                    ].map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="tx-field">
                  <span>Timeout (giây)</span>
                  <input
                    type="number"
                    min={0}
                    className="tx-select"
                    value={timeoutSec}
                    onChange={(e) => setTimeoutSec(e.target.value)}
                  />
                </label>

                <label className="tx-check-row">
                  <input
                    type="checkbox"
                    checked={readOnly}
                    onChange={(e) => setReadOnly(e.target.checked)}
                  />
                  <span>readOnly = true (Tắt Dirty Checking Hibernate)</span>
                </label>

                <label className="tx-check-row">
                  <input
                    type="checkbox"
                    checked={rollbackAll}
                    onChange={(e) => setRollbackAll(e.target.checked)}
                  />
                  <span>rollbackFor = Exception.class (Rollback cả Checked Ex)</span>
                </label>
              </div>

              <div className="tx-builder-preview">
                <pre className="code-block" style={{ borderRadius: "10px" }}>
                  <code>{generatedAnnotation}</code>
                </pre>
                <div className="tx-builder-warnings">
                  {prop === "REQUIRES_NEW" && (
                    <div className="academy-callout callout-warning">
                      ⚠️ <strong>Cảnh báo Pool Deadlock:</strong> REQUIRES_NEW giữ
                      đồng thời 2 Connection HikariCP khi gọi lồng trong TX cha!
                    </div>
                  )}
                  {prop === "NESTED" && (
                    <div className="academy-callout callout-info">
                      ℹ️ <strong>Lưu ý JPA:</strong> JpaTransactionManager mặc định
                      không hỗ trợ NESTED (Savepoint); thường dùng với JDBC.
                    </div>
                  )}
                  {!rollbackAll && (
                    <div className="academy-callout callout-warning">
                      ⚠️ Không đặt <code>rollbackFor = Exception.class</code>: nếu
                      hàm ném Checked Exception, Spring sẽ VẪN COMMIT!
                    </div>
                  )}
                  {readOnly && (
                    <div className="academy-callout callout-tip">
                      ✅ Đã tối ưu đọc: Hibernate không tạo snapshot Entity, sẵn sàng
                      định tuyến Read Replica.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 6 Attribute Detail Cards */}
          <div className="tx-attr-grid">
            {TX_ATTRIBUTES.map((a) => (
              <div key={a.name} className="tx-attr-card">
                <div className="tx-attr-top">
                  <code className="inline-code">{a.name}</code>
                  <span className="algo-mins">Mặc định: {a.defaultVal}</span>
                </div>
                <p className="practice-desc">{a.summary}</p>
                <div className="algo-hint-box">
                  <strong>⚠️ Bẫy hay gặp:</strong> {a.pitfall}
                </div>
                <code className="tx-example-line">{a.example}</code>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          SUB-TAB 2: CORE SPRING CLASSES & METHODS
      ═══════════════════════════════════════════ */}
      {subTab === "internals" && (
        <div className="tx-section-stack">
          <div className="academy-diagram-box">
            <div className="academy-box-label">
              🗺️ Kiến trúc 5 lớp lõi bên dưới @Transactional
            </div>
            <pre className="academy-ascii-tree">{`Caller ──► [Spring AOP Proxy]
               │
               ▼
   1. TransactionInterceptor / TransactionAspectSupport  (Chặn & điều phối vòng đời)
               │
               ▼
   2. PlatformTransactionManager  (getTransaction / commit / rollback)
               │
               ├──► 3. TransactionStatus                  (isNewTransaction / setRollbackOnly / Savepoint)
               └──► 4. TransactionSynchronizationManager  (ThreadLocal giữ Connection & Event hooks)
               │
               ▼
   5. HikariCP Connection  (setAutoCommit(false) -> SQL -> commit / rollback)`}</pre>
          </div>

          {CORE_CLASSES.map((cls) => (
            <div key={cls.className} className="mock-setup-card">
              <div className="practice-hint-header">
                <span className="algo-pattern-tag">Spring Core Class</span>
                <a
                  href={cls.javadocUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="algo-knowledge-link"
                  style={{ textDecoration: "none" }}
                >
                  🔗 Spring Official Javadoc ↗
                </a>
              </div>
              <h4 className="academy-sec-heading">{cls.className}</h4>
              <p className="academy-mod-sub">{cls.role}</p>
              <div className="tx-methods-list">
                {cls.methods.map((m) => (
                  <div key={m.sig} className="tx-method-item">
                    <code className="tx-method-sig">{m.sig}</code>
                    <p className="tx-method-desc">{m.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ═══════════════════════════════════════════
          SUB-TAB 3: INTERACTIVE FLOW SIMULATOR
      ═══════════════════════════════════════════ */}
      {subTab === "simulator" && (
        <div className="tx-section-stack">
          <div className="algo-filter-pills">
            {SIM_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                className={`kb-filter-pill ${simId === sc.id ? "active" : ""}`}
                onClick={() => {
                  setPlaying(false);
                  setSimId(sc.id);
                  setStepIdx(0);
                }}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className="mock-setup-card">
            <div className="tx-sim-header">
              <h4 className="academy-sec-heading">{step.title}</h4>
              <span
                className={`tx-status-pill status-${step.dbStatus.toLowerCase().replace(/[^a-z]+/g, "-")}`}
              >
                DB: {step.dbStatus}
              </span>
            </div>

            <div className="viz-step-desc">{step.detail}</div>

            <div className="tx-sim-boxes">
              <div className="practice-mini-card">
                <div className="viz-var-name">🛡️ Spring AOP Proxy</div>
                <div className="tx-sim-val">{step.proxyState}</div>
              </div>
              <div className="practice-mini-card">
                <div className="viz-var-name">🧵 ThreadLocal (SyncManager)</div>
                <div className="tx-sim-val">{step.threadLocal}</div>
              </div>
              <div className="practice-mini-card">
                <div className="viz-var-name">🔌 HikariCP Connections</div>
                <ul className="practice-ul" style={{ marginTop: "4px" }}>
                  {step.connections.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="viz-controls">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={stepIdx === 0}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((p) => Math.max(0, p - 1));
                }}
              >
                ◀ Lùi
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (stepIdx >= scenario.steps.length - 1) {
                    setStepIdx(0);
                    setPlaying(true);
                  } else {
                    setPlaying((p) => !p);
                  }
                }}
              >
                {playing ? "⏸ Tạm dừng" : "▶ Tự chạy"}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={stepIdx >= scenario.steps.length - 1}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((p) =>
                    Math.min(scenario.steps.length - 1, p + 1)
                  );
                }}
              >
                Tiếp ▶ ({stepIdx + 1}/{scenario.steps.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          SUB-TAB 5: QUIZ THỰC CHIẾN @TRANSACTIONAL
      ═══════════════════════════════════════════ */}
      {subTab === "playbook" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              🧭 Playbook: Tình huống → Cấu hình nên dùng
            </h4>
            <div className="tx-attr-grid">
              {TX_PLAYBOOK.map((row) => (
                <div key={row.scenario} className="tx-attr-card">
                  <strong style={{ color: "#f8fafc", fontSize: "14px" }}>
                    {row.scenario}
                  </strong>
                  <p className="practice-desc" style={{ color: "#34d399" }}>
                    ✅ {row.recommend}
                  </p>
                  <p className="practice-desc">{row.why}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              ✅ Production Checklist ({TX_CHECKLIST.length} mục)
            </h4>
            <ul className="practice-ul">
              {TX_CHECKLIST.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {subTab === "quiz" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <div>
                <h4 className="practice-sec-title">
                  🧪 Quiz Bắt Bệnh @Transactional Thực Chiến (Senior Level)
                </h4>
                <p className="practice-desc">
                  {TX_QUIZ_QUESTIONS.length} tình huống bẫy kinh điển trong phòng phỏng vấn & Production. Chọn đáp án để xem giải thích chi tiết ngay lập tức.
                </p>
              </div>
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <span className="practice-badge-level">
                  Điểm: {correctCount}/{TX_QUIZ_QUESTIONS.length} (đã làm{" "}
                  {answeredCount}/{TX_QUIZ_QUESTIONS.length})
                </span>
                {answeredCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setQuizAnswers({})}
                  >
                    🔄 Làm lại
                  </button>
                )}
              </div>
            </div>
          </div>

          {TX_QUIZ_QUESTIONS.map((q, qIdx) => {
            const picked = quizAnswers[q.id];
            const hasPicked = picked !== undefined;
            const isCorrect = picked === q.correctIdx;

            return (
              <div key={q.id} className="mock-setup-card">
                <div className="practice-hint-header">
                  <strong style={{ color: "#f8fafc", fontSize: "15px" }}>
                    Câu {qIdx + 1}: {q.title}
                  </strong>
                  {hasPicked && (
                    <span
                      className="practice-badge-level"
                      style={{
                        background: isCorrect
                          ? "rgba(16,185,129,0.2)"
                          : "rgba(239,68,68,0.2)",
                        color: isCorrect ? "#34d399" : "#f87171",
                      }}
                    >
                      {isCorrect ? "✅ Chính xác" : "❌ Chưa đúng"}
                    </span>
                  )}
                </div>

                {q.code && (
                  <pre className="practice-code-block" style={{ marginTop: "10px" }}>
                    <code>{q.code}</code>
                  </pre>
                )}

                <div
                  style={{
                    display: "grid",
                    gap: "8px",
                    marginTop: "12px",
                  }}
                >
                  {q.options.map((opt, optIdx) => {
                    const selected = picked === optIdx;
                    let borderColor = "rgba(148,163,184,0.25)";
                    let bg = "rgba(15,23,42,0.5)";
                    if (hasPicked) {
                      if (optIdx === q.correctIdx) {
                        borderColor = "#10b981";
                        bg = "rgba(16,185,129,0.14)";
                      } else if (selected) {
                        borderColor = "#ef4444";
                        bg = "rgba(239,68,68,0.14)";
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setQuizAnswers((prev) => ({
                            ...prev,
                            [q.id]: optIdx,
                          }))
                        }
                        style={{
                          textAlign: "left",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: `1px solid ${borderColor}`,
                          background: bg,
                          color: "#e2e8f0",
                          cursor: "pointer",
                          fontSize: "14px",
                          lineHeight: 1.5,
                        }}
                      >
                        <strong>{String.fromCharCode(65 + optIdx)}.</strong>{" "}
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {hasPicked && (
                  <div
                    className="practice-mini-card"
                    style={{
                      marginTop: "12px",
                      borderLeft: `3px solid ${isCorrect ? "#10b981" : "#f59e0b"}`,
                    }}
                  >
                    <strong style={{ color: "#93c5fd" }}>💡 Giải thích:</strong>{" "}
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ═══════════════════════════════════════════
          OFFICIAL TRUSTED REFERENCES FOOTER
      ═══════════════════════════════════════════ */}
      <div className="mock-setup-card">
        <h4 className="practice-sec-title">
          ✅ Nguồn tài liệu chính thức & đáng tin cậy (Official References)
        </h4>
        <div className="tx-attr-grid">
          {OFFICIAL_REFERENCES.map((ref) => (
            <a
              key={ref.url}
              href={ref.url}
              target="_blank"
              rel="noreferrer"
              className="tx-attr-card"
              style={{ textDecoration: "none" }}
            >
              <strong style={{ color: "#93c5fd", fontSize: "14px" }}>
                🔗 {ref.title} ↗
              </strong>
              <p className="practice-desc">{ref.desc}</p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
