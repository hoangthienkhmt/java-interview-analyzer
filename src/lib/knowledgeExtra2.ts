// ============================================================
// EXTRA Q&A (part 2) — appended to existing topics:
// concurrency, spring-boot, microservices, system-design
// plus NEW topics: design-patterns, database, testing
// ============================================================
import type { QnA, KnowledgeTopic } from "./knowledgeBase";

export const EXTRA_QNAS_2: Record<string, QnA[]> = {
  // ───────────────────── CONCURRENCY ─────────────────────
  concurrency: [
    {
      id: "thread-4",
      question: "Explain the Thread lifecycle and the difference between wait(), sleep(), join(), and yield().",
      answer:
        "States: **NEW → RUNNABLE → (BLOCKED | WAITING | TIMED_WAITING) → TERMINATED**. `sleep(ms)` pauses the current thread but **keeps holding locks**. `wait()` must be called inside `synchronized`, **releases the monitor** and waits for `notify()/notifyAll()` — always call it in a `while` loop (spurious wakeups). `join()` waits for another thread to finish. `yield()` is only a hint to the scheduler. Prefer higher-level tools (`BlockingQueue`, `CountDownLatch`, `Condition`) over raw wait/notify.",
      code: `// Producer-consumer with wait/notify (classic)
class Buffer {
    private final Queue<Integer> q = new LinkedList<>();
    private final int cap = 5;

    public synchronized void put(int v) throws InterruptedException {
        while (q.size() == cap) wait();   // while, NOT if (spurious wakeups)
        q.add(v);
        notifyAll();
    }
    public synchronized int take() throws InterruptedException {
        while (q.isEmpty()) wait();       // releases the lock while waiting
        int v = q.remove();
        notifyAll();
        return v;
    }
}

// Modern alternative: BlockingQueue does all of this for you
BlockingQueue<Integer> bq = new ArrayBlockingQueue<>(5);
bq.put(1);          // blocks if full
int v = bq.take();  // blocks if empty`,
      codeLanguage: "java",
      tags: ["Thread Lifecycle", "wait", "notify", "sleep", "join", "BlockingQueue"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
    {
      id: "thread-5",
      question: "How does ThreadPoolExecutor work? How do you size and configure a thread pool?",
      answer:
        "Parameters: `corePoolSize`, `maximumPoolSize`, `keepAliveTime`, a **work queue**, a `ThreadFactory`, and a **RejectedExecutionHandler**. Flow: new task → if threads < core, start a new thread → else enqueue → if queue is full and threads < max, start extra thread → else **reject** (Abort, CallerRuns, Discard, DiscardOldest). Sizing: **CPU-bound** ≈ `N cores (+1)`; **I/O-bound** ≈ `N × (1 + waitTime/computeTime)`. Avoid `Executors.newFixedThreadPool` / `newCachedThreadPool` in production — unbounded queue or unbounded threads → OOM. Always `shutdown()`.",
      code: `ThreadPoolExecutor executor = new ThreadPoolExecutor(
    4,                                   // core
    8,                                   // max
    60, TimeUnit.SECONDS,                // idle keep-alive for non-core
    new ArrayBlockingQueue<>(100),       // BOUNDED queue
    new ThreadFactoryBuilder().setNameFormat("order-%d").build(), // Guava; name threads!
    new ThreadPoolExecutor.CallerRunsPolicy() // back-pressure when saturated
);

Future<String> f = executor.submit(() -> "result");
String r = f.get(2, TimeUnit.SECONDS);   // always use timeouts

executor.shutdown();
if (!executor.awaitTermination(30, TimeUnit.SECONDS)) executor.shutdownNow();

// Spring: @Async with a custom executor bean
@Bean(name = "ioExecutor")
public Executor ioExecutor() {
    ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
    ex.setCorePoolSize(8); ex.setMaxPoolSize(16); ex.setQueueCapacity(200);
    ex.setThreadNamePrefix("io-"); ex.initialize();
    return ex;
}`,
      codeLanguage: "java",
      tags: ["ThreadPoolExecutor", "ExecutorService", "Thread Pool", "Rejection Policy"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "thread-6",
      question: "CountDownLatch vs CyclicBarrier vs Semaphore — when to use each?",
      answer:
        "**CountDownLatch**: one-shot; threads wait until a count reaches 0 (e.g., main waits for N workers to finish; can't be reset). **CyclicBarrier**: reusable; N threads wait for each other at a barrier point and then proceed together (parallel phases). **Semaphore**: controls access to N permits (rate-limit / connection-pool-like resource limiting). **Phaser** is a flexible, dynamic version. **Exchanger** swaps data between two threads.",
      code: `// CountDownLatch: wait for 3 services to start
CountDownLatch latch = new CountDownLatch(3);
for (int i = 0; i < 3; i++) {
    executor.submit(() -> { startService(); latch.countDown(); });
}
latch.await(10, TimeUnit.SECONDS);   // main proceeds when count == 0

// CyclicBarrier: all workers sync at end of each phase, reusable
CyclicBarrier barrier = new CyclicBarrier(4, () -> System.out.println("Phase done"));
// each worker: doPhase1(); barrier.await(); doPhase2(); barrier.await();

// Semaphore: max 5 concurrent calls to a fragile API
Semaphore sem = new Semaphore(5);
void callApi() throws InterruptedException {
    sem.acquire();
    try { api.call(); } finally { sem.release(); }
}`,
      codeLanguage: "java",
      tags: ["CountDownLatch", "CyclicBarrier", "Semaphore", "Synchronizers"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
    {
      id: "thread-7",
      question: "ReentrantLock vs synchronized, and ReadWriteLock / StampedLock?",
      answer:
        "`synchronized` is simple, automatic release, JVM-optimized, but not interruptible, no timeout, no fairness. **ReentrantLock** adds `tryLock()` (with timeout), `lockInterruptibly()`, **fairness** option, and multiple **Conditions**; you MUST unlock in `finally`. **ReentrantReadWriteLock** allows many concurrent readers OR one writer — great for read-heavy data. **StampedLock** adds *optimistic reads* for even better read throughput (not reentrant). Use `synchronized` by default; reach for Lock when you need its extra features.",
      code: `class Cache {
    private final Map<String, String> map = new HashMap<>();
    private final ReentrantReadWriteLock rw = new ReentrantReadWriteLock();

    String get(String k) {
        rw.readLock().lock();            // many readers at once
        try { return map.get(k); }
        finally { rw.readLock().unlock(); }
    }
    void put(String k, String v) {
        rw.writeLock().lock();           // exclusive
        try { map.put(k, v); }
        finally { rw.writeLock().unlock(); }
    }
}

// tryLock avoids deadlock / indefinite blocking
if (lock.tryLock(200, TimeUnit.MILLISECONDS)) {
    try { /* critical section */ } finally { lock.unlock(); }
} else {
    // fallback / retry later
}`,
      codeLanguage: "java",
      tags: ["ReentrantLock", "ReadWriteLock", "StampedLock", "synchronized", "Condition"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "thread-8",
      question: "What is the Java Memory Model (JMM) and the happens-before relationship?",
      answer:
        "The **JMM** defines how threads see each other's writes through memory (CPU caches/registers cause stale reads and instruction reordering). **Happens-before** guarantees that if action A happens-before B, A's effects are visible to B. Key rules: unlock → subsequent lock on same monitor; **volatile write → subsequent volatile read**; `Thread.start()` → actions in started thread; thread's actions → `join()` return; static initializer → class use; final fields are safely published after constructor. This is why **double-checked locking** needs `volatile`.",
      code: `// Thread-safe lazy Singleton: Double-Checked Locking
public class Singleton {
    private static volatile Singleton instance; // volatile is REQUIRED
    private Singleton() {}

    public static Singleton getInstance() {
        if (instance == null) {                     // 1st check (no lock)
            synchronized (Singleton.class) {
                if (instance == null) {             // 2nd check
                    instance = new Singleton();     // without volatile, may be reordered:
                }                                    // reference published BEFORE construction ends
            }
        }
        return instance;
    }
}

// Simplest & safe alternative: Initialization-on-demand holder
class Holder {
    private static class Lazy { static final Holder INSTANCE = new Holder(); }
    static Holder get() { return Lazy.INSTANCE; }   // class init is thread-safe by JLS
}`,
      codeLanguage: "java",
      tags: ["Java Memory Model", "happens-before", "volatile", "Double-Checked Locking", "Singleton"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "thread-9",
      question: "What is ThreadLocal and what are its pitfalls?",
      answer:
        "`ThreadLocal<T>` gives each thread its **own copy** of a variable — used for per-request context (user, trace id, `SimpleDateFormat`, DB connection). Pitfall: in **thread pools** threads are reused, so values leak between requests and cause **memory leaks** unless you call `remove()` in a `finally`. It also doesn't propagate to child/async threads (use `InheritableThreadLocal` or explicit context passing; for virtual threads prefer `ScopedValue`). Spring's `SecurityContextHolder` and `@Transactional` use it internally.",
      code: `public class RequestContext {
    private static final ThreadLocal<String> USER = new ThreadLocal<>();
    public static void set(String u) { USER.set(u); }
    public static String get() { return USER.get(); }
    public static void clear() { USER.remove(); }   // CRITICAL in thread pools
}

// Servlet filter
public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) throws ... {
    try {
        RequestContext.set(extractUser(req));
        chain.doFilter(req, res);
    } finally {
        RequestContext.clear();      // otherwise next request on this thread sees stale user
    }
}`,
      codeLanguage: "java",
      tags: ["ThreadLocal", "Memory Leak", "Thread Pool", "Context"],
      difficulty: "medium",
      source: "Baeldung",
    },
  ],

  // ───────────────────── SPRING BOOT ─────────────────────
  "spring-boot": [
    {
      id: "sb-4",
      question: "What are IoC and Dependency Injection? Constructor vs Field vs Setter injection?",
      answer:
        "**IoC (Inversion of Control)**: the container (ApplicationContext) creates and wires objects instead of your code calling `new`. **DI** is the mechanism. **Constructor injection (recommended)**: dependencies are `final`, object is always fully initialized, easy to unit-test without Spring, circular dependencies are detected early. **Setter injection**: for optional dependencies. **Field injection** (`@Autowired` on a field): short but hides dependencies, can't be `final`, needs reflection/Spring to test — discouraged. With a single constructor, `@Autowired` is optional. Use `@Qualifier`/`@Primary` to disambiguate multiple beans of the same type.",
      code: `@Service
public class OrderService {
    private final OrderRepository repo;          // final = immutable, required
    private final PaymentClient payment;

    // Single constructor -> @Autowired is implicit
    public OrderService(OrderRepository repo,
                        @Qualifier("stripeClient") PaymentClient payment) {
        this.repo = repo;
        this.payment = payment;
    }
}

// Lombok shortcut
@Service
@RequiredArgsConstructor
public class InvoiceService {
    private final InvoiceRepository repo;
}

// Unit test without Spring
OrderService svc = new OrderService(mock(OrderRepository.class), mock(PaymentClient.class));`,
      codeLanguage: "java",
      tags: ["IoC", "Dependency Injection", "Constructor Injection", "@Autowired", "@Qualifier"],
      difficulty: "easy",
      source: "GeeksForGeeks",
    },
    {
      id: "sb-5",
      question: "Explain Spring Bean scopes and the Bean lifecycle.",
      answer:
        "Scopes: **singleton** (default, one per container — must be stateless/thread-safe), **prototype** (new instance per request for the bean), and web scopes **request**, **session**, **application**. Lifecycle: instantiate → populate dependencies → `BeanNameAware`/`ApplicationContextAware` → `BeanPostProcessor.postProcessBeforeInitialization` → `@PostConstruct` / `InitializingBean.afterPropertiesSet` / init-method → `postProcessAfterInitialization` (AOP proxies created here) → bean in use → `@PreDestroy` / `DisposableBean.destroy` on shutdown. Injecting a prototype into a singleton gives only ONE instance unless you use `ObjectProvider` or a scoped proxy.",
      code: `@Component
@Scope("prototype")
public class ShoppingCart { }

@Service
public class CheckoutService {
    private final ObjectProvider<ShoppingCart> cartProvider;
    public CheckoutService(ObjectProvider<ShoppingCart> p) { this.cartProvider = p; }

    void checkout() {
        ShoppingCart cart = cartProvider.getObject();   // fresh instance each call
    }
}

@Component
public class CacheWarmer {
    @PostConstruct
    void init() { /* runs after dependencies are injected */ }

    @PreDestroy
    void cleanup() { /* runs on context shutdown */ }
}`,
      codeLanguage: "java",
      tags: ["Bean Scope", "Bean Lifecycle", "singleton", "prototype", "@PostConstruct"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
    {
      id: "sb-6",
      question: "How does Spring Boot auto-configuration work?",
      answer:
        "`@SpringBootApplication` = `@Configuration` + `@EnableAutoConfiguration` + `@ComponentScan`. At startup, Boot reads candidate configuration classes listed in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` (previously `spring.factories`) from every starter jar on the classpath. Each is guarded by **conditions**: `@ConditionalOnClass` (a library is present), `@ConditionalOnMissingBean` (back off if the user defined their own bean), `@ConditionalOnProperty`. So adding `spring-boot-starter-data-jpa` + a DB driver auto-configures `DataSource`, `EntityManagerFactory`, and transaction manager. Debug it with `--debug` or the `/actuator/conditions` endpoint.",
      code: `// Simplified auto-configuration
@AutoConfiguration
@ConditionalOnClass(DataSource.class)
@EnableConfigurationProperties(DataSourceProperties.class)
public class DataSourceAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean            // backs off if YOU define a DataSource bean
    public DataSource dataSource(DataSourceProperties props) {
        return props.initializeDataSourceBuilder().build();
    }
}

// Your own custom starter
@AutoConfiguration
@ConditionalOnProperty(prefix = "my.feature", name = "enabled", havingValue = "true")
public class MyFeatureAutoConfiguration {
    @Bean MyFeatureService myFeatureService() { return new MyFeatureService(); }
}
// Register in: META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports

// Exclude an auto-config
@SpringBootApplication(exclude = { SecurityAutoConfiguration.class })`,
      codeLanguage: "java",
      tags: ["Auto-configuration", "@SpringBootApplication", "@Conditional", "Starter"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "sb-7",
      question: "How do you handle exceptions globally in a Spring REST API?",
      answer:
        "Use `@RestControllerAdvice` with `@ExceptionHandler` methods to centralize error → HTTP response mapping, keeping controllers clean. Return a consistent error body (Spring 6 / Boot 3 supports RFC 7807 **ProblemDetail**). Map: validation errors (`MethodArgumentNotValidException`) → 400, not found → 404, conflict → 409, auth → 401/403, unexpected → 500 (never leak stack traces). Combine with Bean Validation (`@Valid`, `@NotBlank`, `@Email`).",
      code: `@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(OrderNotFoundException.class)
    public ProblemDetail handleNotFound(OrderNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        pd.setTitle("Order not found");
        return pd;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getFieldErrors()
          .forEach(fe -> errors.put(fe.getField(), fe.getDefaultMessage()));
        return ResponseEntity.badRequest().body(errors);
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleAny(Exception ex) {
        log.error("Unexpected error", ex);                       // log internally
        return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Internal error");
    }
}

// DTO validation
public record CreateUserRequest(
    @NotBlank String name,
    @Email @NotBlank String email,
    @Min(18) int age) {}

@PostMapping("/users")
public User create(@Valid @RequestBody CreateUserRequest req) { ... }`,
      codeLanguage: "java",
      tags: ["@RestControllerAdvice", "@ExceptionHandler", "Validation", "ProblemDetail", "REST"],
      difficulty: "medium",
      source: "Baeldung",
    },
    {
      id: "sb-8",
      question: "How does Spring AOP work? Why does @Transactional self-invocation fail?",
      answer:
        "Spring AOP uses **runtime proxies** — JDK dynamic proxies (when the bean implements an interface) or **CGLIB** subclass proxies (default in Boot). Cross-cutting concerns (`@Transactional`, `@Cacheable`, `@Async`, `@Retryable`, logging, security) are applied by the proxy intercepting calls. Terms: **Aspect**, **Advice** (@Before/@After/@Around), **Pointcut**, **JoinPoint**. **Self-invocation problem**: a call `this.otherMethod()` inside the same class bypasses the proxy, so the annotation is ignored. Fixes: move the method to another bean, inject self lazily, or use AspectJ weaving. Also methods must be public/non-final.",
      code: `@Aspect
@Component
public class TimingAspect {
    @Around("execution(* com.shop.service..*(..))")
    public Object time(ProceedingJoinPoint pjp) throws Throwable {
        long start = System.nanoTime();
        try {
            return pjp.proceed();
        } finally {
            long ms = (System.nanoTime() - start) / 1_000_000;
            log.info("{} took {} ms", pjp.getSignature(), ms);
        }
    }
}

@Service
public class ReportService {
    public void generate() {
        this.saveAudit();          // BYPASSES the proxy -> NO new transaction!
    }
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveAudit() { ... }
}

// Fix: extract saveAudit() into AuditService and inject it:
// auditService.saveAudit();   // goes through the proxy`,
      codeLanguage: "java",
      tags: ["AOP", "Proxy", "CGLIB", "@Transactional", "Self-invocation", "Aspect"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "sb-9",
      question: "Spring Boot profiles, externalized configuration, and Actuator — how are they used?",
      answer:
        "**Profiles** (`dev`, `test`, `prod`) activate different beans/properties: `application-prod.yml`, `@Profile(\"prod\")`, `spring.profiles.active=prod`. **Config precedence** (high → low): command-line args > env variables > `application-{profile}` > `application.yml` > defaults; so secrets belong in env vars/Vault, not in git. Bind typed config with `@ConfigurationProperties`. **Actuator** exposes ops endpoints: `/actuator/health` (liveness/readiness probes for Kubernetes), `/metrics` (Micrometer → Prometheus/Grafana), `/info`, `/env`, `/loggers`, `/threaddump`. Secure and expose only what you need.",
      code: `# application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: \${DB_USER}            # from environment variable
    password: \${DB_PASSWORD}
app:
  jwt:
    secret: \${JWT_SECRET}
    expiration-ms: 3600000
management:
  endpoints:
    web:
      exposure:
        include: health,info,prometheus
  endpoint:
    health:
      probes:
        enabled: true               # /health/liveness, /health/readiness

// Type-safe binding
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, long expirationMs) {}

@Configuration
@EnableConfigurationProperties(JwtProperties.class)
class AppConfig {}

@Bean @Profile("dev")
DataSource h2DataSource() { ... }`,
      codeLanguage: "java",
      tags: ["Profiles", "Actuator", "@ConfigurationProperties", "Configuration", "Kubernetes"],
      difficulty: "medium",
      source: "Baeldung",
    },
  ],

  // ───────────────────── MICROSERVICES ─────────────────────
  microservices: [
    {
      id: "ms-4",
      question: "What are microservices? Advantages vs disadvantages compared to a monolith?",
      answer:
        "Microservices structure an app as **small, independently deployable services**, each owning a business capability and its own data, communicating via APIs/events. **Pros**: independent deploy & scale, technology freedom, fault isolation, team autonomy. **Cons**: distributed-system complexity (network latency, partial failure), data consistency (no cross-service ACID), operational overhead (observability, CI/CD, service discovery), harder testing/debugging. Rule of thumb: start with a **modular monolith**, split when team/scale demands it; split along **bounded contexts (DDD)**, not technical layers.",
      tags: ["Microservices", "Monolith", "DDD", "Bounded Context", "Architecture"],
      difficulty: "easy",
      source: "GeeksForGeeks",
    },
    {
      id: "ms-5",
      question: "What is an API Gateway and how does it differ from a Load Balancer / Service Discovery?",
      answer:
        "An **API Gateway** (Spring Cloud Gateway, Kong, AWS API GW) is the single entry point for clients: routing, **authentication/authorization**, **rate limiting**, request aggregation, protocol translation, TLS termination, caching, and logging. A **Load Balancer** just distributes traffic across instances (L4/L7). **Service Discovery** (Eureka, Consul, Kubernetes DNS) lets services find each other's dynamic addresses via a registry with heartbeats — **client-side** (client asks registry & balances, e.g., Spring Cloud LoadBalancer) vs **server-side** (router/LB asks registry). Avoid putting business logic in the gateway.",
      code: `// Spring Cloud Gateway routes (application.yml)
// spring:
//   cloud:
//     gateway:
//       routes:
//         - id: order-service
//           uri: lb://ORDER-SERVICE          # lb:// = discovery + load balancing
//           predicates:
//             - Path=/api/orders/**
//           filters:
//             - StripPrefix=1
//             - name: RequestRateLimiter
//               args:
//                 redis-rate-limiter.replenishRate: 10
//                 redis-rate-limiter.burstCapacity: 20

// Java DSL + custom filter
@Bean
RouteLocator routes(RouteLocatorBuilder b) {
    return b.routes()
        .route("user-service", r -> r.path("/api/users/**")
            .filters(f -> f.filter(authFilter))   // JWT check once, at the edge
            .uri("lb://USER-SERVICE"))
        .build();
}`,
      codeLanguage: "java",
      tags: ["API Gateway", "Service Discovery", "Eureka", "Load Balancer", "Spring Cloud Gateway"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
    {
      id: "ms-6",
      question: "Synchronous (REST/gRPC/Feign) vs asynchronous (messaging) communication between services?",
      answer:
        "**Synchronous** (REST, gRPC, OpenFeign): simple request/response, immediate result, but creates **temporal coupling** — if the callee is down/slow the caller suffers (needs timeouts, retries, circuit breakers). **Asynchronous** (Kafka, RabbitMQ): fire-and-forget **events**, loose coupling, buffers spikes, enables event sourcing/CQRS, but eventual consistency and harder debugging. Use sync for queries needing an immediate answer; use async for commands/notifications/workflows across bounded contexts. Make consumers **idempotent** (at-least-once delivery) and use the **Outbox pattern** to publish events atomically with the DB write.",
      code: `// Declarative REST client (OpenFeign) with resilience
@FeignClient(name = "inventory-service", fallback = InventoryFallback.class)
public interface InventoryClient {
    @GetMapping("/inventory/{sku}")
    StockInfo getStock(@PathVariable String sku);
}

@Component
class InventoryFallback implements InventoryClient {
    public StockInfo getStock(String sku) { return StockInfo.unknown(sku); }
}

// Outbox pattern: write business data + event in ONE local transaction
@Transactional
public void placeOrder(Order o) {
    orderRepo.save(o);
    outboxRepo.save(new OutboxEvent("OrderPlaced", toJson(o)));   // same TX
}
// A separate relay (poller / Debezium CDC) publishes outbox rows to Kafka

// Idempotent consumer
@KafkaListener(topics = "orders")
void handle(OrderEvent e) {
    if (processedRepo.existsById(e.getEventId())) return;   // already handled
    process(e);
    processedRepo.save(new ProcessedEvent(e.getEventId()));
}`,
      codeLanguage: "java",
      tags: ["REST", "gRPC", "Feign", "Kafka", "Outbox Pattern", "Idempotency", "Event-Driven"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "ms-7",
      question: "How do you do observability in microservices — logging, metrics, distributed tracing?",
      answer:
        "Three pillars: **Logs** (structured JSON, centralized in ELK/Loki, include a **correlation/trace id**), **Metrics** (Micrometer → Prometheus → Grafana; RED = Rate/Errors/Duration, USE for resources), **Traces** (follow one request across services — Micrometer Tracing with OpenTelemetry/Zipkin/Jaeger; a trace is a tree of **spans**). Plus health checks and alerting on SLOs. Propagate `traceparent` headers across HTTP and message headers so spans link up.",
      code: `// pom.xml: micrometer-tracing-bridge-otel + opentelemetry-exporter-zipkin
// application.yml
// management:
//   tracing:
//     sampling:
//       probability: 1.0        # lower in prod (e.g. 0.1)
// logging:
//   pattern:
//     level: "%5p [\${spring.application.name},%X{traceId},%X{spanId}]"

// Custom business metric
@Service
public class PaymentService {
    private final Counter failures;
    private final Timer timer;
    public PaymentService(MeterRegistry registry) {
        this.failures = registry.counter("payment.failures");
        this.timer = registry.timer("payment.latency");
    }
    public void pay(Order o) {
        timer.record(() -> {
            try { gateway.charge(o); }
            catch (Exception e) { failures.increment(); throw e; }
        });
    }
}

// MDC puts trace id in every log line automatically (via Micrometer Tracing)
log.info("Processing order {}", orderId); // -> [order-svc,4bf92f35...,00f067aa...] Processing order 42`,
      codeLanguage: "java",
      tags: ["Observability", "Tracing", "OpenTelemetry", "Micrometer", "Prometheus", "Logging"],
      difficulty: "medium",
      source: "Baeldung",
    },
    {
      id: "ms-8",
      question: "What is CQRS and Event Sourcing? When should (and shouldn't) you use them?",
      answer:
        "**CQRS** separates the **write model** (commands, validated business logic) from the **read model** (denormalized, query-optimized views), allowing independent scaling and different stores (e.g., Postgres for writes, Elasticsearch/Redis for reads). **Event Sourcing** stores state as an **append-only log of events** rather than current state; current state = replay of events (plus snapshots). Gains: full audit trail, time travel, easy event-driven integration. Costs: complexity, eventual consistency between models, event schema versioning, steep learning curve. Use for audit-heavy / complex domains (banking, orders); avoid for simple CRUD.",
      code: `// Command side
public record PlaceOrderCommand(UUID orderId, UUID customerId, List<Item> items) {}

@Service
class OrderCommandHandler {
    void handle(PlaceOrderCommand c) {
        Order o = Order.place(c);                    // domain logic + invariants
        eventStore.append(o.getId(), o.pendingEvents()); // OrderPlaced event
    }
}

// Query side: projection builds a read-optimized view from events
@Component
class OrderSummaryProjection {
    @KafkaListener(topics = "order-events")
    void on(OrderPlaced e) {
        summaryRepo.save(new OrderSummary(e.orderId(), e.customerName(), e.total()));
    }
}

@RestController
class OrderQueryController {
    @GetMapping("/orders/{id}")
    OrderSummary get(@PathVariable UUID id) { return summaryRepo.findById(id).orElseThrow(); }
}`,
      codeLanguage: "java",
      tags: ["CQRS", "Event Sourcing", "Microservices", "Architecture", "Projection"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },
  ],

  // ───────────────────── SYSTEM DESIGN ─────────────────────
  "system-design": [
    {
      id: "sd-3",
      question: "How would you design a rate limiter? Compare Token Bucket, Leaky Bucket, Fixed and Sliding Window.",
      answer:
        "**Fixed window**: counter per time window — simple but allows 2× bursts at window edges. **Sliding window (log/counter)**: accurate, more memory/CPU. **Token bucket**: tokens refill at a constant rate, each request consumes one; allows controlled **bursts** — most popular (used by AWS/Stripe). **Leaky bucket**: requests drain at a fixed rate — smooths traffic. In a distributed setup keep state in **Redis** and make check+update **atomic** (Lua script / `INCR` + `EXPIRE`). Return `429 Too Many Requests` with `Retry-After`; apply per user / API key / IP at the **gateway**.",
      code: `// Token bucket (single node)
class TokenBucket {
    private final long capacity;
    private final double refillPerSec;
    private double tokens;
    private long lastRefill = System.nanoTime();

    TokenBucket(long capacity, double refillPerSec) {
        this.capacity = capacity; this.refillPerSec = refillPerSec; this.tokens = capacity;
    }
    synchronized boolean tryAcquire() {
        long now = System.nanoTime();
        tokens = Math.min(capacity, tokens + (now - lastRefill) / 1e9 * refillPerSec);
        lastRefill = now;
        if (tokens >= 1) { tokens -= 1; return true; }
        return false;
    }
}

// Distributed: Redis Lua (atomic) -- fixed window counter
// local c = redis.call('INCR', KEYS[1])
// if c == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
// return c <= tonumber(ARGV[2]) and 1 or 0

// Library option: Bucket4j or Resilience4j RateLimiter`,
      codeLanguage: "java",
      tags: ["Rate Limiter", "Token Bucket", "Redis", "System Design", "API"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },
    {
      id: "sd-4",
      question: "How do you design a URL shortener (like bit.ly)?",
      answer:
        "**Requirements**: create short link, redirect (read-heavy ~100:1), optional expiry/analytics. **Key generation**: Base62-encode an auto-increment/**Snowflake** id (no collisions, 7 chars ≈ 3.5 trillion), or pre-generate keys (Key Generation Service), or hash + collision check. **Storage**: key-value store (DynamoDB/Cassandra/Postgres with index on `short_code`). **Read path**: `GET /{code}` → **cache (Redis)** → DB → `301/302` redirect (302 if you need analytics; 301 is cached by browsers). **Scale**: CDN/edge, read replicas, shard by code, async click-event pipeline (Kafka) for analytics, rate-limit creation, validate URLs against abuse.",
      code: `public class Base62 {
    private static final String ALPHABET =
        "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

    public static String encode(long n) {
        if (n == 0) return "0";
        StringBuilder sb = new StringBuilder();
        while (n > 0) { sb.append(ALPHABET.charAt((int) (n % 62))); n /= 62; }
        return sb.reverse().toString();
    }
    public static long decode(String s) {
        long n = 0;
        for (char c : s.toCharArray()) n = n * 62 + ALPHABET.indexOf(c);
        return n;
    }
}

@RestController
class RedirectController {
    @GetMapping("/{code}")
    ResponseEntity<Void> redirect(@PathVariable String code) {
        String url = cache.get(code)                                  // 1. Redis
            .orElseGet(() -> repo.findByCode(code)                   // 2. DB
                .map(UrlMapping::getLongUrl)
                .orElseThrow(NotFoundException::new));
        clickEvents.publish(code);                                    // async analytics
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(url)).build();
    }
}`,
      codeLanguage: "java",
      tags: ["URL Shortener", "Base62", "System Design", "Redis", "Scalability"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },
    {
      id: "sd-5",
      question: "Load balancing algorithms, horizontal vs vertical scaling, and database sharding/replication?",
      answer:
        "**Scaling**: vertical = bigger machine (simple, limited, SPOF); horizontal = more machines (needs stateless services — keep session in Redis/JWT). **LB algorithms**: Round Robin, Weighted RR, **Least Connections**, IP Hash / **Consistent Hashing** (sticky, minimal reshuffle when nodes change). **Replication**: leader–follower (writes to leader, reads from replicas — replica lag → eventual consistency). **Sharding**: partition data across DBs by key — **range**, **hash**, or **directory**; costs: cross-shard joins/transactions, hot shards, resharding (use consistent hashing / virtual nodes). Add **caching, CDN, async queues**, and **idempotent retries** to handle load.",
      code: `// Consistent hashing ring with virtual nodes (minimal key movement on scale-out)
class ConsistentHash<T> {
    private final TreeMap<Integer, T> ring = new TreeMap<>();
    private final int vnodes;
    ConsistentHash(int vnodes) { this.vnodes = vnodes; }

    void addNode(T node) {
        for (int i = 0; i < vnodes; i++) ring.put(hash(node + "#" + i), node);
    }
    void removeNode(T node) {
        for (int i = 0; i < vnodes; i++) ring.remove(hash(node + "#" + i));
    }
    T getNode(String key) {
        if (ring.isEmpty()) return null;
        Map.Entry<Integer, T> e = ring.ceilingEntry(hash(key));
        return (e != null ? e : ring.firstEntry()).getValue(); // wrap around
    }
    private int hash(String s) { return Hashing.murmur3_32_fixed().hashString(s, UTF_8).asInt(); }
}

// Read/write splitting in Spring: route @Transactional(readOnly = true)
// to replica via AbstractRoutingDataSource`,
      codeLanguage: "java",
      tags: ["Load Balancing", "Sharding", "Replication", "Consistent Hashing", "Scaling"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },
  ],
};

// ============================================================
// NEW TOPICS
// ============================================================
export const NEW_TOPICS: KnowledgeTopic[] = [
  // ───────────────────── DESIGN PATTERNS ─────────────────────
  {
    id: "design-patterns",
    title: "Design Patterns",
    icon: "🎨",
    color: "#a855f7",
    description: "Singleton, Factory, Builder, Strategy, Observer, Decorator, Proxy",
    qnas: [
      {
        id: "dp-1",
        question: "How do you implement a thread-safe Singleton in Java? Which approach is the best?",
        answer:
          "Options: (1) **Enum singleton** — the best per *Effective Java*: thread-safe, serialization-safe, reflection-safe. (2) **Initialization-on-demand holder** — lazy, thread-safe, no locking. (3) **Double-checked locking** with `volatile`. (4) Eager `static final` instance. Pitfalls of classic singletons: breakable by **reflection**, **serialization** (`readResolve`), and **cloning**; they also hinder testing — in Spring, let the container manage singleton-scoped beans instead.",
        code: `// 1. Enum Singleton (recommended)
public enum AppConfig {
    INSTANCE;
    private final Properties props = load();
    public String get(String key) { return props.getProperty(key); }
    private Properties load() { /* ... */ return new Properties(); }
}
String v = AppConfig.INSTANCE.get("db.url");

// 2. Holder idiom (lazy + thread-safe)
public class Registry {
    private Registry() {}
    private static class Holder { static final Registry I = new Registry(); }
    public static Registry getInstance() { return Holder.I; }
}

// Breaking a normal singleton via reflection:
// Constructor<Registry> c = Registry.class.getDeclaredConstructor();
// c.setAccessible(true); Registry r2 = c.newInstance(); // second instance!
// Enum is immune: reflection cannot instantiate enums.`,
        codeLanguage: "java",
        tags: ["Singleton", "Design Pattern", "Enum", "Thread Safety", "Creational"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
      {
        id: "dp-2",
        question: "Explain the Factory Method, Abstract Factory, and Builder patterns.",
        answer:
          "**Factory Method**: a method decides which concrete class to instantiate, returning a common interface (decouples creation from use). **Abstract Factory**: a factory of *families* of related objects (e.g., UI widgets for Windows vs Mac). **Builder**: constructs complex objects step by step, avoiding telescoping constructors and enabling immutable objects with many optional fields (Lombok `@Builder`, `StringBuilder`, `Stream.builder()`). Spring itself is a giant factory (`BeanFactory`).",
        code: `// Factory Method
interface Notification { void send(String msg); }
class EmailNotification implements Notification { public void send(String m) { /*...*/ } }
class SmsNotification  implements Notification { public void send(String m) { /*...*/ } }

class NotificationFactory {
    static Notification create(String type) {
        return switch (type) {
            case "EMAIL" -> new EmailNotification();
            case "SMS"   -> new SmsNotification();
            default -> throw new IllegalArgumentException("Unknown: " + type);
        };
    }
}

// Builder for an immutable object
public final class HttpRequest {
    private final String url; private final String method; private final int timeout;
    private HttpRequest(Builder b) { url = b.url; method = b.method; timeout = b.timeout; }

    public static Builder builder(String url) { return new Builder(url); }
    public static class Builder {
        private final String url; private String method = "GET"; private int timeout = 30;
        private Builder(String url) { this.url = url; }
        public Builder method(String m) { this.method = m; return this; }
        public Builder timeout(int t)   { this.timeout = t; return this; }
        public HttpRequest build()      { return new HttpRequest(this); }
    }
}
HttpRequest r = HttpRequest.builder("https://api.x.com").method("POST").timeout(5).build();`,
        codeLanguage: "java",
        tags: ["Factory", "Abstract Factory", "Builder", "Design Pattern", "Creational"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
      {
        id: "dp-3",
        question: "Explain the Strategy and Observer patterns, with modern Java examples.",
        answer:
          "**Strategy**: encapsulate interchangeable algorithms behind an interface and choose at runtime — in Java 8+ often just a lambda/`Comparator`. Removes big `if/else`/`switch` chains (Open/Closed). **Observer**: one-to-many — subjects notify subscribers of state changes (event listeners, Spring `ApplicationEvent`, `Flow.Publisher`, Kafka consumers). Keep observers decoupled and watch out for **memory leaks** from un-deregistered listeners.",
        code: `// Strategy via functional interface
@FunctionalInterface
interface PricingStrategy { double price(double base); }

class Pricing {
    static final Map<String, PricingStrategy> STRATEGIES = Map.of(
        "REGULAR", base -> base,
        "VIP",     base -> base * 0.8,
        "SALE",    base -> base * 0.5);
}
double total = Pricing.STRATEGIES.get(customerType).price(100);

// Observer with Spring events (decoupled)
public record OrderPlacedEvent(Long orderId) {}

@Service
class OrderService {
    private final ApplicationEventPublisher publisher;
    OrderService(ApplicationEventPublisher p) { this.publisher = p; }
    void place(Order o) { repo.save(o); publisher.publishEvent(new OrderPlacedEvent(o.getId())); }
}

@Component
class EmailListener {
    @EventListener
    @Async
    void on(OrderPlacedEvent e) { /* send confirmation email */ }
}

@Component
class InventoryListener {
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void on(OrderPlacedEvent e) { /* reserve stock only if the order TX committed */ }
}`,
        codeLanguage: "java",
        tags: ["Strategy", "Observer", "Design Pattern", "Behavioral", "Spring Events"],
        difficulty: "medium",
        source: "Baeldung",
      },
      {
        id: "dp-4",
        question: "What are the Decorator, Proxy, and Adapter patterns? How do they differ?",
        answer:
          "All three wrap another object, but with different intent. **Decorator**: *adds behavior* dynamically while keeping the same interface (`BufferedReader(new FileReader())`, `Collections.unmodifiableList`). **Proxy**: *controls access* to the real object (lazy loading, caching, security, transactions — Spring AOP and Hibernate lazy entities use proxies). **Adapter**: *converts one interface to another* so incompatible classes can work together (`Arrays.asList`, `InputStreamReader`).",
        code: `// Decorator: stack extra behavior with the same interface
interface DataSource { String read(); }
class FileDataSource implements DataSource { public String read() { return "data"; } }

class EncryptionDecorator implements DataSource {
    private final DataSource wrapped;
    EncryptionDecorator(DataSource w) { this.wrapped = w; }
    public String read() { return decrypt(wrapped.read()); }
}
DataSource ds = new EncryptionDecorator(new CompressionDecorator(new FileDataSource()));

// JDK dynamic Proxy: logging proxy for any interface
@SuppressWarnings("unchecked")
static <T> T withLogging(T target, Class<T> iface) {
    return (T) Proxy.newProxyInstance(iface.getClassLoader(), new Class[]{iface},
        (proxy, method, args) -> {
            System.out.println("-> " + method.getName());
            return method.invoke(target, args);
        });
}

// Adapter: legacy API -> new interface
class LegacyPaymentAdapter implements PaymentGateway {
    private final OldPaymentSystem legacy;
    public boolean pay(Money m) { return legacy.makePayment(m.cents(), m.currency()); }
}`,
        codeLanguage: "java",
        tags: ["Decorator", "Proxy", "Adapter", "Design Pattern", "Structural"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
    ],
  },

  // ───────────────────── DATABASE & JPA ─────────────────────
  {
    id: "database",
    title: "Database, SQL & JPA",
    icon: "🗄️",
    color: "#0ea5e9",
    description: "ACID, Isolation levels, Indexes, N+1 problem, Hibernate, Pagination",
    qnas: [
      {
        id: "db-1",
        question: "What are ACID properties and the transaction isolation levels?",
        answer:
          "**ACID**: **A**tomicity (all-or-nothing), **C**onsistency (valid state → valid state), **I**solation (concurrent TXs don't interfere), **D**urability (committed data survives crashes via WAL). Isolation levels (weak → strong): **READ UNCOMMITTED** (dirty reads), **READ COMMITTED** (no dirty reads; non-repeatable reads possible — default in Postgres/Oracle), **REPEATABLE READ** (default in MySQL InnoDB; phantom reads possible in the standard), **SERIALIZABLE** (full isolation, lowest concurrency). Anomalies: dirty read, non-repeatable read, phantom read, lost update.",
        code: `-- Anomaly cheat sheet
-- Dirty read          : read another TX's UNCOMMITTED change
-- Non-repeatable read : same row read twice gives different values
-- Phantom read        : same query returns different SET of rows

// Spring
@Transactional(isolation = Isolation.REPEATABLE_READ)
public void transfer(Long from, Long to, BigDecimal amt) {
    Account a = repo.findById(from).orElseThrow();
    Account b = repo.findById(to).orElseThrow();
    a.debit(amt);
    b.credit(amt);
}

// Prevent lost updates with optimistic locking
@Entity
class Account {
    @Id Long id;
    BigDecimal balance;
    @Version Long version;    // Hibernate adds "WHERE version = ?" on UPDATE
}                              // concurrent writer -> OptimisticLockException -> retry

// Pessimistic lock (SELECT ... FOR UPDATE)
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select a from Account a where a.id = :id")
Optional<Account> findForUpdate(@Param("id") Long id);`,
        codeLanguage: "java",
        tags: ["ACID", "Isolation Level", "Transaction", "Optimistic Locking", "@Version"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "db-2",
        question: "What is the N+1 select problem in JPA/Hibernate and how do you fix it?",
        answer:
          "Loading N parent entities and then lazily accessing a child collection triggers **1 query for parents + N queries for children** — a major performance killer. Fixes: `JOIN FETCH` in JPQL, `@EntityGraph`, `@BatchSize` / `hibernate.default_batch_fetch_size`, or DTO projections that select only needed columns. Don't \"fix\" it by making everything `EAGER` (that causes worse N+1 and over-fetching). Detect with SQL logging (`spring.jpa.show-sql`, p6spy, Hibernate statistics). Beware: `JOIN FETCH` + pagination on collections → in-memory paging warning (HHH000104).",
        code: `@Entity
class Author {
    @Id Long id; String name;
    @OneToMany(mappedBy = "author", fetch = FetchType.LAZY)   // LAZY is the default for collections
    List<Book> books;
}

// PROBLEM: 1 + N queries
List<Author> authors = authorRepo.findAll();            // 1 query
authors.forEach(a -> a.getBooks().size());              // N more queries!

// FIX 1: JOIN FETCH
@Query("select distinct a from Author a join fetch a.books")
List<Author> findAllWithBooks();

// FIX 2: EntityGraph
@EntityGraph(attributePaths = "books")
List<Author> findAll();

// FIX 3: batch fetching -> N queries become N/50
// spring.jpa.properties.hibernate.default_batch_fetch_size=50

// FIX 4: DTO projection (best for read-only views)
public record AuthorSummary(String name, long bookCount) {}
@Query("select new com.x.AuthorSummary(a.name, count(b)) from Author a left join a.books b group by a.name")
List<AuthorSummary> summaries();`,
        codeLanguage: "java",
        tags: ["N+1", "Hibernate", "JPA", "JOIN FETCH", "EntityGraph", "Performance"],
        difficulty: "hard",
        source: "Baeldung",
      },
      {
        id: "db-3",
        question: "How do database indexes work? When do they hurt, and what is a covering/composite index?",
        answer:
          "Most RDBMS indexes are **B+Trees**: sorted structure giving O(log n) lookup/range scans instead of a full table scan. **Composite index (a, b, c)** follows the **leftmost-prefix rule** — it helps `WHERE a`, `WHERE a AND b`, but not `WHERE b` alone; order columns by equality first, then range. **Covering index**: contains all columns a query needs → answered from the index alone (index-only scan). Indexes **slow writes** and use space, so don't over-index; low-cardinality columns (boolean) are poor candidates; functions on a column (`WHERE LOWER(email)=...`) bypass the index unless it's a functional index. Verify with `EXPLAIN ANALYZE`.",
        code: `-- Composite index: supports WHERE user_id = ? AND status = ? ORDER BY created_at
CREATE INDEX idx_orders_user_status_created
    ON orders (user_id, status, created_at DESC);

-- Covering index (Postgres INCLUDE) -> index-only scan
CREATE INDEX idx_orders_user_cover ON orders (user_id) INCLUDE (total, status);

-- Index NOT used (function on column) -> use a functional index
SELECT * FROM users WHERE LOWER(email) = 'a@x.com';
CREATE INDEX idx_users_email_lower ON users (LOWER(email));

-- Leading wildcard defeats a B-tree index
SELECT * FROM products WHERE name LIKE '%phone';   -- full scan
SELECT * FROM products WHERE name LIKE 'phone%';   -- can use index

EXPLAIN ANALYZE SELECT * FROM orders WHERE user_id = 42 AND status = 'PAID';

// JPA
@Table(name = "orders", indexes = @Index(name = "idx_user_status", columnList = "user_id, status"))`,
        codeLanguage: "java",
        tags: ["Index", "B-Tree", "SQL", "EXPLAIN", "Composite Index", "Performance"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "db-4",
        question: "JPA entity relationships, cascade types, and LAZY vs EAGER — common mistakes?",
        answer:
          "`@OneToMany`/`@ManyToOne`/`@ManyToMany`/`@OneToOne`. The side with the foreign key is the **owning side**; the other uses `mappedBy`. Default fetch: `@ManyToOne`/`@OneToOne` = EAGER, `@OneToMany`/`@ManyToMany` = LAZY — set `@ManyToOne(fetch = LAZY)` explicitly. **Cascade** (`PERSIST`, `MERGE`, `REMOVE`, `ALL`) propagates operations; `orphanRemoval` deletes children removed from the collection. Mistakes: `CascadeType.REMOVE/ALL` on `@ManyToMany` (deletes shared rows), using `List` for `@ManyToMany` (use `Set`), exposing entities in REST responses (use DTOs; causes lazy-loading exceptions and infinite JSON recursion), missing `equals/hashCode` strategy, `LazyInitializationException` outside a transaction (don't enable Open-Session-In-View as a crutch).",
        code: `@Entity
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)   // owning side (FK customer_id)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderLine> lines = new ArrayList<>();

    // Keep both sides in sync with a helper
    public void addLine(OrderLine line) {
        lines.add(line);
        line.setOrder(this);
    }
    public void removeLine(OrderLine line) {
        lines.remove(line);
        line.setOrder(null);
    }
}

// Avoid: returning entities directly -> LazyInitializationException / infinite recursion
// Prefer: map to a DTO inside the transaction
@Transactional(readOnly = true)
public OrderDto getOrder(Long id) {
    return mapper.toDto(orderRepo.findById(id).orElseThrow());
}`,
        codeLanguage: "java",
        tags: ["JPA", "Hibernate", "Cascade", "Lazy", "Entity Relationship", "DTO"],
        difficulty: "medium",
        source: "Baeldung",
      },
      {
        id: "db-5",
        question: "Offset vs keyset (cursor) pagination — and how do you paginate with Spring Data?",
        answer:
          "**Offset pagination** (`LIMIT n OFFSET m`) is simple and allows jumping to a page, but the DB must scan and discard `m` rows, so deep pages get slow, and results can shift if data changes. **Keyset/cursor pagination** (`WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT n`) uses an index seek → constant-time for any depth and stable results, but no random page jump. Spring Data supports `Pageable` (`Page` runs an extra COUNT query; `Slice` skips it) and `ScrollPosition` (Spring Data 3.1+) for keyset scrolling. Always add a deterministic tie-breaker sort column.",
        code: `// Offset pagination
Page<Order> page = orderRepo.findByStatus("PAID",
    PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "createdAt")));
page.getContent(); page.getTotalElements(); page.getTotalPages();

// Slice: no COUNT(*) query (cheaper, enough for "load more")
Slice<Order> slice = orderRepo.findByStatus("PAID", PageRequest.of(0, 20));
slice.hasNext();

// Keyset in SQL (index on (created_at, id))
// SELECT * FROM orders
// WHERE (created_at, id) < (:lastCreatedAt, :lastId)
// ORDER BY created_at DESC, id DESC
// LIMIT 20;

// Spring Data 3.1+ keyset scrolling
Window<Order> w = orderRepo.findFirst20ByStatusOrderByCreatedAtDesc(
    "PAID", ScrollPosition.keyset());
Window<Order> next = orderRepo.findFirst20ByStatusOrderByCreatedAtDesc(
    "PAID", w.positionAt(w.size() - 1));`,
        codeLanguage: "java",
        tags: ["Pagination", "Keyset", "Spring Data", "Performance", "Pageable"],
        difficulty: "medium",
        source: "Baeldung",
      },
    ],
  },

  // ───────────────────── TESTING ─────────────────────
  {
    id: "testing",
    title: "Testing",
    icon: "🧪",
    color: "#14b8a6",
    description: "JUnit 5, Mockito, Spring Boot Test, Testcontainers, Test pyramid",
    qnas: [
      {
        id: "test-1",
        question: "How do you unit test with JUnit 5 and Mockito? Mock vs Spy vs Stub?",
        answer:
          "JUnit 5 = Jupiter: `@Test`, `@BeforeEach`, `@ParameterizedTest`, `@Nested`, `assertThrows`, extensions via `@ExtendWith`. **Mockito**: a **mock** is a fake with no real behavior (you stub return values and verify interactions); a **spy** wraps a real object, calling real methods unless stubbed; a **stub** just returns canned answers. Use `@Mock` + `@InjectMocks` (with `MockitoExtension`), `when(...).thenReturn(...)`, `verify(...)`, `ArgumentCaptor`. Test behavior, not implementation; keep tests fast, isolated, deterministic (inject `Clock`, avoid `Thread.sleep`).",
        code: `@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock OrderRepository repo;
    @Mock PaymentClient payment;
    @InjectMocks OrderService service;

    @Test
    void createOrder_chargesPaymentAndSaves() {
        Order order = new Order(1L, BigDecimal.TEN);
        when(repo.save(any(Order.class))).thenReturn(order);
        when(payment.charge(any())).thenReturn(true);

        Order result = service.create(new OrderRequest(BigDecimal.TEN));

        assertEquals(1L, result.getId());
        verify(payment, times(1)).charge(BigDecimal.TEN);
        verifyNoMoreInteractions(payment);
    }

    @Test
    void createOrder_whenPaymentFails_throws() {
        when(payment.charge(any())).thenReturn(false);
        assertThrows(PaymentFailedException.class,
            () -> service.create(new OrderRequest(BigDecimal.TEN)));
        verify(repo, never()).save(any());
    }

    @ParameterizedTest
    @CsvSource({"0,false", "17,false", "18,true", "65,true"})
    void isAdult(int age, boolean expected) {
        assertEquals(expected, AgeUtil.isAdult(age));
    }
}`,
        codeLanguage: "java",
        tags: ["JUnit 5", "Mockito", "Unit Test", "Mock", "Spy", "ParameterizedTest"],
        difficulty: "medium",
        source: "Baeldung",
      },
      {
        id: "test-2",
        question: "@SpringBootTest vs @WebMvcTest vs @DataJpaTest — which slice to use? How do Testcontainers help?",
        answer:
          "`@SpringBootTest` loads the **full context** (slow; use for a few end-to-end integration tests, `webEnvironment = RANDOM_PORT`). **Test slices** load only a layer: `@WebMvcTest(Controller.class)` (controllers + MockMvc, mock services with `@MockBean`/`@MockitoBean`), `@DataJpaTest` (repositories, transactional rollback, embedded DB by default), `@JsonTest`, `@RestClientTest`. Embedded H2 can hide dialect differences — use **Testcontainers** to spin up a real PostgreSQL/Kafka/Redis in Docker for faithful integration tests (`@ServiceConnection` in Boot 3.1+ wires properties automatically). Follow the **test pyramid**: many unit, fewer integration, very few E2E.",
        code: `// Controller slice
@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockBean OrderService service;

    @Test
    void getOrder_returns200() throws Exception {
        when(service.findById(1L)).thenReturn(new OrderDto(1L, "PAID"));

        mvc.perform(get("/api/orders/1"))
           .andExpect(status().isOk())
           .andExpect(jsonPath("$.status").value("PAID"));
    }
}

// Repository test against a REAL Postgres via Testcontainers
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class OrderRepositoryTest {
    @Container
    @ServiceConnection                       // Boot 3.1+: no manual property wiring
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired OrderRepository repo;

    @Test
    void findByStatus() {
        repo.save(new Order("PAID"));
        assertThat(repo.findByStatus("PAID")).hasSize(1);
    }
}`,
        codeLanguage: "java",
        tags: ["Spring Boot Test", "@WebMvcTest", "@DataJpaTest", "Testcontainers", "MockMvc", "Integration Test"],
        difficulty: "medium",
        source: "Baeldung",
      },
    ],
  },
];
