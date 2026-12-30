"use client";

import { useState } from "react";
import { EX_CATALOG, type ExKind } from "@/lib/exceptionCatalog";

type SubTab = "hierarchy" | "catalog" | "compare" | "flow" | "patterns" | "quiz";
type Kind = "root" | "error" | "checked" | "unchecked";

interface ExNode {
  name: string;
  depth: number;
  kind: Kind;
  summary: string;
  cause: string;
  handle: string;
  example: string;
}

const KIND_LABEL: Record<Kind, { text: string; color: string }> = {
  root: { text: "GỐC", color: "#a78bfa" },
  error: { text: "ERROR (unchecked)", color: "#f87171" },
  checked: { text: "CHECKED", color: "#fbbf24" },
  unchecked: { text: "UNCHECKED", color: "#34d399" },
};

const EX_NODES: ExNode[] = [
  {
    name: "Throwable",
    depth: 0,
    kind: "root",
    summary: "Lớp gốc của mọi thứ có thể throw/catch. Chứa message, cause, stack trace, suppressed.",
    cause: "Không dùng trực tiếp; chỉ có Error và Exception kế thừa.",
    handle: "Chỉ catch Throwable ở biên hệ thống (thread top-level, framework).",
    example: "getMessage(), getCause(), getStackTrace(), addSuppressed(), fillInStackTrace()",
  },
  {
    name: "Error",
    depth: 1,
    kind: "error",
    summary: "Sự cố nghiêm trọng của JVM/môi trường. Ứng dụng thường không thể phục hồi.",
    cause: "Hết bộ nhớ, tràn stack, lỗi nạp class, lỗi liên kết.",
    handle: "Không bắt. Log + để tiến trình dừng/khởi động lại; điều tra bằng heap dump, GC log.",
    example: "OutOfMemoryError, StackOverflowError, NoClassDefFoundError",
  },
  {
    name: "OutOfMemoryError",
    depth: 2,
    kind: "error",
    summary: "JVM không cấp phát được bộ nhớ (heap, Metaspace, native thread, direct buffer).",
    cause: "Memory leak, tải lớn, Xmx quá nhỏ, tạo quá nhiều thread, cache không giới hạn.",
    handle: "-XX:+HeapDumpOnOutOfMemoryError, phân tích bằng Eclipse MAT/VisualVM; sửa leak; giới hạn cache.",
    example: "new int[Integer.MAX_VALUE]; list.add(new byte[1_000_000]) trong vòng lặp vô hạn",
  },
  {
    name: "StackOverflowError",
    depth: 2,
    kind: "error",
    summary: "Call stack của thread vượt giới hạn (-Xss).",
    cause: "Đệ quy không có điều kiện dừng hoặc quá sâu; vòng phụ thuộc toString/equals/hashCode.",
    handle: "Thêm base case, chuyển sang vòng lặp/stack tường minh, tránh quan hệ vòng giữa các object.",
    example: "int f(int n) { return f(n + 1); }",
  },
  {
    name: "NoClassDefFoundError",
    depth: 2,
    kind: "error",
    summary: "Class có lúc biên dịch nhưng không tìm thấy hoặc khởi tạo thất bại lúc chạy.",
    cause: "Thiếu JAR trong classpath, xung đột phiên bản, ExceptionInInitializerError trước đó.",
    handle: "Kiểm tra dependency tree (mvn dependency:tree), classpath, lỗi static initializer ban đầu.",
    example: "Chạy app thiếu thư viện đã có lúc compile",
  },
  {
    name: "Exception",
    depth: 1,
    kind: "checked",
    summary: "Tình huống ứng dụng có thể xử lý. Lớp con trực tiếp (không qua RuntimeException) là checked.",
    cause: "Điều kiện bên ngoài: I/O, mạng, DB, tham số cấu hình...",
    handle: "Bắt cụ thể hoặc khai báo throws; bọc thành exception nghiệp vụ ở ranh giới tầng.",
    example: "IOException, SQLException, InterruptedException",
  },
  {
    name: "IOException",
    depth: 2,
    kind: "checked",
    summary: "Lỗi vào/ra: đọc ghi file, socket, stream.",
    cause: "File không tồn tại, hết quyền, đĩa đầy, mạng đứt.",
    handle: "Try-with-resources; retry có giới hạn với lỗi tạm thời; bọc UncheckedIOException khi dùng lambda.",
    example: "Files.readString(path) // throws IOException",
  },
  {
    name: "SQLException",
    depth: 2,
    kind: "checked",
    summary: "Lỗi truy cập cơ sở dữ liệu qua JDBC (có SQLState, vendor error code).",
    cause: "Sai SQL, vi phạm ràng buộc, mất kết nối, deadlock, timeout.",
    handle: "Đọc getSQLState/getErrorCode để phân loại; Spring dịch sang DataAccessException (unchecked).",
    example: "connection.prepareStatement(sql).executeUpdate()",
  },
  {
    name: "InterruptedException",
    depth: 2,
    kind: "checked",
    summary: "Thread đang chờ/ngủ bị thread khác yêu cầu ngắt.",
    cause: "Thread.interrupt(), shutdownNow() của ExecutorService.",
    handle: "Không nuốt: ném tiếp hoặc gọi Thread.currentThread().interrupt() rồi thoát sạch sẽ.",
    example: "Thread.sleep(1000); queue.take(); lock.lockInterruptibly()",
  },
  {
    name: "ExecutionException / TimeoutException",
    depth: 2,
    kind: "checked",
    summary: "Từ Future.get(): task ném lỗi (getCause là lỗi thật) hoặc quá thời gian chờ.",
    cause: "Task bất đồng bộ lỗi hoặc chạy quá hạn.",
    handle: "Lấy getCause() để biết lỗi gốc; với timeout cân nhắc future.cancel(true).",
    example: "future.get(2, TimeUnit.SECONDS)",
  },
  {
    name: "RuntimeException",
    depth: 2,
    kind: "unchecked",
    summary: "Gốc của các lỗi không bị compiler ép xử lý, thường là lỗi lập trình hoặc vi phạm điều kiện.",
    cause: "Bug, tham số sai, trạng thái sai.",
    handle: "Sửa nguyên nhân thay vì bắt; bắt ở biên (global handler) để trả lỗi thống nhất.",
    example: "Gốc của NPE, IllegalArgumentException, IllegalStateException",
  },
  {
    name: "NullPointerException",
    depth: 3,
    kind: "unchecked",
    summary: "Truy cập thành viên/gọi method trên tham chiếu null.",
    cause: "Biến chưa gán, Map.get trả null, kết quả lookup rỗng, auto-unboxing null.",
    handle: "Objects.requireNonNull, Optional cho giá trị trả về, validate sớm, default hợp lý.",
    example: "String s = null; s.length();",
  },
  {
    name: "IllegalArgumentException",
    depth: 3,
    kind: "unchecked",
    summary: "Tham số truyền vào không hợp lệ.",
    cause: "Giá trị vượt phạm vi, định dạng sai.",
    handle: "Validate đầu method và ném với message nêu rõ giá trị sai.",
    example: "new ArrayList<>(-1); Integer.parseInt(\"abc\") // NumberFormatException con",
  },
  {
    name: "IllegalStateException",
    depth: 3,
    kind: "unchecked",
    summary: "Gọi method khi đối tượng đang ở trạng thái không phù hợp.",
    cause: "Sai thứ tự gọi (dùng sau close, bắt đầu hai lần).",
    handle: "Kiểm tra state trước; thiết kế state machine rõ ràng.",
    example: "iterator.remove() hai lần liên tiếp; Optional trong stream đã đóng",
  },
  {
    name: "IndexOutOfBoundsException",
    depth: 3,
    kind: "unchecked",
    summary: "Chỉ số ngoài phạm vi của mảng/List/String.",
    cause: "Off-by-one, danh sách rỗng, truy cập sau khi xoá.",
    handle: "Kiểm tra size()/length trước; dùng for-each hoặc stream.",
    example: "list.get(list.size()); arr[arr.length]",
  },
  {
    name: "ClassCastException",
    depth: 3,
    kind: "unchecked",
    summary: "Ép kiểu sang lớp không tương thích.",
    cause: "Raw type, heap pollution, cast mù.",
    handle: "instanceof/pattern matching; dùng generics đúng.",
    example: "Object o = \"s\"; Integer i = (Integer) o;",
  },
  {
    name: "ArithmeticException",
    depth: 3,
    kind: "unchecked",
    summary: "Phép toán số học không hợp lệ (chia số nguyên cho 0).",
    cause: "int / 0, BigDecimal chia không kết thúc (cần MathContext).",
    handle: "Kiểm tra mẫu số; BigDecimal.divide có RoundingMode; Math.addExact để bắt tràn số.",
    example: "10 / 0 // ArithmeticException; 10.0 / 0 = Infinity (không ném)",
  },
  {
    name: "ConcurrentModificationException",
    depth: 3,
    kind: "unchecked",
    summary: "Collection bị sửa cấu trúc trong khi đang duyệt bằng iterator (fail-fast).",
    cause: "remove/add trong for-each; nhiều thread sửa collection không an toàn.",
    handle: "Iterator.remove(), removeIf, CopyOnWriteArrayList, ConcurrentHashMap.",
    example: "for (x : list) list.remove(x);",
  },
  {
    name: "UnsupportedOperationException",
    depth: 3,
    kind: "unchecked",
    summary: "Thao tác không được hỗ trợ (thường do collection bất biến).",
    cause: "Sửa List.of(), Collections.unmodifiableList, Arrays.asList (thêm/xoá).",
    handle: "Sao chép sang ArrayList trước khi sửa; hiểu rõ hợp đồng collection.",
    example: "List.of(1,2).add(3)",
  },
];

interface CompareRow {
  criterion: string;
  checked: string;
  unchecked: string;
}

const COMPARE: CompareRow[] = [
  { criterion: "Kế thừa", checked: "Exception (trừ nhánh RuntimeException)", unchecked: "RuntimeException (và Error)" },
  { criterion: "Compiler kiểm tra", checked: "Có: phải try/catch hoặc throws", unchecked: "Không" },
  { criterion: "Ý nghĩa", checked: "Lỗi có thể dự đoán, caller có thể phục hồi", unchecked: "Lỗi lập trình / không phục hồi cục bộ" },
  { criterion: "Chữ ký method", checked: "Phải khai báo throws (lan truyền lên)", unchecked: "Không cần khai báo" },
  { criterion: "Dùng với Lambda/Stream", checked: "Khó: functional interface không có throws", unchecked: "Thoải mái" },
  { criterion: "Spring @Transactional mặc định", checked: "COMMIT (không rollback)", unchecked: "ROLLBACK" },
  { criterion: "Ví dụ", checked: "IOException, SQLException, InterruptedException", unchecked: "NPE, IllegalArgumentException, IllegalStateException" },
  { criterion: "Xu hướng hiện đại", checked: "Dùng hạn chế, bọc lại ở ranh giới tầng", unchecked: "Ưu tiên cho lỗi nghiệp vụ trong ứng dụng" },
];

interface FlowScenario {
  id: string;
  title: string;
  code: string;
  output: string[];
  explain: string;
}

const FLOW_SCENARIOS: FlowScenario[] = [
  {
    id: "ok",
    title: "1. Không có lỗi",
    code: `try {
    System.out.println("try");
} catch (Exception e) {
    System.out.println("catch");
} finally {
    System.out.println("finally");
}
System.out.println("after");`,
    output: ["try", "finally", "after"],
    explain: "catch bị bỏ qua, finally vẫn chạy.",
  },
  {
    id: "caught",
    title: "2. Có lỗi và bị bắt",
    code: `try {
    System.out.println("try 1");
    int x = 1 / 0;
    System.out.println("try 2");
} catch (ArithmeticException e) {
    System.out.println("catch");
} finally {
    System.out.println("finally");
}
System.out.println("after");`,
    output: ["try 1", "catch", "finally", "after"],
    explain: "Dòng sau chỗ lỗi trong try không chạy; sau catch, finally chạy, rồi chương trình tiếp tục.",
  },
  {
    id: "uncaught",
    title: "3. Lỗi không khớp catch nào",
    code: `try {
    Object o = "s";
    Integer i = (Integer) o;   // ClassCastException
} catch (ArithmeticException e) {
    System.out.println("catch");
} finally {
    System.out.println("finally");
}
System.out.println("after");`,
    output: ["finally", "(ClassCastException lan ra ngoài, 'after' KHÔNG chạy)"],
    explain: "Không có catch khớp: finally vẫn chạy rồi exception tiếp tục truyền lên caller.",
  },
  {
    id: "return",
    title: "4. return trong try + finally",
    code: `static int f() {
    try {
        System.out.println("try");
        return 1;
    } finally {
        System.out.println("finally");
    }
}
System.out.println(f());`,
    output: ["try", "finally", "1"],
    explain: "finally chạy TRƯỚC khi method thực sự trả về; giá trị return đã được chốt.",
  },
  {
    id: "finally-return",
    title: "5. return trong finally (bẫy)",
    code: `static int g() {
    try {
        throw new RuntimeException("boom");
    } finally {
        return 42;
    }
}
System.out.println(g());`,
    output: ["42"],
    explain: "return trong finally nuốt luôn exception. Không bao giờ làm vậy.",
  },
  {
    id: "twr",
    title: "6. try-with-resources + suppressed",
    code: `try (R a = new R("A"); R b = new R("B")) {
    System.out.println("body");
    throw new IllegalStateException("body error");
} catch (Exception e) {
    System.out.println("catch: " + e.getMessage());
    System.out.println("suppressed: " + e.getSuppressed().length);
}
// R.close() in "close X" và ném lỗi "close failed"`,
    output: ["body", "close B", "close A", "catch: body error", "suppressed: 2"],
    explain: "Đóng theo thứ tự ngược (B rồi A). Lỗi từ close() được gắn vào getSuppressed() thay vì che mất lỗi chính.",
  },
];

interface QuizQ {
  id: string;
  q: string;
  code?: string;
  options: string[];
  correct: number;
  why: string;
}

const QUIZ: QuizQ[] = [
  {
    id: "q1",
    q: "Exception nào sau đây là CHECKED?",
    options: ["NullPointerException", "IllegalStateException", "IOException", "StackOverflowError"],
    correct: 2,
    why: "IOException kế thừa Exception không qua RuntimeException nên là checked. Các lựa chọn còn lại là unchecked/Error.",
  },
  {
    id: "q2",
    q: "Kết quả in ra?",
    code: `static int f() {
    int x = 1;
    try { return x; }
    finally { x = 2; }
}
System.out.println(f());`,
    options: ["1", "2", "Lỗi biên dịch", "Ném exception"],
    correct: 0,
    why: "Giá trị return (1) được chốt trước khi finally chạy; sửa biến primitive trong finally không đổi kết quả.",
  },
  {
    q: "Đoạn code nào gây lỗi biên dịch?",
    code: `try { read(); }
catch (Exception e) { }
catch (IOException e) { }`,
    options: ["Không lỗi", "Lỗi: IOException đã bị bắt bởi catch Exception phía trên", "Lỗi vì thiếu finally", "Lỗi vì catch rỗng"],
    correct: 1,
    id: "q3",
    why: "catch lớp con phải đặt TRƯỚC lớp cha; nếu không compiler báo exception has already been caught.",
  },
  {
    id: "q4",
    q: "Trong try-with-resources với hai tài nguyên A rồi B, thứ tự đóng là gì?",
    options: ["A rồi B", "B rồi A", "Ngẫu nhiên", "Chỉ B được đóng"],
    correct: 1,
    why: "Tài nguyên được đóng theo thứ tự ngược lại với khai báo.",
  },
  {
    id: "q5",
    q: "Bạn submit một Runnable ném exception vào ExecutorService bằng submit() và không gọi get(). Điều gì xảy ra?",
    options: [
      "Chương trình dừng ngay",
      "Exception bị nuốt âm thầm trong Future",
      "Thread pool tự retry",
      "Exception in ra console và chương trình tiếp tục",
    ],
    correct: 1,
    why: "submit() lưu exception vào Future; chỉ thấy khi gọi get() (ExecutionException). execute() mới đẩy lên UncaughtExceptionHandler.",
  },
  {
    id: "q6",
    q: "Method cha khai báo throws IOException. Method con override được khai báo gì?",
    options: ["throws Exception", "throws FileNotFoundException", "throws SQLException", "throws Throwable"],
    correct: 1,
    why: "Override không được ném checked exception rộng hơn hoặc mới; FileNotFoundException là lớp con của IOException nên hợp lệ.",
  },
  {
    id: "q7",
    q: "Cách log nào GIỮ stack trace đúng?",
    options: [
      "log.error(e.getMessage())",
      "log.error(\"loi: \" + e)",
      "log.error(\"Lỗi xử lý order {}\", id, e)",
      "System.out.println(e.getMessage())",
    ],
    correct: 2,
    why: "Truyền exception làm tham số cuối để logger in đầy đủ stack trace và cause.",
  },
  {
    id: "q8",
    q: "Khi bắt InterruptedException mà không thể ném tiếp, nên làm gì?",
    options: [
      "Bỏ qua (catch rỗng)",
      "Gọi Thread.currentThread().interrupt() để khôi phục cờ ngắt",
      "Gọi System.exit(1)",
      "Gọi Thread.sleep() lại",
    ],
    correct: 1,
    why: "Nuốt InterruptedException làm mất tín hiệu dừng. Phải khôi phục cờ ngắt hoặc ném lại.",
  },
];

interface Props {
  onOpenDeepDiveQnA: () => void;
}

export default function ExceptionTab({ onOpenDeepDiveQnA }: Props) {
  const [subTab, setSubTab] = useState<SubTab>("hierarchy");
  const [selectedName, setSelectedName] = useState("Throwable");
  const [flowId, setFlowId] = useState(FLOW_SCENARIOS[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [catSearch, setCatSearch] = useState("");
  const [catKind, setCatKind] = useState<"all" | ExKind>("all");
  const [openCat, setOpenCat] = useState<string | null>("NullPointerException");

  const catQuery = catSearch.trim().toLowerCase();
  const catFiltered = EX_CATALOG.filter(
    (e) =>
      (catKind === "all" || e.kind === catKind) &&
      (!catQuery ||
        e.name.toLowerCase().includes(catQuery) ||
        e.purpose.toLowerCase().includes(catQuery) ||
        e.pkg.toLowerCase().includes(catQuery))
  );

  const selected = EX_NODES.find((n) => n.name === selectedName) || EX_NODES[0];
  const flow = FLOW_SCENARIOS.find((f) => f.id === flowId) || FLOW_SCENARIOS[0];
  const answered = Object.keys(answers).length;
  const correctCount = QUIZ.filter((q) => answers[q.id] === q.correct).length;

  const tabs: { id: SubTab; label: string }[] = [
    { id: "hierarchy", label: "🌳 1. Sơ đồ phân cấp" },
    { id: "catalog", label: `📖 2. Danh mục chi tiết (${EX_CATALOG.length})` },
    { id: "compare", label: "⚖️ 3. Checked vs Unchecked" },
    { id: "flow", label: "🎬 4. try / catch / finally" },
    { id: "patterns", label: "🛠️ 5. Pattern & Best Practice" },
    { id: "quiz", label: `🧪 6. Quiz (${QUIZ.length})` },
  ];

  return (
    <div className="tx-container">
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">🚨 JAVA EXCEPTION HANDLING</div>
          <h2 className="algo-overview-title">Exception trong Java: Phân loại và Xử lý Chi tiết</h2>
          <p className="algo-overview-subtitle">
            Từ Throwable, Error, Exception, RuntimeException đến try-with-resources, custom exception, đa luồng và best practices.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenDeepDiveQnA}>
          📚 Mở 10 câu Q&A Deep Dive ↗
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

      {subTab === "hierarchy" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🌳 Cây kế thừa (bấm vào từng lớp để xem chi tiết)</h4>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "10px" }}>
              {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                <span key={k} className="practice-badge-level" style={{ color: KIND_LABEL[k].color }}>
                  ● {KIND_LABEL[k].text}
                </span>
              ))}
            </div>
            <div style={{ display: "grid", gap: "4px" }}>
              {EX_NODES.map((n) => {
                const active = n.name === selectedName;
                return (
                  <button
                    key={n.name}
                    type="button"
                    onClick={() => setSelectedName(n.name)}
                    style={{
                      textAlign: "left",
                      marginLeft: `${n.depth * 22}px`,
                      padding: "7px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${active ? KIND_LABEL[n.kind].color : "rgba(148,163,184,0.2)"}`,
                      background: active ? "rgba(59,130,246,0.12)" : "rgba(15,23,42,0.5)",
                      color: "#e2e8f0",
                      cursor: "pointer",
                      fontSize: "14px",
                    }}
                  >
                    <span style={{ color: KIND_LABEL[n.kind].color }}>●</span> {n.depth > 0 ? "└ " : ""}
                    <strong>{n.name}</strong>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mock-setup-card" style={{ borderLeft: `3px solid ${KIND_LABEL[selected.kind].color}` }}>
            <h4 className="practice-sec-title">
              {selected.name}{" "}
              <span className="practice-badge-level" style={{ color: KIND_LABEL[selected.kind].color }}>
                {KIND_LABEL[selected.kind].text}
              </span>
            </h4>
            <p className="practice-desc">{selected.summary}</p>
            <div className="tx-sim-boxes">
              <div className="practice-mini-card">
                <div className="viz-var-name">⚠️ Nguyên nhân thường gặp</div>
                <div className="tx-sim-val">{selected.cause}</div>
              </div>
              <div className="practice-mini-card">
                <div className="viz-var-name">🛟 Cách xử lý</div>
                <div className="tx-sim-val">{selected.handle}</div>
              </div>
              <div className="practice-mini-card">
                <div className="viz-var-name">💻 Ví dụ</div>
                <div className="tx-sim-val">{selected.example}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === "catalog" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">
                📖 Chức năng, cách dùng, trường hợp sử dụng của từng exception
              </h4>
              <input
                type="text"
                className="practice-search-input"
                placeholder="Tìm: NullPointer, IO, Interrupted, OutOfMemory..."
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
              />
            </div>
            <div className="academy-mode-tabs" style={{ marginTop: "8px" }}>
              {([
                ["all", "Tất cả"],
                ["unchecked", "Unchecked"],
                ["checked", "Checked"],
                ["error", "Error"],
              ] as ["all" | ExKind, string][]).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  className={`academy-mode-btn ${catKind === k ? "active" : ""}`}
                  onClick={() => setCatKind(k)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="practice-desc">Hiển thị {catFiltered.length}/{EX_CATALOG.length} lớp. Bấm vào tên để mở/đóng chi tiết.</p>
          </div>

          {catFiltered.map((e) => {
            const open = openCat === e.name;
            const color = e.kind === "error" ? "#f87171" : e.kind === "checked" ? "#fbbf24" : "#34d399";
            return (
              <div key={e.name} className="mock-setup-card" style={{ borderLeft: `3px solid ${color}` }}>
                <button
                  type="button"
                  onClick={() => setOpenCat(open ? null : e.name)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    background: "transparent",
                    border: "none",
                    color: "#f8fafc",
                    cursor: "pointer",
                    fontSize: "16px",
                    padding: 0,
                  }}
                >
                  <strong>{open ? "▾" : "▸"} {e.name}</strong>{" "}
                  <span className="practice-badge-level" style={{ color }}>
                    {e.kind.toUpperCase()}
                  </span>{" "}
                  <span style={{ color: "#94a3b8", fontSize: "12px" }}>
                    {e.pkg} · extends {e.parent}
                  </span>
                </button>
                <p className="practice-desc" style={{ marginTop: "6px" }}>{e.purpose}</p>

                {open && (
                  <div style={{ display: "grid", gap: "10px", marginTop: "10px" }}>
                    <div className="practice-mini-card">
                      <div className="viz-var-name">⚡ Ai/API nào ném ra</div>
                      <div className="tx-sim-val">{e.thrownBy}</div>
                    </div>
                    <div className="practice-mini-card">
                      <div className="viz-var-name">🎯 Khi nào nên tự ném trong code của mình</div>
                      <div className="tx-sim-val">{e.whenToThrow}</div>
                    </div>
                    <div className="practice-mini-card">
                      <div className="viz-var-name">🛟 Cách xử lý đúng</div>
                      <div className="tx-sim-val">{e.handling}</div>
                    </div>
                    <div className="practice-mini-card">
                      <div className="viz-var-name">⚠️ Bẫy / lưu ý</div>
                      <div className="tx-sim-val">{e.pitfalls}</div>
                    </div>
                    <pre className="practice-code-block">
                      <code>{e.code}</code>
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
          {catFiltered.length === 0 && (
            <div className="mock-setup-card">Không tìm thấy exception phù hợp.</div>
          )}
        </div>
      )}

      {subTab === "compare" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">⚖️ So sánh Checked và Unchecked</h4>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                <thead>
                  <tr>
                    {["Tiêu chí", "Checked", "Unchecked"].map((h) => (
                      <th
                        key={h}
                        style={{ textAlign: "left", padding: "8px", borderBottom: "1px solid rgba(148,163,184,0.3)", color: "#93c5fd" }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((r) => (
                    <tr key={r.criterion}>
                      <td style={{ padding: "8px", borderBottom: "1px solid rgba(148,163,184,0.15)", fontWeight: 600 }}>{r.criterion}</td>
                      <td style={{ padding: "8px", borderBottom: "1px solid rgba(148,163,184,0.15)", color: "#fbbf24" }}>{r.checked}</td>
                      <td style={{ padding: "8px", borderBottom: "1px solid rgba(148,163,184,0.15)", color: "#34d399" }}>{r.unchecked}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🧭 Chọn loại nào khi tự thiết kế exception?</h4>
            <ul className="practice-ul">
              <li>Caller có cách xử lý hợp lý và bạn muốn BẮT BUỘC họ cân nhắc: checked (API công khai, I/O thấp tầng).</li>
              <li>Lỗi nghiệp vụ trong ứng dụng, lỗi lập trình, không ai xử lý cục bộ: unchecked.</li>
              <li>Ranh giới tầng: bắt checked ở tầng thấp, bọc thành exception nghiệp vụ unchecked kèm cause.</li>
              <li>Stream/Lambda: bọc checked thành UncheckedIOException hoặc exception riêng.</li>
              <li>Spring: dịch SQLException thành DataAccessException; nhớ rollbackFor khi dùng checked với @Transactional.</li>
            </ul>
          </div>
        </div>
      )}

      {subTab === "flow" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🎬 Mô phỏng luồng chạy (chọn kịch bản)</h4>
            <div className="academy-mode-tabs">
              {FLOW_SCENARIOS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`academy-mode-btn ${flowId === f.id ? "active" : ""}`}
                  onClick={() => setFlowId(f.id)}
                >
                  {f.title}
                </button>
              ))}
            </div>
            <pre className="practice-code-block" style={{ marginTop: "10px" }}>
              <code>{flow.code}</code>
            </pre>
            <div className="practice-mini-card" style={{ marginTop: "10px" }}>
              <div className="viz-var-name">▶ Output theo thứ tự</div>
              <ol className="practice-ul" style={{ marginTop: "4px" }}>
                {flow.output.map((o, i) => (
                  <li key={i}>
                    <code>{o}</code>
                  </li>
                ))}
              </ol>
            </div>
            <p className="practice-desc" style={{ marginTop: "10px" }}>
              💡 {flow.explain}
            </p>
          </div>
        </div>
      )}

      {subTab === "patterns" && (
        <div className="tx-section-stack">
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">✅ Nên làm</h4>
            <ul className="practice-ul">
              <li>Fail fast: validate đầu vào, ném IllegalArgumentException / NullPointerException sớm với message rõ.</li>
              <li>Bắt exception CỤ THỂ; chỉ catch Exception ở biên hệ thống.</li>
              <li>Luôn giữ cause khi bọc: new ServiceException(msg, e).</li>
              <li>Dùng try-with-resources cho mọi AutoCloseable (Connection, Stream, Reader...).</li>
              <li>Log một lần ở biên với exception làm tham số cuối để có stack trace.</li>
              <li>Phân loại lỗi: nghiệp vụ (4xx), hệ thống (5xx), tạm thời (có thể retry).</li>
              <li>Dùng @RestControllerAdvice để trả lỗi API thống nhất.</li>
            </ul>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">❌ Anti-patterns</h4>
            <ul className="practice-ul">
              <li>Catch rỗng (nuốt lỗi), catch Throwable bừa bãi.</li>
              <li>return hoặc throw trong finally (che exception gốc).</li>
              <li>Dùng exception để điều khiển luồng trong hot path (tốn chi phí stack trace).</li>
              <li>printStackTrace() hoặc log chỉ getMessage() ở production.</li>
              <li>Trả null / mã -1 thay vì ném exception hoặc Optional.</li>
              <li>Log rồi rethrow ở mọi tầng gây log trùng lặp.</li>
              <li>Message chứa dữ liệu nhạy cảm (mật khẩu, token, số thẻ).</li>
            </ul>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">💻 Mẫu chuẩn: bọc exception theo tầng</h4>
            <pre className="practice-code-block">
              <code>{`public Invoice load(String id) {
    Objects.requireNonNull(id, "id");
    try (var in = storage.open(id)) {
        return mapper.readValue(in, Invoice.class);
    } catch (JsonProcessingException e) {
        throw new InvalidInvoiceException("Invoice " + id + " không hợp lệ", e);
    } catch (IOException e) {
        throw new StorageException("Không đọc được invoice " + id, e);
    }
}

@RestControllerAdvice
class GlobalHandler {
    @ExceptionHandler(AppException.class)
    ResponseEntity<ApiError> app(AppException e) {
        return ResponseEntity.status(e.status()).body(new ApiError(e.code(), e.getMessage()));
    }
    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> other(Exception e) {
        log.error("Unhandled", e);
        return ResponseEntity.status(500).body(new ApiError("INTERNAL_ERROR", "Lỗi hệ thống"));
    }
}`}</code>
            </pre>
          </div>
          <div className="mock-setup-card">
            <h4 className="practice-sec-title">🔗 Nguồn tham khảo</h4>
            <ul className="practice-ul">
              <li>
                <a href="https://docs.oracle.com/javase/tutorial/essential/exceptions/" target="_blank" rel="noreferrer">
                  Oracle Java Tutorials: Exceptions ↗
                </a>
              </li>
              <li>
                <a href="https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html" target="_blank" rel="noreferrer">
                  JLS 21 Chapter 11: Exceptions ↗
                </a>
              </li>
              <li>
                <a href="https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Throwable.html" target="_blank" rel="noreferrer">
                  Java SE 21 API: Throwable ↗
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
              <h4 className="practice-sec-title">🧪 Quiz Exception</h4>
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
                {q.code && (
                  <pre className="practice-code-block" style={{ marginTop: "10px" }}>
                    <code>{q.code}</code>
                  </pre>
                )}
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
