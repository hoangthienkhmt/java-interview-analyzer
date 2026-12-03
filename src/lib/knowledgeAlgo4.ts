// ============================================================
// ALGORITHMS — PART 4: MASTERY & PATTERN DEEP-DIVES
// Monotonic deque, advanced BFS/MST, interval & string DP, advanced backtracking,
// linked-list & tree construction, number theory, probabilistic structures,
// complexity analysis, heap + greedy scheduling
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

export const ALGO_MASTERY_TOPIC: KnowledgeTopic = {
  id: "algorithms-mastery",
  title: "Algorithms — Mastery & Patterns",
  icon: "🧠",
  color: "#d946ef",
  description: "Monotonic Deque, 0-1 BFS, Interval DP, Sudoku, Number Theory, Bloom Filter, Master Theorem, Heap+Greedy",
  qnas: [
    // ───────────────────────── Monotonic deque ─────────────────────────
    {
      id: "algo-31",
      question: "How does a Monotonic Deque solve Sliding Window Maximum? Also show Largest Rectangle in Histogram and Shortest Subarray with Sum at least K.",
      answer:
        "A **monotonic deque** stores **indices** whose values are kept in strictly decreasing (or increasing) order, so the front is always the current window's max (or min). For each new element: (1) **pop the front** if its index left the window, (2) **pop from the back** while the back value is ≤ the new value — those elements can never be a maximum again because the new one is both larger and **newer**, (3) push the new index. Each index is pushed/popped once → **O(n) total** (vs O(n log k) with a heap/TreeMap). The same idea with a **monotonic stack** gives **Largest Rectangle in Histogram**: when a bar is popped (a shorter bar arrives), its width extends from the new stack top to the current index — O(n); **Maximal Rectangle** reuses it row by row. **Shortest Subarray with Sum ≥ K** (array may contain **negatives**, so plain sliding window fails): build prefix sums and keep a deque of indices with **increasing prefix values**; pop the front while `P[i] − P[front] ≥ K` (record the length), pop the back while `P[back] ≥ P[i]`. Other uses: **Jump Game VI / Constrained Subsequence Sum** (DP optimized with a deque), **Longest Subarray with |a−b| ≤ limit** (two deques: max and min). Mental model: *'the deque keeps only candidates that could still become the answer'*.",
      code: `// Sliding Window Maximum  O(n)
static int[] maxSlidingWindow(int[] nums, int k) {
    int n = nums.length;
    int[] res = new int[n - k + 1];
    Deque<Integer> dq = new ArrayDeque<>();                 // indices, values strictly decreasing
    for (int i = 0; i < n; i++) {
        if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();      // out of window
        while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast(); // dominated
        dq.offerLast(i);
        if (i >= k - 1) res[i - k + 1] = nums[dq.peekFirst()];
    }
    return res;
}

// Largest Rectangle in Histogram  O(n) - monotonic increasing stack
static int largestRectangleArea(int[] h) {
    Deque<Integer> st = new ArrayDeque<>();                 // indices of increasing heights
    int best = 0, n = h.length;
    for (int i = 0; i <= n; i++) {
        int cur = (i == n) ? 0 : h[i];                      // sentinel flushes the stack
        while (!st.isEmpty() && h[st.peek()] >= cur) {
            int height = h[st.pop()];
            int left = st.isEmpty() ? -1 : st.peek();       // first smaller bar on the left
            best = Math.max(best, height * (i - left - 1)); // i = first smaller bar on the right
        }
        st.push(i);
    }
    return best;
}

// Shortest Subarray with Sum >= K (negatives allowed)  O(n)
static int shortestSubarray(int[] nums, int k) {
    int n = nums.length;
    long[] p = new long[n + 1];                             // long: avoid overflow
    for (int i = 0; i < n; i++) p[i + 1] = p[i] + nums[i];
    Deque<Integer> dq = new ArrayDeque<>();                 // indices, prefix values increasing
    int best = Integer.MAX_VALUE;
    for (int i = 0; i <= n; i++) {
        while (!dq.isEmpty() && p[i] - p[dq.peekFirst()] >= k)
            best = Math.min(best, i - dq.pollFirst());      // front can never give a shorter answer later
        while (!dq.isEmpty() && p[dq.peekLast()] >= p[i]) dq.pollLast();
        dq.offerLast(i);
    }
    return best == Integer.MAX_VALUE ? -1 : best;
}`,
      codeLanguage: "java",
      tags: ["Monotonic Deque", "Monotonic Stack", "Sliding Window Maximum", "Histogram", "Prefix Sum", "Deque"],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────────── BFS variants & MST ─────────────────────────
    {
      id: "algo-32",
      question: "BFS variants and MST: multi-source BFS, 0-1 BFS, bidirectional BFS (Word Ladder) and Prim's algorithm.",
      answer:
        "**Multi-source BFS**: put **all sources in the queue at distance 0** and expand level by level — gives the distance to the *nearest* source for every cell in one pass, O(V+E) (Rotting Oranges, 01 Matrix, Walls and Gates, Pacific Atlantic). Do NOT run BFS from each source separately. **0-1 BFS**: edges have weight 0 or 1 → use a **deque**: push 0-weight neighbours to the **front**, 1-weight to the **back**; O(V+E) and faster than Dijkstra (grid with 'free' vs 'cost 1' moves, Minimum Obstacle Removal). **Bidirectional BFS**: search from both start and goal and always expand the **smaller frontier**; branching factor b and depth d go from O(b^d) to about O(b^(d/2)) — essential for Word Ladder, Open the Lock, Sliding Puzzle. Requires a known, single goal state. **State-space BFS**: the node is a tuple `(position, keys/mask/fuel)`, e.g. Shortest Path Visiting All Nodes. **Level-by-level loop** (`for size = q.size()`) is how you count steps. **Prim's MST**: grow one tree from any node, repeatedly add the **cheapest edge leaving the tree** using a min-heap: O(E log V). Prefer **Prim for dense graphs**, **Kruskal (Union-Find)** for sparse graphs / edge lists. MST facts: unique if edge weights are distinct; cut property and cycle property justify both algorithms; MST ≠ shortest-path tree.",
      code: `// Multi-source BFS: Rotting Oranges  O(m*n)
static int orangesRotting(int[][] g) {
    int m = g.length, n = g[0].length, fresh = 0;
    Deque<int[]> q = new ArrayDeque<>();
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++) {
            if (g[i][j] == 2) q.offer(new int[]{i, j});      // ALL sources start together
            else if (g[i][j] == 1) fresh++;
        }
    int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int minutes = 0;
    while (!q.isEmpty() && fresh > 0) {
        for (int sz = q.size(); sz > 0; sz--) {              // one BFS level = one minute
            int[] c = q.poll();
            for (int[] d : dirs) {
                int r = c[0] + d[0], col = c[1] + d[1];
                if (r < 0 || col < 0 || r >= m || col >= n || g[r][col] != 1) continue;
                g[r][col] = 2; fresh--;
                q.offer(new int[]{r, col});
            }
        }
        minutes++;
    }
    return fresh == 0 ? minutes : -1;
}

// 0-1 BFS: shortest path when edge weights are 0 or 1  O(V + E)
static int[] zeroOneBfs(List<int[]>[] g, int src) {          // edge = {to, weight}
    int[] dist = new int[g.length];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;
    Deque<Integer> dq = new ArrayDeque<>();
    dq.offerFirst(src);
    while (!dq.isEmpty()) {
        int u = dq.pollFirst();
        for (int[] e : g[u]) {
            int v = e[0], w = e[1];
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                if (w == 0) dq.offerFirst(v); else dq.offerLast(v);
            }
        }
    }
    return dist;
}

// Word Ladder - bidirectional BFS
static int ladderLength(String begin, String end, List<String> wordList) {
    Set<String> dict = new HashSet<>(wordList);
    if (!dict.contains(end)) return 0;
    Set<String> front = new HashSet<>(), back = new HashSet<>();
    front.add(begin); back.add(end);
    int steps = 1;
    while (!front.isEmpty() && !back.isEmpty()) {
        if (front.size() > back.size()) { Set<String> t = front; front = back; back = t; } // expand smaller side
        Set<String> next = new HashSet<>();
        for (String w : front) {
            char[] cs = w.toCharArray();
            for (int i = 0; i < cs.length; i++) {
                char old = cs[i];
                for (char c = 'a'; c <= 'z'; c++) {
                    cs[i] = c;
                    String nw = new String(cs);
                    if (back.contains(nw)) return steps + 1;  // frontiers met
                    if (dict.remove(nw)) next.add(nw);        // remove = visited
                }
                cs[i] = old;
            }
        }
        front = next;
        steps++;
    }
    return 0;
}

// Prim's MST with a min-heap  O(E log V)  (returns -1 if disconnected)
static int primMst(List<int[]>[] g) {                        // edge = {to, weight}
    int n = g.length, total = 0, used = 0;
    boolean[] inTree = new boolean[n];
    PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
    pq.offer(new int[]{0, 0});                               // {node, cost to connect}
    while (!pq.isEmpty() && used < n) {
        int[] cur = pq.poll();
        if (inTree[cur[0]]) continue;                        // stale entry (lazy deletion)
        inTree[cur[0]] = true;
        total += cur[1];
        used++;
        for (int[] e : g[cur[0]]) if (!inTree[e[0]]) pq.offer(new int[]{e[0], e[1]});
    }
    return used == n ? total : -1;
}`,
      codeLanguage: "java",
      tags: ["BFS", "Multi-source BFS", "0-1 BFS", "Bidirectional BFS", "Word Ladder", "Prim", "MST"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Interval / string DP ─────────────────────────
    {
      id: "algo-33",
      question: "Interval DP and string DP: Edit Distance, Longest Palindromic Subsequence, Burst Balloons and Palindrome Partitioning II.",
      answer:
        "**Two-string DP** (`dp[i][j]` = answer for prefixes `a[0..i)` and `b[0..j)`): **Edit Distance** = if the chars match take `dp[i-1][j-1]`, else `1 + min(replace, delete, insert)` = `min(dp[i-1][j-1], dp[i-1][j], dp[i][j-1])`; O(mn) time, can be reduced to O(n) space with two rows. Base rows: `dp[i][0] = i`, `dp[0][j] = j`. **Interval DP** (`dp[l][r]` = answer for the substring/sub-array `[l, r]`): iterate by **increasing length** (or `l` from right to left) so smaller intervals are ready; typically O(n²) states × O(n) split = **O(n³)**. **Longest Palindromic Subsequence**: equal ends → `dp[i+1][j-1] + 2`, else `max(dp[i+1][j], dp[i][j-1])` (equals LCS of s and reverse(s)). **Burst Balloons**: the trick is to think of **the LAST balloon burst** in `[l, r]` (not the first) — then left and right parts become independent, with neighbours `a[l-1]` and `a[r+1]` fixed; pad the array with 1s. **Palindrome Partitioning II** (min cuts): precompute `pal[j][i]` in O(n²) and run a 1D DP `cut[i] = min(cut[j-1] + 1)` over palindromic `s[j..i]`. Same family: Matrix-Chain Multiplication, Minimum Cost to Merge Stones, Strange Printer, Remove Boxes, Stone Game, Optimal BST. **Recognizing interval DP**: the problem merges/removes/splits a contiguous segment and the result depends on the *order* of operations.",
      code: `// Edit Distance (Levenshtein)  O(m*n)
static int minDistance(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];
    for (int i = 0; i <= m; i++) dp[i][0] = i;               // delete all of a
    for (int j = 0; j <= n; j++) dp[0][j] = j;               // insert all of b
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1)
                ? dp[i - 1][j - 1]
                : 1 + Math.min(dp[i - 1][j - 1], Math.min(dp[i - 1][j], dp[i][j - 1]));
    return dp[m][n];
}

// Longest Palindromic Subsequence - interval DP  O(n^2)
static int longestPalindromeSubseq(String s) {
    int n = s.length();
    int[][] dp = new int[n][n];
    for (int i = n - 1; i >= 0; i--) {                       // i descending: dp[i+1][..] already computed
        dp[i][i] = 1;
        for (int j = i + 1; j < n; j++)
            dp[i][j] = s.charAt(i) == s.charAt(j)
                ? dp[i + 1][j - 1] + 2
                : Math.max(dp[i + 1][j], dp[i][j - 1]);
    }
    return dp[0][n - 1];
}

// Burst Balloons - interval DP, O(n^3). k = the LAST balloon to burst in [l, r]
static int maxCoins(int[] nums) {
    int n = nums.length;
    int[] a = new int[n + 2];
    a[0] = a[n + 1] = 1;
    for (int i = 0; i < n; i++) a[i + 1] = nums[i];
    int[][] dp = new int[n + 2][n + 2];
    for (int len = 1; len <= n; len++)
        for (int l = 1; l + len - 1 <= n; l++) {
            int r = l + len - 1;
            for (int k = l; k <= r; k++)
                dp[l][r] = Math.max(dp[l][r],
                        dp[l][k - 1] + a[l - 1] * a[k] * a[r + 1] + dp[k + 1][r]);
        }
    return dp[1][n];
}

// Palindrome Partitioning II - minimum cuts  O(n^2)
static int minCut(String s) {
    int n = s.length();
    boolean[][] pal = new boolean[n][n];
    int[] cut = new int[n];
    for (int i = 0; i < n; i++) {
        cut[i] = i;                                          // worst case: cut before every char
        for (int j = 0; j <= i; j++) {
            if (s.charAt(j) == s.charAt(i) && (i - j < 2 || pal[j + 1][i - 1])) {
                pal[j][i] = true;
                cut[i] = (j == 0) ? 0 : Math.min(cut[i], cut[j - 1] + 1);
            }
        }
    }
    return cut[n - 1];
}`,
      codeLanguage: "java",
      tags: ["Interval DP", "Edit Distance", "Palindrome", "Burst Balloons", "String DP", "Dynamic Programming"],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────────── Advanced backtracking ─────────────────────────
    {
      id: "algo-34",
      question: "Advanced backtracking: avoiding duplicates (Combination Sum II), Word Search, Palindrome Partitioning and Sudoku with pruning.",
      answer:
        "Beyond the basic template (choose → explore → un-choose), interviews test **pruning** and **duplicate handling**. **Skipping duplicates**: **sort first**, then at the same recursion depth skip `i > start && a[i] == a[i-1]` — this lets the same value appear deeper in the path but never twice as the *same decision at the same level* (Subsets II, Permutations II uses a `used[]` array plus the same check, Combination Sum II). **Order control**: pass `start` to forbid reuse of earlier elements (combinations) vs a `used[]` array (permutations); pass `i` (not `i+1`) to allow unlimited reuse (Combination Sum I). **Pruning**: after sorting, `break` when `a[i] > remaining`; stop early when remaining items cannot fill the target. **Grid backtracking** (Word Search): mark the cell visited in-place (`'#'`) and restore it on return — no extra `visited` array; for many words use a **Trie** (Word Search II). **Palindrome Partitioning**: try every prefix that is a palindrome and recurse on the rest (precompute palindromes with DP to avoid recomputation). **Sudoku**: store used digits in **bitmasks** per row/column/box and apply the **MRV heuristic** — always fill the cell with the fewest candidates, fail fast if some cell has zero; this turns an infeasible search into milliseconds. Complexity is usually exponential (O(2ⁿ), O(n!)), so say so and describe the pruning. Remember: copy the path (`new ArrayList<>(path)`) when saving a result.",
      code: `// Combination Sum II - each number once, no duplicate combinations
static List<List<Integer>> combinationSum2(int[] c, int target) {
    Arrays.sort(c);                                          // required for duplicate skipping + pruning
    List<List<Integer>> res = new ArrayList<>();
    dfs(c, target, 0, new ArrayList<>(), res);
    return res;
}
private static void dfs(int[] c, int rem, int start, List<Integer> path, List<List<Integer>> res) {
    if (rem == 0) { res.add(new ArrayList<>(path)); return; }
    for (int i = start; i < c.length; i++) {
        if (i > start && c[i] == c[i - 1]) continue;         // skip duplicate at the same level
        if (c[i] > rem) break;                               // pruning: sorted, so the rest is too big
        path.add(c[i]);
        dfs(c, rem - c[i], i + 1, path, res);                // i + 1: each element used at most once
        path.remove(path.size() - 1);                        // un-choose
    }
}

// Word Search - in-place visited marking
static boolean exist(char[][] b, String w) {
    for (int i = 0; i < b.length; i++)
        for (int j = 0; j < b[0].length; j++)
            if (search(b, w, 0, i, j)) return true;
    return false;
}
private static boolean search(char[][] b, String w, int k, int r, int c) {
    if (k == w.length()) return true;
    if (r < 0 || c < 0 || r >= b.length || c >= b[0].length || b[r][c] != w.charAt(k)) return false;
    char tmp = b[r][c];
    b[r][c] = '#';                                           // mark visited
    boolean ok = search(b, w, k + 1, r + 1, c) || search(b, w, k + 1, r - 1, c)
              || search(b, w, k + 1, r, c + 1) || search(b, w, k + 1, r, c - 1);
    b[r][c] = tmp;                                           // restore
    return ok;
}

// Palindrome Partitioning - all partitions into palindromes
static List<List<String>> partition(String s) {
    List<List<String>> res = new ArrayList<>();
    backtrack(s, 0, new ArrayList<>(), res);
    return res;
}
private static void backtrack(String s, int start, List<String> path, List<List<String>> res) {
    if (start == s.length()) { res.add(new ArrayList<>(path)); return; }
    for (int end = start + 1; end <= s.length(); end++) {
        if (isPal(s, start, end - 1)) {
            path.add(s.substring(start, end));
            backtrack(s, end, path, res);
            path.remove(path.size() - 1);
        }
    }
}
private static boolean isPal(String s, int l, int r) {
    while (l < r) if (s.charAt(l++) != s.charAt(r--)) return false;
    return true;
}

// Sudoku Solver - bitmasks + MRV (most constrained cell first)
static boolean solveSudoku(char[][] b) {
    int[] row = new int[9], col = new int[9], box = new int[9];
    for (int i = 0; i < 9; i++)
        for (int j = 0; j < 9; j++)
            if (b[i][j] != '.') {
                int bit = 1 << (b[i][j] - '1');
                row[i] |= bit; col[j] |= bit; box[i / 3 * 3 + j / 3] |= bit;
            }
    return fill(b, row, col, box);
}
private static boolean fill(char[][] b, int[] row, int[] col, int[] box) {
    int br = -1, bc = -1, bestUsed = 0, bestCnt = 10;
    for (int i = 0; i < 9; i++)
        for (int j = 0; j < 9; j++) {
            if (b[i][j] != '.') continue;
            int used = row[i] | col[j] | box[i / 3 * 3 + j / 3];
            int cnt = 9 - Integer.bitCount(used);            // candidates left for this cell
            if (cnt == 0) return false;                      // dead end: prune immediately
            if (cnt < bestCnt) { bestCnt = cnt; br = i; bc = j; bestUsed = used; }
        }
    if (br == -1) return true;                               // no empty cell: solved
    for (int d = 0; d < 9; d++) {
        int bit = 1 << d;
        if ((bestUsed & bit) != 0) continue;
        b[br][bc] = (char) ('1' + d);
        row[br] |= bit; col[bc] |= bit; box[br / 3 * 3 + bc / 3] |= bit;
        if (fill(b, row, col, box)) return true;
        row[br] ^= bit; col[bc] ^= bit; box[br / 3 * 3 + bc / 3] ^= bit;   // undo
        b[br][bc] = '.';
    }
    return false;
}`,
      codeLanguage: "java",
      tags: ["Backtracking", "Pruning", "Combination Sum", "Word Search", "Sudoku", "MRV", "Duplicates"],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────────── Linked list advanced ─────────────────────────
    {
      id: "algo-35",
      question: "Advanced Linked List problems: Reverse Nodes in k-Group, Sort List (merge sort), Copy List with Random Pointer in O(1) space, Reorder List.",
      answer:
        "These combine the three building blocks you already know — **reverse**, **find middle (slow/fast)**, **merge** — plus a **dummy head** to avoid special cases. **Reverse in k-Group**: first **probe k nodes ahead** (if fewer than k remain, leave them as is), reverse exactly k nodes, then link the old head (now the tail of the group) to the result of the recursive/iterative call on the rest. O(n) time; recursion uses O(n/k) stack, an iterative version with `prevGroupTail` is O(1) space. **Sort List**: **merge sort** is the natural O(n log n) for linked lists (no random access needed) — split with slow/fast (start `fast = head.next` so the left half is not longer), **cut the link** (`slow.next = null`), recurse, merge; top-down uses O(log n) stack, bottom-up gives O(1) space. **Copy List with Random Pointer**: HashMap old→new is O(n) space; the **interleaving trick** is O(1): (1) insert each copy right after its original, (2) set `copy.random = orig.random.next`, (3) split the lists apart and **restore the original**. **Reorder List** (L0→Ln→L1→Ln-1…): find middle, reverse the second half, interleave. Also remember: **Palindrome Linked List** (middle + reverse + compare), **Remove Nth From End** (two pointers n apart), **Intersection of Two Lists** (switch heads at the end — O(1) space), **Add Two Numbers**. Always handle `null`/single-node inputs and don't create accidental cycles.",
      code: `class ListNode { int val; ListNode next; ListNode(int v) { val = v; } }

// Reverse Nodes in k-Group  O(n)
static ListNode reverseKGroup(ListNode head, int k) {
    ListNode probe = head;
    for (int i = 0; i < k; i++) {                            // is there a full group of k?
        if (probe == null) return head;
        probe = probe.next;
    }
    ListNode prev = null, cur = head;
    for (int i = 0; i < k; i++) {                            // reverse exactly k nodes
        ListNode nx = cur.next;
        cur.next = prev;
        prev = cur;
        cur = nx;
    }
    head.next = reverseKGroup(cur, k);                       // old head is now the group's tail
    return prev;                                             // new head of this group
}

// Sort List - top-down merge sort  O(n log n)
static ListNode sortList(ListNode head) {
    if (head == null || head.next == null) return head;
    ListNode slow = head, fast = head.next;                  // fast = head.next -> left half is not longer
    while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
    ListNode right = slow.next;
    slow.next = null;                                        // cut the list in two
    return merge(sortList(head), sortList(right));
}
static ListNode merge(ListNode a, ListNode b) {
    ListNode dummy = new ListNode(0), t = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { t.next = a; a = a.next; }      // <= keeps the sort stable
        else                { t.next = b; b = b.next; }
        t = t.next;
    }
    t.next = (a != null) ? a : b;
    return dummy.next;
}

// Copy List with Random Pointer - O(1) extra space (interleaving)
class Node { int val; Node next, random; Node(int v) { val = v; } }
static Node copyRandomList(Node head) {
    if (head == null) return null;
    for (Node c = head; c != null; c = c.next.next) {        // 1) A -> A' -> B -> B' ...
        Node cp = new Node(c.val);
        cp.next = c.next;
        c.next = cp;
    }
    for (Node c = head; c != null; c = c.next.next)          // 2) wire random pointers
        if (c.random != null) c.next.random = c.random.next;
    Node newHead = head.next;
    for (Node c = head; c != null; c = c.next) {             // 3) split and restore original
        Node cp = c.next;
        c.next = cp.next;
        cp.next = (cp.next != null) ? cp.next.next : null;
    }
    return newHead;
}

// Reorder List: L0 -> Ln -> L1 -> Ln-1 -> ...
static void reorderList(ListNode head) {
    if (head == null || head.next == null) return;
    ListNode slow = head, fast = head;
    while (fast.next != null && fast.next.next != null) { slow = slow.next; fast = fast.next.next; }
    ListNode second = reverse(slow.next);                    // reverse the second half
    slow.next = null;
    ListNode first = head;
    while (second != null) {                                 // interleave
        ListNode t1 = first.next, t2 = second.next;
        first.next = second;
        second.next = t1;
        first = t1;
        second = t2;
    }
}
static ListNode reverse(ListNode h) {
    ListNode prev = null;
    while (h != null) { ListNode nx = h.next; h.next = prev; prev = h; h = nx; }
    return prev;
}`,
      codeLanguage: "java",
      tags: ["Linked List", "Reverse K Group", "Merge Sort", "Random Pointer", "Reorder List", "Slow/Fast Pointers"],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────────── Tree construction ─────────────────────────
    {
      id: "algo-36",
      question: "Tree construction and serialization: build a tree from preorder+inorder, serialize/deserialize a binary tree, Morris traversal and Maximum Path Sum.",
      answer:
        "**Build from traversals**: the first element of **preorder** is the root; locating it in **inorder** splits the left/right subtrees — and the left size tells you how to slice the preorder array. Use a `HashMap<value, inorderIndex>` to make each lookup O(1) → O(n) total (O(n²) with a linear search). Needs **unique values**, and preorder+inorder (or postorder+inorder) — **preorder+postorder is ambiguous** unless the tree is full. **Serialize/Deserialize**: preorder with explicit `null` markers uniquely identifies a binary tree; deserialize by consuming tokens from a queue in the same order. BFS level-order encoding is the LeetCode format. For a **BST** you can drop null markers (preorder alone + range bounds). **Morris traversal**: inorder in **O(1) space** by creating temporary **threads** (`pred.right = cur`) to the inorder predecessor and removing them on the second visit — O(n) time, but briefly mutates the tree (not thread-safe). **Tree DP / 'gain' pattern**: functions that return one value up (single-branch gain) while updating a global best (path through the node), e.g. **Binary Tree Maximum Path Sum**, **Diameter**, **Longest Univalue Path** — clamp negative gains with `max(0, gain)`. **Iterative traversals** with an explicit stack avoid `StackOverflowError` on skewed trees (depth ~10⁴+). **Kth Smallest in BST** = iterative inorder, stop at k; follow-up for frequent updates: augment nodes with subtree sizes.",
      code: `class TreeNode { int val; TreeNode left, right; TreeNode(int v) { val = v; } }

// Build Tree from Preorder + Inorder  O(n)
static TreeNode buildTree(int[] pre, int[] in) {
    Map<Integer, Integer> idx = new HashMap<>();             // value -> index in inorder
    for (int i = 0; i < in.length; i++) idx.put(in[i], i);
    return build(pre, 0, pre.length - 1, 0, in.length - 1, idx);
}
private static TreeNode build(int[] pre, int pl, int pr, int il, int ir, Map<Integer, Integer> idx) {
    if (pl > pr) return null;
    TreeNode root = new TreeNode(pre[pl]);                   // first preorder element = root
    int mid = idx.get(root.val);
    int leftSize = mid - il;                                 // nodes in the left subtree
    root.left  = build(pre, pl + 1, pl + leftSize, il, mid - 1, idx);
    root.right = build(pre, pl + leftSize + 1, pr, mid + 1, ir, idx);
    return root;
}

// Serialize / Deserialize Binary Tree (preorder with null markers)
static String serialize(TreeNode root) {
    StringBuilder sb = new StringBuilder();
    ser(root, sb);
    return sb.toString();
}
private static void ser(TreeNode n, StringBuilder sb) {
    if (n == null) { sb.append("#,"); return; }
    sb.append(n.val).append(',');
    ser(n.left, sb);
    ser(n.right, sb);
}
static TreeNode deserialize(String data) {
    return des(new ArrayDeque<>(Arrays.asList(data.split(","))));
}
private static TreeNode des(Deque<String> q) {
    String s = q.poll();
    if (s.equals("#")) return null;
    TreeNode n = new TreeNode(Integer.parseInt(s));
    n.left = des(q);                                         // same order as serialization
    n.right = des(q);
    return n;
}

// Morris inorder traversal - O(n) time, O(1) space
static List<Integer> morrisInorder(TreeNode root) {
    List<Integer> res = new ArrayList<>();
    TreeNode cur = root;
    while (cur != null) {
        if (cur.left == null) { res.add(cur.val); cur = cur.right; }
        else {
            TreeNode pred = cur.left;
            while (pred.right != null && pred.right != cur) pred = pred.right;
            if (pred.right == null) { pred.right = cur; cur = cur.left; }      // create thread
            else { pred.right = null; res.add(cur.val); cur = cur.right; }     // remove thread, visit
        }
    }
    return res;
}

// Binary Tree Maximum Path Sum - 'return gain up, update best globally'
private static int best;
static int maxPathSum(TreeNode root) {
    best = Integer.MIN_VALUE;
    gain(root);
    return best;
}
private static int gain(TreeNode n) {
    if (n == null) return 0;
    int l = Math.max(0, gain(n.left));                       // ignore negative branches
    int r = Math.max(0, gain(n.right));
    best = Math.max(best, n.val + l + r);                    // path that bends at this node
    return n.val + Math.max(l, r);                           // a parent can extend only ONE side
}`,
      codeLanguage: "java",
      tags: ["Binary Tree", "Serialization", "Morris Traversal", "Tree DP", "Max Path Sum", "Construct Tree"],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────────── Number theory ─────────────────────────
    {
      id: "algo-37",
      question: "Number theory for interviews: modular arithmetic with 1e9+7, modular inverse, nCr mod p, extended Euclid and matrix exponentiation (fast Fibonacci).",
      answer:
        "When the answer is 'return it **modulo 10⁹+7**', apply `% MOD` after **every** multiplication/addition and use `long` — a product of two values < 2³¹ overflows `int`. **Subtraction** can go negative: use `(a − b % MOD + MOD) % MOD` or `Math.floorMod`. **Division** is not allowed directly: multiply by the **modular inverse**. For a **prime** modulus, Fermat's little theorem gives `a⁻¹ = a^(MOD−2) mod MOD` computed with **fast exponentiation** in O(log MOD); for a general modulus (coprime to a) use the **Extended Euclidean algorithm**, which returns x, y with `ax + by = gcd(a, b)`. **nCr mod p**: precompute `fact[]` and `invFact[]` once (O(n)), then each query is O(1): `fact[n] · invFact[r] · invFact[n−r]`. (Pascal's triangle is simpler when n ≤ ~5000.) **Matrix exponentiation**: any linear recurrence of order k (Fibonacci, Tribonacci, 'count paths of length n') becomes `M^n` in O(k³ log n) — e.g. Fibonacci for n up to 10¹⁸. **Fast doubling** is a faster special case. Other staples: **sieve** for primes, **prime factorization** in O(√n), **Euler's totient**, **Chinese Remainder Theorem**, **Catalan numbers** (`C(2n, n)/(n+1)`), **Lucas theorem** for tiny primes, **BigInteger.modPow / modInverse** in Java for quick prototypes. Pitfall: `(int)` casts before the modulo and forgetting that `Integer.MIN_VALUE` has no positive counterpart.",
      code: `static final long MOD = 1_000_000_007L;

// Fast power  O(log e)
static long power(long b, long e, long mod) {
    long r = 1;
    b %= mod;
    while (e > 0) {
        if ((e & 1) == 1) r = r * b % mod;                   // use this bit
        b = b * b % mod;                                     // square
        e >>= 1;
    }
    return r;
}
static long modInverse(long a) { return power(a, MOD - 2, MOD); }   // Fermat: MOD must be prime

// Extended Euclid: returns {g, x, y} with a*x + b*y = g = gcd(a, b)
static long[] extGcd(long a, long b) {
    if (b == 0) return new long[]{a, 1, 0};
    long[] r = extGcd(b, a % b);
    return new long[]{r[0], r[2], r[1] - (a / b) * r[2]};
}

// nCr mod p - O(n) precompute, O(1) per query
static long[] fact, invFact;
static void precompute(int n) {
    fact = new long[n + 1];
    invFact = new long[n + 1];
    fact[0] = 1;
    for (int i = 1; i <= n; i++) fact[i] = fact[i - 1] * i % MOD;
    invFact[n] = power(fact[n], MOD - 2, MOD);
    for (int i = n; i > 0; i--) invFact[i - 1] = invFact[i] * i % MOD;   // one modpow total
}
static long nCr(int n, int r) {
    if (r < 0 || r > n) return 0;
    return fact[n] * invFact[r] % MOD * invFact[n - r] % MOD;
}

// Fibonacci with matrix exponentiation  O(log n)
static long fib(long n) {
    long[][] res = {{1, 0}, {0, 1}};                         // identity
    long[][] m = {{1, 1}, {1, 0}};
    while (n > 0) {
        if ((n & 1) == 1) res = mul(res, m);
        m = mul(m, m);
        n >>= 1;
    }
    return res[0][1];                                        // M^n = [[F(n+1), F(n)], [F(n), F(n-1)]]
}
private static long[][] mul(long[][] a, long[][] b) {
    long[][] c = new long[2][2];
    for (int i = 0; i < 2; i++)
        for (int j = 0; j < 2; j++)
            for (int k = 0; k < 2; k++)
                c[i][j] = (c[i][j] + a[i][k] * b[k][j]) % MOD;
    return c;
}`,
      codeLanguage: "java",
      tags: ["Modular Arithmetic", "Modular Inverse", "nCr", "Fast Power", "Matrix Exponentiation", "Number Theory"],
      difficulty: "hard",
      source: "CP-Algorithms",
    },

    // ───────────────────────── Probabilistic / distributed structures ─────────────────────────
    {
      id: "algo-38",
      question: "Probabilistic and distributed data structures: Bloom Filter, Count-Min Sketch, HyperLogLog, Skip List and Consistent Hashing.",
      answer:
        "**Bloom filter**: a bit array of `m` bits and `k` hash functions; `add` sets k bits, `mightContain` checks them. **No false negatives**, tunable **false-positive rate** (~(1 − e^(−kn/m))^k); optimal `k = (m/n)·ln 2`, `m = −n·ln p / (ln 2)²`. Cannot delete (use a **Counting Bloom filter** or Cuckoo filter). Uses: avoid disk/DB lookups for missing keys (Cassandra, HBase, Chrome safe-browsing), cache-penetration protection; Guava has `BloomFilter`. **Count-Min Sketch**: `d × w` counter matrix; estimate = **min** over rows — always an **over-estimate**; used for heavy hitters / frequency in streams. **HyperLogLog**: estimates the **number of distinct elements** (cardinality) with ~1–2% error using only ~12 KB (Redis `PFADD/PFCOUNT`) by tracking the longest run of leading zeros in hashes. **Skip List**: layered linked lists with random promotion (p = 0.5) → expected **O(log n)** search/insert/delete, simpler than balanced trees and **lock-free friendly** — Java's `ConcurrentSkipListMap`, Redis sorted sets. **Consistent hashing**: map nodes (with many **virtual nodes**) and keys onto a ring; a key belongs to the first node clockwise → when a node joins/leaves only ~1/N of the keys move (vs almost all with `hash % N`). Used in Dynamo, Cassandra, memcached clients, CDN/load balancers. Also know **rendezvous (HRW) hashing**, **LRU/LFU**, **Merkle trees** (anti-entropy sync) and **Trie/Radix trees**. Trade-off summary: exchange exactness for **orders-of-magnitude less memory**.",
      code: `// Bloom filter with double hashing
class BloomFilter {
    private final BitSet bits;
    private final int m, k;

    BloomFilter(int expectedInsertions, double fpp) {
        m = (int) Math.ceil(-expectedInsertions * Math.log(fpp) / (Math.log(2) * Math.log(2)));
        k = Math.max(1, (int) Math.round((double) m / expectedInsertions * Math.log(2)));
        bits = new BitSet(m);
    }
    private int index(String s, int i) {
        int h1 = s.hashCode();
        int h2 = (h1 >>> 16) | 1;                            // odd step -> better spread
        return (int) Math.floorMod((long) h1 + (long) i * h2, (long) m);
    }
    void add(String s) { for (int i = 0; i < k; i++) bits.set(index(s, i)); }
    boolean mightContain(String s) {
        for (int i = 0; i < k; i++) if (!bits.get(index(s, i))) return false;   // definitely absent
        return true;                                                            // probably present
    }
}

// Count-Min Sketch: approximate frequencies (never under-estimates)
class CountMinSketch {
    private final int[][] table;
    private final int width, depth;

    CountMinSketch(int width, int depth) {
        this.width = width;
        this.depth = depth;
        this.table = new int[depth][width];
    }
    private int idx(Object x, int row) {
        int h = x.hashCode() * (2 * row + 1) + row * 0x9E3779B9;
        h ^= (h >>> 15);
        return Math.floorMod(h, width);
    }
    void add(Object x) { for (int r = 0; r < depth; r++) table[r][idx(x, r)]++; }
    int estimate(Object x) {
        int min = Integer.MAX_VALUE;
        for (int r = 0; r < depth; r++) min = Math.min(min, table[r][idx(x, r)]);
        return min;
    }
}

// Consistent hashing ring with virtual nodes
class ConsistentHashRing {
    private final TreeMap<Integer, String> ring = new TreeMap<>();
    private final int vnodes;

    ConsistentHashRing(int vnodes) { this.vnodes = vnodes; }

    void addNode(String node)    { for (int i = 0; i < vnodes; i++) ring.put(hash(node + "#" + i), node); }
    void removeNode(String node) { for (int i = 0; i < vnodes; i++) ring.remove(hash(node + "#" + i)); }

    String route(String key) {
        if (ring.isEmpty()) return null;
        Map.Entry<Integer, String> e = ring.ceilingEntry(hash(key));   // first node clockwise
        return (e != null ? e : ring.firstEntry()).getValue();         // wrap around the ring
    }
    private int hash(String s) {                             // use Murmur3 / MD5 in production
        int h = s.hashCode();
        h ^= (h >>> 16);
        h *= 0x85ebca6b;
        h ^= (h >>> 13);
        return h;
    }
}`,
      codeLanguage: "java",
      tags: ["Bloom Filter", "Count-Min Sketch", "HyperLogLog", "Skip List", "Consistent Hashing", "System Design"],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Complexity analysis ─────────────────────────
    {
      id: "algo-39",
      question: "How do you analyze complexity rigorously: Master Theorem, amortized analysis, recursion space, and what constraints tell you about the intended algorithm?",
      answer:
        "**Recurrences**: for `T(n) = a·T(n/b) + f(n)` compare `f(n)` with `n^(log_b a)` (the **Master Theorem**): if `f` is **polynomially smaller** → `Θ(n^(log_b a))` (leaves dominate); **equal** → `Θ(n^(log_b a) · log n)`; **polynomially larger** (+ regularity) → `Θ(f(n))` (root dominates). Examples: merge sort `2T(n/2)+n` → **n log n**; binary search `T(n/2)+1` → **log n**; tree traversal `2T(n/2)+1` → **n**; QuickSelect average `T(n/2)+n` → **n**; Strassen `7T(n/2)+n²` → n^2.81. Non-divide recurrences: naive Fibonacci `T(n−1)+T(n−2)` → **O(φⁿ)** (≈1.618ⁿ, memoization → O(n)); subsets/backtracking **O(2ⁿ·n)**, permutations **O(n!·n)**. **Amortized analysis** averages cost over a *sequence* of operations in the **worst case** (no randomness): dynamic-array append is **O(1) amortized** (doubling → total copies < 2n), `StringBuilder.append`, two-pointer/monotonic stack loops (each element enters/leaves once), Union-Find with path compression (≈ α(n)). Techniques: **aggregate**, **accounting (banker's)**, **potential method**. **Space** = auxiliary data **+ recursion stack** (DFS on a skewed tree is O(n), balanced O(log n)); in Java deep recursion (~10–20k frames) throws `StackOverflowError`. **Hidden costs**: `String +=` in a loop is O(n²), `list.remove(0)`/`add(0, x)` are O(n), `substring` copies in Java 7+, `list.contains` is O(n), `Integer` boxing, sorting inside a loop. **Constraints → complexity**: n ≤ 10–12 → O(n!); ≤ 20–25 → O(2ⁿ) / bitmask; ≤ 100–500 → O(n³); ≤ 5·10³ → O(n²); ≤ 10⁵–10⁶ → O(n log n) or O(n); ≤ 10⁸–10⁹ → O(n) / O(log n) / math formula. **Complexity classes**: P, NP, NP-complete (SAT, TSP-decision, Subset Sum, Knapsack, Vertex Cover, Hamiltonian cycle) — Knapsack is **pseudo-polynomial** O(n·W), not truly polynomial. When a problem is NP-hard, discuss DP over bitmasks, approximation, heuristics/branch-and-bound.",
      code: `// 1) T(n) = T(n/2) + O(1)  ->  O(log n)  (binary search)
// 2) T(n) = 2T(n/2) + O(n) ->  O(n log n) (merge sort)
// 3) T(n) = 2T(n/2) + O(1) ->  O(n)       (full tree traversal)
// 4) T(n) = T(n-1) + T(n-2) -> O(1.618^n) (naive Fibonacci)

// Amortized O(1): dynamic array growth - total copies <= 2n over n appends
class DynArray {
    private int[] data = new int[1];
    private int size = 0;
    void add(int x) {
        if (size == data.length) data = Arrays.copyOf(data, size * 2);   // rare O(n) step
        data[size++] = x;                                                // usual O(1) step
    }
}

// Hidden cost: concatenation in a loop is O(n^2)
static String slow(int n) {
    String s = "";
    for (int i = 0; i < n; i++) s += i;                      // copies the whole string every time
    return s;
}
static String fast(int n) {
    StringBuilder sb = new StringBuilder();
    for (int i = 0; i < n; i++) sb.append(i);                // amortized O(1) per append
    return sb.toString();
}

// Looks like O(n^2) but is O(n): each index is pushed and popped at most once
static int[] nextGreater(int[] a) {
    int[] res = new int[a.length];
    Arrays.fill(res, -1);
    Deque<Integer> st = new ArrayDeque<>();
    for (int i = 0; i < a.length; i++) {
        while (!st.isEmpty() && a[st.peek()] < a[i]) res[st.pop()] = a[i];   // inner loop total <= n
        st.push(i);
    }
    return res;
}

// Space includes the call stack: depth n -> O(n) space, risk of StackOverflowError
static long sumTo(int n) { return n == 0 ? 0 : n + sumTo(n - 1); }   // prefer a loop or n*(n+1)/2

// Quick sanity table for n = 10^5 : O(n log n) ~ 1.7M ops OK, O(n^2) = 10^10 ops TLE`,
      codeLanguage: "java",
      tags: ["Big-O", "Master Theorem", "Amortized Analysis", "Recurrence", "NP-Complete", "Constraints"],
      difficulty: "medium",
      source: "Introduction to Algorithms (CLRS)",
    },

    // ───────────────────────── Heap + greedy scheduling ─────────────────────────
    {
      id: "algo-40",
      question: "Heap + Greedy scheduling problems: Meeting Rooms II, Task Scheduler, IPO (Maximize Capital) and Reorganize String.",
      answer:
        "A recurring pattern: **sort by one dimension, use a heap for the other** — the heap always yields the best currently-available choice. **Meeting Rooms II** (min rooms): sort by start time and keep a **min-heap of end times**; if the earliest-ending meeting finishes before the new one starts, reuse that room (`poll`), then add the new end — heap size = rooms needed, O(n log n). (Equivalent to the sweep-line max-overlap.) **Task Scheduler** (cooldown n): the answer is `max(tasks, (maxFreq − 1)·(n + 1) + countOfTasksWithMaxFreq)` — O(n) with no heap; the heap version simulates cycles of n+1 slots. **IPO / Maximize Capital**: sort projects by required capital; push every project you can currently afford into a **max-heap of profits**, take the best, repeat k times — two structures, O(n log n). **Reorganize String**: a **max-heap of (char, count)**; always take the most frequent char that is **not the previously used one** (hold it back for one round); fail if the output is shorter than the input (equivalently, feasible iff `maxCount ≤ (n+1)/2`). Same family: **Car Pooling**, **Minimum Number of Refueling Stops** (max-heap of passed stations), **Furthest Building You Can Reach** (min-heap of ladders), **Kth Smallest in Sorted Matrix**, **Find K Pairs with Smallest Sums**, **Merge K Lists**, **Sliding Window Median** (two heaps + lazy deletion or a TreeMap/BIT). Why greedy is correct: argue an **exchange argument** — swapping the optimal solution's choice for the greedy one never makes it worse. Java tips: `new PriorityQueue<>((a, b) -> Integer.compare(a, b))` instead of `a - b` (overflow), `Collections.reverseOrder()` for a max-heap, and `PriorityQueue.remove(Object)` is O(n).",
      code: `// Meeting Rooms II - minimum number of rooms  O(n log n)
static int minMeetingRooms(int[][] iv) {
    Arrays.sort(iv, (a, b) -> Integer.compare(a[0], b[0]));  // by start time
    PriorityQueue<Integer> ends = new PriorityQueue<>();     // end times of rooms in use
    for (int[] m : iv) {
        if (!ends.isEmpty() && ends.peek() <= m[0]) ends.poll();   // earliest room is free -> reuse
        ends.offer(m[1]);
    }
    return ends.size();
}

// Task Scheduler - closed-form O(n)
static int leastInterval(char[] tasks, int n) {
    int[] cnt = new int[26];
    for (char c : tasks) cnt[c - 'A']++;
    int max = 0, maxCount = 0;
    for (int c : cnt) max = Math.max(max, c);
    for (int c : cnt) if (c == max) maxCount++;              // how many tasks tie for most frequent
    return Math.max(tasks.length, (max - 1) * (n + 1) + maxCount);
}

// IPO - maximize capital after at most k projects
static int findMaximizedCapital(int k, int w, int[] profits, int[] capital) {
    int n = profits.length;
    Integer[] idx = new Integer[n];
    for (int i = 0; i < n; i++) idx[i] = i;
    Arrays.sort(idx, (a, b) -> Integer.compare(capital[a], capital[b]));   // cheapest first
    PriorityQueue<Integer> maxProfit = new PriorityQueue<>(Collections.reverseOrder());
    int p = 0;
    while (k-- > 0) {
        while (p < n && capital[idx[p]] <= w) maxProfit.offer(profits[idx[p++]]);  // all affordable
        if (maxProfit.isEmpty()) break;                      // nothing affordable
        w += maxProfit.poll();                               // greedy: take the most profitable
    }
    return w;
}

// Reorganize String - no two adjacent characters equal
static String reorganize(String s) {
    int[] cnt = new int[26];
    for (char c : s.toCharArray()) cnt[c - 'a']++;
    PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> b[1] - a[1]);  // max-heap by count
    for (int i = 0; i < 26; i++) if (cnt[i] > 0) pq.offer(new int[]{i, cnt[i]});
    StringBuilder sb = new StringBuilder();
    int[] prev = null;                                       // used last round -> cooldown of 1
    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        sb.append((char) ('a' + cur[0]));
        cur[1]--;
        if (prev != null && prev[1] > 0) pq.offer(prev);     // previous char becomes available again
        prev = cur;
    }
    return sb.length() == s.length() ? sb.toString() : "";
}`,
      codeLanguage: "java",
      tags: ["Heap", "Greedy", "Scheduling", "Meeting Rooms", "Task Scheduler", "PriorityQueue", "Exchange Argument"],
      difficulty: "hard",
      source: "LeetCode",
    },
  ],
};
