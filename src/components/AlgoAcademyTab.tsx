"use client";

import { useState, useEffect, useMemo } from "react";
import { ACADEMY_MODULES, AcademyModule } from "@/lib/algoAcademyData";

const ACADEMY_PROGRESS_KEY = "java-algo-academy-done-v1";
const ACADEMY_CODE_KEY = "java-algo-academy-code-v1";

type SubMode = "lesson" | "quiz" | "exercises";

function highlightJavaCode(code: string): string {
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
    "record",
    "static",
    "final",
    "void",
    "int",
    "double",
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
  ];
  const kwRegex = new RegExp(`\\b(${keywords.join("|")})\\b(?![^<]*>)`, "g");
  result = result.replace(kwRegex, '<span class="code-keyword">$1</span>');
  result = result.replace(
    /\b(\d+(?:\.\d+)?)\b(?![^<]*>)/g,
    '<span class="code-number">$1</span>'
  );
  return result;
}

export default function AlgoAcademyTab() {
  const [activeModId, setActiveModId] = useState<string>(ACADEMY_MODULES[0].id);
  const [subMode, setSubMode] = useState<SubMode>("lesson");
  const [activeExIdx, setActiveExIdx] = useState<number>(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [showExHint, setShowExHint] = useState<Record<string, boolean>>({});
  const [showExSolution, setShowExSolution] = useState<Record<string, boolean>>(
    {}
  );

  const [completedItems, setCompletedItems] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const raw = localStorage.getItem(ACADEMY_PROGRESS_KEY);
      if (raw) return new Set(JSON.parse(raw));
    } catch {
      // ignore
    }
    return new Set();
  });

  const [userExCodes, setUserExCodes] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem(ACADEMY_CODE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        ACADEMY_PROGRESS_KEY,
        JSON.stringify(Array.from(completedItems))
      );
    } catch {
      // ignore
    }
  }, [completedItems]);

  useEffect(() => {
    try {
      localStorage.setItem(ACADEMY_CODE_KEY, JSON.stringify(userExCodes));
    } catch {
      // ignore
    }
  }, [userExCodes]);

  const activeModule: AcademyModule = useMemo(() => {
    return (
      ACADEMY_MODULES.find((m) => m.id === activeModId) || ACADEMY_MODULES[0]
    );
  }, [activeModId]);

  const selectModule = (modId: string) => {
    setActiveModId(modId);
    setSubMode("lesson");
    setActiveExIdx(0);
  };

  const toggleCompleted = (itemId: string) => {
    setCompletedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };

  const totalTrackable = useMemo(() => {
    return ACADEMY_MODULES.reduce(
      (sum, m) => sum + 1 + m.exercises.length,
      0
    );
  }, []);

  const progressPct = Math.round(
    (completedItems.size / Math.max(1, totalTrackable)) * 100
  );

  const currentExercise =
    activeModule.exercises[activeExIdx] || activeModule.exercises[0];

  const quizCorrectCount = activeModule.quiz.filter(
    (q) => quizAnswers[q.id] === q.correctIndex
  ).length;

  return (
    <div className="academy-container">
      {/* ── ACADEMY BANNER ── */}
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">
            🎓 GIÁO TRÌNH DẠY THUẬT TOÁN & JAVA COLLECTIONS FRAMEWORK
          </div>
          <h2 className="algo-overview-title">
            Từ Collections Overview đến Tư duy Giải Thuật Toán
          </h2>
          <p className="algo-overview-subtitle">
            Học theo chuẩn 3 bước của AlgoMaster:{" "}
            <strong>Bài giảng trực quan & Big-O</strong> →{" "}
            <strong>Quiz phản xạ</strong> →{" "}
            <strong>Practice Exercises có khung code Java</strong>.
          </p>
        </div>
        <div className="practice-progress-pill">
          <span>Tiến độ khóa học:</span>
          <strong>
            {completedItems.size}/{totalTrackable} ({progressPct}%)
          </strong>
        </div>
      </div>

      {/* ── MAIN WORKSPACE: CHAPTER SIDEBAR + CONTENT VIEWER ── */}
      <div className="academy-layout">
        {/* Left Sidebar */}
        <aside className="academy-sidebar">
          <div className="academy-sidebar-header">Danh sách chương học</div>
          {ACADEMY_MODULES.map((mod) => {
            const isSelected = mod.id === activeModule.id;
            const lessonDone = completedItems.has(mod.id);
            const doneExCount = mod.exercises.filter((e) =>
              completedItems.has(e.id)
            ).length;
            const allDone =
              lessonDone && doneExCount === mod.exercises.length;

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => selectModule(mod.id)}
                className={`academy-chap-btn ${isSelected ? "active" : ""}`}
              >
                <div className="academy-chap-top">
                  <span className="academy-chap-num">
                    {allDone ? "✅" : `${mod.icon} Chương ${mod.chapter}`}
                  </span>
                  <span className="academy-chap-time">{mod.readTime}</span>
                </div>
                <div className="academy-chap-title">{mod.title}</div>
                <div className="academy-chap-meta">
                  <span className="algo-pattern-tag">{mod.priority}</span>
                  <span className="algo-mins">
                    BT: {doneExCount}/{mod.exercises.length}
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right Main Content */}
        <div className="academy-main">
          {/* Chapter Header & 3-Step Mode Switcher */}
          <div className="academy-mod-header">
            <div>
              <div className="practice-detail-badges">
                <span className="algo-pattern-tag">
                  Chương {activeModule.chapter}
                </span>
                <span className="practice-tier tier-starter">
                  {activeModule.priority}
                </span>
                <span className="algo-mins">⏱️ {activeModule.readTime}</span>
              </div>
              <h3 className="practice-detail-title">{activeModule.title}</h3>
              <p className="academy-mod-sub">{activeModule.subtitle}</p>
            </div>

            <div className="academy-mode-tabs">
              <button
                type="button"
                className={`academy-mode-btn ${subMode === "lesson" ? "active" : ""}`}
                onClick={() => setSubMode("lesson")}
              >
                📖 1. Bài giảng
              </button>
              <button
                type="button"
                className={`academy-mode-btn ${subMode === "quiz" ? "active" : ""}`}
                onClick={() => setSubMode("quiz")}
              >
                🧠 2. Quiz ({activeModule.quiz.length})
              </button>
              <button
                type="button"
                className={`academy-mode-btn ${subMode === "exercises" ? "active" : ""}`}
                onClick={() => setSubMode("exercises")}
              >
                🏋️ 3. Exercises ({activeModule.exercises.length})
              </button>
            </div>
          </div>

          {/* ═════════════════════════════════════════
              SUB-MODE 1: LESSON
          ═════════════════════════════════════════ */}
          {subMode === "lesson" && (
            <div className="academy-lesson-body">
              {/* Hierarchy Diagram if present */}
              {activeModule.hierarchyDiagram && (
                <div className="academy-diagram-box">
                  <div className="academy-box-label">
                    🗺️ Sơ đồ phân cấp kiến trúc (The Shape of the Hierarchy)
                  </div>
                  <pre className="academy-ascii-tree">
                    {activeModule.hierarchyDiagram}
                  </pre>
                </div>
              )}

              {/* Lesson Sections */}
              {activeModule.sections.map((sec, idx) => (
                <div key={idx} className="academy-section-block">
                  <h4 className="academy-sec-heading">{sec.heading}</h4>
                  <p className="academy-sec-text">{sec.body}</p>

                  {sec.bulletPoints && (
                    <ul className="academy-bullet-list">
                      {sec.bulletPoints.map((bp, i) => (
                        <li key={i}>{bp}</li>
                      ))}
                    </ul>
                  )}

                  {sec.callout && (
                    <div className={`academy-callout callout-${sec.callout.type}`}>
                      <strong>💡 {sec.callout.title}:</strong> {sec.callout.text}
                    </div>
                  )}

                  {sec.codeExample && (
                    <div className="academy-code-wrap">
                      <div className="qna-code-header">
                        <span className="qna-code-lang">
                          ☕ {sec.codeExample.title}
                        </span>
                      </div>
                      <pre className="code-block">
                        <code
                          dangerouslySetInnerHTML={{
                            __html: highlightJavaCode(sec.codeExample.code),
                          }}
                        />
                      </pre>
                      {sec.codeExample.output && (
                        <div className="academy-output-box">
                          <span className="academy-output-label">Output:</span>
                          <pre>{sec.codeExample.output}</pre>
                        </div>
                      )}
                      {sec.codeExample.walkthrough && (
                        <p className="academy-walkthrough">
                          🔍 <strong>Giải thích từng bước:</strong>{" "}
                          {sec.codeExample.walkthrough}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {/* Quick Big-O Reference Table if present */}
              {activeModule.bigOTable && (
                <div className="academy-bigo-section">
                  <h4 className="academy-sec-heading">
                    ⚡ Bảng tra cứu nhanh Độ phức tạp Big-O (Quick Big-O Reference)
                  </h4>
                  <div className="academy-table-scroll">
                    <table className="academy-bigo-table">
                      <thead>
                        <tr>
                          {activeModule.bigOTable.headers.map((h) => (
                            <th key={h}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeModule.bigOTable.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx}>
                                {cIdx === 0 ? (
                                  <strong>{cell}</strong>
                                ) : (
                                  <code>{cell}</code>
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="academy-notes-box">
                    <strong>📌 Lưu ý quan trọng rút ra từ bảng Big-O:</strong>
                    <ul className="academy-bullet-list">
                      {activeModule.bigOTable.notes.map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Lesson Footer Actions */}
              <div className="academy-footer-actions">
                <button
                  type="button"
                  onClick={() => toggleCompleted(activeModule.id)}
                  className={`btn ${completedItems.has(activeModule.id) ? "btn-solved" : "btn-secondary"}`}
                >
                  {completedItems.has(activeModule.id)
                    ? "✅ Đã đọc xong bài giảng"
                    : "☑️ Đánh dấu đã đọc xong"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setSubMode("quiz")}
                >
                  Tiếp theo: Làm Quiz kiểm tra ➡️
                </button>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════
              SUB-MODE 2: QUIZ
          ═════════════════════════════════════════ */}
          {subMode === "quiz" && (
            <div className="academy-quiz-body">
              <div className="academy-quiz-score">
                <span>
                  Kết quả hiện tại:{" "}
                  <strong>
                    {quizCorrectCount}/{activeModule.quiz.length} câu đúng
                  </strong>
                </span>
                <button
                  type="button"
                  className="algo-text-btn"
                  onClick={() => setQuizAnswers({})}
                >
                  Làm lại Quiz
                </button>
              </div>

              {activeModule.quiz.map((q, qIdx) => {
                const chosen = quizAnswers[q.id];
                const answered = chosen !== undefined;

                return (
                  <div key={q.id} className="academy-quiz-card">
                    <div className="academy-quiz-q">
                      Câu {qIdx + 1}: {q.question}
                    </div>
                    <div className="academy-quiz-opts">
                      {q.options.map((opt, oIdx) => {
                        let cls = "academy-opt-btn";
                        if (answered) {
                          if (oIdx === q.correctIndex) cls += " correct";
                          else if (oIdx === chosen) cls += " wrong";
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            className={cls}
                            onClick={() =>
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [q.id]: oIdx,
                              }))
                            }
                          >
                            <span className="academy-opt-letter">
                              {String.fromCharCode(65 + oIdx)}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <div className="academy-quiz-exp">
                        <strong>Giải thích:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="academy-footer-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSubMode("lesson")}
                >
                  ⬅️ Quay lại Bài giảng
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setSubMode("exercises")}
                >
                  Tiếp theo: Làm Practice Exercises ➡️
                </button>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════
              SUB-MODE 3: PRACTICE EXERCISES
          ═════════════════════════════════════════ */}
          {subMode === "exercises" && currentExercise && (
            <div className="academy-ex-body">
              {/* Exercise Selector Pills (Exercise 1, Exercise 2...) */}
              <div className="academy-ex-tabs">
                {activeModule.exercises.map((ex, idx) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setActiveExIdx(idx)}
                    className={`kb-filter-pill ${activeExIdx === idx ? "active" : ""}`}
                  >
                    {completedItems.has(ex.id) ? "✅ " : ""}Exercise{" "}
                    {ex.number}
                  </button>
                ))}
              </div>

              <div className="academy-ex-card">
                <div className="practice-detail-header">
                  <h4 className="academy-sec-heading">
                    {currentExercise.title}
                  </h4>
                  <button
                    type="button"
                    onClick={() => toggleCompleted(currentExercise.id)}
                    className={`btn ${completedItems.has(currentExercise.id) ? "btn-solved" : "btn-primary"}`}
                  >
                    {completedItems.has(currentExercise.id)
                      ? "✅ Đã hoàn thành"
                      : "☑️ Đánh dấu hoàn thành"}
                  </button>
                </div>

                <div className="practice-example-box">
                  <div>
                    <strong>📌 Tình huống thực tế:</strong>{" "}
                    {currentExercise.scenario}
                  </div>
                  <div>
                    <strong>🎯 Yêu cầu:</strong> {currentExercise.task}
                  </div>
                  <div>
                    <strong>✅ Kết quả mong đợi:</strong>{" "}
                    <code>{currentExercise.expectedOutput}</code>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className="algo-hint-btn"
                    onClick={() =>
                      setShowExHint((prev) => ({
                        ...prev,
                        [currentExercise.id]: !prev[currentExercise.id],
                      }))
                    }
                  >
                    {showExHint[currentExercise.id]
                      ? "Ẩn gợi ý"
                      : "💡 Xem gợi ý chọn cấu trúc dữ liệu"}
                  </button>
                  {showExHint[currentExercise.id] && (
                    <div className="algo-hint-box" style={{ marginTop: "8px" }}>
                      {currentExercise.hint}
                    </div>
                  )}
                </div>

                {/* Java Editor */}
                <div>
                  <div className="qna-code-header">
                    <span className="qna-code-lang">
                      ☕ KHUNG CODE THỰC HÀNH JAVA
                    </span>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        type="button"
                        className="code-copy-btn"
                        onClick={() =>
                          setUserExCodes((prev) => {
                            const copy = { ...prev };
                            delete copy[currentExercise.id];
                            return copy;
                          })
                        }
                      >
                        ↺ Reset
                      </button>
                      <button
                        type="button"
                        className="code-copy-btn"
                        onClick={() =>
                          setShowExSolution((prev) => ({
                            ...prev,
                            [currentExercise.id]: !prev[currentExercise.id],
                          }))
                        }
                      >
                        {showExSolution[currentExercise.id]
                          ? "🙈 Ẩn đáp án"
                          : "👁️ Xem đáp án chuẩn"}
                      </button>
                    </div>
                  </div>
                  <textarea
                    className="practice-code-editor"
                    rows={10}
                    spellCheck={false}
                    value={
                      userExCodes[currentExercise.id] ??
                      currentExercise.starterCode
                    }
                    onChange={(e) =>
                      setUserExCodes((prev) => ({
                        ...prev,
                        [currentExercise.id]: e.target.value,
                      }))
                    }
                  />
                </div>

                {showExSolution[currentExercise.id] && (
                  <div className="practice-solution-box">
                    <p className="practice-solution-note">
                      🔑 <strong>Bài học cốt lõi:</strong>{" "}
                      {currentExercise.keyTakeaway}
                    </p>
                    <pre className="code-block">
                      <code
                        dangerouslySetInnerHTML={{
                          __html: highlightJavaCode(
                            currentExercise.solutionCode
                          ),
                        }}
                      />
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
