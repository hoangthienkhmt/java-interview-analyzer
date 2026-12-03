"use client";

import { useState, useEffect, useMemo } from "react";
import {
  ALGO_ROADMAP_PHASES,
  AlgoDifficulty,
  AlgoPhase,
} from "@/lib/algoRoadmapData";
import { KNOWLEDGE_BASE } from "@/lib/knowledgeBase";

const STORAGE_KEY = "java-algo-roadmap-completed-v1";

interface AlgoRoadmapTabProps {
  onOpenKnowledgeTopic: (topicId: string) => void;
}

export default function AlgoRoadmapTab({
  onOpenKnowledgeTopic,
}: AlgoRoadmapTabProps) {
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const arr = JSON.parse(saved);
        if (Array.isArray(arr)) return new Set(arr);
      }
    } catch {
      // ignore storage errors
    }
    return new Set();
  });

  const [expandedPhases, setExpandedPhases] = useState<Set<string>>(
    () => new Set(["phase-1-foundation"])
  );
  const [levelFilter, setLevelFilter] = useState<"all" | AlgoDifficulty>("all");
  const [expandedHints, setExpandedHints] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(Array.from(completedIds))
      );
    } catch {
      // ignore storage errors
    }
  }, [completedIds]);

  const toggleItem = (id: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const togglePhase = (phaseId: string) => {
    setExpandedPhases((prev) => {
      const next = new Set(prev);
      if (next.has(phaseId)) next.delete(phaseId);
      else next.add(phaseId);
      return next;
    });
  };

  const toggleHint = (problemId: string) => {
    setExpandedHints((prev) => {
      const next = new Set(prev);
      if (next.has(problemId)) next.delete(problemId);
      else next.add(problemId);
      return next;
    });
  };

  const resetProgress = () => {
    setCompletedIds(new Set());
  };

  const stats = useMemo(() => {
    let totalLessons = 0;
    let doneLessons = 0;
    let totalProblems = 0;
    let doneProblems = 0;
    let totalHours = 0;

    for (const phase of ALGO_ROADMAP_PHASES) {
      totalHours += phase.estimatedHours;
      totalLessons += phase.lessons.length;
      totalProblems += phase.problems.length;
      for (const l of phase.lessons) {
        if (completedIds.has(l.id)) doneLessons++;
      }
      for (const p of phase.problems) {
        if (completedIds.has(p.id)) doneProblems++;
      }
    }

    const totalItems = totalLessons + totalProblems;
    const doneItems = doneLessons + doneProblems;
    const percent = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

    return {
      totalLessons,
      doneLessons,
      totalProblems,
      doneProblems,
      totalHours,
      percent,
    };
  }, [completedIds]);

  const filteredPhases = useMemo(() => {
    if (levelFilter === "all") return ALGO_ROADMAP_PHASES;
    return ALGO_ROADMAP_PHASES.filter((p) => p.level === levelFilter);
  }, [levelFilter]);

  const getPhaseProgress = (phase: AlgoPhase) => {
    const total = phase.lessons.length + phase.problems.length;
    let done = 0;
    for (const l of phase.lessons) if (completedIds.has(l.id)) done++;
    for (const p of phase.problems) if (completedIds.has(p.id)) done++;
    return {
      done,
      total,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  };

  const topicTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of KNOWLEDGE_BASE) {
      map[t.id] = `${t.icon} ${t.title}`;
    }
    return map;
  }, []);

  const difficultyLabel: Record<AlgoDifficulty, string> = {
    easy: "Cơ bản",
    medium: "Trung bình",
    hard: "Nâng cao",
  };

  return (
    <div className="algo-roadmap-container">
      {/* ── OVERVIEW BANNER ── */}
      <div className="algo-overview-card">
        <div className="algo-overview-top">
          <div>
            <h2 className="algo-overview-title">
              🧭 Lộ trình học Thuật toán & Cấu trúc dữ liệu (Java)
            </h2>
            <p className="algo-overview-subtitle">
              6 giai đoạn từ Big-O cơ bản đến Graph, Dynamic Programming & System Data Structures — tích hợp trực tiếp với kho Q&A Java.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary algo-reset-btn"
            onClick={resetProgress}
            disabled={completedIds.size === 0}
          >
            ↺ Reset tiến độ
          </button>
        </div>

        {/* Overall progress bar */}
        <div className="algo-progress-wrap">
          <div className="algo-progress-header">
            <span>Tiến độ tổng thể</span>
            <span className="algo-progress-pct">{stats.percent}%</span>
          </div>
          <div className="algo-progress-track">
            <div
              className="algo-progress-fill"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>

        {/* Summary stats */}
        <div className="algo-summary-grid">
          <div className="algo-summary-item">
            <span className="algo-summary-val">6 Giai đoạn</span>
            <span className="algo-summary-lbl">Từ Easy → Hard</span>
          </div>
          <div className="algo-summary-item">
            <span className="algo-summary-val">
              {stats.doneLessons}/{stats.totalLessons}
            </span>
            <span className="algo-summary-lbl">Chủ đề đã học</span>
          </div>
          <div className="algo-summary-item">
            <span className="algo-summary-val">
              {stats.doneProblems}/{stats.totalProblems}
            </span>
            <span className="algo-summary-lbl">Bài tập đã giải</span>
          </div>
          <div className="algo-summary-item">
            <span className="algo-summary-val">~{stats.totalHours}h</span>
            <span className="algo-summary-lbl">Tổng thời lượng ước tính</span>
          </div>
        </div>
      </div>

      {/* ── LEVEL FILTER BAR ── */}
      <div className="algo-filter-bar">
        <div className="algo-filter-pills">
          {(["all", "easy", "medium", "hard"] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              id={`algo-filter-${lvl}`}
              className={`kb-filter-pill ${levelFilter === lvl ? "active" : ""}`}
              onClick={() => setLevelFilter(lvl)}
            >
              {lvl === "all" && "🎯 Tất cả (6 Phases)"}
              {lvl === "easy" && "🟢 Cơ bản"}
              {lvl === "medium" && "🟡 Trung bình"}
              {lvl === "hard" && "🔴 Nâng cao"}
            </button>
          ))}
        </div>
        <div className="algo-expand-controls">
          <button
            type="button"
            className="algo-text-btn"
            onClick={() =>
              setExpandedPhases(new Set(ALGO_ROADMAP_PHASES.map((p) => p.id)))
            }
          >
            Mở tất cả
          </button>
          <button
            type="button"
            className="algo-text-btn"
            onClick={() => setExpandedPhases(new Set())}
          >
            Thu gọn
          </button>
        </div>
      </div>

      {/* ── PHASE TIMELINE ── */}
      <div className="algo-phases-list">
        {filteredPhases.map((phase) => {
          const isExpanded = expandedPhases.has(phase.id);
          const prog = getPhaseProgress(phase);

          return (
            <section
              key={phase.id}
              className={`algo-phase-card ${isExpanded ? "expanded" : ""}`}
              style={{ "--phase-color": phase.color } as React.CSSProperties}
            >
              {/* Phase Header */}
              <div
                className="algo-phase-header"
                onClick={() => togglePhase(phase.id)}
                id={`algo-${phase.id}`}
              >
                <div className="algo-phase-left">
                  <div className="algo-step-badge">
                    <span>{phase.icon}</span>
                    <span>B{phase.step}</span>
                  </div>
                  <div className="algo-phase-info">
                    <div className="algo-phase-title-row">
                      <h3 className="algo-phase-title">{phase.title}</h3>
                      <span className={`algo-diff-badge diff-${phase.level}`}>
                        {difficultyLabel[phase.level]}
                      </span>
                    </div>
                    <p className="algo-phase-subtitle">{phase.subtitle}</p>
                  </div>
                </div>

                <div className="algo-phase-right">
                  <div className="algo-phase-meta">
                    <span className="algo-phase-hours">
                      ⏱️ ~{phase.estimatedHours}h
                    </span>
                    <span className="algo-phase-prog-text">
                      {prog.done}/{prog.total} ({prog.percent}%)
                    </span>
                  </div>
                  <div className="algo-mini-track">
                    <div
                      className="algo-mini-fill"
                      style={{
                        width: `${prog.percent}%`,
                        background: phase.color,
                      }}
                    />
                  </div>
                  <span className="topic-expand-icon">
                    {isExpanded ? "▴" : "▾"}
                  </span>
                </div>
              </div>

              {/* Phase Body */}
              {isExpanded && (
                <div className="algo-phase-body">
                  {/* Java APIs & Linked Knowledge */}
                  <div className="algo-meta-strip">
                    <div className="algo-apis">
                      <span className="algo-strip-label">☕ Java APIs:</span>
                      {phase.javaApis.map((api) => (
                        <code key={api} className="inline-code">
                          {api}
                        </code>
                      ))}
                    </div>
                    <div className="algo-linked-topics">
                      {phase.linkedTopicIds.map((tid) => (
                        <button
                          key={tid}
                          type="button"
                          className="algo-knowledge-link"
                          onClick={() => onOpenKnowledgeTopic(tid)}
                        >
                          {topicTitleMap[tid] || tid} ↗
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Two-column content: Lessons + Practice Problems */}
                  <div className="algo-columns">
                    {/* Lessons checklist */}
                    <div className="algo-col">
                      <h4 className="algo-col-title">
                        📖 Kiến thức cốt lõi ({phase.lessons.length})
                      </h4>
                      <div className="algo-checklist">
                        {phase.lessons.map((lesson) => {
                          const checked = completedIds.has(lesson.id);
                          return (
                            <label
                              key={lesson.id}
                              className={`algo-check-item ${checked ? "done" : ""}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleItem(lesson.id)}
                                className="algo-checkbox"
                              />
                              <div className="algo-check-content">
                                <div className="algo-check-top">
                                  <span className="algo-check-title">
                                    {lesson.title}
                                  </span>
                                  <span className="algo-mins">
                                    ~{lesson.estimatedMinutes}m
                                  </span>
                                </div>
                                <p className="algo-check-desc">
                                  {lesson.description}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Practice Problems checklist */}
                    <div className="algo-col">
                      <h4 className="algo-col-title">
                        💻 Bài tập thực hành kinh điển ({phase.problems.length})
                      </h4>
                      <div className="algo-problems-list">
                        {phase.problems.map((prob) => {
                          const checked = completedIds.has(prob.id);
                          const hintOpen = expandedHints.has(prob.id);
                          return (
                            <div
                              key={prob.id}
                              className={`algo-problem-item ${checked ? "done" : ""}`}
                            >
                              <div className="algo-problem-row">
                                <label className="algo-problem-label">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleItem(prob.id)}
                                    className="algo-checkbox"
                                  />
                                  <span className="algo-problem-title">
                                    {prob.title}
                                  </span>
                                </label>
                                <div className="algo-problem-badges">
                                  <span className="algo-pattern-tag">
                                    {prob.pattern}
                                  </span>
                                  <span
                                    className={`algo-diff-badge diff-${prob.difficulty}`}
                                  >
                                    {prob.difficulty}
                                  </span>
                                  <button
                                    type="button"
                                    className="algo-hint-btn"
                                    onClick={() => toggleHint(prob.id)}
                                  >
                                    {hintOpen ? "Ẩn gợi ý" : "💡 Gợi ý"}
                                  </button>
                                </div>
                              </div>
                              {hintOpen && (
                                <div className="algo-hint-box">{prob.hint}</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Phase Footer CTA */}
                  <div className="algo-phase-footer">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onOpenKnowledgeTopic(phase.primaryTopicId)}
                    >
                      📚 Xem lý thuyết & Code Java cho Giai đoạn {phase.step}
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
