"use client";

import { useEffect, useMemo, useState } from "react";
import { PRACTICE_PROBLEMS } from "@/lib/algoProblemsData";
import { ACADEMY_MODULES } from "@/lib/algoAcademyData";
import { ALGO_ROADMAP_PHASES } from "@/lib/algoRoadmapData";
import { BUG_CHALLENGES } from "@/components/BugHuntTab";
import { MOCK_HISTORY_KEY, MockSession } from "@/components/MockInterviewTab";
import { useLicense } from "@/lib/useLicense";
import ProGate from "@/components/ProGate";

interface Props {
  onNavigate: (tab: string) => void;
  onGoPricing: () => void;
}

interface Snapshot {
  practice: number;
  academy: number;
  bug: number;
  roadmap: number;
  mock: number;
  streak: number;
  mockCount: number;
}

function readSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? new Set<string>(JSON.parse(raw)) : new Set<string>();
  } catch {
    return new Set<string>();
  }
}

const TEMPLATES = [
  "📖 Học 1 chương ở Dạy Thuật toán & JCF, làm Quiz",
  "💻 Giải 2 bài ở Luyện bài tập (tự nghĩ 20 phút trước khi xem gợi ý)",
  "🐛 Săn 2 bug Production, đọc kỹ phần giải thích",
  "🎙️ Phỏng vấn thử 10 câu, ghi lại chủ đề yếu",
  "🔔 Ôn các bài đến hạn (Spaced Repetition) và xem lại Mô phỏng",
  "📚 Đọc Kiến thức Java của chủ đề yếu nhất trong báo cáo mock",
];

export default function ProgressHubTab({ onNavigate, onGoPricing }: Props) {
  const { isPro } = useLicense();
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [examDate, setExamDate] = useState("");

  useEffect(() => {
    const practiceSolved = readSet("java-algo-practice-solved-v1");
    const academyDone = readSet("java-algo-academy-done-v1");
    const bugSolved = readSet("java-bug-hunt-solved-v1");
    const roadmapDone = readSet("java-algo-roadmap-completed-v1");

    const academyTotal = ACADEMY_MODULES.reduce(
      (s, m) => s + 1 + m.exercises.length,
      0
    );
    const roadmapTotal = ALGO_ROADMAP_PHASES.reduce(
      (s, p) => s + p.lessons.length + p.problems.length,
      0
    );

    let mockAvg = 0;
    let mockCount = 0;
    try {
      const raw = localStorage.getItem(MOCK_HISTORY_KEY);
      const hist: MockSession[] = raw ? JSON.parse(raw) : [];
      mockCount = hist.length;
      const last = hist.slice(-5);
      if (last.length) {
        mockAvg = last.reduce((s, h) => s + h.scorePct, 0) / last.length;
      }
    } catch {
      // ignore
    }

    let streak = 0;
    try {
      const raw = localStorage.getItem("java-algo-practice-streak-v1");
      if (raw) streak = JSON.parse(raw).count || 0;
    } catch {
      // ignore
    }

    setSnap({
      practice: Math.round((practiceSolved.size / PRACTICE_PROBLEMS.length) * 100),
      academy: Math.round((academyDone.size / academyTotal) * 100),
      bug: Math.round((bugSolved.size / BUG_CHALLENGES.length) * 100),
      roadmap: Math.round((roadmapDone.size / roadmapTotal) * 100),
      mock: Math.round(mockAvg),
      streak,
      mockCount,
    });
  }, []);

  const readiness = snap
    ? Math.round(
        snap.practice * 0.3 +
          snap.academy * 0.2 +
          snap.bug * 0.15 +
          snap.roadmap * 0.15 +
          snap.mock * 0.2
      )
    : 0;

  const label =
    readiness < 25
      ? "Mới bắt đầu"
      : readiness < 50
        ? "Đang tăng tốc"
        : readiness < 75
          ? "Gần sẵn sàng"
          : "Sẵn sàng phỏng vấn";

  const areas = snap
    ? [
        { key: "practice", name: "Luyện bài tập", val: snap.practice, tab: "algo-practice" },
        { key: "academy", name: "Dạy Thuật toán & JCF", val: snap.academy, tab: "algo-academy" },
        { key: "bug", name: "Săn Bug Production", val: snap.bug, tab: "bug-hunt" },
        { key: "roadmap", name: "Lộ trình thuật toán", val: snap.roadmap, tab: "algo-roadmap" },
        { key: "mock", name: "Phỏng vấn thử (TB 5 buổi)", val: snap.mock, tab: "mock-interview" },
      ]
    : [];

  const weakest = areas.length
    ? [...areas].sort((a, b) => a.val - b.val)[0]
    : null;

  const plan = useMemo(() => {
    let daysLeft = 14;
    if (examDate) {
      const diff = Math.ceil(
        (new Date(examDate).getTime() - Date.now()) / 86400000
      );
      if (Number.isFinite(diff) && diff >= 1) daysLeft = diff;
    }
    const n = Math.min(30, Math.max(7, daysLeft));
    const out: string[] = [];
    for (let i = 0; i < n - 1; i++) {
      out.push(`Ngày ${i + 1}: ${TEMPLATES[i % TEMPLATES.length]}`);
    }
    out.push(
      `Ngày ${n}: 🏁 Phỏng vấn thử 20 câu, rà soát CV/JD và nghỉ ngơi trước giờ G`
    );
    return out;
  }, [examDate]);

  return (
    <div className="ready-container">
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">📈 PROGRESS HUB</div>
          <h2 className="algo-overview-title">Mức độ sẵn sàng phỏng vấn</h2>
          <p className="algo-overview-subtitle">
            Tổng hợp tiến độ từ mọi tab. Dữ liệu lưu trên trình duyệt của bạn.
          </p>
        </div>
        {snap && (
          <div className="streak-pill">
            🔥 Streak: <strong>{snap.streak} ngày</strong>
          </div>
        )}
      </div>

      {snap && (
        <>
          <div className="ready-main">
            <div className="ready-ring">
              <div className="ready-ring-val">{readiness}%</div>
              <div className="ready-ring-label">{label}</div>
            </div>
            <div className="ready-bars">
              {areas.map((a) => (
                <div key={a.key} className="ready-bar-row">
                  <button
                    type="button"
                    className="algo-text-btn"
                    onClick={() => onNavigate(a.tab)}
                  >
                    {a.name}
                  </button>
                  <div className="algo-progress-track">
                    <div
                      className="algo-progress-fill"
                      style={{ width: `${a.val}%` }}
                    />
                  </div>
                  <span className="algo-progress-pct">{a.val}%</span>
                </div>
              ))}
            </div>
          </div>

          {weakest && (
            <div className="coach-feedback-box">
              <strong>🎯 Việc nên làm tiếp theo:</strong> khu vực yếu nhất của
              bạn là <em>{weakest.name}</em> ({weakest.val}%).{" "}
              <button
                type="button"
                className="algo-knowledge-link"
                onClick={() => onNavigate(weakest.tab)}
              >
                Đi tới ngay ↗
              </button>
              {snap.mockCount === 0 && (
                <span> Bạn chưa có buổi phỏng vấn thử nào, hãy thử một buổi 5 câu.</span>
              )}
            </div>
          )}
        </>
      )}

      {isPro ? (
        <div className="mock-setup-card">
          <div className="practice-hint-header">
            <h4 className="practice-sec-title">🗓️ Kế hoạch ôn tập cá nhân (Pro)</h4>
            <button
              type="button"
              className="code-copy-btn"
              onClick={() => window.print()}
            >
              🖨️ In / Lưu PDF
            </button>
          </div>
          <label className="algo-mins">
            Ngày phỏng vấn dự kiến:{" "}
            <input
              type="date"
              className="practice-search-input"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />
          </label>
          <ul className="practice-ul plan-list">
            {plan.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      ) : (
        <ProGate
          title="Kế hoạch ôn tập theo ngày phỏng vấn"
          description="Nhập ngày phỏng vấn, hệ thống tự xếp lịch 7–30 ngày xen kẽ học, luyện, săn bug và phỏng vấn thử; có thể in thành PDF."
          onGoPricing={onGoPricing}
        />
      )}
    </div>
  );
}
