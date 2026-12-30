// ============================================================
// JAVA MEMORY MANAGEMENT — DEEP DIVE
// JVM Memory Model, Stack/Heap, GC, References, Memory Leak, Tuning
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

export const JAVA_MEMORY_TOPIC: KnowledgeTopic = {
  id: "java-memory",
  title: "Quản lý bộ nhớ trong Java (JVM Memory & GC)",
  icon: "🧠",
  color: "#06b6d4",
  description:
    "Runtime Data Areas (Heap, Stack, Metaspace), vòng đời object, Generational GC, G1/ZGC, Reference types, Memory Leak, String Pool, tuning JVM trong Docker/Kubernetes",
  qnas: [
    {
      id: "mem-1",
      question:
        "JVM chia bộ nhớ thành những vùng nào (Runtime Data Areas)? Heap, Stack, Metaspace, PC Register, Native Method Stack khác nhau thế nào?",
      answer:
        "JVM quản lý bộ nhớ thành các vùng:\n\n" +
        "**Dùng chung mọi thread:**\n" +
        "• **Heap**: nơi cấp phát hầu hết object và mảng; được **Garbage Collector** quản lý. Chia Young (Eden + 2 Survivor) và Old (Tenured).\n" +
        "• **Metaspace** (từ Java 8, thay PermGen): metadata của class (tên, method, constant pool). Nằm ở **native memory**, tự mở rộng (giới hạn bằng `-XX:MaxMetaspaceSize`).\n" +
        "• **Code Cache**: mã máy do JIT biên dịch.\n" +
        "• **String Pool**: nằm trong Heap (từ Java 7).\n\n" +
        "**Riêng từng thread:**\n" +
        "• **Java Stack**: mỗi lời gọi method tạo một **stack frame** (biến cục bộ, operand stack, tham chiếu). Biến nguyên thủy cục bộ nằm ở đây; biến tham chiếu ở stack nhưng object được trỏ tới nằm ở Heap. Hết method frame bị pop. Tràn ⇒ `StackOverflowError`.\n" +
        "• **PC Register**: địa chỉ lệnh bytecode đang chạy.\n" +
        "• **Native Method Stack**: cho method native (JNI).\n\n" +
        "**Ngoài JVM-managed:** Direct ByteBuffer, thread stack, native library (đều tính vào RSS của process).",
      code: `public class Demo {
    private int field = 5;                 // nằm trong object trên HEAP

    void run() {
        int local = 10;                    // STACK (frame của run)
        Demo d = new Demo();               // biến d (tham chiếu) ở STACK, object Demo ở HEAP
        String s = "hi";                   // tham chiếu ở stack, literal trong String Pool (heap)
    }                                      // frame bị pop, object Demo thành rác nếu không còn ai trỏ tới
}`,
      codeLanguage: "java",
      tags: ["JVM", "Heap", "Stack", "Metaspace", "Runtime Data Areas"],
      difficulty: "medium",
      source: "JVM Specification SE 21 §2.5 Run-Time Data Areas",
    },
    {
      id: "mem-2",
      question:
        "Garbage Collection hoạt động ra sao? Generational hypothesis, Minor GC, Major/Full GC, GC Roots và thuật toán Mark-Sweep-Compact / Copying?",
      answer:
        "**Ý tưởng:** object không còn được tham chiếu từ **GC Roots** (biến cục bộ trên stack, static field, thread đang chạy, JNI reference) là rác, GC tự thu hồi. Java **không** có `free()` thủ công.\n\n" +
        "**Generational hypothesis:** phần lớn object chết rất sớm ⇒ chia Heap theo tuổi:\n" +
        "• **Young Gen** (Eden + S0 + S1): object mới sinh ở **Eden**. Khi Eden đầy ⇒ **Minor GC**: đánh dấu object còn sống, **sao chép** (Copying) sang Survivor còn trống, tăng tuổi (age). Qua ngưỡng (`-XX:MaxTenuringThreshold`, mặc định tối đa 15) hoặc Survivor không đủ chỗ ⇒ **promote** lên Old.\n" +
        "• **Old Gen**: object sống lâu. Khi đầy ⇒ Major/Mixed/Full GC (đắt hơn, có thể **stop-the-world**).\n\n" +
        "**Thuật toán:** *Mark* (duyệt đồ thị tham chiếu từ roots) → *Sweep* (xóa) → *Compact* (dồn để chống phân mảnh). Young dùng **Copying** (nhanh, tự nén).\n\n" +
        "**Stop-The-World (STW):** mọi thread ứng dụng tạm dừng ở *safepoint* khi GC cần. Mục tiêu các GC hiện đại là giảm thời gian STW.\n\n" +
        "⚠️ `System.gc()` chỉ là gợi ý, không nên gọi.",
      code: `// Quan sát GC (Java 9+ unified logging)
// java -Xms512m -Xmx512m -Xlog:gc*:file=gc.log:time,uptime,level,tags -jar app.jar
//
// Ví dụ dòng log:
// [2.345s][info][gc] GC(12) Pause Young (Normal) (G1 Evacuation Pause) 210M->45M(512M) 8.123ms
//                              ^ loại      ^ trước->sau (tổng heap)      ^ thời gian STW`,
      codeLanguage: "text",
      tags: ["GC", "Generational", "Minor GC", "Full GC", "GC Roots", "Stop-The-World"],
      difficulty: "medium",
      source: "Oracle Java 21 Garbage Collection Tuning Guide",
    },
    {
      id: "mem-3",
      question:
        "So sánh các Garbage Collector: Serial, Parallel, G1, ZGC, Shenandoah — khi nào dùng cái nào?",
      answer:
        "• **Serial GC** (`-XX:+UseSerialGC`): đơn luồng, STW. Hợp app nhỏ, container 1 CPU/<1GB heap.\n" +
        "• **Parallel GC** (`-XX:+UseParallelGC`): nhiều luồng GC, ưu tiên **throughput** (xử lý batch, ít quan tâm độ trễ). Mặc định Java 8.\n" +
        "• **G1 GC** (`-XX:+UseG1GC`, **mặc định từ Java 9**): chia heap thành nhiều **region**, thu gom region nhiều rác nhất trước (Garbage-First), cân bằng throughput và độ trễ; đặt mục tiêu `-XX:MaxGCPauseMillis=200`. Lựa chọn mặc định tốt cho đa số dịch vụ.\n" +
        "• **ZGC** (`-XX:+UseZGC`, production từ Java 15; **Generational ZGC** từ Java 21 qua `-XX:+ZGenerational`): pause **dưới vài ms** bất kể heap (đến hàng TB), thu gom đồng thời bằng colored pointers + load barrier. Hợp low-latency, heap lớn.\n" +
        "• **Shenandoah**: tương tự ZGC (pause thấp, concurrent compaction), có trong nhiều bản OpenJDK.\n" +
        "• **Epsilon**: không thu gom (test hiệu năng).\n\n" +
        "**Chọn nhanh:** mặc định G1 → cần latency thấp/heap lớn thì ZGC → batch cần throughput thì Parallel → container siêu nhỏ thì Serial. Luôn **đo bằng GC log + load test thực tế**.",
      code: `# Ví dụ cấu hình
# Dịch vụ web phổ thông
java -XX:+UseG1GC -XX:MaxGCPauseMillis=200 -Xms2g -Xmx2g -jar app.jar

# Low latency, Java 21
java -XX:+UseZGC -XX:+ZGenerational -Xms8g -Xmx8g -jar app.jar

# Batch xử lý lớn
java -XX:+UseParallelGC -Xmx16g -jar batch.jar`,
      codeLanguage: "text",
      tags: ["G1", "ZGC", "Shenandoah", "Parallel GC", "Serial GC", "Tuning"],
      difficulty: "hard",
      source: "Oracle Java 21 GC Tuning Guide & OpenJDK ZGC Wiki (wiki.openjdk.org/display/zgc)",
    },
    {
      id: "mem-4",
      question:
        "Memory Leak trong Java (có GC vẫn rò rỉ): 8 nguyên nhân phổ biến và cách phát hiện bằng heap dump?",
      answer:
        "Leak trong Java nghĩa là **object không còn dùng nhưng vẫn bị tham chiếu** nên GC không thu hồi. Nguyên nhân hay gặp:\n" +
        "1. **Collection static/cache không giới hạn** (`static Map`, cache tự viết không evict).\n" +
        "2. **Listener/Callback không hủy đăng ký.**\n" +
        "3. **`ThreadLocal` không `remove()`** trong thread pool (thread sống lâu, giữ giá trị).\n" +
        "4. **Inner class / lambda giữ tham chiếu ngầm** tới outer instance.\n" +
        "5. **Resource không đóng** (Connection, Stream, Reader) ⇒ giữ native memory/handle.\n" +
        "6. **ClassLoader leak** (redeploy webapp, Metaspace phình).\n" +
        "7. **Key thiếu `equals/hashCode`** hoặc mutable key trong HashMap ⇒ entry không xóa được.\n" +
        "8. **String.intern / substring cũ, Session lưu dữ liệu quá lớn.**\n\n" +
        "**Phát hiện:** triệu chứng heap sau Full GC vẫn tăng dần (sawtooth đi lên). Dùng:\n" +
        "• `jcmd <pid> GC.heap_dump file.hprof` hoặc `-XX:+HeapDumpOnOutOfMemoryError`.\n" +
        "• **Eclipse MAT**: xem *Leak Suspects*, *Dominator Tree*, *Path to GC Roots*.\n" +
        "• **VisualVM / JFR (Java Flight Recorder)** để theo dõi allocation và object count.",
      code: `// ❌ Leak: static cache không bao giờ xóa
private static final Map<String, byte[]> CACHE = new HashMap<>();

// ✅ Cache có giới hạn + hết hạn
Cache<String, byte[]> cache = Caffeine.newBuilder()
    .maximumSize(10_000)
    .expireAfterWrite(Duration.ofMinutes(10))
    .build();

// ❌ ThreadLocal trong thread pool
// ✅ Luôn dọn:
try {
    CONTEXT.set(ctx);
    handle();
} finally {
    CONTEXT.remove();
}

// jcmd 12345 GC.heap_dump /tmp/heap.hprof
// jcmd 12345 GC.class_histogram | head -20`,
      codeLanguage: "java",
      tags: ["Memory Leak", "ThreadLocal", "Heap Dump", "MAT", "Cache", "JFR"],
      difficulty: "hard",
      source: "Oracle Java Troubleshooting Guide & Eclipse MAT Documentation",
    },
    {
      id: "mem-5",
      question:
        "4 loại Reference trong Java: Strong, Soft, Weak, Phantom — khác nhau thế nào và dùng khi nào?",
      answer:
        "• **Strong** (mặc định `Object o = new Object()`): không bao giờ bị GC khi còn tham chiếu.\n" +
        "• **SoftReference**: GC chỉ thu hồi khi **sắp hết bộ nhớ** ⇒ phù hợp cache nhạy bộ nhớ (ảnh, dữ liệu tính lại được).\n" +
        "• **WeakReference**: bị thu hồi ở **lần GC tiếp theo** khi không còn strong reference. Dùng cho `WeakHashMap` (key weak), canonicalizing mapping, listener registry.\n" +
        "• **PhantomReference**: `get()` luôn trả null; dùng với `ReferenceQueue` để **được thông báo sau khi object bị thu hồi** (dọn tài nguyên native) — thay thế `finalize()`; Java 9+ có **`java.lang.ref.Cleaner`**.\n\n" +
        "Lưu ý: Soft reference khó dự đoán hành vi; thực tế nên dùng thư viện cache (Caffeine) với `maximumSize` thay vì tự dùng SoftReference.",
      code: `WeakReference<Image> ref = new WeakReference<>(loadImage());
Image img = ref.get();               // có thể null sau GC
if (img == null) { img = loadImage(); }

// Dọn tài nguyên native an toàn (Java 9+)
class NativeBuffer implements AutoCloseable {
    private static final Cleaner CLEANER = Cleaner.create();
    private final Cleaner.Cleanable cleanable;
    NativeBuffer(long handle) {
        this.cleanable = CLEANER.register(this, () -> freeNative(handle)); // KHÔNG capture 'this'
    }
    @Override public void close() { cleanable.clean(); }
}`,
      codeLanguage: "java",
      tags: ["SoftReference", "WeakReference", "PhantomReference", "Cleaner", "WeakHashMap"],
      difficulty: "hard",
      source: "Java SE 21 API Docs — java.lang.ref & Cleaner",
    },
    {
      id: "mem-6",
      question:
        "String Pool, intern(), Integer cache, và vì sao so sánh == với String/Integer dễ sai? Chi phí bộ nhớ của object (object header, compressed oops)?",
      answer:
        "• **String Pool**: literal `\"abc\"` được dùng chung trong pool (nằm trong Heap từ Java 7). `new String(\"abc\")` tạo object mới ngoài pool. `intern()` trả tham chiếu trong pool.\n" +
        "• So sánh nội dung dùng **`equals`**, không dùng `==` (so sánh tham chiếu).\n" +
        "• **Integer cache**: `Integer.valueOf` cache -128..127 ⇒ `==` đúng với số nhỏ nhưng sai với số lớn.\n" +
        "• **Kích thước object**: object header ~12 byte (với **compressed oops**, heap < 32GB) hoặc 16 byte; cộng field, căn lề 8 byte. `Integer` ~16 byte so với `int` 4 byte ⇒ `List<Integer>` tốn nhiều hơn `int[]` rất nhiều; cân nhắc mảng nguyên thủy hoặc thư viện primitive collections khi dữ liệu lớn.\n" +
        "• **Java 9+ Compact Strings**: String lưu Latin-1 (1 byte/char) khi có thể ⇒ giảm bộ nhớ.\n" +
        "• **Escape Analysis**: JIT có thể cấp phát object ngắn hạn trên stack/loại bỏ cấp phát (scalar replacement).\n" +
        "• Ghép chuỗi trong vòng lặp dùng `StringBuilder` để tránh tạo nhiều object trung gian.",
      code: `String a = "java";
String b = "java";
String c = new String("java");
System.out.println(a == b);           // true  (cùng pool)
System.out.println(a == c);           // false (c là object mới)
System.out.println(a.equals(c));      // true
System.out.println(a == c.intern());  // true

Integer x = 127, y = 127, p = 1000, q = 1000;
System.out.println(x == y);           // true  (cache)
System.out.println(p == q);           // false (object khác nhau)
System.out.println(p.equals(q));      // true`,
      codeLanguage: "java",
      tags: ["String Pool", "intern", "Integer Cache", "Object Header", "Compressed Oops", "Escape Analysis"],
      difficulty: "medium",
      source: "JLS §3.10.5 & OpenJDK Wiki — CompressedOops & JEP 254 (Compact Strings)",
    },
    {
      id: "mem-7",
      question:
        "Các tham số JVM quan trọng để quản lý bộ nhớ: -Xms, -Xmx, -Xss, Metaspace, MaxRAMPercentage trong Docker/Kubernetes và công thức ước lượng memory limit?",
      answer:
        "• **`-Xms` / `-Xmx`**: heap khởi tạo / tối đa. Production hay đặt bằng nhau để tránh resize.\n" +
        "• **`-Xss`**: kích thước stack mỗi thread (mặc định ~1MB 64-bit). Nhiều thread ⇒ tốn native memory.\n" +
        "• **`-XX:MaxMetaspaceSize`**: giới hạn Metaspace (mặc định không giới hạn).\n" +
        "• **`-XX:MaxDirectMemorySize`**: giới hạn Direct ByteBuffer (Netty hay dùng).\n" +
        "• **Container:** JVM từ Java 10+ **nhận biết cgroup**. Dùng **`-XX:MaxRAMPercentage=75`** thay vì hard-code -Xmx để heap tỉ lệ theo memory limit của container.\n\n" +
        "**Ước lượng RSS** ≈ Heap + Metaspace + Code Cache + (số thread × Xss) + Direct memory + overhead native. Nếu chỉ đặt `-Xmx` bằng 100% memory limit ⇒ process vượt limit ⇒ **OOMKilled** bởi Kubernetes (khác `OutOfMemoryError` của JVM!).\n\n" +
        "**Cờ chẩn đoán hữu ích:** `-XX:+HeapDumpOnOutOfMemoryError`, `-XX:NativeMemoryTracking=summary` (rồi `jcmd <pid> VM.native_memory summary`), `-Xlog:gc*`.",
      code: `# Dockerfile (khuyên dùng)
ENTRYPOINT ["java",
  "-XX:MaxRAMPercentage=75.0",
  "-XX:+UseG1GC",
  "-XX:+HeapDumpOnOutOfMemoryError",
  "-XX:HeapDumpPath=/tmp/heap.hprof",
  "-Xlog:gc*:stdout:time,uptime",
  "-jar","/app/app.jar"]

# Kubernetes: memory limit 1Gi
# Heap ~ 750Mi, còn ~250Mi cho Metaspace, thread stack, direct buffer, native.
resources:
  requests: { memory: "1Gi" }
  limits:   { memory: "1Gi" }`,
      codeLanguage: "yaml",
      tags: ["Xmx", "Xms", "Xss", "MaxRAMPercentage", "Docker", "Kubernetes", "OOMKilled", "NMT"],
      difficulty: "hard",
      source: "Oracle Java 21 JVM Options & JDK Container Awareness Docs",
    },
    {
      id: "mem-8",
      question:
        "Java Memory Model (JMM): visibility, happens-before, volatile, synchronized và vì sao đa luồng cần hiểu bộ nhớ?",
      answer:
        "**Vấn đề:** mỗi CPU core có cache; compiler/CPU có thể **sắp xếp lại lệnh** ⇒ thread này có thể **không thấy** giá trị thread khác vừa ghi (visibility), hoặc thấy theo thứ tự bất ngờ (reordering).\n\n" +
        "**JMM** định nghĩa quan hệ **happens-before** bảo đảm: nếu A happens-before B thì kết quả của A **nhìn thấy được** bởi B. Các quy tắc chính:\n" +
        "• Mở khóa `synchronized` happens-before lần khóa tiếp theo cùng monitor.\n" +
        "• Ghi `volatile` happens-before đọc `volatile` cùng biến (bảo đảm visibility + cấm reorder quanh nó, **không** đảm bảo atomic cho `count++`).\n" +
        "• `Thread.start()` happens-before mọi hành động trong thread đó; mọi hành động trong thread happens-before `join()` trả về.\n" +
        "• Ghi `final` field an toàn sau khi constructor kết thúc (nếu không để `this` thoát ra sớm).\n\n" +
        "**Công cụ:** `volatile` (cờ trạng thái), `synchronized`/`Lock`, `AtomicInteger/LongAdder` (atomic), `ConcurrentHashMap`, immutable object, publication an toàn (`final`, static initializer, holder idiom).",
      code: `class Worker {
    private volatile boolean running = true;     // cờ dừng: cần volatile để thread khác thấy ngay

    void loop() { while (running) { doWork(); } }
    void stop() { running = false; }
}

// volatile KHÔNG làm count++ atomic:
private volatile int count;
void bad() { count++; }                          // read-modify-write, có race

private final AtomicInteger safe = new AtomicInteger();
void good() { safe.incrementAndGet(); }          // atomic`,
      codeLanguage: "java",
      tags: ["JMM", "happens-before", "volatile", "synchronized", "visibility", "Atomic"],
      difficulty: "hard",
      source: "JLS §17.4 Memory Model & Java Concurrency in Practice (Goetz) Ch.3, 16",
    },
    {
      id: "mem-9",
      question:
        "So sánh Heap và Stack trong Java: lưu gì, vòng đời, ai giải phóng, và 'Java truyền tham chiếu hay giá trị'?",
      answer:
        "**Stack (mỗi thread một cái):** chứa các **stack frame**. Mỗi lần gọi method push 1 frame gồm biến cục bộ (nguyên thủy lưu trực tiếp giá trị; tham chiếu lưu địa chỉ), tham số, return address. Method kết thúc ⇒ frame bị pop (LIFO), tự giải phóng tức thì, không cần GC. Rất nhanh, kích thước nhỏ cố định (`-Xss`). Đầy ⇒ `StackOverflowError`.\n\n" +
        "**Heap (dùng chung):** chứa object và mảng (kể cả field của object, nội dung collection, String Pool). Tạo bằng `new`, tồn tại tới khi không còn reachable từ GC Roots rồi **Garbage Collector** thu hồi (không biết trước thời điểm). Lớn, co giãn (`-Xms/-Xmx`). Đầy ⇒ `OutOfMemoryError: Java heap space`. Nhiều thread dùng chung ⇒ cần đồng bộ hóa.\n\n" +
        "**Mối quan hệ:** biến tham chiếu (`Person p`) nằm trên Stack, object (`new Person()`) nằm trên Heap; p chỉ giữ địa chỉ. `Person q = p` chỉ copy địa chỉ ⇒ hai biến cùng trỏ một object.\n\n" +
        "**Pass-by-value:** Java luôn truyền **giá trị**. Với object, giá trị được copy là **địa chỉ**. Do đó sửa `x.age` trong method làm caller thấy thay đổi (cùng object), nhưng gán `x = new Person()` chỉ đổi biến x cục bộ, không ảnh hưởng caller.\n\n" +
        "**Lưu ý:** JIT có thể dùng **Escape Analysis** để cấp phát object không thoát khỏi method ngay trên stack/loại bỏ cấp phát.",
      code: `static void change(Person x) {
    x.age = 30;              // ✅ caller thấy: cùng object trên Heap
    x = new Person("B", 99); // ❌ caller KHÔNG thấy: chỉ đổi biến x (bản copy địa chỉ) trong frame này
}

Person p = new Person("A", 20);   // p (stack) → object #1 (heap)
change(p);
System.out.println(p.age);        // 30
System.out.println(p.name);       // "A"`,
      codeLanguage: "java",
      tags: ["Heap", "Stack", "pass-by-value", "Stack Frame", "Reference", "Escape Analysis"],
      difficulty: "easy",
      source: "JVM Specification SE 21 §2.5 & JLS §8.4.1 (pass by value)",
    },
  ],
};
