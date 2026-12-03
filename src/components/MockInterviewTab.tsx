"use client";

import { useState, useEffect, useMemo } from "react";
import { KNOWLEDGE_BASE, QnA } from "@/lib/knowledgeBase";
import { useLicense } from "@/lib/useLicense";
import RichText from "@/components/RichText";
import ProGate from "@/components/ProGate";

export const MOCK_HISTORY_KEY = "java-mock-interview-history-v1";
const SECONDS_PER_QUESTION = 120;
const FREE_LIMIT = 5;
const PRO_LIMIT = 20;

type Rating = 0 | 1 | 2;
type Phase = "setup" | "run" | "report";
type Difficulty = "all" | "easy" | "medium" | "hard";

interface MockItem {
  qna: QnA;
  topicId: string;
  topicTitle: string;
  rating: Rating | null;
}

export interface MockSession {
  date: string;
  total: number;
  scorePct: number;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Props {
  onOpenKnowledgeTopic: (topicId: string) => void;
  onGoPricing: () => void;
}

export default function MockInterviewTab({
  onOpenKnowledgeTopic,
  onGoPricing,
}: Props) {
  const { isPro } = useLicense();
  const limit = isPro ? PRO_LIMIT : FREE_LIMIT;

  const [phase, setPhase] = useState<Phase>("setup");
  const [selectedTopics, setSelectedTopics] = useState<Set<string>>(
    () => new Set(KNOWLEDGE_BASE.map((t) => t.id))
  );
  const [difficulty, setDifficulty] = useState<Difficulty>("all");
  const [count, setCount] = useState<number>(5);
  const [items, setItems] = useState<MockItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);
  const [draft, setDraft] = useState("");

  const pool = useMemo(() => {
    const out: MockItem[] = [];
    for (const t of KNOWLEDGE_BASE) {
      if (!selectedTopics.has(t.id)) continue;
      for (const q of t.qnas) {
        if (difficulty !== "all" && q.difficulty !== difficulty) continue;
        out.push({ qna: q, topicId: t.id, topicTitle: t.title, rating: null });
      }
    }
    return out;
  }, [selectedTopics, difficulty]);

  useEffect(() => {
    if (phase !== "run" || revealed) return;
    const t = setInterval(() => {
      setTimeLeft((p) => (p > 0 ? p - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [phase, revealed, idx]);

  useEffect(() => {
    if (phase === "run" && timeLeft === 0) setRevealed(true);
  }, [timeLeft, phase]);

  const toggleTopic = (id: string) => {
    setSelectedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const startInterview = () => {
    const n = Math.min(count, limit, pool.length);
    if (n === 0) return;
    setItems(shuffle(pool).slice(0, n));
    setIdx(0);
    setRevealed(false);
    setTimeLeft(SECONDS_PER_QUESTION);
    setDraft("");
    setPhase("run");
  };

  const finish = (finalItems: MockItem[]) => {
    const total = finalItems.length;
    const score = finalItems.reduce((s, it) => s + (it.rating ?? 0), 0);
    const pct = Math.round((score / (2 * total)) * 100);
    try {
      const raw = localStorage.getItem(MOCK_HISTORY_KEY);
      const hist: MockSession[] = raw ? JSON.parse(raw) : [];
      hist.push({ date: new Date().toISOString(), total, scorePct: pct });
      localStorage.setItem(MOCK_HISTORY_KEY, JSON.stringify(hist.slice(-20)));
    } catch {
      // ignore
    }
    setPhase("report");
  };

  const rate = (r: Rating) => {
    const next = items.map((it, i) => (i === idx ? { ...it, rating: r } : it));
    setItems(next);
    if (idx >= next.length - 1) {
      finish(next);
    } else {
      setIdx(idx + 1);
      setRevealed(false);
      setTimeLeft(SECONDS_PER_QUESTION);
      setDraft("");
    }
  };

  const report = useMemo(() => {
    if (phase !== "report") return null;
    const total = items.length;
    const score = items.reduce((s, it) => s + (it.rating ?? 0), 0);
    const pct = Math.round((score / (2 * total)) * 100);
    const byTopic: Record<
      string,
      { title: string; got: number; max: number }
    > = {};
    for (const it of items) {
      const e = (byTopic[it.topicId] ||= {
        title: it.topicTitle,
        got: 0,
        max: 0,
      });
      e.got += it.rating ?? 0;
      e.max += 2;
    }
    const topics = Object.entries(byTopic)
      .map(([id, v]) => ({ id, ...v, ratio: v.got / v.max }))
      .sort((a, b) => a.ratio - b.ratio);
    return { total, pct, topics };
  }, [phase, items]);

  const current = items[idx];
  const mins = Math.floor(timeLeft / 60);
  const secs = String(timeLeft % 60).padStart(2, "0");

  // ───────────────────────── SETUP ─────────────────────────
  if (phase === "setup") {
    return (
      <div className="mock-container">
        <div className="academy-banner">
          <div>
            <div className="academy-kicker">🎙️ MOCK INTERVIEW</div>
            <h2 className="algo-overview-title">Phỏng vấn thử có chấm điểm</h2>
            <p className="algo-overview-subtitle">
              Bốc câu hỏi ngẫu nhiên từ kho {pool.length} câu, tự trả lời trong{" "}
              {SECONDS_PER_QUESTION / 60} phút/câu, so với đáp án mẫu rồi tự chấm.
              Cuối buổi có báo cáo điểm và chủ đề yếu.
            </p>
          </div>
          <div className="practice-progress-pill">
            <span>Gói hiện tại:</span>
            <strong>{isPro ? "PRO" : "Free (tối đa 5 câu)"}</strong>
          </div>
        </div>

        <div className="mock-setup-card">
          <h4 className="practice-sec-title">1. Chọn chủ đề</h4>
          <div className="algo-filter-pills">
            <button
              type="button"
              className="algo-text-btn"
              onClick={() =>
                setSelectedTopics(new Set(KNOWLEDGE_BASE.map((t) => t.id)))
              }
            >
              Chọn tất cả
            </button>
            <button
              type="button"
              className="algo-text-btn"
              onClick={() => setSelectedTopics(new Set())}
            >
              Bỏ chọn
            </button>
          </div>
          <div className="algo-filter-pills">
            {KNOWLEDGE_BASE.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`kb-filter-pill ${selectedTopics.has(t.id) ? "active" : ""}`}
                onClick={() => toggleTopic(t.id)}
              >
                {t.icon} {t.title}
              </button>
            ))}
          </div>

          <h4 className="practice-sec-title">2. Độ khó</h4>
          <div className="algo-filter-pills">
            {(["all", "easy", "medium", "hard"] as const).map((d) => (
              <button
                key={d}
                type="button"
                className={`kb-filter-pill ${difficulty === d ? "active" : ""}`}
                onClick={() => setDifficulty(d)}
              >
                {d === "all" && "Tất cả"}
                {d === "easy" && "🟢 Easy"}
                {d === "medium" && "🟡 Medium"}
                {d === "hard" && "🔴 Hard"}
              </button>
            ))}
          </div>

          <h4 className="practice-sec-title">3. Số câu hỏi</h4>
          <div className="algo-filter-pills">
            {[5, 10, 15, 20].map((n) => {
              const locked = n > limit;
              return (
                <button
                  key={n}
                  type="button"
                  disabled={locked}
                  className={`kb-filter-pill ${count === n ? "active" : ""}`}
                  onClick={() => setCount(n)}
                  title={locked ? "Cần gói Pro" : ""}
                >
                  {n} câu {locked ? "🔒" : ""}
                </button>
              );
            })}
          </div>

          <div className="academy-footer-actions">
            <span className="algo-mins">
              Sẽ bốc {Math.min(count, limit, pool.length)} / {pool.length} câu
              khả dụng
            </span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={startInterview}
              disabled={pool.length === 0}
            >
              ▶ Bắt đầu phỏng vấn
            </button>
          </div>
        </div>

        {!isPro && (
          <ProGate
            title="Phỏng vấn 20 câu + xuất báo cáo"
            description="Gói Pro mở khóa buổi phỏng vấn tối đa 20 câu và báo cáo in/PDF để theo dõi tiến bộ."
            onGoPricing={onGoPricing}
          />
        )}
      </div>
    );
  }

  // ───────────────────────── RUN ─────────────────────────
  if (phase === "run" && current) {
    return (
      <div className="mock-container">
        <div className="mock-topbar">
          <span className="algo-pattern-tag">
            Câu {idx + 1}/{items.length}
          </span>
          <span className="algo-pattern-tag">{current.topicTitle}</span>
          <span className={`mock-timer ${timeLeft <= 20 ? "danger" : ""}`}>
            ⏱️ {mins}:{secs}
          </span>
        </div>

        <div className="mock-question-card">
          <div className="mock-question">
            <RichText text={current.qna.question} />
          </div>

          <textarea
            className="practice-code-editor mock-draft"
            rows={6}
            placeholder="Gõ câu trả lời của bạn (hoặc nói to thành tiếng như đang phỏng vấn thật)..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={revealed}
          />

          {!revealed ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setRevealed(true)}
            >
              👁️ Xem đáp án mẫu
            </button>
          ) : (
            <>
              <div className="coach-feedback-box">
                <strong>📝 Đáp án mẫu:</strong>
                <div className="mock-answer">
                  <RichText text={current.qna.answer} />
                </div>
                {current.qna.code && (
                  <pre className="code-block">
                    <code>{current.qna.code}</code>
                  </pre>
                )}
              </div>
              <div className="mock-rate-row">
                <span>Bạn tự chấm câu trả lời của mình:</span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => rate(0)}
                >
                  ❌ Chưa đúng
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => rate(1)}
                >
                  🟡 Đúng một phần
                </button>
                <button
                  type="button"
                  className="btn btn-solved"
                  onClick={() => rate(2)}
                >
                  ✅ Đúng
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // ───────────────────────── REPORT ─────────────────────────
  return (
    <div className="mock-container">
      <div className="mock-report-card">
        <div className="academy-kicker">📊 BÁO CÁO BUỔI PHỎNG VẤN</div>
        <div className="mock-score">{report?.pct ?? 0}%</div>
        <p className="algo-overview-subtitle">
          {report && report.pct >= 75
            ? "Rất tốt! Bạn đã sẵn sàng cho vòng kỹ thuật."
            : report && report.pct >= 50
              ? "Khá ổn, cần củng cố vài chủ đề bên dưới."
              : "Cần ôn thêm, hãy bắt đầu từ những chủ đề yếu nhất."}
        </p>

        <h4 className="practice-sec-title">Điểm theo chủ đề (yếu nhất ở trên)</h4>
        <div className="mock-topic-list">
          {report?.topics.map((t) => (
            <div key={t.id} className="mock-topic-row">
              <span className="mock-topic-name">{t.title}</span>
              <div className="algo-mini-track" style={{ width: 160 }}>
                <div
                  className="algo-mini-fill"
                  style={{
                    width: `${Math.round(t.ratio * 100)}%`,
                    background: t.ratio < 0.5 ? "#ef4444" : "#10b981",
                  }}
                />
              </div>
              <span className="algo-mins">
                {t.got}/{t.max}
              </span>
              {t.ratio < 0.75 && (
                <button
                  type="button"
                  className="algo-knowledge-link"
                  onClick={() => onOpenKnowledgeTopic(t.id)}
                >
                  Ôn chủ đề ↗
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="academy-footer-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setPhase("setup")}
          >
            ↺ Phỏng vấn lại
          </button>
          {isPro ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.print()}
            >
              🖨️ Xuất báo cáo (In / PDF)
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onGoPricing}
            >
              🔒 Xuất báo cáo (Pro)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
