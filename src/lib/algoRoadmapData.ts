// ============================================================
// ALGORITHM LEARNING ROADMAP DATA
// Structured 6-phase Java Algorithm & Data Structures Roadmap
// ============================================================

export type AlgoDifficulty = "easy" | "medium" | "hard";

export interface AlgoProblem {
  id: string;
  title: string;
  difficulty: AlgoDifficulty;
  pattern: string;
  hint: string;
}

export interface AlgoLesson {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
}

export interface AlgoPhase {
  id: string;
  step: number;
  title: string;
  subtitle: string;
  level: AlgoDifficulty;
  estimatedHours: number;
  icon: string;
  color: string;
  javaApis: string[];
  linkedTopicIds: string[];
  primaryTopicId: string;
  lessons: AlgoLesson[];
  problems: AlgoProblem[];
}

export const ALGO_ROADMAP_PHASES: AlgoPhase[] = [
  {
    id: "phase-1-foundation",
    step: 1,
    title: "Nền tảng & Độ phức tạp thuật toán",
    subtitle: "Big-O Notation, Recursion, Bitwise & Java Collections Complexity",
    level: "easy",
    estimatedHours: 8,
    icon: "🧱",
    color: "#3b82f6",
    javaApis: ["Arrays", "ArrayList", "HashMap", "HashSet", "Math"],
    linkedTopicIds: ["algorithms"],
    primaryTopicId: "algorithms",
    lessons: [
      {
        id: "p1-l1",
        title: "Phân tích Time & Space Complexity (Big-O)",
        description:
          "Hiểu O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ), khái niệm Amortized O(1) và cách ước lượng độ phức tạp từ ràng buộc n.",
        estimatedMinutes: 90,
      },
      {
        id: "p1-l2",
        title: "Độ phức tạp của Java Collections Framework",
        description:
          "Nắm chắc thời gian get/add/remove/contains của ArrayList, LinkedList, HashMap, TreeMap, PriorityQueue, ArrayDeque.",
        estimatedMinutes: 90,
      },
      {
        id: "p1-l3",
        title: "Đệ quy (Recursion) & Call Stack",
        description:
          "Cách xác định Base Case, Recursive Step, phân tích cây đệ quy và không gian bộ nhớ Stack O(depth).",
        estimatedMinutes: 120,
      },
      {
        id: "p1-l4",
        title: "Bit Manipulation cơ bản",
        description:
          "Các phép toán AND (&), OR (|), XOR (^), dịch bit (<<, >>), kiểm tra chẵn/lẻ, tắt bit phải nhất n & (n - 1).",
        estimatedMinutes: 90,
      },
    ],
    problems: [
      {
        id: "p1-q1",
        title: "Two Sum",
        difficulty: "easy",
        pattern: "HashMap Lookup",
        hint: "Dùng HashMap lưu (giá trị -> index) để tìm complement = target - nums[i] trong O(1).",
      },
      {
        id: "p1-q2",
        title: "Contains Duplicate",
        difficulty: "easy",
        pattern: "HashSet",
        hint: "Duyệt mảng và thêm vào HashSet; nếu set.add(x) trả về false thì có phần tử trùng.",
      },
      {
        id: "p1-q3",
        title: "Valid Anagram",
        difficulty: "easy",
        pattern: "Frequency Array int[26]",
        hint: "Đếm tần suất ký tự bằng mảng int[26] (+1 cho s, -1 cho t) rồi kiểm tra tất cả bằng 0.",
      },
      {
        id: "p1-q4",
        title: "Single Number",
        difficulty: "easy",
        pattern: "Bitwise XOR",
        hint: "Áp dụng tính chất a ^ a = 0 và a ^ 0 = a để tìm số xuất hiện lẻ lần trong O(1) space.",
      },
    ],
  },
  {
    id: "phase-2-linear",
    step: 2,
    title: "Mảng, Chuỗi, Two Pointers & Sliding Window",
    subtitle: "ArrayList, Hashing, Prefix Sum & Kỹ thuật cửa sổ trượt",
    level: "easy",
    estimatedHours: 14,
    icon: "📋",
    color: "#06b6d4",
    javaApis: ["StringBuilder", "HashMap", "HashSet", "Arrays.sort", "List<Integer>"],
    linkedTopicIds: ["ds-arraylist", "algorithms", "ds-hashmap-segment"],
    primaryTopicId: "ds-arraylist",
    lessons: [
      {
        id: "p2-l1",
        title: "Cơ chế nội bộ ArrayList & HashMap",
        description:
          "Dynamic resizing (1.5x), System.arraycopy, hashCode/equals contract, bucket & treeify trong HashMap Java 8+.",
        estimatedMinutes: 120,
      },
      {
        id: "p2-l2",
        title: "Two Pointers (Hai con trỏ)",
        description:
          "Hai con trỏ ngược chiều (sorted array, palindrome) và cùng chiều (in-place remove duplicates, partition).",
        estimatedMinutes: 150,
      },
      {
        id: "p2-l3",
        title: "Sliding Window (Cửa sổ trượt)",
        description:
          "Cửa sổ kích thước cố định và cửa sổ co giãn (expand right, shrink left khi vi phạm điều kiện).",
        estimatedMinutes: 180,
      },
      {
        id: "p2-l4",
        title: "Prefix Sum & Subarray Sum",
        description:
          "Mảng cộng dồn prefix[i] kết hợp HashMap để đếm hoặc tìm độ dài subarray có tổng bằng K trong O(n).",
        estimatedMinutes: 120,
      },
    ],
    problems: [
      {
        id: "p2-q1",
        title: "Best Time to Buy and Sell Stock",
        difficulty: "easy",
        pattern: "Greedy / Running Min",
        hint: "Theo dõi giá thấp nhất tính đến hiện tại (minPrice) và cập nhật maxProfit = max(maxProfit, price - minPrice).",
      },
      {
        id: "p2-q2",
        title: "Container With Most Water",
        difficulty: "medium",
        pattern: "Two Pointers",
        hint: "Đặt left=0, right=n-1. Luôn dịch con trỏ có chiều cao nhỏ hơn vào trong để tìm diện tích lớn hơn.",
      },
      {
        id: "p2-q3",
        title: "Longest Substring Without Repeating Characters",
        difficulty: "medium",
        pattern: "Sliding Window + HashMap",
        hint: "Lưu vị trí xuất hiện gần nhất của ký tự; khi gặp ký tự trùng trong window, nhảy left = max(left, lastIdx + 1).",
      },
      {
        id: "p2-q4",
        title: "3Sum",
        difficulty: "medium",
        pattern: "Sort + Two Pointers",
        hint: "Sort mảng, cố định phần tử i (bỏ qua trùng lặp), dùng Two Pointers tìm cặp có tổng = -nums[i].",
      },
      {
        id: "p2-q5",
        title: "Subarray Sum Equals K",
        difficulty: "medium",
        pattern: "Prefix Sum + HashMap",
        hint: "Nếu prefixSum - k đã xuất hiện trước đó, cộng số lần xuất hiện đó vào kết quả.",
      },
    ],
  },
  {
    id: "phase-3-linkedlist-stack-queue",
    step: 3,
    title: "LinkedList, Stack & Queue",
    subtitle: "Fast/Slow Pointers, Monotonic Stack, Circular Buffer & Deque",
    level: "medium",
    estimatedHours: 12,
    icon: "🔗",
    color: "#8b5cf6",
    javaApis: ["ArrayDeque", "Deque<T>", "LinkedList<T>", "Stack (tránh dùng, ưu tiên ArrayDeque)"],
    linkedTopicIds: ["ds-linkedlist", "ds-circular-deque", "ds-stack-queue"],
    primaryTopicId: "ds-linkedlist",
    lessons: [
      {
        id: "p3-l1",
        title: "Singly & Doubly LinkedList + Dummy Node",
        description:
          "Kỹ thuật dùng Dummy Head để xử lý edge cases, đảo ngược LinkedList (iterative & recursive), ghép danh sách.",
        estimatedMinutes: 150,
      },
      {
        id: "p3-l2",
        title: "Fast & Slow Pointers (Floyd's Cycle Detection)",
        description:
          "Tìm điểm giữa LinkedList, phát hiện chu trình (cycle) và tìm nút bắt đầu chu trình trong O(1) space.",
        estimatedMinutes: 120,
      },
      {
        id: "p3-l3",
        title: "Stack & Monotonic Stack",
        description:
          "Dùng ArrayDeque làm Stack, xử lý dấu ngoặc, Next Greater Element, tính diện tích hình chữ nhật lớn nhất.",
        estimatedMinutes: 150,
      },
      {
        id: "p3-l4",
        title: "Queue, Circular Ring Buffer & Monotonic Deque",
        description:
          "Thiết kế Circular Queue bằng mảng vòng (head, tail, capacity), Sliding Window Maximum với Deque.",
        estimatedMinutes: 120,
      },
    ],
    problems: [
      {
        id: "p3-q1",
        title: "Reverse Linked List",
        difficulty: "easy",
        pattern: "LinkedList In-place",
        hint: "Dùng 3 con trỏ prev, curr, next; ở mỗi bước lưu next = curr.next rồi trỏ curr.next = prev.",
      },
      {
        id: "p3-q2",
        title: "Add Two Numbers",
        difficulty: "medium",
        pattern: "LinkedList + Carry",
        hint: "Dùng dummy head, duyệt đồng thời l1 và l2 với biến nhớ carry = sum / 10.",
      },
      {
        id: "p3-q3",
        title: "Valid Parentheses",
        difficulty: "easy",
        pattern: "Stack (ArrayDeque)",
        hint: "Gặp dấu mở thì push dấu đóng tương ứng vào stack; gặp dấu đóng thì pop và so sánh.",
      },
      {
        id: "p3-q4",
        title: "Daily Temperatures",
        difficulty: "medium",
        pattern: "Monotonic Decreasing Stack",
        hint: "Lưu index vào stack; khi gặp nhiệt độ cao hơn đỉnh stack, pop và tính khoảng cách ngày i - prevIdx.",
      },
      {
        id: "p3-q5",
        title: "Sliding Window Maximum",
        difficulty: "hard",
        pattern: "Monotonic Deque",
        hint: "Duy trì Deque giảm dần theo giá trị: loại phần tử hết hạn ở đầu và phần tử nhỏ hơn ở cuối.",
      },
    ],
  },
  {
    id: "phase-4-search-sort-heap",
    step: 4,
    title: "Binary Search, Sorting & Heap",
    subtitle: "Tìm kiếm nhị phân trên đáp án, Divide & Conquer, PriorityQueue Top-K",
    level: "medium",
    estimatedHours: 14,
    icon: "⚡",
    color: "#f59e0b",
    javaApis: ["Arrays.binarySearch", "PriorityQueue", "Comparator", "Collections.sort"],
    linkedTopicIds: ["algorithms", "algorithms-advanced", "ds-trie-heap"],
    primaryTopicId: "algorithms-advanced",
    lessons: [
      {
        id: "p4-l1",
        title: "Binary Search chuẩn & Lower/Upper Bound",
        description:
          "Tránh integer overflow với mid = left + (right - left) / 2, xử lý mảng xoay (Rotated Array) và tìm biên trái/phải.",
        estimatedMinutes: 150,
      },
      {
        id: "p4-l2",
        title: "Binary Search on Answer",
        description:
          "Áp dụng Binary Search khi không gian nghiệm có tính đơn điệu (Monotonic predicate condition(mid)).",
        estimatedMinutes: 150,
      },
      {
        id: "p4-l3",
        title: "Merge Sort, Quick Sort & Intervals",
        description:
          "Chia để trị O(n log n), QuickSelect tìm phần tử thứ K trong O(n) trung bình, gộp khoảng (Merge Intervals).",
        estimatedMinutes: 150,
      },
      {
        id: "p4-l4",
        title: "Heap (PriorityQueue) & Two Heaps Pattern",
        description:
          "Top-K dùng Min-Heap kích thước K, K-way Merge, và dùng Max-Heap + Min-Heap tìm Median luồng dữ liệu.",
        estimatedMinutes: 150,
      },
    ],
    problems: [
      {
        id: "p4-q1",
        title: "Search in Rotated Sorted Array",
        difficulty: "medium",
        pattern: "Modified Binary Search",
        hint: "Tại mỗi bước ít nhất một nửa [left..mid] hoặc [mid..right] luôn được sắp xếp; kiểm tra target có nằm trong nửa đó không.",
      },
      {
        id: "p4-q2",
        title: "Koko Eating Bananas",
        difficulty: "medium",
        pattern: "Binary Search on Answer",
        hint: "Tìm tốc độ k nhỏ nhất trong [1, max(piles)] sao cho tổng số giờ ăn <= h.",
      },
      {
        id: "p4-q3",
        title: "Merge Intervals",
        difficulty: "medium",
        pattern: "Sorting + Greedy",
        hint: "Sort các khoảng theo thời gian bắt đầu; nếu curr.start <= prev.end thì gộp prev.end = max(prev.end, curr.end).",
      },
      {
        id: "p4-q4",
        title: "Top K Frequent Elements",
        difficulty: "medium",
        pattern: "HashMap + Heap / Bucket Sort",
        hint: "Đếm tần suất bằng HashMap, sau đó dùng Min-Heap size K hoặc Bucket Sort O(n).",
      },
      {
        id: "p4-q5",
        title: "Find Median from Data Stream",
        difficulty: "hard",
        pattern: "Two Heaps",
        hint: "Dùng Max-Heap cho nửa nhỏ và Min-Heap cho nửa lớn, luôn giữ chênh lệch kích thước <= 1.",
      },
    ],
  },
  {
    id: "phase-5-tree-backtracking",
    step: 5,
    title: "Tree, BST, Trie & Backtracking",
    subtitle: "DFS/BFS trên cây, Cây tìm kiếm nhị phân, Trie & Quay lui vét cạn",
    level: "medium",
    estimatedHours: 18,
    icon: "🌳",
    color: "#10b981",
    javaApis: ["TreeNode (custom)", "ArrayDeque (BFS)", "TreeMap / TreeSet", "StringBuilder"],
    linkedTopicIds: ["ds-tree", "ds-avl-tree", "ds-trie-heap", "algorithms-advanced"],
    primaryTopicId: "ds-tree",
    lessons: [
      {
        id: "p5-l1",
        title: "Binary Tree DFS (Pre/In/Post-order) & BFS",
        description:
          "Duyệt cây đệ quy và không đệ quy, Level-order traversal bằng Queue, tính chiều cao và đường kính cây.",
        estimatedMinutes: 180,
      },
      {
        id: "p5-l2",
        title: "Binary Search Tree (BST) & AVL Self-Balancing",
        description:
          "Inorder cho dãy tăng dần, CRUD trên BST (tìm inorder successor khi xóa), hiểu phép xoay LL/RR/LR/RL của AVL.",
        estimatedMinutes: 180,
      },
      {
        id: "p5-l3",
        title: "Trie (Prefix Tree)",
        description:
          "Cài đặt TrieNode với children[26] hoặc Map, ứng dụng cho Autocomplete, Search Engine & Word Search.",
        estimatedMinutes: 120,
      },
      {
        id: "p5-l4",
        title: "Backtracking (Quay lui)",
        description:
          "Mẫu Choose -> Explore -> Unchoose cho bài toán Subsets, Permutations, Combination Sum, N-Queens.",
        estimatedMinutes: 180,
      },
    ],
    problems: [
      {
        id: "p5-q1",
        title: "Binary Tree Level Order Traversal",
        difficulty: "medium",
        pattern: "Tree BFS",
        hint: "Dùng Queue; ở mỗi tầng lấy size = queue.size() và duyệt đúng size phần tử đó.",
      },
      {
        id: "p5-q2",
        title: "Validate Binary Search Tree",
        difficulty: "medium",
        pattern: "BST DFS Range (min, max)",
        hint: "Truyền cận dưới/cận trên (Long.MIN_VALUE, Long.MAX_VALUE) xuống mỗi node con trái/phải.",
      },
      {
        id: "p5-q3",
        title: "Lowest Common Ancestor of a Binary Tree",
        difficulty: "medium",
        pattern: "Post-order DFS",
        hint: "Nếu node là null, p hoặc q thì trả về node; đệ quy trái và phải, nếu cả hai khác null thì node hiện tại là LCA.",
      },
      {
        id: "p5-q4",
        title: "Implement Trie (Prefix Tree)",
        difficulty: "medium",
        pattern: "Trie",
        hint: "Mỗi node chứa mảng children[26] và boolean isEndOfWord.",
      },
      {
        id: "p5-q5",
        title: "Subsets & Permutations",
        difficulty: "medium",
        pattern: "Backtracking",
        hint: "Với Subsets dùng tham số start để tránh lặp; với Permutations dùng mảng boolean[] used.",
      },
    ],
  },
  {
    id: "phase-6-graph-dp-design",
    step: 6,
    title: "Graph, Dynamic Programming & System Design",
    subtitle: "Topological Sort, Dijkstra, DSU, DP 1D/2D & LRU/LFU Cache",
    level: "hard",
    estimatedHours: 24,
    icon: "🚀",
    color: "#f43f5e",
    javaApis: ["List<List<Integer>>", "PriorityQueue<int[]>", "LinkedHashMap", "int[][] dp"],
    linkedTopicIds: ["ds-graph", "algorithms-expert", "algorithms-mastery", "ds-hashmap-segment"],
    primaryTopicId: "ds-graph",
    lessons: [
      {
        id: "p6-l1",
        title: "Graph Traversal (BFS/DFS), Grid & Topological Sort",
        description:
          "Biểu diễn Adjacency List, duyệt ma trận 4 hướng, phát hiện chu trình & sắp xếp topo (Kahn's Algorithm).",
        estimatedMinutes: 210,
      },
      {
        id: "p6-l2",
        title: "Union-Find (DSU) & Shortest Path (Dijkstra)",
        description:
          "Path compression & Union by rank O(α(n)), thuật toán Dijkstra với PriorityQueue cho đồ thị có trọng số dương.",
        estimatedMinutes: 180,
      },
      {
        id: "p6-l3",
        title: "Dynamic Programming 1D & 2D",
        description:
          "Xác định State, Transition, Base case; chuyển từ Memoization sang Tabulation & tối ưu bộ nhớ (Rolling Array).",
        estimatedMinutes: 240,
      },
      {
        id: "p6-l4",
        title: "Design Data Structures (LRU Cache, Segment Tree)",
        description:
          "Kết hợp HashMap + Doubly LinkedList cho LRU Cache O(1); Segment Tree cho Range Sum/Min Query O(log n).",
        estimatedMinutes: 180,
      },
    ],
    problems: [
      {
        id: "p6-q1",
        title: "Number of Islands",
        difficulty: "medium",
        pattern: "Grid DFS / BFS",
        hint: "Khi gặp ô '1', tăng biến đếm và dùng DFS/BFS đánh dấu toàn bộ đảo thành '0'.",
      },
      {
        id: "p6-q2",
        title: "Course Schedule (I & II)",
        difficulty: "medium",
        pattern: "Topological Sort (Kahn's BFS)",
        hint: "Tính inDegree cho từng môn; đưa các môn inDegree == 0 vào Queue và giảm inDegree các môn phụ thuộc.",
      },
      {
        id: "p6-q3",
        title: "Coin Change",
        difficulty: "medium",
        pattern: "Unbounded Knapsack DP",
        hint: "dp[a] = số đồng xu ít nhất tạo thành tổng a; dp[a] = min(dp[a], 1 + dp[a - coin]).",
      },
      {
        id: "p6-q4",
        title: "Longest Increasing Subsequence (LIS)",
        difficulty: "medium",
        pattern: "DP O(n²) / Patience Sort O(n log n)",
        hint: "Duy trì mảng tails[] tăng dần và dùng Binary Search tìm vị trí thay thế phần tử đầu tiên >= x.",
      },
      {
        id: "p6-q5",
        title: "LRU Cache",
        difficulty: "medium",
        pattern: "HashMap + Doubly LinkedList",
        hint: "HashMap lưu key -> Node để truy cập O(1); Doubly LinkedList đẩy node vừa dùng lên đầu và xóa ở đuôi.",
      },
    ],
  },
];
