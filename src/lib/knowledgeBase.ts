// ============================================================
// REAL JAVA KNOWLEDGE BASE
// Sourced from: GeeksForGeeks, Baeldung, Official Java Docs
// ============================================================

import { EXTRA_QNAS_1 } from "./knowledgeExtra1";
import { EXTRA_QNAS_2, NEW_TOPICS } from "./knowledgeExtra2";
import { ALGO_FUNDAMENTALS_TOPIC } from "./knowledgeAlgo1";
import { ALGO_ADVANCED_TOPIC } from "./knowledgeAlgo2";
import { ALGO_EXPERT_TOPIC } from "./knowledgeAlgo3";
import { ALGO_MASTERY_TOPIC } from "./knowledgeAlgo4";
import { DB_SQL_TOPIC, DB_INTERNALS_TOPIC } from "./knowledgeDb1";
import {
  DS_ARRAYLIST_TOPIC,
  DS_LINKEDLIST_TOPIC,
  DS_TREE_TOPIC,
} from "./knowledgeDS1";
import {
  DS_CIRCULAR_DEQUE_TOPIC,
  DS_AVL_TREE_TOPIC,
  DS_TRIE_HEAP_TOPIC,
} from "./knowledgeDS2";
import {
  DS_GRAPH_TOPIC,
  DS_STACK_QUEUE_TOPIC,
  DS_HASHMAP_SEGMENT_TOPIC,
} from "./knowledgeDS3";
import { SPRING_TRANSACTIONAL_TOPIC } from "./knowledgeTransactional";
import { JAVA_EXCEPTION_TOPIC } from "./knowledgeException";
import { JAVA_MEMORY_TOPIC } from "./knowledgeMemory";
import {
  JAVA_MODERN_TOPIC,
  SPRING_SECURITY_TOPIC,
  JVM_TUNING_TOPIC,
} from "./knowledgeJavaModern";

export interface QnA {
  id: string;
  question: string;
  answer: string;
  code?: string;
  codeLanguage?: string;
  tags: string[];
  difficulty: "easy" | "medium" | "hard";
  source: string;
}

export interface KnowledgeTopic {
  id: string;
  title: string;
  icon: string;
  color: string;
  description: string;
  qnas: QnA[];
}

const BASE_TOPICS: KnowledgeTopic[] = [
  // ─────────────────────────────────────────────
  // 1. OOP CONCEPTS
  // ─────────────────────────────────────────────
  {
    id: "oop",
    title: "OOP Concepts",
    icon: "🧩",
    color: "#3b82f6",
    description: "4 Pillar cốt lõi: Encapsulation, Abstraction, Inheritance, Polymorphism",
    qnas: [
      {
        id: "oop-1",
        question: "What are the 4 pillars of OOP in Java?",
        answer:
          "The four pillars of OOP are: **Encapsulation** (bundling data and methods, hiding internal state), **Abstraction** (hiding implementation details and showing only functionality), **Inheritance** (one class acquires properties of another using `extends`), and **Polymorphism** (same method behaves differently — compile-time via method overloading, runtime via method overriding).",
        tags: ["OOP", "Encapsulation", "Inheritance", "Polymorphism", "Abstraction"],
        difficulty: "easy",
        source: "GeeksForGeeks",
      },
      {
        id: "oop-2",
        question: "What is the difference between Abstract Class and Interface?",
        answer:
          "An **Abstract class** can have both abstract and concrete methods, can have constructors, instance variables, and supports single inheritance. An **Interface** (Java 8+) can have abstract methods, `default` and `static` methods, but no constructors or instance variables. A class can implement multiple interfaces but extend only one abstract class. Use abstract class for 'is-a' relationship with shared state; use interface for 'can-do' capability contracts.",
        code: `// Abstract class
abstract class Animal {
    String name; // can have fields
    Animal(String name) { this.name = name; } // constructor allowed
    abstract void makeSound(); // abstract method
    void breathe() { System.out.println("Breathing..."); } // concrete method
}

// Interface (Java 8+)
interface Swimmable {
    void swim(); // abstract by default
    default void float_() { System.out.println("Floating..."); } // default method
    static void waterSafety() { System.out.println("Safety tips"); } // static method
}

class Duck extends Animal implements Swimmable {
    Duck() { super("Duck"); }
    public void makeSound() { System.out.println("Quack!"); }
    public void swim() { System.out.println("Duck swimming"); }
}`,
        codeLanguage: "java",
        tags: ["Abstract Class", "Interface", "OOP", "Java 8"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
      {
        id: "oop-3",
        question: "What is the difference between method overloading and overriding?",
        answer:
          "**Overloading** (Compile-time polymorphism) occurs when multiple methods in the same class have the same name but different parameters (type, number, or order). **Overriding** (Runtime polymorphism) occurs when a subclass provides a specific implementation of a method already defined in its parent class. The `@Override` annotation ensures the compiler checks that overriding is valid.",
        code: `// Overloading - same class, different parameters
class Calculator {
    int add(int a, int b) { return a + b; }
    double add(double a, double b) { return a + b; }
    int add(int a, int b, int c) { return a + b + c; }
}

// Overriding - subclass redefines parent method
class Animal {
    void sound() { System.out.println("Generic sound"); }
}
class Dog extends Animal {
    @Override
    void sound() { System.out.println("Bark!"); } // runtime decision
}`,
        codeLanguage: "java",
        tags: ["Overloading", "Overriding", "Polymorphism"],
        difficulty: "easy",
        source: "GeeksForGeeks",
      },
      {
        id: "oop-4",
        question: "Explain the difference between == and .equals() in Java.",
        answer:
          "`==` compares **references** (memory addresses) for objects, but compares **values** for primitives. `.equals()` compares the **content/value** of objects. For `String`, `==` may return `false` even for same content strings (unless they're from the String Pool). Always use `.equals()` for content comparison of objects. Note: `null.equals()` throws `NullPointerException`, so use `Objects.equals(a, b)` for null-safe comparison.",
        code: `String s1 = new String("Hello");
String s2 = new String("Hello");

System.out.println(s1 == s2);       // false (different objects)
System.out.println(s1.equals(s2));  // true  (same content)

String s3 = "Hello"; // from String Pool
String s4 = "Hello"; // same pool entry
System.out.println(s3 == s4);      // true  (same reference!)

// Null-safe comparison
System.out.println(Objects.equals(null, null)); // true`,
        codeLanguage: "java",
        tags: ["String", "equals", "==", "String Pool"],
        difficulty: "easy",
        source: "GeeksForGeeks",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // 2. JAVA CORE & JVM
  // ─────────────────────────────────────────────
  {
    id: "java-core",
    title: "Java Core & JVM",
    icon: "☕",
    color: "#f59e0b",
    description: "JVM internals, Memory model, Garbage Collection, String Pool",
    qnas: [
      {
        id: "jvm-1",
        question: "Explain the JVM Architecture and Memory Model.",
        answer:
          "JVM (Java Virtual Machine) has these memory areas: **Heap** (stores all objects and class instances, shared among threads, GC-managed), **Stack** (stores method frames, local variables, per-thread), **Method Area/MetaSpace** (stores class metadata, static variables, constant pool), **PC Register** (current instruction pointer per thread), and **Native Method Stack** (for native method calls). The Heap is further divided into Young Generation (Eden + Survivor spaces) and Old Generation.",
        code: `// Heap vs Stack example
class Example {
    static int staticVar = 10;     // Method Area
    
    public static void main(String[] args) {
        int localVar = 5;          // Stack (method frame)
        String s = "Hello";        // s ref on Stack, "Hello" in String Pool (Heap)
        Object obj = new Object(); // obj ref on Stack, Object on Heap
    }
}

// JVM memory areas:
// Stack  → localVar, s (reference), obj (reference)
// Heap   → new Object(), interned strings
// MetaSpace → Example.class metadata, staticVar`,
        codeLanguage: "java",
        tags: ["JVM", "Heap", "Stack", "MetaSpace", "Memory"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "jvm-2",
        question: "How does Garbage Collection work in Java? What is G1GC vs ZGC?",
        answer:
          "Java GC automatically reclaims memory from unreachable objects. **Minor GC** collects the Young Generation (Eden + Survivor). **Major/Full GC** collects Old Generation. **G1GC** (default since Java 9) divides heap into equal-sized regions, minimizes pause times by collecting highest-garbage regions first — good for heap > 4GB. **ZGC** (Java 15+) achieves sub-millisecond pauses by doing most work concurrently with application threads — ideal for latency-sensitive services.",
        code: `// JVM GC flags
// -XX:+UseG1GC                  → Enable G1 GC
// -XX:MaxGCPauseMillis=200      → Target max pause 200ms
// -XX:+UseZGC                   → Enable ZGC (Java 15+)
// -Xmx4g -Xms4g                 → Set heap size
// -XX:+PrintGCDetails            → Enable GC logging

// Trigger GC (hint only, JVM decides)
System.gc(); // NOT recommended in production`,
        codeLanguage: "java",
        tags: ["GC", "G1GC", "ZGC", "JVM", "Heap"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "jvm-3",
        question: "What is the String Pool (String Intern Pool)?",
        answer:
          "The **String Pool** is a special area in the Java Heap that stores string literals. When you write `String s = \"Hello\"`, Java checks if `\"Hello\"` already exists in the pool; if yes, it reuses that reference. `new String(\"Hello\")` always creates a new object on the Heap, bypassing the pool. You can manually add to the pool using `s.intern()`. This makes `==` comparison for string literals return `true` (same pool reference), but is misleading — always use `.equals()`.",
        code: `String s1 = "Java";          // created in String Pool
String s2 = "Java";          // reuses same pool entry
String s3 = new String("Java"); // new Heap object

System.out.println(s1 == s2);       // true  (same pool ref)
System.out.println(s1 == s3);       // false (different object)
System.out.println(s1.equals(s3));  // true  (same content)

String s4 = s3.intern(); // add to pool or get existing
System.out.println(s1 == s4);       // true  (s4 points to pool)`,
        codeLanguage: "java",
        tags: ["String Pool", "String", "intern", "Heap"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
      {
        id: "jvm-4",
        question: "What is the difference between final, finally, and finalize?",
        answer:
          "`final` is a **keyword**: for variables (constant, can't reassign), methods (can't override), classes (can't extend). `finally` is a **block** in try-catch that always executes regardless of exceptions — used for cleanup (closing resources). `finalize()` is a **method** of `Object` class called by GC before object is collected — deprecated since Java 9, use `try-with-resources` instead.",
        code: `// final
final int MAX = 100;          // constant
final class Immutable {}      // can't extend
class Parent {
    final void show() {}      // can't override
}

// finally - always executes
try {
    int result = 10 / 0;
} catch (ArithmeticException e) {
    System.out.println("Caught: " + e.getMessage());
} finally {
    System.out.println("Always runs!"); // cleanup here
}

// finalize - deprecated, avoid
@Deprecated
protected void finalize() throws Throwable {
    // Called by GC before object deletion - UNRELIABLE
}`,
        codeLanguage: "java",
        tags: ["final", "finally", "finalize", "keyword"],
        difficulty: "easy",
        source: "GeeksForGeeks",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // 3. COLLECTIONS & DATA STRUCTURES
  // ─────────────────────────────────────────────
  {
    id: "collections",
    title: "Collections Framework",
    icon: "📦",
    color: "#10b981",
    description: "HashMap, ArrayList, LinkedList, TreeMap, HashSet, ConcurrentHashMap",
    qnas: [
      {
        id: "coll-1",
        question: "How does HashMap work internally in Java?",
        answer:
          "HashMap uses an **array of linked lists** (buckets). When you call `put(key, value)`, Java computes `key.hashCode()`, applies a hash function, then maps to a bucket index. If two keys hash to the same bucket (**collision**), they're stored as a linked list. In Java 8+, when a bucket has ≥ 8 entries, it converts to a **Red-Black Tree** (O(log n) instead of O(n)). Default capacity is 16, load factor 0.75 — when 75% full, it **rehashes** (doubles capacity).",
        code: `// HashMap internal logic (simplified)
// 1. Compute hash
int hash = key.hashCode() ^ (key.hashCode() >>> 16); // spreading bits

// 2. Find bucket index
int index = hash & (capacity - 1); // faster than hash % capacity

// 3. Handle collision - linked list or tree
// Before Java 8: LinkedList for all collisions
// Java 8+: Red-Black Tree when bucket size >= 8

HashMap<String, Integer> map = new HashMap<>(16, 0.75f);
map.put("name", 1);  // O(1) average
map.get("name");     // O(1) average, O(log n) worst case (tree)

// IMPORTANT: Override both hashCode() AND equals() for custom keys!`,
        codeLanguage: "java",
        tags: ["HashMap", "hashCode", "equals", "Collections", "Red-Black Tree"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "coll-2",
        question: "ArrayList vs LinkedList — when to use which?",
        answer:
          "**ArrayList** uses a dynamic array internally. Get by index is O(1), insert/delete in middle is O(n) (shifting). Best when you have frequent **random access** and few insertions. **LinkedList** uses doubly-linked nodes. Get is O(n), insert/delete at head/tail is O(1). Best when you have frequent **insertions/deletions** at ends. In practice, `ArrayList` is faster for most use cases due to **cache locality** (contiguous memory). `LinkedList` also implements `Deque`, so it's useful as a queue/stack.",
        code: `// ArrayList - backed by array
List<String> arrayList = new ArrayList<>();
arrayList.get(0);     // O(1) - direct index access
arrayList.add("end"); // O(1) amortized (occasional resize)
arrayList.add(0, "x"); // O(n) - shift right

// LinkedList - doubly linked nodes
List<String> linkedList = new LinkedList<>();
linkedList.get(3);     // O(n) - traverse nodes
((LinkedList<String>) linkedList).addFirst("x"); // O(1)
((LinkedList<String>) linkedList).addLast("y");  // O(1)

// LinkedList as Deque (Queue/Stack)
Deque<String> deque = new LinkedList<>();
deque.offerFirst("stack-push");
deque.offerLast("queue-enqueue");`,
        codeLanguage: "java",
        tags: ["ArrayList", "LinkedList", "Collections", "Big O"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
      {
        id: "coll-3",
        question: "What is the difference between HashMap, LinkedHashMap, and TreeMap?",
        answer:
          "**HashMap**: No ordering guarantee, O(1) get/put, allows one null key. **LinkedHashMap**: Maintains **insertion order** (or access order if configured), slightly slower than HashMap. **TreeMap**: Maintains **natural sorted order** of keys (or custom Comparator), O(log n) operations using Red-Black Tree internally. Use HashMap for best performance, LinkedHashMap when iteration order matters (e.g., LRU cache), TreeMap when sorted key order is needed.",
        code: `// HashMap - no order
Map<String, Integer> hashMap = new HashMap<>();
hashMap.put("banana", 2); hashMap.put("apple", 1); hashMap.put("cherry", 3);
// Iteration order: unpredictable

// LinkedHashMap - insertion order
Map<String, Integer> linkedMap = new LinkedHashMap<>();
linkedMap.put("banana", 2); linkedMap.put("apple", 1);
// Iteration: banana, apple (insertion order)

// Access-order LinkedHashMap (for LRU Cache)
Map<String, Integer> lruCache = new LinkedHashMap<>(16, 0.75f, true);

// TreeMap - sorted by key
Map<String, Integer> treeMap = new TreeMap<>();
treeMap.put("banana", 2); treeMap.put("apple", 1); treeMap.put("cherry", 3);
// Iteration: apple, banana, cherry (alphabetical)`,
        codeLanguage: "java",
        tags: ["HashMap", "TreeMap", "LinkedHashMap", "LRU Cache"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // 4. JAVA 8+ FEATURES
  // ─────────────────────────────────────────────
  {
    id: "java8",
    title: "Java 8+ Features",
    icon: "⚡",
    color: "#8b5cf6",
    description: "Lambda, Stream API, Optional, Default Methods, CompletableFuture",
    qnas: [
      {
        id: "j8-1",
        question: "What are Lambda Expressions in Java 8?",
        answer:
          "Lambda expressions are **anonymous functions** that enable functional programming in Java. They implement functional interfaces (interfaces with exactly one abstract method, annotated with `@FunctionalInterface`). Syntax: `(parameters) -> expression` or `(parameters) -> { statements }`. Common functional interfaces: `Predicate<T>`, `Function<T,R>`, `Consumer<T>`, `Supplier<T>`, `BiFunction<T,U,R>`. Method references (`::`) are shorthand for lambdas calling existing methods.",
        code: `// Without lambda (anonymous class)
Runnable r = new Runnable() {
    public void run() { System.out.println("Running"); }
};

// With lambda
Runnable r2 = () -> System.out.println("Running");

// Predicate - takes T, returns boolean
Predicate<String> isEmpty = s -> s.isEmpty();
Predicate<Integer> isEven = n -> n % 2 == 0;

// Function - takes T, returns R
Function<String, Integer> strLen = String::length; // method reference
Function<Integer, Integer> square = x -> x * x;

// Consumer - takes T, returns void
Consumer<String> printer = System.out::println;

// Chaining
Function<String, String> trim = String::trim;
Function<String, String> upper = String::toUpperCase;
Function<String, String> process = trim.andThen(upper);
System.out.println(process.apply("  hello  ")); // "HELLO"`,
        codeLanguage: "java",
        tags: ["Lambda", "Java 8", "Functional Interface", "Method Reference"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
      {
        id: "j8-2",
        question: "Explain the Stream API — what operations are available?",
        answer:
          "Stream API allows **declarative, pipeline-style** processing of collections. Streams are lazy — intermediate operations (filter, map, sorted) don't execute until a terminal operation is called. **Intermediate**: `filter()`, `map()`, `flatMap()`, `sorted()`, `distinct()`, `limit()`, `peek()`. **Terminal**: `collect()`, `forEach()`, `count()`, `reduce()`, `findFirst()`, `anyMatch()`, `toList()`. Streams don't modify the source and can be processed in **parallel** with `.parallelStream()`.",
        code: `List<String> names = Arrays.asList("Alice", "Bob", "Charlie", "Anna", "David");

// Filter + map + collect
List<String> result = names.stream()
    .filter(name -> name.startsWith("A"))     // intermediate
    .map(String::toUpperCase)                  // intermediate
    .sorted()                                  // intermediate
    .collect(Collectors.toList());             // terminal
// Result: ["ALICE", "ANNA"]

// Reduce
int sum = IntStream.rangeClosed(1, 10)
    .reduce(0, Integer::sum); // 55

// FlatMap - flatten nested lists
List<List<Integer>> nested = Arrays.asList(
    Arrays.asList(1, 2), Arrays.asList(3, 4));
List<Integer> flat = nested.stream()
    .flatMap(Collection::stream)
    .collect(Collectors.toList()); // [1, 2, 3, 4]

// GroupBy
Map<Integer, List<String>> byLength = names.stream()
    .collect(Collectors.groupingBy(String::length));

// Parallel stream
long count = names.parallelStream()
    .filter(n -> n.length() > 3).count();`,
        codeLanguage: "java",
        tags: ["Stream API", "Java 8", "filter", "map", "collect", "reduce"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
      {
        id: "j8-3",
        question: "What is Optional and why should you use it?",
        answer:
          "**Optional<T>** is a container that may or may not contain a non-null value. It was introduced to eliminate `NullPointerException` and make null-handling explicit. Instead of returning `null` when a value might not exist, return `Optional`. Key methods: `isPresent()`, `get()`, `orElse()`, `orElseGet()`, `orElseThrow()`, `map()`, `filter()`, `ifPresent()`. Avoid using `Optional` as a field type or in method parameters — use it only as a **return type**.",
        code: `// Old way - NPE prone
User user = userRepository.findById(id); // might be null
String city = user.getAddress().getCity(); // NPE if user or address is null!

// With Optional
Optional<User> optUser = userRepository.findById(id);

// Basic usage
if (optUser.isPresent()) {
    User u = optUser.get();
}

// Better - functional style
String city = optUser
    .map(User::getAddress)
    .map(Address::getCity)
    .orElse("Unknown"); // no NPE!

// orElseGet - lazy evaluation (better performance)
String city2 = optUser
    .map(User::getAddress)
    .map(Address::getCity)
    .orElseGet(() -> "Default City");

// orElseThrow
User u = optUser.orElseThrow(() -> new UserNotFoundException(id));

// ifPresent
optUser.ifPresent(u2 -> System.out.println("Found: " + u2.getName()));`,
        codeLanguage: "java",
        tags: ["Optional", "Java 8", "NullPointerException", "null-safety"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // 5. EXCEPTION HANDLING
  // ─────────────────────────────────────────────
  {
    id: "exceptions",
    title: "Exception Handling",
    icon: "⚠️",
    color: "#ef4444",
    description: "Checked vs Unchecked, Custom Exceptions, try-with-resources",
    qnas: [
      {
        id: "exc-1",
        question: "What is the difference between Checked and Unchecked Exceptions?",
        answer:
          "**Checked exceptions** (subclasses of `Exception` except `RuntimeException`) must be declared in method signature with `throws` or handled with `try-catch` — compiler enforces this. Examples: `IOException`, `SQLException`. **Unchecked exceptions** (subclasses of `RuntimeException`) don't need explicit handling — they represent programming errors. Examples: `NullPointerException`, `ArrayIndexOutOfBoundsException`, `IllegalArgumentException`. `Error` (e.g., `OutOfMemoryError`) is a separate hierarchy representing JVM-level failures.",
        code: `// Checked Exception - must handle or declare
public void readFile(String path) throws IOException { // must declare!
    BufferedReader br = new BufferedReader(new FileReader(path));
}

// Or handle with try-catch
public void readFileSafe(String path) {
    try {
        BufferedReader br = new BufferedReader(new FileReader(path));
    } catch (IOException e) {
        System.err.println("File error: " + e.getMessage());
    }
}

// Unchecked Exception - no forced handling
public int divide(int a, int b) {
    if (b == 0) throw new ArithmeticException("Cannot divide by zero"); // unchecked
    return a / b;
}

// Exception hierarchy:
// Throwable
//   ├── Error           (OutOfMemoryError, StackOverflowError) - don't catch
//   └── Exception
//       ├── IOException (Checked)
//       ├── SQLException (Checked)
//       └── RuntimeException (Unchecked)
//           ├── NullPointerException
//           ├── IllegalArgumentException
//           └── ArrayIndexOutOfBoundsException`,
        codeLanguage: "java",
        tags: ["Exception", "Checked", "Unchecked", "RuntimeException", "IOException"],
        difficulty: "easy",
        source: "GeeksForGeeks",
      },
      {
        id: "exc-2",
        question: "What is try-with-resources? Why is it better than try-finally?",
        answer:
          "**Try-with-resources** (Java 7+) automatically closes resources that implement `AutoCloseable` when the try block exits — whether normally or due to an exception. This eliminates the verbose try-finally pattern and handles the edge case where both the code and `close()` throw exceptions (the resource exception is **suppressed** rather than swallowing the original). Always prefer try-with-resources for `InputStream`, `Connection`, `PreparedStatement`.",
        code: `// Old way - verbose and error-prone
BufferedReader br = null;
try {
    br = new BufferedReader(new FileReader("file.txt"));
    String line = br.readLine();
} catch (IOException e) {
    e.printStackTrace();
} finally {
    if (br != null) { // don't forget null check!
        try { br.close(); } catch (IOException e) { /* suppress */ }
    }
}

// try-with-resources - clean, automatic close
try (BufferedReader br = new BufferedReader(new FileReader("file.txt"));
     PrintWriter pw = new PrintWriter("output.txt")) { // multiple resources
    String line = br.readLine();
    pw.println(line);
} catch (IOException e) {
    e.printStackTrace();
} // br and pw are automatically closed here

// Custom AutoCloseable
class DBConnection implements AutoCloseable {
    public DBConnection() { System.out.println("Connecting..."); }
    @Override
    public void close() { System.out.println("Closing connection"); }
}`,
        codeLanguage: "java",
        tags: ["try-with-resources", "AutoCloseable", "Java 7", "Exception"],
        difficulty: "medium",
        source: "GeeksForGeeks",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // 6. MULTITHREADING & CONCURRENCY
  // ─────────────────────────────────────────────
  {
    id: "concurrency",
    title: "Multithreading & Concurrency",
    icon: "🔄",
    color: "#06b6d4",
    description: "Thread lifecycle, synchronized, volatile, locks, CompletableFuture",
    qnas: [
      {
        id: "thread-1",
        question: "What is a race condition and how do you prevent it?",
        answer:
          "A **race condition** occurs when multiple threads access shared mutable state concurrently and the outcome depends on the unpredictable order of execution. Prevention: use `synchronized` keyword, `ReentrantLock`, atomic classes (`AtomicInteger`), `volatile` for visibility (not atomicity), `ConcurrentHashMap`, or immutable objects. The `synchronized` keyword ensures only one thread can enter a synchronized block at a time.",
        code: `// Race condition example (BAD)
class Counter {
    private int count = 0;
    public void increment() { count++; } // NOT atomic: read-modify-write
}

// Fix 1: synchronized method
class SafeCounter {
    private int count = 0;
    public synchronized void increment() { count++; }
    public synchronized int getCount() { return count; }
}

// Fix 2: AtomicInteger (lock-free, better performance)
class AtomicCounter {
    private AtomicInteger count = new AtomicInteger(0);
    public void increment() { count.incrementAndGet(); }
    public int getCount() { return count.get(); }
}

// Fix 3: ReentrantLock (more flexible)
class LockCounter {
    private int count = 0;
    private final ReentrantLock lock = new ReentrantLock();
    
    public void increment() {
        lock.lock();
        try { count++; }
        finally { lock.unlock(); } // always unlock in finally!
    }
}`,
        codeLanguage: "java",
        tags: ["Race Condition", "synchronized", "AtomicInteger", "ReentrantLock", "Thread"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "thread-2",
        question: "What is the difference between synchronized and volatile?",
        answer:
          "`volatile` guarantees **visibility** — changes to a volatile variable are immediately visible to all threads (no CPU cache caching). However, it does NOT guarantee **atomicity** (e.g., `volatile count++` is still a race condition). `synchronized` guarantees both **visibility AND atomicity** by establishing a happens-before relationship. Use `volatile` for single read/write operations (like a stop flag), and `synchronized`/atomic classes for compound operations.",
        code: `// volatile - visibility only
class StopFlag {
    private volatile boolean running = true; // visible to all threads
    
    public void stop() { running = false; } // atomic write - OK with volatile
    public boolean isRunning() { return running; }
    
    public void task() {
        while (running) { // always reads fresh value from main memory
            // do work
        }
    }
}

// synchronized - visibility + atomicity
class SyncExample {
    private int count = 0;
    
    // synchronized ensures: only one thread at a time + memory visibility
    public synchronized void increment() { count++; }
    
    // Without synchronized, count++ is: READ count → ADD 1 → WRITE count
    // Three steps = NOT atomic = race condition!
}

// volatile int x = 0;
// x++; // Still a race condition! (read-modify-write is not atomic)`,
        codeLanguage: "java",
        tags: ["volatile", "synchronized", "Concurrency", "Thread", "Memory Model"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "thread-3",
        question: "What is a Deadlock and how do you detect/prevent it?",
        answer:
          "**Deadlock** occurs when two or more threads are blocked forever, each waiting for a resource held by the other. Four conditions (Coffman conditions): Mutual Exclusion, Hold-and-Wait, No Preemption, Circular Wait. Prevention strategies: acquire locks in a **consistent order**, use **tryLock()** with timeout, avoid nested locks, or use `java.util.concurrent` utilities. Detection: thread dumps (`jstack`), JConsole, or `ThreadMXBean`.",
        code: `// Deadlock example
Object lock1 = new Object();
Object lock2 = new Object();

Thread t1 = new Thread(() -> {
    synchronized (lock1) {
        Thread.sleep(100); // makes deadlock more likely
        synchronized (lock2) { System.out.println("Thread 1"); }
    }
});

Thread t2 = new Thread(() -> {
    synchronized (lock2) { // t2 holds lock2, wants lock1
        synchronized (lock1) { System.out.println("Thread 2"); }
    }
});

// FIX: always acquire in same order
Thread t1Fixed = new Thread(() -> {
    synchronized (lock1) {
        synchronized (lock2) { System.out.println("Thread 1 - Fixed"); }
    }
});
Thread t2Fixed = new Thread(() -> {
    synchronized (lock1) { // same order as t1!
        synchronized (lock2) { System.out.println("Thread 2 - Fixed"); }
    }
});

// FIX 2: tryLock with timeout
ReentrantLock l1 = new ReentrantLock();
if (l1.tryLock(100, TimeUnit.MILLISECONDS)) {
    try { /* work */ } finally { l1.unlock(); }
}`,
        codeLanguage: "java",
        tags: ["Deadlock", "synchronized", "ReentrantLock", "tryLock", "Thread"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // 7. SPRING BOOT
  // ─────────────────────────────────────────────
  {
    id: "spring-boot",
    title: "Spring Boot",
    icon: "🌱",
    color: "#10b981",
    description: "IoC, DI, Auto-configuration, Spring Security, Spring Data JPA",
    qnas: [
      {
        id: "sb-1",
        question: "What is the difference between @Component, @Service, @Repository, and @Controller?",
        answer:
          "All four are **specializations of @Component** — Spring detects them all via component scanning. The difference is **semantic purpose**: `@Component` is generic; `@Service` marks business logic; `@Repository` marks data access layer (also enables PersistenceException translation); `@Controller` marks MVC controllers (returns view names); `@RestController` = `@Controller` + `@ResponseBody` (returns JSON/XML directly).",
        code: `// @Component - generic bean
@Component
public class EmailValidator {
    public boolean isValid(String email) { return email.contains("@"); }
}

// @Service - business logic layer
@Service
public class UserService {
    @Autowired
    private UserRepository userRepo; // injected automatically
    
    public User createUser(UserRequest req) {
        // business logic here
        return userRepo.save(new User(req));
    }
}

// @Repository - data access layer
@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email); // Spring generates SQL
}

// @Controller - returns view
@Controller
public class HomeController {
    @GetMapping("/") 
    public String home(Model model) { return "home"; } // returns view name
}

// @RestController - returns JSON
@RestController
@RequestMapping("/api/users")
public class UserController {
    @GetMapping("/{id}")
    public ResponseEntity<User> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(userService.findById(id));
    }
}`,
        codeLanguage: "java",
        tags: ["Spring Boot", "@Component", "@Service", "@Repository", "@Controller"],
        difficulty: "easy",
        source: "GeeksForGeeks",
      },
      {
        id: "sb-2",
        question: "How does Spring Security JWT authentication work?",
        answer:
          "JWT (JSON Web Token) authentication flow: (1) Client POSTs credentials to `/auth/login`; (2) Server validates and returns a signed JWT token; (3) Client includes `Authorization: Bearer <token>` in subsequent requests; (4) A `JwtAuthenticationFilter` intercepts each request, validates the token signature and expiration, extracts the user principal, and sets it in `SecurityContextHolder`. Spring Security then applies authorization rules. Tokens are **stateless** — no server-side session.",
        code: `// 1. JWT Filter - validates token on every request
@Component
public class JwtAuthFilter extends OncePerRequestFilter {
    @Autowired JwtService jwtService;
    @Autowired UserDetailsService userDetailsService;
    
    @Override
    protected void doFilterInternal(HttpServletRequest req, 
            HttpServletResponse res, FilterChain chain) throws... {
        
        String authHeader = req.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            chain.doFilter(req, res); return;
        }
        
        String jwt = authHeader.substring(7);
        String username = jwtService.extractUsername(jwt);
        
        if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            UserDetails userDetails = userDetailsService.loadUserByUsername(username);
            if (jwtService.isTokenValid(jwt, userDetails)) {
                UsernamePasswordAuthenticationToken authToken = 
                    new UsernamePasswordAuthenticationToken(
                        userDetails, null, userDetails.getAuthorities());
                SecurityContextHolder.getContext().setAuthentication(authToken);
            }
        }
        chain.doFilter(req, res);
    }
}

// 2. Security Config
@Configuration @EnableWebSecurity
public class SecurityConfig {
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/auth/**").permitAll()
                .anyRequest().authenticated())
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }
}`,
        codeLanguage: "java",
        tags: ["Spring Security", "JWT", "Authentication", "Spring Boot"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "sb-3",
        question: "What is @Transactional and how does it work?",
        answer:
          "**@Transactional** is a Spring AOP-based annotation that wraps method calls in a database transaction. If the method completes normally, the transaction **commits**. If a `RuntimeException` (or configured exception) is thrown, it **rolls back**. By default, it only rolls back for unchecked exceptions. Key attributes: `propagation` (REQUIRED, REQUIRES_NEW, NESTED), `isolation` (READ_COMMITTED, SERIALIZABLE), `readOnly`, `rollbackFor`. Note: `@Transactional` only works on **public** methods and when called from **outside** the bean (Spring proxy limitation).",
        code: `@Service
public class OrderService {
    
    @Autowired OrderRepository orderRepo;
    @Autowired PaymentService paymentService;
    
    // REQUIRED (default): use existing transaction or create new
    @Transactional
    public Order createOrder(OrderRequest req) {
        Order order = orderRepo.save(new Order(req)); // saved in transaction
        paymentService.processPayment(order);         // same transaction
        // If paymentService throws RuntimeException → BOTH rollback!
        return order;
    }
    
    // REQUIRES_NEW: always new transaction (independent of outer)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logActivity(String action) {
        // This commits/rollbacks independently from outer transaction
        activityRepo.save(new ActivityLog(action));
    }
    
    // Read-only hint (optimization for SELECT queries)
    @Transactional(readOnly = true)
    public List<Order> getAllOrders() {
        return orderRepo.findAll(); // Hibernate skips dirty checking
    }
    
    // Rollback for checked exception too
    @Transactional(rollbackFor = Exception.class)
    public void riskyOperation() throws Exception {
        // Will rollback even for checked exceptions
    }
}`,
        codeLanguage: "java",
        tags: ["@Transactional", "Spring Boot", "AOP", "Database", "Propagation"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // 8. MICROSERVICES
  // ─────────────────────────────────────────────
  {
    id: "microservices",
    title: "Microservices",
    icon: "🔗",
    color: "#f59e0b",
    description: "Circuit Breaker, Saga Pattern, Service Discovery, API Gateway, CAP Theorem",
    qnas: [
      {
        id: "ms-1",
        question: "What is the Circuit Breaker pattern and how does Resilience4j implement it?",
        answer:
          "The **Circuit Breaker** pattern prevents cascading failures. It wraps remote calls and monitors for failures. Three states: **CLOSED** (normal, requests pass through), **OPEN** (failure threshold exceeded, requests fail fast without calling service), **HALF-OPEN** (testing recovery with limited requests). Resilience4j is a lightweight library that implements this pattern. When open, it returns a fallback response immediately, protecting the failing service from thundering herd.",
        code: `// Resilience4j Circuit Breaker with Spring Boot
@RestController
public class OrderController {
    @Autowired OrderService orderService;
    
    @GetMapping("/orders/{id}")
    @CircuitBreaker(name = "orderService", fallbackMethod = "getOrderFallback")
    @TimeLimiter(name = "orderService")
    @Retry(name = "orderService")
    public CompletableFuture<Order> getOrder(@PathVariable Long id) {
        return CompletableFuture.supplyAsync(() -> orderService.getOrder(id));
    }
    
    // Fallback method - same signature + Throwable parameter
    public CompletableFuture<Order> getOrderFallback(Long id, Throwable t) {
        log.warn("Circuit open for order {}: {}", id, t.getMessage());
        return CompletableFuture.completedFuture(Order.defaultOrder(id));
    }
}

// application.yml configuration
// resilience4j:
//   circuitbreaker:
//     instances:
//       orderService:
//         sliding-window-size: 10         # last 10 calls
//         failure-rate-threshold: 50      # 50% failures → OPEN
//         wait-duration-in-open-state: 5s # wait 5s before HALF-OPEN
//         permitted-calls-in-half-open: 3 # test with 3 calls`,
        codeLanguage: "java",
        tags: ["Circuit Breaker", "Resilience4j", "Microservices", "Fallback"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "ms-2",
        question: "What is the Saga Pattern for distributed transactions?",
        answer:
          "**Saga** is a pattern for managing distributed transactions across microservices. Instead of a single ACID transaction, a saga is a sequence of local transactions — each publishes events/messages to trigger the next step. Two types: **Choreography** (each service reacts to events autonomously — no central coordinator, more decoupled) and **Orchestration** (a central orchestrator directs each service — easier to understand and debug). On failure, compensating transactions roll back completed steps.",
        code: `// Choreography-based Saga (Event-driven)
// OrderService
@Service
public class OrderService {
    @Transactional
    public void createOrder(Order order) {
        order.setStatus("PENDING");
        orderRepo.save(order);
        // Publish event to trigger next saga step
        eventBus.publish(new OrderCreatedEvent(order.getId()));
    }
    
    // Listen for payment failure → compensate
    @EventListener
    public void onPaymentFailed(PaymentFailedEvent event) {
        orderRepo.updateStatus(event.getOrderId(), "CANCELLED"); // compensation
    }
}

// PaymentService - reacts to OrderCreated event
@Service
public class PaymentService {
    @EventListener
    public void onOrderCreated(OrderCreatedEvent event) {
        try {
            processPayment(event.getOrderId());
            eventBus.publish(new PaymentSuccessEvent(event.getOrderId()));
        } catch (InsufficientFundsException e) {
            eventBus.publish(new PaymentFailedEvent(event.getOrderId()));
        }
    }
}

// Saga steps:
// 1. Order Created → 2. Payment Processed → 3. Inventory Reserved → 4. Done
// On failure at step 3: Refund Payment → Cancel Order (compensating transactions)`,
        codeLanguage: "java",
        tags: ["Saga Pattern", "Distributed Transaction", "Microservices", "Choreography", "Kafka"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "ms-3",
        question: "Explain CAP Theorem and how it applies to system design.",
        answer:
          "**CAP Theorem** states a distributed system can only guarantee 2 out of 3: **Consistency** (all nodes see the same data at the same time), **Availability** (every request gets a response), **Partition Tolerance** (system continues despite network partitions). Since network partitions are inevitable, you must choose between **CP** (consistent but may be unavailable during partition — e.g., Zookeeper, HBase) or **AP** (available but may return stale data — e.g., Cassandra, DynamoDB, Eureka). Most modern systems choose AP with **eventual consistency**.",
        code: `// CP System example: Zookeeper for leader election
// - If partition occurs, minority nodes refuse writes (consistent, not available)

// AP System example: Cassandra / DynamoDB
// - All nodes accept writes, may return stale reads
// - Eventually consistent (data propagates over time)

// Practical choices:
// User sessions/cart → AP (better availability)
// Bank balances → CP (must be consistent)
// Product catalog → AP (stale data OK)
// Distributed locks → CP (strong consistency required)

// Eventual Consistency example
// 1. User A writes "price = $100" to Node 1
// 2. User B reads "price = $90" from Node 2 (not yet propagated)
// 3. Eventually both nodes converge to "$100"

// Pattern: Read Repair, Anti-Entropy, Hinted Handoff (Cassandra strategies)

// BASE vs ACID:
// ACID: Atomicity, Consistency, Isolation, Durability (SQL databases)
// BASE: Basically Available, Soft state, Eventual consistency (NoSQL)`,
        codeLanguage: "java",
        tags: ["CAP Theorem", "System Design", "Consistency", "Availability", "Microservices"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // 9. SYSTEM DESIGN
  // ─────────────────────────────────────────────
  {
    id: "system-design",
    title: "System Design",
    icon: "🏗️",
    color: "#ec4899",
    description: "Caching, Load Balancing, Database Scaling, Message Queues",
    qnas: [
      {
        id: "sd-1",
        question: "How would you design a caching strategy for a high-traffic Java service?",
        answer:
          "Multi-level caching strategy: **L1 - Local/In-process cache** (Caffeine, Guava Cache — fastest, no network, limited size), **L2 - Distributed cache** (Redis, Memcached — shared across instances, millisecond latency), **L3 - Database**. Cache invalidation strategies: **TTL** (expire after time), **Write-through** (update cache on write), **Write-behind** (async DB write), **Cache-aside** (app checks cache, loads on miss). Avoid **Cache Stampede** using probabilistic early expiry or locking.",
        code: `// Spring Boot Redis + Caffeine Multi-level Cache
@Configuration
@EnableCaching
public class CacheConfig {
    
    @Bean
    public CacheManager cacheManager(RedisConnectionFactory redis) {
        // L1: Caffeine local cache
        CaffeineCacheManager caffeine = new CaffeineCacheManager();
        caffeine.setCaffeine(Caffeine.newBuilder()
            .expireAfterWrite(1, TimeUnit.MINUTES)
            .maximumSize(1000));
        
        // L2: Redis distributed cache  
        RedisCacheManager redisCache = RedisCacheManager.builder(redis)
            .cacheDefaults(RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(10)))
            .build();
        
        return new CompositeCacheManager(caffeine, redisCache);
    }
}

// Cache-aside pattern in service
@Service
public class ProductService {
    @Cacheable(value = "products", key = "#id", unless = "#result == null")
    public Product getProduct(Long id) {
        return productRepo.findById(id).orElse(null); // loads on cache miss
    }
    
    @CacheEvict(value = "products", key = "#product.id")
    public Product updateProduct(Product product) {
        return productRepo.save(product); // evict on update
    }
    
    @CachePut(value = "products", key = "#result.id")
    public Product createProduct(Product product) {
        return productRepo.save(product); // update cache on create
    }
}`,
        codeLanguage: "java",
        tags: ["Redis", "Caching", "Caffeine", "System Design", "Performance"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
      {
        id: "sd-2",
        question: "How does Kafka work and when to use it over RabbitMQ?",
        answer:
          "**Kafka** is a distributed log — messages are persisted to disk and consumers control their offset (can replay). Best for **event streaming**, high throughput (millions/sec), audit logs, replayable events, and stream processing. **RabbitMQ** is a traditional message broker — messages are deleted once consumed, supports complex routing (topic/fanout/direct exchanges). Best for **task queues**, reliable delivery, complex routing patterns, and RPC. Key Kafka concepts: topic (stream name), partition (ordering unit), consumer group (parallel consumption), offset (position in log).",
        code: `// Kafka Producer (Spring Kafka)
@Service
public class OrderEventProducer {
    @Autowired KafkaTemplate<String, OrderEvent> kafkaTemplate;
    
    public void publishOrderCreated(Order order) {
        OrderEvent event = new OrderEvent(order.getId(), "CREATED", order);
        kafkaTemplate.send("orders", order.getId().toString(), event)
            .addCallback(
                result -> log.info("Sent to partition {}", 
                    result.getRecordMetadata().partition()),
                failure -> log.error("Failed to send", failure)
            );
    }
}

// Kafka Consumer
@Component
public class OrderEventConsumer {
    
    @KafkaListener(
        topics = "orders",
        groupId = "payment-service",      // consumer group
        concurrency = "3"                 // 3 parallel consumers
    )
    public void handleOrderEvent(
            @Payload OrderEvent event,
            @Header(KafkaHeaders.RECEIVED_PARTITION) int partition,
            @Header(KafkaHeaders.OFFSET) long offset,
            Acknowledgment ack) {         // manual commit
        
        try {
            processOrder(event);
            ack.acknowledge(); // commit offset only on success
        } catch (Exception e) {
            // Don't ack → message will be reprocessed
            log.error("Processing failed for offset {}", offset, e);
        }
    }
}

// Kafka vs RabbitMQ decision:
// Kafka: event streaming, audit log, replay, high throughput
// RabbitMQ: task queue, complex routing, low latency, RPC patterns`,
        codeLanguage: "java",
        tags: ["Kafka", "RabbitMQ", "Message Queue", "Event Streaming", "Spring Kafka"],
        difficulty: "hard",
        source: "GeeksForGeeks",
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────
// MERGED KNOWLEDGE BASE (base + extended Q&A + new topics)
// ─────────────────────────────────────────────────────────
const EXTRA_BY_TOPIC: Record<string, QnA[]> = {};
for (const extra of [EXTRA_QNAS_1, EXTRA_QNAS_2]) {
  for (const [topicId, qnas] of Object.entries(extra)) {
    EXTRA_BY_TOPIC[topicId] = [...(EXTRA_BY_TOPIC[topicId] ?? []), ...qnas];
  }
}

export const KNOWLEDGE_BASE: KnowledgeTopic[] = [
  ...BASE_TOPICS.map((t) => ({
    ...t,
    qnas: [...t.qnas, ...(EXTRA_BY_TOPIC[t.id] ?? [])],
  })),
  ...NEW_TOPICS,
  JAVA_MODERN_TOPIC,
  SPRING_TRANSACTIONAL_TOPIC,
  JAVA_EXCEPTION_TOPIC,
  JAVA_MEMORY_TOPIC,
  SPRING_SECURITY_TOPIC,
  JVM_TUNING_TOPIC,
  ALGO_FUNDAMENTALS_TOPIC,
  ALGO_ADVANCED_TOPIC,
  ALGO_EXPERT_TOPIC,
  ALGO_MASTERY_TOPIC,
  DB_SQL_TOPIC,
  DB_INTERNALS_TOPIC,
  DS_ARRAYLIST_TOPIC,
  DS_LINKEDLIST_TOPIC,
  DS_TREE_TOPIC,
  DS_CIRCULAR_DEQUE_TOPIC,
  DS_AVL_TREE_TOPIC,
  DS_TRIE_HEAP_TOPIC,
  DS_GRAPH_TOPIC,
  DS_STACK_QUEUE_TOPIC,
  DS_HASHMAP_SEGMENT_TOPIC,
];

// ─────────────────────────────────────────────────────────
// SEARCH HELPER
// ─────────────────────────────────────────────────────────
export function searchKnowledge(query: string): QnA[] {
  const q = query.toLowerCase();
  const results: QnA[] = [];
  for (const topic of KNOWLEDGE_BASE) {
    for (const qna of topic.qnas) {
      if (
        qna.question.toLowerCase().includes(q) ||
        qna.answer.toLowerCase().includes(q) ||
        qna.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        results.push(qna);
      }
    }
  }
  return results;
}
