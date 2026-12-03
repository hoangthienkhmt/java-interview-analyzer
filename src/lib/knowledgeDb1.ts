// ============================================================
// DATABASE — PART 1
// SQL Mastery (joins, window functions, normalization, JDBC,
// query tuning) + Database Internals (MVCC, B+Tree/LSM, CAP,
// connection pool, partitioning/sharding, migrations)
// Complements the existing "database" topic (ACID, N+1, index,
// JPA relations, pagination) in knowledgeExtra2.ts
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

// ─────────────────────────────────────────────────────────────
// SQL MASTERY
// ─────────────────────────────────────────────────────────────
export const DB_SQL_TOPIC: KnowledgeTopic = {
  id: "sql",
  title: "SQL Mastery",
  icon: "📊",
  color: "#6366f1",
  description: "JOIN, NULL, Window Functions, CTE, Normalization, JDBC, SQL Injection, EXPLAIN, câu SQL phỏng vấn kinh điển",
  qnas: [
    // ───────────────────────── JOIN / NULL ─────────────────────────
    {
      id: "sql-1",
      question: "Explain the SQL JOIN types, the logical order of query execution, and the classic NULL pitfalls.",
      answer:
        "**INNER JOIN** keeps only matching rows; **LEFT JOIN** keeps every left row (right columns are NULL when there is no match); **RIGHT JOIN** is the mirror; **FULL OUTER JOIN** keeps both sides (not available in MySQL); **CROSS JOIN** is the Cartesian product (n × m rows); **SELF JOIN** joins a table with itself (employee → manager). **Logical execution order**: `FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT`. That is why a SELECT alias can't be used in `WHERE`, and why `WHERE` filters **rows before** aggregation while `HAVING` filters **groups after** it. **NULL pitfalls**: `NULL = NULL` is UNKNOWN, not true (use `IS NULL`); `x NOT IN (subquery)` returns **no rows at all** if the subquery yields a single NULL — use `NOT EXISTS`; `COUNT(*)` counts rows but `COUNT(col)` skips NULLs; a `WHERE` condition on the **right** table silently turns a LEFT JOIN into an INNER JOIN — move it into the `ON` clause.",
      code: `-- Anti-join: customers with NO orders (NOT EXISTS is NULL-safe)
SELECT c.id, c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- Same result with LEFT JOIN ... IS NULL
SELECT c.id, c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;

-- TRAP: returns EMPTY if any orders.customer_id is NULL
SELECT * FROM customers
WHERE id NOT IN (SELECT customer_id FROM orders);

-- TRAP: WHERE on the right table kills the LEFT JOIN semantics
SELECT c.name, o.total
FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'PAID';                       -- customers without orders vanish!

-- FIX: filter inside ON to keep customers that have no PAID order
SELECT c.name, o.total
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'PAID';

-- WHERE vs HAVING
SELECT department_id, AVG(salary) AS avg_salary
FROM employees
WHERE active = TRUE                            -- row filter (before GROUP BY)
GROUP BY department_id
HAVING AVG(salary) > 2000;                     -- group filter (after GROUP BY)

-- Self join: employee and manager
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;`,
      codeLanguage: "sql",
      tags: ["SQL", "JOIN", "LEFT JOIN", "NULL", "NOT IN", "NOT EXISTS", "HAVING", "Execution Order"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Window functions / CTE ─────────────────────────
    {
      id: "sql-2",
      question: "What are SQL window functions and CTEs? How do you get the top N rows per group?",
      answer:
        "A **window function** computes a value over a set of rows related to the current row **without collapsing them** (unlike `GROUP BY`): `fn() OVER (PARTITION BY ... ORDER BY ... [ROWS BETWEEN ...])`. **Ranking**: `ROW_NUMBER` (always unique: 1,2,3), `RANK` (ties share a rank, leaves gaps: 1,1,3), `DENSE_RANK` (no gaps: 1,1,2), `NTILE(n)` (buckets). **Navigation**: `LAG/LEAD` (previous/next row), `FIRST_VALUE/LAST_VALUE`. **Aggregates over a window**: running total `SUM(x) OVER (ORDER BY d)`, moving average with a frame. Window functions are evaluated after `WHERE/GROUP BY`, so you **cannot filter on them in WHERE** — wrap in a subquery/CTE and filter outside (this is the standard **top-N per group** answer). A **CTE** (`WITH name AS (...)`) names a sub-query for readability and reuse; a **recursive CTE** traverses hierarchies (org chart, category tree, graph). Since PostgreSQL 12 non-recursive CTEs are inlined by the optimizer unless marked `MATERIALIZED`.",
      code: `-- Top 3 highest-paid employees PER department
WITH ranked AS (
    SELECT e.*,
           DENSE_RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS rnk
    FROM employees e
)
SELECT * FROM ranked WHERE rnk <= 3;

-- RANK vs DENSE_RANK vs ROW_NUMBER on salaries 300, 300, 200
-- ROW_NUMBER: 1, 2, 3   RANK: 1, 1, 3   DENSE_RANK: 1, 1, 2

-- Running total and month-over-month change
SELECT month,
       revenue,
       SUM(revenue) OVER (ORDER BY month)                      AS running_total,
       revenue - LAG(revenue) OVER (ORDER BY month)            AS mom_change
FROM monthly_revenue;

-- 7-day moving average (frame clause)
SELECT day, AVG(visits) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS avg_7d
FROM daily_visits;

-- Recursive CTE: all subordinates of manager 1 (org chart)
WITH RECURSIVE tree AS (
    SELECT id, name, manager_id, 1 AS depth
    FROM employees WHERE id = 1
    UNION ALL
    SELECT e.id, e.name, e.manager_id, t.depth + 1
    FROM employees e
    JOIN tree t ON e.manager_id = t.id
)
SELECT * FROM tree ORDER BY depth;`,
      codeLanguage: "sql",
      tags: ["Window Function", "ROW_NUMBER", "RANK", "DENSE_RANK", "LAG", "CTE", "Recursive CTE", "Top N per group"],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────────── Normalization ─────────────────────────
    {
      id: "sql-3",
      question: "Explain database normalization (1NF, 2NF, 3NF, BCNF), keys, and when denormalization is justified.",
      answer:
        "Normalization removes redundancy and update anomalies (insert/update/delete). **1NF**: atomic values, no repeating groups/arrays in a column. **2NF**: 1NF + no **partial dependency** — every non-key column depends on the **whole** composite key. **3NF**: 2NF + no **transitive dependency** — non-key columns depend only on the key, not on other non-key columns (`order.customer_city` depends on `customer_id`, so move it out). **BCNF**: every determinant must be a candidate key (a stricter 3NF). Mnemonic: *every non-key attribute must depend on the key, the whole key, and nothing but the key*. **Keys**: primary, candidate, foreign, **surrogate** (identity/UUID) vs **natural** (email, ISBN). Many-to-many needs a **junction table**. Use `DECIMAL`/`NUMERIC` for money (never float). Prefer sequential keys (`BIGINT` identity, UUIDv7/ULID) over random UUIDv4 as clustered PKs — random keys cause B-tree page splits. **Denormalize deliberately** for read-heavy paths: pre-computed counters, reporting tables, or **snapshots** that must not change later (the product price at order time, not a FK to the current price) — and keep the copies in sync via the application, triggers or events.",
      code: `-- BAD: repeating groups + transitive dependency (violates 1NF / 3NF)
-- orders(id, customer_id, customer_city, items = 'pen,book,bag', ...)

-- GOOD: normalized schema
CREATE TABLE customers (
    id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email   VARCHAR(255) NOT NULL UNIQUE,
    city    VARCHAR(100)
);

CREATE TABLE orders (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    status      VARCHAR(20) NOT NULL CHECK (status IN ('NEW','PAID','SHIPPED','CANCELLED')),
    created_at  TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
    order_id    BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id  BIGINT NOT NULL REFERENCES products(id),
    quantity    INT NOT NULL CHECK (quantity > 0),
    unit_price  NUMERIC(12,2) NOT NULL,         -- intentional denormalized SNAPSHOT of price
    PRIMARY KEY (order_id, product_id)          -- composite key = junction table
);

-- Many-to-many: students <-> courses
CREATE TABLE enrollments (
    student_id BIGINT REFERENCES students(id),
    course_id  BIGINT REFERENCES courses(id),
    PRIMARY KEY (student_id, course_id)
);`,
      codeLanguage: "sql",
      tags: ["Normalization", "1NF", "2NF", "3NF", "BCNF", "Primary Key", "Foreign Key", "Denormalization", "Schema Design"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── JDBC / SQL injection ─────────────────────────
    {
      id: "sql-4",
      question: "How does SQL injection work and how do you prevent it in Java? Show correct JDBC usage (PreparedStatement, batching, manual transactions).",
      answer:
        "**SQL injection** happens when user input is concatenated into SQL, so the input changes the query structure (`' OR '1'='1`, `'; DROP TABLE users; --`). **Fix: parameterized queries** — `PreparedStatement` sends the SQL template and the values separately, so values can never be parsed as SQL (it is also pre-compiled/cached by the driver and DB). Same rule in frameworks: JPA named params (`:email`), Spring `JdbcTemplate` `?` placeholders, `@Query` with `@Param`. **Never** build SQL with `+` or `String.format` — not in `@Query(nativeQuery=true)` either. **What can't be parameterized**: table/column names and `ORDER BY` direction → validate against a **whitelist** (enum/Map). Also escape `%` and `_` for `LIKE`, give the app DB user **least privilege**, and never show raw SQL errors to clients. **JDBC best practices**: use **try-with-resources** for `Connection/PreparedStatement/ResultSet`; take connections from a **pool** (HikariCP), not `DriverManager`; for bulk writes use `addBatch()/executeBatch()` (MySQL needs `rewriteBatchedStatements=true`); for multi-statement atomicity turn off auto-commit, then `commit()` / `rollback()` in `catch`.",
      code: `// VULNERABLE - string concatenation
String sql = "SELECT * FROM users WHERE email = '" + email + "'";
// email = "x' OR '1'='1"  -> returns every user

// SAFE - PreparedStatement + try-with-resources
String sql2 = "SELECT id, name FROM users WHERE email = ? AND active = ?";
try (Connection con = dataSource.getConnection();
     PreparedStatement ps = con.prepareStatement(sql2)) {
    ps.setString(1, email);
    ps.setBoolean(2, true);
    try (ResultSet rs = ps.executeQuery()) {
        while (rs.next()) {
            System.out.println(rs.getLong("id") + " " + rs.getString("name"));
        }
    }
}

// Identifiers cannot be bound - whitelist them
private static final Map<String, String> SORTABLE = Map.of(
    "name", "name", "created", "created_at", "price", "price");

String orderBy = SORTABLE.getOrDefault(userSort, "created_at");   // never raw input
String sql3 = "SELECT * FROM products ORDER BY " + orderBy + " DESC LIMIT ?";

// Batch insert inside ONE transaction
try (Connection con = dataSource.getConnection()) {
    con.setAutoCommit(false);
    try (PreparedStatement ps = con.prepareStatement(
            "INSERT INTO logs(level, message) VALUES (?, ?)")) {
        for (LogEntry e : entries) {
            ps.setString(1, e.level());
            ps.setString(2, e.message());
            ps.addBatch();
        }
        ps.executeBatch();
        con.commit();
    } catch (SQLException ex) {
        con.rollback();                 // all-or-nothing
        throw ex;
    }
}

// Spring: JdbcTemplate (placeholders) and JPA (named parameters)
jdbcTemplate.query("SELECT * FROM users WHERE email = ?", userMapper, email);

@Query("select u from User u where u.email = :email")
Optional<User> findByEmail(@Param("email") String email);`,
      codeLanguage: "java",
      tags: ["SQL Injection", "PreparedStatement", "JDBC", "Security", "Batch", "Transaction", "OWASP"],
      difficulty: "medium",
      source: "Baeldung",
    },

    // ───────────────────────── Query tuning ─────────────────────────
    {
      id: "sql-5",
      question: "How do you diagnose and optimize a slow SQL query? How do you read EXPLAIN and what are join algorithms and SARGable predicates?",
      answer:
        "**Workflow**: find the slow query (slow-query log, `pg_stat_statements`, APM) → `EXPLAIN (ANALYZE, BUFFERS)` → fix the biggest cost → measure again. **Reading the plan**: Seq/Full Scan vs **Index Scan** vs **Index-Only Scan** vs Bitmap scan; compare **estimated vs actual rows** — a big gap means stale statistics (`ANALYZE`) or correlated columns. **Join algorithms**: **Nested Loop** (great for small outer set + indexed inner), **Hash Join** (build hash table on the smaller side, good for large unsorted equi-joins), **Merge Join** (both inputs sorted). **SARGable** (Search-ARGument-able) predicates let the engine use an index: `WHERE created_at >= '2025-01-01'` ✔, but `WHERE YEAR(created_at) = 2025` ✘, `WHERE col + 1 = 10` ✘, `LIKE '%abc'` ✘, implicit type conversion (`varchar_col = 123`) ✘, `OR` across different columns can prevent index use. **Other wins**: select only needed columns (enables covering/index-only scans), avoid `SELECT *`, add composite/covering indexes matching `WHERE` + `ORDER BY`, avoid N+1 round-trips (batch/JOIN), use keyset pagination for deep pages, `EXISTS` instead of `COUNT(*) > 0`, batch writes, and cache hot results. Don't add indexes blindly — each one slows `INSERT/UPDATE/DELETE`.",
      code: `-- Always start with the real plan
EXPLAIN (ANALYZE, BUFFERS)
SELECT o.id, o.total
FROM orders o
WHERE o.customer_id = 42 AND o.status = 'PAID'
ORDER BY o.created_at DESC
LIMIT 20;
-- Look for: Seq Scan on a big table, "Rows Removed by Filter" huge,
-- Sort spilling to disk, estimated rows << actual rows.

-- NOT SARGable -> full scan (function wraps the indexed column)
SELECT * FROM orders WHERE DATE(created_at) = '2025-06-01';
-- SARGable rewrite -> range scan on index(created_at)
SELECT * FROM orders
WHERE created_at >= '2025-06-01' AND created_at < '2025-06-02';

-- Type mismatch defeats the index (phone is VARCHAR)
SELECT * FROM users WHERE phone = 0901234567;      -- implicit cast on column
SELECT * FROM users WHERE phone = '0901234567';    -- index usable

-- Index shaped for the query: equality columns first, then ORDER BY column
CREATE INDEX idx_orders_cust_status_created
    ON orders (customer_id, status, created_at DESC);

-- Cheap existence check instead of COUNT(*)
SELECT EXISTS (SELECT 1 FROM orders WHERE customer_id = 42 AND status = 'NEW');

-- Refresh planner statistics after bulk loads
ANALYZE orders;

-- MySQL equivalent: EXPLAIN ANALYZE ... / EXPLAIN FORMAT=TREE ...`,
      codeLanguage: "sql",
      tags: ["EXPLAIN", "Query Optimization", "SARGable", "Hash Join", "Nested Loop", "Statistics", "Performance"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Classic interview queries ─────────────────────────
    {
      id: "sql-6",
      question: "Solve the classic SQL interview problems: Nth highest salary, find and delete duplicates, running total, consecutive days (gaps and islands), conditional aggregation (pivot).",
      answer:
        "**Nth highest salary**: `DENSE_RANK() OVER (ORDER BY salary DESC)` then filter `= N` (works with ties; `LIMIT 1 OFFSET N-1` on `SELECT DISTINCT salary` is the simple alternative). **Find duplicates**: `GROUP BY key HAVING COUNT(*) > 1`. **Delete duplicates keeping one**: number rows per key with `ROW_NUMBER() OVER (PARTITION BY key ORDER BY id)` and delete `rn > 1` (or `DELETE a FROM t a JOIN t b ON ... a.id > b.id` in MySQL). **Running total**: `SUM() OVER (ORDER BY ...)`. **Consecutive days / gaps-and-islands**: for sorted unique days, `day - ROW_NUMBER()` is **constant within a consecutive streak** — group by that difference. **Pivot** without vendor syntax: `SUM(CASE WHEN ... THEN x ELSE 0 END)` per column. **Second-highest without window functions**: `MAX(salary) WHERE salary < (SELECT MAX(salary) ...)`. **Employees earning more than their manager**: self-join. Always clarify ties, NULLs and empty results (return `NULL` instead of no row when the Nth value doesn't exist).",
      code: `-- 1. Nth highest salary (N = 2) - tie-safe, returns NULL if absent
SELECT (
    SELECT DISTINCT salary
    FROM employees
    ORDER BY salary DESC
    LIMIT 1 OFFSET 1
) AS second_highest;

-- 2. Duplicate emails
SELECT email, COUNT(*) AS cnt
FROM users
GROUP BY email
HAVING COUNT(*) > 1;

-- 3. Delete duplicates, keep the smallest id
DELETE FROM users
WHERE id IN (
    SELECT id FROM (
        SELECT id,
               ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
        FROM users
    ) t
    WHERE t.rn > 1
);

-- 4. Employees earning more than their manager
SELECT e.name
FROM employees e
JOIN employees m ON e.manager_id = m.id
WHERE e.salary > m.salary;

-- 5. Gaps and islands: longest login streak per user (Postgres syntax)
SELECT user_id, MIN(day) AS streak_start, MAX(day) AS streak_end, COUNT(*) AS days
FROM (
    SELECT user_id, day,
           day - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY day))::int AS grp
    FROM (SELECT DISTINCT user_id, day FROM logins) d
) x
GROUP BY user_id, grp
ORDER BY days DESC;

-- 6. Pivot with conditional aggregation
SELECT product_id,
       SUM(CASE WHEN EXTRACT(MONTH FROM sold_at) = 1 THEN amount ELSE 0 END) AS jan,
       SUM(CASE WHEN EXTRACT(MONTH FROM sold_at) = 2 THEN amount ELSE 0 END) AS feb
FROM sales
GROUP BY product_id;

-- 7. Departments with the highest average salary
SELECT department_id
FROM employees
GROUP BY department_id
ORDER BY AVG(salary) DESC
LIMIT 1;`,
      codeLanguage: "sql",
      tags: ["SQL Interview", "Nth Highest Salary", "Duplicates", "Gaps and Islands", "Pivot", "Self Join", "LeetCode"],
      difficulty: "medium",
      source: "LeetCode",
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// DATABASE INTERNALS & DISTRIBUTED DATA
// ─────────────────────────────────────────────────────────────
export const DB_INTERNALS_TOPIC: KnowledgeTopic = {
  id: "db-internals",
  title: "Database Internals & Scaling",
  icon: "⚙️",
  color: "#f97316",
  description: "MVCC & Locking, B+Tree vs LSM, WAL, CAP/BASE, 2PC vs Saga, HikariCP, Partitioning/Sharding/Replication, Migrations",
  qnas: [
    // ───────────────────────── MVCC / locking ─────────────────────────
    {
      id: "dbi-1",
      question: "How do MVCC and database locking work? Explain row/gap locks, SELECT ... FOR UPDATE, SKIP LOCKED, and how to handle deadlocks.",
      answer:
        "**MVCC** (Multi-Version Concurrency Control) keeps several versions of a row so **readers don't block writers and writers don't block readers**: each transaction reads a consistent **snapshot** (PostgreSQL stores versions in the heap and cleans them with `VACUUM`; MySQL InnoDB rebuilds old versions from the **undo log**). Writers still conflict with other writers on the **same row** (row-level exclusive lock until commit). **Locking reads**: `SELECT ... FOR UPDATE` (exclusive), `FOR SHARE` / `LOCK IN SHARE MODE` (shared); `NOWAIT` fails fast and **`SKIP LOCKED`** skips locked rows — the standard way to build a **job queue** with many workers. InnoDB's REPEATABLE READ also uses **gap/next-key locks** to block phantom inserts inside a range, which can surprise you with lock waits. PostgreSQL's REPEATABLE READ is snapshot isolation; **SERIALIZABLE** (SSI) can abort with a serialization failure (`SQLSTATE 40001`) → the app must **retry**. **Deadlock**: two transactions hold locks the other needs; the DB detects the cycle and kills one victim (`DeadlockLoserDataAccessException` in Spring). **Prevention**: touch rows/tables in a **consistent order**, keep transactions **short**, index the columns used in `WHERE` of updates (fewer rows locked), avoid user interaction or remote calls inside a transaction, and **retry** on deadlock/serialization errors. **Optimistic vs pessimistic**: `@Version` for low contention; `FOR UPDATE` for high contention hot rows (inventory, balance).",
      code: `-- Job queue with many workers: each takes a DIFFERENT row, no waiting
BEGIN;
SELECT id, payload
FROM jobs
WHERE status = 'PENDING'
ORDER BY id
LIMIT 10
FOR UPDATE SKIP LOCKED;
-- ... process, then:
UPDATE jobs SET status = 'DONE' WHERE id IN (...);
COMMIT;

-- Deadlock: opposite lock order
-- TX1: UPDATE accounts SET ... WHERE id = 1;  then  id = 2;
-- TX2: UPDATE accounts SET ... WHERE id = 2;  then  id = 1;   -> one is killed
-- Fix: always lock in ascending id order

// Java: consistent lock order + retry on deadlock
@Retryable(
    retryFor = {DeadlockLoserDataAccessException.class, CannotAcquireLockException.class,
                OptimisticLockingFailureException.class},
    maxAttempts = 3,
    backoff = @Backoff(delay = 50, multiplier = 2, random = true))
@Transactional
public void transfer(long fromId, long toId, BigDecimal amount) {
    long first = Math.min(fromId, toId);      // same order for every caller
    long second = Math.max(fromId, toId);
    Account a = accountRepo.findForUpdate(first);    // SELECT ... FOR UPDATE
    Account b = accountRepo.findForUpdate(second);
    Account from = (a.getId() == fromId) ? a : b;
    Account to   = (a.getId() == fromId) ? b : a;
    from.debit(amount);
    to.credit(amount);
}

// Spring Data: pessimistic lock with timeout hint
@Lock(LockModeType.PESSIMISTIC_WRITE)
@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
@Query("select a from Account a where a.id = :id")
Account findForUpdate(@Param("id") long id);`,
      codeLanguage: "java",
      tags: ["MVCC", "Locking", "SELECT FOR UPDATE", "SKIP LOCKED", "Deadlock", "Gap Lock", "Serializable", "Retry"],
      difficulty: "hard",
      source: "Baeldung",
    },

    // ───────────────────────── B+Tree vs LSM / WAL ─────────────────────────
    {
      id: "dbi-2",
      question: "How do databases store data? Compare B+Tree and LSM-Tree, explain clustered vs non-clustered indexes and the Write-Ahead Log (WAL).",
      answer:
        "Disks are read in **pages** (8 KB PostgreSQL, 16 KB InnoDB). **B+Tree** (PostgreSQL, MySQL, Oracle, SQL Server): a balanced, very wide tree (fan-out in the hundreds) so 3–4 levels address billions of rows; all data/pointers live in **linked leaf pages**, making range scans and `ORDER BY` fast. Updates modify pages **in place** (random writes, page splits) → **read-optimized**. **LSM-Tree** (Cassandra, RocksDB, LevelDB, HBase): writes go to a **WAL** and an in-memory sorted **memtable**, which is flushed as immutable sorted **SSTables**; background **compaction** merges them. Writes are sequential → **write-optimized**, but reads may check several files (**read amplification**, reduced by **Bloom filters**) and compaction adds **write amplification**. **Clustered index** (InnoDB primary key): the table itself is stored in PK order; **secondary indexes store the PK**, so a lookup is two B-tree traversals — keep PKs short and sequential (random UUIDv4 causes page splits and bloats every secondary index). PostgreSQL uses a **heap** with all indexes pointing to the tuple id. **WAL**: before changing data pages, the DB appends the change to a sequential log and `fsync`s it, then acknowledges the commit; dirty pages in the **buffer pool** are flushed later at **checkpoints**. After a crash the log is replayed → **durability (D in ACID)**, and the same log feeds **replication** and **CDC** (Debezium).",
      code: `// Toy LSM store: WAL for durability + sorted memtable + immutable sorted tables
class TinyLsm {
    private static final int FLUSH_THRESHOLD = 1000;
    private final TreeMap<String, String> memtable = new TreeMap<>();
    private final List<NavigableMap<String, String>> sstables = new ArrayList<>(); // newest last
    private final BufferedWriter wal;

    TinyLsm(Path walFile) throws IOException {
        this.wal = Files.newBufferedWriter(walFile, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
    }

    void put(String key, String value) throws IOException {
        wal.write(key + "=" + value);       // 1. sequential append-only write (real DBs fsync here)
        wal.newLine();
        wal.flush();
        memtable.put(key, value);           // 2. in-memory sorted structure
        if (memtable.size() >= FLUSH_THRESHOLD) flush();
    }

    String get(String key) {
        String v = memtable.get(key);                         // newest data first
        if (v != null) return v;
        for (int i = sstables.size() - 1; i >= 0; i--) {      // read amplification: many tables
            v = sstables.get(i).get(key);
            if (v != null) return v;
        }
        return null;
    }

    private void flush() {
        sstables.add(new TreeMap<>(memtable)); // immutable sorted run (a file on disk in reality)
        memtable.clear();                      // WAL can now be truncated; compaction merges runs later
    }
}

-- Why short, sequential PKs matter in InnoDB (secondary indexes embed the PK)
CREATE TABLE orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,   -- compact + monotonic: appends to the right-most page
    customer_id BIGINT NOT NULL,
    INDEX idx_customer (customer_id)        -- leaf entries = (customer_id, id)
);`,
      codeLanguage: "java",
      tags: ["B+Tree", "LSM Tree", "WAL", "Clustered Index", "InnoDB", "Storage Engine", "Compaction", "Buffer Pool"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── CAP / BASE / distributed tx ─────────────────────────
    {
      id: "dbi-3",
      question: "Explain the CAP theorem, PACELC, BASE and quorum reads/writes. How do you handle transactions across multiple databases (2PC vs Saga)?",
      answer:
        "**CAP**: when a network **P**artition happens, a distributed store must choose between **C**onsistency (every read sees the latest write) and **A**vailability (every request gets an answer). Partitions are unavoidable, so the real choice is **CP** (etcd, ZooKeeper, HBase, MongoDB with majority concern — refuse/stall requests) or **AP** (Cassandra, DynamoDB eventual reads — serve possibly stale data). **PACELC** adds: *Else* (no partition) you still trade **L**atency vs **C**onsistency. **BASE** (Basically Available, Soft state, Eventually consistent) is the NoSQL counterpart of ACID. **Quorum**: with `N` replicas, write to `W` and read from `R`; if **`R + W > N`** the read set overlaps the latest write (N=3, W=2, R=2) — tunable consistency in Cassandra/DynamoDB. **Distributed transactions**: **2-Phase Commit** (XA) — a coordinator asks all participants to *prepare*, then *commit*; strongly atomic but **blocking** (a crashed coordinator holds locks), slow and poorly available — avoid across microservices. **Saga**: a sequence of **local transactions**, each with a **compensating action** (refund, release stock) run in reverse on failure; **orchestration** (central coordinator) vs **choreography** (events). Gives **eventual consistency**; steps must be **idempotent** and compensations must always be able to succeed. Combine with the **Outbox pattern** to publish events atomically with the DB write.",
      code: `// Saga orchestration sketch: every step has a compensating action
record Step(String name, Runnable action, Runnable compensation) {}

void runSaga(List<Step> steps) {
    Deque<Step> completed = new ArrayDeque<>();
    for (Step step : steps) {
        try {
            step.action().run();
            completed.push(step);
        } catch (Exception e) {
            log.warn("Step {} failed, compensating", step.name(), e);
            while (!completed.isEmpty()) {
                completed.pop().compensation().run();    // undo in REVERSE order
            }
            throw new SagaFailedException(step.name(), e);
        }
    }
}

runSaga(List.of(
    new Step("create-order",     () -> orders.createPending(id),  () -> orders.cancel(id)),
    new Step("charge-payment",   () -> payments.charge(id),       () -> payments.refund(id)),
    new Step("reserve-stock",    () -> inventory.reserve(id),     () -> inventory.release(id)),
    new Step("confirm-order",    () -> orders.confirm(id),        () -> {})));

// Quorum arithmetic
// N=3 replicas:  W=2, R=2 -> R + W = 4 > 3  => strong (read-your-writes) consistency
//                W=1, R=1 -> R + W = 2 <= 3 => fast but eventually consistent
// Cassandra: CONSISTENCY QUORUM;  DynamoDB: ConsistentRead = true`,
      codeLanguage: "java",
      tags: ["CAP Theorem", "PACELC", "BASE", "Quorum", "Saga", "2PC", "Eventual Consistency", "Distributed Transaction"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Connection pool ─────────────────────────
    {
      id: "dbi-4",
      question: "Why use a connection pool? How do you size and configure HikariCP, and what causes pool exhaustion?",
      answer:
        "Opening a DB connection costs a TCP/TLS handshake + authentication + server process/thread, so apps **reuse** connections from a pool (**HikariCP** is Spring Boot's default). **Sizing**: more connections ≠ more throughput — the DB can only run roughly as many queries in parallel as it has cores/disks; the HikariCP guideline is `connections ≈ (core_count × 2) + effective_spindle_count`, so **10–20 per app instance** is often enough. Remember `instances × maximumPoolSize` must stay below the DB's `max_connections` (PostgreSQL default 100) — use **PgBouncer**/RDS Proxy when you have many instances. **Key settings**: `maximumPoolSize` (default 10), `minimumIdle`, `connectionTimeout` (how long a caller waits for a connection, default 30 s), `maxLifetime` (retire connections *before* the DB/firewall does), `idleTimeout`, `leakDetectionThreshold` (logs stack trace of connections held too long). **Pool exhaustion causes** (`Connection is not available, request timed out`): slow queries; **long `@Transactional` methods** that call remote APIs or sleep while holding a connection; **Open-Session-In-View** (`spring.jpa.open-in-view=true` by default) holding a connection for the whole HTTP request; leaked connections (missing `close()`); an undersized pool for the actual concurrency. Blocking JDBC with virtual threads moves the bottleneck to the pool — cap concurrency with the pool or a `Semaphore`.",
      code: `# application.yml - HikariCP tuned for a typical service
spring:
  datasource:
    url: jdbc:postgresql://db:5432/shop
    username: \${DB_USER}
    password: \${DB_PASSWORD}
    hikari:
      maximum-pool-size: 15          # NOT 200: small pools are usually faster
      minimum-idle: 5
      connection-timeout: 3000       # fail fast (ms) instead of piling up requests
      max-lifetime: 1500000          # 25 min < DB / load balancer idle timeout
      idle-timeout: 600000
      leak-detection-threshold: 20000   # log stack trace if held > 20 s
  jpa:
    open-in-view: false              # don't hold a connection during view rendering / serialization

// BAD: connection is held while calling a slow external service
@Transactional
public void checkout(Long orderId) {
    Order o = repo.findById(orderId).orElseThrow();
    paymentGateway.charge(o);         // 2 s network call INSIDE the transaction
    o.markPaid();
}

// GOOD: keep the transaction short, do remote I/O outside of it
public void checkout(Long orderId) {
    Order o = txTemplate.execute(s -> repo.findById(orderId).orElseThrow());
    PaymentResult r = paymentGateway.charge(o);               // no connection held
    txTemplate.executeWithoutResult(s -> repo.markPaid(orderId, r.id()));
}

// Monitor: Micrometer exposes hikaricp.connections.active / pending / timeout
// Alert when pending > 0 for a sustained period.`,
      codeLanguage: "java",
      tags: ["HikariCP", "Connection Pool", "Pool Sizing", "Open-Session-In-View", "PgBouncer", "Spring Boot", "Performance"],
      difficulty: "medium",
      source: "Baeldung",
    },

    // ───────────────────────── Partitioning / sharding / replication ─────────────────────────
    {
      id: "dbi-5",
      question: "Table partitioning vs sharding vs replication: how do you choose a shard key and handle replica lag (read-your-writes)?",
      answer:
        "**Partitioning**: split one logical table into pieces **inside one database** (range by date, list by region, hash by id). Benefits: **partition pruning** (queries touch only relevant partitions), cheap archiving (`DROP PARTITION` instead of a huge `DELETE`), smaller indexes. **Sharding**: split data across **multiple database servers** to scale writes and storage; every query must be routed by the **shard key**. **Replication**: keep **copies** (leader → followers) for **high availability and read scaling** — it does *not* scale writes. Sync replication = no data loss but higher latency; **async** = fast but followers **lag** (stale reads, possible loss on failover); semi-sync is the compromise. **Replica lag → read-your-writes problem** (user saves a profile, next read hits a stale replica). Fixes: read from the **leader** for a short time after a write / for critical reads, route a **session** to the leader until the replica catches up (compare LSN/GTID), or cache the just-written value. **Choosing a shard key**: high **cardinality**, even distribution, present in most queries (`tenant_id`, `user_id`), **avoid monotonic keys** (timestamp, auto-increment → one hot shard). Costs of sharding: no cross-shard joins/transactions (use Sagas), global unique ids (Snowflake), hard **resharding** (start with many logical shards / consistent hashing), operational complexity — **exhaust vertical scaling, indexes, caching and replicas first**.",
      code: `-- PostgreSQL declarative range partitioning by month
CREATE TABLE events (
    id         BIGINT GENERATED ALWAYS AS IDENTITY,
    created_at TIMESTAMP NOT NULL,
    payload    JSONB,
    PRIMARY KEY (id, created_at)               -- partition key must be part of the PK
) PARTITION BY RANGE (created_at);

CREATE TABLE events_2026_01 PARTITION OF events
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE events_2026_02 PARTITION OF events
    FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');

-- Retention: instant and no table bloat
DROP TABLE events_2025_01;

// Spring: send read-only transactions to a replica
public class ReplicaRoutingDataSource extends AbstractRoutingDataSource {
    @Override
    protected Object determineCurrentLookupKey() {
        return TransactionSynchronizationManager.isCurrentTransactionReadOnly()
                ? "replica" : "primary";
    }
}

@Bean
DataSource dataSource(DataSource primary, DataSource replica) {
    ReplicaRoutingDataSource routing = new ReplicaRoutingDataSource();
    routing.setTargetDataSources(Map.of("primary", primary, "replica", replica));
    routing.setDefaultTargetDataSource(primary);
    routing.afterPropertiesSet();
    // Lazy proxy: connection is fetched AFTER the readOnly flag is known
    return new LazyConnectionDataSourceProxy(routing);
}

// Read-your-writes: pin to the leader for a few seconds after a write
if (recentWrites.contains(userId)) { useLeader(); } else { useReplica(); }

// Shard routing by hash of the shard key
int shard = Math.floorMod(Long.hashCode(userId), SHARD_COUNT);   // beware: resharding moves keys`,
      codeLanguage: "java",
      tags: ["Partitioning", "Sharding", "Replication", "Replica Lag", "Read-Your-Writes", "Shard Key", "Scaling"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Migrations ─────────────────────────
    {
      id: "dbi-6",
      question: "How do you manage schema changes safely (Flyway/Liquibase) and perform zero-downtime migrations with the expand-contract pattern?",
      answer:
        "Never hand-edit production schemas. **Flyway** applies versioned SQL scripts (`V1__init.sql`, `V2__add_phone.sql`) in order and records them with a **checksum** in `flyway_schema_history` — **never edit an already-applied migration**, add a new one. `R__*.sql` are repeatable (views, procedures). **Liquibase** uses XML/YAML/SQL changelogs with changesets and supports rollback. In production use `spring.jpa.hibernate.ddl-auto=validate` (or `none`) — **not** `update`/`create`. **Zero-downtime = backward-compatible steps** because old and new app versions run side by side during a rolling deploy: **Expand → Migrate → Contract**. Example renaming `fullname` → `name`: (1) add nullable `name`; (2) deploy code that **writes both**, reads the old one; (3) **backfill in small batches**; (4) deploy code that reads the new column; (5) drop the old column in a later release. **Dangerous operations**: adding `NOT NULL` without a default to a big table, a type change that rewrites the table, `CREATE INDEX` that blocks writes (use `CREATE INDEX CONCURRENTLY` in PostgreSQL, online DDL / `pt-osc` / `gh-ost` in MySQL), long `ALTER` holding a lock (set `lock_timeout`), a big `UPDATE` in a single transaction (batch it), and renames/drops while old code still uses them. Test migrations on a production-like copy (Testcontainers) in CI.",
      code: `-- V3__add_user_name.sql  (EXPAND: backward compatible)
ALTER TABLE users ADD COLUMN name VARCHAR(200);          -- nullable, old code unaffected

-- V4__backfill_user_name.sql  (MIGRATE: batched, short transactions)
UPDATE users SET name = fullname
WHERE id IN (SELECT id FROM users WHERE name IS NULL ORDER BY id LIMIT 5000);
-- repeat from a job until 0 rows are updated, then:
ALTER TABLE users ALTER COLUMN name SET NOT NULL;

-- V5__drop_fullname.sql  (CONTRACT: only after no running version reads it)
ALTER TABLE users DROP COLUMN fullname;

-- Online index creation (PostgreSQL) - does not block writes
-- NOTE: must run outside a transaction block
CREATE INDEX CONCURRENTLY idx_orders_customer ON orders (customer_id);

-- Protect the app from a long-blocking ALTER
SET lock_timeout = '5s';
ALTER TABLE orders ADD COLUMN note TEXT;

# application.yml
# spring:
#   flyway:
#     enabled: true
#     locations: classpath:db/migration
#     baseline-on-migrate: true      # adopting Flyway on an existing DB
#   jpa:
#     hibernate:
#       ddl-auto: validate           # schema is owned by migrations, Hibernate only verifies

// Java-based migration for logic that is awkward in SQL
public class V6__EncryptEmails extends BaseJavaMigration {
    @Override
    public void migrate(Context context) throws Exception {
        try (PreparedStatement ps = context.getConnection()
                .prepareStatement("UPDATE users SET email_hash = ? WHERE id = ?")) {
            // iterate in batches, ps.addBatch() / ps.executeBatch()
        }
    }
}`,
      codeLanguage: "sql",
      tags: ["Flyway", "Liquibase", "Migration", "Zero Downtime", "Expand Contract", "DDL", "Schema Evolution"],
      difficulty: "medium",
      source: "Baeldung",
    },
  ],
};
