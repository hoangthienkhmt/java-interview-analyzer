// ============================================================
// ALGORITHMS — PART 3: EXPERT & DESIGN PROBLEMS
// Segment/Fenwick tree, advanced DP, randomized algorithms, SCC,
// sweep line & prefix sums, LFU, design problems, non-comparison sorts,
// bitmask DP, classic array tricks
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

export const ALGO_EXPERT_TOPIC: KnowledgeTopic = {
  id: "algorithms-expert",
  title: "Algorithms — Expert & Design",
  icon: "🚀",
  color: "#0ea5e9",
  description: "Segment/Fenwick Tree, LIS, Tarjan SCC, Sweep Line, LFU, Bitmask DP, QuickSelect, Design problems",
  qnas: [
    // ───────────────────────── Segment tree / Fenwick ─────────────────────────
    {
      id: "algo-21",
      question: "When do you need a Fenwick Tree (BIT) or Segment Tree? Implement range-sum queries with point updates.",
      answer:
        "Problem: an array with **many queries AND many updates**. A plain prefix-sum array answers queries in O(1) but updates cost O(n); a raw array is the opposite. **Fenwick Tree (Binary Indexed Tree)**: O(log n) point update and prefix query, **O(n) memory**, ~10 lines of code — uses `i & -i` (lowest set bit) to jump. Works for sums/counts (invertible operations). **Segment Tree**: O(log n) update and **range query** for any associative operation — sum, **min, max, gcd** — and with **lazy propagation** supports range updates. Iterative bottom-up version uses a `2n` array. Typical problems: Range Sum Query – Mutable, **Count of Smaller Numbers After Self** (Fenwick over compressed values), inversion counting, Range Minimum Query, My Calendar. Choose Fenwick for simple sums/counts, Segment Tree for min/max or range updates, **Sparse Table** for static range-min (O(1) query after O(n log n) build). Use **coordinate compression** when values are large.",
      code: `// Fenwick Tree: point update + prefix/range sum, O(log n) each
class FenwickTree {
    private final long[] tree;
    FenwickTree(int n) { tree = new long[n + 1]; }          // 1-based internally

    void add(int i, long delta) {                           // a[i] += delta
        for (i++; i < tree.length; i += i & -i) tree[i] += delta;
    }
    long prefix(int i) {                                    // sum of a[0..i]
        long s = 0;
        for (i++; i > 0; i -= i & -i) s += tree[i];
        return s;
    }
    long range(int l, int r) { return prefix(r) - (l > 0 ? prefix(l - 1) : 0); }
}

// Iterative Segment Tree (sum). Replace + with Math.min / Math.max for RMQ.
class SegmentTree {
    private final int n;
    private final int[] t;

    SegmentTree(int[] a) {
        n = a.length;
        t = new int[2 * n];
        for (int i = 0; i < n; i++) t[n + i] = a[i];        // leaves
        for (int i = n - 1; i > 0; i--) t[i] = t[2 * i] + t[2 * i + 1];
    }
    void update(int i, int value) {                         // a[i] = value
        for (t[i += n] = value; i > 1; i >>= 1) t[i >> 1] = t[i] + t[i ^ 1];
    }
    int query(int l, int r) {                               // sum over [l, r)  (half-open)
        int res = 0;
        for (l += n, r += n; l < r; l >>= 1, r >>= 1) {
            if ((l & 1) == 1) res += t[l++];
            if ((r & 1) == 1) res += t[--r];
        }
        return res;
    }
}

// Count smaller elements to the right using a Fenwick tree over values 1..maxVal
static List<Integer> countSmaller(int[] nums, int maxVal) {
    FenwickTree bit = new FenwickTree(maxVal + 1);
    Integer[] res = new Integer[nums.length];
    for (int i = nums.length - 1; i >= 0; i--) {
        res[i] = (int) (nums[i] > 0 ? bit.prefix(nums[i] - 1) : 0);  // values < nums[i] already seen
        bit.add(nums[i], 1);
    }
    return Arrays.asList(res);
}`,
      codeLanguage: "java",
      tags: ["Fenwick Tree", "Segment Tree", "Binary Indexed Tree", "Range Query", "Lazy Propagation", "RMQ"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Advanced DP ─────────────────────────
    {
      id: "algo-22",
      question: "Advanced DP patterns: LIS in O(n log n), Word Break, Partition Equal Subset Sum, grid paths, and DP on trees.",
      answer:
        "**LIS**: O(n²) DP is the baseline; the O(n log n) trick keeps an array `tails[len-1]` = smallest possible tail of an increasing subsequence of that length and **binary-searches** the insertion point (the array itself is not the subsequence). Use lower bound for strictly increasing, upper bound for non-decreasing. **Word Break**: `dp[i]` = prefix of length i is segmentable; try every split `j`; O(n²) with a `HashSet` (optimize by limiting j to max word length). **Partition Equal Subset Sum**: reduces to **boolean 0/1 knapsack** with target = sum/2, iterate capacity downwards. **Grid paths**: `dp[j] += dp[j-1]` with a rolling 1D row. **DP on trees**: post-order, return a tuple per node (House Robber III returns `{rob, skip}`). Other families worth knowing: **LCS/Edit distance** (2 strings), **Longest Palindromic Subsequence** (= LCS of s and reverse(s)), **Interval DP** (Burst Balloons, Matrix-Chain), **Digit DP**, **Bitmask DP**, **DP + binary search**, **state machine DP** (Best Time to Buy and Sell Stock with cooldown/fee/K transactions).",
      code: `// LIS - O(n log n) with 'tails' + binary search
static int lengthOfLIS(int[] nums) {
    int[] tails = new int[nums.length];
    int size = 0;
    for (int x : nums) {
        int lo = 0, hi = size;
        while (lo < hi) {                                   // first tail >= x
            int mid = (lo + hi) >>> 1;
            if (tails[mid] < x) lo = mid + 1; else hi = mid;
        }
        tails[lo] = x;                                      // replace or extend
        if (lo == size) size++;
    }
    return size;
}

// Word Break  O(n^2)
static boolean wordBreak(String s, Set<String> dict) {
    boolean[] dp = new boolean[s.length() + 1];
    dp[0] = true;
    for (int i = 1; i <= s.length(); i++) {
        for (int j = 0; j < i; j++) {
            if (dp[j] && dict.contains(s.substring(j, i))) { dp[i] = true; break; }
        }
    }
    return dp[s.length()];
}

// Partition Equal Subset Sum - boolean 0/1 knapsack
static boolean canPartition(int[] nums) {
    int sum = Arrays.stream(nums).sum();
    if (sum % 2 != 0) return false;
    int target = sum / 2;
    boolean[] dp = new boolean[target + 1];
    dp[0] = true;
    for (int n : nums)
        for (int s = target; s >= n; s--)                   // backwards: each item once
            dp[s] |= dp[s - n];
    return dp[target];
}

// Unique Paths in an m x n grid - rolling 1D array
static int uniquePaths(int m, int n) {
    int[] dp = new int[n];
    Arrays.fill(dp, 1);
    for (int i = 1; i < m; i++)
        for (int j = 1; j < n; j++) dp[j] += dp[j - 1];
    return dp[n - 1];
}

// DP on tree: House Robber III - returns {robThisNode, skipThisNode}
static int[] robTree(TreeNode n) {
    if (n == null) return new int[]{0, 0};
    int[] l = robTree(n.left), r = robTree(n.right);
    int rob  = n.val + l[1] + r[1];                          // children must be skipped
    int skip = Math.max(l[0], l[1]) + Math.max(r[0], r[1]);  // children free to choose
    return new int[]{rob, skip};
}

// State-machine DP: Best Time to Buy and Sell Stock with cooldown
static int maxProfit(int[] prices) {
    int hold = Integer.MIN_VALUE, sold = 0, rest = 0;
    for (int p : prices) {
        int prevSold = sold;
        sold = hold + p;                                    // sell today
        hold = Math.max(hold, rest - p);                    // keep or buy today
        rest = Math.max(rest, prevSold);                    // cooldown / idle
    }
    return Math.max(sold, rest);
}`,
      codeLanguage: "java",
      tags: ["Dynamic Programming", "LIS", "Word Break", "Knapsack", "Tree DP", "State Machine DP"],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────────── Randomized ─────────────────────────
    {
      id: "algo-23",
      question: "Explain QuickSelect, Boyer-Moore Voting, Reservoir Sampling and Fisher-Yates shuffle.",
      answer:
        "**QuickSelect**: partition like QuickSort but recurse into **only one side** → find the k-th smallest/largest in **O(n) average**, O(n²) worst (randomize the pivot; median-of-medians gives guaranteed O(n)). Beats a heap when you don't need the K elements sorted. **Boyer-Moore Voting**: find the **majority element** (> n/2 occurrences) in O(n) time, **O(1) space** — keep a candidate and a counter, cancel out different elements (verify the candidate if a majority isn't guaranteed; for > n/3 keep two candidates). **Reservoir Sampling**: choose k uniform random items from a **stream of unknown length** in one pass — keep the first k, then item i (1-based) replaces a random slot with probability k/i. **Fisher-Yates**: unbiased in-place shuffle in O(n) — for i from n-1 down to 1 swap with a random j in [0, i]. Naive 'swap with any index' is **biased**. In Java use `Collections.shuffle` and `ThreadLocalRandom` (not `Math.random()` in hot, concurrent code).",
      code: `// QuickSelect: k-th largest, average O(n)
static int findKthLargest(int[] a, int k) {
    int target = a.length - k, lo = 0, hi = a.length - 1;    // index in sorted order
    while (lo <= hi) {
        int p = partition(a, lo, hi);
        if (p == target) return a[p];
        if (p < target) lo = p + 1; else hi = p - 1;
    }
    return -1;
}
private static int partition(int[] a, int lo, int hi) {
    swap(a, lo + ThreadLocalRandom.current().nextInt(hi - lo + 1), hi);  // random pivot
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; j++) if (a[j] < pivot) swap(a, i++, j);
    swap(a, i, hi);
    return i;
}
private static void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }

// Boyer-Moore majority vote: O(n) time, O(1) space
static int majorityElement(int[] nums) {
    int candidate = 0, count = 0;
    for (int n : nums) {
        if (count == 0) candidate = n;
        count += (n == candidate) ? 1 : -1;
    }
    return candidate;                    // guaranteed correct if a majority exists
}

// Reservoir sampling (k = 1) from a stream of unknown size
static int sampleOne(Iterator<Integer> stream) {
    int chosen = 0, seen = 0;
    ThreadLocalRandom rnd = ThreadLocalRandom.current();
    while (stream.hasNext()) {
        int v = stream.next();
        seen++;
        if (rnd.nextInt(seen) == 0) chosen = v;               // probability 1/seen
    }
    return chosen;
}

// Fisher-Yates shuffle (unbiased)
static void shuffle(int[] a) {
    ThreadLocalRandom rnd = ThreadLocalRandom.current();
    for (int i = a.length - 1; i > 0; i--) swap(a, i, rnd.nextInt(i + 1));
}`,
      codeLanguage: "java",
      tags: ["QuickSelect", "Boyer-Moore", "Reservoir Sampling", "Fisher-Yates", "Randomized", "Majority Element"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Advanced graph ─────────────────────────
    {
      id: "algo-24",
      question: "Advanced graph topics: Tarjan's Strongly Connected Components, directed cycle detection with 3 colors, and bipartite check.",
      answer:
        "**Directed cycle detection**: DFS with three states — **WHITE** (unvisited), **GRAY** (on the current recursion stack), **BLACK** (done). Reaching a GRAY node = **back edge = cycle**. (A simple visited[] flag is only enough for undirected graphs with a parent check.) **SCC** (maximal set where every node reaches every other): **Tarjan** does one DFS keeping `index`, `lowlink` and a stack — when `low[u] == index[u]`, pop a component; **Kosaraju** does DFS on the graph, then DFS on the transposed graph in reverse finish order. Both O(V+E). Use cases: condensing a graph to a DAG, 2-SAT, deadlock detection, dependency cycles. **Bridges / articulation points**: same low-link idea (edge (u,v) is a bridge if `low[v] > index[u]`). **Bipartite** (2-colorable ⇔ no odd cycle): BFS/DFS colouring; used for matching and 'possible bipartition' problems. For deep graphs convert recursion to an explicit stack to avoid `StackOverflowError`.",
      code: `// Directed cycle detection with 3 colors  O(V + E)
static boolean hasCycle(List<List<Integer>> g) {
    int[] state = new int[g.size()];                       // 0 = white, 1 = gray, 2 = black
    for (int i = 0; i < g.size(); i++)
        if (state[i] == 0 && dfsCycle(g, i, state)) return true;
    return false;
}
private static boolean dfsCycle(List<List<Integer>> g, int u, int[] state) {
    state[u] = 1;                                          // on stack
    for (int v : g.get(u)) {
        if (state[v] == 1) return true;                    // back edge -> cycle
        if (state[v] == 0 && dfsCycle(g, v, state)) return true;
    }
    state[u] = 2;                                          // finished
    return false;
}

// Tarjan's SCC  O(V + E)
class TarjanSCC {
    private final List<List<Integer>> g;
    private final int[] index, low;
    private final boolean[] onStack;
    private final Deque<Integer> stack = new ArrayDeque<>();
    private int time = 0;
    final List<List<Integer>> components = new ArrayList<>();

    TarjanSCC(List<List<Integer>> g) {
        this.g = g;
        int n = g.size();
        index = new int[n]; low = new int[n]; onStack = new boolean[n];
        Arrays.fill(index, -1);
        for (int i = 0; i < n; i++) if (index[i] == -1) dfs(i);
    }
    private void dfs(int u) {
        index[u] = low[u] = time++;
        stack.push(u); onStack[u] = true;
        for (int v : g.get(u)) {
            if (index[v] == -1) { dfs(v); low[u] = Math.min(low[u], low[v]); }
            else if (onStack[v]) low[u] = Math.min(low[u], index[v]);
        }
        if (low[u] == index[u]) {                          // u is the root of an SCC
            List<Integer> comp = new ArrayList<>();
            int v;
            do { v = stack.pop(); onStack[v] = false; comp.add(v); } while (v != u);
            components.add(comp);
        }
    }
}

// Is the graph bipartite? BFS 2-coloring  O(V + E)
static boolean isBipartite(int[][] graph) {
    int n = graph.length;
    int[] color = new int[n];
    Arrays.fill(color, -1);
    for (int s = 0; s < n; s++) {
        if (color[s] != -1) continue;                      // handle disconnected graphs
        Deque<Integer> q = new ArrayDeque<>();
        q.offer(s); color[s] = 0;
        while (!q.isEmpty()) {
            int u = q.poll();
            for (int v : graph[u]) {
                if (color[v] == -1) { color[v] = 1 - color[u]; q.offer(v); }
                else if (color[v] == color[u]) return false;   // odd cycle
            }
        }
    }
    return true;
}`,
      codeLanguage: "java",
      tags: ["Tarjan", "SCC", "Cycle Detection", "Bipartite", "Graph", "Kosaraju", "Bridges"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Prefix sums & sweep line ─────────────────────────
    {
      id: "algo-25",
      question: "How do Difference Arrays, 2D Prefix Sums and the Sweep Line technique work?",
      answer:
        "**Prefix sum** answers range-sum queries in O(1) after O(n) preprocessing. **Difference array** is its inverse: to add `val` to every element in `[l, r]` do `diff[l] += val; diff[r+1] -= val`, then **one prefix-sum pass** rebuilds the array → m range updates in O(m + n) instead of O(m·n) (Corporate Flight Bookings, Car Pooling, Range Addition). **2D prefix sum**: `P[i+1][j+1] = a[i][j] + P[i][j+1] + P[i+1][j] − P[i][j]`; any rectangle sum = inclusion–exclusion of 4 cells, O(1). **Sweep line**: turn intervals into **events** (start = +1, end = −1), sort by coordinate, and scan while maintaining running state — gives max overlap (meeting rooms / concurrent users), skyline (with a max-heap or `TreeMap`), union area/length of intervals, and nearest-event problems. Tie-breaking matters: for half-open intervals `[s, e)` process **ends before starts** at the same time. Also see **line sweep + TreeMap** for 'My Calendar' booking checks.",
      code: `// Difference array: apply m range additions, then rebuild
static int[] applyUpdates(int n, int[][] updates) {          // update = {l, r, val}
    int[] diff = new int[n + 1];
    for (int[] u : updates) {
        diff[u[0]] += u[2];
        diff[u[1] + 1] -= u[2];
    }
    int[] result = new int[n];
    int running = 0;
    for (int i = 0; i < n; i++) { running += diff[i]; result[i] = running; }
    return result;
}

// Car Pooling: can we carry all trips with the given capacity?
static boolean carPooling(int[][] trips, int capacity) {     // {passengers, from, to}
    int[] diff = new int[1002];
    for (int[] t : trips) { diff[t[1]] += t[0]; diff[t[2]] -= t[0]; }  // drop off before pick up at 'to'
    int load = 0;
    for (int d : diff) { load += d; if (load > capacity) return false; }
    return true;
}

// 2D prefix sum: O(1) rectangle queries
class NumMatrix {
    private final int[][] p;
    NumMatrix(int[][] m) {
        p = new int[m.length + 1][m[0].length + 1];
        for (int i = 0; i < m.length; i++)
            for (int j = 0; j < m[0].length; j++)
                p[i + 1][j + 1] = m[i][j] + p[i][j + 1] + p[i + 1][j] - p[i][j];
    }
    int sumRegion(int r1, int c1, int r2, int c2) {
        return p[r2 + 1][c2 + 1] - p[r1][c2 + 1] - p[r2 + 1][c1] + p[r1][c1];
    }
}

// Sweep line: maximum number of overlapping half-open intervals [s, e)
static int maxOverlap(int[][] intervals) {
    List<int[]> events = new ArrayList<>();
    for (int[] in : intervals) {
        events.add(new int[]{in[0], +1});
        events.add(new int[]{in[1], -1});
    }
    events.sort((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0])
                                       : Integer.compare(a[1], b[1]));   // -1 (end) before +1 (start)
    int cur = 0, best = 0;
    for (int[] e : events) { cur += e[1]; best = Math.max(best, cur); }
    return best;
}`,
      codeLanguage: "java",
      tags: ["Prefix Sum", "Difference Array", "Sweep Line", "2D Prefix Sum", "Intervals", "Events"],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────────── LFU ─────────────────────────
    {
      id: "algo-26",
      question: "Implement an LFU Cache with O(1) get and put.",
      answer:
        "**LFU** evicts the key with the **lowest access frequency**; ties are broken by **least recent**. O(1) design: (1) `Map<key, value>`, (2) `Map<key, freq>`, (3) `Map<freq, LinkedHashSet<key>>` — each frequency bucket keeps keys in insertion (recency) order, and (4) an int **`minFreq`**. On access: remove the key from bucket `f`, add to bucket `f+1`; if bucket `f` becomes empty and `f == minFreq`, increment `minFreq`. On insert of a new key at capacity: evict the **first** key of bucket `minFreq`, then insert with freq 1 and set `minFreq = 1`. `LinkedHashSet` gives O(1) add/remove/first. Edge cases: capacity 0, updating an existing key counts as an access. Compare with LRU: LFU protects hot keys from one-off scans but can retain **stale once-hot keys** — production caches (Caffeine W-TinyLFU, Redis LFU with decay) add aging. Interview follow-ups: thread safety (`ReentrantLock` / striped locks), TTL expiry, memory bound by weight.",
      code: `class LFUCache {
    private final int capacity;
    private int minFreq = 0;
    private final Map<Integer, Integer> values = new HashMap<>();
    private final Map<Integer, Integer> freqOf = new HashMap<>();
    private final Map<Integer, LinkedHashSet<Integer>> buckets = new HashMap<>();

    LFUCache(int capacity) { this.capacity = capacity; }

    public int get(int key) {
        if (!values.containsKey(key)) return -1;
        touch(key);
        return values.get(key);
    }

    public void put(int key, int value) {
        if (capacity <= 0) return;
        if (values.containsKey(key)) {                       // update counts as an access
            values.put(key, value);
            touch(key);
            return;
        }
        if (values.size() == capacity) {                     // evict LFU (oldest among ties)
            LinkedHashSet<Integer> set = buckets.get(minFreq);
            int evict = set.iterator().next();
            set.remove(evict);
            if (set.isEmpty()) buckets.remove(minFreq);
            values.remove(evict);
            freqOf.remove(evict);
        }
        values.put(key, value);
        freqOf.put(key, 1);
        buckets.computeIfAbsent(1, k -> new LinkedHashSet<>()).add(key);
        minFreq = 1;                                         // a new key always has freq 1
    }

    private void touch(int key) {
        int f = freqOf.get(key);
        LinkedHashSet<Integer> set = buckets.get(f);
        set.remove(key);
        if (set.isEmpty()) {
            buckets.remove(f);
            if (minFreq == f) minFreq++;                     // the min bucket just emptied
        }
        freqOf.put(key, f + 1);
        buckets.computeIfAbsent(f + 1, k -> new LinkedHashSet<>()).add(key);
    }
}`,
      codeLanguage: "java",
      tags: ["LFU Cache", "Design", "LinkedHashSet", "Caching", "O(1)", "Eviction Policy"],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────────── Design problems ─────────────────────────
    {
      id: "algo-27",
      question: "Common 'design a data structure' interview problems: Time-Based KV Store, Sliding-Window Rate Limiter, RandomizedSet with O(1) getRandom.",
      answer:
        "Design questions test choosing the right **combination** of structures. **Time-Based Key-Value Store**: `Map<key, TreeMap<timestamp, value>>` — `set` O(log n), `get(key, t)` = `floorEntry(t)` O(log n) (or a list of timestamps + binary search when timestamps are increasing). **Sliding-Window rate limiter**: keep a `Deque` of request timestamps; evict entries older than the window, allow if `size < limit` (O(1) amortized, O(limit) memory). Variants: fixed window counter (cheap, burst at boundaries), **token bucket** (smooth bursts), sliding window counter (approximation). Wrap with `synchronized`/`ReentrantLock`, or use Redis + Lua in distributed systems. **RandomizedSet** (insert/remove/getRandom all O(1)): `ArrayList` for random access + `HashMap<value, index>`; on removal **swap the element with the last** and pop. Other classics: **Min Stack**, **Moving Average**, **Hit Counter**, **Logger Rate Limiter**, **Snake Game**, **Autocomplete (Trie + heap)**, **Design Twitter (merge K + heap)**. Always clarify API, scale, thread-safety, and complexity of each operation.",
      code: `// Time-Based Key-Value Store
class TimeMap {
    private final Map<String, TreeMap<Integer, String>> store = new HashMap<>();

    public void set(String key, String value, int timestamp) {
        store.computeIfAbsent(key, k -> new TreeMap<>()).put(timestamp, value);
    }
    public String get(String key, int timestamp) {
        TreeMap<Integer, String> history = store.get(key);
        if (history == null) return "";
        Map.Entry<Integer, String> e = history.floorEntry(timestamp);   // latest <= timestamp
        return e == null ? "" : e.getValue();
    }
}

// Sliding-window log rate limiter (thread-safe)
class SlidingWindowRateLimiter {
    private final int limit;
    private final long windowMs;
    private final Deque<Long> timestamps = new ArrayDeque<>();

    SlidingWindowRateLimiter(int limit, long windowMs) { this.limit = limit; this.windowMs = windowMs; }

    synchronized boolean allow(long nowMs) {
        while (!timestamps.isEmpty() && nowMs - timestamps.peekFirst() >= windowMs)
            timestamps.pollFirst();                         // drop expired requests
        if (timestamps.size() < limit) { timestamps.addLast(nowMs); return true; }
        return false;
    }
}

// Insert / Delete / GetRandom in O(1)
class RandomizedSet {
    private final List<Integer> list = new ArrayList<>();
    private final Map<Integer, Integer> pos = new HashMap<>();    // value -> index in list
    private final Random rnd = new Random();

    public boolean insert(int val) {
        if (pos.containsKey(val)) return false;
        pos.put(val, list.size());
        list.add(val);
        return true;
    }
    public boolean remove(int val) {
        Integer idx = pos.remove(val);
        if (idx == null) return false;
        int last = list.get(list.size() - 1);
        list.set(idx, last);                                // move last into the hole
        pos.put(last, idx);
        list.remove(list.size() - 1);
        if (last == val) pos.remove(val);                   // removed the last element itself
        return true;
    }
    public int getRandom() { return list.get(rnd.nextInt(list.size())); }
}`,
      codeLanguage: "java",
      tags: ["Design", "TimeMap", "Rate Limiter", "RandomizedSet", "TreeMap", "Data Structure Design"],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────────── Non-comparison sorts ─────────────────────────
    {
      id: "algo-28",
      question: "When can you sort faster than O(n log n)? Explain Counting Sort, Radix Sort, Bucket Sort and the Dutch National Flag.",
      answer:
        "Comparison sorts have a lower bound of **Ω(n log n)**. If keys are **integers in a bounded range** you can beat it. **Counting Sort**: count occurrences → O(n + k) time, O(k) space; stable variant uses prefix sums. **Radix Sort** (LSD): stable counting sort per digit → O(d · (n + b)), great for fixed-width ints/strings. **Bucket Sort**: distribute into buckets, sort each — O(n) average for uniformly distributed data; also solves **Top-K Frequent** in O(n) by bucketing on frequency (index = count). **Dutch National Flag** (3-way partition): one pass, O(n) time, O(1) space — Sort Colors, and the partition used by 3-way QuickSort for many duplicates. **Pigeonhole** reasoning also gives O(n) solutions (Maximum Gap, First Missing Positive via index-as-hash). Trade-offs: extra memory, restricted key types, and `k` may be huge. Java's `Arrays.sort` uses comparison-based algorithms, so implement these manually only when constraints justify it.",
      code: `// Counting sort for values in [0, max]  O(n + max)
static void countingSort(int[] a, int max) {
    int[] cnt = new int[max + 1];
    for (int x : a) cnt[x]++;
    int k = 0;
    for (int v = 0; v <= max; v++)
        while (cnt[v]-- > 0) a[k++] = v;
}

// LSD Radix sort for non-negative ints  O(d * (n + 10))
static void radixSort(int[] a) {
    int max = Arrays.stream(a).max().orElse(0);
    int[] out = new int[a.length];
    for (long exp = 1; max / exp > 0; exp *= 10) {            // long: avoid overflow of exp
        int[] cnt = new int[10];
        for (int x : a) cnt[(int) ((x / exp) % 10)]++;
        for (int i = 1; i < 10; i++) cnt[i] += cnt[i - 1];     // prefix sums = end positions
        for (int i = a.length - 1; i >= 0; i--)                // backwards keeps it stable
            out[--cnt[(int) ((a[i] / exp) % 10)]] = a[i];
        System.arraycopy(out, 0, a, 0, a.length);
    }
}

// Dutch National Flag: sort array of 0/1/2 in one pass, O(1) space
static void sortColors(int[] a) {
    int lo = 0, mid = 0, hi = a.length - 1;
    while (mid <= hi) {
        if (a[mid] == 0)      { swap(a, lo++, mid++); }
        else if (a[mid] == 1) { mid++; }
        else                  { swap(a, mid, hi--); }          // do NOT advance mid here
    }
}
private static void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }

// Top-K frequent via bucket sort  O(n)
@SuppressWarnings("unchecked")
static int[] topKFrequent(int[] nums, int k) {
    Map<Integer, Integer> freq = new HashMap<>();
    for (int n : nums) freq.merge(n, 1, Integer::sum);
    List<Integer>[] buckets = new List[nums.length + 1];     // index = frequency
    for (var e : freq.entrySet()) {
        if (buckets[e.getValue()] == null) buckets[e.getValue()] = new ArrayList<>();
        buckets[e.getValue()].add(e.getKey());
    }
    int[] res = new int[k];
    int idx = 0;
    for (int f = buckets.length - 1; f >= 0 && idx < k; f--)
        if (buckets[f] != null)
            for (int v : buckets[f]) { if (idx < k) res[idx++] = v; }
    return res;
}`,
      codeLanguage: "java",
      tags: ["Counting Sort", "Radix Sort", "Bucket Sort", "Dutch National Flag", "Linear Sort", "Top K"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Bitmask DP ─────────────────────────
    {
      id: "algo-29",
      question: "What is Bitmask DP? Solve the Travelling Salesman Problem and Partition to K Equal Sum Subsets.",
      answer:
        "**Bitmask DP** encodes a **subset of up to ~20 items** as an int: bit i set = item i used/visited. State = `(mask, extra)`, e.g. `dp[mask][last]` = best cost having visited `mask` and standing at `last`. Number of states 2ⁿ·n, transitions O(n) → **O(2ⁿ · n²)** for TSP (vs O(n!) brute force) — fine for n ≤ 20. Core operations: test `mask & (1 << i)`, set `mask | (1 << i)`, clear `mask & ~(1 << i)`, full mask `(1 << n) - 1`, iterate **submasks** with `for (sub = mask; sub > 0; sub = (sub - 1) & mask)` (total O(3ⁿ)). Typical problems: TSP / Hamiltonian path, **Partition to K Equal Sum Subsets**, Shortest Path Visiting All Nodes (BFS over `(node, mask)`), Assignment problems, Number of ways to wear different hats, Smallest Sufficient Team. A neat trick for k-partition: store `dp[mask] = (sum of chosen items) % target`, so a mask is valid iff it never exceeds the target.",
      code: `// Travelling Salesman (return to start 0)  O(2^n * n^2)
static int tsp(int[][] dist) {
    int n = dist.length, FULL = 1 << n, INF = Integer.MAX_VALUE / 2;
    int[][] dp = new int[FULL][n];                          // dp[mask][last]
    for (int[] row : dp) Arrays.fill(row, INF);
    dp[1][0] = 0;                                           // start at city 0, visited = {0}

    for (int mask = 1; mask < FULL; mask++) {
        for (int last = 0; last < n; last++) {
            if ((mask & (1 << last)) == 0 || dp[mask][last] >= INF) continue;
            for (int next = 0; next < n; next++) {
                if ((mask & (1 << next)) != 0) continue;    // already visited
                int newMask = mask | (1 << next);
                dp[newMask][next] = Math.min(dp[newMask][next], dp[mask][last] + dist[last][next]);
            }
        }
    }
    int best = INF;
    for (int last = 1; last < n; last++)
        best = Math.min(best, dp[FULL - 1][last] + dist[last][0]);
    return best;
}

// Partition to K equal sum subsets  O(2^n * n)
static boolean canPartitionKSubsets(int[] nums, int k) {
    int sum = Arrays.stream(nums).sum();
    if (sum % k != 0) return false;
    int target = sum / k, n = nums.length;
    int[] dp = new int[1 << n];                             // dp[mask] = current bucket fill (mod target)
    Arrays.fill(dp, -1);
    dp[0] = 0;
    for (int mask = 0; mask < (1 << n); mask++) {
        if (dp[mask] == -1) continue;
        for (int i = 0; i < n; i++) {
            if ((mask & (1 << i)) != 0 || dp[mask] + nums[i] > target) continue;
            dp[mask | (1 << i)] = (dp[mask] + nums[i]) % target;
        }
    }
    return dp[(1 << n) - 1] == 0;
}

// Enumerate all non-empty submasks of a mask
static void submasks(int mask) {
    for (int sub = mask; sub > 0; sub = (sub - 1) & mask) {
        // process 'sub'
    }
}`,
      codeLanguage: "java",
      tags: ["Bitmask DP", "TSP", "Subset DP", "Submask", "Dynamic Programming", "Hamiltonian Path"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Array classics ─────────────────────────
    {
      id: "algo-30",
      question: "Classic array problems: Kadane's algorithm, Product of Array Except Self, Trapping Rain Water, Next Permutation and Rotate Array.",
      answer:
        "These appear in almost every interview loop. **Kadane (Maximum Subarray)**: `cur = max(x, cur + x)`, track the best — O(n), O(1); handles all-negative arrays when initialized with `a[0]`. **Product Except Self** without division: left-products pass then a right-products pass using a running variable — O(n) time, O(1) extra space (output excluded) and no divide-by-zero problem. **Trapping Rain Water**: water above bar i = `min(maxLeft, maxRight) − h[i]`; the **two-pointer** version moves the side with the smaller height, since that side's bound is already known — O(n), O(1). **Next Permutation**: find the rightmost `i` with `a[i] < a[i+1]`, swap with the rightmost larger element after it, then **reverse the suffix**. **Rotate Array by k**: reverse whole array, reverse first k, reverse rest — O(n) time, O(1) space; remember `k %= n`. Others: **Find the Duplicate** (Floyd on indices), **First Missing Positive** (place each x at index x−1), **Merge Sorted Array from the back**, **Move Zeroes** (two pointers), **Majority Element** (Boyer-Moore).",
      code: `// Kadane: maximum subarray sum  O(n)
static int maxSubArray(int[] a) {
    int best = a[0], cur = a[0];
    for (int i = 1; i < a.length; i++) {
        cur = Math.max(a[i], cur + a[i]);                   // extend or restart
        best = Math.max(best, cur);
    }
    return best;
}

// Product of Array Except Self - no division, O(1) extra space
static int[] productExceptSelf(int[] a) {
    int n = a.length;
    int[] res = new int[n];
    res[0] = 1;
    for (int i = 1; i < n; i++) res[i] = res[i - 1] * a[i - 1];   // product of everything to the left
    int right = 1;
    for (int i = n - 1; i >= 0; i--) {
        res[i] *= right;                                    // multiply by product to the right
        right *= a[i];
    }
    return res;
}

// Trapping Rain Water - two pointers, O(n) time, O(1) space
static int trap(int[] h) {
    int l = 0, r = h.length - 1, leftMax = 0, rightMax = 0, water = 0;
    while (l < r) {
        if (h[l] < h[r]) {
            leftMax = Math.max(leftMax, h[l]);
            water += leftMax - h[l];
            l++;
        } else {
            rightMax = Math.max(rightMax, h[r]);
            water += rightMax - h[r];
            r--;
        }
    }
    return water;
}

// Next Permutation (in place)
static void nextPermutation(int[] a) {
    int i = a.length - 2;
    while (i >= 0 && a[i] >= a[i + 1]) i--;                 // rightmost ascent
    if (i >= 0) {
        int j = a.length - 1;
        while (a[j] <= a[i]) j--;                           // rightmost element larger than a[i]
        int t = a[i]; a[i] = a[j]; a[j] = t;
    }
    reverse(a, i + 1, a.length - 1);                        // smallest suffix order
}

// Rotate array right by k - three reversals
static void rotate(int[] a, int k) {
    k %= a.length;
    reverse(a, 0, a.length - 1);
    reverse(a, 0, k - 1);
    reverse(a, k, a.length - 1);
}
private static void reverse(int[] a, int l, int r) {
    while (l < r) { int t = a[l]; a[l++] = a[r]; a[r--] = t; }
}

// First Missing Positive: put value x at index x-1, O(n) time, O(1) space
static int firstMissingPositive(int[] a) {
    int n = a.length;
    for (int i = 0; i < n; i++)
        while (a[i] > 0 && a[i] <= n && a[a[i] - 1] != a[i]) {
            int t = a[a[i] - 1]; a[a[i] - 1] = a[i]; a[i] = t;
        }
    for (int i = 0; i < n; i++) if (a[i] != i + 1) return i + 1;
    return n + 1;
}`,
      codeLanguage: "java",
      tags: ["Array", "Kadane", "Trapping Rain Water", "Next Permutation", "In-place", "Prefix Product"],
      difficulty: "medium",
      source: "LeetCode",
    },
  ],
};
