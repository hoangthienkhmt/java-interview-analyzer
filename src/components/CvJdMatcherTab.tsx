"use client";

import { useMemo, useState } from "react";
import { KNOWLEDGE_BASE, searchKnowledge } from "@/lib/knowledgeBase";
import { useLicense } from "@/lib/useLicense";
import ProGate from "@/components/ProGate";

interface Skill {
  name: string;
  aliases: string[];
  search: string;
}

const SKILLS: Skill[] = [
  { name: "Java", aliases: ["java"], search: "Java" },
  { name: "Spring Boot", aliases: ["spring boot", "springboot"], search: "Spring Boot" },
  { name: "Spring MVC", aliases: ["spring mvc"], search: "Spring MVC" },
  { name: "Spring Security", aliases: ["spring security"], search: "Security" },
  { name: "JPA / Hibernate", aliases: ["jpa", "hibernate", "spring data"], search: "Hibernate" },
  { name: "Microservices", aliases: ["microservice", "microservices"], search: "Microservice" },
  { name: "REST API", aliases: ["rest", "restful", "rest api"], search: "REST" },
  { name: "Kafka", aliases: ["kafka"], search: "Kafka" },
  { name: "RabbitMQ", aliases: ["rabbitmq"], search: "RabbitMQ" },
  { name: "Redis", aliases: ["redis"], search: "Redis" },
  { name: "Docker", aliases: ["docker"], search: "Docker" },
  { name: "Kubernetes", aliases: ["kubernetes", "k8s"], search: "Kubernetes" },
  { name: "AWS", aliases: ["aws"], search: "AWS" },
  { name: "SQL", aliases: ["sql", "mysql", "postgresql", "postgres", "oracle"], search: "SQL" },
  { name: "MongoDB", aliases: ["mongodb", "mongo"], search: "MongoDB" },
  { name: "Git", aliases: ["git", "github", "gitlab"], search: "Git" },
  { name: "CI/CD", aliases: ["ci/cd", "cicd", "jenkins", "github actions"], search: "CI/CD" },
  { name: "JUnit / Mockito", aliases: ["junit", "mockito", "unit test", "testing"], search: "JUnit" },
  { name: "Maven / Gradle", aliases: ["maven", "gradle"], search: "Maven" },
  { name: "Multithreading", aliases: ["multithreading", "concurrency", "thread", "concurrent"], search: "thread" },
  { name: "JVM / Garbage Collection", aliases: ["jvm", "garbage collection", "gc tuning"], search: "JVM" },
  { name: "Design Patterns", aliases: ["design pattern", "design patterns"], search: "pattern" },
  { name: "SOLID", aliases: ["solid"], search: "SOLID" },
  { name: "System Design", aliases: ["system design", "scalable", "scalability"], search: "System Design" },
  { name: "Data Structures", aliases: ["data structure", "data structures", "dsa"], search: "Data Structure" },
  { name: "Algorithms", aliases: ["algorithm", "algorithms"], search: "Algorithm" },
  { name: "OAuth2 / JWT", aliases: ["oauth", "oauth2", "jwt"], search: "JWT" },
  { name: "Spring Cloud", aliases: ["spring cloud"], search: "Spring Cloud" },
  { name: "GraphQL", aliases: ["graphql"], search: "GraphQL" },
  { name: "gRPC", aliases: ["grpc"], search: "gRPC" },
  { name: "Elasticsearch", aliases: ["elasticsearch", "elk"], search: "Elasticsearch" },
  { name: "Terraform", aliases: ["terraform"], search: "Terraform" },
  { name: "Agile / Scrum", aliases: ["agile", "scrum"], search: "Agile" },
  { name: "Kotlin", aliases: ["kotlin"], search: "Kotlin" },
  { name: "TypeScript / React", aliases: ["typescript", "react", "reactjs"], search: "React" },
  { name: "Linux", aliases: ["linux", "unix"], search: "Linux" },
  { name: "Monitoring", aliases: ["prometheus", "grafana", "monitoring", "observability"], search: "Prometheus" },
  { name: "DDD / CQRS", aliases: ["ddd", "domain-driven", "cqrs", "event sourcing"], search: "CQRS" },
  { name: "Stream API / Lambda", aliases: ["stream api", "lambda", "functional programming"], search: "Stream" },
];

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasSkill(text: string, skill: Skill): boolean {
  const lower = text.toLowerCase();
  return skill.aliases.some((a) =>
    new RegExp(`(^|[^a-z0-9+#])${escapeRe(a)}($|[^a-z0-9+#])`).test(lower)
  );
}

const SAMPLE_JD = `Senior Java Backend Engineer
- 4+ years of experience with Java, Spring Boot, Spring Security and JPA/Hibernate
- Strong knowledge of Microservices, REST API, Kafka and Redis
- Experience with Docker, Kubernetes, AWS and CI/CD (Jenkins)
- Good understanding of Multithreading, JVM tuning and System Design
- Nice to have: Elasticsearch, Terraform`;

const SAMPLE_CV = `Java Developer, 3 years. Built REST API with Spring Boot and MySQL.
Used Git, Maven, JUnit. Basic Docker. Familiar with Data Structures and Algorithms.`;

interface Props {
  onOpenKnowledgeTopic: (topicId: string) => void;
  onGoPricing: () => void;
}

export default function CvJdMatcherTab({
  onOpenKnowledgeTopic,
  onGoPricing,
}: Props) {
  const { isPro } = useLicense();
  const [cv, setCv] = useState("");
  const [jd, setJd] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    if (!analyzed) return null;
    const required = SKILLS.filter((s) => hasSkill(jd, s));
    const have = required.filter((s) => hasSkill(cv, s));
    const missing = required.filter((s) => !hasSkill(cv, s));
    const pct =
      required.length > 0 ? Math.round((have.length / required.length) * 100) : 0;

    const missingInfo = missing.map((s) => {
      const hits = searchKnowledge(s.search);
      const topic = hits.length
        ? KNOWLEDGE_BASE.find((t) => t.qnas.some((q) => q.id === hits[0].id))
        : undefined;
      return { skill: s, hitCount: hits.length, topicId: topic?.id };
    });
    return { required, have, missing, pct, missingInfo };
  }, [analyzed, cv, jd]);

  const plan = useMemo(() => {
    if (!result) return [];
    const queue = result.missingInfo.slice(0, 12);
    const days: string[] = [];
    for (let d = 1; d <= 6; d++) {
      const a = queue[(d - 1) * 2];
      const b = queue[(d - 1) * 2 + 1];
      const names = [a, b].filter(Boolean).map((x) => x!.skill.name);
      days.push(
        names.length
          ? `Ngày ${d}: Học ${names.join(" + ")} (đọc Q&A trong tab Kiến thức, ghi chú 5 ý chính, tự giải thích lại bằng lời).`
          : `Ngày ${d}: Luyện 2 bài ở tab Luyện bài tập + săn 2 bug Production.`
      );
    }
    days.push(
      "Ngày 7: Phỏng vấn thử 10–20 câu, chấm điểm, rà soát lại CV theo từ khóa trong JD."
    );
    return days;
  }, [result]);

  const copyPlan = () => {
    navigator.clipboard.writeText(plan.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="match-container">
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">📄 CV vs JD MATCHER</div>
          <h2 className="algo-overview-title">So khớp CV với Job Description</h2>
          <p className="algo-overview-subtitle">
            Dán CV và JD mục tiêu. Hệ thống chấm độ phủ kỹ năng, chỉ ra phần
            thiếu và nối thẳng tới câu hỏi ôn trong kho. Chạy hoàn toàn trên
            trình duyệt, dữ liệu CV không rời khỏi máy bạn.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setCv(SAMPLE_CV);
            setJd(SAMPLE_JD);
            setAnalyzed(false);
          }}
        >
          Điền dữ liệu mẫu
        </button>
      </div>

      <div className="match-inputs">
        <div>
          <label className="practice-sec-title">📄 CV của bạn</label>
          <textarea
            className="practice-code-editor match-textarea"
            rows={12}
            placeholder="Dán nội dung CV (kỹ năng, kinh nghiệm)..."
            value={cv}
            onChange={(e) => {
              setCv(e.target.value);
              setAnalyzed(false);
            }}
          />
        </div>
        <div>
          <label className="practice-sec-title">🎯 Job Description</label>
          <textarea
            className="practice-code-editor match-textarea"
            rows={12}
            placeholder="Dán mô tả công việc muốn ứng tuyển..."
            value={jd}
            onChange={(e) => {
              setJd(e.target.value);
              setAnalyzed(false);
            }}
          />
        </div>
      </div>

      <div className="academy-footer-actions">
        <span className="algo-mins">
          Nhận diện {SKILLS.length} nhóm kỹ năng Java/Backend phổ biến
        </span>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!jd.trim()}
          onClick={() => setAnalyzed(true)}
        >
          🔍 Phân tích độ khớp
        </button>
      </div>

      {result && (
        <div className="match-result">
          {result.required.length === 0 ? (
            <div className="coach-feedback-box">
              Không nhận diện được kỹ năng nào trong JD. Hãy thử dán JD có các
              từ khóa như Java, Spring Boot, Kafka, Docker...
            </div>
          ) : (
            <>
              <div className="match-score-row">
                <div className="match-score">{result.pct}%</div>
                <div>
                  <div className="practice-sec-title">
                    Độ khớp kỹ năng: {result.have.length}/{result.required.length} yêu cầu
                  </div>
                  <p className="algo-overview-subtitle">
                    {result.pct >= 80
                      ? "CV bám sát JD, tập trung luyện phỏng vấn."
                      : result.pct >= 50
                        ? "Khớp một phần, hãy bổ sung các kỹ năng thiếu trước khi nộp."
                        : "Khoảng cách còn lớn, nên chọn JD vừa sức hơn hoặc lên kế hoạch học."}
                  </p>
                </div>
              </div>

              <div className="match-cols">
                <div className="practice-mini-card">
                  <h4 className="practice-sec-title">✅ Đã có trong CV</h4>
                  <div className="subtopic-tags">
                    {result.have.map((s) => (
                      <span key={s.name} className="subtopic-tag skill-have">
                        {s.name}
                      </span>
                    ))}
                    {result.have.length === 0 && (
                      <span className="algo-mins">Chưa có kỹ năng nào khớp</span>
                    )}
                  </div>
                </div>
                <div className="practice-mini-card">
                  <h4 className="practice-sec-title">⚠️ Còn thiếu so với JD</h4>
                  <div className="match-missing-list">
                    {result.missingInfo.map((m) => (
                      <div key={m.skill.name} className="match-missing-row">
                        <span className="subtopic-tag skill-miss">
                          {m.skill.name}
                        </span>
                        {m.topicId ? (
                          <button
                            type="button"
                            className="algo-knowledge-link"
                            onClick={() => onOpenKnowledgeTopic(m.topicId!)}
                          >
                            {m.hitCount} câu ôn ↗
                          </button>
                        ) : (
                          <span className="algo-mins">chưa có Q&A</span>
                        )}
                      </div>
                    ))}
                    {result.missing.length === 0 && (
                      <span className="algo-mins">Không thiếu kỹ năng nào 🎉</span>
                    )}
                  </div>
                </div>
              </div>

              {isPro ? (
                <div className="coach-feedback-box">
                  <div className="practice-hint-header">
                    <strong>🗓️ Kế hoạch 7 ngày bù kỹ năng thiếu (Pro)</strong>
                    <button
                      type="button"
                      className="code-copy-btn"
                      onClick={copyPlan}
                    >
                      {copied ? "✅ Đã chép" : "📋 Sao chép"}
                    </button>
                  </div>
                  <ul className="practice-ul">
                    {plan.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <ProGate
                  title="Kế hoạch 7 ngày bù kỹ năng thiếu"
                  description="Tự động chia kỹ năng thiếu thành lịch học theo ngày, có thể sao chép để dán vào lịch cá nhân."
                  onGoPricing={onGoPricing}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
