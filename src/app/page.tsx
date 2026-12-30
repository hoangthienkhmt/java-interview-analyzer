"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
} from "recharts";
import {
  JobPosting,
  SkillStat,
  TopicRoadmap,
  ROADMAP_BY_LEVEL,
  MOCK_JOB_POSTINGS,
  analyzeSkills,
} from "@/lib/mockData";
import KnowledgeTab from "@/components/KnowledgeTab";
import AlgoRoadmapTab from "@/components/AlgoRoadmapTab";
import AlgoPracticeTab from "@/components/AlgoPracticeTab";
import AlgoAcademyTab from "@/components/AlgoAcademyTab";
import AlgoVisualizerTab from "@/components/AlgoVisualizerTab";
import BugHuntTab from "@/components/BugHuntTab";
import MockInterviewTab from "@/components/MockInterviewTab";
import CvJdMatcherTab from "@/components/CvJdMatcherTab";
import ProgressHubTab from "@/components/ProgressHubTab";
import PricingTab from "@/components/PricingTab";
import TransactionalTab from "@/components/TransactionalTab";
import BatchJobTab from "@/components/BatchJobTab";
import ExceptionTab from "@/components/ExceptionTab";
import MemoryTab from "@/components/MemoryTab";

const CHART_COLORS = [
  "#3b82f6", "#8b5cf6", "#06b6d4", "#10b981",
  "#f59e0b", "#ef4444", "#ec4899", "#84cc16",
];

type Level = "Junior" | "Mid" | "Senior";
type TabType =
  | "dashboard"
  | "roadmap"
  | "algo-academy"
  | "algo-visualizer"
  | "algo-roadmap"
  | "algo-practice"
  | "bug-hunt"
  | "transactional"
  | "batch-job"
  | "exceptions"
  | "java-memory"
  | "mock-interview"
  | "cv-matcher"
  | "progress"
  | "pricing"
  | "knowledge"
  | "jobs";
type SourceType = "mock" | "apify";

interface ApiResponse {
  source: string;
  totalJobs: number;
  jobs: JobPosting[];
  skillStats: SkillStat[];
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [level, setLevel] = useState<Level>("Mid");
  const [source, setSource] = useState<SourceType>("mock");
  const [apifyToken, setApifyToken] = useState("");
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());
  const [knowledgeTopicFilter, setKnowledgeTopicFilter] = useState<string>("all");

  const handleOpenKnowledgeTopic = (topicId: string) => {
    setKnowledgeTopicFilter(topicId);
    setActiveTab("knowledge");
  };

  const fetchData = useCallback(async () => {
    const getLocalMockData = (): ApiResponse => {
      const skillStats = analyzeSkills(MOCK_JOB_POSTINGS);
      return {
        source: "mock",
        totalJobs: MOCK_JOB_POSTINGS.length,
        jobs: MOCK_JOB_POSTINGS,
        skillStats: skillStats.slice(0, 25),
      };
    };

    setLoading(true);
    try {
      if (
        process.env.NEXT_PUBLIC_STATIC_EXPORT === "true" &&
        source === "mock"
      ) {
        setData(getLocalMockData());
        return;
      }

      const params = new URLSearchParams();
      if (source === "apify" && apifyToken) {
        params.set("source", "apify");
        params.set("token", apifyToken);
      }
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
      const res = await fetch(`${basePath}/api/jobs?${params}`);
      if (!res.ok) {
        setData(getLocalMockData());
        return;
      }
      const json = await res.json();
      setData(json);
    } catch {
      // Fallback cho môi trường static (GitHub Pages) không có backend API
      setData(getLocalMockData());
    } finally {
      setLoading(false);
    }
  }, [source, apifyToken]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleTopic = (topic: string) => {
    setExpandedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topic)) next.delete(topic);
      else next.add(topic);
      return next;
    });
  };

  const roadmapTopics: TopicRoadmap[] = ROADMAP_BY_LEVEL[level] || [];

  // Category breakdown for pie chart
  const categoryData =
    data?.skillStats.reduce<Record<string, number>>((acc, skill) => {
      acc[skill.category] = (acc[skill.category] || 0) + skill.count;
      return acc;
    }, {}) || {};

  const pieData = Object.entries(categoryData).map(([name, value]) => ({
    name,
    value,
  }));

  // Top 10 skills for radar
  const radarData = data?.skillStats.slice(0, 8).map((s) => ({
    skill: s.skill.length > 10 ? s.skill.substring(0, 10) : s.skill,
    demand: s.percentage,
  }));

  const totalHours = roadmapTopics.reduce((s, t) => s + t.estimatedHours, 0);
  const criticalCount = roadmapTopics.filter((t) => t.priority === "critical").length;

  return (
    <main className="app-container">
      <div className="content-wrapper">
        {/* ── HERO ── */}
        <section className="hero-section">
          <div className="hero-badge">
            <span className="dot" />
            Powered by Apify + AI Analysis
          </div>
          <h1 className="hero-title">
            Java Interview
            <br />
            <span className="gradient-text">Strategy Analyzer</span>
          </h1>
          <p className="hero-subtitle">
            Phân tích hàng chục Job Description Java từ LinkedIn, ITviec, TopCV
            để tìm ra <strong>chiến lược ôn tập tối ưu</strong> cho mức level của bạn
          </p>
        </section>

        {/* ── SOURCE CONTROL ── */}
        <section className="source-panel">
          <p className="source-panel-title">🔗 Nguồn dữ liệu</p>
          <div className="source-tabs">
            <button
              id="source-mock"
              className={`source-tab ${source === "mock" ? "active" : ""}`}
              onClick={() => setSource("mock")}
            >
              🗄️ Mock Data (12 JDs)
            </button>
            <button
              id="source-apify"
              className={`source-tab ${source === "apify" ? "active" : ""}`}
              onClick={() => setSource("apify")}
            >
              🤖 Apify (LinkedIn Live)
            </button>
          </div>

          {source === "apify" && (
            <div className="apify-config">
              <input
                id="apify-token-input"
                type="password"
                className="token-input"
                placeholder="Nhập Apify API Token của bạn (apify_api_xxxx)..."
                value={apifyToken}
                onChange={(e) => setApifyToken(e.target.value)}
              />
              <button
                id="btn-fetch-apify"
                className="btn btn-primary"
                onClick={fetchData}
                disabled={!apifyToken || loading}
              >
                {loading ? "⏳ Đang lấy..." : "🚀 Fetch từ LinkedIn"}
              </button>
              <a
                href="https://console.apify.com/sign-up"
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
              >
                📝 Tạo tài khoản Apify
              </a>
            </div>
          )}

          {source === "mock" && (
            <button
              id="btn-refresh"
              className="btn btn-primary"
              onClick={fetchData}
              disabled={loading}
            >
              {loading ? "⏳ Loading..." : "🔄 Load Data"}
            </button>
          )}
        </section>

        {/* ── STATS GRID ── */}
        {data && (
          <div className="stats-grid">
            <div className="stat-card" style={{ animationDelay: "0s" }}>
              <div className="stat-icon">📋</div>
              <div className="stat-value">{data.totalJobs}</div>
              <div className="stat-label">Job Descriptions phân tích</div>
            </div>
            <div className="stat-card" style={{ animationDelay: "0.1s" }}>
              <div className="stat-icon">🔑</div>
              <div className="stat-value">{data.skillStats.length}</div>
              <div className="stat-label">Skills được tìm thấy</div>
            </div>
            <div className="stat-card" style={{ animationDelay: "0.2s" }}>
              <div className="stat-icon">🏆</div>
              <div className="stat-value">
                {data.skillStats[0]?.skill || "—"}
              </div>
              <div className="stat-label">Skill được yêu cầu nhiều nhất</div>
            </div>
            <div className="stat-card" style={{ animationDelay: "0.3s" }}>
              <div className="stat-icon">⏱️</div>
              <div className="stat-value">{totalHours}h</div>
              <div className="stat-label">Giờ ôn tập cho level {level}</div>
            </div>
            <div className="stat-card" style={{ animationDelay: "0.4s" }}>
              <div className="stat-icon">🔥</div>
              <div className="stat-value">{criticalCount}</div>
              <div className="stat-label">Topics ưu tiên Critical</div>
            </div>
          </div>
        )}

        {/* ── TABS ── */}
        <nav className="tabs-nav">
          {(
            [
              "dashboard",
              "algo-academy",
              "algo-visualizer",
              "algo-roadmap",
              "algo-practice",
              "bug-hunt",
              "transactional",
              "batch-job",
              "exceptions",
              "java-memory",              "mock-interview",
              "cv-matcher",
              "progress",
              "roadmap",
              "knowledge",
              "jobs",
              "pricing",
            ] as TabType[]
          ).map((tab) => (
            <button
              key={tab}
              id={`tab-${tab}`}
              className={`tab-btn ${activeTab === tab ? "active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === "dashboard" && "📊 Dashboard"}
              {tab === "algo-academy" && "🎓 Dạy Thuật toán & JCF"}
              {tab === "algo-visualizer" && "🎬 Mô phỏng"}
              {tab === "algo-roadmap" && "🧭 Lộ trình"}
              {tab === "algo-practice" && "💻 Luyện bài tập"}
              {tab === "bug-hunt" && "🐛 Săn Bug"}
              {tab === "transactional" && "🔐 @Transactional"}
              {tab === "batch-job" && "⚙️ Batch Job"}
              {tab === "exceptions" && "🚨 Exception"}
              {tab === "java-memory" && "🧠 Bộ nhớ Java"}
              {tab === "mock-interview" && "🎙️ Phỏng vấn thử"}
              {tab === "cv-matcher" && "📄 CV vs JD"}
              {tab === "progress" && "📈 Tiến độ"}
              {tab === "pricing" && "💎 Pro"}
              {tab === "roadmap" && "🗺️ Roadmap Java"}
              {tab === "knowledge" && "📚 Kiến thức"}
              {tab === "jobs" && "💼 Jobs"}
            </button>
          ))}
        </nav>

        {/* ── LOADING ── */}
        {loading && (
          <div className="loading-overlay">
            <div className="loading-spinner" />
            <p className="loading-text">
              Đang phân tích dữ liệu Java job market...
            </p>
          </div>
        )}

        {/* ══════════════════════════════════════════
            TAB: DASHBOARD
        ══════════════════════════════════════════ */}
        {!loading && data && activeTab === "dashboard" && (
          <>
            <div className="dashboard-grid">
              {/* Bar Chart - Top Skills */}
              <div className="card full-card">
                <div className="card-header">
                  <h2 className="card-title">
                    📊 Top 15 Skills phổ biến nhất
                  </h2>
                  <span className="card-badge">
                    từ {data.totalJobs} JDs
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={340}>
                  <BarChart
                    data={data.skillStats.slice(0, 15)}
                    margin={{ top: 5, right: 20, left: 0, bottom: 60 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.05)"
                    />
                    <XAxis
                      dataKey="skill"
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                      angle={-35}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: "#131d35",
                        border: "1px solid rgba(59,130,246,0.2)",
                        borderRadius: "12px",
                        color: "#f0f4ff",
                      }}
                      formatter={(value) => [`${value} JDs`, "Xuất hiện"]}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {data.skillStats.slice(0, 15).map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Skill Bars */}
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">🔥 Top Skills (% JDs)</h2>
                </div>
                <div className="skill-list">
                  {data.skillStats.slice(0, 12).map((skill) => (
                    <div key={skill.skill} className="skill-item">
                      <span className="skill-name">{skill.skill}</span>
                      <div className="skill-bar-track">
                        <div
                          className="skill-bar-fill"
                          style={{ width: `${skill.percentage}%` }}
                        />
                      </div>
                      <span className="skill-percent">{skill.percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pie Chart - Categories */}
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">🧩 Phân loại Skills</h2>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="45%"
                      outerRadius={100}
                      dataKey="value"
                      label={({ name, percent }) =>
                        `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                      }
                      labelLine={false}
                    >
                      {pieData.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "#131d35",
                        border: "1px solid rgba(59,130,246,0.2)",
                        borderRadius: "12px",
                        color: "#f0f4ff",
                      }}
                    />
                    <Legend
                      formatter={(value) => (
                        <span style={{ color: "#94a3b8", fontSize: "12px" }}>
                          {value}
                        </span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Radar Chart */}
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">📡 Skill Demand Radar</h2>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(255,255,255,0.08)" />
                    <PolarAngleAxis
                      dataKey="skill"
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <Radar
                      name="Demand"
                      dataKey="demand"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.25}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "#131d35",
                        border: "1px solid rgba(59,130,246,0.2)",
                        borderRadius: "12px",
                        color: "#f0f4ff",
                      }}
                      formatter={(v) => [`${v}%`, "% JDs yêu cầu"]}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Category Breakdown */}
              <div className="card full-card">
                <div className="card-header">
                  <h2 className="card-title">🗂️ Skills theo Category</h2>
                </div>
                <CategoryBreakdown skills={data.skillStats} />
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════════════════════
            TAB: ROADMAP
        ══════════════════════════════════════════ */}
        {!loading && activeTab === "roadmap" && (
          <>
            <div className="level-selector">
              {(["Junior", "Mid", "Senior"] as Level[]).map((lvl) => (
                <button
                  key={lvl}
                  id={`level-${lvl.toLowerCase()}`}
                  className={`level-btn ${level === lvl ? "active" : ""}`}
                  onClick={() => setLevel(lvl)}
                >
                  <span className="level-emoji">
                    {lvl === "Junior" && "🌱"}
                    {lvl === "Mid" && "⚡"}
                    {lvl === "Senior" && "🚀"}
                  </span>
                  <div className="level-btn-content">
                    <span className="level-btn-title">{lvl}</span>
                    <span className="level-btn-desc">
                      {lvl === "Junior" && "0 – 2 năm kinh nghiệm"}
                      {lvl === "Mid" && "2 – 5 năm kinh nghiệm"}
                      {lvl === "Senior" && "5+ năm kinh nghiệm"}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className="roadmap-grid">
              {roadmapTopics.map((topic, idx) => (
                <div
                  key={topic.topic}
                  className={`topic-card ${expandedTopics.has(topic.topic) ? "expanded" : ""}`}
                  style={{ animationDelay: `${idx * 0.08}s` }}
                >
                  <div
                    className="topic-header"
                    onClick={() => toggleTopic(topic.topic)}
                    id={`topic-${idx}`}
                  >
                    <div className="topic-left">
                      <div
                        className={`priority-indicator priority-${topic.priority}`}
                      />
                      <div className="topic-info">
                        <span className="topic-name">{topic.topic}</span>
                        <div className="topic-meta">
                          <span className="topic-hours">
                            ⏱️ ~{topic.estimatedHours}h
                          </span>
                          <span
                            className={`priority-badge badge-${topic.priority}`}
                          >
                            {topic.priority}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="topic-expand-icon">▾</span>
                  </div>

                  <div className="topic-body">
                    <h4>📚 Nội dung cần học</h4>
                    <div className="subtopic-tags">
                      {topic.subtopics.map((sub) => (
                        <span key={sub} className="subtopic-tag">
                          {sub}
                        </span>
                      ))}
                    </div>

                    <h4>❓ Câu hỏi phỏng vấn thường gặp</h4>
                    <div className="question-list">
                      {topic.interviewQuestions.map((q) => (
                        <div key={q} className="question-item">
                          <span className="question-icon">Q</span>
                          <span className="question-text">{q}</span>
                        </div>
                      ))}
                    </div>

                    <h4>📖 Tài liệu tham khảo</h4>
                    <div className="resource-links">
                      {topic.resources.map((r) => (
                        <span key={r} className="resource-link">
                          📗 {r}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ══════════════════════════════════════════
            TAB: ALGO ACADEMY (COLLECTIONS & ALGORITHMS COURSE)
        ══════════════════════════════════════════ */}
        {activeTab === "algo-academy" && <AlgoAcademyTab />}

        {/* ══════════════════════════════════════════
            TAB: STEP-BY-STEP VISUALIZER
        ══════════════════════════════════════════ */}
        {activeTab === "algo-visualizer" && <AlgoVisualizerTab />}

        {/* ══════════════════════════════════════════
            TAB: BUG HUNT SIMULATOR
        ══════════════════════════════════════════ */}
        {activeTab === "bug-hunt" && <BugHuntTab />}

        {activeTab === "transactional" && (
          <TransactionalTab
            onOpenDeepDiveQnA={() =>
              handleOpenKnowledgeTopic("spring-transactional")
            }
          />
        )}

        {activeTab === "batch-job" && <BatchJobTab />}

        {activeTab === "java-memory" && (
          <MemoryTab
            onOpenDeepDiveQnA={() => handleOpenKnowledgeTopic("java-memory")}
          />
        )}

        {activeTab === "exceptions" && (
          <ExceptionTab
            onOpenDeepDiveQnA={() => handleOpenKnowledgeTopic("java-exceptions")}
          />
        )}

        {activeTab === "mock-interview" && (
          <MockInterviewTab
            onOpenKnowledgeTopic={handleOpenKnowledgeTopic}
            onGoPricing={() => setActiveTab("pricing")}
          />
        )}

        {activeTab === "cv-matcher" && (
          <CvJdMatcherTab
            onOpenKnowledgeTopic={handleOpenKnowledgeTopic}
            onGoPricing={() => setActiveTab("pricing")}
          />
        )}

        {activeTab === "progress" && (
          <ProgressHubTab
            onNavigate={(t) => setActiveTab(t as TabType)}
            onGoPricing={() => setActiveTab("pricing")}
          />
        )}

        {activeTab === "pricing" && <PricingTab />}

        {/* ══════════════════════════════════════════
            TAB: ALGORITHM ROADMAP
        ══════════════════════════════════════════ */}
        {activeTab === "algo-roadmap" && (
          <AlgoRoadmapTab onOpenKnowledgeTopic={handleOpenKnowledgeTopic} />
        )}

        {/* ══════════════════════════════════════════
            TAB: ALGORITHM PRACTICE
        ══════════════════════════════════════════ */}
        {activeTab === "algo-practice" && <AlgoPracticeTab />}

        {/* ══════════════════════════════════════════
            TAB: KNOWLEDGE BASE
        ══════════════════════════════════════════ */}
        {activeTab === "knowledge" && (
          <KnowledgeTab initialTopicFilter={knowledgeTopicFilter} />
        )}

        {/* ══════════════════════════════════════════
            TAB: JOBS
        ══════════════════════════════════════════ */}
        {!loading && data && activeTab === "jobs" && (
          <div className="jobs-grid">
            {data.jobs.map((job) => (
              <article
                key={job.id}
                className="job-card"
                id={`job-${job.id}`}
              >
                <div className="job-card-top">
                  <div
                    className="company-logo"
                    aria-label={job.company}
                  >
                    {job.company.charAt(0)}
                  </div>
                  <span
                    className={`job-level-badge level-${job.level.toLowerCase()}`}
                  >
                    {job.level}
                  </span>
                </div>

                <h3 className="job-title">{job.title}</h3>
                <div className="job-company">🏢 {job.company}</div>
                <div className="job-location">📍 {job.location}</div>
                {job.salary && (
                  <div className="job-salary">💰 {job.salary}</div>
                )}

                <div className="skill-chips">
                  {job.skills.slice(0, 6).map((skill) => (
                    <span key={skill} className="skill-chip">
                      {skill}
                    </span>
                  ))}
                  {job.skills.length > 6 && (
                    <span className="skill-chip">+{job.skills.length - 6}</span>
                  )}
                </div>

                <div className="job-source">
                  <span>📌 {job.source}</span>
                  <span>{job.postedAt}</span>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Footer spacing */}
        <div style={{ height: 80 }} />
      </div>
    </main>
  );
}

function CategoryBreakdown({ skills }: { skills: SkillStat[] }) {
  const categories = skills.reduce<Record<string, SkillStat[]>>((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill);
    return acc;
  }, {});

  return (
    <div className="category-grid">
      {Object.entries(categories).map(([cat, catSkills]) => (
        <div key={cat} className="category-card">
          <div className="category-name">{cat}</div>
          <div className="category-skills">
            {catSkills.map((s) => (
              <span key={s.skill} className="category-skill-tag" title={`${s.percentage}% JDs`}>
                {s.skill}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
