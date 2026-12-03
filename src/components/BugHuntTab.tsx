"use client";

import { useState, useEffect } from "react";

const BUG_HUNT_KEY = "java-bug-hunt-solved-v1";

export interface BugChallenge {
  id: string;
  number: number;
  title: string;
  category: "Spring Boot" | "Concurrency" | "JPA / DB" | "Java Core / Algo";
  severity: "Critical" | "High";
  context: string;
  lines: string[];
  bugLineNumbers: number[]; // 1-based line numbers accepted as the root cause
  hint: string;
  explanation: string;
  fixedCode: string;
}

export const BUG_CHALLENGES: BugChallenge[] = [
  {
    id: "bug-1",
    number: 1,
    title: "Mất Rollback dù đã gắn @Transactional (Self-Invocation)",
    category: "Spring Boot",
    severity: "Critical",
    context:
      "AI viết một Service thanh toán đơn hàng. Khi `deductInventory()` ném RuntimeException, tiền của khách ĐÃ TRỪ vẫn được lưu xuống DB mà không hề rollback! Hãy click vào dòng code gây ra lỗi thiết kế này.",
    lines: [
      "@Service",
      "public class OrderService {",
      "    public void checkout(Order order) {",
      "        this.processPaymentAndStock(order);",
      "    }",
      "",
      "    @Transactional",
      "    public void processPaymentAndStock(Order order) {",
      "        walletRepo.debit(order.getUserId(), order.getTotal());",
      "        deductInventory(order); // Ném RuntimeException khi hết hàng!",
      "    }",
      "}",
    ],
    bugLineNumbers: [3, 4, 7],
    hint: "Spring @Transactional hoạt động thông qua AOP Proxy bọc bên ngoài bean. Điều gì xảy ra khi gọi `this.method()` từ một hàm không có @Transactional trong cùng class?",
    explanation:
      "Lỗi **Spring AOP Self-Invocation**: `checkout()` không có `@Transactional` và gọi trực tiếp `this.processPaymentAndStock(order)`. Lời gọi nội bộ qua `this` đi thẳng vào object gốc mà **không đi qua Spring Proxy**, khiến `@Transactional` ở dòng 7 hoàn toàn vô tác dụng! Cách sửa: Đặt `@Transactional` ngay trên `checkout()` hoặc tách hàm sang một `@Service` riêng biệt.",
    fixedCode: `@Service
public class OrderService {
    @Transactional // Đặt ở entry method được gọi từ bên ngoài qua Proxy!
    public void checkout(Order order) {
        walletRepo.debit(order.getUserId(), order.getTotal());
        deductInventory(order);
    }
}`,
  },
  {
    id: "bug-2",
    number: 2,
    title: "Rút tiền âm ví điện tử do Race Condition (Check-Then-Act)",
    category: "Concurrency",
    severity: "Critical",
    context:
      "Khách hàng có số dư 100k, bắn đồng thời 2 request rút 100k cùng lúc. Cả 2 request đều thành công và tài khoản bị âm -100k! Hãy click vào đoạn kiểm tra/cập nhật bị hổng.",
    lines: [
      "@Service",
      "public class WalletService {",
      "    @Transactional",
      "    public void withdraw(Long walletId, long amount) {",
      "        Wallet w = walletRepo.findById(walletId).orElseThrow();",
      "        if (w.getBalance() < amount) {",
      "            throw new IllegalStateException(\"Không đủ số dư\");",
      "        }",
      "        w.setBalance(w.getBalance() - amount);",
      "        walletRepo.save(w);",
      "    }",
      "}",
    ],
    bugLineNumbers: [5, 6, 9],
    hint: "Hai transaction đọc `findById` cùng một thời điểm đều thấy `balance = 100k` trước khi transaction kia kịp commit!",
    explanation:
      "Lỗi **Lost Update / Check-Then-Act Race Condition**: Mức cô lập mặc định (`READ_COMMITTED`) cho phép 2 luồng cùng đọc `balance = 100k` ở dòng 5, cùng vượt qua `if` ở dòng 6 và ghi đè số dư. Cách sửa chuẩn Production: Dùng câu lệnh **Atomic Conditional Update** trực tiếp dưới DB (`UPDATE wallet SET balance = balance - :amt WHERE id = :id AND balance >= :amt`), hoặc dùng `@Version` (Optimistic Lock) / `PESSIMISTIC_WRITE` (`SELECT ... FOR UPDATE`).",
    fixedCode: `@Modifying
@Query("UPDATE Wallet w SET w.balance = w.balance - :amt WHERE w.id = :id AND w.balance >= :amt")
int atomicWithdraw(@Param("id") Long id, @Param("amt") long amt);

// Trong Service: nếu atomicWithdraw(...) == 0 -> throw Không đủ số dư!`,
  },
  {
    id: "bug-3",
    number: 3,
    title: "Sập Database vì bẫy Hibernate N+1 Queries",
    category: "JPA / DB",
    severity: "High",
    context:
      "API lấy danh sách 500 đơn hàng chạy mất 8 giây và bắn ra 501 câu lệnh SQL xuống PostgreSQL! Click vào dòng kích hoạt cơn bão query ngầm.",
    lines: [
      "@Transactional(readOnly = true)",
      "public List<OrderDto> getRecentOrders() {",
      "    List<Order> orders = orderRepo.findTop500ByOrderByCreatedAtDesc();",
      "    List<OrderDto> result = new ArrayList<>();",
      "    for (Order o : orders) {",
      "        int itemCount = o.getItems().size();",
      "        result.add(new OrderDto(o.getId(), itemCount));",
      "    }",
      "    return result;",
      "}",
    ],
    bugLineNumbers: [3, 6],
    hint: "Quan hệ `@OneToMany` (`items`) mặc định là `FetchType.LAZY`. Chuyện gì xảy ra ở dòng 6 trong mỗi vòng lặp?",
    explanation:
      "Lỗi **N+1 Selects**: Dòng 3 tốn 1 câu SQL lấy 500 `Order`. Nhưng vì `o.getItems()` là LAZY, mỗi lần chạy qua dòng 6 lại bắn thêm 1 câu `SELECT * FROM order_items WHERE order_id = ?` (tổng cộng 1 + 500 = 501 queries!). Cách sửa: Dùng `@EntityGraph(attributePaths = \"items\")`, `JOIN FETCH`, hoặc tốt nhất là viết **DTO Projection** với `COUNT` ngay trong SQL.",
    fixedCode: `@Query("""
    SELECT new com.app.OrderDto(o.id, COUNT(i))
    FROM Order o LEFT JOIN o.items i
    GROUP BY o.id
    ORDER BY o.createdAt DESC
""")
List<OrderDto> findOrderSummaries(Pageable pageable);`,
  },
  {
    id: "bug-4",
    number: 4,
    title: "So sánh Wrapper Object bằng `==` ngoài khoảng Integer Cache",
    category: "Java Core / Algo",
    severity: "Critical",
    context:
      "Test đơn vị với `userId = 100L` chạy PASS xanh mượt, nhưng lên Production với `userId = 15000L` thì API luôn báo 'Không có quyền truy cập'! Click vào dòng bug.",
    lines: [
      "public boolean canEditPost(Post post, Long currentUserId) {",
      "    if (post == null || currentUserId == null) {",
      "        return false;",
      "    }",
      "    Long ownerId = post.getOwnerId();",
      "    return ownerId == currentUserId;",
      "}",
    ],
    bugLineNumbers: [6],
    hint: "`Long` và `Integer` là Object (Reference type), JVM chỉ cache sẵn các giá trị từ -128 đến 127!",
    explanation:
      "Lỗi kinh điển khi review code AI/Junior: Toán tử `==` trên `Long` / `Integer` so sánh **địa chỉ ô nhớ (reference)** chứ không so sánh giá trị số! Với `100L` (nằm trong cache `[-128, 127]`), hai biến trỏ cùng 1 object nên `==` vô tình trả về `true`. Với `15000L`, hai object khác địa chỉ nên `==` trả về `false`! Phải luôn dùng `Objects.equals(ownerId, currentUserId)`.",
    fixedCode: `public boolean canEditPost(Post post, Long currentUserId) {
    if (post == null || currentUserId == null) return false;
    return Objects.equals(post.getOwnerId(), currentUserId);
}`,
  },
  {
    id: "bug-5",
    number: 5,
    title: "Treo CPU 100% vì O(n²) ẩn trong vòng lặp thuật toán",
    category: "Java Core / Algo",
    severity: "High",
    context:
      "Hàm ghép báo cáo CSV từ `LinkedList<String>` gồm 100.000 dòng chạy mất hơn 45 giây và ngốn hàng GB RAM GC! Hãy tìm dòng gây thắt cổ chai lớn nhất.",
    lines: [
      "public String exportCsv(List<String> rows) {",
      "    // Lưu ý: caller truyền vào một LinkedList<String> 100.000 phần tử",
      "    String csv = \"id,name,amount\\n\";",
      "    for (int i = 0; i < rows.size(); i++) {",
      "        csv += rows.get(i) + \"\\n\";",
      "    }",
      "    return csv;",
      "}",
    ],
    bugLineNumbers: [4, 5],
    hint: "Ở dòng 5 có TỚI HAI thảm họa O(n²) cùng lúc: `rows.get(i)` trên LinkedList VÀ phép nối chuỗi `csv += ...`!",
    explanation:
      "Cú đúp thảm họa `O(n²)`: (1) `rows.get(i)` trên `LinkedList` phải dò lại từ đầu danh sách ở mỗi bước `i`, và (2) `String` trong Java là bất biến (immutable) nên `csv += ...` cấp phát và copy lại toàn bộ chuỗi cũ ở mỗi vòng lặp! Cách sửa: Duyệt bằng `for-each` (Iterator `O(1)` mỗi bước) và ghép bằng `StringBuilder`.",
    fixedCode: `public String exportCsv(List<String> rows) {
    StringBuilder sb = new StringBuilder(rows.size() * 32);
    sb.append("id,name,amount\\n");
    for (String row : rows) {
        sb.append(row).append('\\n');
    }
    return sb.toString();
}`,
  },
];

export default function BugHuntTab() {
  const [activeId, setActiveId] = useState<string>(BUG_CHALLENGES[0].id);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);

  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const raw = localStorage.getItem(BUG_HUNT_KEY);
      if (raw) return new Set(JSON.parse(raw));
    } catch {
      // ignore
    }
    return new Set();
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        BUG_HUNT_KEY,
        JSON.stringify(Array.from(solvedIds))
      );
    } catch {
      // ignore
    }
  }, [solvedIds]);

  const challenge =
    BUG_CHALLENGES.find((b) => b.id === activeId) || BUG_CHALLENGES[0];

  const handleSelectChallenge = (id: string) => {
    setActiveId(id);
    setSelectedLine(null);
    setShowHint(false);
  };

  const handleLineClick = (lineNo: number) => {
    setSelectedLine(lineNo);
    if (challenge.bugLineNumbers.includes(lineNo)) {
      setSolvedIds((prev) => {
        const next = new Set(prev);
        next.add(challenge.id);
        return next;
      });
    }
  };

  const isCorrectGuess =
    selectedLine !== null && challenge.bugLineNumbers.includes(selectedLine);
  const isWrongGuess =
    selectedLine !== null && !challenge.bugLineNumbers.includes(selectedLine);

  return (
    <div className="bughunt-container">
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">
            🐛 PRODUCTION INCIDENT & AI CODE REVIEW
          </div>
          <h2 className="algo-overview-title">
            Săn Bug Thực Chiến (Java & Spring Boot)
          </h2>
          <p className="algo-overview-subtitle">
            Kỹ năng quan trọng nhất thời AI: Đọc code tưởng như đúng và{" "}
            <strong>click trực tiếp vào dòng chứa bẫy Production</strong>.
          </p>
        </div>
        <div className="practice-progress-pill">
          <span>Bug đã diệt:</span>
          <strong>
            {solvedIds.size}/{BUG_CHALLENGES.length}
          </strong>
        </div>
      </div>

      <div className="practice-workspace">
        {/* Sidebar */}
        <aside className="practice-sidebar">
          {BUG_CHALLENGES.map((b) => {
            const solved = solvedIds.has(b.id);
            const active = b.id === challenge.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => handleSelectChallenge(b.id)}
                className={`practice-list-item ${active ? "active" : ""} ${solved ? "solved" : ""}`}
              >
                <div className="practice-list-top">
                  <span className="practice-num">
                    {solved ? "✅" : `#${b.number}`}
                  </span>
                  <span className="practice-list-title">{b.title}</span>
                </div>
                <div className="practice-list-meta">
                  <span className="practice-tier tier-hard">{b.severity}</span>
                  <span className="algo-pattern-tag">{b.category}</span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Main Bug Inspector */}
        <div className="practice-detail">
          <div className="practice-detail-header">
            <div>
              <div className="practice-detail-badges">
                <span className="practice-tier tier-hard">
                  🔥 {challenge.severity} Incident
                </span>
                <span className="algo-pattern-tag">{challenge.category}</span>
              </div>
              <h3 className="practice-detail-title">
                Case #{challenge.number}: {challenge.title}
              </h3>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowHint((h) => !h)}
            >
              {showHint ? "Ẩn gợi ý" : "💡 Gợi ý điều tra"}
            </button>
          </div>

          <div className="practice-example-box">
            <strong>🚨 Báo cáo sự cố:</strong> {challenge.context}
          </div>

          {showHint && (
            <div className="algo-hint-box">
              <strong>🔍 Manh mối:</strong> {challenge.hint}
            </div>
          )}

          {/* Clickable Code Lines */}
          <div>
            <div className="qna-code-header">
              <span className="qna-code-lang">
                👆 CLICK VÀO DÒNG CODE GÂY RA BUG ĐỂ CHẨN ĐOÁN
              </span>
            </div>
            <div className="bughunt-code-box">
              {challenge.lines.map((line, idx) => {
                const lineNo = idx + 1;
                const isPicked = selectedLine === lineNo;
                let rowCls = "bughunt-line";
                if (isPicked && isCorrectGuess) rowCls += " bug-hit";
                if (isPicked && isWrongGuess) rowCls += " bug-miss";

                return (
                  <button
                    key={lineNo}
                    type="button"
                    onClick={() => handleLineClick(lineNo)}
                    className={rowCls}
                  >
                    <span className="viz-line-no">{lineNo}</span>
                    <span className="bughunt-line-code">{line || " "}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isWrongGuess && (
            <div className="bughunt-feedback wrong">
              ❌ Dòng {selectedLine} chưa phải nguyên nhân gốc rễ. Hãy đọc kỹ luồng thực thi hoặc bấm{" "}
              <strong>💡 Gợi ý điều tra</strong> rồi chọn lại dòng khác!
            </div>
          )}

          {isCorrectGuess && (
            <div className="practice-solution-box">
              <div className="bughunt-feedback correct">
                🎯 Chính xác! Bạn đã bắt trúng lỗi tại dòng {selectedLine}!
              </div>
              <p className="practice-solution-note">{challenge.explanation}</p>
              <div className="qna-code-header" style={{ marginTop: "6px" }}>
                <span className="qna-code-lang">
                  ✅ CÁCH SỬA CHUẨN PRODUCTION
                </span>
              </div>
              <pre className="code-block">
                <code>{challenge.fixedCode}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
