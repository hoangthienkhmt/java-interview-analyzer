// ============================================================
// EXTRA Q&A (part 1) — appended to existing topics:
// oop, java-core, collections, java8, exceptions
// ============================================================
import type { QnA } from "./knowledgeBase";

export const EXTRA_QNAS_1: Record<string, QnA[]> = {
  // ───────────────────────── OOP ─────────────────────────
  oop: [
    {
      id: "oop-5",
      question: "Explain the SOLID principles with Java examples.",
      answer:
        "**S**ingle Responsibility: a class has one reason to change. **O**pen/Closed: open for extension, closed for modification (add behavior via new classes/interfaces, not by editing old code). **L**iskov Substitution: subclasses must be usable wherever the parent is expected without breaking behavior. **I**nterface Segregation: many small, specific interfaces beat one fat interface. **D**ependency Inversion: depend on abstractions, not concrete classes — this is exactly what Spring DI implements.",
      code: `// O - Open/Closed: add new discount without touching existing code
interface DiscountPolicy { double apply(double price); }
class NoDiscount implements DiscountPolicy {
    public double apply(double p) { return p; }
}
class VipDiscount implements DiscountPolicy {
    public double apply(double p) { return p * 0.8; }
}

// D - Dependency Inversion: depend on the interface, inject the impl
class CheckoutService {
    private final DiscountPolicy policy;
    CheckoutService(DiscountPolicy policy) { this.policy = policy; }
    double total(double price) { return policy.apply(price); }
}

// L - Liskov violation example (BAD):
// class Square extends Rectangle { setWidth() also changes height }
// Code expecting Rectangle behavior breaks -> do not model it as inheritance

// I - Interface Segregation
interface Printer { void print(); }
interface Scanner { void scan(); }
// A basic printer should not be forced to implement scan()`,
      codeLanguage: "java",
      tags: ["SOLID", "OOP", "Design Principles", "Dependency Inversion"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
    {
      id: "oop-6",
      question: "How do you create an immutable class in Java?",
      answer:
        "Rules: (1) declare the class `final` so it can't be subclassed, (2) make all fields `private final`, (3) no setters, (4) initialize everything in the constructor, (5) **defensively copy** mutable inputs (in constructor) and outputs (in getters). Benefits: inherently **thread-safe**, safe as `HashMap` keys, cacheable. `String`, `Integer`, `LocalDate` are immutable. Since Java 16, `record` gives you a shallowly-immutable data class for free.",
      code: `public final class Employee {
    private final String name;
    private final List<String> skills; // mutable type -> defensive copy

    public Employee(String name, List<String> skills) {
        this.name = name;
        this.skills = new ArrayList<>(skills);          // copy IN
    }
    public String getName() { return name; }
    public List<String> getSkills() {
        return Collections.unmodifiableList(skills);     // copy/wrap OUT
    }
}

// Java 16+: record = immutable data carrier
public record Point(int x, int y) {}
// Auto-generates constructor, getters x(), y(), equals, hashCode, toString`,
      codeLanguage: "java",
      tags: ["Immutable", "final", "record", "Thread Safety", "Defensive Copy"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
    {
      id: "oop-7",
      question: "Composition vs Inheritance — which should you prefer and why?",
      answer:
        "Prefer **composition** ('has-a') over inheritance ('is-a'). Inheritance creates tight coupling to the parent's implementation (fragile base class problem), exposes parent internals, and is fixed at compile time. Composition lets you swap behavior at runtime, is easier to test (mock the collaborator), and avoids deep hierarchies. Use inheritance only for a true 'is-a' relationship where the Liskov Substitution Principle holds.",
      code: `// Inheritance (tight coupling)
class Stack<E> extends ArrayList<E> {   // BAD: exposes add(index, e), etc.
    void push(E e) { add(e); }
}

// Composition (preferred)
class SafeStack<E> {
    private final Deque<E> items = new ArrayDeque<>(); // has-a
    void push(E e) { items.push(e); }
    E pop() { return items.pop(); }
    // Only the operations YOU choose are exposed
}`,
      codeLanguage: "java",
      tags: ["Composition", "Inheritance", "OOP", "Design"],
      difficulty: "medium",
      source: "Baeldung",
    },
    {
      id: "oop-8",
      question: "Why doesn't Java support multiple inheritance of classes? How are default-method conflicts solved?",
      answer:
        "Multiple class inheritance causes the **diamond problem**: if B and C both extend A and override a method, which version does D(B, C) inherit? Java avoids it by allowing a single superclass but multiple interfaces. Since Java 8 interfaces can have `default` methods, so a similar conflict can appear; the rules: (1) class wins over interface, (2) more specific interface wins, (3) otherwise the class **must override** and may call `InterfaceName.super.method()` explicitly.",
      code: `interface A { default void hello() { System.out.println("A"); } }
interface B { default void hello() { System.out.println("B"); } }

class C implements A, B {
    @Override
    public void hello() {          // compile error if not overridden
        A.super.hello();           // explicitly choose A's version
    }
}`,
      codeLanguage: "java",
      tags: ["Multiple Inheritance", "Diamond Problem", "default method", "Interface"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
  ],

  // ───────────────────── JAVA CORE & JVM ─────────────────────
  "java-core": [
    {
      id: "jvm-5",
      question: "Why is String immutable? String vs StringBuilder vs StringBuffer?",
      answer:
        "`String` is immutable for: **String Pool** safety (shared literals), **security** (class names, DB URLs, passwords can't be altered after validation), **thread-safety**, and **hashCode caching** (great as HashMap key). `StringBuilder` is a mutable, **non-thread-safe**, fast sequence of chars. `StringBuffer` is mutable and **synchronized** (thread-safe, slower). Use `StringBuilder` for concatenation in loops; the compiler turns a single-expression `+` into StringBuilder/invokedynamic but NOT inside loops.",
      code: `// BAD: creates a new String object on every iteration -> O(n^2)
String s = "";
for (int i = 0; i < 10_000; i++) s += i;

// GOOD: single mutable buffer -> O(n)
StringBuilder sb = new StringBuilder();
for (int i = 0; i < 10_000; i++) sb.append(i);
String result = sb.toString();

// Thread-safe variant (rarely needed today)
StringBuffer sbf = new StringBuffer();
sbf.append("safe").append(" but slower");

// Immutability in action
String a = "hi";
a.toUpperCase();          // returns NEW string, 'a' is unchanged
System.out.println(a);    // hi`,
      codeLanguage: "java",
      tags: ["String", "StringBuilder", "StringBuffer", "Immutable"],
      difficulty: "easy",
      source: "GeeksForGeeks",
    },
    {
      id: "jvm-6",
      question: "Is Java pass-by-value or pass-by-reference?",
      answer:
        "Java is **always pass-by-value**. For primitives the value is copied. For objects, the **reference value is copied** — so the method gets its own copy of the pointer to the same object. You can mutate the object through that copy (changes visible to the caller), but re-assigning the parameter only changes the local copy and never the caller's variable.",
      code: `static void modify(StringBuilder sb) {
    sb.append(" World");          // mutates the SAME object -> caller sees it
}
static void reassign(StringBuilder sb) {
    sb = new StringBuilder("New"); // only changes the local copy of the reference
}

StringBuilder sb = new StringBuilder("Hello");
modify(sb);
System.out.println(sb);   // Hello World
reassign(sb);
System.out.println(sb);   // Hello World  (unchanged!)`,
      codeLanguage: "java",
      tags: ["Pass by value", "Reference", "Memory", "Core"],
      difficulty: "medium",
      source: "Baeldung",
    },
    {
      id: "jvm-7",
      question: "Explain the ClassLoader hierarchy and the delegation model.",
      answer:
        "Class loaders load `.class` bytes into the JVM lazily. Hierarchy: **Bootstrap** (core `java.base` classes, native), **Platform** (formerly Extension; other JDK modules), **Application/System** (your classpath). With **parent delegation**, a loader first asks its parent to load a class; only if the parent fails does it try itself. This guarantees core classes (like `java.lang.String`) can't be replaced by malicious code and avoids duplicate loading. Frameworks (Tomcat, OSGi) use custom loaders to isolate webapps — also a classic source of `ClassNotFoundException` / `NoClassDefFoundError` / MetaSpace leaks.",
      code: `// Inspect the hierarchy
ClassLoader app = Main.class.getClassLoader();
System.out.println(app);                 // Application ClassLoader
System.out.println(app.getParent());     // Platform ClassLoader
System.out.println(app.getParent().getParent()); // null -> Bootstrap (native)

System.out.println(String.class.getClassLoader()); // null (Bootstrap)

// ClassNotFoundException : class missing when loading by name (Class.forName)
// NoClassDefFoundError   : class was present at compile time, missing at runtime`,
      codeLanguage: "java",
      tags: ["ClassLoader", "JVM", "Delegation", "ClassNotFoundException"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "jvm-8",
      question: "What are Generics, type erasure, and the PECS rule?",
      answer:
        "**Generics** give compile-time type safety and remove casts. **Type erasure**: generic type info exists only at compile time — at runtime `List<String>` and `List<Integer>` are both just `List`, so you cannot do `new T()`, `instanceof List<String>`, or create generic arrays. **Wildcards**: `? extends T` (producer — you can only READ T), `? super T` (consumer — you can WRITE T). **PECS** = Producer Extends, Consumer Super.",
      code: `// Bounded generic method
static <T extends Comparable<T>> T max(List<T> list) {
    T best = list.get(0);
    for (T t : list) if (t.compareTo(best) > 0) best = t;
    return best;
}

// PECS: copy from producer (extends) into consumer (super)
static <T> void copy(List<? extends T> src, List<? super T> dest) {
    for (T item : src) dest.add(item);
}

List<Integer> ints = List.of(1, 2, 3);
List<Number> nums = new ArrayList<>();
copy(ints, nums);    // OK: Integer is-a Number

// Type erasure consequence
List<String> a = new ArrayList<>();
List<Integer> b = new ArrayList<>();
System.out.println(a.getClass() == b.getClass()); // true`,
      codeLanguage: "java",
      tags: ["Generics", "Type Erasure", "PECS", "Wildcard"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "jvm-9",
      question: "What causes memory leaks in Java even with Garbage Collection? How do you find them?",
      answer:
        "A leak = objects that are **still reachable but no longer needed**, so GC can't free them. Common causes: **static collections** that only grow, **unclosed resources** (connections, streams), **listeners/callbacks never deregistered**, **ThreadLocal** not removed in thread pools, **bad equals/hashCode** keys in HashMap, **inner classes holding outer references**, and **caches without eviction**. Diagnose: watch heap growth, take a **heap dump** (`jmap -dump` or `-XX:+HeapDumpOnOutOfMemoryError`), analyze with Eclipse MAT / VisualVM, and look at the 'dominator tree' and GC roots.",
      code: `// Classic leak: static map grows forever
class Cache {
    private static final Map<String, byte[]> CACHE = new HashMap<>();
    static void put(String k) { CACHE.put(k, new byte[1024 * 1024]); } // never removed
}

// Fix: bounded cache with eviction (LRU)
class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int max;
    LruCache(int max) { super(16, 0.75f, true); this.max = max; }
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > max; }
}

// JVM flags for diagnosing
// -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/tmp/dump.hprof
// jcmd <pid> GC.heap_dump /tmp/dump.hprof`,
      codeLanguage: "java",
      tags: ["Memory Leak", "GC", "Heap Dump", "ThreadLocal", "Cache"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "jvm-10",
      question: "What is autoboxing and the Integer cache pitfall?",
      answer:
        "**Autoboxing** auto-converts primitives to wrapper objects (`int` → `Integer`) and **unboxing** does the reverse. Pitfalls: (1) `Integer` caches values **-128 to 127**, so `==` is `true` inside this range but `false` outside — always use `.equals()`. (2) Unboxing a `null` wrapper throws `NullPointerException`. (3) Boxing in tight loops creates garbage and hurts performance — prefer primitives / `IntStream`.",
      code: `Integer a = 127, b = 127;
System.out.println(a == b);       // true  (cached)

Integer c = 128, d = 128;
System.out.println(c == d);       // false (different objects!)
System.out.println(c.equals(d));  // true

Integer x = null;
int y = x;                        // NullPointerException (unboxing null)

// Performance trap
Long sum = 0L;                    // wrapper
for (long i = 0; i < 1_000_000; i++) sum += i; // boxes every iteration!
// Use: long sum = 0L;`,
      codeLanguage: "java",
      tags: ["Autoboxing", "Integer Cache", "Wrapper", "NullPointerException"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
  ],

  // ───────────────────── COLLECTIONS ─────────────────────
  collections: [
    {
      id: "coll-4",
      question: "Explain the equals() and hashCode() contract. What happens if you break it?",
      answer:
        "Contract: (1) equal objects (`a.equals(b)`) **must** have the same `hashCode()`; (2) same hashCode does NOT imply equal (collisions are allowed); (3) `equals` must be reflexive, symmetric, transitive, consistent, and `equals(null)` is false. If you override `equals` without `hashCode`, `HashMap`/`HashSet` look in the wrong bucket, so `contains()`/`get()` fail and duplicates appear. Never use **mutable fields** in hashCode of an object used as a key — mutating it 'loses' the entry.",
      code: `class User {
    private final long id;
    private final String email;
    User(long id, String email) { this.id = id; this.email = email; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof User)) return false;
        User u = (User) o;
        return id == u.id && Objects.equals(email, u.email);
    }
    @Override
    public int hashCode() { return Objects.hash(id, email); }
}

// Without hashCode override:
Set<User> set = new HashSet<>();
set.add(new User(1, "a@x.com"));
set.contains(new User(1, "a@x.com")); // false! different buckets`,
      codeLanguage: "java",
      tags: ["equals", "hashCode", "HashMap", "HashSet", "Contract"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
    {
      id: "coll-5",
      question: "HashMap vs Hashtable vs Collections.synchronizedMap vs ConcurrentHashMap?",
      answer:
        "**HashMap**: not thread-safe, allows 1 null key + null values. **Hashtable**: legacy, every method `synchronized` (one global lock), no nulls — avoid. **synchronizedMap**: wrapper with a single mutex, iteration still needs manual locking. **ConcurrentHashMap**: thread-safe with fine-grained locking — Java 8+ uses **CAS + synchronized on the first node of a bucket** (not segments), reads are lock-free, no null keys/values, and offers atomic ops like `putIfAbsent`, `compute`, `merge`. Iterators are **weakly consistent** (never throw ConcurrentModificationException).",
      code: `ConcurrentHashMap<String, Integer> counts = new ConcurrentHashMap<>();

// WRONG: check-then-act is NOT atomic across two calls
if (!counts.containsKey("a")) counts.put("a", 1);

// RIGHT: atomic operations
counts.putIfAbsent("a", 1);
counts.merge("word", 1, Integer::sum);          // thread-safe counter
counts.compute("b", (k, v) -> v == null ? 1 : v + 1);

// Parallel word count
Map<String, Long> freq = words.parallelStream()
    .collect(Collectors.groupingByConcurrent(w -> w, Collectors.counting()));`,
      codeLanguage: "java",
      tags: ["ConcurrentHashMap", "HashMap", "Hashtable", "Thread Safety", "CAS"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },
    {
      id: "coll-6",
      question: "What are fail-fast and fail-safe iterators?",
      answer:
        "**Fail-fast** iterators (`ArrayList`, `HashMap`) track a `modCount`; if the collection is structurally modified during iteration (other than via the iterator itself), they throw `ConcurrentModificationException` — best effort, not guaranteed. **Fail-safe / weakly-consistent** iterators (`CopyOnWriteArrayList`, `ConcurrentHashMap`) iterate over a snapshot or tolerate concurrent changes and never throw CME. Safe removal while iterating: `Iterator.remove()` or `Collection.removeIf()`.",
      code: `List<Integer> list = new ArrayList<>(List.of(1, 2, 3, 4));

// BAD -> ConcurrentModificationException
for (Integer n : list) {
    if (n % 2 == 0) list.remove(n);
}

// GOOD 1: iterator.remove()
Iterator<Integer> it = list.iterator();
while (it.hasNext()) if (it.next() % 2 == 0) it.remove();

// GOOD 2: removeIf (Java 8)
list.removeIf(n -> n % 2 == 0);

// Fail-safe: snapshot iteration, no CME (but costly writes)
List<Integer> cow = new CopyOnWriteArrayList<>(List.of(1, 2, 3));
for (Integer n : cow) cow.add(99); // OK, iterates the old snapshot`,
      codeLanguage: "java",
      tags: ["Iterator", "Fail-fast", "ConcurrentModificationException", "CopyOnWriteArrayList"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
    {
      id: "coll-7",
      question: "Comparable vs Comparator — what is the difference?",
      answer:
        "**Comparable** (`java.lang`) defines the **natural ordering** inside the class itself via `compareTo(T)` — one ordering only. **Comparator** (`java.util`) is an **external** strategy via `compare(T, T)` — you can define many orderings without modifying the class. Java 8 adds `Comparator.comparing(...)`, `.thenComparing(...)`, `.reversed()`, and `nullsFirst/Last`. Ensure the comparator is consistent with `equals` when used in `TreeSet`/`TreeMap` (they use compare, not equals, to detect duplicates).",
      code: `class Person implements Comparable<Person> {
    String name; int age;
    Person(String n, int a) { name = n; age = a; }
    @Override
    public int compareTo(Person o) { return Integer.compare(age, o.age); } // natural: by age
}

List<Person> people = new ArrayList<>();
Collections.sort(people);                     // uses compareTo

// Comparator: multiple orderings, no change to Person
people.sort(Comparator.comparing((Person p) -> p.name)
                      .thenComparingInt(p -> p.age)
                      .reversed());

// Null-safe
people.sort(Comparator.comparing(p -> p.name,
            Comparator.nullsFirst(Comparator.naturalOrder())));`,
      codeLanguage: "java",
      tags: ["Comparable", "Comparator", "Sorting", "TreeMap"],
      difficulty: "easy",
      source: "GeeksForGeeks",
    },
    {
      id: "coll-8",
      question: "HashSet vs LinkedHashSet vs TreeSet — and how does HashSet work internally?",
      answer:
        "`HashSet` is backed by a **HashMap** — elements are the keys, with a shared dummy value (`PRESENT`). O(1) add/contains, no order. `LinkedHashSet` adds a linked list → **insertion order**, O(1). `TreeSet` is backed by a **TreeMap** (Red-Black tree) → **sorted order**, O(log n), requires Comparable/Comparator, and does not allow null (with natural ordering). Duplicate detection: HashSet uses `hashCode`+`equals`; TreeSet uses `compareTo`/`compare` returning 0.",
      code: `Set<String> hash = new HashSet<>(List.of("b", "a", "c"));        // order not guaranteed
Set<String> linked = new LinkedHashSet<>(List.of("b", "a", "c")); // [b, a, c]
Set<String> tree = new TreeSet<>(List.of("b", "a", "c"));         // [a, b, c]

// HashSet.add() is basically:
// return map.put(e, PRESENT) == null;

// Remove duplicates but keep order
List<Integer> dedup = new ArrayList<>(new LinkedHashSet<>(List.of(3, 1, 3, 2, 1)));
// [3, 1, 2]

TreeSet<Integer> ts = new TreeSet<>(List.of(10, 20, 30, 40));
ts.floor(25);    // 20  (<=)
ts.ceiling(25);  // 30  (>=)
ts.headSet(30);  // [10, 20]`,
      codeLanguage: "java",
      tags: ["HashSet", "LinkedHashSet", "TreeSet", "Set"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
    {
      id: "coll-9",
      question: "List.of() vs Arrays.asList() vs Collections.unmodifiableList() — differences?",
      answer:
        "`Arrays.asList(arr)` is a **fixed-size** view backed by the array: `set()` works (and writes through to the array) but `add/remove` throw `UnsupportedOperationException`. `Collections.unmodifiableList(list)` is a **read-only view** — if the underlying list changes, the view changes. `List.of(...)` (Java 9+) is a truly **immutable** list: no nulls allowed, `add/set/remove` throw, no backing store. `List.copyOf(c)` (Java 10) makes an immutable copy.",
      code: `String[] arr = {"a", "b"};
List<String> asList = Arrays.asList(arr);
asList.set(0, "z");          // OK, arr[0] is now "z" too
// asList.add("c");          // UnsupportedOperationException

List<String> src = new ArrayList<>(List.of("x", "y"));
List<String> view = Collections.unmodifiableList(src);
src.add("w");
System.out.println(view);    // [x, y, w]  <- view reflects changes!

List<String> imm = List.of("x", "y");
// imm.add("w");             // UnsupportedOperationException
// List.of("a", null);       // NullPointerException

List<String> safe = List.copyOf(src); // independent immutable snapshot`,
      codeLanguage: "java",
      tags: ["List.of", "Arrays.asList", "Immutable", "unmodifiableList"],
      difficulty: "medium",
      source: "Baeldung",
    },
  ],

  // ───────────────────── JAVA 8+ ─────────────────────
  java8: [
    {
      id: "j8-4",
      question: "What new features arrived in Java 17 (LTS)? Records, sealed classes, switch expressions, text blocks?",
      answer:
        "Key features (Java 9–17): **Records** (immutable data classes), **Sealed classes/interfaces** (`sealed ... permits` restrict who can extend), **Switch expressions** with `->` and `yield` (no fall-through, returns a value), **Text blocks** (`\"\"\"` multi-line strings), **Pattern matching for instanceof** (no cast), `var` local type inference (Java 10), `List.of/Map.of` factories, `String` helpers (`isBlank`, `strip`, `repeat`, `lines`), and new GCs (ZGC/Shenandoah production-ready).",
      code: `// Record
public record User(String name, int age) {
    public User { if (age < 0) throw new IllegalArgumentException(); } // compact ctor
}

// Sealed + pattern matching for instanceof
sealed interface Shape permits Circle, Square {}
record Circle(double r) implements Shape {}
record Square(double side) implements Shape {}

static double area(Shape s) {
    if (s instanceof Circle c) return Math.PI * c.r() * c.r(); // no cast
    if (s instanceof Square q) return q.side() * q.side();
    throw new IllegalStateException();
}

// Switch expression
int days = switch (month) {
    case FEB -> 28;
    case APR, JUN, SEP, NOV -> 30;
    default -> 31;
};

// Text block
String json = """
    {
      "name": "Java",
      "version": 17
    }
    """;

var list = new ArrayList<String>(); // type inference`,
      codeLanguage: "java",
      tags: ["Java 17", "Records", "Sealed Classes", "Switch Expression", "Text Blocks", "var"],
      difficulty: "medium",
      source: "Baeldung",
    },
    {
      id: "j8-5",
      question: "What are Virtual Threads (Java 21 / Project Loom)? How do they differ from platform threads?",
      answer:
        "**Virtual threads** are lightweight threads managed by the JVM, not the OS. Thousands/millions can run, mapped onto a small pool of **carrier (platform) threads**; when a virtual thread blocks on I/O, it is *unmounted* and the carrier runs another one. This lets you write simple **blocking, thread-per-request** code that scales like async/reactive code. Don't pool them (create one per task), avoid `synchronized` pinning around blocking calls (prefer `ReentrantLock`), and they don't speed up CPU-bound work. Spring Boot 3.2+: `spring.threads.virtual.enabled=true`.",
      code: `// Create a virtual thread
Thread vt = Thread.ofVirtual().name("worker").start(() ->
    System.out.println("Hello from " + Thread.currentThread()));

// Executor: one virtual thread per task (no pooling needed)
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 10_000; i++) {
        executor.submit(() -> {
            Thread.sleep(Duration.ofSeconds(1)); // blocking is cheap now
            return "done";
        });
    }
} // close() waits for all tasks

// application.properties (Spring Boot 3.2+)
// spring.threads.virtual.enabled=true`,
      codeLanguage: "java",
      tags: ["Virtual Threads", "Project Loom", "Java 21", "Concurrency"],
      difficulty: "hard",
      source: "Baeldung",
    },
    {
      id: "j8-6",
      question: "How does CompletableFuture work? How do you combine async tasks?",
      answer:
        "`CompletableFuture<T>` represents an async computation that can be composed without blocking. **Start**: `supplyAsync` / `runAsync` (default pool is `ForkJoinPool.commonPool()` — pass your own Executor for I/O). **Transform**: `thenApply` (map), `thenCompose` (flatMap, chains another future), `thenCombine` (merge two independent futures), `thenAccept`. **Aggregate**: `allOf`, `anyOf`. **Errors**: `exceptionally`, `handle`, `whenComplete`. Avoid calling `.get()/.join()` in the middle of a pipeline.",
      code: `ExecutorService io = Executors.newFixedThreadPool(10);

CompletableFuture<User> userF =
    CompletableFuture.supplyAsync(() -> userClient.fetch(1L), io);
CompletableFuture<List<Order>> ordersF =
    CompletableFuture.supplyAsync(() -> orderClient.fetch(1L), io);

// Independent calls run in parallel, then combine
CompletableFuture<Profile> profile =
    userF.thenCombine(ordersF, Profile::new)
         .exceptionally(ex -> Profile.empty());      // fallback

// Dependent calls: use thenCompose (not thenApply, which nests futures)
CompletableFuture<Invoice> invoice =
    userF.thenCompose(u -> CompletableFuture.supplyAsync(() -> billing.create(u), io));

// Wait for many
CompletableFuture.allOf(userF, ordersF).join();`,
      codeLanguage: "java",
      tags: ["CompletableFuture", "Async", "thenCompose", "Java 8", "Concurrency"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },
    {
      id: "j8-7",
      question: "Useful Collectors: groupingBy, partitioningBy, toMap, joining. Any Stream pitfalls?",
      answer:
        "`groupingBy(classifier, downstream)` → Map of lists/counts/sums; `partitioningBy(predicate)` → exactly two groups (true/false); `toMap(k, v, mergeFn)` — **always give a merge function** or duplicate keys throw `IllegalStateException`; `joining(sep)` concatenates strings. Pitfalls: a Stream can be **consumed only once**; avoid **side effects** in lambdas; `parallelStream()` is only worthwhile for large CPU-bound, stateless work (it shares the common pool); `peek` is for debugging only; prefer `toList()` (Java 16, unmodifiable) vs `Collectors.toList()`.",
      code: `record Emp(String name, String dept, double salary) {}
List<Emp> emps = List.of(
    new Emp("A", "IT", 3000), new Emp("B", "IT", 4000), new Emp("C", "HR", 2500));

// group + aggregate
Map<String, Double> avgByDept = emps.stream()
    .collect(Collectors.groupingBy(Emp::dept, Collectors.averagingDouble(Emp::salary)));

// top earner per dept
Map<String, Optional<Emp>> top = emps.stream()
    .collect(Collectors.groupingBy(Emp::dept,
             Collectors.maxBy(Comparator.comparingDouble(Emp::salary))));

// partition
Map<Boolean, List<Emp>> rich = emps.stream()
    .collect(Collectors.partitioningBy(e -> e.salary() > 3000));

// toMap with merge function (avoid duplicate key exception)
Map<String, Double> byDept = emps.stream()
    .collect(Collectors.toMap(Emp::dept, Emp::salary, Double::sum));

String names = emps.stream().map(Emp::name).collect(Collectors.joining(", ", "[", "]"));

// Stream reuse pitfall
Stream<String> s = Stream.of("a");
s.count();
// s.count(); // IllegalStateException: stream has already been operated upon`,
      codeLanguage: "java",
      tags: ["Collectors", "groupingBy", "toMap", "Stream API", "parallelStream"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
  ],

  // ───────────────────── EXCEPTIONS ─────────────────────
  exceptions: [
    {
      id: "exc-3",
      question: "How do you design custom exceptions and what are the exception-handling best practices?",
      answer:
        "Extend `RuntimeException` for programming/business errors callers can't reasonably recover from (most modern code, Spring rolls back on them), extend `Exception` only when callers **must** handle it. Best practices: (1) throw **specific** exceptions, catch specific types — never `catch (Exception e) {}` silently; (2) **preserve the cause** (`new MyEx(msg, e)`); (3) don't use exceptions for flow control (slow stack-trace creation); (4) log **or** rethrow, not both (avoids duplicate logs); (5) clean up with try-with-resources; (6) fail fast with `Objects.requireNonNull` / `IllegalArgumentException`.",
      code: `public class OrderNotFoundException extends RuntimeException {
    private final Long orderId;
    public OrderNotFoundException(Long orderId) {
        super("Order not found: " + orderId);
        this.orderId = orderId;
    }
    public Long getOrderId() { return orderId; }
}

// Wrapping with cause - never lose the original stack trace
try {
    repository.save(order);
} catch (SQLException e) {
    throw new DataAccessException("Failed to save order " + order.getId(), e);
}

// ANTI-PATTERNS
try { risky(); } catch (Exception e) { }           // swallowed!
try { risky(); } catch (Exception e) {
    log.error("fail", e); throw e;                   // logged + rethrown = duplicate logs
}

// Fail fast
this.name = Objects.requireNonNull(name, "name must not be null");`,
      codeLanguage: "java",
      tags: ["Custom Exception", "Best Practices", "RuntimeException", "Exception Chaining"],
      difficulty: "medium",
      source: "Baeldung",
    },
    {
      id: "exc-4",
      question: "throw vs throws? What happens when 'return' is used inside try and finally?",
      answer:
        "`throw` is a **statement** that actually raises an exception object; `throws` is a **declaration** in the method signature listing checked exceptions it may propagate. The `finally` block runs even when `try` has `return` — and if `finally` itself returns (or throws), it **overrides** the try's return value/exception and swallows it, which is a notorious bug. `finally` does NOT run only if the JVM exits (`System.exit`), crashes, or the thread is killed.",
      code: `// throw vs throws
void withdraw(int amount) throws InsufficientFundsException { // declaration
    if (amount > balance) throw new InsufficientFundsException(); // statement
}

// finally overrides return - TRICKY INTERVIEW QUESTION
static int test() {
    try {
        return 1;
    } finally {
        return 2;          // overrides -> method returns 2 (bad practice!)
    }
}

static int test2() {
    int x = 1;
    try {
        return x;          // value 1 is already saved for return
    } finally {
        x = 99;            // does NOT change the returned value (primitive)
    }
}
System.out.println(test());   // 2
System.out.println(test2());  // 1`,
      codeLanguage: "java",
      tags: ["throw", "throws", "finally", "return", "Tricky"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
  ],
};
