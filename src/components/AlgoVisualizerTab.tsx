"use client";

import { useState, useEffect } from "react";

type VisualizerKind =
  | "two-pointers"
  | "sliding-window"
  | "binary-search"
  | "stack-parens"
  | "linked-list";

interface StepFrame {
  explanation: string;
  codeLine: number;
  vars: Record<string, string | number>;
  // Array / Window / Binary search state
  array?: (number | string)[];
  left?: number;
  right?: number;
  mid?: number;
  foundIndices?: number[];
  inactiveRange?: [number, number][]; // ranges dimmed out in binary search
  windowRange?: [number, number];
  // Stack state
  stack?: string[];
  activeCharIdx?: number;
  status?: "neutral" | "success" | "error";
  // LinkedList state
  nodes?: { val: number; dir: "right" | "left" | "none" }[];
  prevIdx?: number;
  currIdx?: number;
  nextIdx?: number;
}

interface VisualizerScenario {
  id: VisualizerKind;
  title: string;
  badge: string;
  summary: string;
  javaCode: string[];
  frames: StepFrame[];
}

const SCENARIOS: VisualizerScenario[] = [
  {
    id: "two-pointers",
    title: "Two Pointers — Tìm cặp số có tổng bằng Target",
    badge: "O(n) Time · O(1) Space",
    summary:
      "Mảng đã sắp xếp nums = [2, 4, 6, 9, 11, 15], target = 15. Đặt L đầu mảng, R cuối mảng và thu hẹp dần.",
    javaCode: [
      "int left = 0, right = nums.length - 1;",
      "while (left < right) {",
      "    int sum = nums[left] + nums[right];",
      "    if (sum == target) return new int[]{left, right};",
      "    if (sum < target) left++;      // Tổng nhỏ -> tăng L",
      "    else right--;                  // Tổng lớn -> giảm R",
      "}",
    ],
    frames: [
      {
        explanation:
          "Khởi tạo con trỏ left = 0 (giá trị 2) và right = 5 (giá trị 15). Cần tìm tổng target = 15.",
        codeLine: 0,
        vars: { target: 15, left: 0, right: 5, sum: "—" },
        array: [2, 4, 6, 9, 11, 15],
        left: 0,
        right: 5,
      },
      {
        explanation:
          "Tính sum = nums[0] + nums[5] = 2 + 15 = 17. Vì 17 > target (15), tổng đang quá lớn -> phải giảm right--.",
        codeLine: 5,
        vars: { target: 15, left: 0, right: 5, sum: 17 },
        array: [2, 4, 6, 9, 11, 15],
        left: 0,
        right: 5,
      },
      {
        explanation:
          "right lùi về 4 (giá trị 11). Tính sum = nums[0] + nums[4] = 2 + 11 = 13. Vì 13 < target (15), tổng quá nhỏ -> tăng left++.",
        codeLine: 4,
        vars: { target: 15, left: 0, right: 4, sum: 13 },
        array: [2, 4, 6, 9, 11, 15],
        left: 0,
        right: 4,
      },
      {
        explanation:
          "left tiến lên 1 (giá trị 4). Tính sum = nums[1] + nums[4] = 4 + 11 = 15 == target! Tìm thấy cặp tại vị trí [1, 4]!",
        codeLine: 3,
        vars: { target: 15, left: 1, right: 4, sum: 15 },
        array: [2, 4, 6, 9, 11, 15],
        left: 1,
        right: 4,
        foundIndices: [1, 4],
        status: "success",
      },
    ],
  },
  {
    id: "sliding-window",
    title: "Sliding Window — Mảng con độ dài K=3 có tổng lớn nhất",
    badge: "O(n) Time · O(1) Space",
    summary:
      "Trượt cửa sổ kích thước K=3 trên nums = [2, 1, 5, 1, 3, 2]: cộng phần tử mới bên phải, trừ phần tử cũ bên trái.",
    javaCode: [
      "int windowSum = 0, maxSum = 0;",
      "for (int i = 0; i < k; i++) windowSum += nums[i];",
      "maxSum = windowSum;",
      "for (int right = k; right < nums.length; right++) {",
      "    windowSum += nums[right] - nums[right - k];",
      "    maxSum = Math.max(maxSum, windowSum);",
      "}",
    ],
    frames: [
      {
        explanation:
          "Bước khởi tạo: Tính tổng cửa sổ 3 phần tử đầu tiên [0..2]: 2 + 1 + 5 = 8. Gán maxSum = 8.",
        codeLine: 2,
        vars: { k: 3, window: "[0..2]", windowSum: 8, maxSum: 8 },
        array: [2, 1, 5, 1, 3, 2],
        windowRange: [0, 2],
      },
      {
        explanation:
          "Trượt sang [1..3]: Cộng thêm nums[3] (1) và trừ đi nums[0] (2) -> windowSum = 8 + 1 - 2 = 7. maxSum giữ nguyên 8.",
        codeLine: 4,
        vars: { k: 3, window: "[1..3]", windowSum: 7, maxSum: 8 },
        array: [2, 1, 5, 1, 3, 2],
        windowRange: [1, 3],
      },
      {
        explanation:
          "Trượt sang [2..4]: Cộng thêm nums[4] (3) và trừ đi nums[1] (1) -> windowSum = 7 + 3 - 1 = 9! Cập nhật kỷ lục mới maxSum = 9.",
        codeLine: 5,
        vars: { k: 3, window: "[2..4]", windowSum: 9, maxSum: 9 },
        array: [2, 1, 5, 1, 3, 2],
        windowRange: [2, 4],
        foundIndices: [2, 3, 4],
        status: "success",
      },
      {
        explanation:
          "Trượt sang [3..5]: Cộng thêm nums[5] (2) và trừ đi nums[2] (5) -> windowSum = 9 + 2 - 5 = 6. Kết thúc duyệt, đáp án maxSum = 9!",
        codeLine: 5,
        vars: { k: 3, window: "[3..5]", windowSum: 6, maxSum: 9 },
        array: [2, 1, 5, 1, 3, 2],
        windowRange: [3, 5],
      },
    ],
  },
  {
    id: "binary-search",
    title: "Binary Search — Chia đôi không gian tìm kiếm",
    badge: "O(log n) Time · O(1) Space",
    summary:
      "Tìm target = 23 trong mảng đã sắp xếp 8 phần tử. Mỗi bước loại bỏ 50% số phần tử!",
    javaCode: [
      "int left = 0, right = nums.length - 1;",
      "while (left <= right) {",
      "    int mid = left + (right - left) / 2;",
      "    if (nums[mid] == target) return mid;",
      "    if (nums[mid] < target) left = mid + 1;",
      "    else right = mid - 1;",
      "}",
    ],
    frames: [
      {
        explanation:
          "Vòng 1: left = 0, right = 7 -> mid = 0 + (7 - 0)/2 = 3. Giá trị nums[3] = 16 < target (23) -> loại toàn bộ nửa trái [0..3]!",
        codeLine: 4,
        vars: { target: 23, left: 0, right: 7, mid: 3, "nums[mid]": 16 },
        array: [2, 5, 8, 16, 23, 38, 56, 72],
        left: 0,
        right: 7,
        mid: 3,
      },
      {
        explanation:
          "Vòng 2: left nhảy lên 4, right = 7 -> mid = 4 + (7 - 4)/2 = 5. Giá trị nums[5] = 38 > target (23) -> loại nửa phải [5..7]!",
        codeLine: 5,
        vars: { target: 23, left: 4, right: 7, mid: 5, "nums[mid]": 38 },
        array: [2, 5, 8, 16, 23, 38, 56, 72],
        left: 4,
        right: 7,
        mid: 5,
        inactiveRange: [[0, 3]],
      },
      {
        explanation:
          "Vòng 3: left = 4, right = 4 -> mid = 4. Giá trị nums[4] = 23 == target! Chỉ mất 3 phép so sánh thay vì dò tuần tự!",
        codeLine: 3,
        vars: { target: 23, left: 4, right: 4, mid: 4, "nums[mid]": 23 },
        array: [2, 5, 8, 16, 23, 38, 56, 72],
        left: 4,
        right: 4,
        mid: 4,
        foundIndices: [4],
        inactiveRange: [
          [0, 3],
          [5, 7],
        ],
        status: "success",
      },
    ],
  },
  {
    id: "stack-parens",
    title: "Stack (ArrayDeque) — Kiểm tra Ngoặc hợp lệ s = \"([{}])\"",
    badge: "O(n) Time · O(n) Space",
    summary:
      "Mẹo chuẩn Java: Gặp ngoặc mở thì push ngoặc đóng kỳ vọng vào Stack; gặp ngoặc đóng thì pop ra đối chiếu!",
    javaCode: [
      "Deque<Character> stack = new ArrayDeque<>();",
      "for (char c : s.toCharArray()) {",
      "    if (c == '(') stack.push(')');",
      "    else if (c == '[') stack.push(']');",
      "    else if (c == '{') stack.push('}');",
      "    else if (stack.isEmpty() || stack.pop() != c) return false;",
      "}",
      "return stack.isEmpty();",
    ],
    frames: [
      {
        explanation: "Đọc i=0: c = '(' -> là ngoặc mở, push ')' vào đỉnh Stack.",
        codeLine: 2,
        vars: { i: 0, char: "'('", action: "push(')')", stackSize: 1 },
        array: ["(", "[", "{", "}", "]", ")"],
        activeCharIdx: 0,
        stack: [")"],
      },
      {
        explanation: "Đọc i=1: c = '[' -> là ngoặc mở, push ']' vào đỉnh Stack.",
        codeLine: 3,
        vars: { i: 1, char: "'['", action: "push(']')", stackSize: 2 },
        array: ["(", "[", "{", "}", "]", ")"],
        activeCharIdx: 1,
        stack: [")", "]"],
      },
      {
        explanation: "Đọc i=2: c = '{' -> là ngoặc mở, push '}' vào đỉnh Stack.",
        codeLine: 4,
        vars: { i: 2, char: "'{'", action: "push('}')", stackSize: 3 },
        array: ["(", "[", "{", "}", "]", ")"],
        activeCharIdx: 2,
        stack: [")", "]", "}"],
      },
      {
        explanation:
          "Đọc i=3: c = '}' -> là ngoặc đóng! Pop đỉnh Stack ra được '}' khớp hoàn toàn với c!",
        codeLine: 5,
        vars: { i: 3, char: "'}'", action: "pop() == '}' ✓", stackSize: 2 },
        array: ["(", "[", "{", "}", "]", ")"],
        activeCharIdx: 3,
        stack: [")", "]"],
      },
      {
        explanation:
          "Đọc i=4..5: Lần lượt gặp ']' và ')', khớp với ']' và ')' trong Stack. Duyệt xong Stack rỗng -> HỢP LỆ (true)!",
        codeLine: 7,
        vars: { i: 5, char: "')'", action: "stack.isEmpty() -> true", stackSize: 0 },
        array: ["(", "[", "{", "}", "]", ")"],
        activeCharIdx: 5,
        stack: [],
        status: "success",
      },
    ],
  },
  {
    id: "linked-list",
    title: "LinkedList — Đảo ngược danh sách liên kết (3 con trỏ)",
    badge: "O(n) Time · O(1) Space",
    summary:
      "Hình dung trực quan cách 3 biến prev, curr, next bẻ ngược từng mũi tên .next mà không làm đứt dây liên kết!",
    javaCode: [
      "ListNode prev = null, curr = head;",
      "while (curr != null) {",
      "    ListNode next = curr.next; // 1. Giữ lại phần đuôi",
      "    curr.next = prev;          // 2. Bẻ ngược mũi tên về prev",
      "    prev = curr;               // 3. Nhích prev lên curr",
      "    curr = next;               // 4. Nhích curr lên next",
      "}",
      "return prev; // prev chính là head mới!",
    ],
    frames: [
      {
        explanation:
          "Ban đầu: Danh sách 10 -> 20 -> 30 -> null. Đặt prev = null, curr trỏ vào node đầu (10).",
        codeLine: 0,
        vars: { prev: "null", curr: "10", next: "—" },
        nodes: [
          { val: 10, dir: "right" },
          { val: 20, dir: "right" },
          { val: 30, dir: "none" },
        ],
        prevIdx: -1,
        currIdx: 0,
      },
      {
        explanation:
          "Vòng 1: Lưu next = 20, bẻ ngược mũi tên của node 10 về prev (null), rồi dịch prev = 10, curr = 20.",
        codeLine: 3,
        vars: { prev: "10", curr: "20", next: "20" },
        nodes: [
          { val: 10, dir: "left" },
          { val: 20, dir: "right" },
          { val: 30, dir: "none" },
        ],
        prevIdx: 0,
        currIdx: 1,
        nextIdx: 1,
      },
      {
        explanation:
          "Vòng 2: Lưu next = 30, bẻ ngược mũi tên của node 20 trỏ ngược về prev (10), rồi dịch prev = 20, curr = 30.",
        codeLine: 3,
        vars: { prev: "20", curr: "30", next: "30" },
        nodes: [
          { val: 10, dir: "left" },
          { val: 20, dir: "left" },
          { val: 30, dir: "none" },
        ],
        prevIdx: 1,
        currIdx: 2,
        nextIdx: 2,
      },
      {
        explanation:
          "Vòng 3: Bẻ ngược node 30 trỏ về 20, dịch prev = 30, curr = null -> Kết thúc! Trả về prev (30 -> 20 -> 10 -> null)!",
        codeLine: 7,
        vars: { prev: "30 (New Head)", curr: "null", next: "null" },
        nodes: [
          { val: 10, dir: "left" },
          { val: 20, dir: "left" },
          { val: 30, dir: "left" },
        ],
        prevIdx: 2,
        currIdx: 3,
        status: "success",
      },
    ],
  },
];

export default function AlgoVisualizerTab() {
  const [selectedId, setSelectedId] = useState<VisualizerKind>("two-pointers");
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);

  const scenario =
    SCENARIOS.find((s) => s.id === selectedId) || SCENARIOS[0];
  const frame = scenario.frames[stepIdx] || scenario.frames[0];

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= scenario.frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1800);
    return () => clearInterval(timer);
  }, [playing, scenario.frames.length]);

  const handleSelectScenario = (id: VisualizerKind) => {
    setPlaying(false);
    setSelectedId(id);
    setStepIdx(0);
  };

  const isCellInactive = (idx: number) => {
    if (!frame.inactiveRange) return false;
    return frame.inactiveRange.some(([a, b]) => idx >= a && idx <= b);
  };

  const isCellInWindow = (idx: number) => {
    if (!frame.windowRange) return false;
    return idx >= frame.windowRange[0] && idx <= frame.windowRange[1];
  };

  return (
    <div className="viz-container">
      {/* Header & Pattern Picker */}
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">
            🎬 STEP-BY-STEP VISUAL DEBUGGER
          </div>
          <h2 className="algo-overview-title">
            Mô Phỏng Thuật Toán Chạy Từng Bước
          </h2>
          <p className="algo-overview-subtitle">
            Nhìn tận mắt từng con trỏ, cửa sổ trượt, ngăn xếp Stack và dây nối LinkedList biến đổi qua từng dòng code Java.
          </p>
        </div>
        <div className="algo-filter-pills">
          {SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScenario(sc.id)}
              className={`kb-filter-pill ${selectedId === sc.id ? "active" : ""}`}
            >
              {sc.title.split(" — ")[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Visualizer Canvas + Code Debugger */}
      <div className="viz-grid">
        {/* Left: Visual Stage */}
        <div className="viz-stage-card">
          <div className="viz-stage-top">
            <div>
              <h3 className="practice-detail-title">{scenario.title}</h3>
              <p className="academy-mod-sub">{scenario.summary}</p>
            </div>
            <span className="algo-pattern-tag">{scenario.badge}</span>
          </div>

          {/* CANVAS AREA */}
          <div className="viz-canvas">
            {/* Array / Window / Binary Search / String view */}
            {frame.array && (
              <div className="viz-array-row">
                {frame.array.map((val, idx) => {
                  const isLeft = frame.left === idx;
                  const isRight = frame.right === idx;
                  const isMid = frame.mid === idx;
                  const isActiveChar = frame.activeCharIdx === idx;
                  const isFound = frame.foundIndices?.includes(idx);
                  const inWin = isCellInWindow(idx);
                  const dimmed = isCellInactive(idx);

                  let cellCls = "viz-cell";
                  if (dimmed) cellCls += " dimmed";
                  if (inWin) cellCls += " in-window";
                  if (isMid || isActiveChar) cellCls += " active-mid";
                  if (isLeft || isRight) cellCls += " active-ptr";
                  if (isFound) cellCls += " found";

                  return (
                    <div key={idx} className="viz-cell-wrap">
                      <span className="viz-idx">[{idx}]</span>
                      <div className={cellCls}>{val}</div>
                      <div className="viz-ptr-labels">
                        {isLeft && <span className="ptr-tag ptr-l">L</span>}
                        {isMid && <span className="ptr-tag ptr-m">mid</span>}
                        {isRight && <span className="ptr-tag ptr-r">R</span>}
                        {isActiveChar && (
                          <span className="ptr-tag ptr-m">i</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Stack view (if present) */}
            {frame.stack !== undefined && (
              <div className="viz-stack-wrap">
                <span className="viz-stack-label">
                  Ngăn xếp Stack (Đỉnh ở bên phải):
                </span>
                <div className="viz-stack-box">
                  {frame.stack.length === 0 ? (
                    <span className="viz-stack-empty">[ Rỗng ]</span>
                  ) : (
                    frame.stack.map((item, idx) => (
                      <span key={idx} className="viz-stack-item">
                        &apos;{item}&apos;
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* LinkedList view (if present) */}
            {frame.nodes && (
              <div className="viz-ll-row">
                <div className="viz-ll-null">null</div>
                {frame.nodes.map((node, idx) => (
                  <div key={idx} className="viz-ll-group">
                    <span className="viz-ll-arrow">
                      {node.dir === "left" ? "⬅️" : idx === 0 ? "" : "➡️"}
                    </span>
                    <div
                      className={`viz-ll-node ${frame.prevIdx === idx ? "ll-prev" : ""} ${frame.currIdx === idx ? "ll-curr" : ""}`}
                    >
                      <div className="viz-ll-val">{node.val}</div>
                      <div className="viz-ptr-labels">
                        {frame.prevIdx === idx && (
                          <span className="ptr-tag ptr-l">prev</span>
                        )}
                        {frame.currIdx === idx && (
                          <span className="ptr-tag ptr-m">curr</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <span className="viz-ll-arrow">
                  {frame.nodes[frame.nodes.length - 1].dir === "left"
                    ? ""
                    : "➡️"}
                </span>
                <div className="viz-ll-null">null</div>
              </div>
            )}
          </div>

          {/* Step Explanation Box */}
          <div
            className={`viz-step-desc ${frame.status === "success" ? "step-success" : ""}`}
          >
            <strong>
              Bước {stepIdx + 1}/{scenario.frames.length}:
            </strong>{" "}
            {frame.explanation}
          </div>

          {/* Playback Controls */}
          <div className="viz-controls">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setPlaying(false);
                setStepIdx(0);
              }}
              disabled={stepIdx === 0}
            >
              ⏮ Đầu
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setPlaying(false);
                setStepIdx((p) => Math.max(0, p - 1));
              }}
              disabled={stepIdx === 0}
            >
              ◀ Lùi
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (stepIdx >= scenario.frames.length - 1) {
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
              onClick={() => {
                setPlaying(false);
                setStepIdx((p) =>
                  Math.min(scenario.frames.length - 1, p + 1)
                );
              }}
              disabled={stepIdx >= scenario.frames.length - 1}
            >
              Tiếp ▶
            </button>
          </div>
        </div>

        {/* Right: Variables Watch + Active Java Line */}
        <div className="viz-debug-card">
          <h4 className="practice-sec-title">🔍 Variables Watch (Trạng thái biến)</h4>
          <div className="viz-vars-grid">
            {Object.entries(frame.vars).map(([k, v]) => (
              <div key={k} className="viz-var-chip">
                <span className="viz-var-name">{k}</span>
                <span className="viz-var-val">{String(v)}</span>
              </div>
            ))}
          </div>

          <h4 className="practice-sec-title" style={{ marginTop: "8px" }}>
            ☕ Dòng Code Java đang thực thi
          </h4>
          <div className="viz-code-lines">
            {scenario.javaCode.map((line, lIdx) => (
              <div
                key={lIdx}
                className={`viz-code-line ${frame.codeLine === lIdx ? "active" : ""}`}
              >
                <span className="viz-line-no">{lIdx + 1}</span>
                <pre>{line}</pre>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
