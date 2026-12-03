"use client";

import { useState, useEffect, useMemo } from "react";
import {
  PRACTICE_PROBLEMS,
  PracticeProblem,
  PracticeTier,
} from "@/lib/algoProblemsData";

const SOLVED_STORAGE_KEY = "java-algo-practice-solved-v1";
const CODE_STORAGE_KEY = "java-algo-practice-code-v1";

function highlightJava(code: string): string {
  let result = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  result = result.replace(/(\/\/[^\n]*)/g, '<span class="code-comment">$1</span>');
  result = result.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="code-comment">$1</span>');
  result = result.replace(/(&quot;[^&]*?&quot;)/g, '<span class="code-string">$1</span>');

  const keywords = [
    "public", "private", "protected", "class", "interface", "static", "final",
    "void", "int", "long", "boolean", "char", "String", "return", "new",
    "if", "else", "for", "while", "import", "true", "false", "null", "this",
  ];
  const kwRegex = new RegExp(`\\b(${keywords.join("|")})\\b(?![^<]*>)`, "g");
  result = result.replace(kwRegex, '<span class="code-keyword">$1</span>');
  result = result.replace(/\b(\d+)\b(?![^<]*>)/g, '<span class="code-number">$1</span>');
  return result;
}

export default function AlgoPracticeTab() {
  const [selectedId, setSelectedId] = useState<string>(PRACTICE_PROBLEMS[0].id);
  const [tierFilter, setTierFilter] = useState<"all" | PracticeTier>("all");
  const [search, setSearch] = useState("");
  const [revealedHints, setRevealedHints] = useState<Record<string, number>>({});
  const [showSolution, setShowSolution] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
      localStorage.setItem(CODE_STORAGE_KEY, JSON.stringify(userCodes));
    } catch {
      // ignore
    }
  }, [userCodes]);

  const filteredProblems = useMemo(() => {
    return PRACTICE_PROBLEMS.filter((p) => {
      if (tierFilter !== "all" && p.tier !== tierFilter) return false;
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
  }, [tierFilter, search]);

  const activeProblem: PracticeProblem = useMemo(() => {
    return (
      PRACTICE_PROBLEMS.find((p) => p.id === selectedId) || PRACTICE_PROBLEMS[0]
    );
  }, [selectedId]);

  const currentCode =
    userCodes[activeProblem.id] ?? activeProblem.starterCode;

  const toggleSolved = (id: string) => {
    setSolvedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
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

  const tierBadgeLabel: Record<PracticeTier, string> = {
    starter: "🌱 Mất gốc",
    easy: "🟢 Easy",
    medium: "🟡 Medium",
    hard: "🔴 Hard",
  };

  const solvedPercent = Math.round(
    (solvedIds.size / PRACTICE_PROBLEMS.length) * 100
  );

  return (
    <div className="practice-container">
      {/* ── TOP STATS & FILTER BAR ── */}
      <div className="practice-header-card">
        <div className="practice-header-top">
          <div>
            <h2 className="algo-overview-title">
              💻 Bộ Bài Tập Luyện Thuật Toán (Java)
            </h2>
            <p className="algo-overview-subtitle">
              {PRACTICE_PROBLEMS.length} bài tập chọn lọc từ mức <strong>Mất gốc</strong> đến <strong>Phỏng vấn thực tế</strong>, có gợi ý từng bước & code mẫu Java.
            </p>
          </div>
          <div className="practice-progress-pill">
            <span>Đã giải:</span>
            <strong>
              {solvedIds.size}/{PRACTICE_PROBLEMS.length} ({solvedPercent}%)
            </strong>
          </div>
        </div>

        <div className="practice-controls">
          <div className="algo-filter-pills">
            {(["all", "starter", "easy", "medium", "hard"] as const).map(
              (tier) => (
                <button
                  key={tier}
                  type="button"
                  className={`kb-filter-pill ${tierFilter === tier ? "active" : ""}`}
                  onClick={() => setTierFilter(tier)}
                >
                  {tier === "all" && `Tất cả (${PRACTICE_PROBLEMS.length})`}
                  {tier === "starter" && "🌱 Mất gốc (4)"}
                  {tier === "easy" && "🟢 Easy (5)"}
                  {tier === "medium" && "🟡 Medium (6)"}
                  {tier === "hard" && "🔴 Hard (1)"}
                </button>
              )
            )}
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

      {/* ── SPLIT WORKSPACE: PROBLEM LIST + PROBLEM DETAIL/EDITOR ── */}
      <div className="practice-workspace">
        {/* Left Sidebar: Problem List */}
        <aside className="practice-sidebar">
          {filteredProblems.length === 0 ? (
            <div className="practice-empty">Không tìm thấy bài toán phù hợp.</div>
          ) : (
            filteredProblems.map((p) => {
              const isSelected = p.id === activeProblem.id;
              const isSolved = solvedIds.has(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`practice-list-item ${isSelected ? "active" : ""} ${isSolved ? "solved" : ""}`}
                >
                  <div className="practice-list-top">
                    <span className="practice-num">
                      {isSolved ? "✅" : `#${p.number}`}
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

        {/* Right Panel: Problem Description + Code Editor + Hints + Solution */}
        <div className="practice-detail">
          {/* Problem Title Header */}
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
              </div>
              <h3 className="practice-detail-title">
                #{activeProblem.number}. {activeProblem.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => toggleSolved(activeProblem.id)}
              className={`btn ${solvedIds.has(activeProblem.id) ? "btn-solved" : "btn-primary"}`}
            >
              {solvedIds.has(activeProblem.id)
                ? "✅ Đã hoàn thành"
                : "☑️ Đánh dấu đã giải"}
            </button>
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

          {/* Java Code Scratchpad */}
          <div className="practice-section">
            <div className="qna-code-header">
              <span className="qna-code-lang">☕ JAVA WORKSPACE (Tự code & nháp thuật toán)</span>
              <div style={{ display: "flex", gap: "8px" }}>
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
                  {copiedId === activeProblem.id ? "✅ Copied!" : "📋 Copy lời giải"}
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
