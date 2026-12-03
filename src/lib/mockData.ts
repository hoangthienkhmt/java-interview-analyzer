export interface JobPosting {
  id: string;
  title: string;
  company: string;
  location: string;
  level: "Junior" | "Mid" | "Senior" | "Lead";
  salary?: string;
  skills: string[];
  description: string;
  source: string;
  postedAt: string;
}

export interface SkillStat {
  skill: string;
  count: number;
  percentage: number;
  category: string;
  trend: "up" | "down" | "stable";
}

export interface TopicRoadmap {
  topic: string;
  priority: "critical" | "high" | "medium" | "low";
  estimatedHours: number;
  subtopics: string[];
  resources: string[];
  interviewQuestions: string[];
}

export const MOCK_JOB_POSTINGS: JobPosting[] = [
  {
    id: "1",
    title: "Senior Java Developer",
    company: "FPT Software",
    location: "Hà Nội",
    level: "Senior",
    salary: "$2000-3500",
    skills: ["Java", "Spring Boot", "Microservices", "Kafka", "Docker", "Kubernetes", "PostgreSQL", "Redis", "REST API", "Git"],
    description: "Looking for experienced Java developer with strong Spring Boot and microservices background.",
    source: "LinkedIn",
    postedAt: "2026-10-15",
  },
  {
    id: "2",
    title: "Java Backend Engineer",
    company: "Tiki",
    location: "TP.HCM",
    level: "Mid",
    salary: "$1500-2500",
    skills: ["Java", "Spring Boot", "Spring Security", "MySQL", "Redis", "RabbitMQ", "Docker", "JUnit", "Maven", "Git"],
    description: "Join Tiki engineering team building scalable e-commerce backend.",
    source: "ITviec",
    postedAt: "2026-10-18",
  },
  {
    id: "3",
    title: "Junior Java Developer",
    company: "VNG Corporation",
    location: "TP.HCM",
    level: "Junior",
    salary: "$700-1200",
    skills: ["Java", "Spring MVC", "MySQL", "HTML/CSS", "JavaScript", "Git", "OOP", "Data Structures"],
    description: "Fresh graduate welcome. Strong OOP fundamentals required.",
    source: "VietnamWorks",
    postedAt: "2026-10-20",
  },
  {
    id: "4",
    title: "Java Tech Lead",
    company: "MoMo",
    location: "TP.HCM",
    level: "Lead",
    salary: "$4000-6000",
    skills: ["Java", "Spring Boot", "Microservices", "Kafka", "Docker", "Kubernetes", "AWS", "DDD", "CI/CD", "System Design", "Leadership"],
    description: "Lead a team of 8 engineers building fintech solutions.",
    source: "LinkedIn",
    postedAt: "2026-10-10",
  },
  {
    id: "5",
    title: "Java Spring Developer",
    company: "Vietcombank Digital",
    location: "Hà Nội",
    level: "Mid",
    salary: "$1200-2000",
    skills: ["Java", "Spring Boot", "Spring Data JPA", "Oracle", "REST API", "Security", "JUnit", "Maven", "Git", "OOP"],
    description: "Develop banking digital transformation applications.",
    source: "TopCV",
    postedAt: "2026-10-17",
  },
  {
    id: "6",
    title: "Backend Java Engineer",
    company: "Shopee Vietnam",
    location: "TP.HCM",
    level: "Senior",
    salary: "$3000-5000",
    skills: ["Java", "Spring Boot", "Microservices", "Kafka", "Redis", "MySQL", "Docker", "Kubernetes", "Distributed Systems", "Performance Tuning"],
    description: "Build high-traffic e-commerce systems handling millions of transactions.",
    source: "LinkedIn",
    postedAt: "2026-10-12",
  },
  {
    id: "7",
    title: "Java Developer (Fresher)",
    company: "Harvey Nash Vietnam",
    location: "Hà Nội",
    level: "Junior",
    salary: "$600-900",
    skills: ["Java", "OOP", "Data Structures", "Algorithms", "Spring MVC", "MySQL", "Git", "Problem Solving"],
    description: "Great entry-level opportunity for fresh graduates.",
    source: "ITviec",
    postedAt: "2026-10-19",
  },
  {
    id: "8",
    title: "Java Microservices Developer",
    company: "Grab Vietnam",
    location: "TP.HCM",
    level: "Senior",
    salary: "$3500-5500",
    skills: ["Java", "Spring Boot", "Microservices", "Kafka", "gRPC", "Docker", "Kubernetes", "AWS", "Redis", "PostgreSQL", "System Design"],
    description: "Build ride-hailing backend infrastructure at scale.",
    source: "LinkedIn",
    postedAt: "2026-10-08",
  },
  {
    id: "9",
    title: "Java Full-Stack Developer",
    company: "KMS Technology",
    location: "TP.HCM",
    level: "Mid",
    salary: "$1800-2800",
    skills: ["Java", "Spring Boot", "ReactJS", "TypeScript", "PostgreSQL", "Docker", "REST API", "Agile", "JUnit", "Git"],
    description: "Work on US-based client products as a full-stack Java developer.",
    source: "ITviec",
    postedAt: "2026-10-16",
  },
  {
    id: "10",
    title: "Java Cloud Engineer",
    company: "Vingroup Technology",
    location: "Hà Nội",
    level: "Senior",
    salary: "$2800-4500",
    skills: ["Java", "Spring Boot", "AWS", "Docker", "Kubernetes", "Terraform", "CI/CD", "Microservices", "Redis", "Elasticsearch"],
    description: "Architect and build cloud-native Java applications.",
    source: "LinkedIn",
    postedAt: "2026-10-11",
  },
  {
    id: "11",
    title: "Java Backend Developer",
    company: "Axon Active Vietnam",
    location: "Đà Nẵng",
    level: "Mid",
    salary: "$1300-2200",
    skills: ["Java", "Spring Boot", "PostgreSQL", "Docker", "REST API", "JUnit", "Maven", "Agile", "Git"],
    description: "Swiss software company looking for mid-level Java developer.",
    source: "VietnamWorks",
    postedAt: "2026-10-14",
  },
  {
    id: "12",
    title: "Java Developer Intern",
    company: "TMA Solutions",
    location: "TP.HCM",
    level: "Junior",
    salary: "$300-500",
    skills: ["Java", "OOP", "Data Structures", "SQL", "Git", "Problem Solving"],
    description: "6-month internship program with mentoring.",
    source: "TopCV",
    postedAt: "2026-10-21",
  },
];

export function analyzeSkills(jobs: JobPosting[]): SkillStat[] {
  const skillCount: Record<string, number> = {};
  const skillCategory: Record<string, string> = {
    "Java": "Core Language",
    "Spring Boot": "Framework",
    "Spring MVC": "Framework",
    "Spring Security": "Framework",
    "Spring Data JPA": "Framework",
    "Microservices": "Architecture",
    "Distributed Systems": "Architecture",
    "DDD": "Architecture",
    "System Design": "Architecture",
    "Kafka": "Messaging",
    "RabbitMQ": "Messaging",
    "gRPC": "Messaging",
    "Docker": "DevOps",
    "Kubernetes": "DevOps",
    "CI/CD": "DevOps",
    "AWS": "Cloud",
    "Terraform": "Cloud",
    "MySQL": "Database",
    "PostgreSQL": "Database",
    "Oracle": "Database",
    "Redis": "Database",
    "Elasticsearch": "Database",
    "JUnit": "Testing",
    "Maven": "Build Tools",
    "Git": "Tools",
    "REST API": "API",
    "OOP": "Fundamentals",
    "Data Structures": "Fundamentals",
    "Algorithms": "Fundamentals",
    "Performance Tuning": "Optimization",
    "Leadership": "Soft Skills",
  };

  const skillTrend: Record<string, "up" | "down" | "stable"> = {
    "Java": "stable", "Spring Boot": "up", "Microservices": "up", "Kafka": "up",
    "Docker": "up", "Kubernetes": "up", "AWS": "up", "Redis": "up", "JUnit": "stable",
    "System Design": "up", "gRPC": "up", "DDD": "up", "Maven": "stable",
  };

  jobs.forEach((job) => {
    job.skills.forEach((skill) => {
      skillCount[skill] = (skillCount[skill] || 0) + 1;
    });
  });

  const total = jobs.length;
  return Object.entries(skillCount)
    .map(([skill, count]) => ({
      skill,
      count,
      percentage: Math.round((count / total) * 100),
      category: skillCategory[skill] || "Other",
      trend: skillTrend[skill] || "stable",
    }))
    .sort((a, b) => b.count - a.count);
}

export const ROADMAP_BY_LEVEL: Record<string, TopicRoadmap[]> = {
  Junior: [
    {
      topic: "Java Core & OOP",
      priority: "critical",
      estimatedHours: 20,
      subtopics: ["Classes & Objects", "Inheritance & Polymorphism", "Interfaces & Abstract Classes", "Exception Handling", "Collections Framework", "Generics", "Java 8+ Features (Lambda, Stream, Optional)"],
      resources: ["Effective Java - Joshua Bloch", "Java: The Complete Reference", "Baeldung.com"],
      interviewQuestions: [
        "Difference between Abstract class and Interface?",
        "Explain Java memory model (Stack vs Heap)?",
        "What is the difference between == and .equals()?",
        "Explain SOLID principles with examples",
        "How does HashMap work internally?",
      ],
    },
    {
      topic: "Data Structures & Algorithms",
      priority: "critical",
      estimatedHours: 30,
      subtopics: ["Array, LinkedList, Stack, Queue", "Tree (BST, AVL)", "HashMap & HashSet", "Sorting Algorithms", "Binary Search", "Big O Notation"],
      resources: ["LeetCode Easy/Medium", "GeeksforGeeks", "Cracking the Coding Interview"],
      interviewQuestions: [
        "Implement a stack using two queues",
        "Find duplicates in an array in O(n)",
        "Explain time & space complexity of HashMap operations",
        "Reverse a linked list",
      ],
    },
    {
      topic: "Spring MVC / Spring Boot Basics",
      priority: "high",
      estimatedHours: 15,
      subtopics: ["Dependency Injection & IoC", "Spring MVC Architecture", "REST Controller", "Request Mapping", "Spring Boot Auto-configuration", "application.properties"],
      resources: ["Spring.io official docs", "Spring Boot in Action", "Baeldung Spring tutorials"],
      interviewQuestions: [
        "What is Dependency Injection? Why use it?",
        "Difference between @Component, @Service, @Repository, @Controller?",
        "Explain Spring Boot auto-configuration",
        "How to create a simple REST API with Spring Boot?",
      ],
    },
    {
      topic: "SQL & Database Basics",
      priority: "high",
      estimatedHours: 10,
      subtopics: ["SELECT, JOIN, GROUP BY, HAVING", "Indexes", "Transactions", "ACID properties", "JPA / Hibernate basics"],
      resources: ["W3Schools SQL", "PostgreSQL Tutorial", "Hibernate docs"],
      interviewQuestions: [
        "What is the difference between INNER JOIN and LEFT JOIN?",
        "Explain database indexing and when to use it",
        "What are ACID properties?",
        "Explain N+1 query problem in Hibernate",
      ],
    },
    {
      topic: "Git & Version Control",
      priority: "medium",
      estimatedHours: 5,
      subtopics: ["Git workflow", "Branch, Merge, Rebase", "Pull Request", "Conflict resolution"],
      resources: ["Pro Git book", "GitHub guides"],
      interviewQuestions: [
        "Difference between git merge and git rebase?",
        "How do you resolve a merge conflict?",
        "Explain Git branching strategy (GitFlow)",
      ],
    },
  ],
  Mid: [
    {
      topic: "Spring Boot Advanced",
      priority: "critical",
      estimatedHours: 25,
      subtopics: ["Spring Security (JWT, OAuth2)", "Spring Data JPA (advanced queries)", "Spring AOP", "Caching with Redis", "Async programming (@Async)", "Spring Actuator", "Custom Filters & Interceptors"],
      resources: ["Spring Security in Action", "Baeldung advanced guides", "Official Spring docs"],
      interviewQuestions: [
        "How does Spring Security authentication flow work?",
        "Explain JWT vs Session-based authentication",
        "What is AOP and when to use @Transactional?",
        "How to implement caching with Redis in Spring Boot?",
      ],
    },
    {
      topic: "Microservices Architecture",
      priority: "critical",
      estimatedHours: 30,
      subtopics: ["Service Discovery (Eureka)", "API Gateway (Spring Cloud Gateway)", "Circuit Breaker (Resilience4j)", "Distributed Tracing", "Service Communication (REST, Feign)", "Config Server", "Event-driven with Kafka"],
      resources: ["Building Microservices - Sam Newman", "Spring Cloud docs", "Microservices.io patterns"],
      interviewQuestions: [
        "Explain CAP theorem",
        "How to handle distributed transactions (Saga pattern)?",
        "What is Circuit Breaker and why use it?",
        "Difference between choreography and orchestration in microservices?",
      ],
    },
    {
      topic: "Database Design & Optimization",
      priority: "high",
      estimatedHours: 15,
      subtopics: ["Database normalization", "Query optimization", "Indexing strategies", "Connection pooling", "Read replicas", "Database sharding basics"],
      resources: ["Use The Index Luke", "High Performance MySQL", "Database internals"],
      interviewQuestions: [
        "How to optimize a slow SQL query?",
        "What is database connection pooling?",
        "Explain the difference between clustered and non-clustered indexes",
        "When would you use NoSQL vs SQL?",
      ],
    },
    {
      topic: "Concurrency & Multithreading",
      priority: "high",
      estimatedHours: 20,
      subtopics: ["Thread lifecycle", "Synchronized, volatile", "java.util.concurrent package", "ExecutorService & ThreadPool", "CompletableFuture", "Deadlock prevention", "Lock mechanisms"],
      resources: ["Java Concurrency in Practice", "Baeldung concurrency tutorials"],
      interviewQuestions: [
        "What is a race condition? How to prevent it?",
        "Explain the difference between synchronized and ReentrantLock",
        "What is CompletableFuture and how to chain async operations?",
        "How does ThreadPoolExecutor work?",
      ],
    },
    {
      topic: "Docker & DevOps Basics",
      priority: "medium",
      estimatedHours: 10,
      subtopics: ["Dockerfile, docker-compose", "Container networking", "Volumes", "Basic Kubernetes (pods, services)", "CI/CD pipeline basics"],
      resources: ["Docker docs", "Kubernetes.io", "GitHub Actions docs"],
      interviewQuestions: [
        "What is the difference between Docker container and image?",
        "Explain docker-compose networking",
        "What is a Kubernetes pod vs deployment vs service?",
      ],
    },
  ],
  Senior: [
    {
      topic: "System Design",
      priority: "critical",
      estimatedHours: 40,
      subtopics: ["Load Balancing", "Caching strategies (CDN, Redis, local cache)", "Database scaling (sharding, replication)", "Message queues", "CAP theorem", "Consistency models", "Designing URL shortener, Twitter, Uber"],
      resources: ["System Design Interview - Alex Xu", "Designing Data-Intensive Applications", "HighScalability.com"],
      interviewQuestions: [
        "Design a URL shortener that handles 100M URLs",
        "How would you design a real-time notification system?",
        "Explain how you'd scale a monolith to microservices",
        "Design a payment processing system",
      ],
    },
    {
      topic: "Kafka & Event Streaming",
      priority: "critical",
      estimatedHours: 20,
      subtopics: ["Topics, partitions, consumer groups", "At-least-once vs exactly-once delivery", "Kafka Streams", "Schema Registry (Avro)", "Offset management", "Dead letter queues"],
      resources: ["Kafka: The Definitive Guide", "Confluent documentation", "Kafka docs"],
      interviewQuestions: [
        "Explain Kafka's message ordering guarantees",
        "How to handle duplicate messages in Kafka consumer?",
        "What is the difference between Kafka and RabbitMQ?",
        "Explain Kafka consumer group rebalancing",
      ],
    },
    {
      topic: "Performance Tuning & JVM",
      priority: "high",
      estimatedHours: 25,
      subtopics: ["JVM memory model (Heap, MetaSpace, Stack)", "Garbage Collectors (G1, ZGC, Shenandoah)", "JVM profiling tools (JProfiler, async-profiler)", "JIT compilation", "Memory leak detection", "Performance benchmarking (JMH)"],
      resources: ["Java Performance - Scott Oaks", "JVM Internals", "Oracle GC tuning docs"],
      interviewQuestions: [
        "Explain how Garbage Collection works in Java",
        "What's the difference between G1GC and ZGC?",
        "How to diagnose and fix a memory leak in production?",
        "What JVM flags would you tune for a high-throughput service?",
      ],
    },
    {
      topic: "Cloud & Kubernetes (Advanced)",
      priority: "high",
      estimatedHours: 20,
      subtopics: ["Kubernetes deployments, StatefulSets, DaemonSets", "Helm charts", "AWS services (ECS, EKS, RDS, ElastiCache)", "Service mesh (Istio)", "Monitoring (Prometheus, Grafana)", "Log aggregation (ELK Stack)"],
      resources: ["Kubernetes in Action", "AWS well-architected framework", "Cloud Native Patterns"],
      interviewQuestions: [
        "How to do zero-downtime deployment in Kubernetes?",
        "Explain Kubernetes resource limits and requests",
        "How to set up horizontal pod autoscaling?",
        "What is a service mesh and when to use Istio?",
      ],
    },
    {
      topic: "Domain-Driven Design & Architecture",
      priority: "medium",
      estimatedHours: 15,
      subtopics: ["Bounded contexts", "Aggregates & Entities", "Domain events", "CQRS pattern", "Event sourcing", "Hexagonal architecture", "Clean Architecture"],
      resources: ["Domain-Driven Design - Eric Evans", "Implementing DDD - Vaughn Vernon"],
      interviewQuestions: [
        "What is CQRS and when to use it?",
        "Explain event sourcing vs traditional state storage",
        "How to design bounded contexts for an e-commerce system?",
        "What is the difference between Clean Architecture and Hexagonal Architecture?",
      ],
    },
  ],
};
