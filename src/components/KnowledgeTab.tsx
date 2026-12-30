"use client";

import { useState, useMemo, useEffect } from "react";
import { KNOWLEDGE_BASE, KnowledgeTopic, QnA, searchKnowledge } from "@/lib/knowledgeBase";

// ── Syntax highlighting for Java code ──────────────────────
function HighlightedCode({ code, language = "java" }: { code: string; language?: string }) {
  const highlighted = useMemo(() => {
    if (language !== "java") return escapeHtml(code);
    let result = escapeHtml(code);

    // Comments (must be first)
    result = result.replace(/(\/\/[^\n]*)/g, '<span class="code-comment">$1</span>');
    result = result.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="code-comment">$1</span>');

    // String literals
    result = result.replace(/(&quot;[^&]*?&quot;)/g, '<span class="code-string">$1</span>');

    // Annotations
    result = result.replace(/(@\w+)/g, '<span class="code-annotation">$1</span>');

    // Keywords
    const keywords = [
      "public", "private", "protected", "class", "interface", "abstract", "extends",
      "implements", "new", "return", "static", "final", "void", "int", "long", "boolean",
      "String", "double", "float", "this", "super", "null", "true", "false", "if", "else",
      "try", "catch", "finally", "throw", "throws", "import", "package", "synchronized",
      "volatile", "override", "enum", "instanceof", "for", "while", "do", "break", "continue",
    ];
    const kwRegex = new RegExp(`\\b(${keywords.join("|")})\\b(?![^<]*>)`, "g");
    result = result.replace(kwRegex, '<span class="code-keyword">$1</span>');

    // Numbers
    result = result.replace(/\b(\d+(?:\.\d+)?[fFlLdD]?)\b(?![^<]*>)/g, '<span class="code-number">$1</span>');

    return result;
  }, [code, language]);

  return (
    <pre className="code-block">
      <code dangerouslySetInnerHTML={{ __html: highlighted }} />
    </pre>
  );
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Markdown-style bold rendering ───────────────────────────
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={i} className="text-highlight">{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return <code key={i} className="inline-code">{part.slice(1, -1)}</code>;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

// ── Single Q&A Card ──────────────────────────────────────────
function QnaCard({ qna, topicColor }: { qna: QnA; topicColor: string }) {
  const [expanded, setExpanded] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const copyCode = () => {
    if (qna.code) {
      navigator.clipboard.writeText(qna.code);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  const difficultyLabel: Record<string, string> = {
    easy: "🟢 Easy",
    medium: "🟡 Medium",
    hard: "🔴 Hard",
  };

  return (
    <div
      className={`qna-card ${expanded ? "qna-card--open" : ""}`}
      style={{ "--topic-color": topicColor } as React.CSSProperties}
    >
      {/* Header - always visible */}
      <button
        className="qna-header"
        onClick={() => setExpanded(!expanded)}
        id={`qna-${qna.id}`}
        aria-expanded={expanded}
      >
        <div className="qna-header-left">
          <span className="qna-q-icon">Q</span>
          <span className="qna-question">
            <RichText text={qna.question} />
          </span>
        </div>
        <div className="qna-header-right">
          <span className="qna-difficulty">{difficultyLabel[qna.difficulty]}</span>
          <span className="qna-toggle">{expanded ? "▲" : "▼"}</span>
        </div>
      </button>

      {/* Body - expanded */}
      {expanded && (
        <div className="qna-body">
          {/* Tags */}
          <div className="qna-tags">
            {qna.tags.map((tag) => (
              <span key={tag} className="qna-tag">
                {tag}
              </span>
            ))}
          </div>

          {/* Answer */}
          <div className="qna-answer">
            <div className="qna-answer-label">📝 Trả lời</div>
            <div className="qna-answer-text">
              <RichText text={qna.answer} />
            </div>
          </div>

          {/* Code */}
          {qna.code && (
            <div className="qna-code-section">
              <div className="qna-code-header">
                <span className="qna-code-lang">
                  ☕ {qna.codeLanguage?.toUpperCase() || "JAVA"}
                </span>
                <button className="code-copy-btn" onClick={copyCode}>
                  {codeCopied ? "✅ Copied!" : "📋 Copy"}
                </button>
              </div>
              <HighlightedCode
                code={qna.code}
                language={qna.codeLanguage || "java"}
              />
            </div>
          )}

          {/* Source */}
          <div className="qna-source">
            📖 Source: <span>{qna.source}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Topic Section ────────────────────────────────────────────
function TopicSection({ topic }: { topic: KnowledgeTopic }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section className="kb-topic-section">
      <div
        className="kb-topic-header"
        onClick={() => setCollapsed(!collapsed)}
        style={{ "--topic-color": topic.color } as React.CSSProperties}
      >
        <div className="kb-topic-left">
          <span className="kb-topic-icon">{topic.icon}</span>
          <div>
            <h2 className="kb-topic-title">{topic.title}</h2>
            <p className="kb-topic-desc">{topic.description}</p>
          </div>
        </div>
        <div className="kb-topic-right">
          <span className="kb-topic-count">{topic.qnas.length} Q&A</span>
          <span className="kb-topic-toggle">{collapsed ? "▶" : "▼"}</span>
        </div>
      </div>

      {!collapsed && (
        <div className="kb-topic-body">
          {topic.qnas.map((qna) => (
            <QnaCard key={qna.id} qna={qna} topicColor={topic.color} />
          ))}
        </div>
      )}
    </section>
  );
}

// ── Main Knowledge Tab ───────────────────────────────────────
export default function KnowledgeTab({
  initialTopicFilter,
}: {
  initialTopicFilter?: string;
}) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>(
    initialTopicFilter || "all"
  );

  useEffect(() => {
    if (initialTopicFilter) {
      setActiveFilter(initialTopicFilter);
      setSearch("");
    }
  }, [initialTopicFilter]);

  const filters = [
    { id: "all", label: "Tất cả" },
    ...KNOWLEDGE_BASE.map((t) => ({ id: t.id, label: `${t.icon} ${t.title}` })),
  ];

  const filteredTopics = useMemo(() => {
    if (search.trim()) {
      const results = searchKnowledge(search);
      const grouped: Record<string, KnowledgeTopic> = {};
      for (const qna of results) {
        const topic = KNOWLEDGE_BASE.find((t) =>
          t.qnas.some((q) => q.id === qna.id)
        );
        if (topic) {
          if (!grouped[topic.id]) {
            grouped[topic.id] = { ...topic, qnas: [] };
          }
          grouped[topic.id].qnas.push(qna);
        }
      }
      return Object.values(grouped);
    }

    if (activeFilter === "all") return KNOWLEDGE_BASE;
    return KNOWLEDGE_BASE.filter((t) => t.id === activeFilter);
  }, [search, activeFilter]);

  const totalQnA = KNOWLEDGE_BASE.reduce((s, t) => s + t.qnas.length, 0);

  return (
    <div className="kb-container">
      {/* Stats bar */}
      <div className="kb-stats-bar">
        <div className="kb-stat">
          <span className="kb-stat-value">{KNOWLEDGE_BASE.length}</span>
          <span className="kb-stat-label">Topics</span>
        </div>
        <div className="kb-stat">
          <span className="kb-stat-value">{totalQnA}</span>
          <span className="kb-stat-label">Q&A thực tế</span>
        </div>
        <div className="kb-stat">
          <span className="kb-stat-value">GFG + Baeldung</span>
          <span className="kb-stat-label">Nguồn chính</span>
        </div>
        <div className="kb-stat">
          <span className="kb-stat-value">Java 17 / 21</span>
          <span className="kb-stat-label">Phiên bản LTS</span>
        </div>
      </div>

      {/* Search */}
      <div className="kb-search-row">
        <div className="kb-search-wrap">
          <span className="kb-search-icon">🔍</span>
          <input
            id="kb-search-input"
            type="text"
            className="kb-search-input"
            placeholder="Tìm câu hỏi... (HashMap, JWT, deadlock, Stream API...)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button className="kb-clear-btn" onClick={() => setSearch("")}>
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Filter pills */}
      {!search && (
        <div className="kb-filter-row">
          {filters.map((f) => (
            <button
              key={f.id}
              id={`kb-filter-${f.id}`}
              className={`kb-filter-pill ${activeFilter === f.id ? "active" : ""}`}
              onClick={() => setActiveFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Search results info */}
      {search && (
        <div className="kb-search-info">
          {filteredTopics.reduce((s, t) => s + t.qnas.length, 0)} kết quả cho &quot;{search}&quot;
        </div>
      )}

      {/* Topic sections */}
      {filteredTopics.length === 0 ? (
        <div className="kb-empty">
          <span style={{ fontSize: 48 }}>🤔</span>
          <p>Không tìm thấy kết quả. Thử từ khóa khác!</p>
        </div>
      ) : (
        <div className="kb-topics-list">
          {filteredTopics.map((topic) => (
            <TopicSection key={topic.id} topic={topic} />
          ))}
        </div>
      )}
    </div>
  );
}
