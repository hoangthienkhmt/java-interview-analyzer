"use client";

import { useState } from "react";

type SubTab = "areas" | "heap-stack" | "gc-sim" | "collectors" | "leaks" | "tuning" | "quiz";

interface Area {
  id: string;
  title: string;
  scope: "Dùng chung" | "Mỗi thread";
  stores: string;
  managedBy: string;
  error: string;
  flag: string;
  note: string;
}

const AREAS: Area[] = [
  {
    id: "heap",
    title: "Heap",
    scope: "Dùng chung",
    stores: "Hầu hết object, mảng, String Pool. Chia Young (Eden, S0, S1) và Old.",
    managedBy: "Garbage Collector",
    error: "OutOfMemoryError: Java heap space",
    flag: "-Xms, -Xmx, -XX:NewRatio, -XX:SurvivorRatio",
    note: "Vùng bạn tác động nhiều nhất khi tuning. Object lớn có thể vào thẳng Old (G1: humongous region).",
  },
  {
    id: "stack",
    title: "Java Stack",
    scope: "Mỗi thread",
    stores: "Stack frame: biến cục bộ nguyên thủy, tham chiếu, operand stack, return address.",
    managedBy: "Tự động theo lời gọi method (push/pop)",
    error: "StackOverflowError (hoặc OOM: unable to create native thread)",
    flag: "-Xss",
    note: "Nhanh vì cấp phát/giải phóng theo LIFO, không cần GC. Object trỏ từ stack vẫn nằm trên Heap.",
  },
  {
    id: "metaspace",
    title: "Metaspace",
    scope: "Dùng chung",
    stores: "Metadata của class: tên, method, field, constant pool, annotation.",
    managedBy: "Native memory; thu hồi khi ClassLoader bị GC",
    error: "OutOfMemoryError: Metaspace",
    flag: "-XX:MaxMetaspaceSize, -XX:MetaspaceSize",
    note: "Thay PermGen từ Java 8. Rò rỉ ClassLoader (redeploy, sinh class động bằng CGLIB/proxy) làm phình Metaspace.",
  },
  {
    id: "pc",
    title: "PC Register",
    scope: "Mỗi thread",
    stores: "Địa chỉ lệnh bytecode đang thực thi của thread.",
    managedBy: "JVM",
    error: "Không có",
    flag: "—",
    note: "Cho phép chuyển ngữ cảnh giữa các thread và tiếp tục đúng lệnh.",
  },
  {
    id: "native",
    title: "Native Method Stack",
    scope: "Mỗi thread",
    stores: "Stack cho method native (JNI/C/C++).",
    managedBy: "JVM / hệ điều hành",
    error: "StackOverflowError / OOM native",
    flag: "-Xss (phụ thuộc cài đặt)",
    note: "Ứng dụng thông thường ít chạm tới.",
  },
  {
    id: "codecache",
    title: "Code Cache",
    scope: "Dùng chung",
    stores: "Mã máy do JIT (C1/C2) biên dịch từ bytecode nóng.",
    managedBy: "JVM",
    error: "CodeCache is full (cảnh báo, hiệu năng giảm)",
    flag: "-XX:ReservedCodeCacheSize",
    note: "Ứng dụng lớn có thể cần tăng; theo dõi bằng NMT.",
  },
  {
    id: "direct",
    title: "Direct Memory",
    scope: "Dùng chung",
    stores: "ByteBuffer.allocateDirect, Netty, NIO (ngoài heap).",
    managedBy: "Cleaner / giải phóng khi ByteBuffer bị GC",
    error: "OutOfMemoryError: Direct buffer memory",
    flag: "-XX:MaxDirectMemorySize",
    note: "Không tính vào -Xmx nhưng tính vào RSS của process (dễ gây OOMKilled trong container).",
  },
];

interface Obj {
  id: number;
  live: boolean;
  age: number;
}

const EDEN_CAP = 8;
const TENURE = 3;

interface Collector {
  name: string;
  flag: string;
  goal: string;
  pause: string;
  heap: string;
  when: string;
}

const COLLECTORS: Collector[] = [
  { name: "Serial", flag: "-XX:+UseSerialGC", goal: "Đơn giản, ít overhead", pause: "STW dài khi heap lớn", heap: "Nhỏ (dưới vài trăm MB)", when: "App nhỏ, container 1 CPU, công cụ CLI" },
  { name: "Parallel", flag: "-XX:+UseParallelGC", goal: "Throughput tối đa", pause: "STW nhiều luồng, có thể dài", heap: "Trung bình tới lớn", when: "Batch job, xử lý dữ liệu không nhạy độ trễ" },
  { name: "G1 (mặc định Java 9+)", flag: "-XX:+UseG1GC", goal: "Cân bằng throughput và độ trễ", pause: "Mục tiêu 200ms (MaxGCPauseMillis)", heap: "Vài GB tới hàng chục GB", when: "Hầu hết dịch vụ web/microservice" },
  { name: "ZGC", flag: "-XX:+UseZGC (+ZGenerational Java 21)", goal: "Độ trễ cực thấp", pause: "Dưới vài ms, gần như độc lập kích thước heap", heap: "Hàng GB tới TB", when: "Hệ thống low-latency, heap lớn" },
  { name: "Shenandoah", flag: "-XX:+UseShenandoahGC", goal: "Pause thấp, nén đồng thời", pause: "Rất thấp", heap: "Trung bình tới lớn", when: "OpenJDK/Red Hat build cần latency thấp" },
];

interface Leak {
  title: string;
  why: string;
  bad: string;
  good: string;
}

const LEAKS: Leak[] = [
  {
    title: "Static collection / cache không giới hạn",
    why: "Static field là GC Root, object trong Map không bao giờ được thu hồi.",
    bad: "private static final Map<String, Object> CACHE = new HashMap<>();",
    good: "Caffeine.newBuilder().maximumSize(10_000).expireAfterWrite(Duration.ofMinutes(10)).build();",
  },
  {
    title: "ThreadLocal không remove() trong thread pool",
    why: "Thread của pool sống lâu nên giá trị ThreadLocal bị giữ mãi (và giữ ClassLoader).",
    bad: "CTX.set(ctx); handle();   // quên remove",
    good: "try { CTX.set(ctx); handle(); } finally { CTX.remove(); }",
  },
  {
    title: "Listener / callback không hủy đăng ký",
    why: "Nguồn sự kiện giữ strong reference tới listener.",
    bad: "bus.register(this);   // không bao giờ unregister",
    good: "bus.unregister(this) khi đóng; hoặc dùng WeakReference/weak listener.",
  },
  {
    title: "Resource không đóng",
    why: "Connection/Stream/Reader giữ handle và native memory.",
    bad: "Connection c = ds.getConnection(); ... // quên close",
    good: "try (Connection c = ds.getConnection()) { ... }",
  },
  {
    title: "Inner class / lambda giữ outer instance",
    why: "Inner class không static giữ tham chiếu ngầm tới outer.",
    bad: "class Outer { class Task implements Runnable { ... } }   // task dài hạn giữ Outer",
    good: "Dùng static nested class hoặc lambda không capture this.",
  },
  {
    title: "Key HashMap mutable / thiếu equals-hashCode",
    why: "Thay đổi key sau khi put làm không tìm/xóa được entry.",
    bad: "map.put(list, v); list.add(x);   // hashCode đổi",
    good: "Dùng key bất biến (String, record, List.copyOf).",
  },
];

interface QuizQ {
  id: string;
  q: string;
  options: string[];
  correct: number;
  why: string;
}

const QUIZ: QuizQ[] = [
  {
    id: "m1",
    q: "Object được tạo bằng new nằm ở đâu?",
    options: ["Stack", "Heap", "Metaspace", "PC Register"],
    correct: 1,
    why: "Object và mảng cấp phát trên Heap (JIT có thể tối ưu bằng escape analysis, nhưng về mô hình là Heap).",
  },
  {
    id: "m2",
    q: "Từ Java 8, nơi lưu metadata của class là gì?",
    options: ["PermGen", "Metaspace (native memory)", "Young Gen", "Stack"],
    correct: 1,
    why: "PermGen đã bị loại bỏ; Metaspace nằm ở native memory và tự mở rộng.",
  },
  {
    id: "m3",
    q: "Object mới sinh ra thường nằm ở vùng nào của Heap?",
    options: ["Old Gen", "Eden", "Survivor To", "Metaspace"],
    correct: 1,
    why: "Object mới sinh ở Eden; sống sót qua Minor GC mới được chuyển qua Survivor rồi Old.",
  },
  {
    id: "m4",
    q: "Vì sao có GC mà vẫn memory leak?",
    options: [
      "GC không hoạt động trên Heap",
      "Object không còn dùng nhưng vẫn còn tham chiếu từ GC Root nên không bị thu hồi",
      "Do JIT",
      "Do Metaspace",
    ],
    correct: 1,
    why: "GC chỉ thu hồi object không còn reachable. Static cache, ThreadLocal, listener... giữ reachable ngoài ý muốn.",
  },
  {
    id: "m5",
    q: "Pod Kubernetes bị OOMKilled nhưng log không có OutOfMemoryError. Nguyên nhân hay gặp nhất?",
    options: [
      "Lỗi code NullPointerException",
      "Tổng bộ nhớ process (heap + metaspace + thread stack + direct + native) vượt memory limit của container",
      "GC chạy quá nhiều",
      "Do TLS",
    ],
    correct: 1,
    why: "OOMKilled do kernel/cgroup khi RSS vượt limit. Đặt MaxRAMPercentage (ví dụ 75) để chừa chỗ cho phần ngoài heap.",
  },
  {
    id: "m6",
    q: "Biến volatile int count; thực hiện count++ từ nhiều thread. Kết quả?",
    options: ["An toàn tuyệt đối", "Vẫn có race condition vì count++ không atomic", "Luôn ném exception", "Chậm nhưng đúng"],
    correct: 1,
    why: "volatile đảm bảo visibility, không đảm bảo atomic cho read-modify-write. Dùng AtomicInteger/LongAdder hoặc synchronized.",
  },
  {
    id: "m7",
    q: "WeakReference khác SoftReference ở điểm nào?",
    options: [
      "Không khác",
      "Weak bị thu hồi ở lần GC kế tiếp khi không còn strong ref; Soft chỉ bị thu hồi khi sắp thiếu bộ nhớ",
      "Soft thu hồi sớm hơn Weak",
      "Weak chỉ dùng cho String",
    ],
    correct: 1,
    why: "Weak dùng cho map/canonicalizing; Soft cho cache nhạy bộ nhớ (thực tế nên dùng Caffeine).",
  },
  {
    id: "m8",
    q: "Trình thu gom nào là mặc định từ Java 9 trở đi?",
    options: ["Parallel GC", "Serial GC", "G1 GC", "ZGC"],
    correct: 2,
    why: "G1 là mặc định từ Java 9 (ngoại trừ môi trường rất nhỏ chọn Serial).",
  },
];

interface Props {
  onOpenDeepDiveQnA: () => void;
}

interface HsVar {
  name: string;
  val: string;
  ref?: string; // id object trên heap nếu là tham chiếu
}
interface HsFrame {
  method: string;
  vars: HsVar[];
}
interface HsObj {
  id: string;
  cls: string;
  fields: string;
}
interface HsStep {
  line: number;
  title: string;
  detail: string;
  stack: HsFrame[]; // phần tử cuối là frame trên cùng (đang chạy)
  stackB?: HsFrame[]; // dùng cho kịch bản đa luồng (Thread 2)
  heap: HsObj[];
  garbage?: string[];
}

const HS_CODE: string[] = [
  "public class Main {",
  "  public static void main(String[] args) {",
  "    int a = 5;",
  "    Person p = new Person(\"An\", 20);",
  "    Person q = p;",
  "    changeAge(q);",
  "    q = null;",
  "  }",
  "  static void changeAge(Person x) {",
  "    x.age = 30;",
  "    int y = 1;",
  "  }",
  "}",
];

const HS_STEPS: HsStep[] = [
  {
    line: 1,
    title: "JVM gọi main: tạo stack frame đầu tiên",
    detail: "Mỗi lần gọi method, JVM push một stack frame lên Stack của thread hiện tại. Frame chứa biến cục bộ và tham số của method đó. Heap chưa có object nào của chương trình.",
    stack: [{ method: "main", vars: [{ name: "args", val: "String[0] (tham chiếu)" }] }],
    heap: [],
  },
  {
    line: 2,
    title: "int a = 5: biến nguyên thủy nằm thẳng trong frame",
    detail: "Kiểu nguyên thủy (int, long, double, boolean...) lưu GIÁ TRỊ ngay trong stack frame. Không cần cấp phát trên Heap và không cần GC.",
    stack: [{ method: "main", vars: [{ name: "args", val: "String[0]" }, { name: "a", val: "5" }] }],
    heap: [],
  },
  {
    line: 3,
    title: "new Person(...): object nằm trên Heap, p chỉ giữ địa chỉ",
    detail: "Toán tử new cấp phát object trên Heap (vùng Eden). Biến p trong stack chỉ là một tham chiếu (địa chỉ) trỏ tới object đó. Chuỗi \"An\" là literal nằm trong String Pool (cũng thuộc Heap).",
    stack: [{ method: "main", vars: [{ name: "args", val: "String[0]" }, { name: "a", val: "5" }, { name: "p", val: "→ #1", ref: "#1" }] }],
    heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 20" }],
  },
  {
    line: 4,
    title: "Person q = p: sao chép THAM CHIẾU, không sao chép object",
    detail: "Gán biến tham chiếu chỉ copy địa chỉ. p và q cùng trỏ tới MỘT object #1. Heap vẫn chỉ có một Person.",
    stack: [{ method: "main", vars: [{ name: "args", val: "String[0]" }, { name: "a", val: "5" }, { name: "p", val: "→ #1", ref: "#1" }, { name: "q", val: "→ #1", ref: "#1" }] }],
    heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 20" }],
  },
  {
    line: 8,
    title: "Gọi changeAge(q): push frame mới, tham số truyền theo giá trị",
    detail: "Java luôn pass-by-value. Với object, giá trị được copy là THAM CHIẾU. Frame changeAge có biến x trỏ cùng object #1. Frame main vẫn còn bên dưới, đang chờ.",
    stack: [
      { method: "main", vars: [{ name: "a", val: "5" }, { name: "p", val: "→ #1", ref: "#1" }, { name: "q", val: "→ #1", ref: "#1" }] },
      { method: "changeAge", vars: [{ name: "x", val: "→ #1", ref: "#1" }] },
    ],
    heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 20" }],
  },
  {
    line: 9,
    title: "x.age = 30: sửa object qua tham chiếu, ảnh hưởng mọi nơi trỏ tới",
    detail: "Đi theo tham chiếu x tới Heap và sửa field của object #1. Vì p, q, x cùng trỏ #1 nên main cũng thấy age = 30 khi quay lại.",
    stack: [
      { method: "main", vars: [{ name: "a", val: "5" }, { name: "p", val: "→ #1", ref: "#1" }, { name: "q", val: "→ #1", ref: "#1" }] },
      { method: "changeAge", vars: [{ name: "x", val: "→ #1", ref: "#1" }] },
    ],
    heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 30" }],
  },
  {
    line: 10,
    title: "int y = 1: biến cục bộ mới trong frame hiện tại",
    detail: "y chỉ tồn tại trong frame của changeAge. Không thuộc về main và không dùng chung giữa các thread.",
    stack: [
      { method: "main", vars: [{ name: "a", val: "5" }, { name: "p", val: "→ #1", ref: "#1" }, { name: "q", val: "→ #1", ref: "#1" }] },
      { method: "changeAge", vars: [{ name: "x", val: "→ #1", ref: "#1" }, { name: "y", val: "1" }] },
    ],
    heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 30" }],
  },
  {
    line: 11,
    title: "changeAge kết thúc: pop frame, x và y biến mất, object vẫn còn",
    detail: "Stack giải phóng tức thì theo LIFO khi method kết thúc (không cần GC). Object trên Heap KHÔNG bị xóa vì p và q vẫn trỏ tới nó.",
    stack: [{ method: "main", vars: [{ name: "a", val: "5" }, { name: "p", val: "→ #1", ref: "#1" }, { name: "q", val: "→ #1", ref: "#1" }] }],
    heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 30" }],
  },
  {
    line: 6,
    title: "q = null: bỏ một tham chiếu, object vẫn sống vì p còn trỏ",
    detail: "Object chỉ bị GC khi KHÔNG CÒN tham chiếu nào tới nó từ GC Roots. Ở đây p vẫn giữ #1 nên chưa phải rác.",
    stack: [{ method: "main", vars: [{ name: "a", val: "5" }, { name: "p", val: "→ #1", ref: "#1" }, { name: "q", val: "null" }] }],
    heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 30" }],
  },
  {
    line: 7,
    title: "main kết thúc: pop frame, object #1 thành rác",
    detail: "Frame main bị pop nên p biến mất. Không còn tham chiếu nào từ GC Roots tới #1 nên nó đủ điều kiện để Garbage Collector thu hồi ở lần GC sau (không phải ngay lập tức).",
    stack: [],
    heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 30" }],
    garbage: ["#1"],
  },
];

interface HsCompareRow {
  criterion: string;
  stack: string;
  heap: string;
}

const HS_COMPARE: HsCompareRow[] = [
  { criterion: "Lưu cái gì", stack: "Biến cục bộ nguyên thủy, tham số, tham chiếu (địa chỉ), return address", heap: "Object, mảng, nội dung của collection, String Pool" },
  { criterion: "Phạm vi", stack: "Riêng từng thread (không chia sẻ)", heap: "Dùng chung cho mọi thread" },
  { criterion: "Vòng đời", stack: "Theo lời gọi method: push khi gọi, pop khi return", heap: "Từ lúc new tới khi GC thấy không còn reachable" },
  { criterion: "Ai giải phóng", stack: "Tự động và tức thì (LIFO), không cần GC", heap: "Garbage Collector (chạy lúc nào do JVM quyết định)" },
  { criterion: "Tốc độ cấp phát", stack: "Rất nhanh (chỉ dời con trỏ stack)", heap: "Chậm hơn (tìm vùng trống, có thể cần GC)" },
  { criterion: "Kích thước mặc định", stack: "Nhỏ, cố định (khoảng 512KB-1MB/thread, -Xss)", heap: "Lớn, co giãn (-Xms, -Xmx)" },
  { criterion: "Lỗi khi đầy", stack: "StackOverflowError", heap: "OutOfMemoryError: Java heap space" },
  { criterion: "An toàn đa luồng", stack: "Mặc định an toàn vì mỗi thread một stack", heap: "Cần đồng bộ hóa khi nhiều thread cùng sửa" },
  { criterion: "Phân mảnh", stack: "Không", heap: "Có thể; GC dồn (compact) để giảm" },
  { criterion: "Truy cập", stack: "Trực tiếp theo vị trí biến trong frame", heap: "Gián tiếp qua tham chiếu" },
];

interface HsScenario {
  id: string;
  label: string;
  code: string[];
  steps: HsStep[];
}

const HS_SCENARIOS: HsScenario[] = [
  {
    id: "basic",
    label: "1. Cơ bản: new, gán & sửa field",
    code: HS_CODE,
    steps: HS_STEPS,
  },
  {
    id: "pass-by-value",
    label: "2. Bẫy Pass-by-value (gán lại tham số)",
    code: [
      "void main() {",
      "  Person p = new Person(\"An\", 20);",
      "  reassign(p);",
      "  System.out.println(p.name); // Vẫn là \"An\"!",
      "}",
      "void reassign(Person x) {",
      "  x = new Person(\"Bình\", 99);",
      "}",
    ],
    steps: [
      {
        line: 1,
        title: "Tạo object #1 trên Heap, biến p (Stack) giữ địa chỉ #1",
        detail: "p trỏ tới Person(\"An\", 20) trên Heap.",
        stack: [{ method: "main", vars: [{ name: "p", val: "→ #1", ref: "#1" }] }],
        heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 20" }],
      },
      {
        line: 5,
        title: "Gọi reassign(p): copy giá trị địa chỉ #1 sang biến cục bộ x",
        detail: "Java truyền theo GIÁ TRỊ (pass-by-value): x là bản sao của địa chỉ #1 nằm trong frame mới.",
        stack: [
          { method: "main", vars: [{ name: "p", val: "→ #1", ref: "#1" }] },
          { method: "reassign", vars: [{ name: "x", val: "→ #1", ref: "#1" }] },
        ],
        heap: [{ id: "#1", cls: "Person", fields: "name = \"An\", age = 20" }],
      },
      {
        line: 6,
        title: "x = new Person(\"Bình\", 99): chỉ đổi mũi tên của x sang #2!",
        detail: "Object #2 được tạo trên Heap. Biến x đổi sang trỏ #2, nhưng biến p ở frame main KHÔNG HỀ BỊ ĐỤNG CHẠM (vẫn trỏ #1)!",
        stack: [
          { method: "main", vars: [{ name: "p", val: "→ #1", ref: "#1" }] },
          { method: "reassign", vars: [{ name: "x", val: "→ #2", ref: "#2" }] },
        ],
        heap: [
          { id: "#1", cls: "Person", fields: "name = \"An\", age = 20" },
          { id: "#2", cls: "Person", fields: "name = \"Bình\", age = 99" },
        ],
      },
      {
        line: 3,
        title: "reassign kết thúc: x biến mất → #2 thành rác, p vẫn in \"An\"!",
        detail: "Frame reassign bị pop. Object #2 không còn ai trỏ tới nên thành rác (chờ GC). p.name vẫn là \"An\"!",
        stack: [{ method: "main", vars: [{ name: "p", val: "→ #1", ref: "#1" }] }],
        heap: [
          { id: "#1", cls: "Person", fields: "name = \"An\", age = 20" },
          { id: "#2", cls: "Person", fields: "name = \"Bình\", age = 99" },
        ],
        garbage: ["#2"],
      },
    ],
  },
  {
    id: "recursion",
    label: "3. Đệ quy & StackOverflowError",
    code: [
      "void main() {",
      "  int r = fact(3);",
      "}",
      "int fact(int n) {",
      "  if (n <= 1) return 1;",
      "  return n * fact(n - 1);",
      "}",
    ],
    steps: [
      {
        line: 1,
        title: "main gọi fact(3): push frame fact(n=3)",
        detail: "Stack tăng lên 2 frame. Heap hoàn toàn không bị đụng tới vì chỉ dùng biến int nguyên thủy!",
        stack: [
          { method: "main", vars: [] },
          { method: "fact", vars: [{ name: "n", val: "3" }] },
        ],
        heap: [],
      },
      {
        line: 5,
        title: "fact(3) gọi fact(2) rồi fact(1): Stack chồng tầng liên tiếp",
        detail: "Mỗi lần đệ quy chưa return là 1 frame mới được xếp chồng lên Stack. Nếu thiếu điều kiện dừng (base case), số frame vượt giới hạn -Xss (~1MB) → nổ StackOverflowError!",
        stack: [
          { method: "main", vars: [] },
          { method: "fact", vars: [{ name: "n", val: "3" }] },
          { method: "fact", vars: [{ name: "n", val: "2" }] },
          { method: "fact", vars: [{ name: "n", val: "1" }] },
        ],
        heap: [],
      },
      {
        line: 4,
        title: "fact(1) gặp base case → trả 1 và pop dần theo LIFO",
        detail: "fact(1) pop (trả 1) → fact(2) tính 2*1=2 rồi pop → fact(3) tính 3*2=6 rồi pop → main nhận r = 6.",
        stack: [{ method: "main", vars: [{ name: "r", val: "6" }] }],
        heap: [],
      },
    ],
  },
  {
    id: "multithread",
    label: "4. Đa luồng: 2 Stack riêng, 1 Heap chung",
    code: [
      "Counter shared = new Counter(); // đặt trên Heap",
      "Thread t1 = new Thread(() -> shared.inc());",
      "Thread t2 = new Thread(() -> shared.inc());",
      "// Trong inc():",
      "void inc() {",
      "  int local = 1;           // Riêng từng Thread (Stack)",
      "  this.count += local;     // Đụng chung Heap -> có thể Race!",
      "}",
    ],
    steps: [
      {
        line: 0,
        title: "Tạo 1 Counter trên Heap, 2 Thread chuẩn bị chạy",
        detail: "Mỗi Thread trong JVM có một Stack hoàn toàn độc lập, nhưng tất cả Thread đều nhìn chung một Heap.",
        stack: [{ method: "t1: run", vars: [] }],
        stackB: [{ method: "t2: run", vars: [] }],
        heap: [{ id: "#1", cls: "Counter (Shared Heap)", fields: "count = 0" }],
      },
      {
        line: 5,
        title: "Cả t1 và t2 vào inc(): mỗi Thread giữ bản local riêng",
        detail: "Biến local = 1 nằm ở Stack của t1 và Stack của t2 tách biệt nhau → không bao giờ xảy ra race condition với biến cục bộ.",
        stack: [
          { method: "t1: run", vars: [] },
          { method: "t1: inc", vars: [{ name: "this", val: "→ #1", ref: "#1" }, { name: "local", val: "1" }] },
        ],
        stackB: [
          { method: "t2: run", vars: [] },
          { method: "t2: inc", vars: [{ name: "this", val: "→ #1", ref: "#1" }, { name: "local", val: "1" }] },
        ],
        heap: [{ id: "#1", cls: "Counter (Shared Heap)", fields: "count = 0" }],
      },
      {
        line: 6,
        title: "Cùng sửa this.count trên Heap → Race Condition nếu thiếu lock!",
        detail: "Cả 2 Thread cùng đọc count = 0 rồi cùng ghi count = 1 (Lost Update). Vì vậy dữ liệu trên Heap phải dùng synchronized, Lock hoặc AtomicInteger!",
        stack: [
          { method: "t1: inc", vars: [{ name: "this", val: "→ #1", ref: "#1" }, { name: "local", val: "1" }] },
        ],
        stackB: [
          { method: "t2: inc", vars: [{ name: "this", val: "→ #1", ref: "#1" }, { name: "local", val: "1" }] },
        ],
        heap: [{ id: "#1", cls: "Counter (Shared Heap)", fields: "count = 1 (lẽ ra là 2!)" }],
      },
    ],
  },
  {
    id: "string-pool",
    label: "5. String Pool vs new String()",
    code: [
      "String s1 = \"Java\";",
      "String s2 = \"Java\";",
      "String s3 = new String(\"Java\");",
      "boolean eq1 = (s1 == s2); // true",
      "boolean eq2 = (s1 == s3); // false!",
    ],
    steps: [
      {
        line: 0,
        title: "s1 = \"Java\": đặt literal vào String Pool (bên trong Heap)",
        detail: "JVM kiểm tra String Pool: chưa có \"Java\" nên tạo #1 trong Pool và cho s1 (Stack) trỏ tới #1.",
        stack: [{ method: "main", vars: [{ name: "s1", val: "→ #1", ref: "#1" }] }],
        heap: [{ id: "#1", cls: "String [Pool]", fields: "value = \"Java\"" }],
      },
      {
        line: 1,
        title: "s2 = \"Java\": tái sử dụng #1 trong String Pool",
        detail: "String Pool đã có \"Java\" (#1) nên JVM KHÔNG tạo object mới! s1 và s2 trỏ cùng địa chỉ #1 → s1 == s2 là true.",
        stack: [
          {
            method: "main",
            vars: [
              { name: "s1", val: "→ #1", ref: "#1" },
              { name: "s2", val: "→ #1", ref: "#1" },
            ],
          },
        ],
        heap: [{ id: "#1", cls: "String [Pool]", fields: "value = \"Java\"" }],
      },
      {
        line: 2,
        title: "new String(\"Java\"): ép tạo object #2 MỚI ngoài Pool!",
        detail: "Từ khóa new luôn cấp phát một object mới trên Heap (#2) nằm ngoài String Pool → s1 == s3 là false (chỉ s1.equals(s3) mới true).",
        stack: [
          {
            method: "main",
            vars: [
              { name: "s1", val: "→ #1", ref: "#1" },
              { name: "s2", val: "→ #1", ref: "#1" },
              { name: "s3", val: "→ #2", ref: "#2" },
            ],
          },
        ],
        heap: [
          { id: "#1", cls: "String [Pool]", fields: "value = \"Java\"" },
          { id: "#2", cls: "String [Heap thường]", fields: "value = \"Java\"" },
        ],
      },
    ],
  },
];

interface WhereItem {
  id: string;
  code: string;
  answer: "Stack" | "Heap" | "Metaspace";
  why: string;
}

const WHERE_QUIZ: WhereItem[] = [
  {
    id: "w1",
    code: "int age = 25; // bên trong method",
    answer: "Stack",
    why: "Biến cục bộ kiểu nguyên thủy (int, boolean, double...) lưu trực tiếp giá trị trong Stack Frame của method.",
  },
  {
    id: "w2",
    code: "new Order(\"ORD-1\") // đối tượng vừa tạo",
    answer: "Heap",
    why: "Mọi đối tượng tạo bằng từ khóa new đều được cấp phát trên Heap (kể cả các field của nó).",
  },
  {
    id: "w3",
    code: "Order o = ...; // bản thân biến tham chiếu o",
    answer: "Stack",
    why: "Biến tham chiếu cục bộ o nằm trên Stack, nhưng chỉ lưu địa chỉ trỏ tới object Order trên Heap.",
  },
  {
    id: "w4",
    code: "class Order { ... } // định nghĩa class & bytecode",
    answer: "Metaspace",
    why: "Metadata của class (tên class, cấu trúc method, constant pool...) được nạp vào Metaspace (native memory).",
  },
  {
    id: "w5",
    code: "\"Hello\" // String literal",
    answer: "Heap",
    why: "Từ Java 7+, String Pool được chuyển từ PermGen vào bên trong Heap để tránh OOM PermGen và hưởng GC.",
  },
  {
    id: "w6",
    code: "private int[] scores = new int[100]; // mảng bên trong object",
    answer: "Heap",
    why: "Mảng trong Java cũng là Object, nên cả mảng int[100] lẫn object chứa nó đều nằm trên Heap.",
  },
];

export default function MemoryTab({ onOpenDeepDiveQnA }: Props) {
  const [subTab, setSubTab] = useState<SubTab>("areas");
  const [areaId, setAreaId] = useState("heap");
  const [hsScenarioId, setHsScenarioId] = useState("basic");
  const [hsStep, setHsStep] = useState(0);
  const hsScenario = HS_SCENARIOS.find((s) => s.id === hsScenarioId) || HS_SCENARIOS[0];
  const hs = hsScenario.steps[hsStep] || hsScenario.steps[0];
  const [wherePicked, setWherePicked] = useState<Record<string, string>>({});

  // GC simulator
  const [nextId, setNextId] = useState(1);
  const [eden, setEden] = useState<Obj[]>([]);
  const [s0, setS0] = useState<Obj[]>([]);
  const [s1, setS1] = useState<Obj[]>([]);
  const [fromIsS0, setFromIsS0] = useState(true);
  const [old, setOld] = useState<Obj[]>([]);
  const [log, setLog] = useState<string[]>(["Sẵn sàng. Bấm 'Cấp phát' để tạo object."]);
  const [gcCount, setGcCount] = useState({ minor: 0, full: 0 });

  const [answers, setAnswers] = useState<Record<string, number>>({});

  const area = AREAS.find((a) => a.id === areaId) || AREAS[0];
  const answered = Object.keys(answers).length;
  const correctCount = QUIZ.filter((q) => answers[q.id] === q.correct).length;

  const pushLog = (m: string) => setLog((p) => [m, ...p].slice(0, 8));

  const runMinorGC = (curEden: Obj[], curFrom: Obj[], curOld: Obj[], startId: number) => {
    void startId;
    const survivors: Obj[] = [];
    const promoted: Obj[] = [];
    let freed = 0;
    for (const o of [...curEden, ...curFrom]) {
      if (!o.live) {
        freed++;
        continue;
      }
      const aged = { ...o, age: o.age + 1 };
      if (aged.age >= TENURE) promoted.push(aged);
      else survivors.push(aged);
    }
    setEden([]);
    if (fromIsS0) {
      setS0([]);
      setS1(survivors);
    } else {
      setS1([]);
      setS0(survivors);
    }
    setFromIsS0(!fromIsS0);
    setOld([...curOld, ...promoted]);
    setGcCount((g) => ({ ...g, minor: g.minor + 1 }));
    pushLog(
      `Minor GC: giải phóng ${freed} rác, ${survivors.length} sang Survivor, ${promoted.length} promote lên Old (tuổi >= ${TENURE}).`
    );
  };

  const fromSurvivor = fromIsS0 ? s0 : s1;

  const allocate = (n: number) => {
    let id = nextId;
    let curEden = [...eden];
    let curFrom = [...fromSurvivor];
    let curOld = [...old];
    for (let i = 0; i < n; i++) {
      if (curEden.length >= EDEN_CAP) {
        // Eden đầy -> Minor GC
        const survivors: Obj[] = [];
        const promoted: Obj[] = [];
        let freed = 0;
        for (const o of [...curEden, ...curFrom]) {
          if (!o.live) {
            freed++;
            continue;
          }
          const aged = { ...o, age: o.age + 1 };
          if (aged.age >= TENURE) promoted.push(aged);
          else survivors.push(aged);
        }
        curEden = [];
        curFrom = survivors;
        curOld = [...curOld, ...promoted];
        setGcCount((g) => ({ ...g, minor: g.minor + 1 }));
        pushLog(`Eden đầy ⇒ Minor GC: ${freed} rác bị xóa, ${survivors.length} ở Survivor, ${promoted.length} lên Old.`);
      }
      curEden.push({ id: id++, live: true, age: 0 });
    }
    setNextId(id);
    setEden(curEden);
    setOld(curOld);
    if (fromIsS0) {
      setS0(curFrom);
    } else {
      setS1(curFrom);
    }
    pushLog(`Cấp phát ${n} object vào Eden.`);
  };

  const dropRefs = () => {
    const mark = (arr: Obj[]) => arr.map((o) => (o.live && Math.random() < 0.5 ? { ...o, live: false } : o));
    setEden(mark(eden));
    setS0(mark(s0));
    setS1(mark(s1));
    setOld(mark(old));
    pushLog("Bỏ tham chiếu ngẫu nhiên ~50% object (chuyển thành rác, chưa được thu hồi cho tới khi GC chạy).");
  };

  const fullGC = () => {
    const freed = old.filter((o) => !o.live).length + eden.filter((o) => !o.live).length +
      s0.filter((o) => !o.live).length + s1.filter((o) => !o.live).length;
    setEden(eden.filter((o) => o.live));
    setS0(s0.filter((o) => o.live));
    setS1(s1.filter((o) => o.live));
    setOld(old.filter((o) => o.live));
    setGcCount((g) => ({ ...g, full: g.full + 1 }));
    pushLog(`Full GC (stop-the-world toàn heap): thu hồi ${freed} object rác ở mọi vùng.`);
  };

  const reset = () => {
    setNextId(1);
    setEden([]);
    setS0([]);
    setS1([]);
    setOld([]);
    setFromIsS0(true);
    setGcCount({ minor: 0, full: 0 });
    setLog(["Đã reset."]);
  };

  const renderBox = (label: string, items: Obj[], cap?: number, highlight?: boolean) => (
    <div className="practice-mini-card" style={highlight ? { border: "1px solid #06b6d4" } : undefined}>
      <div className="viz-var-name">
        {label} ({items.length}
        {cap ? `/${cap}` : ""})
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "6px", minHeight: "28px" }}>
        {items.map((o) => (
          <span
            key={o.id}
            title={`Object #${o.id}, tuổi ${o.age}, ${o.live ? "đang dùng" : "rác"}`}
            style={{
              fontSize: "11px",
              padding: "3px 6px",
              borderRadius: "6px",
              background: o.live ? "rgba(16,185,129,0.25)" : "rgba(239,68,68,0.25)",
              border: `1px solid ${o.live ? "#10b981" : "#ef4444"}`,
              color: "#e2e8f0",
            }}
          >
            #{o.id}·{o.age}
          </span>
        ))}
      </div>
    </div>
  );

  const tabs: { id: SubTab; label: string }[] = [
    { id: "areas", label: "🗺️ 1. Vùng nhớ JVM" },
    { id: "heap-stack", label: "🥊 2. Heap vs Stack" },
    { id: "gc-sim", label: "♻️ 3. Mô phỏng GC" },
    { id: "collectors", label: "⚙️ 4. Các loại GC" },
    { id: "leaks", label: "💧 5. Memory Leak" },
    { id: "tuning", label: "🎛️ 6. Tuning & Công cụ" },
    { id: "quiz", label: `🧪 7. Quiz (${QUIZ.length})` },
  ];

  return (
    <div className="tx-container">
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">🧠 JAVA MEMORY MANAGEMENT</div>
          <h2 className="algo-overview-title">Quản lý bộ nhớ trong Java</h2>
          <p className="algo-overview-subtitle">
            Vùng nhớ JVM, vòng đời object, Garbage Collection, rò rỉ bộ nhớ và tuning trong Docker/Kubernetes. Java quản lý bộ nhớ tự động nhưng bạn vẫn phải hiểu nó.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenDeepDiveQnA}>
          📚 Mở 9 câu Q&A Deep Dive ↗
        </button>
      </div>

      <div className="academy-mode-tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`academy-mode-btn ${subTab === t.id ? "active" : ""}`}
            onClick={() => setSubTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "areas" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🗺️ Runtime Data Areas (bấm để xem chi tiết)</h4>
            <div className="academy-mode-tabs">
              {AREAS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={`academy-mode-btn ${areaId === a.id ? "active" : ""}`}
                  onClick={() => setAreaId(a.id)}
                >
                  {a.title}
                </button>
              ))}
            </div>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">
              {area.title} <span className="practice-badge-level">{area.scope}</span>
            </h4>
            <div className="tx-sim-boxes">
              <div className="practice-mini-card">
                <div className="viz-var-name">📦 Lưu gì</div>
                <div className="tx-sim-val">{area.stores}</div>
              </div>
              <div className="practice-mini-card">
                <div className="viz-var-name">🧹 Ai quản lý</div>
                <div className="tx-sim-val">{area.managedBy}</div>
              </div>
              <div className="practice-mini-card">
                <div className="viz-var-name">💥 Lỗi khi đầy</div>
                <div className="tx-sim-val">{area.error}</div>
              </div>
              <div className="practice-mini-card">
                <div className="viz-var-name">🏳️ Cờ JVM</div>
                <div className="tx-sim-val">{area.flag}</div>
              </div>
            </div>
            <p className="practice-desc" style={{ marginTop: "10px" }}>💡 {area.note}</p>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">💻 Biến nằm ở đâu?</h4>
            <pre className="practice-code-block">
              <code>{`public class Demo {
    private int field = 5;          // nằm trong object trên HEAP

    void run() {
        int local = 10;             // STACK (frame của run)
        Demo d = new Demo();        // d (tham chiếu) ở STACK, object Demo ở HEAP
        String s = "hi";            // tham chiếu ở STACK, literal trong String Pool (HEAP)
    }                               // frame pop; object Demo thành rác nếu không còn ai trỏ
}`}</code>
            </pre>
          </div>
        </div>
      )}

      {subTab === "heap-stack" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🥊 Heap vs Stack: hiểu bằng ví dụ</h4>
            <p className="practice-desc">
              Hình dung <strong>Stack</strong> như chồng đĩa cá nhân của mỗi thread: đặt đĩa (gọi method) lên trên, lấy đĩa trên cùng ra (method kết thúc), rất nhanh và tự dọn. <strong>Heap</strong> như một kho chung rất lớn: object được đặt vào kho khi gọi new, mọi thread đều có thể mở; nhân viên dọn kho (Garbage Collector) chỉ vứt những món không còn ai giữ chìa khóa (tham chiếu).
            </p>
            <div className="tx-sim-boxes">
              <div className="practice-mini-card" style={{ borderLeft: "3px solid #f59e0b" }}>
                <div className="viz-var-name">📚 Stack (mỗi thread một cái)</div>
                <div className="tx-sim-val">Giá trị nguyên thủy và địa chỉ tham chiếu. Vào sau ra trước (LIFO), tự giải phóng khi method kết thúc.</div>
              </div>
              <div className="practice-mini-card" style={{ borderLeft: "3px solid #06b6d4" }}>
                <div className="viz-var-name">🏭 Heap (dùng chung)</div>
                <div className="tx-sim-val">Object và mảng. Tồn tại cho tới khi không còn tham chiếu, rồi GC thu hồi.</div>
              </div>
            </div>
          </div>

          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">🎬 Chạy từng dòng: xem Stack và Heap thay đổi</h4>
              <span className="practice-badge-level">Bước {hsStep + 1}/{hsScenario.steps.length}</span>
            </div>

            <div className="academy-mode-tabs" style={{ marginTop: "8px" }}>
              {HS_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  className={`academy-mode-btn ${hsScenarioId === sc.id ? "active" : ""}`}
                  onClick={() => {
                    setHsScenarioId(sc.id);
                    setHsStep(0);
                  }}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <pre className="practice-code-block" style={{ marginTop: "8px" }}>
              <code>
                {hsScenario.code.map((ln, i) => (
                  <div
                    key={i}
                    style={{
                      background: i === hs.line ? "rgba(250,204,21,0.22)" : "transparent",
                      borderLeft: i === hs.line ? "3px solid #facc15" : "3px solid transparent",
                      paddingLeft: "6px",
                    }}
                  >
                    {ln || " "}
                  </div>
                ))}
              </code>
            </pre>

            <div className="practice-mini-card" style={{ marginTop: "10px", borderLeft: "3px solid #3b82f6" }}>
              <strong style={{ color: "#93c5fd" }}>{hs.title}</strong>
              <div className="tx-sim-val" style={{ marginTop: "4px" }}>{hs.detail}</div>
            </div>

            <div className="tx-sim-boxes" style={{ marginTop: "10px" }}>
              <div className="practice-mini-card" style={{ border: "1px solid #f59e0b" }}>
                <div className="viz-var-name">
                  {hs.stackB ? "📚 THREAD 1 STACK" : "📚 STACK (frame trên cùng nằm trên cùng)"}
                </div>
                {hs.stack.length === 0 && <div className="tx-sim-val">(trống: thread đã chạy xong)</div>}
                <div style={{ display: "grid", gap: "6px", marginTop: "6px" }}>
                  {[...hs.stack].reverse().map((f, fi) => (
                    <div
                      key={f.method + fi}
                      style={{
                        border: `1px solid ${fi === 0 ? "#f59e0b" : "rgba(148,163,184,0.3)"}`,
                        borderRadius: "8px",
                        padding: "6px 8px",
                        background: fi === 0 ? "rgba(245,158,11,0.12)" : "rgba(15,23,42,0.5)",
                      }}
                    >
                      <div style={{ fontSize: "12px", color: "#fbbf24" }}>
                        frame: {f.method}() {fi === 0 ? "(đang chạy)" : "(đang chờ)"}
                      </div>
                      {f.vars.map((v) => (
                        <div key={v.name} style={{ fontSize: "13px", fontFamily: "monospace" }}>
                          {v.name} = <span style={{ color: v.ref ? "#22d3ee" : "#e2e8f0" }}>{v.val}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {hs.stackB && (
                <div className="practice-mini-card" style={{ border: "1px solid #ec4899" }}>
                  <div className="viz-var-name">📚 THREAD 2 STACK</div>
                  <div style={{ display: "grid", gap: "6px", marginTop: "6px" }}>
                    {[...hs.stackB].reverse().map((f, fi) => (
                      <div
                        key={f.method + fi}
                        style={{
                          border: `1px solid ${fi === 0 ? "#ec4899" : "rgba(148,163,184,0.3)"}`,
                          borderRadius: "8px",
                          padding: "6px 8px",
                          background: fi === 0 ? "rgba(236,72,153,0.12)" : "rgba(15,23,42,0.5)",
                        }}
                      >
                        <div style={{ fontSize: "12px", color: "#f472b6" }}>
                          frame: {f.method}() {fi === 0 ? "(đang chạy)" : "(đang chờ)"}
                        </div>
                        {f.vars.map((v) => (
                          <div key={v.name} style={{ fontSize: "13px", fontFamily: "monospace" }}>
                            {v.name} = <span style={{ color: v.ref ? "#22d3ee" : "#e2e8f0" }}>{v.val}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="practice-mini-card" style={{ border: "1px solid #06b6d4" }}>
                <div className="viz-var-name">🏭 HEAP</div>
                {hs.heap.length === 0 && <div className="tx-sim-val">(chưa có object)</div>}
                <div style={{ display: "grid", gap: "6px", marginTop: "6px" }}>
                  {hs.heap.map((o) => {
                    const isGarbage = hs.garbage?.includes(o.id);
                    return (
                      <div
                        key={o.id}
                        style={{
                          border: `1px solid ${isGarbage ? "#ef4444" : "#06b6d4"}`,
                          borderRadius: "8px",
                          padding: "6px 8px",
                          background: isGarbage ? "rgba(239,68,68,0.12)" : "rgba(6,182,212,0.1)",
                        }}
                      >
                        <div style={{ fontSize: "12px", color: isGarbage ? "#f87171" : "#22d3ee" }}>
                          {o.id} · {o.cls} {isGarbage ? "(RÁC, chờ GC thu hồi)" : ""}
                        </div>
                        <div style={{ fontSize: "13px", fontFamily: "monospace" }}>{o.fields}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="viz-controls" style={{ marginTop: "12px" }}>
              <button type="button" className="btn btn-secondary" disabled={hsStep === 0} onClick={() => setHsStep((s) => Math.max(0, s - 1))}>
                ◀ Lùi
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setHsStep(0)}>
                ⏮ Từ đầu
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={hsStep >= hsScenario.steps.length - 1}
                onClick={() => setHsStep((s) => Math.min(hsScenario.steps.length - 1, s + 1))}
              >
                Tiếp ▶
              </button>
            </div>
          </div>

          <div className="mock-setup-card">
            <h4 className="practice-sec-title">⚖️ Bảng so sánh chi tiết</h4>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                <thead>
                  <tr>
                    {["Tiêu chí", "Stack", "Heap"].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "8px", borderBottom: "1px solid rgba(148,163,184,0.3)", color: "#93c5fd" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HS_COMPARE.map((r) => (
                    <tr key={r.criterion}>
                      <td style={{ padding: "8px", borderBottom: "1px solid rgba(148,163,184,0.15)", fontWeight: 600 }}>{r.criterion}</td>
                      <td style={{ padding: "8px", borderBottom: "1px solid rgba(148,163,184,0.15)", color: "#fbbf24" }}>{r.stack}</td>
                      <td style={{ padding: "8px", borderBottom: "1px solid rgba(148,163,184,0.15)", color: "#22d3ee" }}>{r.heap}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mock-setup-card">
            <h4 className="practice-sec-title">💡 5 hiểu lầm hay gặp</h4>
            <ul className="practice-ul">
              <li><strong>Java truyền object theo tham chiếu?</strong> Sai. Java luôn pass-by-value; với object, giá trị được copy là địa chỉ. Gán lại x = new Person() trong method không đổi biến của caller, nhưng sửa x.age thì caller thấy.</li>
              <li><strong>Object luôn nằm trên Heap?</strong> Về mô hình là vậy. Thực tế JIT có thể dùng Escape Analysis để cấp phát trên stack hoặc loại bỏ hoàn toàn object không thoát khỏi method.</li>
              <li><strong>Biến cục bộ của object nằm ở Heap?</strong> Sai. Biến cục bộ (kể cả biến tham chiếu) nằm ở stack; field của object nằm cùng object trên Heap.</li>
              <li><strong>Gán null là giải phóng ngay?</strong> Sai. Chỉ làm object có thể thành rác; thời điểm thu hồi do GC quyết định.</li>
              <li><strong>Mỗi thread có Heap riêng?</strong> Sai. Heap dùng chung nên cần đồng bộ hóa; chỉ Stack là riêng từng thread (JVM còn có TLAB giúp cấp phát nhanh mà không tranh chấp).</li>
            </ul>
          </div>

          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🔬 Giải phẫu bên trong: 1 Stack Frame & 1 Heap Object</h4>
            <div className="tx-sim-boxes">
              <div className="practice-mini-card" style={{ borderLeft: "3px solid #f59e0b" }}>
                <div className="viz-var-name">📚 Cấu trúc 1 Stack Frame</div>
                <div style={{ display: "grid", gap: "6px", marginTop: "6px", fontSize: "13px" }}>
                  <div style={{ padding: "6px 8px", borderRadius: "6px", background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.4)" }}>
                    <strong>1. Local Variable Array:</strong> chứa `this`, tham số và biến cục bộ (`int`, ref...).
                  </div>
                  <div style={{ padding: "6px 8px", borderRadius: "6px", background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.3)" }}>
                    <strong>2. Operand Stack:</strong> ngăn xếp tính toán trung gian cho bytecode (`iload`, `iadd`).
                  </div>
                  <div style={{ padding: "6px 8px", borderRadius: "6px", background: "rgba(245,158,11,0.05)", border: "1px solid rgba(245,158,11,0.2)" }}>
                    <strong>3. Frame Data:</strong> con trỏ tới Runtime Constant Pool & Return Address để quay về caller.
                  </div>
                </div>
              </div>

              <div className="practice-mini-card" style={{ borderLeft: "3px solid #06b6d4" }}>
                <div className="viz-var-name">🏭 Cấu trúc 1 Heap Object (64-bit JVM + CompressedOops)</div>
                <div style={{ display: "grid", gap: "6px", marginTop: "6px", fontSize: "13px" }}>
                  <div style={{ padding: "6px 8px", borderRadius: "6px", background: "rgba(6,182,212,0.14)", border: "1px solid rgba(6,182,212,0.4)" }}>
                    <strong>1. Object Header (12 bytes):</strong> Mark Word 8B (HashCode, tuổi GC, khóa `synchronized`) + Klass Pointer 4B (trỏ về metadata ở Metaspace).
                  </div>
                  <div style={{ padding: "6px 8px", borderRadius: "6px", background: "rgba(6,182,212,0.08)", border: "1px solid rgba(6,182,212,0.3)" }}>
                    <strong>2. Instance Data:</strong> các field của object (ví dụ `int value` = 4B).
                  </div>
                  <div style={{ padding: "6px 8px", borderRadius: "6px", background: "rgba(6,182,212,0.05)", border: "1px solid rgba(6,182,212,0.2)" }}>
                    <strong>3. Alignment Padding:</strong> đệm thêm byte để tổng kích thước chia hết cho 8 (1 `Integer` = 12 + 4 = 16 bytes!).
                  </div>
                </div>
              </div>
            </div>
            <p className="practice-desc" style={{ marginTop: "10px" }}>
              💡 <strong>Tại sao `int[]` nhẹ hơn `List&lt;Integer&gt;` gấp ~5 lần?</strong> Một `int` chỉ tốn <strong>4 bytes</strong>; còn 1 `Integer` tốn <strong>4B tham chiếu</strong> + <strong>16B Object trên Heap</strong> = <strong>20 bytes</strong>!
            </p>
          </div>

          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🎯 Thử tài nhanh: Biến/Dữ liệu này nằm ở đâu?</h4>
            <div style={{ display: "grid", gap: "8px", marginTop: "8px" }}>
              {WHERE_QUIZ.map((w) => {
                const pick = wherePicked[w.id];
                const ok = pick === w.answer;
                return (
                  <div key={w.id} className="practice-mini-card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <code style={{ fontSize: "13px", color: "#f8fafc" }}>{w.code}</code>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {(["Stack", "Heap", "Metaspace"] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className={`academy-mode-btn ${pick === opt ? "active" : ""}`}
                            style={{ padding: "4px 10px", fontSize: "12px" }}
                            onClick={() => setWherePicked((p) => ({ ...p, [w.id]: opt }))}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                    {pick && (
                      <div style={{ marginTop: "6px", fontSize: "13px", color: ok ? "#34d399" : "#f87171" }}>
                        {ok ? "✅ Chính xác!" : `❌ Đáp án: ${w.answer}.`} <span style={{ color: "#cbd5e1" }}>{w.why}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mock-setup-card">
            <h4 className="practice-sec-title">💥 Khi nào lỗi? StackOverflow vs OutOfMemory</h4>
            <pre className="practice-code-block">
              <code>{`// StackOverflowError: stack của MỘT thread đầy (đệ quy không điểm dừng)
static int f(int n) { return f(n + 1); }

// OutOfMemoryError: Java heap space: Heap đầy vì giữ quá nhiều object còn tham chiếu
List<byte[]> keep = new ArrayList<>();
while (true) { keep.add(new byte[10_000_000]); }

// Giảm nguy cơ: đệ quy sâu chuyển sang vòng lặp / Deque; dữ liệu lớn xử lý theo luồng, cache có giới hạn.`}</code>
            </pre>
          </div>
        </div>
      )}

      {subTab === "gc-sim" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">♻️ Mô phỏng Generational GC</h4>
            <p className="practice-desc">
              Xanh = object đang dùng, đỏ = rác, ký hiệu #id·tuổi. Eden chứa tối đa {EDEN_CAP} object. Object sống sót {TENURE} lần Minor GC sẽ được promote lên Old.
            </p>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-primary" onClick={() => allocate(3)}>
                ➕ Cấp phát 3 object
              </button>
              <button type="button" className="btn btn-secondary" onClick={dropRefs}>
                ✂️ Bỏ tham chiếu ngẫu nhiên
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => runMinorGC(eden, fromSurvivor, old, nextId)}>
                🧹 Minor GC
              </button>
              <button type="button" className="btn btn-secondary" onClick={fullGC}>
                🧨 Full GC
              </button>
              <button type="button" className="btn btn-secondary" onClick={reset}>
                🔄 Reset
              </button>
            </div>
            <p className="practice-desc" style={{ marginTop: "8px" }}>
              Số lần GC: Minor = {gcCount.minor}, Full = {gcCount.full}
            </p>
          </div>

          <div className="tx-sim-boxes">
            {renderBox("🌱 Eden", eden, EDEN_CAP)}
            {renderBox(`🟦 Survivor S0 ${fromIsS0 ? "(From)" : "(To)"}`, s0, undefined, fromIsS0)}
            {renderBox(`🟩 Survivor S1 ${fromIsS0 ? "(To)" : "(From)"}`, s1, undefined, !fromIsS0)}
            {renderBox("🏛️ Old Gen", old)}
          </div>

          <div className="mock-setup-card">
            <h4 className="practice-sec-title">📜 Nhật ký</h4>
            <ul className="practice-ul">
              {log.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {subTab === "collectors" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">⚙️ So sánh Garbage Collector</h4>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr>
                    {["GC", "Cờ", "Mục tiêu", "Pause", "Heap phù hợp", "Khi nào dùng"].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "8px", borderBottom: "1px solid rgba(148,163,184,0.3)", color: "#93c5fd" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COLLECTORS.map((c) => (
                    <tr key={c.name}>
                      <td style={{ padding: "8px", fontWeight: 700 }}>{c.name}</td>
                      <td style={{ padding: "8px" }}><code>{c.flag}</code></td>
                      <td style={{ padding: "8px" }}>{c.goal}</td>
                      <td style={{ padding: "8px" }}>{c.pause}</td>
                      <td style={{ padding: "8px" }}>{c.heap}</td>
                      <td style={{ padding: "8px" }}>{c.when}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">📖 Khái niệm cốt lõi</h4>
            <ul className="practice-ul">
              <li><strong>GC Roots:</strong> biến cục bộ trên stack, static field, thread đang chạy, JNI reference. Object không reachable từ roots là rác.</li>
              <li><strong>Mark - Sweep - Compact:</strong> đánh dấu object sống, xóa rác, dồn object để chống phân mảnh.</li>
              <li><strong>Copying (Young Gen):</strong> sao chép object sống sang Survivor, Eden được dọn sạch.</li>
              <li><strong>Stop-The-World:</strong> ứng dụng tạm dừng tại safepoint khi GC cần; GC hiện đại cố gắng giảm tối đa.</li>
              <li><strong>Throughput vs Latency:</strong> tối ưu tổng công việc hay thời gian pause từng lần (không thể tối đa cả hai).</li>
              <li><strong>System.gc():</strong> chỉ là gợi ý; thường không nên dùng.</li>
            </ul>
          </div>
        </div>
      )}

      {subTab === "leaks" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">💧 Memory Leak: có GC vẫn rò rỉ</h4>
            <p className="practice-desc">
              Leak nghĩa là object không còn dùng nhưng vẫn reachable từ GC Root. Dấu hiệu: heap sau Full GC vẫn tăng dần theo thời gian.
            </p>
          </div>
          {LEAKS.map((l) => (
            <div key={l.title} className="mock-setup-card">
              <strong style={{ color: "#f8fafc" }}>{l.title}</strong>
              <p className="practice-desc">{l.why}</p>
              <div className="tx-sim-boxes">
                <div className="practice-mini-card" style={{ borderLeft: "3px solid #ef4444" }}>
                  <div className="viz-var-name">❌ Sai</div>
                  <pre className="practice-code-block"><code>{l.bad}</code></pre>
                </div>
                <div className="practice-mini-card" style={{ borderLeft: "3px solid #10b981" }}>
                  <div className="viz-var-name">✅ Đúng</div>
                  <pre className="practice-code-block"><code>{l.good}</code></pre>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === "tuning" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🎛️ Cờ JVM thường dùng</h4>
            <pre className="practice-code-block">
              <code>{`# Heap
-Xms2g -Xmx2g                         # đặt bằng nhau để tránh resize
-XX:MaxRAMPercentage=75.0             # container: heap theo % memory limit
-Xss512k                              # stack mỗi thread
-XX:MaxMetaspaceSize=256m
-XX:MaxDirectMemorySize=256m

# GC
-XX:+UseG1GC -XX:MaxGCPauseMillis=200
-XX:+UseZGC -XX:+ZGenerational        # Java 21

# Chẩn đoán
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/tmp/heap.hprof
-Xlog:gc*:file=gc.log:time,uptime,level,tags
-XX:NativeMemoryTracking=summary      # rồi: jcmd <pid> VM.native_memory summary`}</code>
            </pre>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🧰 Công cụ</h4>
            <ul className="practice-ul">
              <li><strong>jcmd</strong>: jcmd PID GC.heap_dump file.hprof, GC.class_histogram, VM.flags, Thread.print.</li>
              <li><strong>jstat -gcutil PID 1000</strong>: theo dõi tỉ lệ đầy các vùng và số lần GC theo thời gian.</li>
              <li><strong>Eclipse MAT</strong>: Leak Suspects, Dominator Tree, Path to GC Roots.</li>
              <li><strong>VisualVM / JConsole</strong>: giám sát heap, thread; <strong>JFR</strong> (Java Flight Recorder) ghi allocation, GC, lock ít overhead.</li>
              <li><strong>GCeasy / GCViewer</strong>: phân tích GC log trực quan.</li>
            </ul>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🐳 Docker / Kubernetes</h4>
            <ul className="practice-ul">
              <li>JVM Java 10+ nhận biết cgroup; ưu tiên MaxRAMPercentage thay vì -Xmx cứng.</li>
              <li>RSS = Heap + Metaspace + Code Cache + (thread x Xss) + Direct + native overhead. Chỉ đặt Xmx bằng 100% limit là bị OOMKilled.</li>
              <li>OOMKilled (kernel) khác OutOfMemoryError (JVM): kiểm tra kubectl describe pod và log.</li>
              <li>Đặt requests bằng limits cho memory để tránh bị evict bất ngờ.</li>
            </ul>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">✅ Thói quen viết code tiết kiệm bộ nhớ</h4>
            <ul className="practice-ul">
              <li>Cache luôn có maximumSize và expire; tránh static collection phình mãi.</li>
              <li>Dùng try-with-resources; remove() ThreadLocal; unregister listener.</li>
              <li>Xử lý dữ liệu lớn dạng stream/phân trang thay vì nạp toàn bộ vào List.</li>
              <li>Dùng mảng/Collection nguyên thủy khi dữ liệu rất lớn; tránh boxing không cần thiết.</li>
              <li>StringBuilder cho ghép chuỗi trong vòng lặp; tránh tạo object tạm trong hot path.</li>
              <li>Đo trước khi tối ưu: dùng profiler/JFR thay vì đoán.</li>
            </ul>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🔗 Nguồn tham khảo</h4>
            <ul className="practice-ul">
              <li>
                <a href="https://docs.oracle.com/en/java/javase/21/gctuning/" target="_blank" rel="noreferrer">
                  Oracle Java 21 Garbage Collection Tuning Guide ↗
                </a>
              </li>
              <li>
                <a href="https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.5" target="_blank" rel="noreferrer">
                  JVM Specification SE 21: Run-Time Data Areas ↗
                </a>
              </li>
              <li>
                <a href="https://wiki.openjdk.org/display/zgc" target="_blank" rel="noreferrer">
                  OpenJDK ZGC Wiki ↗
                </a>
              </li>
            </ul>
          </div>
        </div>
      )}

      {subTab === "quiz" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">🧪 Quiz Bộ nhớ Java</h4>
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <span className="practice-badge-level">
                  Điểm: {correctCount}/{QUIZ.length} (đã làm {answered}/{QUIZ.length})
                </span>
                {answered > 0 && (
                  <button type="button" className="btn btn-secondary" onClick={() => setAnswers({})}>
                    🔄 Làm lại
                  </button>
                )}
              </div>
            </div>
          </div>
          {QUIZ.map((q, qi) => {
            const picked = answers[q.id];
            const has = picked !== undefined;
            return (
              <div key={q.id} className="mock-setup-card">
                <strong style={{ color: "#f8fafc", fontSize: "15px" }}>
                  Câu {qi + 1}: {q.q}
                </strong>
                <div style={{ display: "grid", gap: "8px", marginTop: "12px" }}>
                  {q.options.map((opt, oi) => {
                    let border = "rgba(148,163,184,0.25)";
                    let bg = "rgba(15,23,42,0.5)";
                    if (has) {
                      if (oi === q.correct) {
                        border = "#10b981";
                        bg = "rgba(16,185,129,0.14)";
                      } else if (oi === picked) {
                        border = "#ef4444";
                        bg = "rgba(239,68,68,0.14)";
                      }
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: oi }))}
                        style={{
                          textAlign: "left",
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: `1px solid ${border}`,
                          background: bg,
                          color: "#e2e8f0",
                          cursor: "pointer",
                          fontSize: "14px",
                        }}
                      >
                        <strong>{String.fromCharCode(65 + oi)}.</strong> {opt}
                      </button>
                    );
                  })}
                </div>
                {has && (
                  <div
                    className="practice-mini-card"
                    style={{ marginTop: "12px", borderLeft: `3px solid ${picked === q.correct ? "#10b981" : "#f59e0b"}` }}
                  >
                    <strong style={{ color: "#93c5fd" }}>💡 Giải thích:</strong> {q.why}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
