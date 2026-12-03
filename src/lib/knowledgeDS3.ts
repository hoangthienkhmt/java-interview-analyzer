// ============================================================
// DATA STRUCTURES — PART 3
// Graph, Stack & Queue, Custom HashMap, Segment & Fenwick Tree
// Full CRUD operations: add, update, delete, search, print
// Graph BFS/DFS, Cycle Detection, Topological Sort, Dijkstra,
// MinStack, Monotonic Stack, Range Query & Point Update
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

// ─────────────────────────────────────────────────────────────
// GRAPH — CÀI ĐẶT & GIẢI BÀI TOÁN
// ─────────────────────────────────────────────────────────────
export const DS_GRAPH_TOPIC: KnowledgeTopic = {
  id: "ds-graph",
  title: "Graph — Giải bài toán",
  icon: "🕸️",
  color: "#ec4899",
  description:
    "Graph (Adjacency List): addVertex, addEdge, removeEdge, printGraph, BFS, DFS, Detect Cycle, Topological Sort, Dijkstra",
  qnas: [
    // ───────────────────── Custom Graph Implementation ─────────────────────
    {
      id: "ds-gr-1",
      question:
        "Implement a Graph from scratch using an Adjacency List with addVertex, addEdge, removeEdge, updateEdge, printGraph, BFS, and DFS.",
      answer:
        "**Graph** có 2 cách biểu diễn chính: **Adjacency Matrix** (mảng 2D $V \\times V$, tốn $O(V^2)$ bộ nhớ nhưng kiểm tra cạnh $O(1)$) và **Adjacency List** (`Map<V, List<Edge>>`, tốn $O(V + E)$ bộ nhớ — tối ưu cho sparse graph). **BFS**: dùng Queue, duyệt theo từng mức sóng loang (tìm đường đi ngắn nhất không trọng số). **DFS**: dùng đệ quy hoặc Stack, đi sâu hết mức có thể (phát hiện chu trình, thành phần liên thông).",
      code: `import java.util.*;

public class MyGraph<T> {
    // Lưu đồ thị có trọng số: Đỉnh u -> List các cặp (Đỉnh v, Trọng số w)
    public static class Edge<T> {
        T to;
        int weight;
        Edge(T to, int weight) { this.to = to; this.weight = weight; }
        @Override
        public String toString() { return to + "(" + weight + ")"; }
    }

    private final Map<T, List<Edge<T>>> adj = new HashMap<>();
    private final boolean isDirected;

    public MyGraph(boolean isDirected) { this.isDirected = isDirected; }

    // ─── ADD VERTEX (ĐỈNH) ─── O(1)
    public void addVertex(T v) {
        adj.putIfAbsent(v, new ArrayList<>());
    }

    // ─── ADD EDGE (CẠNH) ─── O(1)
    public void addEdge(T from, T to, int weight) {
        addVertex(from);
        addVertex(to);
        adj.get(from).add(new Edge<>(to, weight));
        if (!isDirected) {
            adj.get(to).add(new Edge<>(from, weight));
        }
    }

    // ─── UPDATE EDGE WEIGHT ─── O(degree)
    public boolean updateWeight(T from, T to, int newWeight) {
        if (!adj.containsKey(from)) return false;
        for (Edge<T> e : adj.get(from)) {
            if (e.to.equals(to)) {
                e.weight = newWeight;
                if (!isDirected) updateWeight(to, from, newWeight);
                return true;
            }
        }
        return false;
    }

    // ─── REMOVE EDGE ─── O(degree)
    public void removeEdge(T from, T to) {
        if (adj.containsKey(from)) {
            adj.get(from).removeIf(e -> e.to.equals(to));
        }
        if (!isDirected && adj.containsKey(to)) {
            adj.get(to).removeIf(e -> e.to.equals(from));
        }
    }

    // ─── PRINT GRAPH ─── O(V + E)
    public void printGraph() {
        System.out.println("=== Graph Structure (" + (isDirected ? "Directed" : "Undirected") + ") ===");
        for (Map.Entry<T, List<Edge<T>>> entry : adj.entrySet()) {
            System.out.println(entry.getKey() + " -> " + entry.getValue());
        }
    }

    // ─── BFS (Breadth-First Search) ─── O(V + E)
    public List<T> bfs(T start) {
        List<T> result = new ArrayList<>();
        if (!adj.containsKey(start)) return result;

        Set<T> visited = new HashSet<>();
        Queue<T> queue = new LinkedList<>();

        queue.offer(start);
        visited.add(start);

        while (!queue.isEmpty()) {
            T curr = queue.poll();
            result.add(curr);

            for (Edge<T> edge : adj.getOrDefault(curr, Collections.emptyList())) {
                if (!visited.contains(edge.to)) {
                    visited.add(edge.to);
                    queue.offer(edge.to);
                }
            }
        }
        return result;
    }

    // ─── DFS (Depth-First Search) ─── O(V + E)
    public List<T> dfs(T start) {
        List<T> result = new ArrayList<>();
        Set<T> visited = new HashSet<>();
        dfsRec(start, visited, result);
        return result;
    }
    private void dfsRec(T curr, Set<T> visited, List<T> result) {
        if (curr == null || visited.contains(curr)) return;
        visited.add(curr);
        result.add(curr);

        for (Edge<T> edge : adj.getOrDefault(curr, Collections.emptyList())) {
            if (!visited.contains(edge.to)) {
                dfsRec(edge.to, visited, result);
            }
        }
    }
}

// ─── Demo ───
MyGraph<String> g = new MyGraph<>(false); // Vô hướng
g.addEdge("A", "B", 4);
g.addEdge("A", "C", 2);
g.addEdge("B", "D", 5);
g.addEdge("C", "D", 1);
g.addEdge("D", "E", 3);

g.printGraph();
// A -> [B(4), C(2)]
// B -> [A(4), D(5)]
// C -> [A(2), D(1)]
// ...

System.out.println("BFS from A: " + g.bfs("A")); // [A, B, C, D, E]
System.out.println("DFS from A: " + g.dfs("A")); // [A, B, D, C, E]
g.updateWeight("A", "B", 99); // đổi trọng số A-B
g.removeEdge("C", "D");       // ngắt cạnh C-D`,
      codeLanguage: "java",
      tags: [
        "Graph",
        "Adjacency List",
        "BFS",
        "DFS",
        "addEdge",
        "removeEdge",
        "updateWeight",
        "printGraph",
      ],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────── Cycle Detection & Topological Sort ─────────────────────
    {
      id: "ds-gr-2",
      question:
        "Detect Cycle in Directed & Undirected Graph, and implement Topological Sort (Kahn's Algorithm & DFS).",
      answer:
        "**Cycle in Undirected Graph**: Dùng DFS, nếu gặp node đã `visited` và node đó **không phải là cha trực tiếp** (`parent`) thì có chu trình. **Cycle in Directed Graph**: Cần theo dõi cả `visited` và `inStack` (đang nằm trong nhánh đệ quy hiện tại). Nếu gặp lại node đang ở trong `inStack` → có **Back-edge** tức chu trình. **Topological Sort**: Chỉ áp dụng cho **DAG** (Directed Acyclic Graph). Thứ tự topo là thứ tự tuyến tính các đỉnh sao cho mọi cung $u \\to v$ thì $u$ đứng trước $v$. **Kahn's Algorithm (BFS)**: Tính `in-degree` của mọi đỉnh, đưa đỉnh có `in-degree == 0` vào Queue. Rút đỉnh ra, giảm `in-degree` các đỉnh kề; nếu giảm về 0 thì đẩy vào Queue. Nếu số đỉnh lấy ra $< V$ → đồ thị có chu trình!",
      code: `// ─── 1. TOPOLOGICAL SORT (Kahn's Algorithm - BFS) ─── O(V + E)
static int[] topoSortKahn(int numCourses, int[][] prerequisites) {
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < numCourses; i++) adj.add(new ArrayList<>());
    int[] inDegree = new int[numCourses];

    // Build Graph & In-degree
    for (int[] pre : prerequisites) {
        int u = pre[1], v = pre[0]; // u -> v (học u xong mới học v)
        adj.get(u).add(v);
        inDegree[v]++;
    }

    // Đẩy tất cả đỉnh có in-degree = 0 vào Queue
    Queue<Integer> q = new LinkedList<>();
    for (int i = 0; i < numCourses; i++) {
        if (inDegree[i] == 0) q.offer(i);
    }

    int[] order = new int[numCourses];
    int idx = 0;

    while (!q.isEmpty()) {
        int u = q.poll();
        order[idx++] = u;

        for (int v : adj.get(u)) {
            inDegree[v]--;
            if (inDegree[v] == 0) q.offer(v);
        }
    }

    // Nếu không lấy đủ numCourses đỉnh -> có chu trình (không thể hoàn thành)
    return idx == numCourses ? order : new int[]{};
}

// ─── 2. DETECT CYCLE (Directed Graph) ─── O(V + E)
static boolean hasCycleDirected(int V, List<List<Integer>> adj) {
    boolean[] visited = new boolean[V];
    boolean[] inStack = new boolean[V]; // Call stack hiện tại

    for (int i = 0; i < V; i++) {
        if (!visited[i]) {
            if (dfsCheckCycle(i, adj, visited, inStack)) return true;
        }
    }
    return false;
}

static boolean dfsCheckCycle(int u, List<List<Integer>> adj, boolean[] visited, boolean[] inStack) {
    visited[u] = true;
    inStack[u] = true;

    for (int v : adj.get(u)) {
        if (!visited[v]) {
            if (dfsCheckCycle(v, adj, visited, inStack)) return true;
        } else if (inStack[v]) {
            return true; // Gặp lại node đang trong stack đệ quy -> CHU TRÌNH!
        }
    }

    inStack[u] = false; // backtrack
    return false;
}

// ─── 3. DETECT CYCLE (Undirected Graph) ─── O(V + E)
static boolean hasCycleUndirected(int V, List<List<Integer>> adj) {
    boolean[] visited = new boolean[V];
    for (int i = 0; i < V; i++) {
        if (!visited[i]) {
            if (dfsUndirectedCycle(i, -1, adj, visited)) return true;
        }
    }
    return false;
}

static boolean dfsUndirectedCycle(int u, int parent, List<List<Integer>> adj, boolean[] visited) {
    visited[u] = true;
    for (int v : adj.get(u)) {
        if (!visited[v]) {
            if (dfsUndirectedCycle(v, u, adj, visited)) return true;
        } else if (v != parent) {
            return true; // Đã thăm và không phải là cha trực tiếp -> CHU TRÌNH!
        }
    }
    return false;
}`,
      codeLanguage: "java",
      tags: [
        "Cycle Detection",
        "Topological Sort",
        "Kahn Algorithm",
        "DAG",
        "Course Schedule",
        "LeetCode",
      ],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────── Dijkstra Shortest Path & Number of Islands ─────────────────────
    {
      id: "ds-gr-3",
      question:
        "Dijkstra's Shortest Path Algorithm (with PriorityQueue) and Number of Islands (Connected Components).",
      answer:
        "**Dijkstra**: Tìm đường đi ngắn nhất từ một đỉnh nguồn đến tất cả đỉnh còn lại trên đồ thị có trọng số **không âm**. Dùng `PriorityQueue<Node>` để luôn lấy đỉnh có khoảng cách tạm thời nhỏ nhất. Độ phức tạp: **O((V + E) log V)**. **Number of Islands**: Duyệt ma trận 2D, khi gặp đất liền (`'1'`), tăng số đảo và dùng BFS/DFS để loang (`Flood Fill`) đánh dấu tất cả các ô lân cận thành nước (`'0'`).",
      code: `// ─── 1. DIJKSTRA'S SHORTEST PATH ─── O((V + E) log V)
static int[] dijkstra(int V, List<List<int[]>> adj, int src) {
    // adj[u] chứa các int[]{v, weight}
    int[] dist = new int[V];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;

    // PriorityQueue lưu int[]{node, distance}, sắp theo khoảng cách tăng dần
    PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(a -> a[1]));
    pq.offer(new int[]{src, 0});

    while (!pq.isEmpty()) {
        int[] curr = pq.poll();
        int u = curr[0];
        int d = curr[1];

        // Nếu khoảng cách đã cũ (lớn hơn khoảng cách tối ưu hiện tại) thì bỏ qua
        if (d > dist[u]) continue;

        for (int[] edge : adj.get(u)) {
            int v = edge[0];
            int weight = edge[1];

            if (dist[u] + weight < dist[v]) {
                dist[v] = dist[u] + weight;
                pq.offer(new int[]{v, dist[v]});
            }
        }
    }
    return dist; // Mảng khoảng cách ngắn nhất từ src đến từng đỉnh
}

// ─── 2. NUMBER OF ISLANDS (Ma trận 2D) ─── O(M * N)
static int numIslands(char[][] grid) {
    if (grid == null || grid.length == 0) return 0;
    int islands = 0;
    int rows = grid.length, cols = grid[0].length;

    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] == '1') {
                islands++;
                sinkIslandDFS(grid, r, c); // đánh chìm đảo này
            }
        }
    }
    return islands;
}

static void sinkIslandDFS(char[][] grid, int r, int c) {
    if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length || grid[r][c] != '1') {
        return;
    }
    grid[r][c] = '0'; // đánh dấu đã thăm bằng cách chuyển thành nước

    // 4 hướng: trên, dưới, trái, phải
    sinkIslandDFS(grid, r - 1, c);
    sinkIslandDFS(grid, r + 1, c);
    sinkIslandDFS(grid, r, c - 1);
    sinkIslandDFS(grid, r, c + 1);
}`,
      codeLanguage: "java",
      tags: [
        "Dijkstra",
        "Shortest Path",
        "Number of Islands",
        "Connected Components",
        "BFS",
        "DFS",
        "LeetCode",
      ],
      difficulty: "hard",
      source: "LeetCode",
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// STACK & QUEUE — CÀI ĐẶT & BÀI TOÁN KINH ĐIỂN
// ─────────────────────────────────────────────────────────────
export const DS_STACK_QUEUE_TOPIC: KnowledgeTopic = {
  id: "ds-stack-queue",
  title: "Stack & Queue — Cài đặt & Bài toán",
  icon: "🥞",
  color: "#f59e0b",
  description:
    "Custom Stack/Queue (Array & Linked), MinStack O(1), Monotonic Stack, Next Greater Element, Queue using Stacks, Valid Parentheses",
  qnas: [
    // ───────────────────── Custom Stack & Queue ─────────────────────
    {
      id: "ds-sq-1",
      question:
        "Implement a Custom Stack and Custom Queue from scratch with push/enqueue (add), pop/dequeue (delete), peek, update, and print.",
      answer:
        "**Stack (LIFO - Last In First Out)**: Thêm và lấy ra cùng một đầu `top`. **Queue (FIFO - First In First Out)**: Thêm ở `tail`, lấy ra ở `head`. Cả hai có thể cài đặt bằng mảng tự mở rộng hoặc danh sách liên kết. Trong Java, nên dùng `ArrayDeque` thay vì lớp cũ `java.util.Stack` (vì `Stack` kế thừa `Vector` bị đồng bộ hóa chậm).",
      code: `// ─── 1. CUSTOM ARRAY STACK ───
public class MyStack<E> {
    private Object[] data;
    private int top = -1;

    public MyStack(int capacity) { data = new Object[capacity]; }

    // PUSH (ADD) — O(1) amortized
    public void push(E val) {
        if (top == data.length - 1) data = Arrays.copyOf(data, data.length * 2);
        data[++top] = val;
    }

    // POP (DELETE) — O(1)
    @SuppressWarnings("unchecked")
    public E pop() {
        if (isEmpty()) throw new EmptyStackException();
        E val = (E) data[top];
        data[top--] = null; // GC
        return val;
    }

    // PEEK — O(1)
    @SuppressWarnings("unchecked")
    public E peek() {
        if (isEmpty()) throw new EmptyStackException();
        return (E) data[top];
    }

    // UPDATE TOP — O(1)
    public void updateTop(E newVal) {
        if (isEmpty()) throw new EmptyStackException();
        data[top] = newVal;
    }

    // PRINT STACK — O(n)
    public void print() {
        System.out.print("Stack (Top -> Bottom): [");
        for (int i = top; i >= 0; i--) {
            System.out.print(data[i] + (i > 0 ? ", " : ""));
        }
        System.out.println("]");
    }

    public boolean isEmpty() { return top == -1; }
    public int size() { return top + 1; }
}

// ─── 2. QUEUE USING TWO STACKS ─── O(1) Amortized
class QueueUsingStacks<E> {
    private final Deque<E> inStack = new ArrayDeque<>();
    private final Deque<E> outStack = new ArrayDeque<>();

    // ENQUEUE — O(1)
    public void enqueue(E x) { inStack.push(x); }

    // DEQUEUE — O(1) amortized
    public E dequeue() {
        move();
        return outStack.pop();
    }

    // PEEK — O(1) amortized
    public E peek() {
        move();
        return outStack.peek();
    }

    private void move() {
        if (outStack.isEmpty()) {
            while (!inStack.isEmpty()) {
                outStack.push(inStack.pop()); // đảo thứ tự -> FIFO
            }
        }
    }

    public boolean isEmpty() { return inStack.isEmpty() && outStack.isEmpty(); }
}`,
      codeLanguage: "java",
      tags: [
        "Stack",
        "Queue",
        "Queue using Stacks",
        "ArrayDeque",
        "push",
        "pop",
        "peek",
      ],
      difficulty: "easy",
      source: "GeeksForGeeks",
    },

    // ───────────────────── Min Stack & Monotonic Stack ─────────────────────
    {
      id: "ds-sq-2",
      question:
        "Implement MinStack (O(1) getMin) and solve Monotonic Stack problems: Next Greater Element, Daily Temperatures, Valid Parentheses.",
      answer:
        "**MinStack**: Duy trì thêm một stack phụ lưu giá trị `min` tương ứng ở mỗi thời điểm, hoặc lưu phần tử dạng cặp `(val, currentMin)`. Mọi thao tác `push`, `pop`, `getMin` đều đạt **O(1)**. **Monotonic Stack**: Duy trì stack các phần tử tăng dần hoặc giảm dần theo thứ tự. Dùng khi cần tìm **phần tử lớn hơn/nhỏ hơn đầu tiên** ở bên trái hoặc bên phải (Next Greater/Smaller Element) trong **O(n)**.",
      code: `// ─── 1. MIN STACK (O(1) time & space) ───
class MinStack {
    private static class Node {
        int val;
        int min;
        Node next;
        Node(int val, int min, Node next) {
            this.val = val; this.min = min; this.next = next;
        }
    }
    private Node head;

    public void push(int val) {
        if (head == null) head = new Node(val, val, null);
        else head = new Node(val, Math.min(val, head.min), head);
    }
    public void pop() { head = head.next; }
    public int top() { return head.val; }
    public int getMin() { return head.min; }
}

// ─── 2. NEXT GREATER ELEMENT ─── O(n) Monotonic Stack
static int[] nextGreaterElement(int[] nums) {
    int n = nums.length;
    int[] result = new int[n];
    Arrays.fill(result, -1);
    Deque<Integer> stack = new ArrayDeque<>(); // lưu INDEX

    for (int i = 0; i < n; i++) {
        // Trong khi phần tử hiện tại lớn hơn đỉnh stack -> tìm thấy Next Greater
        while (!stack.isEmpty() && nums[i] > nums[stack.peek()]) {
            int prevIdx = stack.pop();
            result[prevIdx] = nums[i];
        }
        stack.push(i);
    }
    return result;
}
// nums = [2, 1, 2, 4, 3] -> [4, 2, 4, -1, -1]

// ─── 3. DAILY TEMPERATURES (số ngày chờ đến khi ấm hơn) ─── O(n)
static int[] dailyTemperatures(int[] temps) {
    int n = temps.length;
    int[] days = new int[n];
    Deque<Integer> stack = new ArrayDeque<>(); // lưu index

    for (int i = 0; i < n; i++) {
        while (!stack.isEmpty() && temps[i] > temps[stack.peek()]) {
            int prev = stack.pop();
            days[prev] = i - prev; // khoảng cách số ngày
        }
        stack.push(i);
    }
    return days;
}
// temps = [73, 74, 75, 71, 69, 72, 76, 73] -> [1, 1, 4, 2, 1, 1, 0, 0]

// ─── 4. VALID PARENTHESES ─── O(n)
static boolean isValidParentheses(String s) {
    Deque<Character> stack = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(') stack.push(')');
        else if (c == '{') stack.push('}');
        else if (c == '[') stack.push(']');
        else if (stack.isEmpty() || stack.pop() != c) return false;
    }
    return stack.isEmpty();
}`,
      codeLanguage: "java",
      tags: [
        "MinStack",
        "Monotonic Stack",
        "Next Greater Element",
        "Daily Temperatures",
        "Valid Parentheses",
        "LeetCode",
      ],
      difficulty: "medium",
      source: "LeetCode",
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// CUSTOM HASHMAP & SEGMENT TREE (RANGE QUERIES)
// ─────────────────────────────────────────────────────────────
export const DS_HASHMAP_SEGMENT_TOPIC: KnowledgeTopic = {
  id: "ds-hashmap-segment",
  title: "HashMap & Segment Tree",
  icon: "⚡",
  color: "#8b5cf6",
  description:
    "Custom HashMap with chaining & resize, Subarray Sum Equals K, Segment Tree & Fenwick Tree (Range Query & Update)",
  qnas: [
    // ───────────────────── Custom HashMap ─────────────────────
    {
      id: "ds-hm-1",
      question:
        "Implement a Custom HashMap from scratch with put (add/update), get (search), remove (delete), collision handling by chaining, dynamic resize, and print.",
      answer:
        "**HashMap** dùng mảng bucket `Entry<K, V>[]`. `hash(key) = (key.hashCode() ^ (h >>> 16)) & (capacity - 1)`. Xử lý va chạm (collision) bằng **Separate Chaining (LinkedList)**. Khi `size >= capacity * loadFactor` (mặc định 0.75), mảng được **rehash gấp đôi dung lượng**. Thao tác `put`, `get`, `remove` đạt trung bình **O(1)**.",
      code: `public class MyHashMap<K, V> {
    private static class Entry<K, V> {
        final K key;
        V value;
        Entry<K, V> next;
        Entry(K key, V value, Entry<K, V> next) {
            this.key = key; this.value = value; this.next = next;
        }
    }

    private Entry<K, V>[] buckets;
    private int capacity;
    private int size;
    private final float loadFactor;

    @SuppressWarnings("unchecked")
    public MyHashMap() {
        this.capacity = 16;
        this.loadFactor = 0.75f;
        this.buckets = new Entry[capacity];
    }

    private int getBucketIndex(K key) {
        if (key == null) return 0;
        int h = key.hashCode();
        h = h ^ (h >>> 16); // spread bits
        return h & (capacity - 1); // tương đương h % capacity
    }

    // ─── PUT (ADD / UPDATE) ─── O(1) avg
    public V put(K key, V value) {
        int idx = getBucketIndex(key);
        Entry<K, V> curr = buckets[idx];

        // Kiểm tra xem key đã tồn tại chưa -> UPDATE
        while (curr != null) {
            if (Objects.equals(curr.key, key)) {
                V old = curr.value;
                curr.value = value;
                return old;
            }
            curr = curr.next;
        }

        // Chèn mới vào đầu linked list của bucket (O(1))
        buckets[idx] = new Entry<>(key, value, buckets[idx]);
        size++;

        if (size >= capacity * loadFactor) {
            resize();
        }
        return null;
    }

    // ─── GET (SEARCH) ─── O(1) avg
    public V get(K key) {
        int idx = getBucketIndex(key);
        Entry<K, V> curr = buckets[idx];
        while (curr != null) {
            if (Objects.equals(curr.key, key)) return curr.value;
            curr = curr.next;
        }
        return null;
    }

    // ─── REMOVE (DELETE) ─── O(1) avg
    public V remove(K key) {
        int idx = getBucketIndex(key);
        Entry<K, V> curr = buckets[idx];
        Entry<K, V> prev = null;

        while (curr != null) {
            if (Objects.equals(curr.key, key)) {
                if (prev == null) buckets[idx] = curr.next;
                else prev.next = curr.next;
                size--;
                return curr.value;
            }
            prev = curr;
            curr = curr.next;
        }
        return null;
    }

    // ─── RESIZE (REHASH) ─── O(n)
    @SuppressWarnings("unchecked")
    private void resize() {
        int newCap = capacity * 2;
        Entry<K, V>[] newBuckets = new Entry[newCap];

        for (int i = 0; i < capacity; i++) {
            Entry<K, V> curr = buckets[i];
            while (curr != null) {
                Entry<K, V> next = curr.next;
                // Tính index mới theo newCap
                int newIdx = (curr.key == null) ? 0 : (curr.key.hashCode() ^ (curr.key.hashCode() >>> 16)) & (newCap - 1);
                curr.next = newBuckets[newIdx];
                newBuckets[newIdx] = curr;
                curr = next;
            }
        }
        this.buckets = newBuckets;
        this.capacity = newCap;
    }

    // ─── PRINT MAP ─── O(n)
    public void printMap() {
        System.out.println("HashMap (size=" + size + ", cap=" + capacity + "):");
        for (int i = 0; i < capacity; i++) {
            if (buckets[i] != null) {
                System.out.print("  Bucket [" + i + "]: ");
                Entry<K, V> curr = buckets[i];
                while (curr != null) {
                    System.out.print("{" + curr.key + "=" + curr.value + "} -> ");
                    curr = curr.next;
                }
                System.out.println("null");
            }
        }
    }
}

// ─── Demo ───
MyHashMap<String, Integer> map = new MyHashMap<>();
map.put("Java", 17);
map.put("Spring", 3);
map.put("Docker", 20);
map.put("Java", 21); // UPDATE Java: 17 -> 21
map.printMap();
System.out.println("Get Spring: " + map.get("Spring")); // 3
map.remove("Docker");
System.out.println("Get Docker: " + map.get("Docker")); // null`,
      codeLanguage: "java",
      tags: [
        "Custom HashMap",
        "Separate Chaining",
        "Hashing",
        "resize",
        "put",
        "get",
        "remove",
      ],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────── Segment Tree & Range Queries ─────────────────────
    {
      id: "ds-st-1",
      question:
        "Implement a Segment Tree from scratch supporting Point Updates and Range Sum / Minimum Queries in O(log n).",
      answer:
        "**Segment Tree** là cây nhị phân lưu trữ thông tin của các khoảng con (segment). Cho mảng kích thước $N$, cây có tối đa $4N$ node. Mỗi node biểu diễn khoảng `[L, R]`, con trái lưu `[L, mid]`, con phải lưu `[mid + 1, R]`. **Build**: $O(N)$. **Point Update**: $O(\\log N)$. **Range Query (Sum/Min/Max)**: $O(\\log N)$. Vượt trội hơn Prefix Sum Array (vì Prefix Sum cập nhật điểm tốn $O(N)$).",
      code: `public class SegmentTree {
    private final int[] tree;
    private final int n;

    public SegmentTree(int[] arr) {
        this.n = arr.length;
        this.tree = new int[4 * n]; // cấp phát tối đa 4N node
        build(arr, 0, 0, n - 1);
    }

    // ─── BUILD TREE ─── O(N)
    private void build(int[] arr, int node, int start, int end) {
        if (start == end) {
            tree[node] = arr[start]; // node lá
            return;
        }
        int mid = start + (end - start) / 2;
        int leftChild = 2 * node + 1;
        int rightChild = 2 * node + 2;

        build(arr, leftChild, start, mid);
        build(arr, rightChild, mid + 1, end);

        tree[node] = tree[leftChild] + tree[rightChild]; // lưu tổng khoảng
    }

    // ─── POINT UPDATE ─── O(log N) — gán arr[idx] = val
    public void update(int idx, int val) {
        updateRec(0, 0, n - 1, idx, val);
    }

    private void updateRec(int node, int start, int end, int idx, int val) {
        if (start == end) {
            tree[node] = val;
            return;
        }
        int mid = start + (end - start) / 2;
        int leftChild = 2 * node + 1;
        int rightChild = 2 * node + 2;

        if (idx <= mid) {
            updateRec(leftChild, start, mid, idx, val);
        } else {
            updateRec(rightChild, mid + 1, end, idx, val);
        }
        tree[node] = tree[leftChild] + tree[rightChild]; // cập nhật ngược lên gốc
    }

    // ─── RANGE SUM QUERY [L, R] ─── O(log N)
    public int querySum(int L, int R) {
        return queryRec(0, 0, n - 1, L, R);
    }

    private int queryRec(int node, int start, int end, int L, int R) {
        // Trường hợp 1: Khoảng node [start, end] nằm hoàn toàn ngoài [L, R]
        if (r_out_of_bounds(start, end, L, R)) return 0;

        // Trường hợp 2: Khoảng node [start, end] nằm hoàn toàn bên trong [L, R]
        if (L <= start && end <= R) return tree[node];

        // Trường hợp 3: Giao nhau một phần -> chia đôi truy vấn
        int mid = start + (end - start) / 2;
        int leftSum = queryRec(2 * node + 1, start, mid, L, R);
        int rightSum = queryRec(2 * node + 2, mid + 1, end, L, R);
        return leftSum + rightSum;
    }

    private boolean r_out_of_bounds(int start, int end, int L, int R) {
        return end < L || start > R;
    }
}

// ─── Demo ───
// arr = [1, 3, 5, 7, 9, 11]
int[] arr = {1, 3, 5, 7, 9, 11};
SegmentTree st = new SegmentTree(arr);

// Query tổng khoảng [1, 3] = arr[1] + arr[2] + arr[3] = 3 + 5 + 7 = 15
System.out.println("Sum [1, 3]: " + st.querySum(1, 3)); // 15

// Update arr[1] = 10 (mảng thành [1, 10, 5, 7, 9, 11])
st.update(1, 10);

// Query lại khoảng [1, 3] = 10 + 5 + 7 = 22
System.out.println("Sum [1, 3] sau update: " + st.querySum(1, 3)); // 22`,
      codeLanguage: "java",
      tags: [
        "Segment Tree",
        "Range Sum Query",
        "Point Update",
        "Range Query",
        "Binary Indexed Tree",
        "LeetCode",
      ],
      difficulty: "hard",
      source: "LeetCode",
    },
  ],
};

