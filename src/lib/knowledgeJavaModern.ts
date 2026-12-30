// ============================================================
// MODERN JAVA (17 / 21 LTS), SPRING SECURITY 6 & JVM TUNING
// High-priority Senior/Mid Java Interview Knowledge Modules
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

// ─────────────────────────────────────────────────────────────
// 1. JAVA 17 & 21 MODERN FEATURES + GENERICS DEEP DIVE
// ─────────────────────────────────────────────────────────────
export const JAVA_MODERN_TOPIC: KnowledgeTopic = {
  id: "java-modern-21",
  title: "Java 17 & 21 Modern Features (LTS)",
  icon: "🚀",
  color: "#06b6d4",
  description:
    "Virtual Threads (Project Loom), Records, Sealed Classes, Pattern Matching, Sequenced Collections, Generics PECS & Type Erasure",
  qnas: [
    {
      id: "j21-1",
      question:
        "Virtual Threads (Project Loom — Java 21) hoạt động khác gì Platform Threads? Bẫy 'Pinning' là gì và bật trong Spring Boot 3.2+ như thế nào?",
      answer:
        "**Platform Thread** ánh xạ 1-1 với OS Thread (~1MB stack/thread, giới hạn chỉ vài nghìn luồng). **Virtual Thread** là luồng siêu nhẹ do JVM quản lý (M:N scheduling trên một tập nhỏ Carrier Threads bằng ForkJoinPool) — bạn có thể tạo **hàng trăm nghìn đến hàng triệu Virtual Thread** mà không sập RAM!\n\n" +
        "**Cơ chế:** Khi 1 Virtual Thread gặp thao tác **Blocking I/O** (gọi DB, gọi HTTP, `Thread.sleep`), JVM tự động **unmount** nó khỏi Carrier Thread (lưu stack lên Heap) và nhường Carrier Thread cho Virtual Thread khác chạy $\\rightarrow$ đạt thông lượng cao như WebFlux/Reactive mà vẫn viết code đồng bộ dễ đọc!\n\n" +
        "⚠️ **Bẫy Pinning (Java 21):** Nếu Virtual Thread chạy Blocking I/O bên trong khối **`synchronized`** (hoặc native JNI), nó bị 'ghim chặt' (pinned) vào Carrier Thread, không unmount được $\\rightarrow$ giảm throughput! *Cách tránh:* Thay `synchronized` bằng **`ReentrantLock`** (hoặc nâng lên Java 24 — JEP 491 đã xử lý pinning với `synchronized`). Lưu ý: Virtual Thread dành cho **I/O-bound**, KHÔNG tăng tốc CPU-bound!",
      code: `// 1. Tạo Virtual Threads trực tiếp (Java 21+)
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    IntStream.range(0, 10_000).forEach(i ->
        executor.submit(() -> {
            Thread.sleep(Duration.ofSeconds(1)); // JVM unmount carrier thread!
            return i;
        })
    );
} // Tự động đóng & chờ tất cả hoàn tất!

// 2. Bật Virtual Threads trong Spring Boot 3.2+ (application.yml):
// spring:
//   threads:
//     virtual:
//       enabled: true

// 3. Tránh Pinning khi có Blocking I/O trong Java 21:
private final ReentrantLock lock = new ReentrantLock();
public void safeBlockingCall() {
    lock.lock();
    try {
        callExternalHttpApi(); // Unmount mượt mà, không bị pin carrier thread!
    } finally {
        lock.unlock();
    }
}`,
      codeLanguage: "java",
      tags: ["Java 21", "Virtual Threads", "Project Loom", "Pinning", "ReentrantLock"],
      difficulty: "hard",
      source: "OpenJDK JEP 444 (Virtual Threads) & Spring Boot 3 Docs",
    },
    {
      id: "j21-2",
      question:
        "Kết hợp Sealed Classes + Records + Pattern Matching for switch (Java 21) để mô hình hóa nghiệp vụ an toàn (Algebraic Data Types) như thế nào?",
      answer:
        "Bộ ba tính năng **Records** (Java 16), **Sealed Classes/Interfaces** (Java 17) và **Pattern Matching for `switch` + Record Patterns** (Java 21) mang tư duy **Algebraic Data Types (ADT)** vào Java:\n" +
        "• **`record`:** Tạo class dữ liệu bất biến (immutable) gọn trong 1 dòng (tự sinh constructor, getter, `equals`, `hashCode`, `toString`).\n" +
        "• **`sealed interface ... permits ...`:** Khóa kín tập hợp các class con được phép cài đặt.\n" +
        "• **Exhaustive `switch`:** Trình biên dịch biết chính xác TẤT CẢ các trường hợp con nên **không cần nhánh `default`** — nếu sau này đồng nghiệp thêm 1 trạng thái mới vào `permits` mà quên xử lý trong `switch`, code sẽ **báo lỗi ngay lúc biên dịch (compile-time error)**!",
      code: `public sealed interface PaymentResult permits Success, Declined, Pending {}

public record Success(String txnId, long amount) implements PaymentResult {}
public record Declined(String reason) implements PaymentResult {}
public record Pending(int retryAfterSeconds) implements PaymentResult {}

// Pattern Matching + Record Deconstruction (Java 21) — Không cần default!
public String formatMessage(PaymentResult result) {
    return switch (result) {
        case Success(var txnId, var amt) when amt > 10_000_000 ->
            "Giao dịch VIP thành công #" + txnId;
        case Success(var txnId, _) ->
            "Thanh toán thành công #" + txnId;
        case Declined(var reason) ->
            "Từ chối giao dịch: " + reason;
        case Pending(var sec) ->
            "Đang xử lý, thử lại sau " + sec + "s";
    };
}`,
      codeLanguage: "java",
      tags: ["Java 17", "Java 21", "Records", "Sealed Classes", "Pattern Matching"],
      difficulty: "medium",
      source: "OpenJDK JEP 409 (Sealed) & JEP 441 (Pattern Matching for switch)",
    },
    {
      id: "j21-3",
      question:
        "Generics trong Java: Type Erasure là gì? Giải thích quy tắc PECS (`? extends T` vs `? super T`) bằng ví dụ thực tế?",
      answer:
        "**Type Erasure:** Generics trong Java chỉ tồn tại ở **compile-time** để kiểm tra kiểu an toàn. Lúc biên dịch ra bytecode, JVM xóa bỏ thông tin kiểu generic (thay `T` bằng `Object` hoặc giới hạn `extends` của nó) để tương thích ngược với Java 1.4. Vì vậy ở runtime, `List<String>.class == List<Integer>.class` và không thể viết `new T()` hay `instanceof List<String>`.\n\n" +
        "**Quy tắc vàng PECS — Producer Extends, Consumer Super (Effective Java — Joshua Bloch):**\n" +
        "• **`? extends T` (Upper Bounded — Producer / CHỈ ĐỌC):** Dùng khi bạn cần **lấy dữ liệu ra** dưới dạng `T` (VD: đọc `Number` từ `List<Integer>` hoặc `List<Double>`). Bạn **không thể `add()`** phần tử mới (trừ `null`) vì trình biên dịch không biết danh sách thực sự là `Integer` hay `Double`.\n" +
        "• **`? super T` (Lower Bounded — Consumer / CHỈ GHI):** Dùng khi bạn cần **thêm `T` vào** danh sách (VD: ghi `Integer` vào `List<Integer>`, `List<Number>`, hoặc `List<Object>`).",
      code: `// Ví dụ chuẩn JDK: Collections.copy(dest, src) áp dụng đúng PECS!
public static <T> void copy(List<? super T> dest, List<? extends T> src) {
    for (T item : src) {   // src là Producer (đọc ra T) -> dùng ? extends T
        dest.add(item);    // dest là Consumer (nhận vào T) -> dùng ? super T
    }
}

// Sử dụng:
List<Integer> ints = List.of(1, 2, 3);
List<Number> nums = new ArrayList<>();
copy(nums, ints); // Hợp lệ! List<Number> là ? super Integer, List<Integer> là ? extends Integer`,
      codeLanguage: "java",
      tags: ["Generics", "Type Erasure", "PECS", "Wildcards", "Effective Java"],
      difficulty: "hard",
      source: "Effective Java (Item 31) & Oracle Java Generics Tutorial",
    },
    {
      id: "j21-4",
      question:
        "Phân biệt `List.of(...)`, `Arrays.asList(...)` và `new ArrayList<>(...)`? Sequenced Collections trong Java 21 giải quyết vấn đề gì?",
      answer:
        "Rất nhiều bug `UnsupportedOperationException` và `NullPointerException` đến từ việc nhầm lẫn 3 cách tạo List này:\n" +
        "• **`List.of(a, b)` (Java 9+):** **Unmodifiable (Bất biến hoàn toàn)** — cấm `add`, `remove`, `set`, và **CẤM phần tử `null`** (ném NPE ngay!).\n" +
        "• **`Arrays.asList(a, b)`:** **Fixed-size** (bọc trực tiếp mảng gốc) — cấm `add`/`remove`, NHƯNG **cho phép `set(i, val)`** và cho phép `null`; sửa mảng gốc làm thay đổi List!\n" +
        "• **`new ArrayList<>(...)`:** Hoàn toàn mutable (thêm/sửa/xóa tự do, cho phép `null`).\n\n" +
        "**Sequenced Collections (Java 21 — JEP 431):** Trước Java 21, muốn lấy phần tử đầu/cuối mỗi kiểu Collection lại viết 1 kiểu khác nhau (`list.get(list.size()-1)`, `deque.getLast()`, `sortedSet.last()`). Java 21 thống nhất thành `SequencedCollection` / `SequencedMap` với các hàm chuẩn: `getFirst()`, `getLast()`, `addFirst()`, `addLast()`, `reversed()`!",
      code: `// 1. Khác biệt List.of vs Arrays.asList:
List<String> fixed = Arrays.asList("A", "B");
fixed.set(0, "Z");       // ✅ OK!
// fixed.add("C");       // ❌ UnsupportedOperationException

List<String> immutable = List.of("A", "B");
// immutable.set(0, "Z");// ❌ UnsupportedOperationException
// List.of("A", null);   // ❌ NullPointerException

// 2. SequencedCollection (Java 21+):
List<String> logs = new ArrayList<>(List.of("first", "mid", "last"));
String newest = logs.getLast();          // Thay cho logs.get(logs.size() - 1)
for (String s : logs.reversed()) {       // Duyệt ngược O(1) memory view!
    System.out.println(s);
}`,
      codeLanguage: "java",
      tags: ["Java 21", "Sequenced Collections", "List.of", "Arrays.asList", "Immutability"],
      difficulty: "easy",
      source: "OpenJDK JEP 431 (Sequenced Collections) & JDK 21 Javadoc",
    },
    {
      id: "j21-5",
      question:
        "Hợp đồng giữa `equals()` và `hashCode()` là gì? Chuyện gì xảy ra nếu đưa một Object có thể thay đổi (Mutable) làm Key trong `HashMap`?",
      answer:
        "**Hợp đồng bắt buộc (Java Object Contract):**\n" +
        "1. Nếu `a.equals(b) == true` $\\Rightarrow$ BẮT BUỘC `a.hashCode() == b.hashCode()`.\n" +
        "2. Ngược lại `a.hashCode() == b.hashCode()` KHÔNG bắt buộc `a.equals(b) == true` (đó là Hash Collision).\n\n" +
        "**Thảm họa Mutable Key trong `HashMap`:** Khi gọi `map.put(key, val)`, HashMap tính `hashCode()` để đưa entry vào Bucket #3. Nếu sau đó bạn thay đổi field bên trong `key` làm `hashCode()` đổi sang Bucket #7, khi gọi `map.get(key)` HashMap sẽ đi tìm ở Bucket #7 và **trả về `null` (mất dữ liệu + Memory Leak vì entry ở Bucket #3 không thể remove được!)**.\n" +
        "**Giải pháp:** Luôn dùng kiểu **Immutable** (`String`, `UUID`, `Long`, hoặc Java `record`) làm Key của `HashMap`/`HashSet`.",
      code: `// ❌ NGUY HIỂM: Dùng class Mutable làm key HashMap
class BadKey {
    String id;
    // equals & hashCode dựa trên id...
}
BadKey k = new BadKey("A");
map.put(k, "Secret");
k.id = "B";                // Đổi field -> đổi hashCode!
map.get(k);                // Trả về NULL! Entry cũ kẹt vĩnh viễn trong bucket cũ!

// ✅ CHUẨN: Dùng Java record (mọi field là final/immutable)
public record OrderKey(long tenantId, String orderCode) {}`,
      codeLanguage: "java",
      tags: ["equals", "hashCode", "HashMap", "Immutability", "Memory Leak"],
      difficulty: "medium",
      source: "Effective Java (Item 11) & Oracle JDK Javadoc",
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// 2. SPRING SECURITY 6, JWT & OAUTH2 / OIDC DEEP DIVE
// ─────────────────────────────────────────────────────────────
export const SPRING_SECURITY_TOPIC: KnowledgeTopic = {
  id: "spring-security-jwt",
  title: "Spring Security 6, JWT & OAuth2",
  icon: "🛡️",
  color: "#10b981",
  description:
    "SecurityFilterChain architecture, JWT Access/Refresh Token Rotation, OAuth2 Authorization Code + PKCE, CORS & CSRF",
  qnas: [
    {
      id: "sec-1",
      question:
        "Kiến trúc của Spring Security 6 (Spring Boot 3) hoạt động ra sao? Luồng một HTTP Request đi qua SecurityFilterChain như thế nào?",
      answer:
        "Spring Security hoạt động ở tầng **Servlet Filter** (chạy TRƯỚC `DispatcherServlet` của Spring MVC). Luồng chuẩn:\n" +
        "1. `DelegatingFilterProxy` (Servlet container) ủy quyền sang `FilterChainProxy` (Spring Bean).\n" +
        "2. `FilterChainProxy` chọn đúng `SecurityFilterChain` khớp URL và chạy tuần tự chuỗi Filter:\n" +
        "   • `CorsFilter` / `CsrfFilter`\n" +
        "   • `JwtAuthenticationFilter` (custom `OncePerRequestFilter`) hoặc `UsernamePasswordAuthenticationFilter`: xác thực token/password, tạo đối tượng `Authentication` rồi lưu vào **`SecurityContextHolder`** (`ThreadLocal`).\n" +
        "   • `AuthorizationFilter`: kiểm tra quyền (`hasRole`, `authenticated`).\n" +
        "   • `ExceptionTranslationFilter`: bắt `AuthenticationException` $\\rightarrow$ trả **401 Unauthorized**, bắt `AccessDeniedException` $\\rightarrow$ trả **403 Forbidden**.\n" +
        "3. Cuối request, `SecurityContextHolderFilter` tự xóa `ThreadLocal` tránh rò rỉ danh tính sang request sau!",
      code: `@Configuration
@EnableWebSecurity
@EnableMethodSecurity // Bật @PreAuthorize trên Service/Controller
public class SecurityConfig {

    @Bean
    public SecurityFilterChain apiSecurity(HttpSecurity http, JwtAuthFilter jwtFilter) throws Exception {
        return http
            .csrf(AbstractHttpConfigurer::disable) // Stateless Bearer JWT API -> tắt CSRF
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**", "/actuator/health").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }
}`,
      codeLanguage: "java",
      tags: ["Spring Security 6", "SecurityFilterChain", "JWT", "401 vs 403", "ThreadLocal"],
      difficulty: "medium",
      source: "Spring Security 6 Official Reference — Servlet Architecture",
    },
    {
      id: "sec-2",
      question:
        "So sánh JWT Stateless vs Session (Redis)? Làm sao thu hồi (Revoke / Logout) JWT và thiết kế Refresh Token Rotation an toàn?",
      answer:
        "**JWT (JSON Web Token)** gồm 3 phần `Header.Payload.Signature` (Base64Url — **Payload KHÔNG được mã hóa**, chỉ ký chống sửa đổi, nên TUYỆT ĐỐI không bỏ mật khẩu/PII vào Payload!).\n\n" +
        "**Điểm yếu chí mạng của JWT thuần:** Không thể hủy giữa chừng khi user bấm Logout hoặc bị lộ token! **Kiến trúc chuẩn Production khắc phục:**\n" +
        "1. **Access Token sống cực ngắn (5–15 phút):** Gửi qua `Authorization: Bearer <token>`, xác thực nhanh không cần hỏi DB.\n" +
        "2. **Refresh Token sống dài (7–30 ngày):** Lưu trong **`HttpOnly + Secure + SameSite=Strict` Cookie** (chống XSS đánh cắp từ `localStorage`), và lưu hash của Refresh Token trong DB/Redis.\n" +
        "3. **Refresh Token Rotation & Reuse Detection:** Mỗi lần đổi Access Token mới, hủy Refresh Token cũ và cấp Refresh Token mới. Nếu kẻ gian dùng lại 1 Refresh Token đã bị thu hồi $\\rightarrow$ phát hiện bị đánh cắp $\\rightarrow$ thu hồi toàn bộ chuỗi phiên đăng nhập của user đó!\n" +
        "4. **Logout tức thì:** Xóa Refresh Token trong DB + (nếu cần thu hồi ngay Access Token còn hạn) lưu `jti` (JWT ID) vào **Redis Blacklist** với TTL đúng bằng thời gian sống còn lại của token.",
      code: `// Kiểm tra JWT trong OncePerRequestFilter:
@Override
protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
        throws ServletException, IOException {
    String header = req.getHeader("Authorization");
    if (header != null && header.startsWith("Bearer ")) {
        String token = header.substring(7);
        Claims claims = jwtService.verifyAndParse(token); // Kiểm tra chữ ký + exp
        if (!redisBlacklist.isRevoked(claims.getId())) {  // Kiểm tra jti blacklist
            var auth = new UsernamePasswordAuthenticationToken(
                claims.getSubject(), null, extractAuthorities(claims));
            SecurityContextHolder.getContext().setAuthentication(auth);
        }
    }
    chain.doFilter(req, res);
}`,
      codeLanguage: "java",
      tags: ["JWT", "Refresh Token Rotation", "Redis Blacklist", "HttpOnly Cookie", "Security"],
      difficulty: "hard",
      source: "RFC 7519 (JWT) & OWASP Session Management Cheat Sheet",
    },
    {
      id: "sec-3",
      question:
        "Phân biệt OAuth 2.0 vs OpenID Connect (OIDC)? Luồng Authorization Code + PKCE hoạt động như thế nào?",
      answer:
        "• **OAuth 2.0** là giao thức **Ủy quyền (Authorization)** — cấp `Access Token` cho app được phép gọi API thay mặt user (không nói cho app biết user là ai).\n" +
        "• **OpenID Connect (OIDC)** là lớp **Xác thực (Authentication)** xây chồng lên OAuth 2.0 — cấp thêm **`ID Token`** (dạng JWT chứa `sub`, `email`, `name`) để app biết chính xác danh tính người đăng nhập.\n\n" +
        "**Luồng Authorization Code + PKCE (chuẩn duy nhất khuyên dùng hiện nay cho Web/SPA/Mobile, thay thế hoàn toàn Implicit Flow cũ):**\n" +
        "1. Client tạo chuỗi ngẫu nhiên `code_verifier` và băm SHA-256 thành `code_challenge`.\n" +
        "2. Redirect trình duyệt sang Authorization Server (Google/Keycloak/Auth0) kèm `code_challenge`.\n" +
        "3. User đăng nhập $\\rightarrow$ Server trả về `authorization_code` ngắn hạn qua URL redirect.\n" +
        "4. Client gọi thẳng endpoint `/token` gửi `authorization_code` + `code_verifier` gốc $\\rightarrow$ Server kiểm tra `SHA256(code_verifier) == code_challenge` rồi mới trả `access_token` + `id_token`!",
      code: `// Cấu hình Spring Boot 3 làm OAuth2 Resource Server (tự xác thực JWT qua JWKS URI):
// application.yml:
// spring:
//   security:
//     oauth2:
//       resourceserver:
//         jwt:
//           issuer-uri: https://auth.company.com/realms/prod

// Spring Security tự động tải Public Key (JWKS) từ issuer-uri, cache lại
// và kiểm tra chữ ký RS256 + exp + iss cho mọi Bearer Token!`,
      codeLanguage: "java",
      tags: ["OAuth2", "OIDC", "PKCE", "Keycloak", "Resource Server"],
      difficulty: "medium",
      source: "RFC 7636 (PKCE) & Spring Security OAuth2 Docs",
    },
    {
      id: "sec-4",
      question:
        "Khi nào BẮT BUỘC bật CSRF và khi nào được phép tắt CSRF? Phân biệt CORS với CSRF?",
      answer:
        "• **CORS (Cross-Origin Resource Sharing):** Cơ chế bảo vệ của trình duyệt kiểm soát xem Frontend ở domain `app.com` có được phép đọc response từ API `api.com` hay không (trình duyệt gửi `OPTIONS` preflight kiểm tra header `Access-Control-Allow-Origin`). Lưu ý: CORS **không** chặn được attacker dùng `curl`/Postman!\n" +
        "• **CSRF (Cross-Site Request Forgery):** Kẻ tấn công lừa trình duyệt của nạn nhân gửi request ẩn sang ngân hàng (`bank.com/transfer`), lợi dụng việc **trình duyệt TỰ ĐỘNG đính kèm Cookie** theo mọi request tới `bank.com`!\n\n" +
        "**Quy tắc bật/tắt CSRF:**\n" +
        "• **BẮT BUỘC BẬT CSRF** nếu xác thực bằng **Session Cookie** hoặc **Cookie JWT** (vì trình duyệt tự gửi Cookie).\n" +
        "• **ĐƯỢC PHÉP TẮT CSRF** nếu API hoàn toàn **Stateless** và xác thực bằng header `Authorization: Bearer <token>` (vì trình duyệt KHÔNG tự đính kèm header này từ trang độc hại).",
      code: `// Cấu hình CORS chuẩn trong Spring Security 6 (không dùng "*" khi allowCredentials = true!):
@Bean
public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration cfg = new CorsConfiguration();
    cfg.setAllowedOrigins(List.of("https://app.myproduct.com"));
    cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
    cfg.setAllowedHeaders(List.of("Authorization", "Content-Type"));
    cfg.setAllowCredentials(true);

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", cfg);
    return source;
}`,
      codeLanguage: "java",
      tags: ["CORS", "CSRF", "Cookie", "OWASP", "Spring Security"],
      difficulty: "medium",
      source: "Spring Security Docs — CSRF & CORS Protection",
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// 3. JVM MEMORY, GC TUNING & PRODUCTION DIAGNOSTICS
// ─────────────────────────────────────────────────────────────
export const JVM_TUNING_TOPIC: KnowledgeTopic = {
  id: "jvm-gc-diagnostics",
  title: "JVM Internals, GC Tuning & Production Debug",
  icon: "⚡",
  color: "#f59e0b",
  description:
    "JVM Memory Layout, các loại OutOfMemoryError, so sánh G1GC vs Generational ZGC, JMM volatile/CAS và quy trình debug CPU 100% / Memory Leak",
  qnas: [
    {
      id: "jvm-1",
      question:
        "Phân biệt các vùng nhớ trong JVM và 5 loại `OutOfMemoryError` hay gặp nhất trên Production?",
      answer:
        "Bộ nhớ của tiến trình Java (RSS) **KHÔNG chỉ có Heap** (`-Xmx`)! Công thức thực tế: `Total RAM ≈ Heap + Metaspace + (Số Thread × 1MB Stack) + Code Cache + Direct/Off-Heap Memory`.\n\n" +
        "**5 loại `OutOfMemoryError` (OOM) & nguyên nhân gốc:**\n" +
        "1. **`Java heap space`:** Heap đầy (Memory Leak giữ object trong static Map/Cache, hoặc load `findAll()` hàng triệu dòng vào RAM).\n" +
        "2. **`GC overhead limit exceeded`:** JVM dành > 98% thời gian chạy GC nhưng chỉ thu hồi được < 2% Heap.\n" +
        "3. **`Metaspace`:** Quá nhiều class được sinh động (CGLIB proxy/ClassLoader leak) mà không đặt `-XX:MaxMetaspaceSize`.\n" +
        "4. **`Direct buffer memory`:** Netty/NIO/ByteBuffer cấp phát Off-heap vượt `-XX:MaxDirectMemorySize`.\n" +
        "5. **`unable to create native thread`:** Tạo quá nhiều Platform Thread (quên dùng ThreadPool) vượt giới hạn OS `ulimit` hoặc RAM container!",
      code: `# Bộ JVM Flags chuẩn Production cho Docker / Kubernetes (Java 21):
java \\
  -XX:MaxRAMPercentage=75.0 \\             # Tự lấy 75% limit RAM của Container cho Heap
  -XX:MaxMetaspaceSize=256m \\            # Chặn Metaspace phình vô hạn
  -XX:+HeapDumpOnOutOfMemoryError \\      # Tự chụp Heap Dump khi sập OOM để phân tích!
  -XX:HeapDumpPath=/tmp/heapdump.hprof \\
  -Xlog:gc*:stdout:time,uptime,level \\   # Log GC để theo dõi pause time
  -jar app.jar`,
      codeLanguage: "java",
      tags: ["JVM", "OutOfMemoryError", "Metaspace", "Docker", "HeapDump"],
      difficulty: "hard",
      source: "Oracle Java 21 HotSpot GC Tuning Guide",
    },
    {
      id: "jvm-2",
      question:
        "So sánh G1GC vs Generational ZGC (Java 21) vs Parallel GC — Khi nào nên đổi sang ZGC?",
      answer:
        "• **Parallel GC (`-XX:+UseParallelGC`):** Tối ưu **Throughput** (tổng công việc/giây) cao nhất, nhưng Pause Time (Stop-The-World) có thể lên tới hàng trăm ms $\\rightarrow$ hợp với **Non-Resident Batch Job** chạy đêm!\n" +
        "• **G1GC (`-XX:+UseG1GC` — Mặc định Java 9–21):** Cân bằng tốt giữa Throughput và Latency, chia Heap thành nhiều Region nhỏ và cố giữ Pause Time quanh mục tiêu `-XX:MaxGCPauseMillis=200` $\\rightarrow$ mặc định an toàn cho hầu hết **Spring Boot Microservices**.\n" +
        "• **Generational ZGC (`-XX:+UseZGC -XX:+ZGenerational` — Java 21+):** GC độ trễ siêu thấp (Low-Latency), **Pause Time luôn dưới 1 mili-giây (< 1ms)** bất kể Heap 8GB hay 1TB nhờ Colored Pointers + Load Barriers! $\\rightarrow$ hợp với hệ thống **Trading, Payment Gateway, Real-time Bidding** yêu cầu P99 latency khắt khe (đổi lại tốn thêm ~10–15% CPU/RAM overhead).",
      code: `# 1. Non-Resident Batch chạy đêm (ưu tiên tốc độ xử lý tổng):
java -XX:+UseParallelGC -jar billing-batch.jar

# 2. Microservice Spring Boot chuẩn (cân bằng):
java -XX:+UseG1GC -XX:MaxGCPauseMillis=100 -jar order-service.jar

# 3. Hệ thống nhạy cảm P99 Latency (Java 21+ Generational ZGC, pause < 1ms):
java -XX:+UseZGC -XX:+ZGenerational -jar payment-gateway.jar`,
      codeLanguage: "java",
      tags: ["G1GC", "ZGC", "Garbage Collection", "Latency", "Throughput"],
      difficulty: "hard",
      source: "OpenJDK JEP 439 (Generational ZGC) & Oracle GC Tuning Guide",
    },
    {
      id: "jvm-3",
      question:
        "Quy trình điều tra 3 sự cố Production kinh điển trên Java: CPU 100%, Memory Leak và Deadlock?",
      answer:
        "Đừng bao giờ đoán mò hay chỉ restart server! Quy trình chẩn đoán chuẩn Senior/Tech Lead:\n" +
        "1. **CPU 100% (vòng lặp vô hạn, Regex Backtracking, GC storm):**\n" +
        "   • Chạy `top -H -p <PID>` tìm Thread ID (TID) ăn CPU cao nhất $\\rightarrow$ đổi TID sang hệ Hex (`printf '%x\\n' <TID>`).\n" +
        "   • Chụp Thread Dump bằng `jstack <PID> > td.txt` và tìm đúng `nid=0x<hex>` để thấy chính xác dòng code Java đang đốt CPU! (Hoặc dùng **`async-profiler`** xuất Flame Graph cực nhanh với overhead < 2%).\n" +
        "2. **Memory Leak (Heap tăng dần đến OOM):**\n" +
        "   • Bật sẵn `-XX:+HeapDumpOnOutOfMemoryError` hoặc chụp nóng bằng `jcmd <PID> GC.heap_dump /tmp/dump.hprof`.\n" +
        "   • Mở file `.hprof` bằng **Eclipse MAT** $\\rightarrow$ xem **Dominator Tree / Leak Suspects** để tìm chính xác `GC Root` nào đang giữ chặt bộ nhớ.\n" +
        "3. **Deadlock (API treo đứng, CPU ~0%):**\n" +
        "   • Chạy `jcmd <PID> Thread.print` (hoặc `jstack <PID>`): JVM tự phát hiện và in rõ mục **`Found one Java-level deadlock`** chỉ mặt gọi tên 2 Thread và 2 Lock đang chờ nhau!",
      code: `# Bộ lệnh chẩn đoán nóng trên Linux Container (JDK 17/21):
jcmd <PID> Thread.print > threads.txt                # Bắt Deadlock & xem Thread bị BLOCKED
jcmd <PID> GC.heap_info                              # Xem nhanh tỷ lệ Young / Old / Metaspace
jcmd <PID> GC.heap_dump /tmp/heap.hprof              # Chụp Heap Dump mở bằng Eclipse MAT
jcmd <PID> JFR.start name=prof duration=60s filename=/tmp/app.jfr  # Java Flight Recorder (<1% overhead!)`,
      codeLanguage: "java",
      tags: ["jstack", "jcmd", "Heap Dump", "Eclipse MAT", "JFR", "Production Debug"],
      difficulty: "hard",
      source: "Oracle JDK Troubleshooting Guide & Java Flight Recorder Docs",
    },
    {
      id: "jvm-4",
      question:
        "Java Memory Model (JMM): `volatile` đảm bảo điều gì và KHÔNG đảm bảo điều gì? So sánh `volatile`, `synchronized` và `AtomicInteger` (CAS)?",
      answer:
        "Mỗi CPU Core có **L1/L2 Cache** riêng nên Thread A ghi biến ở Core 1 có thể chưa được Thread B ở Core 2 nhìn thấy ngay.\n" +
        "• **`volatile`:** Đảm bảo **2 thứ**: (1) **Visibility** (ghi trực tiếp xuống Main Memory, buộc các core khác đọc giá trị mới nhất) và (2) **Ordering** (chèn Memory Barrier cấm compiler/CPU đảo thứ tự lệnh — *Happens-Before*). ⚠️ **KHÔNG đảm bảo Atomicity**: phép `count++` thực chất là 3 bước `Read -> Add -> Write`, nên `volatile int count` vẫn mất dữ liệu khi nhiều luồng tăng đồng thời!\n" +
        "• **`AtomicInteger` / `LongAdder`:** Dùng lệnh phần cứng **CAS (Compare-And-Swap)** không khóa (lock-free) để đạt cả Visibility + Atomicity siêu nhanh. (Khi cạnh tranh cực cao, `LongAdder` nhanh gấp nhiều lần `AtomicLong` nhờ tách thành nhiều ô đếm tránh tranh chấp 1 cache line!).\n" +
        "• **`synchronized` / `ReentrantLock`:** Đảm bảo cả Visibility, Ordering và Mutual Exclusion cho cả khối nhiều câu lệnh liên quan nhau.",
      code: `// 1. volatile: CHUẨN cho cờ dừng (1 luồng ghi, nhiều luồng đọc)
private volatile boolean running = true;

// 2. ❌ SAI: volatile KHÔNG an toàn cho count++
private volatile int brokenCount = 0; // Race condition!

// 3. ✅ ĐÚNG: Dùng AtomicInteger (CAS lock-free) hoặc LongAdder (high contention)
private final AtomicInteger safeCount = new AtomicInteger(0);
safeCount.incrementAndGet(); // Atomic O(1) không cần lock!

private final LongAdder highThroughputMetrics = new LongAdder();
highThroughputMetrics.increment(); // Tối ưu cho hàng trăm thread ghi đồng thời`,
      codeLanguage: "java",
      tags: ["JMM", "volatile", "CAS", "AtomicInteger", "LongAdder", "Happens-Before"],
      difficulty: "hard",
      source: "Java Language Specification (JLS Ch. 17) & Java Concurrency in Practice",
    },
  ],
};
