// ============================================================
// ALGORITHMS — PART 2: ADVANCED & PATTERNS
// Backtracking, DP, Graphs, Shortest Path, Union-Find/Trie, Trees,
// LRU Cache, Bit tricks, Greedy/Intervals, Strings, Strategy
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

export const ALGO_ADVANCED_TOPIC: KnowledgeTopic = {
  id: "algorithms-advanced",
  title: "Algorithms — Advanced Patterns",
  icon: "🧠",
  color: "#8b5cf6",
  description: "Backtracking, Dynamic Programming, Graphs, Dijkstra, Union-Find, Trie, Trees, LRU, Greedy",
  qnas: [
    // ───────────────────────── Backtracking ─────────────────────────
    {
      id: "algo-10",
      question: "What is the Backtracking template? Solve Subsets, Permutations and N-Queens.",
      answer:
        "Backtracking = **DFS over a decision tree** with choose → explore → un-choose, pruning branches that violate constraints. Template: `if (goal) record(copy of path); for (choice : choices) { if (!valid) continue; make; recurse; undo; }`. **Subsets**: for each index decide include/exclude (or loop from `start`) → 2ⁿ results. **Permutations**: track a `used[]` array → n! results. **Combination Sum**: pass `start` to avoid duplicates and reuse the same index if repeats are allowed. **Duplicates in input**: sort first and skip `nums[i] == nums[i-1]` at the same depth. **N-Queens**: place one queen per row and keep three boolean sets — columns, diagonals (`r - c`) and anti-diagonals (`r + c`) → O(n!) worst-case but heavily pruned. Always **copy** the path when saving (`new ArrayList<>(path)`). Complexity is output-sensitive: O(n · 2ⁿ) for subsets, O(n · n!) for permutations.",
      code: `// Subsets - O(n * 2^n)
static List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    backtrack(nums, 0, new ArrayList<>(), res);
    return res;
}
private static void backtrack(int[] nums, int start, List<Integer> path, List<List<Integer>> res) {
    res.add(new ArrayList<>(path));                    // every node is a valid subset
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);                             // choose
        backtrack(nums, i + 1, path, res);             // explore
        path.remove(path.size() - 1);                  // un-choose
    }
}

// Permutations - O(n * n!)
static List<List<Integer>> permute(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    permute(nums, new boolean[nums.length], new ArrayList<>(), res);
    return res;
}
private static void permute(int[] nums, boolean[] used, List<Integer> path, List<List<Integer>> res) {
    if (path.size() == nums.length) { res.add(new ArrayList<>(path)); return; }
    for (int i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true; path.add(nums[i]);
        permute(nums, used, path, res);
        path.remove(path.size() - 1); used[i] = false;
    }
}

// Combination Sum (reuse allowed) - pass i, not i + 1
private static void combo(int[] c, int remain, int start, List<Integer> path, List<List<Integer>> res) {
    if (remain == 0) { res.add(new ArrayList<>(path)); return; }
    for (int i = start; i < c.length && c[i] <= remain; i++) {   // c is sorted -> prune
        path.add(c[i]);
        combo(c, remain - c[i], i, path, res);
        path.remove(path.size() - 1);
    }
}

// N-Queens: count solutions
static int totalNQueens(int n) { return place(0, n, new boolean[n], new boolean[2 * n], new boolean[2 * n]); }
private static int place(int row, int n, boolean[] cols, boolean[] d1, boolean[] d2) {
    if (row == n) return 1;
    int count = 0;
    for (int c = 0; c < n; c++) {
        int a = row - c + n, b = row + c;              // diagonal ids
        if (cols[c] || d1[a] || d2[b]) continue;       // attacked -> prune
        cols[c] = d1[a] = d2[b] = true;
        count += place(row + 1, n, cols, d1, d2);
        cols[c] = d1[a] = d2[b] = false;
    }
    return count;
}`,
      codeLanguage: "java",
      tags: ["Backtracking", "Recursion", "Subsets", "Permutations", "N-Queens", "Pruning"],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────────── Dynamic programming ─────────────────────────
    {
      id: "algo-11",
      question: "How do you approach Dynamic Programming? Explain top-down vs bottom-up with Coin Change, LCS, 0/1 Knapsack and House Robber.",
      answer:
        "DP applies when a problem has **overlapping subproblems** and **optimal substructure**. Recipe: (1) define the **state** `dp[i]` (what does it mean?), (2) write the **transition**, (3) set **base cases**, (4) decide the **order** and answer cell, (5) optimize **space**. **Top-down** = recursion + memoization (`HashMap`/array) — easy to derive, risk of deep recursion. **Bottom-up** = tabulation loops — faster, easy to compress. Families: 1D linear (Climbing Stairs, House Robber, LIS), unbounded knapsack (Coin Change — loop coins, forward capacity), 0/1 knapsack (loop capacity **backwards** in a 1D array so an item is used once), 2D on two strings (LCS, Edit Distance), grid paths, interval DP, bitmask DP. Complexity = (#states) × (transition cost). Greedy ≠ DP: use DP when local choices can't be proven optimal. Many DP rows depend only on the previous row/two values → reduce O(n·m) space to O(m) or O(1).",
      code: `// House Robber - 1D DP with O(1) space
static int rob(int[] nums) {
    int prev = 0, cur = 0;                              // dp[i-2], dp[i-1]
    for (int n : nums) {
        int next = Math.max(cur, prev + n);             // skip vs take
        prev = cur; cur = next;
    }
    return cur;
}

// Coin Change (min coins) - unbounded knapsack, bottom-up  O(amount * coins)
static int coinChange(int[] coins, int amount) {
    int[] dp = new int[amount + 1];
    Arrays.fill(dp, amount + 1);                        // "infinity"
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    return dp[amount] > amount ? -1 : dp[amount];
}

// Longest Common Subsequence - 2D DP  O(n * m)
static int lcs(String a, String b) {
    int[][] dp = new int[a.length() + 1][b.length() + 1];
    for (int i = 1; i <= a.length(); i++)
        for (int j = 1; j <= b.length(); j++)
            dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1)
                ? dp[i - 1][j - 1] + 1
                : Math.max(dp[i - 1][j], dp[i][j - 1]);
    return dp[a.length()][b.length()];
}

// 0/1 Knapsack - 1D array, capacity loop goes BACKWARDS (each item once)
static int knapsack(int[] w, int[] v, int cap) {
    int[] dp = new int[cap + 1];
    for (int i = 0; i < w.length; i++)
        for (int c = cap; c >= w[i]; c--)
            dp[c] = Math.max(dp[c], dp[c - w[i]] + v[i]);
    return dp[cap];
}

// Top-down with memoization: ways to climb n stairs (1 or 2 steps)
static long climb(int n, long[] memo) {
    if (n <= 1) return 1;
    if (memo[n] != 0) return memo[n];                   // already solved
    return memo[n] = climb(n - 1, memo) + climb(n - 2, memo);
}
// Pitfall: do NOT call map.computeIfAbsent recursively on the same HashMap -
// it throws ConcurrentModificationException (Java 9+). Use get/put or an array.`,
      codeLanguage: "java",
      tags: ["Dynamic Programming", "Memoization", "Knapsack", "LCS", "Coin Change", "Tabulation"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Graph traversal ─────────────────────────
    {
      id: "algo-12",
      question: "BFS vs DFS — when to use each? Show Number of Islands, shortest path in an unweighted graph and Topological Sort.",
      answer:
        "Both are O(V + E). **BFS** (queue) explores level by level → gives the **shortest path in unweighted graphs**, minimum steps/moves, nearest-X problems; space O(width). **DFS** (recursion/stack) goes deep → connected components, path existence, cycle detection, backtracking, topological sort; space O(depth). Always keep a **visited** set/array (mark when enqueuing in BFS to avoid duplicates). Represent graphs as an **adjacency list** (`List<List<Integer>>`) — a matrix costs O(V²). **Grid problems** = implicit graph with 4/8 directions. **Topological sort** (DAG only): **Kahn's algorithm** — repeatedly remove nodes with in-degree 0; if fewer than V nodes were removed → there is a **cycle** (e.g. Course Schedule). **Multi-source BFS** (rotting oranges, 01-matrix): enqueue all sources first. **Bipartite check**: BFS/DFS 2-coloring. Undirected cycle detection: DFS with parent or Union-Find; directed: 3-color DFS or Kahn.",
      code: `// DFS on a grid: number of islands  O(R * C)
static int numIslands(char[][] g) {
    int count = 0;
    for (int r = 0; r < g.length; r++)
        for (int c = 0; c < g[0].length; c++)
            if (g[r][c] == '1') { count++; sink(g, r, c); }
    return count;
}
private static void sink(char[][] g, int r, int c) {
    if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] != '1') return;
    g[r][c] = '0';                                     // mark visited
    sink(g, r + 1, c); sink(g, r - 1, c); sink(g, r, c + 1); sink(g, r, c - 1);
}

// BFS: shortest path length in a grid from top-left to bottom-right (0 = open)
static int shortestPath(int[][] grid) {
    int n = grid.length, m = grid[0].length;
    if (grid[0][0] == 1 || grid[n - 1][m - 1] == 1) return -1;
    int[][] dirs = {{1,0},{-1,0},{0,1},{0,-1}};
    boolean[][] seen = new boolean[n][m];
    Deque<int[]> q = new ArrayDeque<>();
    q.offer(new int[]{0, 0, 1}); seen[0][0] = true;    // row, col, distance
    while (!q.isEmpty()) {
        int[] cur = q.poll();
        if (cur[0] == n - 1 && cur[1] == m - 1) return cur[2];
        for (int[] d : dirs) {
            int nr = cur[0] + d[0], nc = cur[1] + d[1];
            if (nr >= 0 && nc >= 0 && nr < n && nc < m && grid[nr][nc] == 0 && !seen[nr][nc]) {
                seen[nr][nc] = true;                   // mark on ENQUEUE
                q.offer(new int[]{nr, nc, cur[2] + 1});
            }
        }
    }
    return -1;
}

// Topological sort (Kahn) - also detects cycles (Course Schedule)
static List<Integer> topoSort(int n, int[][] edges) {   // edge {a, b}: a -> b
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    int[] indeg = new int[n];
    for (int[] e : edges) { adj.get(e[0]).add(e[1]); indeg[e[1]]++; }

    Deque<Integer> q = new ArrayDeque<>();
    for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);

    List<Integer> order = new ArrayList<>();
    while (!q.isEmpty()) {
        int u = q.poll();
        order.add(u);
        for (int v : adj.get(u)) if (--indeg[v] == 0) q.offer(v);
    }
    return order.size() == n ? order : List.of();       // empty => cycle exists
}`,
      codeLanguage: "java",
      tags: ["Graph", "BFS", "DFS", "Topological Sort", "Grid", "Cycle Detection", "Kahn"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Shortest path ─────────────────────────
    {
      id: "algo-13",
      question: "Compare Dijkstra, Bellman-Ford, Floyd-Warshall and A*. Which shortest-path algorithm do you pick?",
      answer:
        "**BFS**: unweighted, O(V+E). **0-1 BFS**: weights 0/1 with a deque. **Dijkstra**: non-negative weights, greedy with a min-heap → **O((V+E) log V)**; fails with negative edges. Skip stale heap entries (`d > dist[u]`). **Bellman-Ford**: relax all edges V−1 times → **O(V·E)**, handles **negative weights** and detects **negative cycles** (an extra pass still relaxes). Used for 'at most K stops' (Cheapest Flights Within K Stops) by limiting iterations. **Floyd-Warshall**: all-pairs, **O(V³)**, DP over intermediate nodes — fine for V ≤ ~400. **A-star**: Dijkstra + admissible heuristic `f = g + h` for goal-directed search (maps, games). **Minimum Spanning Tree** (different problem): **Kruskal** (sort edges + Union-Find, O(E log E)) or **Prim** (heap, O(E log V)). Real-world: Dijkstra = OSPF routing, network delay problems.",
      code: `// Dijkstra with a min-heap  O((V + E) log V)
static int[] dijkstra(List<int[]>[] graph, int src) {      // graph[u] = list of {v, weight}
    int[] dist = new int[graph.length];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;
    PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(x -> x[1]));
    pq.offer(new int[]{src, 0});

    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        int u = cur[0], d = cur[1];
        if (d > dist[u]) continue;                     // stale entry - skip
        for (int[] e : graph[u]) {
            int v = e[0], nd = d + e[1];
            if (nd < dist[v]) {
                dist[v] = nd;
                pq.offer(new int[]{v, nd});
            }
        }
    }
    return dist;                                       // MAX_VALUE => unreachable
}

// Bellman-Ford: handles negative edges, detects negative cycle  O(V * E)
static int[] bellmanFord(int n, int[][] edges, int src) {  // edge {u, v, w}
    long INF = Long.MAX_VALUE / 2;
    long[] dist = new long[n];
    Arrays.fill(dist, INF);
    dist[src] = 0;
    for (int i = 0; i < n - 1; i++) {
        boolean changed = false;
        for (int[] e : edges)
            if (dist[e[0]] != INF && dist[e[0]] + e[2] < dist[e[1]]) {
                dist[e[1]] = dist[e[0]] + e[2];
                changed = true;
            }
        if (!changed) break;                           // early exit
    }
    for (int[] e : edges)                              // one more pass => negative cycle?
        if (dist[e[0]] != INF && dist[e[0]] + e[2] < dist[e[1]])
            throw new IllegalStateException("Negative cycle");
    int[] res = new int[n];
    for (int i = 0; i < n; i++) res[i] = dist[i] >= INF ? -1 : (int) dist[i];
    return res;
}

// Floyd-Warshall: all pairs  O(V^3)
static void floyd(int[][] d) {                         // d[i][j] = INF if no edge (use ~1e9)
    int n = d.length;
    for (int k = 0; k < n; k++)                        // intermediate node OUTERMOST
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
}`,
      codeLanguage: "java",
      tags: ["Dijkstra", "Bellman-Ford", "Floyd-Warshall", "Shortest Path", "A*", "MST", "Graph"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Union-Find & Trie ─────────────────────────
    {
      id: "algo-14",
      question: "Explain Union-Find (Disjoint Set Union) with Kruskal's MST, and the Trie (prefix tree).",
      answer:
        "**Union-Find** maintains disjoint sets with `find(x)` (representative) and `union(a, b)`. Two optimizations make both operations **~O(α(n)) ≈ O(1)**: **path compression** (flatten the tree during `find`) and **union by rank/size**. Use for connected components, 'are X and Y connected?', **cycle detection in undirected graphs**, Number of Provinces, Accounts Merge, and **Kruskal's MST** (sort edges by weight; add edge if endpoints are in different sets). **Trie**: tree where each edge is a character; insert/search/startsWith in **O(L)** (L = word length) independent of the number of words. Use for autocomplete, prefix search, spell check, word search II, IP routing (longest prefix match), and XOR-max problems (binary trie). Trade-off vs `HashSet<String>`: Trie supports prefix queries and shares prefixes but uses more memory (26 pointers/node — use `HashMap` children for large alphabets).",
      code: `// Union-Find with path compression + union by size
class UnionFind {
    private final int[] parent, size;
    int components;

    UnionFind(int n) {
        parent = new int[n]; size = new int[n]; components = n;
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    int find(int x) {
        if (parent[x] != x) parent[x] = find(parent[x]);   // path compression
        return parent[x];
    }
    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;                        // already connected (cycle!)
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra; size[ra] += size[rb];             // attach smaller under larger
        components--;
        return true;
    }
}

// Kruskal's Minimum Spanning Tree  O(E log E)
static int kruskal(int n, int[][] edges) {                 // edge {u, v, w}
    Arrays.sort(edges, Comparator.comparingInt(e -> e[2]));
    UnionFind uf = new UnionFind(n);
    int total = 0, used = 0;
    for (int[] e : edges) {
        if (uf.union(e[0], e[1])) { total += e[2]; used++; }
        if (used == n - 1) break;
    }
    return used == n - 1 ? total : -1;                     // -1 => graph is disconnected
}

// Trie (lowercase a-z)
class Trie {
    private static class Node { Node[] next = new Node[26]; boolean end; }
    private final Node root = new Node();

    void insert(String word) {
        Node cur = root;
        for (char ch : word.toCharArray()) {
            int i = ch - 'a';
            if (cur.next[i] == null) cur.next[i] = new Node();
            cur = cur.next[i];
        }
        cur.end = true;
    }
    boolean search(String word)      { Node n = find(word); return n != null && n.end; }
    boolean startsWith(String prefix) { return find(prefix) != null; }

    private Node find(String s) {
        Node cur = root;
        for (char ch : s.toCharArray()) {
            cur = cur.next[ch - 'a'];
            if (cur == null) return null;
        }
        return cur;
    }
}`,
      codeLanguage: "java",
      tags: ["Union Find", "Disjoint Set", "Kruskal", "MST", "Trie", "Prefix Tree", "Autocomplete"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Trees ─────────────────────────
    {
      id: "algo-15",
      question: "Binary Tree & BST interview essentials: traversals, level order, validate BST, LCA, height/diameter.",
      answer:
        "**Traversals**: preorder (root-L-R), **inorder** (L-root-R — yields **sorted order for a BST**), postorder (L-R-root, children before parent — use for height/delete), level-order (BFS with a queue). Recursion is natural; iterative inorder uses an explicit stack. **Validate BST**: pass down `(min, max)` bounds — checking only `left < node < right` is the classic bug; use `long` bounds to handle `Integer.MIN_VALUE`. **LCA** (general tree): post-order — if left and right both return non-null, current node is the LCA; **in a BST** walk down comparing values (O(h)). **Height/diameter**: postorder returning height while updating a global best (diameter = max over nodes of `leftH + rightH`). Complexities: O(n) time, O(h) space (h = log n balanced, n skewed). Balanced BSTs (AVL, Red-Black — `TreeMap`) keep h = O(log n). Also know: **serialize/deserialize**, **path sum**, **invert tree**, **kth smallest in BST** (inorder counter), and **Morris traversal** (O(1) space).",
      code: `class TreeNode { int val; TreeNode left, right; TreeNode(int v) { val = v; } }

// Iterative inorder (explicit stack)
static List<Integer> inorder(TreeNode root) {
    List<Integer> res = new ArrayList<>();
    Deque<TreeNode> st = new ArrayDeque<>();
    TreeNode cur = root;
    while (cur != null || !st.isEmpty()) {
        while (cur != null) { st.push(cur); cur = cur.left; }   // go far left
        cur = st.pop();
        res.add(cur.val);                                       // visit
        cur = cur.right;
    }
    return res;
}

// Level-order traversal (BFS by levels)
static List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> res = new ArrayList<>();
    if (root == null) return res;
    Queue<TreeNode> q = new ArrayDeque<>();
    q.offer(root);
    while (!q.isEmpty()) {
        int size = q.size();                                    // snapshot of this level
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode n = q.poll();
            level.add(n.val);
            if (n.left != null)  q.offer(n.left);
            if (n.right != null) q.offer(n.right);
        }
        res.add(level);
    }
    return res;
}

// Validate BST with bounds
static boolean isValidBST(TreeNode n, long lo, long hi) {
    if (n == null) return true;
    if (n.val <= lo || n.val >= hi) return false;
    return isValidBST(n.left, lo, n.val) && isValidBST(n.right, n.val, hi);
}
// call: isValidBST(root, Long.MIN_VALUE, Long.MAX_VALUE)

// Lowest Common Ancestor (binary tree)
static TreeNode lca(TreeNode root, TreeNode p, TreeNode q) {
    if (root == null || root == p || root == q) return root;
    TreeNode l = lca(root.left, p, q), r = lca(root.right, p, q);
    return (l != null && r != null) ? root : (l != null ? l : r);
}

// Diameter of binary tree (edges on the longest path)
private static int diameter;
static int diameterOfBinaryTree(TreeNode root) { diameter = 0; height(root); return diameter; }
private static int height(TreeNode n) {
    if (n == null) return 0;
    int l = height(n.left), r = height(n.right);
    diameter = Math.max(diameter, l + r);                       // path through this node
    return 1 + Math.max(l, r);
}`,
      codeLanguage: "java",
      tags: ["Binary Tree", "BST", "Traversal", "Level Order", "LCA", "Diameter", "Recursion"],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────────── LRU ─────────────────────────
    {
      id: "algo-16",
      question: "Design an LRU Cache with O(1) get and put. What about LFU?",
      answer:
        "**LRU** evicts the **least recently used** entry. O(1) needs two structures: a **HashMap** (key → node) for lookup and a **doubly linked list** ordering entries by recency (most recent at head, eviction at tail). On `get`: move node to head. On `put`: update or insert at head; if over capacity remove the tail node and its map entry. Sentinel `head/tail` nodes remove null checks. **Java shortcut**: `LinkedHashMap(capacity, 0.75f, accessOrder = true)` + override `removeEldestEntry` — good in production, but interviewers usually want the manual version. Not thread-safe → wrap with `Collections.synchronizedMap` or use **Caffeine** (W-TinyLFU) in real systems. **LFU** evicts the least frequently used (ties → least recent): `Map<key, node>` + `Map<freq, doubly-linked-list>` + `minFreq` for O(1) ops. Redis offers approximated LRU/LFU via sampling. Related designs: **Min Stack, Time-based KV store, Iterator, Rate limiter (sliding window), Twitter feed (merge K via heap)**.",
      code: `// 1) Production shortcut
class LRUCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;
    LRUCache(int capacity) {
        super(capacity, 0.75f, true);                     // true = access order
        this.capacity = capacity;
    }
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;                         // evict LRU automatically
    }
}

// 2) Interview version: HashMap + doubly linked list, O(1) everything
class LRUCacheManual {
    private static class Node {
        int key, val; Node prev, next;
        Node(int k, int v) { key = k; val = v; }
    }
    private final int capacity;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0), tail = new Node(0, 0);   // sentinels

    LRUCacheManual(int capacity) {
        this.capacity = capacity;
        head.next = tail; tail.prev = head;
    }
    public int get(int key) {
        Node n = map.get(key);
        if (n == null) return -1;
        remove(n); addFirst(n);                           // mark as most recent
        return n.val;
    }
    public void put(int key, int value) {
        Node n = map.get(key);
        if (n != null) { n.val = value; remove(n); addFirst(n); return; }
        if (map.size() == capacity) {
            Node lru = tail.prev;
            remove(lru); map.remove(lru.key);             // evict
        }
        n = new Node(key, value);
        map.put(key, n); addFirst(n);
    }
    private void remove(Node n) { n.prev.next = n.next; n.next.prev = n.prev; }
    private void addFirst(Node n) {
        n.next = head.next; n.prev = head;
        head.next.prev = n; head.next = n;
    }
}`,
      codeLanguage: "java",
      tags: ["LRU Cache", "LFU", "LinkedHashMap", "Doubly Linked List", "Design", "Caching"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Bits & math ─────────────────────────
    {
      id: "algo-17",
      question: "What are the most useful bit manipulation and math tricks (XOR, n & (n-1), GCD, Sieve, fast power)?",
      answer:
        "**Bit tricks**: `x & 1` odd check; `x << k` = ×2ᵏ; `x >> k` arithmetic shift vs `x >>> k` **unsigned** shift (Java-specific); `x & (x - 1)` clears the **lowest set bit** (count bits in O(#ones); power of two test `x > 0 && (x & (x-1)) == 0`); `x & -x` isolates the lowest set bit; **XOR**: `a ^ a = 0`, `a ^ 0 = a`, commutative → Single Number finds the unpaired element in O(1) space, swap without temp; **bitmask** subsets of n ≤ 20 elements via `0..(1<<n)-1`; `Integer.bitCount`, `Long.numberOfTrailingZeros`. **Math**: **GCD** via Euclid O(log min(a,b)); `lcm = a / gcd * b` (divide first to avoid overflow); **Sieve of Eratosthenes** finds all primes ≤ n in O(n log log n); primality by trial division up to √n; **fast exponentiation** O(log e) with modulo (used with `1e9+7`); `(a * b) % mod` needs `long`; Java `%` can be negative → `((x % m) + m) % m`; `Math.floorMod`.",
      code: `// XOR: find the number that appears once (others twice)  O(n) time, O(1) space
static int singleNumber(int[] nums) {
    int x = 0;
    for (int n : nums) x ^= n;
    return x;
}

// Power of two / count set bits (Brian Kernighan)
static boolean isPowerOfTwo(int n) { return n > 0 && (n & (n - 1)) == 0; }
static int countBits(int n) {
    int c = 0;
    while (n != 0) { n &= n - 1; c++; }               // clear lowest set bit each loop
    return c;
}

// Enumerate all subsets with a bitmask (n <= ~20)
static void allSubsets(int[] a) {
    int n = a.length;
    for (int mask = 0; mask < (1 << n); mask++) {
        List<Integer> subset = new ArrayList<>();
        for (int i = 0; i < n; i++)
            if ((mask & (1 << i)) != 0) subset.add(a[i]);
    }
}

// GCD / LCM
static long gcd(long a, long b) { return b == 0 ? a : gcd(b, a % b); }
static long lcm(long a, long b) { return a / gcd(a, b) * b; }

// Sieve of Eratosthenes  O(n log log n)
static boolean[] sieve(int n) {
    boolean[] composite = new boolean[n + 1];
    for (long i = 2; i * i <= n; i++)
        if (!composite[(int) i])
            for (long j = i * i; j <= n; j += i) composite[(int) j] = true;
    return composite;                                  // !composite[k] && k >= 2 => prime
}

// Fast modular exponentiation  O(log e)
static long power(long base, long exp, long mod) {
    long result = 1; base %= mod;
    while (exp > 0) {
        if ((exp & 1) == 1) result = result * base % mod;
        base = base * base % mod;
        exp >>= 1;
    }
    return result;
}

// Java: >> keeps sign, >>> fills with zeros
System.out.println(-8 >> 1);    // -4
System.out.println(-8 >>> 28);  // 15`,
      codeLanguage: "java",
      tags: ["Bit Manipulation", "XOR", "GCD", "Sieve", "Modular Arithmetic", "Bitmask"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Greedy & intervals ─────────────────────────
    {
      id: "algo-18",
      question: "When does a Greedy algorithm work? Solve Merge Intervals, Non-overlapping Intervals and Jump Game; why does greedy fail for Coin Change?",
      answer:
        "**Greedy** makes the locally best choice at each step and never reconsiders. It is correct only when the problem has the **greedy-choice property** and **optimal substructure** — prove with an exchange argument (swapping an optimal solution's choice for the greedy one does not make it worse). Typical greedy problems: **interval scheduling** (sort by **end time** to maximize number of non-overlapping intervals), **merge intervals** (sort by **start**), **Jump Game** (track farthest reachable index), **Gas Station**, **Huffman coding**, **fractional knapsack**, Dijkstra/Prim/Kruskal (greedy on graphs), meeting rooms II (heap of end times). **Counter-example**: coins {1, 3, 4}, amount 6 — greedy picks 4+1+1 = 3 coins but optimal is 3+3 = 2 coins → needs **DP**. 0/1 knapsack likewise requires DP. Most greedy solutions are dominated by a sort: **O(n log n)**.",
      code: `// Merge Intervals  O(n log n) - sort by start
static int[][] merge(int[][] intervals) {
    Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
    List<int[]> res = new ArrayList<>();
    for (int[] cur : intervals) {
        if (res.isEmpty() || res.get(res.size() - 1)[1] < cur[0]) {
            res.add(cur);                                       // no overlap
        } else {
            int[] last = res.get(res.size() - 1);
            last[1] = Math.max(last[1], cur[1]);                // extend
        }
    }
    return res.toArray(new int[0][]);
}

// Min removals to make intervals non-overlapping - sort by END, keep earliest-finishing
static int eraseOverlapIntervals(int[][] intervals) {
    Arrays.sort(intervals, (a, b) -> Integer.compare(a[1], b[1]));
    int kept = 0, end = Integer.MIN_VALUE;
    for (int[] in : intervals) {
        if (in[0] >= end) { kept++; end = in[1]; }
    }
    return intervals.length - kept;
}

// Jump Game: can we reach the last index?  O(n)
static boolean canJump(int[] nums) {
    int reach = 0;
    for (int i = 0; i < nums.length; i++) {
        if (i > reach) return false;                            // gap we cannot cross
        reach = Math.max(reach, i + nums[i]);
    }
    return true;
}

// Meeting Rooms II: min rooms using a min-heap of end times
static int minMeetingRooms(int[][] meetings) {
    Arrays.sort(meetings, (a, b) -> Integer.compare(a[0], b[0]));
    PriorityQueue<Integer> ends = new PriorityQueue<>();
    for (int[] m : meetings) {
        if (!ends.isEmpty() && ends.peek() <= m[0]) ends.poll(); // reuse a free room
        ends.offer(m[1]);
    }
    return ends.size();
}

// Greedy FAILS: coins {1,3,4}, amount 6
// greedy: 4+1+1 = 3 coins   |   optimal: 3+3 = 2 coins  -> use DP`,
      codeLanguage: "java",
      tags: ["Greedy", "Intervals", "Merge Intervals", "Jump Game", "Exchange Argument", "Meeting Rooms"],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────────── Strings ─────────────────────────
    {
      id: "algo-19",
      question: "String algorithms: KMP pattern matching, longest palindromic substring, and when to use Rabin-Karp / Manacher?",
      answer:
        "Naive substring search is O(n·m). **KMP** precomputes the **LPS** (longest proper prefix that is also a suffix) array for the pattern so the text pointer **never moves backwards** → O(n + m) time, O(m) space. **Rabin-Karp** uses a **rolling hash** to compare windows in O(1) → O(n + m) avg, good for multi-pattern search and plagiarism detection (verify on hash match to avoid collisions). **Z-algorithm** is a similar linear alternative. **Longest palindromic substring**: expand around center O(n²) time / O(1) space (2n−1 centers) — the usual interview answer; DP O(n²) space; **Manacher** O(n). Other staples: **anagram check** with a 26-int count array, **sliding-window** over strings, `String.indexOf` (naive, fine for short input), **Edit Distance** (DP), **Longest Common Prefix**, reverse words, string compression, **Trie** for prefix problems. Prefer `char[]`/`StringBuilder` for in-place manipulation since `String` is immutable.",
      code: `// KMP: build the LPS table
static int[] buildLps(String p) {
    int[] lps = new int[p.length()];
    for (int i = 1, len = 0; i < p.length(); ) {
        if (p.charAt(i) == p.charAt(len)) lps[i++] = ++len;
        else if (len > 0) len = lps[len - 1];          // fall back, do not advance i
        else lps[i++] = 0;
    }
    return lps;
}

// KMP search: first index of pattern in text, or -1  O(n + m)
static int kmpSearch(String text, String p) {
    if (p.isEmpty()) return 0;
    int[] lps = buildLps(p);
    for (int i = 0, j = 0; i < text.length(); ) {
        if (text.charAt(i) == p.charAt(j)) {
            i++; j++;
            if (j == p.length()) return i - j;         // full match
        } else if (j > 0) {
            j = lps[j - 1];                            // reuse previous match info
        } else {
            i++;
        }
    }
    return -1;
}

// Longest palindromic substring - expand around center  O(n^2), O(1) space
static String longestPalindrome(String s) {
    int start = 0, end = 0;
    for (int c = 0; c < s.length(); c++) {
        int len = Math.max(expand(s, c, c), expand(s, c, c + 1));   // odd, even
        if (len > end - start + 1) {
            start = c - (len - 1) / 2;
            end = c + len / 2;
        }
    }
    return s.substring(start, end + 1);
}
private static int expand(String s, int l, int r) {
    while (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) { l--; r++; }
    return r - l - 1;
}

// Valid anagram with a count array  O(n)
static boolean isAnagram(String a, String b) {
    if (a.length() != b.length()) return false;
    int[] cnt = new int[26];
    for (int i = 0; i < a.length(); i++) { cnt[a.charAt(i) - 'a']++; cnt[b.charAt(i) - 'a']--; }
    for (int c : cnt) if (c != 0) return false;
    return true;
}

// Edit distance (Levenshtein) - classic 2D DP  O(n * m)
static int editDistance(String a, String b) {
    int[][] dp = new int[a.length() + 1][b.length() + 1];
    for (int i = 0; i <= a.length(); i++) dp[i][0] = i;
    for (int j = 0; j <= b.length(); j++) dp[0][j] = j;
    for (int i = 1; i <= a.length(); i++)
        for (int j = 1; j <= b.length(); j++)
            dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1)
                ? dp[i - 1][j - 1]
                : 1 + Math.min(dp[i - 1][j - 1], Math.min(dp[i - 1][j], dp[i][j - 1]));
    return dp[a.length()][b.length()];
}`,
      codeLanguage: "java",
      tags: ["String", "KMP", "Palindrome", "Rabin-Karp", "Manacher", "Edit Distance", "Anagram"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Strategy ─────────────────────────
    {
      id: "algo-20",
      question: "What framework should I use to solve an unseen coding problem in an interview, and how do I map constraints/keywords to a pattern?",
      answer:
        "**UMPIRE-style framework**: (1) **Understand** — restate, ask about input size, duplicates, negatives, empty input, sorted?; (2) **Match** the pattern; (3) **Plan** — brute force first, state its complexity, then optimize; (4) **Implement** cleanly with meaningful names; (5) **Review** — dry-run with a small example plus edge cases (empty, single element, all equal, max values/overflow); (6) **Evaluate** time & space. **Think aloud** throughout. **Constraint → complexity**: n ≤ 10 → O(n!), n ≤ 20 → O(2ⁿ), n ≤ 500 → O(n³), n ≤ 5000 → O(n²), n ≤ 10⁵–10⁶ → O(n log n)/O(n), n ≤ 10⁹ → O(log n)/O(1). **Keyword → pattern**: sorted array / find x → binary search / two pointers; contiguous subarray/substring → sliding window / prefix sum; top/kth → heap / quickselect; all combinations/permutations → backtracking; min/max/count ways with choices → DP; shortest path / levels → BFS; connectivity / groups → DFS / Union-Find; dependencies / ordering → topological sort; prefix / dictionary → Trie; next greater → monotonic stack; intervals → sort + greedy; design O(1) ops → HashMap + linked list / heap.",
      tags: ["Interview Strategy", "Problem Solving", "Patterns", "Complexity", "UMPIRE", "Study Plan"],
      difficulty: "easy",
      source: "LeetCode",
    },
  ],
};
