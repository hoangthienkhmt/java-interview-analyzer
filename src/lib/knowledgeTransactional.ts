// ============================================================
// SPRING @TRANSACTIONAL — DEEP DIVE & PRODUCTION MASTERY
// Architecture, Propagation, Isolation, Rollback rules,
// Silent failures, HikariCP pool pitfalls, Events & Locking
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

export const SPRING_TRANSACTIONAL_TOPIC: KnowledgeTopic = {
  id: "spring-transactional",
  title: "Spring @Transactional — Deep Dive",
  icon: "🔐",
  color: "#ec4899",
  description:
    "Cơ chế AOP Proxy, 7 Propagation, 4 Isolation, Rollback rules, 6 lỗi mất TX, HikariCP Deadlock, TransactionTemplate, Event AFTER_COMMIT, Locking, Spring vs Jakarta, AOP Order, Testing, LazyConnection, WebFlux/R2DBC, Hibernate Flush, Virtual Threads, Observability & AspectJ",
  qnas: [
    // ───────────────────────── 1. Internals ─────────────────────────
    {
      id: "tx-1",
      question:
        "Cơ chế bên dưới của @Transactional trong Spring Boot hoạt động như thế nào? (Proxy, TransactionManager & ThreadLocal)",
      answer:
        "Spring **không** biến đổi bytecode hàm của bạn (mặc định). Thay vào đó, khi khởi tạo Bean có `@Transactional`, Spring bọc Bean đó trong một **AOP Proxy** (CGLIB subclass ở Spring Boot 2+/3+ hoặc JDK Dynamic Proxy). Khi caller gọi hàm từ bên ngoài, lời gọi đi qua `TransactionInterceptor`: (1) Hỏi `PlatformTransactionManager` (VD: `JpaTransactionManager`) mở transaction mới hoặc tham gia transaction hiện có; (2) Lấy 1 JDBC `Connection` từ pool (HikariCP), set `autoCommit = false`; (3) Gắn `Connection` đó vào **`ThreadLocal`** thông qua `TransactionSynchronizationManager` để mọi Repository gọi trong cùng Thread đều dùng chung đúng 1 Connection; (4) Chạy thân hàm nghiệp vụ; (5) Nếu xong xuôi -> `commit()`, nếu có exception khớp rule -> `rollback()`, cuối cùng giải phóng `ThreadLocal` và trả Connection về pool.",
      code: `// Luồng thực thi thực tế khi gọi orderService.createOrder(req):
//
//  Caller
//    │
//    ▼
// [Spring AOP Proxy (OrderService$$SpringCGLIB)]
//    │  1. TransactionInterceptor.invoke()
//    │  2. PlatformTransactionManager.getTransaction()
//    │       -> HikariCP.getConnection()
//    │       -> connection.setAutoCommit(false)
//    │       -> TransactionSynchronizationManager.bindResource(dataSource, conn) [ThreadLocal]
//    ▼
// [Target Object: OrderService.createOrder()]
//    │  -> orderRepo.save(...)   (lấy đúng conn từ ThreadLocal)
//    │  -> paymentRepo.save(...) (lấy đúng conn từ ThreadLocal)
//    ▼
// [TransactionInterceptor — kết thúc]
//    ├─ Thành công      -> conn.commit()
//    ├─ RuntimeException-> conn.rollback()
//    └─ finally         -> unbind ThreadLocal + conn.close() (trả về HikariCP)`,
      codeLanguage: "java",
      tags: ["@Transactional", "Spring AOP", "Proxy", "ThreadLocal", "HikariCP"],
      difficulty: "medium",
      source: "Spring Framework 6 Official Docs — Transaction Management",
    },

    // ───────────────────────── 2. Propagation ─────────────────────────
    {
      id: "tx-2",
      question:
        "Phân biệt 7 mức Propagation trong @Transactional? So sánh REQUIRED vs REQUIRES_NEW vs NESTED và bẫy UnexpectedRollbackException?",
      answer:
        "**Propagation** quy định cách hàm có `@Transactional` ứng xử khi được gọi từ một hàm khác đang có (hoặc chưa có) transaction:\n" +
        "• **REQUIRED (mặc định):** Tham gia TX hiện tại; nếu chưa có thì mở mới.\n" +
        "• **REQUIRES_NEW:** Luôn **tạm dừng (suspend)** TX hiện tại và mở một TX hoàn toàn mới trên **Connection thứ 2** độc lập. Commit/rollback của hàm con không ảnh hưởng hàm cha (rất hay dùng để ghi **Audit Log** kể cả khi giao dịch chính thất bại!).\n" +
        "• **NESTED:** Dùng chung 1 Connection, tạo **JDBC Savepoint** bên trong TX cha. Nếu hàm con lỗi, chỉ rollback về Savepoint (cha vẫn commit được); nhưng nếu cha rollback thì con cũng mất theo (Lưu ý: `JpaTransactionManager` mặc định không hỗ trợ NESTED, chủ yếu dùng với `DataSourceTransactionManager`/JDBC).\n" +
        "• **SUPPORTS:** Có TX thì tham gia, không có thì chạy non-transactional.\n" +
        "• **MANDATORY:** Bắt buộc phải có sẵn TX, không có sẽ ném `IllegalTransactionStateException`.\n" +
        "• **NOT_SUPPORTED:** Tạm dừng TX hiện tại, chạy không có TX.\n" +
        "• **NEVER:** Cấm chạy trong TX (nếu đang có TX sẽ ném exception).\n\n" +
        "⚠️ **Bẫy `UnexpectedRollbackException`:** Khi hàm cha (`REQUIRED`) gọi hàm con (`REQUIRED`), hai hàm dùng **chung 1 TX vật lý**. Nếu hàm con ném `RuntimeException`, Spring đánh dấu TX là `rollback-only`. Dù hàm cha có `try { child(); } catch (Exception e) {}` để nuốt lỗi, lúc hàm cha kết thúc cố `commit()`, Spring vẫn ném **`UnexpectedRollbackException`** và rollback toàn bộ!",
      code: `@Service
public class CheckoutService {
    private final AuditLogService auditLogService;

    @Transactional(propagation = Propagation.REQUIRED)
    public void placeOrder(Order order) {
        orderRepo.save(order);
        try {
            // Audit log dùng REQUIRES_NEW: nếu ghi log lỗi cũng KHÔNG làm hỏng đơn hàng,
            // và ngược lại nếu đơn hàng rollback thì log vẫn được lưu!
            auditLogService.saveAudit("ORDER_CREATED", order.getId());
        } catch (Exception e) {
            log.warn("Audit failed, continue checkout", e);
        }
    }
}

@Service
public class AuditLogService {
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveAudit(String action, Long refId) {
        auditRepo.save(new AuditLog(action, refId));
    }
}`,
      codeLanguage: "java",
      tags: ["Propagation", "REQUIRED", "REQUIRES_NEW", "NESTED", "UnexpectedRollbackException"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Transaction Propagation",
    },

    // ───────────────────────── 3. Isolation Levels ─────────────────────────
    {
      id: "tx-3",
      question:
        "Phân biệt 4 mức Isolation Level (READ_UNCOMMITTED, READ_COMMITTED, REPEATABLE_READ, SERIALIZABLE) và 3 lỗi tranh chấp dữ liệu?",
      answer:
        "3 hiện tượng đọc lỗi khi nhiều transaction chạy đồng thời:\n" +
        "1. **Dirty Read (Đọc bẩn):** TX A đọc dữ liệu TX B vừa sửa nhưng **chưa commit** (nếu B rollback, A đang cầm dữ liệu ma).\n" +
        "2. **Non-Repeatable Read (Đọc không lặp lại):** Trong cùng 1 TX A, đọc dòng `id=1` hai lần ra 2 giá trị khác nhau vì TX B vừa `UPDATE` và commit ở giữa.\n" +
        "3. **Phantom Read (Đọc bóng ma):** Trong cùng 1 TX A, chạy `SELECT COUNT(*) WHERE status='NEW'` hai lần ra số lượng dòng khác nhau vì TX B vừa `INSERT`/`DELETE` và commit ở giữa.\n\n" +
        "4 mức Isolation (từ nhanh nhất -> chặt nhất):\n" +
        "• **READ_UNCOMMITTED:** Dính cả 3 lỗi (gần như không dùng).\n" +
        "• **READ_COMMITTED** *(Mặc định PostgreSQL, Oracle, SQL Server)*: Chặn Dirty Read; vẫn có thể dính Non-Repeatable & Phantom.\n" +
        "• **REPEATABLE_READ** *(Mặc định MySQL InnoDB)*: Chặn Dirty & Non-Repeatable (InnoDB nhờ MVCC + Gap Lock chặn được gần hết cả Phantom).\n" +
        "• **SERIALIZABLE:** Chặn cả 3 nhưng khóa rất mạnh, thông lượng (throughput) giảm mạnh.",
      code: `// Mặc định Spring dùng Isolation.DEFAULT (lấy theo cấu hình DB:
// PostgreSQL = READ_COMMITTED, MySQL InnoDB = REPEATABLE_READ)

@Transactional(isolation = Isolation.READ_COMMITTED)
public AccountSummary getAccountSummary(Long id) {
    return accountRepo.findSummary(id);
}

// Báo cáo đối soát cần số liệu nhất quán trong suốt transaction
@Transactional(isolation = Isolation.REPEATABLE_READ, readOnly = true)
public ReconciliationReport generateEndOfDayReport() {
    BigDecimal totalOrders = orderRepo.sumTodayOrders();
    BigDecimal totalPayments = paymentRepo.sumTodayPayments();
    return new ReconciliationReport(totalOrders, totalPayments);
}`,
      codeLanguage: "java",
      tags: ["Isolation", "Dirty Read", "Phantom Read", "MVCC", "PostgreSQL", "MySQL"],
      difficulty: "medium",
      source: "PostgreSQL 16 & MySQL 8.4 InnoDB Official Docs",
    },

    // ───────────────────────── 4. Rollback Rules ─────────────────────────
    {
      id: "tx-4",
      question:
        "Tại sao @Transactional mặc định KHÔNG rollback với Checked Exception? Cách cấu hình rollbackFor và rollback thủ công?",
      answer:
        "Theo thiết kế lịch sử của Spring (kế thừa từ EJB), `@Transactional` **chỉ tự động rollback** khi method ném ra **Unchecked Exception** (`RuntimeException` và `Error`). Với **Checked Exception** (kế thừa trực tiếp `Exception` như `IOException`, `SQLException`, hoặc custom `InsufficientBalanceException extends Exception`), Spring coi đó là ngoại lệ nghiệp vụ có thể dự liệu được nên sẽ **VẪN COMMIT**!\n\n" +
        "**Cách xử lý chuẩn Production:**\n" +
        "1. Luôn ghi rõ `@Transactional(rollbackFor = Exception.class)` nếu hệ thống có dùng Checked Exception.\n" +
        "2. Hoặc thiết kế toàn bộ custom business exception kế thừa `RuntimeException`.\n" +
        "3. Nếu bắt buộc phải `try-catch` để trả về kết quả lỗi đẹp mà **vẫn muốn rollback**, hãy gọi `TransactionAspectSupport.currentTransactionStatus().setRollbackOnly()`.",
      code: `// ❌ SAI: IOException là Checked Exception -> Spring VẪN COMMIT userRepo.save()!
@Transactional
public void registerAndUploadAvatar(User user, byte[] file) throws IOException {
    userRepo.save(user);
    storageService.upload(file); // ném IOException -> KHÔNG rollback!
}

// ✅ ĐÚNG: Chỉ định rollbackFor = Exception.class
@Transactional(rollbackFor = Exception.class, noRollbackFor = IgnorableWarningException.class)
public void registerSafe(User user, byte[] file) throws IOException {
    userRepo.save(user);
    storageService.upload(file); // ném IOException -> ROLLBACK sạch sẽ!
}

// ✅ ĐÚNG khi phải try-catch nhưng vẫn muốn rollback:
@Transactional
public Result transferMoney(Long from, Long to, BigDecimal amount) {
    try {
        debit(from, amount);
        credit(to, amount);
        return Result.ok();
    } catch (BusinessException e) {
        // Đánh dấu transaction phải rollback dù không ném exception ra ngoài
        TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
        return Result.fail(e.getMessage());
    }
}`,
      codeLanguage: "java",
      tags: ["rollbackFor", "Checked Exception", "RuntimeException", "setRollbackOnly"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Rolling Back a Declarative Transaction",
    },

    // ───────────────────────── 5. 6 Silent Failures ─────────────────────────
    {
      id: "tx-5",
      question:
        "Kể tên 6 lỗi phổ biến nhất khiến @Transactional 'im lặng' không hoạt động (Silent Failures) trong thực tế?",
      answer:
        "Đây là câu hỏi phân loại Junior và Mid/Senior trong hầu hết buổi phỏng vấn Spring Boot:\n" +
        "1. **Self-invocation (Gọi nội bộ trong cùng class):** Gọi `this.methodB()` bỏ qua AOP Proxy $\\rightarrow$ `@Transactional` trên `methodB` vô tác dụng. *Fix:* Tách sang Service khác hoặc đặt `@Transactional` ở method gọi ngoài cùng.\n" +
        "2. **Method là `private`, `final` hoặc `static`:** CGLIB Proxy tạo subclass để override method; nó **không thể** override `private`/`final`/`static` $\\rightarrow$ không gắn được interceptor.\n" +
        "3. **Dùng `try-catch` nuốt Exception:** Proxy chỉ thấy exception thoát ra khỏi method. Nếu bạn `catch` mà không `throw` lại (hoặc không `setRollbackOnly`), Proxy tưởng hàm chạy thành công và **commit**!\n" +
        "4. **Ném Checked Exception mà quên `rollbackFor = Exception.class`.**\n" +
        "5. **Chạy đa luồng (`@Async`, `CompletableFuture.runAsync`, `new Thread`):** Transaction context nằm trong **`ThreadLocal`** của luồng hiện tại, hoàn toàn **không** tự truyền sang luồng con!\n" +
        "6. **Database/Table không hỗ trợ Transaction:** Ví dụ bảng MySQL cũ dùng engine `MyISAM` thay vì `InnoDB`.",
      code: `@Service
public class PitfallService {

    // ❌ LỖI 1: Self-invocation (gọi this.saveData bỏ qua Proxy)
    public void process() {
        this.saveData(); // KHÔNG có transaction!
    }

    // ❌ LỖI 2: private / final method -> CGLIB không override được
    @Transactional
    private void saveData() { /* ... */ }

    // ❌ LỖI 5: Mở luồng mới làm mất ThreadLocal transaction context
    @Transactional
    public void badAsyncUpdate(Order order) {
        orderRepo.save(order);
        CompletableFuture.runAsync(() -> {
            // Luồng này KHÔNG nằm trong transaction của badAsyncUpdate!
            inventoryRepo.decrement(order.getItemId());
        });
    }
}`,
      codeLanguage: "java",
      tags: ["Self-invocation", "CGLIB", "ThreadLocal", "Async", "Pitfalls"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Declarative TX Proxying & AOP",
    },

    // ───────────────────────── 6. readOnly = true ─────────────────────────
    {
      id: "tx-6",
      question:
        "@Transactional(readOnly = true) thực sự tối ưu những gì ở tầng Hibernate, JDBC và Database?",
      answer:
        "Rất nhiều dev nghĩ `readOnly = true` chỉ để 'làm cảnh', nhưng thực tế nó mang lại **4 tối ưu lớn** cho các API đọc dữ liệu (GET):\n" +
        "1. **Tắt Dirty Checking của Hibernate:** Bình thường Hibernate phải tạo bản sao (snapshot) của mọi Entity vừa load để so sánh thay đổi lúc flush. Với `readOnly = true`, Spring set `FlushMode.MANUAL` và bỏ qua việc tạo snapshot $\\rightarrow$ giảm mạnh **RAM và CPU GC** khi query danh sách lớn.\n" +
        "2. **Bỏ qua auto-flush trước query:** Không tốn thời gian đồng bộ Persistence Context.\n" +
        "3. **Gợi ý cho JDBC Driver & DB:** Gọi `connection.setReadOnly(true)`, giúp MySQL/PostgreSQL bỏ qua việc cấp phát Transaction ID (TXID) không cần thiết.\n" +
        "4. **Định tuyến Master / Read Replica:** Kết hợp `AbstractRoutingDataSource` để tự động đẩy mọi hàm `readOnly = true` sang DB Replica, giảm tải cho DB Master!",
      code: `// Best practice: Đặt readOnly = true ở mức class, chỉ ghi đè @Transactional ở hàm ghi
@Service
@Transactional(readOnly = true)
public class ProductService {

    public List<ProductDto> listProducts(Pageable pageable) {
        // Không dirty-checking, không snapshot, định tuyến sang Read Replica!
        return productRepo.findAllSummaries(pageable);
    }

    @Transactional // ghi đè readOnly = false cho thao tác ghi
    public Product createProduct(CreateProductCmd cmd) {
        return productRepo.save(new Product(cmd));
    }
}`,
      codeLanguage: "java",
      tags: ["readOnly", "Hibernate", "Dirty Checking", "Read Replica", "Performance"],
      difficulty: "medium",
      source: "Hibernate ORM 6 User Guide & Vlad Mihalcea (High-Performance Java Persistence)",
    },

    // ───────────────────────── 7. Connection Pool & TransactionTemplate ─────────────────────────
    {
      id: "tx-7",
      question:
        "Tại sao TUYỆT ĐỐI không được gọi External HTTP API / Email / File IO bên trong @Transactional? Cách dùng TransactionTemplate để sửa?",
      answer:
        "Trong Spring, khi vào hàm `@Transactional`, 1 DB Connection từ HikariCP bị giữ chặt (held) từ đầu đến khi hàm kết thúc. Mặc định HikariCP chỉ có **`maximumPoolSize = 10`** connections.\n\n" +
        "Nếu bạn gọi cổng thanh toán VNPay/Stripe (tốn 3–5 giây) bên trong `@Transactional`, chỉ cần **10 người thanh toán cùng lúc** là **100% DB Connection bị chiếm sạch** $\\rightarrow$ mọi API khác (kể cả trang chủ, login) đều bị treo và văng lỗi `SQLTransientConnectionException: HikariPool - Connection is not available`!\n\n" +
        "**Giải pháp:** Tách lời gọi mạng ra **ngoài** transaction, và dùng **`TransactionTemplate`** (Programmatic Transaction) để chỉ mở transaction trong đúng vài mili-giây cần đọc/ghi DB.",
      code: `@Service
public class PaymentService {
    private final TransactionTemplate txTemplate;
    private final StripeClient stripeClient;

    // ❌ TRÁNH: Giữ DB connection suốt 4 giây chờ Stripe trả lời!
    // @Transactional
    // public void payBad(Order order) {
    //     orderRepo.save(order);
    //     stripeClient.charge(order); // 4000ms network I/O!
    // }

    // ✅ CHUẨN PRODUCTION: Chỉ mở TX khi chạm DB, gọi HTTP ở ngoài TX
    public void payGood(Long orderId) {
        // 1. Đọc & đánh dấu PENDING (~5ms)
        Order order = txTemplate.execute(status -> {
            Order o = orderRepo.findById(orderId).orElseThrow();
            o.markPending();
            return orderRepo.save(o);
        });

        // 2. Gọi Stripe API bên NGOÀI transaction (0 DB connection bị giữ!)
        PaymentReceipt receipt = stripeClient.charge(order.getTotal());

        // 3. Cập nhật PAID (~5ms)
        txTemplate.executeWithoutResult(status -> {
            Order o = orderRepo.findById(orderId).orElseThrow();
            o.markPaid(receipt.getTxnId());
        });
    }
}`,
      codeLanguage: "java",
      tags: ["HikariCP", "TransactionTemplate", "Connection Pool", "Performance", "Production"],
      difficulty: "hard",
      source: "HikariCP Official Wiki (About Pool Sizing) & High-Performance Java Persistence",
    },

    // ───────────────────────── 8. REQUIRES_NEW Pool Deadlock ─────────────────────────
    {
      id: "tx-8",
      question:
        "Giải thích lỗi Connection Pool Deadlock khi kết hợp @Transactional + Propagation.REQUIRES_NEW và cách phòng tránh?",
      answer:
        "Khi hàm cha (`REQUIRED`) gọi hàm con (`REQUIRES_NEW`), hàm cha **vẫn giữ Connection #1** (chỉ tạm dừng TX chứ không trả connection về pool), đồng thời hàm con đòi thêm **Connection #2** từ HikariCP.\n\n" +
        "**Kịch bản Deadlock:** Giả sử `maximumPoolSize = 10` và có **10 request** đồng thời chạy vào hàm cha $\\rightarrow$ cả 10 Connection trong pool đều đang bị 10 hàm cha nắm giữ. Tiếp theo cả 10 hàm cha đều gọi hàm con `REQUIRES_NEW` và đứng chờ Connection thứ 2 $\\rightarrow$ **không ai nhả Connection để người khác chạy tiếp** $\\rightarrow$ 100% luồng treo đến khi hết `connectionTimeout` (30 giây) rồi đồng loạt sập!\n\n" +
        "**Cách phòng tránh:**\n" +
        "• Công thức an toàn cho Pool Size khi có 1 tầng lồng `REQUIRES_NEW`: `poolSize >= concurrentThreads * 2`.\n" +
        "• Tốt hơn nữa: Bỏ `REQUIRES_NEW` đồng bộ, chuyển sang đẩy sự kiện bất đồng bộ (`@TransactionalEventListener` + `@Async` hoặc Message Queue) hoặc tách 2 transaction nối tiếp nhau bằng `TransactionTemplate`.",
      code: `// Minh họa cấu hình an toàn nếu bắt buộc có nested REQUIRES_NEW:
// application.yml:
// spring:
//   datasource:
//     hikari:
//       maximum-pool-size: 20
//       connection-timeout: 5000 # fail-fast thay vì treo 30s
//
// Hoặc thiết kế lại: chạy TX1 xong (nhả connection) -> rồi mới chạy TX2!
public void processWithoutNestedConnection(Order order) {
    txTemplate.executeWithoutResult(s -> orderRepo.save(order));      // Lấy & trả conn
    txTemplate.executeWithoutResult(s -> auditRepo.saveLog(order));   // Lấy & trả conn
}`,
      codeLanguage: "java",
      tags: ["REQUIRES_NEW", "Deadlock", "HikariCP", "Connection Pool"],
      difficulty: "hard",
      source: "HikariCP Official Wiki — About Pool Sizing & Spring Docs",
    },

    // ───────────────────────── 9. TransactionalEventListener ─────────────────────────
    {
      id: "tx-9",
      question:
        "Làm sao gửi Email hoặc bắn Kafka Event CHỈ KHI @Transactional đã commit thành công? Lưu ý quan trọng với @TransactionalEventListener?",
      answer:
        "Nếu bạn gửi Email hoặc gọi `kafkaTemplate.send()` trực tiếp bên trong `@Transactional`, sẽ xảy ra 2 lỗi nghiêm trọng: (1) Nếu ở dòng cuối hàm DB bị lỗi constraint và **rollback**, khách hàng vẫn nhận được Email 'Đặt hàng thành công' hoặc Kafka consumer đọc phải `orderId` không tồn tại trong DB! (2) Consumer bên kia đọc quá nhanh trước khi DB kịp commit sẽ dính `EntityNotFoundException`.\n\n" +
        "**Giải pháp chuẩn Spring:** Phát một Spring Domain Event bằng `ApplicationEventPublisher` và lắng nghe bằng **`@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`**.\n\n" +
        "⚠️ **Cạm bẫy kinh điển:** Bên trong hàm `AFTER_COMMIT`, transaction cũ đã commit và đóng rồi! Nếu trong listener bạn muốn **ghi tiếp xuống DB**, bạn BẮT BUỘC phải gắn `@Transactional(propagation = Propagation.REQUIRES_NEW)` (nếu chỉ gắn `@Transactional` mặc định thì câu `save()` sẽ không bao giờ commit!). Với hệ thống tài chính cần đảm bảo **không mất event** ngay cả khi app crash ngay sau commit, hãy dùng **Transactional Outbox Pattern**.",
      code: `@Service
public class OrderService {
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public Order createOrder(Order order) {
        Order saved = orderRepo.save(order);
        // Chỉ ĐĂNG KÝ event, CHƯA chạy listener ngay lập tức!
        eventPublisher.publishEvent(new OrderCreatedEvent(saved.getId()));
        return saved;
    } // <-- Commit DB thành công tại đây -> Spring mới kích hoạt listener bên dưới!
}

@Component
public class OrderEventListener {

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderCreated(OrderCreatedEvent event) {
        // Đảm bảo 100% đơn hàng đã tồn tại trong DB trước khi gửi mail / bắn Kafka
        emailService.sendConfirmation(event.orderId());
    }

    // ⚠️ Nếu cần GHI DB trong AFTER_COMMIT -> BẮT BUỘC dùng REQUIRES_NEW!
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void updateAnalyticsAfterCommit(OrderCreatedEvent event) {
        statsRepo.incrementOrderCount();
    }
}`,
      codeLanguage: "java",
      tags: ["TransactionalEventListener", "AFTER_COMMIT", "Kafka", "Outbox Pattern", "Events"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Transaction-bound Events & Microservices.io (Outbox)",
    },

    // ───────────────────────── 10. Locking & Concurrency ─────────────────────────
    {
      id: "tx-10",
      question:
        "Chỉ dùng @Transactional có chống được Race Condition (trừ tiền âm ví / bán quá tồn kho) không? So sánh Optimistic Lock, Pessimistic Lock và Atomic Update?",
      answer:
        "**KHÔNG!** Mặc định `@Transactional` (ở mức `READ_COMMITTED`) chỉ đảm bảo tính nguyên tử (Atomicity) của 1 luồng, **không** khóa dòng dữ liệu khi 2 luồng cùng đọc `balance = 100k` rồi cùng trừ `100k` (Lost Update).\n\n" +
        "3 cách chống Race Condition chuẩn trong Spring Data JPA:\n" +
        "1. **Atomic Conditional Update (Nhanh & an toàn nhất cho cộng/trừ số dư):** Đẩy điều kiện kiểm tra thẳng xuống 1 câu `UPDATE ... SET balance = balance - :amt WHERE id = :id AND balance >= :amt`. DB tự khóa dòng trong tích tắc, trả về số dòng ảnh hưởng (`0` = không đủ tiền).\n" +
        "2. **Optimistic Locking (`@Version`):** Thêm cột `version` vào Entity. Khi update, Hibernate chạy `WHERE id=? AND version=?`. Nếu luồng khác vừa sửa trước, ném `OptimisticLockException` để retry. *Phù hợp:* Đọc nhiều, ít xung đột.\n" +
        "3. **Pessimistic Locking (`@Lock(LockModeType.PESSIMISTIC_WRITE)`):** Chạy `SELECT ... FOR UPDATE` khóa cứng dòng dữ liệu cho đến khi commit. *Phù hợp:* Xung đột cực cao (Flash Sale, chuyển khoản). ⚠️ *Quy tắc tránh DB Deadlock khi khóa 2 tài khoản (chuyển tiền A $\\rightarrow$ B):* Luôn khóa theo **thứ tự ID tăng dần** (`min(fromId, toId)` trước, `max(fromId, toId)` sau)!",
      code: `// 1. Atomic Conditional Update (Khuyên dùng cho Wallet / Inventory)
public interface WalletRepository extends JpaRepository<Wallet, Long> {
    @Modifying
    @Query("UPDATE Wallet w SET w.balance = w.balance - :amt WHERE w.id = :id AND w.balance >= :amt")
    int debitIfEnough(@Param("id") Long id, @Param("amt") BigDecimal amt);

    // 2. Pessimistic Lock (SELECT ... FOR UPDATE)
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT w FROM Wallet w WHERE w.id = :id")
    Optional<Wallet> findByIdForUpdate(@Param("id") Long id);
}

// 3. Tránh Deadlock khi chuyển khoản giữa 2 ví bằng cách lock theo thứ tự ID tăng dần
@Transactional
public void transfer(Long fromId, Long toId, BigDecimal amount) {
    Long firstId = Math.min(fromId, toId);
    Long secondId = Math.max(fromId, toId);

    Wallet first = walletRepo.findByIdForUpdate(firstId).orElseThrow();
    Wallet second = walletRepo.findByIdForUpdate(secondId).orElseThrow();

    Wallet source = fromId.equals(firstId) ? first : second;
    Wallet target = fromId.equals(firstId) ? second : first;
    source.debit(amount);
    target.credit(amount);
}`,
      codeLanguage: "java",
      tags: ["Concurrency", "Optimistic Lock", "Pessimistic Lock", "@Version", "Deadlock", "SELECT FOR UPDATE"],
      difficulty: "hard",
      source: "Jakarta Persistence (JPA) Spec & Hibernate ORM 6 User Guide — Locking",
    },

    // ───────────────────────── 11. Spring vs Jakarta @Transactional ─────────────────────────
    {
      id: "tx-11",
      question:
        "Phân biệt `org.springframework.transaction.annotation.Transactional` và `jakarta.transaction.Transactional`? Import nhầm gây hậu quả gì?",
      answer:
        "Trong Spring Boot 3, IDE rất hay gợi ý nhầm giữa 2 annotation cùng tên `@Transactional`:\n" +
        "• **Spring `@Transactional` (`org.springframework.transaction.annotation.Transactional`):** Hỗ trợ đầy đủ nhất trong hệ sinh thái Spring — có **`readOnly`**, **`isolation`**, **`timeout`**, **`transactionManager`**, đủ 7 mức `Propagation` (kể cả **`NESTED`** Savepoint), `rollbackFor` / `noRollbackFor`.\n" +
        "• **Jakarta `@Transactional` (`jakarta.transaction.Transactional`):** Chuẩn JTA/CDI — Spring vẫn hiểu và mở transaction được, NHƯNG **KHÔNG có** `readOnly`, **KHÔNG có** `isolation`, **KHÔNG có** `timeout`, **KHÔNG có** `NESTED`, và dùng tên thuộc tính khác (`TxType.REQUIRES_NEW`, `rollbackOn`, `dontRollbackOn`).\n\n" +
        "**Khuyến nghị:** Trong dự án Spring Boot, luôn thống nhất import **`org.springframework.transaction.annotation.Transactional`** để tận dụng `readOnly = true`, `timeout` và `isolation`.",
      code: `// ✅ KHUYÊN DÙNG trong Spring Boot:
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;

@Transactional(
    propagation = Propagation.REQUIRED,
    isolation = Isolation.READ_COMMITTED,
    readOnly = true,
    timeout = 10,
    rollbackFor = Exception.class
)
public OrderDto findOrder(Long id) { /* ... */ }

// ⚠️ Jakarta JTA (thiếu readOnly, isolation, timeout, NESTED):
// import jakarta.transaction.Transactional;
// @Transactional(value = TxType.REQUIRES_NEW, rollbackOn = Exception.class)`,
      codeLanguage: "java",
      tags: ["Spring vs Jakarta", "@Transactional", "JTA", "Spring Boot 3"],
      difficulty: "medium",
      source: "Spring Framework 6 Official Docs — Using @Transactional & JTA",
    },

    // ───────────────────────── 12. Placement & AOP Order (Lock/Retry) ─────────────────────────
    {
      id: "tx-12",
      question:
        "Đặt @Transactional trên Interface vs Class vs Method khác nhau thế nào? Tại sao thứ tự giữa Distributed Lock / @Retryable và @Transactional cực kỳ nguy hiểm?",
      answer:
        "1. **Vị trí đặt `@Transactional`:**\n" +
        "   • **Method ghi đè Class:** Đặt `@Transactional(readOnly = true)` ở Class và `@Transactional` ở method ghi là Best Practice.\n" +
        "   • **KHÔNG đặt trên Interface:** Spring Docs khuyến cáo rõ không đặt trên Interface vì nó **chỉ hoạt động với JDK Dynamic Proxy**, còn khi dùng **CGLIB Proxy** (mặc định Spring Boot 2+/3+) annotation trên Interface sẽ **không được kế thừa**!\n\n" +
        "2. **Bẫy thứ tự AOP (`@Order`) với Redis Lock / `@Retryable`:**\n" +
        "   • ❌ **SAI (Lock nằm TRONG `@Transactional`):** Luồng A mở TX $\\rightarrow$ lấy Redis Lock $\\rightarrow$ trừ tiền (chưa commit!) $\\rightarrow$ **nhả Redis Lock** $\\rightarrow$ Luồng B lập tức vào lấy Lock và **đọc số dư CŨ** trước khi Luồng A kịp `COMMIT`!\n" +
        "   • ✅ **ĐÚNG (Lock / `@Retryable` phải bọc NGOÀI `@Transactional`):** Luồng A lấy Lock $\\rightarrow$ mở TX $\\rightarrow$ trừ tiền $\\rightarrow$ **`COMMIT` xong xuống DB** $\\rightarrow$ rồi mới nhả Lock cho Luồng B vào!",
      code: `// ✅ ĐÚNG: Đặt @Retryable / Distributed Lock ở lớp NGOÀI, gọi sang Service có @Transactional
@Service
public class OrderFacade {
    private final RedissonClient redisson;
    private final OrderTxService orderTxService;

    public void purchaseWithLock(Long productId, Long userId) {
        RLock lock = redisson.getLock("lock:product:" + productId);
        lock.lock();
        try {
            // @Transactional mở & COMMIT XONG HẲN bên trong khối lock này!
            orderTxService.deductStockAndCreateOrder(productId, userId);
        } finally {
            lock.unlock(); // Chỉ nhả lock SAU KHI DB đã commit!
        }
    }
}

// Hoặc nếu dùng Custom @Aspect: đặt @Order(1) cho Lock/Retry Aspect
// (nhỏ hơn Ordered.LOWEST_PRECEDENCE của @Transactional) để chạy bọc bên ngoài!`,
      codeLanguage: "java",
      tags: ["AOP Order", "Distributed Lock", "Retryable", "CGLIB", "Best Practices"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — AOP Advice Ordering & @Transactional",
    },

    // ───────────────────────── 13. @Transactional in Tests ─────────────────────────
    {
      id: "tx-13",
      question:
        "Những cạm bẫy khi gắn `@Transactional` trên Unit/Integration Test (`@SpringBootTest`) — Tại sao test chạy XANH nhưng lên Production lại SẬP?",
      answer:
        "Trong Spring Test, gắn `@Transactional` lên test method làm Spring **tự động ROLLBACK** sau khi test chạy xong để dọn DB. Nhưng điều này che giấu **3 lỗi chết người**:\n" +
        "1. **Không chạy `flush()` $\\rightarrow$ Ẩn lỗi SQL Constraint:** Hibernate chỉ gom thay đổi trong Persistence Context, cuối test bị rollback luôn nên câu `INSERT`/`UPDATE` thậm chí chưa từng gửi xuống DB! Lỗi `NOT NULL`, `UNIQUE`, hoặc chiều dài `VARCHAR` bị bỏ lọt.\n" +
        "2. **Giả lập sai `LazyInitializationException`:** Vì cả test method nằm trong 1 TX, `order.getItems()` ở test chạy mượt, nhưng lên Production ngoài phạm vi Service lại văng `LazyInitializationException`!\n" +
        "3. **Không dùng được với `TestRestTemplate` / `WebTestClient` (RANDOM_PORT):** HTTP request chạy trên **Thread khác (Tomcat)** nên hoàn toàn **KHÔNG nhìn thấy** dữ liệu mà test vừa `save()` trong TX chưa commit!\n\n" +
        "**Cách test chuẩn:** Với `@DataJpaTest` hãy gọi `entityManager.flush(); entityManager.clear();` trước khi assert. Với full-stack `@SpringBootTest(webEnvironment = RANDOM_PORT)`, **KHÔNG** gắn `@Transactional` lên test — hãy dọn DB bằng `@Sql` / `deleteAll()` hoặc Testcontainers!",
      code: `@DataJpaTest
class OrderRepositoryTest {
    @Autowired OrderRepository orderRepo;
    @Autowired TestEntityManager em;

    @Test
    void shouldPersistAndReloadFromDatabase() {
        Order saved = orderRepo.save(new Order("ORD-01", 100_000));

        // ✅ BẮT BUỘC flush & clear để ép Hibernate bắn SQL thật và xóa cache L1!
        em.flush();
        em.clear();

        Order reloaded = orderRepo.findById(saved.getId()).orElseThrow();
        assertThat(reloaded.getCode()).isEqualTo("ORD-01");
    }
}`,
      codeLanguage: "java",
      tags: ["Testing", "SpringBootTest", "DataJpaTest", "flush", "LazyInitializationException"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Test-managed Transactions",
    },

    // ───────────────────────── 14. Multi-DataSource & Distributed TX ─────────────────────────
    {
      id: "tx-14",
      question:
        "Xử lý `@Transactional` khi ứng dụng kết nối 2 Database khác nhau (Multi-DataSource) hoặc nhiều Microservices như thế nào?",
      answer:
        "Một `@Transactional` thông thường chỉ quản lý giao dịch trên **ĐÚNG 1 `PlatformTransactionManager`** (1 Database duy nhất).\n\n" +
        "**1. Trong cùng 1 Monolith có 2 Database (`orderDB` & `billingDB`):**\n" +
        "• Khai báo 2 Bean `PlatformTransactionManager` riêng biệt (đánh dấu 1 cái là `@Primary`), và chỉ định tên rõ ràng khi dùng: `@Transactional(\"billingTxManager\")`.\n" +
        "• Không dùng `ChainedTransactionManager` (Spring đã **deprecated** vì không đảm bảo nguyên tử thật khi DB #2 lỗi lúc commit sau khi DB #1 đã commit!).\n\n" +
        "**2. Giữa nhiều Microservices (Distributed Transaction):**\n" +
        "• **2PC / XA (JTA):** Khóa tài nguyên trên tất cả DB cùng lúc $\\rightarrow$ chậm, blocking và không scale được trên Microservices.\n" +
        "• **Chuẩn hiện đại:** Dùng **Transactional Outbox Pattern** (lưu nghiệp vụ + lưu bản ghi event vào bảng `outbox` trong **cùng 1 `@Transactional` cục bộ**, rồi Debezium/Poller đẩy sang Kafka) kết hợp **Saga Pattern** (Eventual Consistency + Compensating Transaction nếu bước sau lỗi)!",
      code: `// Cấu hình chỉ định rõ TransactionManager cho từng DataSource:
@Service
public class MultiDbService {

    @Transactional("orderTxManager")
    public void saveOrder(Order o) {
        orderRepo.save(o);
    }

    @Transactional("analyticsTxManager")
    public void saveReport(DailyReport r) {
        analyticsRepo.save(r);
    }
}

// Transactional Outbox Pattern (1 DB TX duy nhất đảm bảo không mất Event!):
@Transactional
public void createOrderWithOutbox(Order order) {
    orderRepo.save(order);
    outboxRepo.save(OutboxEvent.of("ORDER_CREATED", order.getId()));
    // Cả 2 cùng commit hoặc cùng rollback! Debezium/Worker sẽ đọc bảng outbox đẩy lên Kafka.
}`,
      codeLanguage: "java",
      tags: ["Multi-DataSource", "Distributed Transaction", "Outbox Pattern", "Saga", "2PC"],
      difficulty: "hard",
      source: "Microservices.io (Transactional Outbox & Saga) & Spring Data Docs",
    },

    // ───────────────────────── 15. LazyConnection & Open-In-View ─────────────────────────
    {
      id: "tx-15",
      question:
        "`LazyConnectionDataSourceProxy` là gì và tại sao nên tắt `spring.jpa.open-in-view=false` trên Production?",
      answer:
        "2 tối ưu Connection Pool cực kỳ quan trọng mà các hệ thống chịu tải cao luôn bật:\n\n" +
        "1. **`LazyConnectionDataSourceProxy`:** Mặc định khi bước vào hàm `@Transactional`, Spring mượn 1 Connection từ HikariCP **NGAY LẬP TỨC** — kể cả khi đầu hàm có `if (redisCache.has(id)) return cached;` và không hề chạy câu SQL nào! Bọc `DataSource` trong `LazyConnectionDataSourceProxy` giúp Spring **chỉ mượn JDBC Connection đúng lúc câu SQL đầu tiên thực sự thực thi**.\n\n" +
        "2. **Tắt `spring.jpa.open-in-view=false` (OSIV):** Mặc định Spring Boot bật `open-in-view = true`! Điều này giữ `EntityManager` (và có thể giữ luôn **DB Connection**) mở suốt từ Controller $\\rightarrow$ Service $\\rightarrow$ cho tới tận lúc Jackson serialize xong JSON trả về client (hoặc gọi API khác trong Controller)! Tắt `open-in-view: false` giúp trả Connection về HikariCP **ngay khi rời khỏi `@Transactional`**, đồng thời ép lập trình viên fetch đúng dữ liệu cần thiết (DTO / `JOIN FETCH`) thay vì để lộ N+1 query lúc render JSON!",
      code: `# 1. application-prod.yml — LUÔN tắt OSIV trên Production:
spring:
  jpa:
    open-in-view: false

// 2. Bọc HikariDataSource bằng LazyConnectionDataSourceProxy:
@Bean
@Primary
public DataSource dataSource(HikariDataSource hikariDataSource) {
    // Chỉ mượn Connection từ HikariCP khi thực sự có câu SQL đầu tiên chạy!
    return new LazyConnectionDataSourceProxy(hikariDataSource);
}`,
      codeLanguage: "java",
      tags: ["LazyConnectionDataSourceProxy", "OSIV", "open-in-view", "HikariCP", "Performance"],
      difficulty: "hard",
      source: "Spring Framework Docs — LazyConnectionDataSourceProxy & Vlad Mihalcea",
    },

    // ───────────────────────── 16. Reactive WebFlux & R2DBC ─────────────────────────
    {
      id: "tx-16",
      question:
        "`@Transactional` hoạt động thế nào trong Spring WebFlux / R2DBC? Tại sao không dùng `ThreadLocal` như JDBC truyền thống?",
      answer:
        "Trong **Spring MVC + JDBC** (blocking), 1 HTTP request bám cố định trên 1 OS thread từ đầu tới cuối $\\rightarrow$ `TransactionSynchronizationManager` lưu `Connection` vào **`ThreadLocal`** là đủ.\n\n" +
        "Ngược lại, trong **Spring WebFlux + R2DBC** (non-blocking trên Netty Event Loop), 1 request có thể **nhảy qua nhiều Event Loop thread khác nhau** ở mỗi bước `flatMap()` $\\rightarrow$ `ThreadLocal` hoàn toàn **vô dụng**!\n\n" +
        "**Cách Spring giải quyết (từ Spring 5.2+):**\n" +
        "• Dùng **`ReactiveTransactionManager`** (VD: `R2dbcTransactionManager`) thay cho `PlatformTransactionManager`.\n" +
        "• Gắn transaction context vào **Project Reactor `Context`** (đi theo chuỗi `Mono`/`Flux` bất kể đổi thread).\n" +
        "• Hỗ trợ cả `@Transactional` (trên hàm trả về `Mono`/`Flux`) lẫn programmatic **`TransactionalOperator`** (tương đương `TransactionTemplate`).\n\n" +
        "⚠️ **Quy tắc sống còn:** Method gắn `@Transactional` reactive **BẮT BUỘC phải trả về `Publisher` (`Mono` / `Flux`)** và tuyệt đối không gọi `.block()` bên trong!",
      code: `@Service
public class ReactiveOrderService {
    private final ReactiveOrderRepo orderRepo;
    private final TransactionalOperator txOperator;

    // ✅ Cách 1: Declarative @Transactional với R2dbcTransactionManager
    @Transactional
    public Mono<Order> createOrder(Order order) {
        return orderRepo.save(order)
            .flatMap(saved -> auditRepo.save(new Audit(saved.getId())).thenReturn(saved));
        // Transaction chảy qua Reactor Context, commit khi Mono complete, rollback khi onError!
    }

    // ✅ Cách 2: Programmatic với TransactionalOperator (linh hoạt như TransactionTemplate)
    public Mono<Order> createWithOperator(Order order) {
        return orderRepo.save(order)
            .as(txOperator::transactional);
    }
}`,
      codeLanguage: "java",
      tags: ["WebFlux", "R2DBC", "ReactiveTransactionManager", "TransactionalOperator", "Reactor Context"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Reactive Transactions & Spring Data R2DBC",
    },

    // ───────────────────────── 17. Hibernate Flush Mode & L1 Cache OOM ─────────────────────────
    {
      id: "tx-17",
      question:
        "Hiểu đúng về Hibernate Persistence Context (L1 Cache), thứ tự thực thi SQL lúc Flush và bẫy `OutOfMemoryError` khi lặp `save()` trong `@Transactional`?",
      answer:
        "Bên trong 1 `@Transactional` dùng JPA/Hibernate, mọi Entity bạn `find()` hoặc `save()` đều bị giữ tham chiếu trong **Persistence Context (L1 Cache)** cho tới khi kết thúc transaction!\n\n" +
        "**2 cạm bẫy Production cực kỳ hay gặp:**\n" +
        "1. **Tràn RAM (`OutOfMemoryError`) khi Batch Insert/Update:** Nếu viết vòng `for (int i = 0; i < 100_000; i++) repo.save(entity);` trong 1 `@Transactional`, Hibernate ôm cả 100.000 Entity + 100.000 bản snapshot dirty-checking trong RAM $\\rightarrow$ GC pause nặng hoặc sập JVM! **Fix:** Định kỳ mỗi 500–1000 dòng gọi `entityManager.flush()` rồi `entityManager.clear()`, bật `hibernate.jdbc.batch_size: 50`, hoặc dùng `JdbcTemplate.batchUpdate()`.\n" +
        "2. **Thứ tự SQL lúc Flush (`INSERT -> UPDATE -> DELETE`):** Hibernate **không** bắn SQL theo đúng thứ tự code Java bạn gọi! Nếu bạn gọi `repo.delete(oldUser)` rồi ngay sau đó `repo.save(newUserWithSameUniqueEmail)` trong cùng 1 TX, Hibernate sẽ chạy **`INSERT` trước `DELETE`** $\\rightarrow$ nổ lỗi **`DataIntegrityViolationException` (Unique Constraint)**! **Fix:** Gọi `repo.flush()` ngay sau `delete()` để ép DB xóa trước khi insert.",
      code: `@Transactional
public void replaceUserEmail(User oldUser, User newUser) {
    userRepo.delete(oldUser);
    userRepo.flush(); // ✅ Ép Hibernate bắn DELETE xuống DB TRƯỚC khi INSERT!
    userRepo.save(newUser);
}

@Transactional
public void bulkInsertSafe(List<Order> orders) {
    int batchSize = 500;
    for (int i = 0; i < orders.size(); i++) {
        entityManager.persist(orders.get(i));
        if ((i + 1) % batchSize == 0) {
            entityManager.flush(); // Đẩy batch SQL xuống DB
            entityManager.clear(); // Giải phóng RAM của L1 Cache!
        }
    }
}`,
      codeLanguage: "java",
      tags: ["Hibernate", "Flush", "Persistence Context", "L1 Cache", "Batch Insert", "OOM"],
      difficulty: "hard",
      source: "Hibernate ORM 6 User Guide — Flushing & Batching",
    },

    // ───────────────────────── 18. Java 21 Virtual Threads & @Transactional ─────────────────────────
    {
      id: "tx-18",
      question:
        "Khi bật Java 21 Virtual Threads (`spring.threads.virtual.enabled=true`), cần lưu ý gì khi dùng `@Transactional` và HikariCP?",
      answer:
        "Virtual Threads (Project Loom) cho phép Spring Boot tạo hàng chục nghìn luồng nhẹ để xử lý HTTP request đồng thời, nhưng **Database & HikariCP vẫn là nút cổ chai hữu hạn**:\n\n" +
        "1. **Cạn Connection Pool cực nhanh:** Nếu 5.000 Virtual Threads cùng chui vào hàm `@Transactional` nhưng HikariCP chỉ có 20 connections $\\rightarrow$ 4.980 luồng phải xếp hàng chờ connection và dễ đồng loạt timeout (`SQLTransientConnectionException`). **Cách xử lý:** Giữ scope `@Transactional` cực ngắn, tuyệt đối không gọi HTTP/AI API trong TX, và dùng **`Semaphore`** (thay vì thread pool) để giới hạn số luồng đồng thời vào tác vụ nặng DB.\n" +
        "2. **Carrier Thread Pinning (Java 21–23):** Một số JDBC Driver cũ (hoặc phiên bản HikariCP cũ) dùng `synchronized` bao quanh thao tác mạng socket, khiến Virtual Thread bị **ghim chặt (pinned)** vào OS Carrier Thread $\\rightarrow$ mất lợi ích concurrency. **Cách xử lý:** Nâng cấp JDBC Driver (PostgreSQL, MySQL Connector/J 9+, HikariCP 5.1+) đã thay `synchronized` bằng `ReentrantLock` (hoặc lên Java 24+ với JEP 491).\n" +
        "3. **`ThreadLocal` vẫn hoạt động:** Mỗi Virtual Thread có `ThreadLocal` riêng nên `TransactionSynchronizationManager` vẫn chạy đúng — nhưng tránh nhét cache lớn vào `ThreadLocal` vì có thể có hàng chục nghìn Virtual Threads cùng lúc.",
      code: `# application.yml (Spring Boot 3.2+ & Java 21)
spring:
  threads:
    virtual:
      enabled: true
  datasource:
    hikari:
      maximum-pool-size: 20 # Đừng tăng bừa lên 500! DB sẽ quá tải CPU/Context Switch.
      connection-timeout: 5000

// Chạy kèm flag JVM để phát hiện pinning trong lúc load test (Java 21-23):
// -Djdk.tracePinnedThreads=short`,
      codeLanguage: "yaml",
      tags: ["Java 21", "Virtual Threads", "Pinning", "HikariCP", "Concurrency"],
      difficulty: "hard",
      source: "Spring Boot 3.2+ Docs (Virtual Threads) & JEP 444 / JEP 491",
    },

    // ───────────────────────── 19. Debugging & Observability ─────────────────────────
    {
      id: "tx-19",
      question:
        "Làm sao debug trên Dev/Production để biết chắc chắn `@Transactional` có đang chạy thật không, commit/rollback lúc nào và phát hiện Connection Leak?",
      answer:
        "Khi nghi ngờ `@Transactional` bị 'im lặng' (self-invocation, sai propagation, rò rỉ connection), có **3 công cụ chẩn đoán nhanh nhất**:\n\n" +
        "1. **Bật Log chi tiết của Spring TX & HikariCP:** Bật `TRACE` cho `TransactionInterceptor` sẽ in rõ từng dòng `Getting transaction for [...]`, `Completing transaction for [...]` hoặc `Rolling back JPA transaction on ...`.\n" +
        "2. **Phát hiện hàm giữ Connection quá lâu (`leak-detection-threshold`):** Cấu hình `spring.datasource.hikari.leak-detection-threshold: 5000` (5 giây). Bất kỳ `@Transactional` nào giữ Connection quá 5 giây mà chưa trả về pool, HikariCP sẽ tự in **`Connection leak detection triggered`** kèm **full Stack Trace** chỉ thẳng dòng code thủ phạm!\n" +
        "3. **Kiểm tra trực tiếp bằng code (Runtime Assert):** Gọi `TransactionSynchronizationManager.isActualTransactionActive()` và `getCurrentTransactionName()` để xác nhận hàm hiện tại có đang nằm trong transaction thật hay không.",
      code: `# application-dev.yml — Bật log mổ xẻ từng bước mở/commit/rollback TX
logging:
  level:
    org.springframework.transaction.interceptor: TRACE
    org.springframework.orm.jpa.JpaTransactionManager: DEBUG
    com.zaxxer.hikari.HikariConfig: DEBUG
    com.zaxxer.hikari: INFO

spring:
  datasource:
    hikari:
      # In stack trace nếu 1 connection bị giữ quá 5 giây!
      leak-detection-threshold: 5000

// Kiểm tra nhanh trong Java code (hoặc viết assertion trong Test):
boolean active = TransactionSynchronizationManager.isActualTransactionActive();
String txName = TransactionSynchronizationManager.getCurrentTransactionName();
boolean readOnly = TransactionSynchronizationManager.isCurrentTransactionReadOnly();`,
      codeLanguage: "yaml",
      tags: ["Debugging", "Observability", "HikariCP", "leak-detection-threshold", "Logging"],
      difficulty: "medium",
      source: "Spring Framework Docs & HikariCP Configuration Wiki",
    },

    // ───────────────────────── 20. AspectJ Weaving vs Spring AOP Proxy ─────────────────────────
    {
      id: "tx-20",
      question:
        "Khi nào cần dùng `@EnableTransactionManagement(mode = AdviceMode.ASPECTJ)` thay cho Spring AOP Proxy mặc định?",
      answer:
        "Mặc định Spring Boot dùng **`AdviceMode.PROXY`** (CGLIB/JDK Proxy). Proxy có ưu điểm là cấu hình zero-config, nhẹ, nhanh, đáp ứng 99% ứng dụng — nhưng có 3 giới hạn cố hữu: (1) không chặn được **self-invocation** (`this.methodB()`), (2) không chặn được method **`private` / `final` / `static`**, và (3) không áp dụng cho object tự tạo bằng từ khóa **`new`** ngoài Spring Container.\n\n" +
        "Khi chuyển sang **`AdviceMode.ASPECTJ`** (Compile-Time Weaving bằng `aspectj-maven-plugin` hoặc Load-Time Weaving bằng Java Agent `-javaagent:aspectjweaver.jar`), AspectJ **chèn thẳng bytecode quản lý transaction vào bên trong `.class`** của bạn:\n" +
        "• Không tạo lớp Proxy bọc ngoài $\\rightarrow$ gọi `this.methodB()` hay `private` method vẫn có `@Transactional` bình thường!\n" +
        "• **Đánh đổi:** Phức tạp hóa quá trình build (Maven/Gradle plugin) hoặc phải gắn `-javaagent` khi chạy JVM, khó debug hơn nếu team chưa quen. **Lời khuyên kiến trúc:** Chỉ dùng `ASPECTJ` khi thực sự làm Rich Domain Model (DDD) hoặc legacy codebase không thể refactor; còn lại cứ dùng `PROXY` mặc định và thiết kế Service sạch (tách class khi cần `REQUIRES_NEW`).",
      code: `// Mặc định Spring Boot (99% dự án dùng mode này):
// @EnableTransactionManagement(mode = AdviceMode.PROXY)

// Chế độ AspectJ Weaving (chèn bytecode trực tiếp, không cần Proxy):
@Configuration
@EnableTransactionManagement(mode = AdviceMode.ASPECTJ)
public class AspectJTxConfig {
    // Yêu cầu: thêm dependency spring-aspects + cấu hình Compile-Time Weaving (CTW)
    // hoặc chạy JVM với -javaagent:/path/to/aspectjweaver.jar (LTW)
}`,
      codeLanguage: "java",
      tags: ["AspectJ", "AdviceMode", "CTW", "LTW", "Spring AOP", "Architecture"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Using @Transactional with AspectJ",
    },

    // ───────────────────────── 21. Source code trace ─────────────────────────
    {
      id: "tx-21",
      question:
        "Mổ xẻ source code Spring: `TransactionInterceptor` → `TransactionAspectSupport.invokeWithinTransaction()` → `AbstractPlatformTransactionManager.getTransaction()/commit()` chạy từng bước ra sao?",
      answer:
        "Đây là đường đi thật sự trong Spring 6 khi gọi 1 hàm `@Transactional`:\n\n" +
        "1. **`TransactionInterceptor.invoke()`** (MethodInterceptor của AOP) → gọi `invokeWithinTransaction(method, targetClass, invocation)`.\n" +
        "2. **Tra cấu hình:** `TransactionAttributeSource` (`AnnotationTransactionAttributeSource`) đọc `@Transactional` theo thứ tự ưu tiên: **method của class đích → class đích → method của interface → interface**. Kết quả được **cache** theo (method, class). Không tìm thấy ⇒ chạy method bình thường, không có TX.\n" +
        "3. **`createTransactionIfNecessary()`** → `tm.getTransaction(def)`:\n" +
        "   • `doGetTransaction()` lấy `ConnectionHolder` từ `TransactionSynchronizationManager` (ThreadLocal).\n" +
        "   • Nếu **đã có TX** → `handleExistingTransaction()` xử lý theo propagation (REQUIRED tham gia, REQUIRES_NEW `suspend()` rồi mở mới, NESTED tạo Savepoint…).\n" +
        "   • Nếu chưa có → `doBegin()`: mượn Connection, áp `isolation`/`readOnly`/`timeout`, `setAutoCommit(false)`, `bindResource()`, và `prepareSynchronization()`.\n" +
        "4. **`proceedWithInvocation()`** chạy hàm nghiệp vụ thật.\n" +
        "5. **Lỗi:** `completeTransactionAfterThrowing()` → `rollbackOn(ex)` (RuntimeException/Error, hoặc theo `rollbackFor`) ⇒ `tm.rollback()`; ngược lại vẫn `commit()`.\n" +
        "6. **Thành công:** `commitTransactionAfterReturning()` → `tm.commit(status)`: nếu `status.isGlobalRollbackOnly()` ⇒ rollback + ném `UnexpectedRollbackException`; nếu không ⇒ `triggerBeforeCommit` → `doCommit()` → `triggerAfterCommit` → `triggerAfterCompletion` → `cleanupAfterCompletion()` (unbind ThreadLocal, reset autoCommit, trả Connection pool).\n\n" +
        "💡 **Chỉ TX ngoài cùng (`isNewTransaction`) mới thật sự commit/rollback vật lý.** Các TX tham gia (REQUIRED lồng) chỉ đánh dấu `rollbackOnly` khi lỗi.",
      code: `// Pseudo-code rút gọn của TransactionAspectSupport.invokeWithinTransaction (Spring 6)
Object invokeWithinTransaction(Method m, Class<?> target, InvocationCallback cb) {
    TransactionAttribute attr = tas.getTransactionAttribute(m, target);   // (2) cached
    TransactionManager tm = determineTransactionManager(attr);            // theo qualifier
    TransactionInfo txInfo = createTransactionIfNecessary(tm, attr, ...); // (3) getTransaction()
    Object result;
    try {
        result = cb.proceedWithInvocation();                              // (4) code của bạn
    } catch (Throwable ex) {
        completeTransactionAfterThrowing(txInfo, ex);                     // (5) rollback hoặc commit
        throw ex;
    } finally {
        cleanupTransactionInfo(txInfo);                                   // khôi phục TX cũ (nếu suspend)
    }
    commitTransactionAfterReturning(txInfo);                              // (6) commit
    return result;
}

// Bật log để tự quan sát đường đi này:
// logging.level.org.springframework.transaction.interceptor=TRACE`,
      codeLanguage: "java",
      tags: ["TransactionInterceptor", "TransactionAspectSupport", "AbstractPlatformTransactionManager", "Source Code", "doBegin"],
      difficulty: "hard",
      source: "Spring Framework 6 Source — org.springframework.transaction.interceptor & support packages",
    },

    // ───────────────────────── 22. TransactionSynchronization ─────────────────────────
    {
      id: "tx-22",
      question:
        "`TransactionSynchronizationManager` và `TransactionSynchronization` dùng để làm gì? Khi nào cần `registerSynchronization` thủ công?",
      answer:
        "`TransactionSynchronizationManager` là kho **ThreadLocal** lưu: (a) **resources** (`Map<DataSource, ConnectionHolder>` / `EntityManagerHolder`), (b) danh sách **synchronizations** (callback), (c) tên TX, cờ `readOnly`, `isolationLevel`, `actualTransactionActive`.\n\n" +
        "`TransactionSynchronization` là callback gắn vào vòng đời TX: `beforeCommit(readOnly)` → `beforeCompletion()` → **`afterCommit()`** → **`afterCompletion(status)`** (`STATUS_COMMITTED` / `STATUS_ROLLED_BACK`).\n\n" +
        "Đây chính là nền móng của `@TransactionalEventListener`, cache eviction sau commit, `JpaTransactionManager` flush EntityManager, v.v.\n\n" +
        "**Dùng thủ công khi:** cần chạy 1 việc CHỈ SAU KHI commit (bắn Kafka, xóa Redis cache, gửi email) mà không muốn dựng cả Event. ⚠️ Phải kiểm tra `isSynchronizationActive()` trước, nếu không sẽ ném `IllegalStateException`. Trong `afterCommit()` TX đã xong nên muốn ghi DB phải mở TX mới (`REQUIRES_NEW`).",
      code: `@Transactional
public void updateProduct(Long id, ProductDto dto) {
    productRepo.save(toEntity(id, dto));

    // Xóa cache CHỈ khi DB đã commit — tránh xóa cache rồi TX rollback (cache lệch DB)
    if (TransactionSynchronizationManager.isSynchronizationActive()) {
        TransactionSynchronizationManager.registerSynchronization(
            new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    redisTemplate.delete("product:" + id);
                }
                @Override
                public void afterCompletion(int status) {
                    if (status == STATUS_ROLLED_BACK) {
                        log.warn("TX rollback, giữ nguyên cache product:{}", id);
                    }
                }
            });
    }
}`,
      codeLanguage: "java",
      tags: ["TransactionSynchronization", "afterCommit", "ThreadLocal", "Cache Eviction", "Callback"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Transaction-bound resources & Synchronization",
    },

    // ───────────────────────── 23. MVCC internals ─────────────────────────
    {
      id: "tx-23",
      question:
        "Isolation Level thực sự được DB cài đặt thế nào? MVCC của PostgreSQL vs MySQL InnoDB (snapshot, undo log, gap lock) và vì sao Postgres REPEATABLE_READ khác MySQL?",
      answer:
        "Spring chỉ gọi `connection.setTransactionIsolation(level)` — việc thực thi hoàn toàn do **DB engine**:\n\n" +
        "**PostgreSQL (MVCC kiểu \"nhiều phiên bản dòng\")**\n" +
        "• Mỗi dòng có `xmin`/`xmax` (TXID tạo/xóa). `UPDATE` = tạo **tuple mới** + đánh dấu tuple cũ ⇒ cần `VACUUM` dọn.\n" +
        "• `READ COMMITTED`: mỗi **câu lệnh** lấy snapshot mới. `REPEATABLE READ`: 1 snapshot cho cả TX (thực chất là **Snapshot Isolation**, chặn luôn Phantom nhưng có thể ném `could not serialize access due to concurrent update` → phải **retry**). `SERIALIZABLE` dùng **SSI** (phát hiện vòng phụ thuộc), có thể ném lỗi `40001`.\n\n" +
        "**MySQL InnoDB**\n" +
        "• Dòng chỉ có 1 bản mới nhất, bản cũ rebuild từ **undo log** theo **Read View**. `REPEATABLE READ` (mặc định) tạo Read View ở lần đọc đầu tiên.\n" +
        "• Đọc thường (`SELECT`) = **snapshot read** (không khóa). `SELECT … FOR UPDATE`/`UPDATE` = **current read** (đọc bản mới nhất + khóa). Khóa gồm **Record Lock + Gap Lock + Next-Key Lock** để chặn Phantom.\n\n" +
        "⚠️ **Hệ quả thực chiến:** (1) Ở `REPEATABLE_READ`, chương trình PHẢI có cơ chế retry với lỗi serialization/deadlock. (2) Cùng 1 code Spring nhưng chuyển MySQL → PostgreSQL sẽ đổi hành vi — luôn test trên đúng DB production. (3) TX chạy lâu giữ snapshot cũ ⇒ undo log phình (MySQL) / bloat (Postgres).",
      code: `// Retry khi DB báo xung đột serialization / deadlock (Spring Retry)
@Retryable(
    retryFor = { CannotAcquireLockException.class,      // MySQL deadlock 1213
                 CannotSerializeTransactionException.class, // Postgres 40001
                 OptimisticLockingFailureException.class },
    maxAttempts = 3,
    backoff = @Backoff(delay = 50, multiplier = 2, random = true))
@Transactional(isolation = Isolation.REPEATABLE_READ)
public void settleAccounts(Long batchId) { ... }
// ⚠️ @Retryable phải nằm NGOÀI @Transactional (mỗi lần retry = 1 TX mới) → dùng @Order hoặc tách bean.`,
      codeLanguage: "java",
      tags: ["MVCC", "Isolation", "PostgreSQL", "InnoDB", "Undo Log", "Gap Lock", "SSI", "Retry"],
      difficulty: "hard",
      source: "PostgreSQL 16 Docs — Ch.13 Concurrency Control & MySQL 8.4 Reference — InnoDB Locking and Transaction Model",
    },

    // ───────────────────────── 24. Timeout semantics ─────────────────────────
    {
      id: "tx-24",
      question:
        "`@Transactional(timeout = 5)` hoạt động ra sao? Nó có cắt ngang code Java đang chạy không? Phân biệt với `connectionTimeout`, `socketTimeout`, `queryTimeout` và `lock_timeout`.",
      answer:
        "`timeout` của Spring **KHÔNG** ngắt luồng Java. Nó tính **deadline** từ lúc mở TX (`ResourceHolderSupport.setTimeoutInSeconds`) và chỉ **được kiểm tra khi code chạm DB**: mỗi lần tạo `Statement`, Spring set `statement.setQueryTimeout(remainingSeconds)`. Nếu deadline đã qua ⇒ ném `TransactionTimedOutException`.\n\n" +
        "Hệ quả: nếu hàm của bạn đang `Thread.sleep(10_000)` hoặc gọi HTTP chậm **mà không chạm DB** ⇒ timeout vô tác dụng cho tới câu SQL kế tiếp.\n\n" +
        "**5 loại timeout dễ nhầm:**\n" +
        "• `@Transactional(timeout)`: tổng thời gian TX (kiểm tra khi chạm DB).\n" +
        "• `hikari.connection-timeout`: thời gian CHỜ xin connection từ pool.\n" +
        "• `Statement.setQueryTimeout`: giới hạn 1 câu SQL (driver gửi cancel).\n" +
        "• `socketTimeout / readTimeout` (JDBC URL): ngắt khi mạng im lặng.\n" +
        "• `lock_timeout` (Postgres) / `innodb_lock_wait_timeout` (MySQL, mặc định 50s): chờ khóa dòng của TX khác.\n\n" +
        "👉 Production nên đặt **đủ cả 5 lớp** và đảm bảo: `lock_timeout < @Transactional timeout < HTTP request timeout`.",
      code: `# application.yml — bộ timeout phòng thủ nhiều lớp
spring:
  datasource:
    url: jdbc:postgresql://db:5432/app?socketTimeout=30&options=-c%20lock_timeout=3000
    hikari:
      connection-timeout: 3000      # chờ xin connection tối đa 3s -> fail-fast
      max-lifetime: 1740000         # < wait_timeout của DB/LB
  transaction:
    default-timeout: 10             # mọi @Transactional mặc định 10s

// Ghi đè cho tác vụ đặc biệt:
@Transactional(timeout = 120, readOnly = true)
public void exportBigReport() { ... }`,
      codeLanguage: "yaml",
      tags: ["timeout", "queryTimeout", "lock_timeout", "connectionTimeout", "TransactionTimedOutException"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — @Transactional timeout & HikariCP Configuration Wiki",
    },

    // ───────────────────────── 25. Proxy resolution & inheritance ─────────────────────────
    {
      id: "tx-25",
      question:
        "Quy tắc Spring tìm `@Transactional` (method vs class vs interface, kế thừa, `protected`/package-private) và các bẫy khi 2 annotation xung đột?",
      answer:
        "**Thứ tự ưu tiên (từ cao xuống thấp):** (1) method của **class cụ thể** → (2) **class cụ thể** → (3) method của **interface** → (4) **interface**. Annotation ở mức cụ thể hơn **ghi đè hoàn toàn** (không merge từng thuộc tính!) — VD class `@Transactional(readOnly = true, timeout = 5)` + method `@Transactional` ⇒ method dùng mặc định: `readOnly = false`, **`timeout` quay về −1** (mất timeout 5).\n\n" +
        "**Phạm vi method được proxy:**\n" +
        "• Từ **Spring 6.0**, `protected` và package-private method **được hỗ trợ** với **class-based (CGLIB) proxy**; JDK proxy chỉ thấy method của interface.\n" +
        "• `private`, `static`, `final` vẫn **không** được (xem tx-5).\n" +
        "• Spring Boot mặc định `spring.aop.proxy-target-class=true` ⇒ luôn CGLIB. Class `@Transactional` đặt ở **class** cũng chỉ áp dụng cho method **public** trở lên theo quy tắc trên, không áp cho method kế thừa từ class cha **nếu cha nằm ngoài Spring**… tốt nhất kiểm tra bằng log.\n\n" +
        "**Bẫy:**\n" +
        "• `@Transactional` trên `@Configuration` / `@Bean` factory method không đạt kỳ vọng — đặt ở Service.\n" +
        "• Gọi bean qua **`@Autowired` field của chính nó** (self-injection) hoặc `AopContext.currentProxy()` để vượt self-invocation (cần `@EnableAspectJAutoProxy(exposeProxy = true)`).\n" +
        "• Bean bị **`@Lazy`/`@Scope(\"prototype\")`** hay tạo bằng `new` ⇒ không qua proxy.\n" +
        "• Bean được khởi tạo quá sớm (BeanPostProcessor/`@PostConstruct` chạy trước khi proxy sẵn sàng) ⇒ **`@PostConstruct` không có transaction**; dùng `ApplicationReadyEvent` hoặc `TransactionTemplate`.",
      code: `@Service
@Transactional(readOnly = true, timeout = 5)   // mặc định cho cả class
public class ReportService {

    public Report view(Long id) { ... }        // readOnly=true, timeout=5

    @Transactional                              // ⚠️ GHI ĐÈ HOÀN TOÀN: readOnly=false, timeout=-1 (không giới hạn!)
    public void regenerate(Long id) { ... }

    @Transactional(timeout = 5)                 // ✅ muốn giữ timeout phải khai báo lại
    public void regenerateSafe(Long id) { ... }

    @PostConstruct
    public void init() {
        // ❌ Chưa chắc có TX: proxy có thể chưa sẵn sàng
        // ✅ dùng ApplicationRunner / @EventListener(ApplicationReadyEvent.class) + TransactionTemplate
    }
}`,
      codeLanguage: "java",
      tags: ["Proxy", "CGLIB", "Inheritance", "AnnotationTransactionAttributeSource", "PostConstruct", "AopContext"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Method visibility and @Transactional",
    },

    // ───────────────────────── 26. Idempotency & retry & failure after commit ─────────────────────────
    {
      id: "tx-26",
      question:
        "Thiết kế giao dịch an toàn trước 'lỗi sau commit' (commit thành công nhưng client timeout/mạng đứt): Idempotency Key, Retry và Exactly-once thực tế?",
      answer:
        "Vấn đề kinh điển: Client gọi `POST /pay` → server **commit DB OK** → response bị mất (timeout) → client retry ⇒ **trừ tiền 2 lần**. `@Transactional` chỉ bảo đảm Atomicity **trong DB**, không bảo đảm \"chỉ xử lý 1 lần\" end-to-end.\n\n" +
        "**Giải pháp chuẩn:**\n" +
        "1. **Idempotency Key:** Client gửi header `Idempotency-Key: <uuid>`. Server lưu vào bảng có **UNIQUE constraint** trong **cùng TX** với nghiệp vụ. Lần retry gặp `DuplicateKeyException` ⇒ trả lại kết quả cũ đã lưu.\n" +
        "2. **Dựa vào UNIQUE constraint của DB thay vì `if (exists)`** (check-then-act dính race condition).\n" +
        "3. **Retry chỉ với lỗi tạm thời** (deadlock, serialization, connection) và có **backoff + jitter**; KHÔNG retry lỗi nghiệp vụ.\n" +
        "4. **Consumer Kafka/queue** phải idempotent (at-least-once là mặc định): lưu `processed_message_id` cùng TX với xử lý.\n" +
        "5. **Exactly-once thực tế = at-least-once + idempotent consumer.** (Kafka transactions chỉ bảo đảm trong phạm vi Kafka, không bao trùm DB của bạn.)\n\n" +
        "⚠️ Bắt `DuplicateKeyException` **bên ngoài** hàm `@Transactional` — vì lỗi unique đã đánh dấu TX `rollback-only`, không thể tiếp tục dùng TX đó.",
      code: `// Bảng: CREATE TABLE idempotency (key VARCHAR(64) PRIMARY KEY, response JSON, created_at TIMESTAMP);

@Service
public class PaymentFacade {            // KHÔNG @Transactional ở facade
    private final PaymentTxService txService;

    public PaymentResult pay(String idemKey, PayCmd cmd) {
        try {
            return txService.payOnce(idemKey, cmd);          // 1 TX ngắn
        } catch (DataIntegrityViolationException dup) {      // trùng key => request đã xử lý
            return txService.loadSavedResult(idemKey);       // trả kết quả cũ, không trừ tiền lần 2
        }
    }
}

@Service
class PaymentTxService {
    @Transactional
    PaymentResult payOnce(String idemKey, PayCmd cmd) {
        idemRepo.insert(idemKey);          // UNIQUE: lần 2 sẽ nổ ngay tại đây
        PaymentResult r = walletRepo.debit(cmd);
        idemRepo.saveResponse(idemKey, r);
        return r;
    }
}`,
      codeLanguage: "java",
      tags: ["Idempotency", "Retry", "Exactly-once", "UNIQUE constraint", "Kafka", "Payment"],
      difficulty: "hard",
      source: "Stripe API Docs — Idempotent Requests & Microservices.io — Idempotent Consumer",
    },

    // ───────────────────────── 27. Spring Data JPA defaults ─────────────────────────
    {
      id: "tx-27",
      question:
        "Spring Data JPA Repository có sẵn transaction không? `SimpleJpaRepository`, query method, `@Modifying`, `clearAutomatically` hoạt động ra sao?",
      answer:
        "`SimpleJpaRepository` (implementation mặc định) được gắn `@Transactional(readOnly = true)` ở **cấp class**; các hàm ghi (`save`, `saveAll`, `delete`, `deleteAll`, `flush`...) ghi đè bằng `@Transactional` (readOnly=false). Nghĩa là: gọi `repo.save()` **không có TX ngoài** vẫn chạy trong 1 TX riêng cho riêng câu đó.\n\n" +
        "⚠️ Hệ quả: 2 lần `save()` liên tiếp ở Service **không** `@Transactional` = **2 transaction độc lập** (có thể commit lần 1, lỗi lần 2).\n\n" +
        "**Query method tự định nghĩa** (`@Query`, derived) trong interface: mặc định chạy `readOnly = true` (kế thừa). Riêng query **ghi** (`@Modifying` UPDATE/DELETE) **bắt buộc** có TX — nếu không sẽ ném `TransactionRequiredException`: hãy gắn `@Transactional` ở method repository hoặc Service.\n\n" +
        "**`@Modifying` đi thẳng xuống DB, bỏ qua Persistence Context:** entity đã load trong L1 cache KHÔNG được cập nhật ⇒ đọc lại sẽ ra dữ liệu cũ. Dùng `@Modifying(clearAutomatically = true, flushAutomatically = true)` để flush trước và clear sau.",
      code: `public interface OrderRepository extends JpaRepository<Order, Long> {

    // Bulk update: 1 câu SQL, không load entity (nhanh), nhưng PHẢI có TX
    @Transactional
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Order o SET o.status = 'EXPIRED' WHERE o.createdAt < :limit AND o.status = 'NEW'")
    int expireOldOrders(@Param("limit") Instant limit);
}

@Service
public class OrderService {
    // ❌ 2 TX riêng biệt: nếu dòng 2 lỗi, dòng 1 đã commit!
    public void badTwoSaves(Order a, Order b) {
        orderRepo.save(a);
        orderRepo.save(b);
    }

    // ✅ 1 TX duy nhất
    @Transactional
    public void goodTwoSaves(Order a, Order b) {
        orderRepo.save(a);
        orderRepo.save(b);
    }
}`,
      codeLanguage: "java",
      tags: ["Spring Data JPA", "SimpleJpaRepository", "@Modifying", "clearAutomatically", "TransactionRequiredException"],
      difficulty: "medium",
      source: "Spring Data JPA Reference — Transactionality",
    },

    // ───────────────────────── 28. JDBC / MyBatis / jOOQ ─────────────────────────
    {
      id: "tx-28",
      question:
        "`@Transactional` với `JdbcTemplate`, MyBatis, jOOQ và JPA: dùng `DataSourceTransactionManager` hay `JpaTransactionManager`? Trộn JPA + JDBC trong cùng 1 TX được không?",
      answer:
        "• **JdbcTemplate / MyBatis / jOOQ** → `DataSourceTransactionManager`: bind `Connection` vào ThreadLocal qua `DataSourceUtils.getConnection()`. Mọi truy cập dùng `DataSourceUtils` (JdbcTemplate, `SpringManagedTransactionFactory` của MyBatis, `TransactionAwareDataSourceProxy`) sẽ tự dùng chung connection.\n" +
        "• **JPA/Hibernate** → `JpaTransactionManager`: ngoài bind `EntityManager`, nó **cũng expose JDBC Connection** cho cùng `DataSource` ⇒ **trộn JPA + JdbcTemplate/MyBatis trong cùng 1 TX được** (cùng DataSource, cùng connection).\n" +
        "• Spring Boot tự cấu hình đúng 1 loại theo classpath (có JPA ⇒ `JpaTransactionManager`).\n\n" +
        "⚠️ **Bẫy khi trộn:** Hibernate giữ thay đổi trong L1 chưa flush ⇒ câu `JdbcTemplate` chạy ngay sau **không thấy** dữ liệu đó. Hãy `entityManager.flush()` trước khi dùng JDBC đọc/ghi liên quan. Ngược lại, dữ liệu sửa bằng JdbcTemplate không làm mới entity trong L1 ⇒ cần `entityManager.refresh()`/`clear()`.\n" +
        "⚠️ Nếu dùng **raw `dataSource.getConnection()`** (không qua `DataSourceUtils`) ⇒ lấy connection MỚI ngoài TX ⇒ mất tính nguyên tử và dễ dính Pool Deadlock.",
      code: `@Transactional
public void migrateOrder(Long id) {
    Order o = orderRepo.findById(id).orElseThrow();   // JPA
    o.setStatus(Status.MIGRATED);

    entityManager.flush();                            // ✅ đẩy UPDATE xuống DB trước khi dùng JDBC

    jdbcTemplate.update(                              // cùng Connection/TX với JPA
        "INSERT INTO order_archive SELECT * FROM orders WHERE id = ?", id);

    entityManager.clear();                            // L1 không còn khớp sau thao tác JDBC
}

// ❌ Tránh: lấy connection thô, nằm ngoài TX của Spring
// try (Connection c = dataSource.getConnection()) { ... }`,
      codeLanguage: "java",
      tags: ["JdbcTemplate", "MyBatis", "jOOQ", "DataSourceTransactionManager", "JpaTransactionManager", "DataSourceUtils"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Data Access: JDBC & Synchronizing Resources with Transactions",
    },

    // ───────────────────────── 29. NESTED / Savepoint với JPA ─────────────────────────
    {
      id: "tx-29",
      question:
        "Savepoint & `Propagation.NESTED`: cơ chế JDBC, vì sao với JPA hay lỗi, và cách xử lý \"một phần thất bại\" khi import hàng loạt?",
      answer:
        "`NESTED` dùng `connection.setSavepoint()` / `rollback(savepoint)` / `releaseSavepoint()` trên **cùng 1 connection**. Chỉ hoạt động khi TransactionManager bật `nestedTransactionAllowed`: `DataSourceTransactionManager` mặc định **bật**; `JpaTransactionManager` **tắt theo mặc định** (và Hibernate không đồng bộ lại L1 sau rollback to savepoint ⇒ trạng thái entity có thể lệch). Gọi NESTED khi không hỗ trợ ⇒ `NestedTransactionNotSupportedException`.\n\n" +
        "**Bài toán import 10.000 dòng, dòng lỗi bỏ qua, dòng tốt vẫn lưu:**\n" +
        "• JDBC: mỗi dòng 1 `NESTED` (hoặc savepoint thủ công qua `TransactionStatus.createSavepoint()`).\n" +
        "• JPA/Hibernate (khuyên dùng): xử lý theo **chunk**, mỗi chunk 1 `TransactionTemplate` riêng (hoặc `REQUIRES_NEW`); chunk lỗi ⇒ fallback xử lý từng dòng trong TX riêng để cô lập dòng hỏng. Ghi dòng lỗi vào bảng `import_error`.\n\n" +
        "Lưu ý chi phí: mỗi `REQUIRES_NEW` tốn 1 connection thứ 2 (xem Pool Deadlock tx-8), còn savepoint rất rẻ nhưng chỉ cho JDBC thuần.",
      code: `// Chunk + fallback từng dòng, an toàn với JPA
public ImportResult importAll(List<Row> rows) {
    ImportResult result = new ImportResult();
    for (List<Row> chunk : Lists.partition(rows, 200)) {
        try {
            txTemplate.executeWithoutResult(s -> chunk.forEach(this::saveRow)); // 1 TX / chunk
            result.ok(chunk.size());
        } catch (Exception chunkEx) {
            for (Row r : chunk) {                                               // cô lập dòng lỗi
                try {
                    txTemplate.executeWithoutResult(s -> saveRow(r));
                    result.ok(1);
                } catch (Exception rowEx) {
                    errorRepo.logError(r, rowEx.getMessage());                  // TX riêng
                    result.fail(1);
                }
            }
        }
    }
    return result;
}

// Savepoint thủ công (JDBC / DataSourceTransactionManager):
// Object sp = status.createSavepoint();  ... status.rollbackToSavepoint(sp);`,
      codeLanguage: "java",
      tags: ["NESTED", "Savepoint", "Import", "Partial Failure", "nestedTransactionAllowed", "Chunk"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Transaction Propagation & AbstractPlatformTransactionManager Javadoc",
    },

    // ───────────────────────── 30. Spring Batch ─────────────────────────
    {
      id: "tx-30",
      question:
        "Transaction trong Spring Batch (chunk-oriented): mỗi chunk là 1 TX ra sao, `skip`/`retry` ảnh hưởng thế nào, và tại sao không nên `@Transactional` bao cả Job?",
      answer:
        "Trong step kiểu chunk (`reader → processor → writer`), Spring Batch **mở 1 transaction cho mỗi chunk** (kích thước = `chunk(commitInterval)`). Hết chunk ⇒ commit cùng với **cập nhật `StepExecution` (JobRepository)** trong *cùng TX* ⇒ khi chạy lại (restart), job biết chính xác đã xử lý đến đâu.\n\n" +
        "• **Lỗi trong chunk** ⇒ rollback cả chunk. Cấu hình `faultTolerant()` + `skip(...)`: Spring Batch rollback chunk rồi **xử lý lại từng item một** để tìm item lỗi và bỏ qua; `retry(...)` thử lại item.\n" +
        "• **Processor phải idempotent** vì có thể bị gọi lại sau rollback (đừng gửi email/ghi ngoài trong processor).\n" +
        "• **Đừng** gắn `@Transactional` bao cả `JobLauncher`/Tasklet dài: giữ connection hàng giờ, undo log phình, mất khả năng commit từng phần/restart. Tasklet vẫn chạy trong TX do step quản lý.\n" +
        "• Đọc dữ liệu dùng `JdbcCursorItemReader` giữ 1 cursor mở: cân nhắc `JdbcPagingItemReader` hoặc `useSharedExtendedConnection`; `JpaPagingItemReader` mỗi trang 1 TX riêng.\n" +
        "• Với Resident/Non-resident batch (xem tab ⚙️ Batch Job), commit interval càng lớn càng nhanh nhưng càng tốn RAM & khóa lâu.",
      code: `@Bean
public Step importStep(JobRepository repo, PlatformTransactionManager tx,
                       ItemReader<Row> reader, ItemProcessor<Row, Order> proc, ItemWriter<Order> writer) {
    return new StepBuilder("importStep", repo)
        .<Row, Order>chunk(500, tx)          // 1 TX / 500 item, commit cùng JobRepository metadata
        .reader(reader)
        .processor(proc)                      // phải idempotent!
        .writer(writer)
        .faultTolerant()
        .skip(DataIntegrityViolationException.class).skipLimit(50)
        .retry(CannotAcquireLockException.class).retryLimit(3)
        .build();
}`,
      codeLanguage: "java",
      tags: ["Spring Batch", "Chunk", "skip", "retry", "JobRepository", "commit-interval"],
      difficulty: "hard",
      source: "Spring Batch Reference — Configuring a Step (Chunk-oriented Processing) & Transaction Configuration",
    },

    // ───────────────────────── 31. Kafka / JMS & DB ─────────────────────────
    {
      id: "tx-31",
      question:
        "Kết hợp `@Transactional` với Kafka/JMS: Kafka transaction, `KafkaTransactionManager`, \"best-effort 1PC\" và vì sao vẫn cần Outbox?",
      answer:
        "Kafka transaction (`transactional.id`, `producer.beginTransaction/commitTransaction`) chỉ bảo đảm **atomic trong phạm vi Kafka** (ghi nhiều topic + commit offset consumer = *exactly-once Kafka→Kafka*). Nó **không** là phần của transaction DB.\n\n" +
        "Cấu hình thường gặp: `KafkaTransactionManager` + `@Transactional` ⇒ Spring bắt đầu Kafka TX *song song* TX DB (**Best-Effort 1PC**): commit theo thứ tự ngược (DB commit trước hay sau tuỳ thứ tự manager lồng). Nếu 1 bên commit xong mà bên kia lỗi ⇒ **không nguyên tử thật sự**.\n\n" +
        "**Kết luận thực chiến:**\n" +
        "• DB + Kafka: dùng **Transactional Outbox** (tx-14) + consumer idempotent (tx-26).\n" +
        "• Kafka→Kafka (stream processing): dùng Kafka transactions / `isolation.level=read_committed` ở consumer.\n" +
        "• Với JMS: `JmsTransactionManager` hoặc `sessionTransacted=true`; kết hợp DB cũng chỉ là best-effort nếu không dùng XA.\n" +
        "• `KafkaTemplate.send()` mặc định **bất đồng bộ**: gọi trong `@Transactional` mà không có Kafka TX thì message gửi ngay, kể cả khi DB sau đó rollback.",
      code: `# application.yml — bật Kafka transaction (exactly-once Kafka→Kafka)
spring:
  kafka:
    producer:
      transaction-id-prefix: order-tx-
      acks: all
    consumer:
      isolation-level: read_committed   # chỉ đọc message đã commit
      enable-auto-commit: false

// Producer trong TX Kafka (không đồng nghĩa nguyên tử với DB!)
@Transactional("kafkaTransactionManager")
public void publishTwoTopics(OrderEvent e) {
    kafkaTemplate.send("orders", e.id(), e);
    kafkaTemplate.send("audit", e.id(), e);   // cả 2 cùng commit/abort trong Kafka
}`,
      codeLanguage: "yaml",
      tags: ["Kafka", "JMS", "KafkaTransactionManager", "Best-effort 1PC", "Exactly-once", "Outbox"],
      difficulty: "hard",
      source: "Spring for Apache Kafka Reference — Transactions & Confluent Docs — Transactions in Apache Kafka",
    },

    // ───────────────────────── 32. SKIP LOCKED queue / work distribution ─────────────────────────
    {
      id: "tx-32",
      question:
        "Dùng DB làm hàng đợi / phân phối job với `SELECT ... FOR UPDATE SKIP LOCKED` trong `@Transactional`: cách hoạt động, lợi ích và bẫy?",
      answer:
        "Khi nhiều worker (nhiều instance/thread) cùng lấy việc từ bảng `jobs`, `FOR UPDATE` thường làm các worker **xếp hàng chờ khóa**. `SKIP LOCKED` (PostgreSQL 9.5+, MySQL 8.0+, Oracle) cho phép worker **bỏ qua các dòng đang bị khóa** và lấy dòng kế ⇒ throughput tuyến tính, không chờ, không deadlock giữa worker.\n\n" +
        "Mẫu chuẩn: trong 1 TX ngắn `SELECT ... WHERE status='NEW' ORDER BY id LIMIT n FOR UPDATE SKIP LOCKED` → đổi `status='PROCESSING'` + `locked_until` → **commit sớm** → xử lý nghiệp vụ ngoài TX → TX khác cập nhật `DONE`/`FAILED`.\n\n" +
        "**Bẫy:**\n" +
        "• Giữ khóa suốt lúc xử lý (HTTP chậm) ⇒ giữ connection (tx-7). Hãy *claim rồi commit*.\n" +
        "• Worker chết sau khi claim ⇒ job kẹt `PROCESSING`: cần `locked_until`/heartbeat + job \"reaper\" đưa về `NEW`.\n" +
        "• Thứ tự không còn nghiêm ngặt (FIFO không bảo đảm).\n" +
        "• Cần index phù hợp (`status, id`) để tránh quét bảng khi khóa.\n" +
        "• JPA: dùng `@Lock(PESSIMISTIC_WRITE)` + hint `jakarta.persistence.lock.timeout = -2` (SKIP_LOCKED trong Hibernate 6) hoặc native query.",
      code: `public interface JobRepository extends JpaRepository<Job, Long> {
    @Query(value = """
        SELECT * FROM jobs
        WHERE status = 'NEW'
        ORDER BY id
        LIMIT :n
        FOR UPDATE SKIP LOCKED
        """, nativeQuery = true)
    List<Job> lockNextBatch(@Param("n") int n);
}

@Service
public class JobWorker {
    @Transactional                       // TX NGẮN: chỉ để claim
    public List<Job> claim(int n) {
        List<Job> jobs = jobRepo.lockNextBatch(n);
        jobs.forEach(j -> j.markProcessing(Instant.now().plusSeconds(300)));
        return jobs;
    }                                    // commit => nhả khóa ngay

    public void runLoop() {
        for (Job j : claim(10)) {        // xử lý NGOÀI transaction
            try { handler.handle(j); txTemplate.executeWithoutResult(s -> j.done()); }
            catch (Exception e) { txTemplate.executeWithoutResult(s -> j.fail(e)); }
        }
    }
}`,
      codeLanguage: "java",
      tags: ["SKIP LOCKED", "Queue", "FOR UPDATE", "Work Distribution", "Pessimistic Lock", "Job Claiming"],
      difficulty: "hard",
      source: "PostgreSQL 16 Docs — Explicit Locking (SKIP LOCKED) & MySQL 8.4 — Locking Reads",
    },

    // ───────────────────────── 33. Exceptions hierarchy ─────────────────────────
    {
      id: "tx-33",
      question:
        "Bản đồ exception liên quan transaction: `DataAccessException`, `TransactionSystemException`, `UnexpectedRollbackException`, `CannotCreateTransactionException`, `LazyInitializationException`... gặp thì nghĩa là gì và xử lý thế nào?",
      answer:
        "Spring dịch lỗi JDBC/JPA thành hệ **`DataAccessException`** (unchecked). Các lỗi hay gặp:\n\n" +
        "• **`CannotCreateTransactionException` / `CannotGetJdbcConnectionException`**: không xin được connection (DB sập, pool cạn, timeout) ⇒ kiểm tra HikariCP, mạng; không nên retry vô hạn.\n" +
        "• **`TransactionTimedOutException`**: vượt `timeout` (tx-24).\n" +
        "• **`UnexpectedRollbackException`**: TX bị `rollback-only` do lớp con lỗi nhưng lớp ngoài cố commit (tx-2).\n" +
        "• **`TransactionSystemException`**: lỗi lúc `commit`/`rollback` thật (ví dụ JPA ném `RollbackException` do constraint kiểm tra lúc flush ở commit) — nguyên nhân gốc nằm trong `getRootCause()`.\n" +
        "• **`IllegalTransactionStateException`**: sai propagation (MANDATORY/NEVER).\n" +
        "• **`NestedTransactionNotSupportedException`**: NESTED với manager không hỗ trợ (tx-29).\n" +
        "• **`DataIntegrityViolationException`**: vi phạm UNIQUE/FK/NOT NULL ⇒ lỗi nghiệp vụ, không retry.\n" +
        "• **`OptimisticLockingFailureException`**, **`CannotAcquireLockException`**, **`PessimisticLockingFailureException`**, **`CannotSerializeTransactionException`**: lỗi **tạm thời** ⇒ nên retry (tx-23).\n" +
        "• **`LazyInitializationException`**: truy cập lazy ngoài session (tắt OSIV/ngoài TX) ⇒ fetch đúng (JOIN FETCH/EntityGraph/DTO).\n" +
        "• **`TransactionRequiredException`**: lệnh ghi/`@Modifying`/`lock` ngoài TX.\n\n" +
        "👉 Phân loại **transient** (retry) và **non-transient** (báo lỗi) là chìa khóa để thiết kế retry đúng.",
      code: `// Phân loại để quyết định retry (đặt ở facade, NGOÀI @Transactional)
private boolean isTransient(Throwable t) {
    return t instanceof TransientDataAccessException          // gồm CannotAcquireLock, Timeout, ...
        || t instanceof OptimisticLockingFailureException
        || t instanceof CannotSerializeTransactionException;
}

public void process(Cmd cmd) {
    int attempts = 0;
    while (true) {
        try { txService.execute(cmd); return; }
        catch (RuntimeException ex) {
            if (!isTransient(ex) || ++attempts >= 3) throw ex;
            sleepWithJitter(attempts);
        }
    }
}`,
      codeLanguage: "java",
      tags: ["DataAccessException", "TransactionSystemException", "TransientDataAccessException", "Exceptions", "Retry"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Consistent Exception Hierarchy & org.springframework.transaction Javadoc",
    },

    // ───────────────────────── 34. Controller / @Async / thread boundaries ─────────────────────────
    {
      id: "tx-34",
      question:
        "Đặt `@Transactional` ở tầng nào (Controller / Service / Repository)? Và TX đi qua ranh giới thread (`@Async`, `parallelStream`, `@Scheduled`, `@EventListener`) thế nào?",
      answer:
        "**Tầng đặt:** nên ở **Service (Application layer)** — nơi định nghĩa 1 *use case* = 1 *đơn vị công việc*. Không đặt ở Controller (giữ TX suốt serialize/validate/HTTP), không dựa vào TX ngầm của Repository (mỗi `save()` là 1 TX riêng - tx-27). Các hàm Service **ghép nối** nhiều repo nên ở trong cùng 1 TX.\n\n" +
        "**Ranh giới thread (ThreadLocal không đi theo):**\n" +
        "• **`@Async`**: chạy ở thread pool khác ⇒ **không** thừa hưởng TX của caller. Hàm `@Async` + `@Transactional` ⇒ TX mới hoàn toàn. Đừng truyền entity đang attach sang (LazyInit / stale) — truyền **ID/DTO** rồi load lại.\n" +
        "• **`parallelStream()` / `CompletableFuture`**: mỗi worker thread không có TX ⇒ dữ liệu ghi không nằm trong TX gốc.\n" +
        "• **`@Scheduled`**: không có TX sẵn; gọi sang bean Service `@Transactional` (không self-invocation). Nhiều instance chạy trùng ⇒ cần **ShedLock**/DB lock.\n" +
        "• **`@EventListener` thường**: chạy **đồng bộ cùng thread, cùng TX** với publisher (nếu lỗi sẽ làm rollback publisher). Muốn tách ⇒ `@TransactionalEventListener` hoặc `@Async`.\n" +
        "• **Thread `@Async` cần context bảo mật/MDC**: ThreadLocal khác (SecurityContext, MDC) cũng không tự truyền ⇒ dùng `DelegatingSecurityContextExecutor`/`TaskDecorator`.",
      code: `@Service
public class OrderUseCase {

    @Transactional                                      // ✅ 1 use case = 1 TX ở tầng Service
    public Long placeOrder(PlaceOrderCmd cmd) {
        Order o = orderRepo.save(Order.from(cmd));
        stockRepo.reserve(o.items());
        publisher.publishEvent(new OrderPlaced(o.getId())); // listener thường chạy CÙNG TX!
        return o.getId();
    }
}

@Component
class NotifyListener {
    @Async                                              // thread khác, KHÔNG nằm trong TX placeOrder
    @TransactionalEventListener(phase = AFTER_COMMIT)
    public void on(OrderPlaced e) {
        // truyền ID, tự load lại dữ liệu cần thiết bằng TX mới
        notifier.send(orderQuery.findSummary(e.orderId()));
    }
}`,
      codeLanguage: "java",
      tags: ["Layering", "@Async", "@Scheduled", "ThreadLocal", "EventListener", "Use Case", "ShedLock"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Transaction Management & Task Execution and Scheduling",
    },

    // ═════════════════════ QUẢN LÝ TRANSACTION VỚI SPRING + JPA ═════════════════════
    // ───────────────────────── 35. JpaTransactionManager & EntityManager ─────────────────────────
    {
      id: "tx-35",
      question:
        "Quản lý Transaction với Spring + JPA: `JpaTransactionManager`, `EntityManager` (shared proxy) và Persistence Context liên hệ với nhau thế nào?",
      answer:
        "Bộ ba cốt lõi:\n" +
        "• **`EntityManagerFactory`**: singleton, tạo 1 lần lúc khởi động (nặng).\n" +
        "• **`EntityManager` (EM)**: đại diện 1 *Persistence Context* (PC) = L1 cache + danh sách entity được quản lý. **Không thread-safe**.\n" +
        "• **`JpaTransactionManager`**: khi bắt đầu `@Transactional`, tạo 1 EM mới, `em.getTransaction().begin()` (Hibernate lấy JDBC Connection), rồi **bind `EntityManagerHolder` vào ThreadLocal**.\n\n" +
        "Bạn inject `@PersistenceContext EntityManager em` (hoặc Spring Data tự inject) — thực chất là **shared EntityManager proxy**: mỗi lời gọi `em.find()` proxy sẽ tra ThreadLocal lấy EM *của transaction hiện tại*. Nhờ đó 1 bean singleton dùng EM an toàn đa luồng. Ngoài TX, proxy tạo EM tạm (PC sống ngắn, không có dirty checking về sau).\n\n" +
        "**Vòng đời mặc định (transaction-scoped PC):** mở PC khi vào TX ⇒ mọi `find/persist` dùng chung PC ⇒ **flush** khi commit ⇒ đóng PC khi kết thúc TX. Vì vậy **hai repo trong cùng 1 `@Transactional` thấy cùng một instance entity** (identity map: `find(id)` hai lần trả đúng 1 object, 1 câu SQL).",
      code: `@Transactional
public void demoIdentityMap(Long id) {
    Product a = em.find(Product.class, id);   // SQL SELECT
    Product b = em.find(Product.class, id);   // KHÔNG SQL: lấy từ L1 cache
    System.out.println(a == b);               // true: cùng 1 instance trong PC

    a.setPrice(a.getPrice().add(BigDecimal.TEN)); // chỉ đổi object, chưa có UPDATE
}   // commit => flush => Hibernate dirty checking => UPDATE product SET price=? WHERE id=?

// Tự cấu hình (Spring Boot thường tự động):
@Bean
PlatformTransactionManager transactionManager(EntityManagerFactory emf) {
    return new JpaTransactionManager(emf);
}`,
      codeLanguage: "java",
      tags: ["JPA", "JpaTransactionManager", "EntityManager", "Persistence Context", "Shared EntityManager", "Identity Map"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — JPA (EntityManagerFactory & Transaction) & Jakarta Persistence 3.1 Spec §7",
    },

    // ───────────────────────── 36. Entity lifecycle states ─────────────────────────
    {
      id: "tx-36",
      question:
        "4 trạng thái entity JPA (New/Managed/Detached/Removed) và `persist` vs `merge` vs `save` vs `saveAndFlush`: khác gì khi nằm trong/ngoài transaction?",
      answer:
        "**4 trạng thái:**\n" +
        "• **New (Transient):** `new Product()` — chưa gắn PC, chưa có dòng DB.\n" +
        "• **Managed (Persistent):** đang trong PC (qua `persist`, `find`, query) ⇒ **thay đổi được tự động theo dõi (dirty checking)**.\n" +
        "• **Detached:** từng managed nhưng PC đã đóng (hết TX) hoặc `em.detach/clear` ⇒ sửa **không** được lưu.\n" +
        "• **Removed:** đã `remove()`, sẽ `DELETE` lúc flush.\n\n" +
        "**Các hàm:**\n" +
        "• `persist(e)`: New → Managed; sinh ID (có thể SELECT sequence hoặc INSERT ngay nếu `IDENTITY`). Không trả về bản sao.\n" +
        "• `merge(e)`: copy state của entity (thường Detached/New) vào **một bản Managed khác** và **trả về bản Managed đó** — bản bạn truyền vào **vẫn detached**! Dùng bản trả về.\n" +
        "• `repo.save(e)` (Spring Data): nếu `isNew()` (id null / version null) ⇒ `persist`, ngược lại ⇒ `merge` (thường kèm 1 SELECT để kiểm tra).\n" +
        "• `flush()`: đẩy SQL xuống DB nhưng **chưa commit**; `saveAndFlush` = save + flush.\n\n" +
        "⚠️ **Bẫy:** trong `@Transactional`, entity load từ `find()` đã Managed ⇒ **không cần gọi `save()` để update** (dirty checking tự lo). Ngoài TX, entity Detached sửa xong **phải** `save/merge` trong TX mới. `ID` do app tự gán + `save()` ⇒ Spring Data nghĩ là *không mới* ⇒ chạy `merge` (SELECT thừa) — cân nhắc `Persistable`/`@Version`.",
      code: `@Transactional
public void updateName(Long id, String name) {
    User u = userRepo.findById(id).orElseThrow();   // Managed
    u.setName(name);
    // ✅ KHÔNG cần userRepo.save(u): dirty checking sẽ UPDATE khi commit
}

// Detached -> cần merge trong TX mới
public User updateDetached(User detached) {          // ❌ không @Transactional
    detached.setName("X");                           // sửa object detached => KHÔNG xuống DB
    return txTemplate.execute(s -> userRepo.save(detached)); // merge, trả bản managed
}

@Transactional
public void mergeGotcha(User detached) {
    User managed = em.merge(detached);   // managed != detached
    detached.setName("lost");            // ❌ sửa bản detached: bị bỏ qua
    managed.setName("saved");            // ✅ sửa bản managed: được UPDATE
}`,
      codeLanguage: "java",
      tags: ["Entity Lifecycle", "persist", "merge", "save", "Detached", "Dirty Checking", "Persistable"],
      difficulty: "medium",
      source: "Jakarta Persistence 3.1 Spec — Entity Instance Lifecycle & Hibernate ORM 6 User Guide — Persistence Context",
    },

    // ───────────────────────── 37. Flush modes & timing ─────────────────────────
    {
      id: "tx-37",
      question:
        "Khi nào Hibernate thực sự bắn SQL? `FlushModeType.AUTO` vs `COMMIT`, thứ tự flush, và vì sao `IDENTITY` vô hiệu hoá JDBC batching?",
      answer:
        "SQL **không** chạy ngay khi gọi `persist/setX/remove`. Hibernate gom thay đổi trong **ActionQueue** và flush khi:\n" +
        "1. **Commit** transaction.\n" +
        "2. Gọi `em.flush()` thủ công.\n" +
        "3. **Trước khi chạy query (JPQL/HQL/Criteria)** nếu `FlushModeType.AUTO` (mặc định) và query đụng tới bảng có thay đổi chưa flush (để kết quả query phản ánh đúng). Native SQL: Hibernate không đoán được ⇒ thường flush hết (tuỳ cấu hình).\n\n" +
        "`FlushModeType.COMMIT`: chỉ flush khi commit (query có thể không thấy thay đổi chưa flush). Spring đặt **`FlushMode.MANUAL`** cho `readOnly = true` (Hibernate) ⇒ không dirty-check, không flush.\n\n" +
        "**Thứ tự flush** của ActionQueue: `INSERT` → `UPDATE` → collection ops → `DELETE` (xem tx-17).\n\n" +
        "**Sinh ID & batching:**\n" +
        "• `GenerationType.IDENTITY`: DB sinh ID ⇒ Hibernate phải **INSERT ngay** lúc `persist` để biết ID ⇒ **tắt JDBC batch insert**.\n" +
        "• `SEQUENCE` (+ `allocationSize` ~50) ⇒ lấy trước nhiều ID, INSERT được gom batch (`hibernate.jdbc.batch_size=50`, `order_inserts=true`, `order_updates=true`). Đây là lựa chọn tốt cho ghi khối lượng lớn.",
      code: `@Entity
public class Invoice {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "inv_seq")
    @SequenceGenerator(name = "inv_seq", sequenceName = "invoice_seq", allocationSize = 50)
    private Long id;
    // ...
}

# application.yml — bật batching cho ghi lượng lớn
spring:
  jpa:
    properties:
      hibernate:
        jdbc.batch_size: 50
        order_inserts: true
        order_updates: true
        batch_versioned_data: true

// Quan sát SQL thực tế: logging.level.org.hibernate.SQL=DEBUG
// và (dev) spring.jpa.properties.hibernate.generate_statistics=true`,
      codeLanguage: "java",
      tags: ["Flush", "FlushModeType", "ActionQueue", "IDENTITY", "SEQUENCE", "JDBC Batch", "Hibernate"],
      difficulty: "hard",
      source: "Hibernate ORM 6 User Guide — Flushing, Batching & Identifier Generators",
    },

    // ───────────────────────── 38. Lazy loading & N+1 & fetch ─────────────────────────
    {
      id: "tx-38",
      question:
        "Lazy loading, `LazyInitializationException` và N+1 liên quan thế nào đến ranh giới transaction? Giải pháp `JOIN FETCH`, `@EntityGraph`, DTO projection, `@BatchSize`?",
      answer:
        "Quan hệ `LAZY` (mặc định cho `@OneToMany/@ManyToMany`) được thay bằng **proxy/PersistentCollection**; dữ liệu chỉ được nạp khi chạm tới **và PC còn mở**. Hết `@Transactional` (và OSIV tắt) ⇒ PC đóng ⇒ chạm lazy ⇒ **`LazyInitializationException`**.\n\n" +
        "Trong TX, lặp qua danh sách rồi chạm lazy từng phần tử ⇒ **N+1 query** (1 query lấy N cha + N query lấy con) — gây chậm và giữ connection lâu.\n\n" +
        "**Cách xử lý (ưu tiên từ trên xuống):**\n" +
        "1. **DTO projection** (interface/record/`SELECT new`): chỉ lấy cột cần, không managed ⇒ nhẹ, an toàn cho API đọc.\n" +
        "2. **`JOIN FETCH` / `@EntityGraph`**: nạp quan hệ cần thiết trong **1 query**. ⚠️ Fetch collection + phân trang ⇒ Hibernate phân trang **trong bộ nhớ** (cảnh báo `HHH000104`) — hãy phân trang ID trước rồi fetch, hoặc dùng `@BatchSize`.\n" +
        "3. **`@BatchSize(size=50)` / `hibernate.default_batch_fetch_size`**: biến N+1 thành N/50+1.\n" +
        "4. Không fetch **nhiều** `List` (bag) cùng lúc ⇒ `MultipleBagFetchException`/tích Descartes; dùng `Set` hoặc tách query.\n" +
        "5. Đừng \"chữa\" bằng `FetchType.EAGER` toàn cục (dễ gây EAGER N+1 ở mọi nơi) hay bật OSIV.",
      code: `// ❌ N+1 + LazyInit
@Transactional(readOnly = true)
public List<String> badTitles() {
    return orderRepo.findAll().stream()
        .map(o -> o.getCustomer().getName())   // mỗi order 1 SELECT customer
        .toList();
}

// ✅ 1 query, chỉ lấy cột cần
public interface OrderRow { Long getId(); String getCustomerName(); }

@Query("SELECT o.id AS id, c.name AS customerName FROM Order o JOIN o.customer c WHERE o.status = :st")
List<OrderRow> findRows(@Param("st") Status st);

// ✅ Fetch graph khi thực sự cần entity đầy đủ
@EntityGraph(attributePaths = {"customer", "items"})
@Query("SELECT o FROM Order o WHERE o.id IN :ids")
List<Order> findWithGraph(@Param("ids") List<Long> ids);`,
      codeLanguage: "java",
      tags: ["Lazy Loading", "LazyInitializationException", "N+1", "JOIN FETCH", "EntityGraph", "DTO Projection", "BatchSize"],
      difficulty: "hard",
      source: "Hibernate ORM 6 User Guide — Fetching & Vlad Mihalcea (High-Performance Java Persistence)",
    },

    // ───────────────────────── 39. Locking in JPA ─────────────────────────
    {
      id: "tx-39",
      question:
        "Optimistic vs Pessimistic Locking trong JPA chi tiết: `@Version`, `LockModeType` (OPTIMISTIC, OPTIMISTIC_FORCE_INCREMENT, PESSIMISTIC_READ/WRITE) và khi nào dùng cái nào?",
      answer:
        "**Optimistic (`@Version`)** — không khóa DB, phát hiện xung đột lúc ghi: `UPDATE ... SET ..., version = v+1 WHERE id=? AND version=v`; 0 dòng ảnh hưởng ⇒ `OptimisticLockException` (Spring: `ObjectOptimisticLockingFailureException`). Hợp với đọc nhiều/ghi ít, thao tác qua nhiều request (version gửi về client — *long conversation*).\n" +
        "• `OPTIMISTIC`: kiểm tra version lúc commit (cho entity chỉ đọc nhưng cần đảm bảo không đổi).\n" +
        "• `OPTIMISTIC_FORCE_INCREMENT`: tăng version dù entity không đổi (khoá logic cho aggregate: sửa con ⇒ tăng version cha).\n\n" +
        "**Pessimistic** — khóa dòng bằng DB:\n" +
        "• `PESSIMISTIC_WRITE` ⇒ `SELECT ... FOR UPDATE`: ghi độc quyền.\n" +
        "• `PESSIMISTIC_READ` ⇒ `FOR SHARE` (Postgres) / `LOCK IN SHARE MODE` (MySQL): chặn người khác ghi.\n" +
        "• Đặt `jakarta.persistence.lock.timeout` (ms) để không chờ vô hạn.\n\n" +
        "**Chọn:** xung đột thấp ⇒ Optimistic + retry; xung đột cao, cần chắc chắn thành công 1 lần (flash sale, ví tiền) ⇒ Atomic UPDATE có điều kiện hoặc Pessimistic. Luôn khóa theo thứ tự ID để tránh deadlock (tx-10).\n\n" +
        "⚠️ Optimistic Lock **không** hoạt động nếu bạn dùng `@Modifying` UPDATE hàng loạt bỏ qua `@Version` (phải tự `SET version = version + 1`). Nhớ **retry ngoài TX** khi bắt `OptimisticLockingFailureException`.",
      code: `@Entity
public class Account {
    @Id private Long id;
    private BigDecimal balance;
    @Version private long version;          // Hibernate tự quản lý
}

@Transactional
public void withdraw(Long id, BigDecimal amt) {
    Account a = accountRepo.findById(id).orElseThrow();
    a.debit(amt);                            // UPDATE ... WHERE id=? AND version=?
}                                            // xung đột => ObjectOptimisticLockingFailureException

// Khoá bi quan + timeout
@Lock(LockModeType.PESSIMISTIC_WRITE)
@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
@Query("SELECT a FROM Account a WHERE a.id = :id")
Optional<Account> findForUpdate(@Param("id") Long id);

// Bulk update phải tự tăng version
@Modifying
@Query("UPDATE Account a SET a.balance = a.balance - :amt, a.version = a.version + 1 WHERE a.id = :id")
int debitBulk(@Param("id") Long id, @Param("amt") BigDecimal amt);`,
      codeLanguage: "java",
      tags: ["@Version", "LockModeType", "Optimistic Lock", "Pessimistic Lock", "lock.timeout", "FORCE_INCREMENT"],
      difficulty: "hard",
      source: "Jakarta Persistence 3.1 Spec §3.4 Locking & Hibernate ORM 6 User Guide — Locking",
    },

    // ───────────────────────── 40. Best-practice end-to-end ─────────────────────────
    {
      id: "tx-40",
      question:
        "Tổng hợp quy trình chuẩn quản lý Transaction với Spring + JPA cho một use case (đọc → xử lý → ghi → sự kiện): kiến trúc 'Command/Query', DTO, ranh giới TX và kiểm thử?",
      answer:
        "**Mô hình khuyến nghị (CQRS nhẹ):**\n" +
        "1. **Controller**: validate input, **không** có TX; chuyển Command (DTO) sang Service; trả DTO (không trả entity).\n" +
        "2. **Query service** (`@Transactional(readOnly = true)`): dùng **DTO projection/JOIN FETCH**; không sửa entity; có thể định tuyến sang Read Replica.\n" +
        "3. **Command service** (`@Transactional`): 1 use case = 1 TX **ngắn**: load aggregate → gọi **hành vi domain** (`order.pay()`) → dirty checking tự ghi → publish domain event.\n" +
        "4. **Việc ngoài DB** (HTTP, email, Kafka): sau commit qua `@TransactionalEventListener(AFTER_COMMIT)` hoặc **Outbox**.\n" +
        "5. **Đồng thời**: `@Version` cho aggregate quan trọng + retry ngoài TX; Atomic UPDATE cho bộ đếm/số dư.\n" +
        "6. **Cấu hình**: `open-in-view=false`, `hibernate.jdbc.batch_size`, `default_batch_fetch_size`, timeout nhiều lớp, HikariCP leak detection.\n" +
        "7. **Kiểm thử**: `@DataJpaTest` + **Testcontainers** (DB thật), `flush()/clear()` để bắt lỗi mapping/constraint; test concurrency bằng nhiều thread + `CountDownLatch`; kiểm tra số lượng SQL (`Hibernate Statistics`/`datasource-proxy`) để chặn N+1 hồi quy.\n\n" +
        "**Anti-patterns cần tránh:** `@Transactional` ở Controller; trả Entity ra API; gọi HTTP trong TX; try/catch nuốt lỗi; `save()` thừa sau khi đã managed; EAGER toàn cục; chia sẻ entity giữa các thread.",
      code: `@RestController
class OrderController {
    @PostMapping("/orders/{id}/pay")
    ResponseEntity<OrderView> pay(@PathVariable Long id, @RequestBody @Valid PayRequest req) {
        orderCommands.pay(new PayOrder(id, req.method()));   // Command, không TX ở controller
        return ResponseEntity.ok(orderQueries.view(id));      // Query riêng, readOnly
    }
}

@Service
class OrderCommands {
    @Transactional
    public void pay(PayOrder cmd) {
        Order o = orderRepo.findById(cmd.orderId()).orElseThrow(NotFound::new);
        o.pay(cmd.method());                                  // hành vi domain + @Version bảo vệ
        events.publishEvent(new OrderPaid(o.getId()));        // AFTER_COMMIT mới gửi mail/Kafka
    }
}

@Service
@Transactional(readOnly = true)
class OrderQueries {
    public OrderView view(Long id) { return orderRepo.findViewById(id).orElseThrow(NotFound::new); }
}

// Test: DB thật + kiểm tra SQL
@DataJpaTest
@AutoConfigureTestDatabase(replace = NONE)
@Testcontainers
class OrderRepositoryTest { /* @Container PostgreSQLContainer ... flush(); clear(); assert */ }`,
      codeLanguage: "java",
      tags: ["Best Practice", "CQRS", "Spring Data JPA", "DTO", "Testcontainers", "Architecture", "Domain Events"],
      difficulty: "hard",
      source: "Spring Data JPA Reference & Vlad Mihalcea — Best Practices & Testcontainers Docs",
    },

    // ═════════════════════ USING @TRANSACTIONAL (theo cấu trúc Spring Reference) ═════════════════════
    // ───────────────────────── 41. Setup / EnableTransactionManagement ─────────────────────────
    {
      id: "tx-41",
      question:
        "Using @Transactional: cần cấu hình gì để `@Transactional` hoạt động? `@EnableTransactionManagement`, `proxyTargetClass`, `order`, `TransactionManagementConfigurer` và `<tx:annotation-driven>`?",
      answer:
        "`@Transactional` chỉ là **metadata**; cần *hạ tầng* để đọc nó:\n" +
        "1. Một **`TransactionManager`** bean (Spring Boot tự tạo theo starter: JDBC ⇒ `DataSourceTransactionManager`, JPA ⇒ `JpaTransactionManager`).\n" +
        "2. **`@EnableTransactionManagement`** (Spring Boot đã bật sẵn qua `TransactionAutoConfiguration`) đăng ký `BeanFactoryTransactionAttributeSourceAdvisor` + `TransactionInterceptor` + `AnnotationTransactionAttributeSource`. XML tương đương: `<tx:annotation-driven transaction-manager=\"txManager\"/>`.\n\n" +
        "**Thuộc tính của `@EnableTransactionManagement`:**\n" +
        "• `proxyTargetClass` (mặc định `false` trong core, nhưng Spring Boot ép `spring.aop.proxy-target-class=true` ⇒ CGLIB).\n" +
        "• `mode`: `PROXY` (mặc định) hoặc `ASPECTJ` (tx-20).\n" +
        "• `order`: thứ tự advisor so với các AOP khác (mặc định `Ordered.LOWEST_PRECEDENCE`) ⇒ quyết định `@Retryable`/Lock/Cache nằm trong hay ngoài TX (tx-12).\n\n" +
        "**Chọn manager mặc định khi có nhiều:** đánh `@Primary` hoặc cho `@Configuration` implement **`TransactionManagementConfigurer.annotationDrivenTransactionManager()`**. Hoặc chỉ định theo `@Transactional(\"qualifier\")`.\n\n" +
        "Lưu ý: `@Transactional` chỉ có hiệu lực trên **bean do Spring quản lý** và **bean đã được proxy**; `BeanPostProcessor` hoặc bean khởi tạo sớm có thể không được proxy đầy đủ (log: *\"is not eligible for getting processed by all BeanPostProcessors\"*).",
      code: `@Configuration
@EnableTransactionManagement(proxyTargetClass = true, order = Ordered.LOWEST_PRECEDENCE - 10)
public class TxConfig implements TransactionManagementConfigurer {

    @Bean
    public PlatformTransactionManager orderTx(EntityManagerFactory emf) {
        return new JpaTransactionManager(emf);
    }

    @Bean
    public PlatformTransactionManager billingTx(DataSource billingDs) {
        return new DataSourceTransactionManager(billingDs);
    }

    // Manager mặc định khi @Transactional không chỉ định qualifier
    @Override
    public TransactionManager annotationDrivenTransactionManager() {
        return orderTx(null /* injected by Spring proxy */);
    }
}

// XML tương đương:
// <tx:annotation-driven transaction-manager="orderTx" proxy-target-class="true" order="100"/>`,
      codeLanguage: "java",
      tags: ["@EnableTransactionManagement", "proxyTargetClass", "TransactionManagementConfigurer", "tx:annotation-driven", "AutoConfiguration"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Using @Transactional & @EnableTransactionManagement Javadoc",
    },

    // ───────────────────────── 42. @Transactional settings table ─────────────────────────
    {
      id: "tx-42",
      question:
        "Bảng đầy đủ thuộc tính `@Transactional`: `value/transactionManager`, `label`, `propagation`, `isolation`, `timeout/timeoutString`, `readOnly`, `rollbackFor/rollbackForClassName`, `noRollbackFor/noRollbackForClassName` — mặc định và ý nghĩa?",
      answer:
        "| Thuộc tính | Mặc định | Ý nghĩa |\n" +
        "|---|---|---|\n" +
        "| `value` / `transactionManager` | manager mặc định | Chọn qualifier của TransactionManager (có thể là bean name hoặc `@Qualifier`). |\n" +
        "| `label` | rỗng | Nhãn (String) để *TransactionManager/Observability* đọc (dùng cho metric/tracing, không đổi hành vi). |\n" +
        "| `propagation` | `REQUIRED` | 7 mức (tx-2). |\n" +
        "| `isolation` | `DEFAULT` | Lấy theo DB; chỉ áp khi *bắt đầu TX mới* (`REQUIRED` tham gia TX sẵn có sẽ **bỏ qua** isolation khai báo trừ khi bật `validateExistingTransactions`). |\n" +
        "| `timeout` / `timeoutString` | `-1` | Giây; `timeoutString` hỗ trợ placeholder `\"${tx.timeout:10}\"`. Chỉ áp cho TX mới (tx-24). |\n" +
        "| `readOnly` | `false` | Gợi ý tối ưu; chỉ áp cho TX mới. Không *bảo đảm* chặn ghi (tuỳ driver/DB). |\n" +
        "| `rollbackFor` / `rollbackForClassName` | RuntimeException, Error | Thêm exception (theo Class hoặc tên) gây rollback. Khớp theo **kế thừa + độ sâu gần nhất**. |\n" +
        "| `noRollbackFor` / `noRollbackForClassName` | — | Exception *vẫn commit*. |\n\n" +
        "💡 **Quy tắc khớp rollback:** Spring chọn rule **gần nhất trong cây kế thừa** (`RollbackRuleAttribute.getDepth`); nếu `rollbackFor = Exception.class` và `noRollbackFor = MyBizException.class` thì `MyBizException` (sâu hơn) thắng ⇒ commit.\n\n" +
        "⚠️ **`isolation`/`timeout`/`readOnly` bị bỏ qua khi tham gia TX đang có** (REQUIRED lồng): chỉ **TX ngoài cùng** quyết định. Hàm con `@Transactional(readOnly=false)` gọi từ cha `readOnly=true` vẫn chạy trong TX read-only ⇒ có thể lỗi ghi. Bật `spring.transaction... validateExistingTransaction` (`AbstractPlatformTransactionManager#setValidateExistingTransaction(true)`) để Spring báo lỗi khi mâu thuẫn.",
      code: `@Transactional(
    transactionManager = "billingTx",
    label = "billing.invoice.create",
    propagation = Propagation.REQUIRED,
    isolation = Isolation.READ_COMMITTED,
    timeoutString = "\${billing.tx.timeout:10}",
    readOnly = false,
    rollbackFor = Exception.class,
    noRollbackFor = { ValidationWarning.class },    // sâu hơn Exception => commit dù ném ra
    rollbackForClassName = { "com.acme.FatalBillingException" }
)
public Invoice create(CreateInvoiceCmd cmd) { ... }

// Bật kiểm tra mâu thuẫn isolation/readOnly khi tham gia TX sẵn có:
@Bean
TransactionManagerCustomizer<AbstractPlatformTransactionManager> strictTx() {
    return tm -> tm.setValidateExistingTransaction(true);
}`,
      codeLanguage: "java",
      tags: ["@Transactional attributes", "label", "timeoutString", "rollbackForClassName", "validateExistingTransaction", "RollbackRuleAttribute"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — @Transactional Settings & Transactional Javadoc",
    },

    // ───────────────────────── 43. Composed annotations ─────────────────────────
    {
      id: "tx-43",
      question:
        "Tạo meta/composed annotation từ `@Transactional` (`@ReadOnlyTx`, `@RequiresNewTx`, `@BillingTx`) để chuẩn hoá cấu hình trong team — làm thế nào và lưu ý gì?",
      answer:
        "`@Transactional` được thiết kế làm **meta-annotation**: `@Target({METHOD, TYPE})`, `@Inherited`, `@Retention(RUNTIME)`. Bạn có thể gói cấu hình lặp lại thành annotation riêng, dùng **`@AliasFor`** để cho phép tinh chỉnh.\n\n" +
        "**Lợi ích:** (1) thống nhất chuẩn (timeout, rollbackFor, manager) toàn dự án; (2) dễ thay đổi tập trung; (3) code đọc rõ ý đồ nghiệp vụ (`@RequiresNewTx` vs `@Transactional(propagation=REQUIRES_NEW,...)`); (4) có thể **kết hợp** các annotation khác (VD `@Transactional` + `@Retryable`).\n\n" +
        "**Lưu ý:**\n" +
        "• Annotation phải `RUNTIME`; Spring tìm meta-annotation qua `AnnotatedElementUtils`.\n" +
        "• Với nhiều DataSource, composed annotation nên cố định `transactionManager` để tránh nhầm manager.\n" +
        "• Composed annotation **không** thay đổi quy tắc proxy (self-invocation, visibility vẫn như cũ).\n" +
        "• Dùng ArchUnit để **ép quy ước** (VD: cấm `@Transactional` ở Controller, cấm `@Transactional` trên `private`).",
      code: `@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@Transactional(readOnly = true, timeout = 5)
public @interface ReadOnlyTx { }

@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Transactional(propagation = Propagation.REQUIRES_NEW, rollbackFor = Exception.class)
public @interface RequiresNewTx {
    @AliasFor(annotation = Transactional.class, attribute = "timeout")
    int timeout() default 10;
}

@Service
class AuditService {
    @RequiresNewTx(timeout = 3)      // đọc rõ ý đồ, cấu hình tập trung
    public void write(AuditLog log) { auditRepo.save(log); }
}

// ArchUnit: ép quy ước kiến trúc
@ArchTest
static final ArchRule no_tx_in_controllers = noClasses().that().resideInAPackage("..controller..")
    .should().beAnnotatedWith(Transactional.class);`,
      codeLanguage: "java",
      tags: ["Meta-annotation", "Composed Annotation", "@AliasFor", "ArchUnit", "Convention", "@Inherited"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Custom Composed Annotations & Using @Transactional",
    },

    // ───────────────────────── 44. Programmatic vs Declarative ─────────────────────────
    {
      id: "tx-44",
      question:
        "Declarative (`@Transactional`) vs Programmatic (`TransactionTemplate`, `PlatformTransactionManager`): so sánh, khi nào dùng, và cách tự quản lý `TransactionStatus`/`TransactionDefinition`?",
      answer:
        "**Declarative (`@Transactional`)** — qua AOP, code sạch, phù hợp 90% use case. Hạn chế: granularity theo **method**, khó điều khiển trong vòng lặp, dính các bẫy proxy (self-invocation, visibility).\n\n" +
        "**Programmatic** — kiểm soát chính xác ranh giới TX:\n" +
        "• **`TransactionTemplate`** (khuyên dùng): `execute(callback)` / `executeWithoutResult`; tự commit khi thành công, **rollback khi callback ném RuntimeException** hoặc gọi `status.setRollbackOnly()`. Cấu hình `setPropagationBehavior`, `setIsolationLevel`, `setTimeout`, `setReadOnly` trên *template instance* (thread-safe sau khi cấu hình).\n" +
        "• **`PlatformTransactionManager` trực tiếp**: `getTransaction(def)` → `commit(status)`/`rollback(status)` trong `try/catch/finally` — chỉ khi cần điều khiển rất chi tiết (ít dùng).\n" +
        "• Reactive: **`TransactionalOperator`**.\n\n" +
        "**Khi nào chọn programmatic:**\n" +
        "• Cần **TX ngắn** bao quanh đúng vài dòng DB, còn I/O chậm ở ngoài (tx-7).\n" +
        "• Xử lý **chunk/vòng lặp** mỗi phần tử 1 TX (tx-29).\n" +
        "• Quyết định **runtime** propagation/isolation/timeout (không biết lúc compile).\n" +
        "• Tránh phụ thuộc proxy (self-invocation) mà không muốn tách bean.\n" +
        "• Nên kết hợp: Service dùng declarative cho phần lớn, programmatic cho các điểm đặc biệt.",
      code: `@Service
public class ImportService {
    private final TransactionTemplate readTx;
    private final TransactionTemplate writeNewTx;

    public ImportService(PlatformTransactionManager tm) {
        this.readTx = new TransactionTemplate(tm);
        this.readTx.setReadOnly(true);
        this.readTx.setTimeout(5);

        this.writeNewTx = new TransactionTemplate(tm);
        this.writeNewTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.writeNewTx.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);
    }

    public void run(List<Row> rows) {
        List<Config> cfg = readTx.execute(s -> configRepo.findAll());   // TX đọc ngắn

        for (Row r : rows) {
            writeNewTx.executeWithoutResult(status -> {
                try { save(r, cfg); }
                catch (BusinessException e) { status.setRollbackOnly(); } // rollback mà không ném ra
            });
        }
    }

    // Dùng PlatformTransactionManager trực tiếp (chi tiết nhất):
    public void manual(PlatformTransactionManager tm) {
        TransactionStatus st = tm.getTransaction(new DefaultTransactionDefinition());
        try { doWork(); tm.commit(st); }
        catch (RuntimeException e) { tm.rollback(st); throw e; }
    }
}`,
      codeLanguage: "java",
      tags: ["Programmatic Transaction", "TransactionTemplate", "TransactionDefinition", "TransactionStatus", "Declarative", "TransactionalOperator"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Programmatic Transaction Management & Declarative vs Programmatic",
    },

    // ───────────────────────── 45. Legacy XML tx:advice ─────────────────────────
    {
      id: "tx-45",
      question:
        "Cấu hình transaction kiểu XML (`<tx:advice>`, `<aop:config>`) trong dự án legacy: đọc hiểu, so với `@Transactional`, và cách migrate?",
      answer:
        "Nhiều hệ thống Spring cũ (2.x–4.x, đặc biệt Java Batch/ERP) vẫn dùng XML. Ý tưởng: **tách cấu hình TX khỏi code** bằng pointcut theo tên method.\n\n" +
        "Ba mảnh ghép:\n" +
        "1. `<bean id=\"txManager\" class=\"...DataSourceTransactionManager\">`.\n" +
        "2. `<tx:advice id=\"txAdvice\" transaction-manager=\"txManager\">` + `<tx:attributes>` với `<tx:method name=\"get*\" read-only=\"true\"/>`, `propagation`, `isolation`, `timeout`, `rollback-for`, `no-rollback-for`.\n" +
        "3. `<aop:config>` với `<aop:pointcut expression=\"execution(* com.app.service.*.*(..))\"/>` và `<aop:advisor advice-ref=\"txAdvice\" pointcut-ref=\"...\"/>`.\n\n" +
        "**So với annotation:** XML tập trung & áp cho cả package không sửa code (hữu ích khi class thuộc thư viện bên thứ ba), nhưng **dễ lệch** khi đổi tên method (tx-1 lịch sử). Điểm khác: mặc định `rollback-for` XML cũng chỉ Runtime/Error (giống annotation).\n\n" +
        "**Migrate sang annotation:**\n" +
        "• Liệt kê các pattern (`get*`, `find*` ⇒ `readOnly`; `*` ⇒ REQUIRED).\n" +
        "• Đặt `@Transactional(readOnly=true)` ở class Query, `@Transactional` ở method ghi.\n" +
        "• Thêm `@EnableTransactionManagement` hoặc giữ `<tx:annotation-driven/>`, xoá `<aop:config>` tương ứng.\n" +
        "• Chạy test + bật `TransactionInterceptor TRACE` để so sánh *trước/sau* mọi method vẫn nằm trong TX như cũ.\n" +
        "• Có thể **chạy song song** (XML cho package cũ, annotation cho code mới) nhưng tránh áp 2 advisor lên cùng method (lồng TX ngoài ý muốn).",
      code: `<!-- XML kiểu cũ -->
<tx:advice id="txAdvice" transaction-manager="txManager">
  <tx:attributes>
    <tx:method name="get*"  read-only="true" timeout="5"/>
    <tx:method name="find*" read-only="true"/>
    <tx:method name="audit*" propagation="REQUIRES_NEW"/>
    <tx:method name="*" propagation="REQUIRED" rollback-for="Exception"/>
  </tx:attributes>
</tx:advice>
<aop:config>
  <aop:pointcut id="svc" expression="execution(* com.app.service..*Service.*(..))"/>
  <aop:advisor advice-ref="txAdvice" pointcut-ref="svc"/>
</aop:config>

// Tương đương annotation:
@Service @Transactional(readOnly = true, timeout = 5)
class OrderQueryService { /* get*/find* */ }

@Service
class OrderCommandService {
    @Transactional(rollbackFor = Exception.class)          // "*"
    public void create(...) { ... }
}`,
      codeLanguage: "xml",
      tags: ["XML", "tx:advice", "aop:config", "Legacy", "Migration", "Pointcut"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Declarative Transaction Management (XML) & Understanding the Declarative Transaction Implementation",
    },

    // ───────────────────────── 46. JTA ─────────────────────────
    {
      id: "tx-46",
      question:
        "`JtaTransactionManager` và Application Server (WebLogic, WebSphere, JBoss/WildFly, Atomikos, Narayana): khi nào cần JTA/XA và Spring tích hợp thế nào?",
      answer:
        "**JTA (Jakarta Transactions)** quản lý TX *toàn cục* trải qua nhiều **resource manager** (nhiều DB, JMS) bằng **2-Phase Commit (XA)**. Spring dùng **`JtaTransactionManager`** làm \"cầu nối\": nó delegate sang `UserTransaction`/`TransactionManager` của server hoặc thư viện (**Atomikos, Narayana/JBoss TM, Bitronix – đã ngừng**) và code `@Transactional` giữ nguyên.\n\n" +
        "**Phát hiện tự động:** `JtaTransactionManager` tra JNDI `java:comp/UserTransaction` và `java:comp/TransactionManager`, có hỗ trợ các adapter riêng cho **WebLogic/WebSphere** (hỗ trợ `suspend` và isolation level tuỳ server). XML: `<tx:jta-transaction-manager/>` tự chọn lớp phù hợp.\n\n" +
        "**Cần XA khi:** ghi nguyên tử vào ≥ 2 DB hoặc DB + JMS **trong 1 TX**, và nghiệp vụ không chấp nhận eventual consistency. Yêu cầu: driver **`XADataSource`**, DB bật XA (Postgres `max_prepared_transactions`, MySQL XA…), manager có **recovery log**.\n\n" +
        "**Chi phí/rủi ro:** chậm (thêm vòng prepare/commit + fsync log), **khóa tài nguyên lâu**, khó scale ngang, *heuristic outcome* khi crash giữa 2 pha, cần vận hành recovery. Trên Microservices **không khuyến khích** ⇒ dùng Outbox/Saga (tx-14, tx-31).\n\n" +
        "**Thực tế Spring Boot:** có `spring-boot-starter-jta-atomikos` ở bản cũ; Boot 3 đã **bỏ** các JTA starter trực tiếp — nếu cần, tự cấu hình Atomikos/Narayana và khai báo `JtaTransactionManager` + `XADataSource`.",
      code: `@Configuration
@EnableTransactionManagement
public class JtaConfig {

    @Bean(initMethod = "init", destroyMethod = "close")
    UserTransactionManager atomikosTm() {
        UserTransactionManager tm = new UserTransactionManager();
        tm.setForceShutdown(false);
        return tm;
    }

    @Bean
    UserTransactionImp atomikosUt() throws SystemException {
        UserTransactionImp ut = new UserTransactionImp();
        ut.setTransactionTimeout(30);
        return ut;
    }

    @Bean
    PlatformTransactionManager transactionManager(UserTransactionManager tm, UserTransactionImp ut) {
        return new JtaTransactionManager(ut, tm);    // 1 @Transactional => 2PC trên nhiều XADataSource
    }
}

// Dùng như thường, nhưng DataSource phải là XA:
// AtomikosDataSourceBean ds1 / ds2 (xaDataSourceClassName = org.postgresql.xa.PGXADataSource ...)
@Transactional
public void transferAcrossDbs() { dbA.debit(); dbB.credit(); }   // 2PC`,
      codeLanguage: "java",
      tags: ["JTA", "XA", "JtaTransactionManager", "Atomikos", "Narayana", "WebLogic", "2PC"],
      difficulty: "hard",
      source: "Spring Framework 6 Docs — Transaction Management: JTA & Jakarta Transactions Spec",
    },

    // ───────────────────────── 47. Testing annotations ─────────────────────────
    {
      id: "tx-47",
      question:
        "Test transaction trong Spring: `@Rollback`, `@Commit`, `@BeforeTransaction`, `@AfterTransaction`, `TestTransaction`, `@Sql`, và khi nào KHÔNG nên để test tự rollback?",
      answer:
        "`TransactionalTestExecutionListener` (Spring TestContext) bao mỗi **test method** trong 1 TX (cần `@Transactional` ở class/method test) và **mặc định rollback** sau test để DB sạch.\n\n" +
        "**Annotation:**\n" +
        "• **`@Rollback(false)` / `@Commit`**: giữ dữ liệu sau test (debug hoặc test cần dữ liệu tồn tại cho bước sau). Có thể đặt ở class hoặc method.\n" +
        "• **`@BeforeTransaction` / `@AfterTransaction`**: chạy **ngoài** TX của test (trước khi mở / sau khi đóng) — dùng để setup/cleanup mà phải commit thật.\n" +
        "• **`@BeforeEach/@AfterEach`**: chạy **trong** TX của test.\n" +
        "• **`TestTransaction`** API: `flagForCommit()`, `flagForRollback()`, `end()`, `start()`, `isActive()` — điều khiển TX thủ công giữa test (VD: commit rồi bắt đầu TX mới để test như 2 request riêng).\n" +
        "• **`@Sql`**: chạy script trước/sau test, mặc định trong TX test (tuỳ `SqlConfig.transactionMode`).\n" +
        "• `@Transactional` ở test **không** áp dụng cho thread khác (`@Async`, `TestRestTemplate`, `MockMvc` thật qua mạng) ⇒ dữ liệu của test **chưa commit nên thread kia không thấy** (tx-13).\n\n" +
        "**Không nên auto-rollback khi test:** hành vi **commit/AFTER_COMMIT** (`@TransactionalEventListener`, Outbox), hành vi **constraint kiểm tra lúc commit**, **Optimistic Lock giữa 2 TX thật**, hay **đa luồng**. Hãy dùng `@Commit`/`TestTransaction` hoặc test không `@Transactional` + dọn dữ liệu bằng `@Sql`/`@AfterEach`.",
      code: `@SpringBootTest
@Transactional                       // mỗi test = 1 TX, mặc định rollback
class OrderEventTest {

    @Autowired OrderService service;
    @Autowired CapturedEvents events;

    @Test
    @Commit                          // hoặc @Rollback(false)
    void afterCommitListenerFires() {
        service.createOrder(newOrder());
        TestTransaction.flagForCommit();
        TestTransaction.end();       // commit thật => AFTER_COMMIT listener chạy

        assertThat(events.orderCreated()).hasSize(1);

        TestTransaction.start();     // mở TX mới để tiếp tục kiểm tra
        assertThat(orderRepo.count()).isEqualTo(1);
        // sẽ rollback ở cuối test; dữ liệu đã commit cần tự dọn
    }

    @BeforeTransaction void seedOutsideTx() { /* commit thật, chạy NGOÀI TX test */ }
    @AfterTransaction  void cleanup()       { jdbc.update("DELETE FROM orders"); }
}`,
      codeLanguage: "java",
      tags: ["Testing", "@Rollback", "@Commit", "TestTransaction", "@BeforeTransaction", "@Sql", "TransactionalTestExecutionListener"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Testing: Transaction Management",
    },

    // ───────────────────────── 48. Troubleshooting ─────────────────────────
    {
      id: "tx-48",
      question:
        "Checklist chẩn đoán khi `@Transactional` 'không chạy' hoặc chạy sai (quy trình debug từng bước từ log → proxy → manager → DB)?",
      answer:
        "**Bước 1 — Xác nhận có TX không:** bật `logging.level.org.springframework.transaction.interceptor=TRACE` và `...JpaTransactionManager=DEBUG`. Không thấy `Getting transaction for [...]` ⇒ proxy không được áp (sang bước 2). Hoặc gọi `TransactionSynchronizationManager.isActualTransactionActive()` / `getCurrentTransactionName()` trong code nghi vấn.\n\n" +
        "**Bước 2 — Proxy:** (a) gọi qua `this.`? (b) method `private/final/static`? (c) bean tạo bằng `new` hoặc `@Lazy` sai? (d) class thuộc `@Configuration` / `BeanPostProcessor` (khởi tạo sớm)? (e) `@PostConstruct`? (f) đúng import `org.springframework...Transactional`? (g) bean có thực sự là proxy? In `AopUtils.isAopProxy(bean)` / `isCglibProxy`.\n\n" +
        "**Bước 3 — Manager:** nhiều DataSource ⇒ có dùng đúng qualifier? `@Primary` đúng chưa? Repo thuộc EntityManager/DataSource nào?\n\n" +
        "**Bước 4 — Exception:** Checked exception? bị `catch` nuốt? rollback-only (`UnexpectedRollbackException`)? exception nằm trong `noRollbackFor`?\n\n" +
        "**Bước 5 — Thread:** `@Async`/`parallelStream`/`CompletableFuture`/reactive ⇒ TX không đi theo.\n\n" +
        "**Bước 6 — DB:** engine hỗ trợ TX (InnoDB, không MyISAM)? `autocommit` bị driver ghi đè? Isolation mặc định của DB? DDL tự commit (MySQL `CREATE TABLE`, Oracle) ⇒ không rollback được?\n\n" +
        "**Bước 7 — Pool/Timeout:** `leak-detection-threshold`, `Connection is not available`, `lock wait timeout`, `deadlock` (xem `SHOW ENGINE INNODB STATUS` / `pg_locks`, `pg_stat_activity`).\n\n" +
        "Mẹo: viết 1 **integration test tối thiểu** tái hiện lỗi với Testcontainers + log SQL, rồi loại trừ từng bước.",
      code: `# 1) Log
logging.level.org.springframework.transaction.interceptor=TRACE
logging.level.org.springframework.orm.jpa.JpaTransactionManager=DEBUG
logging.level.org.hibernate.SQL=DEBUG
logging.level.org.hibernate.orm.jdbc.bind=TRACE

// 2) Chẩn đoán nhanh bằng code (endpoint admin / test)
@Component
class TxDiagnostics {
    void report(Object bean) {
        System.out.println("proxy? "   + AopUtils.isAopProxy(bean));
        System.out.println("cglib? "   + AopUtils.isCglibProxy(bean));
        System.out.println("target: "  + AopUtils.getTargetClass(bean));
        System.out.println("txActive? " + TransactionSynchronizationManager.isActualTransactionActive());
        System.out.println("txName: "   + TransactionSynchronizationManager.getCurrentTransactionName());
        System.out.println("readOnly? " + TransactionSynchronizationManager.isCurrentTransactionReadOnly());
        System.out.println("isolation: " + TransactionSynchronizationManager.getCurrentTransactionIsolationLevel());
    }
}

-- 3) PostgreSQL: ai đang giữ khóa / TX treo?
SELECT pid, state, xact_start, wait_event_type, query
FROM pg_stat_activity WHERE state <> 'idle' ORDER BY xact_start;`,
      codeLanguage: "java",
      tags: ["Troubleshooting", "Debug", "AopUtils", "pg_stat_activity", "Checklist", "Logging"],
      difficulty: "medium",
      source: "Spring Framework 6 Docs — Transaction Management & PostgreSQL 16 Docs — Monitoring Database Activity",
    },
  ],
};
