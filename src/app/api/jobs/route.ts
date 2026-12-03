import { NextRequest, NextResponse } from "next/server";
import { MOCK_JOB_POSTINGS, analyzeSkills } from "@/lib/mockData";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const useApify = searchParams.get("source") === "apify";
  const apifyToken = searchParams.get("token");

  if (useApify && apifyToken) {
    try {
      // Call Apify LinkedIn Jobs Scraper
      const apifyResponse = await fetch(
        "https://api.apify.com/v2/acts/curious_coder~linkedin-jobs-scraper/runs",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apifyToken}`,
          },
          body: JSON.stringify({
            queries: [
              "Java Developer Vietnam",
              "Java Spring Boot Ho Chi Minh",
              "Java Backend Ha Noi",
            ],
            location: "Vietnam",
            filters: { datePosted: "past-month" },
            maxResults: 50,
          }),
        }
      );

      if (!apifyResponse.ok) {
        throw new Error(`Apify error: ${apifyResponse.statusText}`);
      }

      const runData = await apifyResponse.json();
      const runId = runData.data?.id;

      // Poll for results
      let attempts = 0;
      while (attempts < 30) {
        await new Promise((r) => setTimeout(r, 2000));
        const resultResponse = await fetch(
          `https://api.apify.com/v2/actor-runs/${runId}/dataset/items?token=${apifyToken}`
        );
        const items = await resultResponse.json();
        if (items.length > 0) {
          // Transform Apify data to our format
          const jobs = items.map((item: Record<string, unknown>, idx: number) => ({
            id: `apify-${idx}`,
            title: item.title || "Java Developer",
            company: item.company || "Unknown",
            location: item.location || "Vietnam",
            level: extractLevel(item.title as string),
            salary: (item.salary as string) || "Negotiable",
            skills: extractSkills(
              ((item.description || item.jobDescription || "") as string)
            ),
            description: ((item.description || "") as string).substring(0, 200),
            source: "Apify/LinkedIn",
            postedAt: (item.postedAt as string) || new Date().toISOString(),
          }));

          const skillStats = analyzeSkills(jobs);
          return NextResponse.json({
            source: "apify",
            totalJobs: jobs.length,
            jobs: jobs.slice(0, 20),
            skillStats: skillStats.slice(0, 25),
          });
        }
        attempts++;
      }
      throw new Error("Apify run timed out");
    } catch (error) {
      console.error("Apify error:", error);
      // Fallback to mock
    }
  }

  // Use mock data
  const skillStats = analyzeSkills(MOCK_JOB_POSTINGS);
  return NextResponse.json({
    source: "mock",
    totalJobs: MOCK_JOB_POSTINGS.length,
    jobs: MOCK_JOB_POSTINGS,
    skillStats: skillStats.slice(0, 25),
  });
}

function extractLevel(title: string): "Junior" | "Mid" | "Senior" | "Lead" {
  const lower = title?.toLowerCase() || "";
  if (lower.includes("lead") || lower.includes("principal")) return "Lead";
  if (lower.includes("senior") || lower.includes("sr.")) return "Senior";
  if (lower.includes("junior") || lower.includes("jr.") || lower.includes("fresher") || lower.includes("intern")) return "Junior";
  return "Mid";
}

const JAVA_SKILLS = [
  "Java", "Spring Boot", "Spring MVC", "Spring Security", "Microservices",
  "Kafka", "RabbitMQ", "Docker", "Kubernetes", "Redis", "MySQL", "PostgreSQL",
  "Oracle", "MongoDB", "AWS", "Azure", "GCP", "JUnit", "Maven", "Gradle",
  "Hibernate", "JPA", "REST", "gRPC", "Git", "CI/CD", "Jenkins", "GitHub Actions",
  "Elasticsearch", "Terraform", "GraphQL", "OOP", "Data Structures", "Algorithms",
  "System Design", "DDD", "CQRS", "Kafka Streams", "ReactJS", "TypeScript",
];

function extractSkills(description: string): string[] {
  const found: string[] = [];
  const lower = description.toLowerCase();
  for (const skill of JAVA_SKILLS) {
    if (lower.includes(skill.toLowerCase())) {
      found.push(skill);
    }
  }
  return found.length > 0 ? found : ["Java", "Spring Boot", "Git"];
}
