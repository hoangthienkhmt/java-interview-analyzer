"use client";

import { useState, useEffect, useMemo } from "react";
import {
  PRACTICE_PROBLEMS,
  PracticeProblem,
  PracticeTier,
} from "@/lib/algoProblemsData";

const SOLVED_STORAGE_KEY = "java-algo-practice-solved-v1";
const CODE_STORAGE_KEY = "java-algo-practice-code-v1";
const SRS_STORAGE_KEY = "java-algo-practice-srs-v1";
const STREAK_STORAGE_KEY = "java-algo-practice-streak-v1";
const GEMINI_KEY_STORAGE = "java-algo-gemini-api-key";

const SRS_INTERVAL_DAYS = [1, 3, 7, 14];

interface SrsEntry {
  stage: number; // 0..3 -> 1, 3, 7, 14 days
  nextReviewMs: number;
}

interface StreakState {
  count: number;
  lastDate: string; // YYYY-MM-DD
}

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getYesterdayStr(): string {
  const d = new Date(Date.now() - 86400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function highlightJava(code: string): string {
  let result = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  result = result.replace(
    /(\/\/[^\n]*)/g,
    '<span class="code-comment">$1</span>'
  );
  result = result.replace(
    /(\/\*[\s\S]*?\*\/)/g,
    '<span class="code-comment">$1</span>'
  );
  result = result.replace(
    /(&quot;[^&]*?&quot;)/g,
    '<span class="code-string">$1</span>'
  );

  const keywords = [
    "public",
    "private",
    "protected",
    "class",
    "interface",
    "static",
    "final",
    "void",
    "int",
    "long",
    "boolean",
    "char",
    "String",
    "return",
    "new",
    "if",
    "else",
    "for",
    "while",
    "import",
    "true",
    "false",
    "null",
    "this",
  ];
  const kwRegex = new RegExp(`\\b(${keywords.join("|")})\\b(?![^<]*>)`, "g");
  result = result.replace(kwRegex, '<span class="code-keyword">$1</span>');
  result = result.replace(
    /\b(\d+)\b(?![^<]*>)/g,
    '<span class="code-number">$1</span>'
  );
  return result;
}

function runStaticCoachCheck(problem: PracticeProblem, code: string): string[] {
  const notes: string[] = [];
  if (code.trim() === problem.starterCode.trim()) {
    notes.push(
      "⚠️ Bạn vẫn đang giữ nguyên code khung mẫu ban đầu. Hãy viết logic giải trước khi kiểm tra nhé!"
    );
    return notes;
  }

  if (/\bnew\s+Stack\s*</.test(code)) {
    notes.push(
      "💡 Góp ý Clean Java: Bạn đang dùng `java.util.Stack` (legacy synchronized). Trong phỏng vấn Java hiện đại, hãy đổi sang `Deque<...> stack = new ArrayDeque<>()` để nhanh hơn!"
    );
  }
  if (/\(\s*left\s*\+\s*right\s*\)\s*\/\s*2/.test(code)) {
    notes.push(
      "⚠️ Cảnh báo tràn số (Overflow): `(left + right) / 2` có thể tràn kiểu `int` khi mảng lớn. Hãy viết `left + (right - left) / 2`."
    );
  }
  const forMatches = code.match(/\bfor\s*\(/g) || [];
  if (
    forMatches.length >= 2 &&
    problem.timeComplexity.includes("O(n)") &&
    !problem.timeComplexity.includes("amount") &&
    !problem.timeComplexity.includes("m * n")
  ) {
    notes.push(
      "🔍 Phát hiện nhiều vòng lặp `for`: Bài này có mục tiêu độ phức tạp `" +
        problem.timeComplexity +
        "`. Hãy kiểm tra xem 2 vòng `for` của bạn đang nối tiếp nhau O(n) hay lồng nhau O(n²) nhé!"
    );
  }
  if (/\.get\s*\(\s*\w+\s*\)/.test(code) && /LinkedList/.test(code)) {
    notes.push(
      "⚠️ Cảnh báo hiệu năng: Tránh gọi `.get(i)` trên `LinkedList` bên trong vòng lặp vì tốn O(n²)."
    );
  }

  if (notes.length === 0) {
    notes.push(
      "✅ Cấu trúc code sạch, không phát hiện anti-pattern Java phổ biến! Hãy tự nhẩm lại các Edge Cases ở khung bên trên hoặc bấm '🤖 AI Tech Lead Review' để chấm chi tiết từng test case."
    );
  }
  return notes;
}

export default function AlgoPracticeTab() {
  const [selectedId, setSelectedId] = useState<string>(PRACTICE_PROBLEMS[0].id);
  const [tierFilter, setTierFilter] = useState<
    "all" | "due" | PracticeTier
  >("all");
  const [search, setSearch] = useState("");
  const [revealedHints, setRevealedHints] = useState<Record<string, number>>(
    {}
  );
  const [showSolution, setShowSolution] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [coachNotes, setCoachNotes] = useState<Record<string, string[]>>({});

  // AI Reviewer states (BYOK Gemini)
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem(GEMINI_KEY_STORAGE) || "";
  });
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiFeedback, setAiFeedback] = useState<Record<string, string>>({});

  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const raw = localStorage.getItem(SOLVED_STORAGE_KEY);
      if (raw) return new Set(JSON.parse(raw));
    } catch {
      // ignore
    }
    return new Set();
  });

  const [srsMap, setSrsMap] = useState<Record<string, SrsEntry>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem(SRS_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {};
  });

  const [streak, setStreak] = useState<StreakState>(() => {
    if (typeof window === "undefined") return { count: 0, lastDate: "" };
    try {
      const raw = localStorage.getItem(STREAK_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { count: 0, lastDate: "" };
  });

  const [userCodes, setUserCodes] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem(CODE_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        SOLVED_STORAGE_KEY,
        JSON.stringify(Array.from(solvedIds))
      );
    } catch {
      // ignore
    }
  }, [solvedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(srsMap));
    } catch {
      // ignore
    }
  }, [srsMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(streak));
    } catch {
      // ignore
    }
  }, [streak]);

  useEffect(() => {
    try {
      localStorage.setItem(CODE_STORAGE_KEY, JSON.stringify(userCodes));
    } catch {
      // ignore
    }
  }, [userCodes]);

  const recordDailyActivity = () => {
    const today = getTodayStr();
    const yesterday = getYesterdayStr();
    setStreak((prev) => {
      if (prev.lastDate === today) return prev;
      if (prev.lastDate === yesterday) {
        return { count: prev.count + 1, lastDate: today };
      }
      return { count: 1, lastDate: today };
    });
  };

  const nowMs = Date.now();
  const dueProblemIds = useMemo(() => {
    const due = new Set<string>();
    for (const [id, entry] of Object.entries(srsMap)) {
      if (entry.nextReviewMs <= nowMs) {
        due.add(id);
      }
    }
    return due;
  }, [srsMap, nowMs]);

  const filteredProblems = useMemo(() => {
    return PRACTICE_PROBLEMS.filter((p) => {
      if (tierFilter === "due" && !dueProblemIds.has(p.id)) return false;
      if (
        tierFilter !== "all" &&
        tierFilter !== "due" &&
        p.tier !== tierFilter
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.pattern.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tierFilter, search, dueProblemIds]);

  const activeProblem: PracticeProblem = useMemo(() => {
    return (
      PRACTICE_PROBLEMS.find((p) => p.id === selectedId) || PRACTICE_PROBLEMS[0]
    );
  }, [selectedId]);

  const currentCode =
    userCodes[activeProblem.id] ?? activeProblem.starterCode;

  const markSolvedOrReviewed = (id: string) => {
    recordDailyActivity();
    setSolvedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setSrsMap((prev) => {
      const existing = prev[id];
      const nextStage = existing
        ? Math.min(SRS_INTERVAL_DAYS.length - 1, existing.stage + 1)
        : 0;
      const days = SRS_INTERVAL_DAYS[nextStage];
      return {
        ...prev,
        [id]: {
          stage: nextStage,
          nextReviewMs: Date.now() + days * 86400_000,
        },
      };
    });
  };

  const unmarkSolved = (id: string) => {
    setSolvedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setSrsMap((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const revealNextHint = (problem: PracticeProblem) => {
    setRevealedHints((prev) => {
      const curr = prev[problem.id] ?? 0;
      if (curr >= problem.hints.length) return prev;
      return { ...prev, [problem.id]: curr + 1 };
    });
  };

  const resetStarterCode = () => {
    setUserCodes((prev) => {
      const copy = { ...prev };
      delete copy[activeProblem.id];
      return copy;
    });
  };

  const copySolution = () => {
    navigator.clipboard.writeText(activeProblem.solutionCode);
    setCopiedId(activeProblem.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveGeminiKey = (val: string) => {
    setGeminiKey(val);
    if (typeof window !== "undefined") {
      if (val.trim()) localStorage.setItem(GEMINI_KEY_STORAGE, val.trim());
      else localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  };

  const handleAiSocraticReview = async () => {
    if (!geminiKey.trim()) {
      setShowKeyModal(true);
      return;
    }
    setAiLoading(true);
    try {
      const prompt = `Bạn là một Senior Java Tech Lead đang phỏng vấn ứng viên theo phương pháp Socratic.
Đề bài: ${activeProblem.title}
Mô tả: ${activeProblem.description}
Ràng buộc: ${activeProblem.constraints.join(", ")}
Độ phức tạp kỳ vọng: Time ${activeProblem.timeComplexity}, Space ${activeProblem.spaceComplexity}.

Code Java hiện tại của ứng viên:
\`\`\`java
${currentCode}
\`\`\`

Hãy nhận xét ngắn gọn bằng Tiếng Việt (dưới 180 từ) theo 3 ý:
1. Đúng/Sai & Edge Cases: Code hiện tại chạy đúng với ví dụ chuẩn chưa? Có sập ở edge case nào không?
2. Độ phức tạp Time & Space hiện tại của code ứng viên.
3. Câu hỏi gợi mở Socratic (KHÔNG viết sẵn full code lời giải hộ ứng viên!).`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey.trim())}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || "Lỗi gọi Gemini API");
      }
      const reply =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Không nhận được phản hồi từ AI.";
      setAiFeedback((prev) => ({ ...prev, [activeProblem.id]: reply }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Lỗi kết nối AI";
      setAiFeedback((prev) => ({
        ...prev,
        [activeProblem.id]: `⚠️ Không thể gọi Gemini API: ${msg}. Kiểm tra lại API Key trong nút ⚙️ AI Key.`,
      }));
    } finally {
      setAiLoading(false);
    }
  };

  const tierBadgeLabel: Record<PracticeTier, string> = {
    starter: "🌱 Mất gốc",
    easy: "🟢 Easy",
    medium: "🟡 Medium",
    hard: "🔴 Hard",
  };

  const solvedPercent = Math.round(
    (solvedIds.size / PRACTICE_PROBLEMS.length) * 100
  );

  const activeSrs = srsMap[activeProblem.id];
  const nextReviewDaysLeft = activeSrs
    ? Math.max(0, Math.ceil((activeSrs.nextReviewMs - nowMs) / 86400_000))
    : null;

  return (
    <div className="practice-container">
      {/* ── TOP STATS & FILTER BAR ── */}
      <div className="practice-header-card">
        <div className="practice-header-top">
          <div>
            <h2 className="algo-overview-title">
              💻 Luyện Bài Tập + Ôn Tập Ngắt Quãng + AI Tech Lead
            </h2>
            <p className="algo-overview-subtitle">
              Tự động nhắc ôn lại theo chu kỳ <strong>1 – 3 – 7 – 14 ngày</strong> chống quên pattern, tích hợp phân tích code Java & phỏng vấn Socratic.
            </p>
          </div>
          <div className="practice-top-badges">
            <div className="streak-pill" title="Chuỗi ngày luyện tập liên tiếp">
              🔥 Streak: <strong>{streak.count} ngày</strong>
            </div>
            <div className="practice-progress-pill">
              <span>Đã giải:</span>
              <strong>
                {solvedIds.size}/{PRACTICE_PROBLEMS.length} ({solvedPercent}%)
              </strong>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowKeyModal((v) => !v)}
            >
              ⚙️ AI Key {geminiKey ? "✅" : ""}
            </button>
          </div>
        </div>

        {/* Optional Gemini API Key Drawer */}
        {showKeyModal && (
          <div className="ai-key-drawer">
            <div className="ai-key-info">
              <strong>🤖 Cấu hình Gemini API Key (Miễn phí - Lưu cục bộ trên trình duyệt của bạn):</strong>
              <span>
                Lấy key miễn phí tại{" "}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                >
                  Google AI Studio ↗
                </a>{" "}
                để bật tính năng <em>AI Tech Lead Review Socratic</em>.
              </span>
            </div>
            <div className="ai-key-row">
              <input
                type="password"
                className="practice-search-input"
                placeholder="Dán Gemini API Key (AIzaSy...)"
                value={geminiKey}
                onChange={(e) => handleSaveGeminiKey(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowKeyModal(false)}
              >
                Lưu & Đóng
              </button>
            </div>
          </div>
        )}

        <div className="practice-controls">
          <div className="algo-filter-pills">
            {(
              ["all", "due", "starter", "easy", "medium", "hard"] as const
            ).map((tier) => (
              <button
                key={tier}
                type="button"
                className={`kb-filter-pill ${tierFilter === tier ? "active" : ""}`}
                onClick={() => setTierFilter(tier)}
              >
                {tier === "all" && `Tất cả (${PRACTICE_PROBLEMS.length})`}
                {tier === "due" && `🔔 Cần ôn hôm nay (${dueProblemIds.size})`}
                {tier === "starter" && "🌱 Mất gốc (4)"}
                {tier === "easy" && "🟢 Easy (5)"}
                {tier === "medium" && "🟡 Medium (6)"}
                {tier === "hard" && "🔴 Hard (1)"}
              </button>
            ))}
          </div>
          <input
            type="text"
            className="practice-search-input"
            placeholder="Tìm bài tập hoặc pattern (HashMap, Two Pointers...)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* ── SPLIT WORKSPACE ── */}
      <div className="practice-workspace">
        {/* Left Sidebar */}
        <aside className="practice-sidebar">
          {filteredProblems.length === 0 ? (
            <div className="practice-empty">
              {tierFilter === "due"
                ? "🎉 Tuyệt vời! Hôm nay không có bài nào đến hạn cần ôn lại."
                : "Không tìm thấy bài toán phù hợp."}
            </div>
          ) : (
            filteredProblems.map((p) => {
              const isSelected = p.id === activeProblem.id;
              const isSolved = solvedIds.has(p.id);
              const isDue = dueProblemIds.has(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`practice-list-item ${isSelected ? "active" : ""} ${isSolved ? "solved" : ""}`}
                >
                  <div className="practice-list-top">
                    <span className="practice-num">
                      {isDue ? "🔔" : isSolved ? "✅" : `#${p.number}`}
                    </span>
                    <span className="practice-list-title">{p.title}</span>
                  </div>
                  <div className="practice-list-meta">
                    <span className={`practice-tier tier-${p.tier}`}>
                      {tierBadgeLabel[p.tier]}
                    </span>
                    <span className="algo-pattern-tag">{p.pattern}</span>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Right Detail Panel */}
        <div className="practice-detail">
          <div className="practice-detail-header">
            <div>
              <div className="practice-detail-badges">
                <span className={`practice-tier tier-${activeProblem.tier}`}>
                  {tierBadgeLabel[activeProblem.tier]}
                </span>
                <span className="algo-pattern-tag">
                  {activeProblem.pattern}
                </span>
                <span className="algo-mins">
                  ⏱️ ~{activeProblem.estimatedMinutes} phút
                </span>
                {activeSrs && (
                  <span className="srs-badge">
                    🧠 Chu kỳ ôn #{activeSrs.stage + 1} (
                    {nextReviewDaysLeft === 0
                      ? "Đến hạn ôn hôm nay!"
                      : `Ôn lại sau ${nextReviewDaysLeft} ngày`}
                    )
                  </span>
                )}
              </div>
              <h3 className="practice-detail-title">
                #{activeProblem.number}. {activeProblem.title}
              </h3>
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {solvedIds.has(activeProblem.id) ? (
                <>
                  <button
                    type="button"
                    onClick={() => markSolvedOrReviewed(activeProblem.id)}
                    className="btn btn-solved"
                  >
                    🔄 Đã ôn lại (+Tăng chu kỳ nhớ)
                  </button>
                  <button
                    type="button"
                    onClick={() => unmarkSolved(activeProblem.id)}
                    className="btn btn-secondary"
                  >
                    Bỏ dấu
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => markSolvedOrReviewed(activeProblem.id)}
                  className="btn btn-primary"
                >
                  ☑️ Đánh dấu đã giải (+Lưu lịch ôn)
                </button>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="practice-section">
            <h4 className="practice-sec-title">📋 Đề bài</h4>
            <p className="practice-desc">{activeProblem.description}</p>
          </div>

          {/* Examples */}
          <div className="practice-section">
            <h4 className="practice-sec-title">🧪 Ví dụ minh họa</h4>
            <div className="practice-examples">
              {activeProblem.examples.map((ex, i) => (
                <div key={i} className="practice-example-box">
                  <div>
                    <strong>Input:</strong> <code>{ex.input}</code>
                  </div>
                  <div>
                    <strong>Output:</strong> <code>{ex.output}</code>
                  </div>
                  {ex.explanation && (
                    <div className="practice-ex-note">
                      <strong>Giải thích:</strong> {ex.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Constraints & Edge cases */}
          <div className="practice-two-cols">
            <div className="practice-mini-card">
              <h4 className="practice-sec-title">📏 Ràng buộc</h4>
              <ul className="practice-ul">
                {activeProblem.constraints.map((c, i) => (
                  <li key={i}>
                    <code>{c}</code>
                  </li>
                ))}
              </ul>
            </div>
            <div className="practice-mini-card">
              <h4 className="practice-sec-title">⚠️ Edge Cases cần chú ý</h4>
              <ul className="practice-ul">
                {activeProblem.edgeCases.map((ec, i) => (
                  <li key={i}>{ec}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Progressive Hints */}
          <div className="practice-section">
            <div className="practice-hint-header">
              <h4 className="practice-sec-title">💡 Gợi ý từng bước</h4>
              {(revealedHints[activeProblem.id] ?? 0) <
                activeProblem.hints.length && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => revealNextHint(activeProblem)}
                >
                  Mở gợi ý {(revealedHints[activeProblem.id] ?? 0) + 1}/
                  {activeProblem.hints.length}
                </button>
              )}
            </div>
            {(revealedHints[activeProblem.id] ?? 0) > 0 && (
              <div className="practice-hints-list">
                {activeProblem.hints
                  .slice(0, revealedHints[activeProblem.id] ?? 0)
                  .map((h, i) => (
                    <div key={i} className="algo-hint-box">
                      <strong>Gợi ý {i + 1}:</strong> {h}
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Java Code Scratchpad + Coach Buttons */}
          <div className="practice-section">
            <div className="qna-code-header">
              <span className="qna-code-lang">
                ☕ JAVA WORKSPACE (Tự code & phân tích)
              </span>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="code-copy-btn"
                  onClick={() =>
                    setCoachNotes((prev) => ({
                      ...prev,
                      [activeProblem.id]: runStaticCoachCheck(
                        activeProblem,
                        currentCode
                      ),
                    }))
                  }
                >
                  🧪 Phân tích Code nhanh
                </button>
                <button
                  type="button"
                  className="code-copy-btn ai-review-btn"
                  onClick={handleAiSocraticReview}
                  disabled={aiLoading}
                >
                  {aiLoading
                    ? "⏳ AI đang chấm..."
                    : "🤖 AI Tech Lead Review"}
                </button>
                <button
                  type="button"
                  className="code-copy-btn"
                  onClick={resetStarterCode}
                >
                  ↺ Reset mẫu
                </button>
                <button
                  type="button"
                  className="code-copy-btn"
                  onClick={() =>
                    setShowSolution((prev) => ({
                      ...prev,
                      [activeProblem.id]: !prev[activeProblem.id],
                    }))
                  }
                >
                  {showSolution[activeProblem.id]
                    ? "🙈 Ẩn lời giải"
                    : "👁️ Xem lời giải chuẩn"}
                </button>
              </div>
            </div>
            <textarea
              className="practice-code-editor"
              value={currentCode}
              onChange={(e) =>
                setUserCodes((prev) => ({
                  ...prev,
                  [activeProblem.id]: e.target.value,
                }))
              }
              spellCheck={false}
              rows={11}
            />
          </div>

          {/* Static Coach Feedback */}
          {coachNotes[activeProblem.id] && (
            <div className="coach-feedback-box">
              <strong>🧪 Kết quả kiểm tra nhanh Java Heuristics:</strong>
              <ul className="practice-ul">
                {coachNotes[activeProblem.id].map((n, idx) => (
                  <li key={idx}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          {/* AI Socratic Reviewer Feedback */}
          {aiFeedback[activeProblem.id] && (
            <div className="ai-feedback-box">
              <div className="ai-feedback-title">
                🎙️ Nhận xét từ AI Senior Java Tech Lead (Socratic Mode):
              </div>
              <pre className="ai-feedback-text">
                {aiFeedback[activeProblem.id]}
              </pre>
            </div>
          )}

          {/* Official Solution */}
          {showSolution[activeProblem.id] && (
            <div className="practice-solution-box">
              <div className="practice-solution-meta">
                <span>
                  ⏱️ Time: <code>{activeProblem.timeComplexity}</code>
                </span>
                <span>
                  💾 Space: <code>{activeProblem.spaceComplexity}</code>
                </span>
                <button
                  type="button"
                  className="code-copy-btn"
                  onClick={copySolution}
                >
                  {copiedId === activeProblem.id
                    ? "✅ Copied!"
                    : "📋 Copy lời giải"}
                </button>
              </div>
              <p className="practice-solution-note">
                {activeProblem.solutionExplanation}
              </p>
              <pre className="code-block">
                <code
                  dangerouslySetInnerHTML={{
                    __html: highlightJava(activeProblem.solutionCode),
                  }}
                />
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
