// ============================================================
// JAVA EXCEPTION HANDLING — DEEP DIVE
// Hierarchy, Checked vs Unchecked, try/catch/finally,
// try-with-resources, custom exceptions, best practices
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

export const JAVA_EXCEPTION_TOPIC: KnowledgeTopic = {
  id: "java-exceptions",
  title: "Java Exception — Phân loại & Xử lý chi tiết",
  icon: "🚨",
  color: "#ef4444",
  description:
    "Throwable / Error / Exception / RuntimeException, Checked vs Unchecked, try-catch-finally, try-with-resources, Suppressed, Chaining, Custom Exception, Best Practices, Performance & Concurrency",
  qnas: [
    {
      id: "ex-1",
      question:
        "Sơ đồ phân cấp Exception trong Java: Throwable, Error, Exception, RuntimeException khác nhau thế nào?",
      answer:
        "Mọi thứ có thể `throw` đều kế thừa **`java.lang.Throwable`**. Throwable có 2 nhánh chính:\n\n" +
        "• **`Error`** — sự cố nghiêm trọng của JVM/hệ thống, ứng dụng **không nên bắt** (`OutOfMemoryError`, `StackOverflowError`, `NoClassDefFoundError`, `ExceptionInInitializerError`, `VirtualMachineError`).\n" +
        "• **`Exception`** — tình huống ứng dụng **có thể xử lý**. Chia 2 loại:\n" +
        "   – **Checked Exception**: kế thừa `Exception` nhưng **không** kế thừa `RuntimeException` (`IOException`, `SQLException`, `ClassNotFoundException`, `InterruptedException`, `TimeoutException`). **Compiler bắt buộc** phải `try/catch` hoặc khai báo `throws`.\n" +
        "   – **Unchecked Exception**: `RuntimeException` và các lớp con (`NullPointerException`, `IllegalArgumentException`, `IllegalStateException`, `IndexOutOfBoundsException`, `ClassCastException`, `ArithmeticException`, `ConcurrentModificationException`, `UnsupportedOperationException`). Compiler **không** ép xử lý.\n\n" +
        "Lưu ý: `Error` cũng là unchecked (không bị compiler ép), nhưng về ý nghĩa nó khác `RuntimeException`.",
      code: `Throwable
├── Error                       (unchecked — không nên bắt)
│   ├── VirtualMachineError → OutOfMemoryError, StackOverflowError
│   ├── LinkageError        → NoClassDefFoundError, ExceptionInInitializerError
│   └── AssertionError
└── Exception
    ├── IOException (checked) → FileNotFoundException, UncheckedIOException(*)
    ├── SQLException (checked)
    ├── InterruptedException (checked)
    ├── TimeoutException / ExecutionException (checked)
    └── RuntimeException (unchecked)
        ├── NullPointerException
        ├── IllegalArgumentException → NumberFormatException
        ├── IllegalStateException
        ├── IndexOutOfBoundsException → ArrayIndexOutOfBoundsException
        ├── ClassCastException, ArithmeticException
        ├── ConcurrentModificationException
        └── UnsupportedOperationException

(*) UncheckedIOException là RuntimeException bọc IOException`,
      codeLanguage: "text",
      tags: ["Throwable", "Error", "Exception", "RuntimeException", "Hierarchy"],
      difficulty: "easy",
      source: "Java SE 21 API Docs — java.lang.Throwable & JLS §11 Exceptions",
    },
    {
      id: "ex-2",
      question:
        "Checked vs Unchecked Exception: khác nhau, nên dùng loại nào và tranh luận 'Checked Exception có phải ý tưởng tốt?'",
      answer:
        "**Checked:** compiler ép xử lý ⇒ thể hiện *\"lỗi có thể phục hồi, caller cần biết\"* (file không tồn tại, mất kết nối). Làm API rõ ràng nhưng gây **ô nhiễm chữ ký hàm** (`throws` lan truyền), khó dùng với Lambda/Stream (functional interface không khai báo `throws`) và hay dẫn tới `catch (Exception e) {}` nuốt lỗi.\n\n" +
        "**Unchecked:** không ép xử lý ⇒ dùng cho **lỗi lập trình** (bug: null, index sai, tham số sai) hoặc lỗi caller không thể phục hồi cục bộ.\n\n" +
        "**Quy ước thực tế hiện đại:**\n" +
        "• Spring, Hibernate, JPA, Kotlin... đều dùng **unchecked** (Spring dịch `SQLException` → `DataAccessException`).\n" +
        "• Dùng **checked** khi caller *thực sự* có cách xử lý hợp lý và bắt buộc phải cân nhắc (API thư viện công khai, I/O thấp tầng).\n" +
        "• Ranh giới tầng (layer): bắt checked ở tầng thấp, **bọc** thành exception nghiệp vụ unchecked rồi ném lên.\n\n" +
        "⚠️ Với `@Transactional` của Spring: mặc định **chỉ rollback với unchecked** (xem tab @Transactional).",
      code: `// Checked: bắt buộc xử lý
public String readFirstLine(Path p) throws IOException {
    return Files.readAllLines(p).get(0);
}

// Lambda không cho throws checked => phải bọc lại
List<String> lines = paths.stream()
    .map(p -> {
        try { return readFirstLine(p); }
        catch (IOException e) { throw new UncheckedIOException(e); }  // bọc sang unchecked
    })
    .toList();`,
      codeLanguage: "java",
      tags: ["Checked", "Unchecked", "UncheckedIOException", "Lambda", "Design"],
      difficulty: "medium",
      source: "Effective Java (Joshua Bloch) — Items 69–74 & Oracle Java Tutorials — Exceptions",
    },
    {
      id: "ex-3",
      question:
        "try / catch / finally hoạt động thế nào? Thứ tự thực thi, bắt nhiều exception, multi-catch và bẫy `return` trong `finally`?",
      answer:
        "**Luồng:** chạy `try` → nếu có exception, nhảy tới **catch đầu tiên khớp** (kiểm tra theo thứ tự trên xuống) → **`finally` luôn chạy** (trừ khi `System.exit()`, JVM crash/halt, hoặc luồng bị kill).\n\n" +
        "**Quy tắc catch:**\n" +
        "• Đặt **lớp con trước, lớp cha sau**; ngược lại compiler báo lỗi *\"exception has already been caught\"*.\n" +
        "• **Multi-catch** `catch (IOException | SQLException e)`: các kiểu không được có quan hệ cha-con; biến `e` là `final` ngầm định.\n" +
        "• Không `catch (Throwable)`/`catch (Exception)` bừa bãi.\n\n" +
        "**Bẫy `finally`:**\n" +
        "• `return`/`throw` trong `finally` sẽ **ghi đè** giá trị return/exception của `try`/`catch` ⇒ **nuốt lỗi**.\n" +
        "• Giá trị trả về của `try` được **tính trước** khi `finally` chạy (với kiểu nguyên thủy, sửa biến trong `finally` không đổi giá trị đã chốt; với object, sửa nội dung vẫn thấy).\n" +
        "• Exception ném ra trong `finally` che mất exception gốc.",
      code: `static int trap() {
    int x = 1;
    try {
        return x;          // giá trị 1 đã được chốt
    } finally {
        x = 99;            // không ảnh hưởng giá trị trả về (primitive)
    }
}                           // => 1

static int worse() {
    try {
        throw new RuntimeException("lỗi thật");
    } finally {
        return 42;         // ❌ nuốt luôn exception, trả 42
    }
}

static List<String> objectCase() {
    List<String> l = new ArrayList<>();
    try { l.add("a"); return l; }
    finally { l.add("b"); }   // object cùng tham chiếu => caller thấy [a, b]
}

try { risky(); }
catch (FileNotFoundException e) { /* con trước */ }
catch (IOException | SQLException e) { /* multi-catch, cha sau */ }`,
      codeLanguage: "java",
      tags: ["try", "catch", "finally", "multi-catch", "return trap"],
      difficulty: "medium",
      source: "JLS §14.20 The try statement & Oracle Java Tutorials",
    },
    {
      id: "ex-4",
      question:
        "try-with-resources & AutoCloseable: cơ chế đóng tài nguyên, thứ tự close, Suppressed Exception và khác gì try/finally thủ công?",
      answer:
        "Với tài nguyên `implements AutoCloseable` (hoặc `Closeable`) khai báo trong `try (...)`, compiler sinh code tự động gọi `close()` — kể cả khi có exception.\n\n" +
        "• **Thứ tự đóng: ngược** thứ tự khai báo (khai báo sau đóng trước).\n" +
        "• Nếu thân `try` ném exception **A** và `close()` cũng ném **B**: A là **exception chính**, B được gắn vào `A.getSuppressed()` — không bị mất (khác với `finally` thủ công, nơi B che mất A).\n" +
        "• Tài nguyên là biến `final`/effectively final có thể dùng trực tiếp từ Java 9: `try (res)`.\n" +
        "• Nếu khởi tạo tài nguyên thứ 2 lỗi, tài nguyên thứ 1 đã mở vẫn được đóng.\n" +
        "• `close()` nên **idempotent** (gọi nhiều lần không sao).",
      code: `class Res implements AutoCloseable {
    private final String name;
    Res(String name) { this.name = name; System.out.println("open " + name); }
    void use() { throw new IllegalStateException("use failed " + name); }
    @Override public void close() {
        System.out.println("close " + name);
        throw new RuntimeException("close failed " + name);
    }
}

try (Res a = new Res("A"); Res b = new Res("B")) {
    b.use();
} catch (Exception e) {
    System.out.println("main: " + e.getMessage());          // use failed B
    for (Throwable s : e.getSuppressed())
        System.out.println("suppressed: " + s.getMessage()); // close failed B, close failed A
}
// Thứ tự in: open A, open B, close B, close A (ngược)`,
      codeLanguage: "java",
      tags: ["try-with-resources", "AutoCloseable", "Suppressed", "close", "JDBC"],
      difficulty: "medium",
      source: "Java SE 21 Docs — The try-with-resources Statement & AutoCloseable Javadoc",
    },
    {
      id: "ex-5",
      question:
        "Exception Chaining (cause), stack trace, `getMessage` vs `toString`, `fillInStackTrace` và cách log đúng để không mất thông tin?",
      answer:
        "**Chaining:** khi bọc exception, luôn truyền **cause**: `new ServiceException(\"msg\", e)` hoặc `initCause`. Nếu quên, bạn mất stack trace gốc (nguyên nhân thật).\n\n" +
        "• `getMessage()` — chuỗi mô tả. `toString()` = tên lớp + message. `getCause()` — nguyên nhân bên dưới. `getStackTrace()` — mảng `StackTraceElement`. `printStackTrace()` in ra `System.err` (không dùng trong production, hãy dùng logger).\n" +
        "• Stack trace được thu thập ở **constructor** (`fillInStackTrace()`), đây là phần **tốn kém** (duyệt stack). Exception dùng cho điều khiển luồng trong vòng lặp nóng ⇒ chậm; có thể ghi đè `fillInStackTrace` hoặc dùng constructor `(msg, cause, enableSuppression, writableStackTrace=false)` cho exception 'nhẹ'.\n" +
        "• **Log đúng:** `log.error(\"Không xử lý được order {}\", id, e)` (exception là tham số **cuối**) để logger in cả stack trace + cause. Sai: `log.error(e.getMessage())` hoặc `log.error(\"\" + e)` ⇒ mất stack trace.\n" +
        "• **Log một lần:** hoặc log hoặc rethrow, đừng cả hai ở mọi tầng (nhiễu log trùng lặp).",
      code: `try {
    repo.save(order);
} catch (SQLException e) {
    // ✅ giữ cause + context nghiệp vụ
    throw new OrderPersistenceException("Không lưu được order " + order.id(), e);
}

// Tầng trên cùng (global handler) mới log:
log.error("Xử lý request thất bại, orderId={}", orderId, ex);   // ex là tham số CUỐI

// Duyệt chuỗi cause:
Throwable t = ex;
while (t != null) {
    System.out.println(t.getClass().getSimpleName() + ": " + t.getMessage());
    t = t.getCause();
}`,
      codeLanguage: "java",
      tags: ["Cause", "Chaining", "StackTrace", "Logging", "fillInStackTrace"],
      difficulty: "medium",
      source: "Java SE 21 API — Throwable & Effective Java Item 73 (Throw exceptions appropriate to the abstraction)",
    },
    {
      id: "ex-6",
      question:
        "Cách thiết kế Custom Exception chuẩn: kế thừa gì, constructor nào, error code, exception hierarchy theo domain?",
      answer:
        "**Chọn lớp cha:** nghiệp vụ không ép caller xử lý ⇒ `extends RuntimeException`; lỗi caller *phải* xử lý ⇒ `extends Exception`.\n\n" +
        "**Constructor chuẩn:** `(String message)`, `(String message, Throwable cause)` (tuỳ chọn thêm `(Throwable cause)`).\n\n" +
        "**Mang dữ liệu ngữ cảnh** thay vì chỉ message: `errorCode`, `orderId`, `httpStatus`... (field `final`). Exception **nên immutable** và **Serializable** an toàn (field serialize được).\n\n" +
        "**Tổ chức theo domain:** một base `AppException` (có `ErrorCode`) ⇒ các lớp con `NotFoundException`, `ConflictException`, `ValidationException`, `ExternalServiceException`. Ở tầng web, `@RestControllerAdvice` ánh xạ sang HTTP status + body JSON thống nhất.\n\n" +
        "**Tránh:** exception quá chi tiết (1 lỗi 1 class), message chứa dữ liệu nhạy cảm (mật khẩu, token), dùng exception cho luồng bình thường.",
      code: `public enum ErrorCode { ORDER_NOT_FOUND, STOCK_INSUFFICIENT, PAYMENT_DECLINED }

public class AppException extends RuntimeException {
    private final ErrorCode code;
    public AppException(ErrorCode code, String message) { super(message); this.code = code; }
    public AppException(ErrorCode code, String message, Throwable cause) { super(message, cause); this.code = code; }
    public ErrorCode code() { return code; }
}

public class NotFoundException extends AppException {
    public NotFoundException(ErrorCode code, String what, Object id) {
        super(code, what + " không tồn tại: " + id);
    }
}

@RestControllerAdvice
class GlobalExceptionHandler {
    @ExceptionHandler(NotFoundException.class)
    ResponseEntity<ApiError> notFound(NotFoundException e) {
        return ResponseEntity.status(404).body(new ApiError(e.code().name(), e.getMessage()));
    }
    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> fallback(Exception e) {
        log.error("Unhandled", e);                          // log đầy đủ stack trace nội bộ
        return ResponseEntity.status(500).body(new ApiError("INTERNAL_ERROR", "Lỗi hệ thống"));
    }
}`,
      codeLanguage: "java",
      tags: ["Custom Exception", "ErrorCode", "RestControllerAdvice", "Design", "Hierarchy"],
      difficulty: "medium",
      source: "Effective Java Item 75 & Spring Framework Docs — @ExceptionHandler / @ControllerAdvice",
    },
    {
      id: "ex-7",
      question:
        "Quy tắc override với `throws`: method override được ném exception nào? Và `final`/`finally`/`finalize` khác nhau?",
      answer:
        "**Override & throws (checked):** method con **không được** khai báo checked exception *rộng hơn* hoặc *mới* so với method cha. Được phép: không khai báo, khai báo lớp con của exception cha, hoặc bất kỳ **unchecked**. Lý do: caller dùng kiểu cha chỉ chuẩn bị cho những exception cha công bố (Liskov Substitution).\n\n" +
        "**Constructor** có thể khai báo `throws` bất kỳ; constructor lớp con phải khai báo (ít nhất) các checked mà constructor cha ném ra.\n\n" +
        "**`final` vs `finally` vs `finalize`:**\n" +
        "• `final` — từ khoá (biến/method/class không đổi).\n" +
        "• `finally` — khối luôn chạy sau try/catch.\n" +
        "• `finalize()` — hook của GC, **deprecated for removal** từ Java 18 (JEP 421), không đáng tin ⇒ dùng `try-with-resources` / `Cleaner`.",
      code: `class Parent {
    void read() throws IOException { }
}
class Child extends Parent {
    @Override void read() throws FileNotFoundException { }   // ✅ hẹp hơn (con của IOException)
}
class Bad extends Parent {
    // @Override void read() throws Exception { }            // ❌ rộng hơn => lỗi compile
    @Override void read() { throw new IllegalStateException(); } // ✅ unchecked luôn được
}`,
      codeLanguage: "java",
      tags: ["Override", "throws", "final", "finally", "finalize", "Liskov"],
      difficulty: "medium",
      source: "JLS §8.4.8.3 Requirements in Overriding and Hiding & JEP 421",
    },
    {
      id: "ex-8",
      question:
        "Exception trong đa luồng: xử lý khi chạy `Thread`, `ExecutorService.submit()` vs `execute()`, `CompletableFuture`, `InterruptedException` đúng cách?",
      answer:
        "• **Thread thường:** exception không bắt được ở thread khác; dùng `Thread.setUncaughtExceptionHandler` hoặc `Thread.setDefaultUncaughtExceptionHandler`. Exception không bắt thì chỉ kết thúc thread đó.\n" +
        "• **`ExecutorService.execute(Runnable)`:** exception đi tới UncaughtExceptionHandler (thread của pool có thể chết rồi được thay thế).\n" +
        "• **`submit(...)`:** exception bị **nuốt vào `Future`**; chỉ xuất hiện khi gọi `future.get()` dưới dạng **`ExecutionException`** (cause là exception thật). Nếu không `get()`, lỗi **biến mất âm thầm** ⇒ bẫy rất hay gặp!\n" +
        "• **`CompletableFuture`:** dùng `exceptionally`, `handle`, `whenComplete`; exception được bọc trong `CompletionException`. Không xử lý ⇒ bị nuốt.\n" +
        "• **`InterruptedException`:** KHÔNG được nuốt. Hoặc ném tiếp, hoặc **khôi phục cờ ngắt**: `Thread.currentThread().interrupt()`. Quên khôi phục khiến code phía trên không biết thread đã bị yêu cầu dừng.\n" +
        "• **Spring `@Async` void:** dùng `AsyncUncaughtExceptionHandler`; trả `CompletableFuture` thì exception nằm trong future.",
      code: `ExecutorService pool = Executors.newFixedThreadPool(4);

Future<Integer> f = pool.submit(() -> { throw new IllegalStateException("boom"); });
// Nếu không gọi get(), lỗi 'mất tích'
try {
    f.get();
} catch (ExecutionException ee) {
    System.out.println("cause = " + ee.getCause());     // IllegalStateException: boom
} catch (InterruptedException ie) {
    Thread.currentThread().interrupt();                  // ✅ khôi phục cờ ngắt, rồi thoát
    return;
}

CompletableFuture.supplyAsync(() -> compute())
    .exceptionally(ex -> { log.error("fail", ex); return -1; })
    .thenAccept(v -> System.out.println(v));`,
      codeLanguage: "java",
      tags: ["Concurrency", "ExecutionException", "InterruptedException", "CompletableFuture", "UncaughtExceptionHandler"],
      difficulty: "hard",
      source: "Java Concurrency in Practice (Goetz) Ch.7 & Java SE 21 Docs — ExecutorService / CompletableFuture",
    },
    {
      id: "ex-9",
      question:
        "Các exception và Error hay gặp nhất (NPE, ClassCast, ConcurrentModification, OOM, StackOverflow...): nguyên nhân & cách xử lý?",
      answer:
        "• **`NullPointerException`**: dùng giá trị null. Từ Java 14+ có *Helpful NPE messages* (nói rõ biến nào null). Phòng: `Objects.requireNonNull`, `Optional` cho giá trị trả về, validate đầu vào, `@NonNull`.\n" +
        "• **`ClassCastException`**: ép kiểu sai ⇒ kiểm `instanceof`/pattern matching (Java 16+).\n" +
        "• **`ConcurrentModificationException`**: sửa collection khi đang duyệt (fail-fast). Dùng `Iterator.remove()`, `removeIf`, hoặc collection đồng thời (`CopyOnWriteArrayList`, `ConcurrentHashMap`).\n" +
        "• **`IndexOutOfBounds` / `NumberFormatException` / `ArithmeticException (/ by zero)`**: kiểm tra biên/parse an toàn.\n" +
        "• **`UnsupportedOperationException`**: sửa `List.of()`/`Arrays.asList` (kích thước cố định) / `Collections.unmodifiable*`.\n" +
        "• **`StackOverflowError`**: đệ quy vô hạn/quá sâu ⇒ thêm điều kiện dừng, chuyển lặp, hoặc tăng `-Xss` (hạn chế).\n" +
        "• **`OutOfMemoryError`**: Java heap space / Metaspace / GC overhead limit / unable to create native thread ⇒ phân tích heap dump (`-XX:+HeapDumpOnOutOfMemoryError`), tìm leak, tune `-Xmx`.\n" +
        "• **`NoClassDefFoundError` vs `ClassNotFoundException`**: lớp có lúc compile nhưng thiếu lúc chạy (Error) vs nạp động bằng tên không thấy (checked Exception).\n" +
        "• **`ExceptionInInitializerError`**: lỗi trong `static {}` ⇒ lần sau truy cập lớp là `NoClassDefFoundError`.",
      code: `// ConcurrentModificationException
List<Integer> nums = new ArrayList<>(List.of(1, 2, 3, 4));
// for (Integer n : nums) if (n % 2 == 0) nums.remove(n);   // ❌ CME
nums.removeIf(n -> n % 2 == 0);                              // ✅

// Helpful NPE (Java 14+): "Cannot invoke \\"String.length()\\" because \\"user.name\\" is null"
Objects.requireNonNull(user, "user must not be null");

// Pattern matching thay ép kiểu mù
if (obj instanceof String s && !s.isBlank()) { System.out.println(s.strip()); }

// Dump heap khi OOM:
// java -Xmx512m -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/tmp/dump.hprof -jar app.jar`,
      codeLanguage: "java",
      tags: ["NullPointerException", "OutOfMemoryError", "StackOverflowError", "ConcurrentModificationException", "ClassCastException"],
      difficulty: "medium",
      source: "Java SE 21 API Docs & JEP 358 (Helpful NullPointerExceptions)",
    },
    {
      id: "ex-10",
      question:
        "Best Practices & Anti-patterns khi xử lý Exception trong Java (và chi phí hiệu năng của exception)?",
      answer:
        "**Nên:**\n" +
        "1. **Fail fast:** validate tham số đầu vào, ném `IllegalArgumentException`/`NullPointerException` sớm với message rõ.\n" +
        "2. **Bắt cụ thể**, không `catch (Exception)`/`Throwable` trừ ở biên hệ thống (global handler, thread top-level).\n" +
        "3. **Giữ cause** khi bọc; message mô tả *việc đang làm + dữ liệu ngữ cảnh* (không lộ bí mật).\n" +
        "4. **Dùng try-with-resources** cho mọi tài nguyên.\n" +
        "5. **Log ở 1 nơi** (biên), tránh log-and-rethrow ở mọi tầng.\n" +
        "6. **Phân loại** lỗi: lỗi nghiệp vụ (4xx) vs lỗi hệ thống (5xx) vs lỗi tạm thời (retry).\n" +
        "7. Tài liệu hoá bằng `@throws` Javadoc.\n\n" +
        "**Không nên (Anti-patterns):**\n" +
        "• **Swallowing:** `catch (Exception e) {}` rỗng.\n" +
        "• **Dùng exception điều khiển luồng** (`NumberFormatException` để kiểm tra chuỗi là số trong vòng lặp lớn).\n" +
        "• **`return` trong `finally`**, **`printStackTrace()`** ở production.\n" +
        "• Trả `null`/mã lỗi `-1` thay vì ném/Optional; ném `Exception`/`RuntimeException` trần không có ý nghĩa.\n" +
        "• Log message exception nhưng bỏ stack trace.\n\n" +
        "**Hiệu năng:** tạo exception tốn kém chủ yếu do **thu thập stack trace** (~micro giây, tăng theo độ sâu stack). Đường đi bình thường (không ném) gần như **zero-cost**. Đừng ném exception ở hot path mà có thể kiểm tra điều kiện trước.",
      code: `// ❌ Anti-pattern
try { process(); } catch (Exception e) { }            // nuốt lỗi
try { return parse(s); } catch (Exception e) { return null; } // che giấu bug, trả null

// ✅ Rõ ràng, giữ nguyên nhân, bắt cụ thể
public Invoice load(String id) {
    Objects.requireNonNull(id, "id");
    try (var in = storage.open(id)) {
        return mapper.readValue(in, Invoice.class);
    } catch (JsonProcessingException e) {
        throw new InvalidInvoiceException("Dữ liệu invoice " + id + " không hợp lệ", e);
    } catch (IOException e) {
        throw new StorageException("Không đọc được invoice " + id, e);
    }
}

// ✅ Kiểm tra điều kiện thay vì dùng exception làm luồng
if (!s.isBlank() && s.chars().allMatch(Character::isDigit)) { int v = Integer.parseInt(s); }`,
      codeLanguage: "java",
      tags: ["Best Practices", "Anti-patterns", "Swallow Exception", "Performance", "Fail Fast"],
      difficulty: "medium",
      source: "Effective Java (Items 69–77) & Oracle Java Tutorials — Exceptions",
    },
  ],
};
