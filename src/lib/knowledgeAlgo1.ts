// ============================================================
// ALGORITHMS — PART 1: FUNDAMENTALS
// Big-O, Sorting, Binary Search, Two Pointers / Sliding Window,
// Hash patterns, Linked List, Stack, Heap, Java pitfalls
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

export const ALGO_FUNDAMENTALS_TOPIC: KnowledgeTopic = {
  id: "algorithms",
  title: "Algorithms — Fundamentals",
  icon: "🧮",
  color: "#f43f5e",
  description: "Big-O, Sorting, Binary Search, Two Pointers, Sliding Window, Linked List, Stack, Heap",
  qnas: [
    // ───────────────────────── Big-O ─────────────────────────
    {
      id: "algo-1",
      question: "What is Big-O notation? What are the complexities of common Java collection operations and what is amortized O(1)?",
      answer:
        "**Big-O** describes how time/space grows with input size `n` in the **worst case**, ignoring constants. Order: `O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ) < O(n!)`. **Amortized O(1)** means a single operation may be expensive occasionally but the average over a sequence is constant — e.g. `ArrayList.add` doubles/grows the array (1.5×) rarely, so n adds cost O(n) total. Java cheat-sheet: `ArrayList` get O(1), add-end amortized O(1), insert/remove middle O(n), `contains` O(n); `LinkedList` get O(n), add/remove at ends O(1); `HashMap/HashSet` get/put/contains **O(1) avg**, O(log n) worst (treeified bucket); `TreeMap/TreeSet` O(log n); `PriorityQueue` offer/poll O(log n), peek O(1), build-heap from collection O(n); `ArrayDeque` push/pop/offer/poll O(1). Interview tip: always state **time AND space**, and count recursion stack as space. Constraint hint: n ≤ 10⁵ → aim O(n log n); n ≤ 10⁶ → O(n); n ≤ 20 → exponential/bitmask OK; n ≤ 500 → O(n³).",
      code: `// O(1)    - direct access
int x = arr[i];

// O(log n) - halve the problem each step
for (int i = n; i > 1; i /= 2) { /* ... */ }

// O(n)    - single pass
for (int v : arr) sum += v;

// O(n log n) - e.g. sorting
Arrays.sort(arr);

// O(n^2)  - nested loops over same input
for (int i = 0; i < n; i++)
    for (int j = 0; j < n; j++) { /* pair work */ }

// O(2^n)  - naive recursion (each call branches twice)
int fib(int n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }

// Space: iterative sum = O(1); recursive sum = O(n) call stack
int sumRec(int[] a, int i) { return i == a.length ? 0 : a[i] + sumRec(a, i + 1); }`,
      codeLanguage: "java",
      tags: ["Big O", "Time Complexity", "Space Complexity", "Amortized", "Collections"],
      difficulty: "easy",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Sorting ─────────────────────────
    {
      id: "algo-2",
      question: "Compare QuickSort, MergeSort and HeapSort. Which algorithms does Java's Arrays.sort and Collections.sort use?",
      answer:
        "**MergeSort**: divide & conquer, O(n log n) always, **stable**, needs O(n) extra space — ideal for linked lists and external sorting. **QuickSort**: pick pivot, partition, recurse — O(n log n) avg but **O(n²) worst** (bad pivot on sorted input without randomization), in-place O(log n) stack, **not stable**, excellent cache behaviour. **HeapSort**: O(n log n) always, O(1) space, not stable, slower in practice. **Java**: `Arrays.sort(int[])` (primitives) = **Dual-Pivot QuickSort**; `Arrays.sort(Object[])`/`Collections.sort`/`List.sort` = **TimSort** (hybrid merge + insertion sort that exploits existing runs, **stable**, O(n) on nearly-sorted data). Stability matters when sorting objects by multiple keys. Non-comparison sorts (Counting, Radix, Bucket) reach O(n + k) when keys are small integers. Pitfall: never write a comparator as `(a, b) -> a - b` — it **overflows**; use `Integer.compare(a, b)`.",
      code: `// Merge sort - stable, O(n log n), O(n) extra
static void mergeSort(int[] a, int l, int r, int[] tmp) {
    if (l >= r) return;
    int m = l + (r - l) / 2;
    mergeSort(a, l, m, tmp);
    mergeSort(a, m + 1, r, tmp);
    int i = l, j = m + 1, k = l;
    while (i <= m && j <= r) tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++]; // <= keeps stability
    while (i <= m) tmp[k++] = a[i++];
    while (j <= r) tmp[k++] = a[j++];
    System.arraycopy(tmp, l, a, l, r - l + 1);
}

// Quick sort - random pivot avoids the O(n^2) trap on sorted input
static void quickSort(int[] a, int lo, int hi) {
    if (lo >= hi) return;
    int p = a[lo + ThreadLocalRandom.current().nextInt(hi - lo + 1)];
    int i = lo, j = hi;
    while (i <= j) {
        while (a[i] < p) i++;
        while (a[j] > p) j--;
        if (i <= j) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; }
    }
    quickSort(a, lo, j);
    quickSort(a, i, hi);
}

// Multi-key stable sort of objects (TimSort)
people.sort(Comparator.comparing(Person::getCity)
                      .thenComparing(Person::getAge, Comparator.reverseOrder()));

// BAD: overflow when a = Integer.MAX_VALUE, b = -1
Comparator<Integer> bad  = (a, b) -> a - b;
Comparator<Integer> good = Integer::compare;`,
      codeLanguage: "java",
      tags: ["Sorting", "QuickSort", "MergeSort", "HeapSort", "TimSort", "Stability", "Comparator"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Binary Search ─────────────────────────
    {
      id: "algo-3",
      question: "How do you implement Binary Search correctly? Explain lower bound, searching a rotated array, and 'binary search on the answer'.",
      answer:
        "Binary search needs a **monotonic predicate** (sorted data, or a yes/no condition that flips once). Time O(log n), space O(1). Key rules: compute `mid = lo + (hi - lo) / 2` (**not** `(lo + hi) / 2` — int overflow); pick **one** loop invariant and stick to it (`lo <= hi` with `mid ± 1`, or `lo < hi` with `hi = mid`). **Lower bound** = first index where `a[i] >= target` (use it for insert position, first occurrence, counting). **Rotated sorted array**: at each step at least one half is sorted — check whether the target lies in the sorted half. **Binary search on the answer**: when the answer is a number in `[lo, hi]` and feasibility is monotonic (min speed, min capacity, max min-distance), binary search the value and test with a greedy `O(n)` check → O(n log range). Java built-ins: `Arrays.binarySearch`, `Collections.binarySearch` (returns `-(insertionPoint) - 1` if absent), `TreeMap.floorKey/ceilingKey`.",
      code: `static int binarySearch(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;          // overflow-safe
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
}

// Lower bound: first index with a[i] >= target (hi is exclusive)
static int lowerBound(int[] a, int target) {
    int lo = 0, hi = a.length;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= target) hi = mid; else lo = mid + 1;
    }
    return lo;
}

// Search in rotated sorted array (distinct values)
static int searchRotated(int[] a, int t) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == t) return mid;
        if (a[lo] <= a[mid]) {                       // left half sorted
            if (a[lo] <= t && t < a[mid]) hi = mid - 1; else lo = mid + 1;
        } else {                                     // right half sorted
            if (a[mid] < t && t <= a[hi]) lo = mid + 1; else hi = mid - 1;
        }
    }
    return -1;
}

// Binary search ON THE ANSWER: minimum eating speed to finish piles in h hours
static int minEatingSpeed(int[] piles, int h) {
    int lo = 1, hi = Arrays.stream(piles).max().getAsInt();
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        long hours = 0;
        for (int p : piles) hours += (p + mid - 1) / mid;   // ceil(p / mid)
        if (hours <= h) hi = mid; else lo = mid + 1;        // feasible -> try smaller
    }
    return lo;
}`,
      codeLanguage: "java",
      tags: ["Binary Search", "Lower Bound", "Rotated Array", "Binary Search on Answer", "Overflow"],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────────── Two pointers / sliding window ─────────────────────────
    {
      id: "algo-4",
      question: "Explain the Two Pointers and Sliding Window techniques. When do they apply?",
      answer:
        "Both turn O(n²) brute force into **O(n)** by never moving pointers backwards. **Two pointers (opposite ends)**: sorted array / palindrome / container problems — move the pointer that cannot improve the answer (Two-Sum II, 3Sum, Container With Most Water). **Fast & slow pointers**: linked-list cycle/middle, remove duplicates in place. **Sliding window**: contiguous subarray/substring with a constraint. Variable window: expand `right`, and while the window is invalid shrink `left` (longest substring without repeats, min subarray with sum ≥ target — needs **non-negative** numbers). Fixed window: add the new element, remove the outgoing one (max sum of k elements). Keep window state in an int counter, a `HashMap` of frequencies, or a monotonic **deque** (sliding-window maximum). If the array has negatives and you need an exact sum → use **prefix sum + HashMap** instead.",
      code: `// Variable window: longest substring without repeating characters  O(n)
static int lengthOfLongestSubstring(String s) {
    Map<Character, Integer> last = new HashMap<>();
    int best = 0, left = 0;
    for (int right = 0; right < s.length(); right++) {
        char c = s.charAt(right);
        if (last.containsKey(c) && last.get(c) >= left) left = last.get(c) + 1;
        last.put(c, right);
        best = Math.max(best, right - left + 1);
    }
    return best;
}

// Variable window: minimum size subarray with sum >= target (positive numbers)
static int minSubArrayLen(int target, int[] nums) {
    int left = 0, sum = 0, best = Integer.MAX_VALUE;
    for (int right = 0; right < nums.length; right++) {
        sum += nums[right];
        while (sum >= target) {                    // shrink while still valid
            best = Math.min(best, right - left + 1);
            sum -= nums[left++];
        }
    }
    return best == Integer.MAX_VALUE ? 0 : best;
}

// Opposite-end pointers: container with most water
static int maxArea(int[] h) {
    int l = 0, r = h.length - 1, best = 0;
    while (l < r) {
        best = Math.max(best, Math.min(h[l], h[r]) * (r - l));
        if (h[l] < h[r]) l++; else r--;            // move the shorter wall
    }
    return best;
}

// Sliding window maximum with a monotonic deque  O(n)
static int[] maxSlidingWindow(int[] nums, int k) {
    int[] res = new int[nums.length - k + 1];
    Deque<Integer> dq = new ArrayDeque<>();        // indices, values decreasing
    for (int i = 0; i < nums.length; i++) {
        while (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();
        while (!dq.isEmpty() && nums[dq.peekLast()] < nums[i]) dq.pollLast();
        dq.offerLast(i);
        if (i >= k - 1) res[i - k + 1] = nums[dq.peekFirst()];
    }
    return res;
}`,
      codeLanguage: "java",
      tags: ["Two Pointers", "Sliding Window", "Deque", "Substring", "Subarray"],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────────── Hash patterns ─────────────────────────
    {
      id: "algo-5",
      question: "What are the classic HashMap-based interview patterns: Two Sum, Subarray Sum Equals K (prefix sum), and Group Anagrams?",
      answer:
        "A `HashMap` trades **O(n) space for O(1) lookup**, collapsing a nested loop into one pass. **Two Sum**: for each `x`, look up `target - x` among numbers seen so far. **Prefix sum + map**: let `prefix[i]` = sum of first i elements; a subarray `(j, i]` sums to k iff `prefix[i] - prefix[j] = k` → store frequency of each prefix; at each step add `freq[prefix - k]`. Seed with `{0:1}` for subarrays starting at index 0. Works with negatives (unlike sliding window). **Group Anagrams**: canonical key = sorted chars (O(m log m)) or a 26-count signature (O(m)). Other uses: **frequency counting**, de-duplication with `HashSet`, **first non-repeating char**, longest consecutive sequence (put all in a set, start only from numbers where `x - 1` is absent → O(n)). Remember the cost of bad `hashCode` for custom keys, and that `int[]` as a key compares by identity.",
      code: `// Two Sum - O(n) time, O(n) space
static int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();      // value -> index
    for (int i = 0; i < nums.length; i++) {
        int need = target - nums[i];
        if (seen.containsKey(need)) return new int[]{seen.get(need), i};
        seen.put(nums[i], i);
    }
    return new int[0];
}

// Subarray Sum Equals K (works with negative numbers)
static int subarraySum(int[] nums, int k) {
    Map<Integer, Integer> freq = new HashMap<>();
    freq.put(0, 1);                                    // empty prefix
    int sum = 0, count = 0;
    for (int n : nums) {
        sum += n;
        count += freq.getOrDefault(sum - k, 0);        // earlier prefixes that complete a sum of k
        freq.merge(sum, 1, Integer::sum);
    }
    return count;
}

// Group Anagrams
static List<List<String>> groupAnagrams(String[] strs) {
    Map<String, List<String>> groups = new HashMap<>();
    for (String s : strs) {
        char[] c = s.toCharArray();
        Arrays.sort(c);
        groups.computeIfAbsent(new String(c), k -> new ArrayList<>()).add(s);
    }
    return new ArrayList<>(groups.values());
}

// Longest Consecutive Sequence - O(n) using a set
static int longestConsecutive(int[] nums) {
    Set<Integer> set = new HashSet<>();
    for (int n : nums) set.add(n);
    int best = 0;
    for (int n : set) {
        if (!set.contains(n - 1)) {                    // only start at a sequence head
            int len = 1;
            while (set.contains(n + len)) len++;
            best = Math.max(best, len);
        }
    }
    return best;
}`,
      codeLanguage: "java",
      tags: ["HashMap", "Two Sum", "Prefix Sum", "Anagram", "HashSet", "Frequency"],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────────── Linked list ─────────────────────────
    {
      id: "algo-6",
      question: "Linked List essentials: reverse a list, detect a cycle and find its start (Floyd), find the middle, merge two sorted lists.",
      answer:
        "Most linked-list problems are solved with **pointer rewiring**, a **dummy head** (avoids special-casing the head), and **slow/fast pointers**. **Reverse**: keep `prev/curr/next`, flip `curr.next = prev` — O(n) time, O(1) space (recursion is O(n) stack). **Floyd's cycle detection**: `slow` moves 1, `fast` moves 2; they meet iff there is a cycle. To find the **cycle start**, reset one pointer to head and move both 1 step at a time — they meet at the entry (proof: distance from head to entry equals distance from meeting point to entry mod cycle length). **Middle**: when `fast` reaches the end, `slow` is at the middle (palindrome list = find middle + reverse second half + compare). **Merge two sorted lists**: dummy head + tail pointer, O(m+n). Always check `null` for `fast` and `fast.next`.",
      code: `class ListNode { int val; ListNode next; ListNode(int v) { val = v; } }

// Reverse - iterative O(n) time, O(1) space
static ListNode reverse(ListNode head) {
    ListNode prev = null;
    while (head != null) {
        ListNode next = head.next;   // save
        head.next = prev;            // flip
        prev = head;                 // advance
        head = next;
    }
    return prev;
}

// Floyd: cycle start, or null if no cycle
static ListNode detectCycleStart(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) {                    // cycle found
            ListNode p = head;
            while (p != slow) { p = p.next; slow = slow.next; }
            return p;                          // entry point
        }
    }
    return null;
}

// Middle node (second middle for even length)
static ListNode middle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
    return slow;
}

// Merge two sorted lists with a dummy head
static ListNode mergeTwo(ListNode a, ListNode b) {
    ListNode dummy = new ListNode(0), tail = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { tail.next = a; a = a.next; }
        else                { tail.next = b; b = b.next; }
        tail = tail.next;
    }
    tail.next = (a != null) ? a : b;
    return dummy.next;
}

// Remove N-th node from end: two pointers n apart
static ListNode removeNthFromEnd(ListNode head, int n) {
    ListNode dummy = new ListNode(0); dummy.next = head;
    ListNode fast = dummy, slow = dummy;
    for (int i = 0; i < n; i++) fast = fast.next;
    while (fast.next != null) { fast = fast.next; slow = slow.next; }
    slow.next = slow.next.next;
    return dummy.next;
}`,
      codeLanguage: "java",
      tags: ["Linked List", "Floyd", "Cycle Detection", "Reverse", "Slow Fast Pointer", "Dummy Node"],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────────── Stack ─────────────────────────
    {
      id: "algo-7",
      question: "How do you use a Stack in interviews? Explain Valid Parentheses and the Monotonic Stack pattern (Next Greater Element, Daily Temperatures).",
      answer:
        "A stack fits **nested / last-opened-first-closed** structure: parentheses matching, expression evaluation, DFS, undo, parsing. In Java use `Deque<Integer> stack = new ArrayDeque<>()` — **not** the legacy synchronized `Stack` class. **Monotonic stack**: keep stack elements in increasing or decreasing order; when a new element breaks the order, **pop and resolve** the popped elements. Each element is pushed/popped once → **O(n)**. Use it for Next Greater/Smaller Element, Daily Temperatures, Largest Rectangle in Histogram, Trapping Rain Water. Store **indices** (not values) so you can compute distances. Related: **Min Stack** — keep a second stack (or pairs) of running minimums for O(1) `getMin`; implement a **queue with two stacks** (amortized O(1)).",
      code: `// Valid parentheses  O(n)
static boolean isValid(String s) {
    Deque<Character> st = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(' || c == '[' || c == '{') {
            st.push(c);
        } else {
            if (st.isEmpty()) return false;
            char open = st.pop();
            if ((c == ')' && open != '(') ||
                (c == ']' && open != '[') ||
                (c == '}' && open != '{')) return false;
        }
    }
    return st.isEmpty();
}

// Monotonic stack: days until a warmer temperature
static int[] dailyTemperatures(int[] t) {
    int[] res = new int[t.length];
    Deque<Integer> st = new ArrayDeque<>();            // indices, temps decreasing
    for (int i = 0; i < t.length; i++) {
        while (!st.isEmpty() && t[i] > t[st.peek()]) {
            int j = st.pop();
            res[j] = i - j;                            // resolved j
        }
        st.push(i);
    }
    return res;
}

// Largest rectangle in histogram  O(n)
static int largestRectangle(int[] h) {
    Deque<Integer> st = new ArrayDeque<>();
    int best = 0, n = h.length;
    for (int i = 0; i <= n; i++) {
        int cur = (i == n) ? 0 : h[i];                 // sentinel flushes the stack
        while (!st.isEmpty() && cur < h[st.peek()]) {
            int height = h[st.pop()];
            int left = st.isEmpty() ? -1 : st.peek();
            best = Math.max(best, height * (i - left - 1));
        }
        st.push(i);
    }
    return best;
}

// Min Stack
class MinStack {
    private final Deque<int[]> st = new ArrayDeque<>();   // {value, minSoFar}
    void push(int v) { st.push(new int[]{v, st.isEmpty() ? v : Math.min(v, st.peek()[1])}); }
    void pop() { st.pop(); }
    int top() { return st.peek()[0]; }
    int getMin() { return st.peek()[1]; }
}`,
      codeLanguage: "java",
      tags: ["Stack", "Monotonic Stack", "Parentheses", "Deque", "Histogram", "Min Stack"],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────────── Heap ─────────────────────────
    {
      id: "algo-8",
      question: "How does PriorityQueue (heap) help with Top-K, Merge K Sorted Lists and Median of a Data Stream?",
      answer:
        "`PriorityQueue` is a **binary min-heap** (array-based): `offer/poll` O(log n), `peek` O(1), `remove(Object)` O(n), **not** thread-safe and iteration order is not sorted. **Top-K pattern**: keep a heap of size K — for the K **largest** use a **min-heap** and evict the smallest when size > K → O(n log K) time, O(K) space (better than sorting O(n log n); QuickSelect gives O(n) avg). **Merge K sorted lists**: push each list head, poll the smallest, push its successor → O(N log K). **Median from stream**: a **max-heap** for the lower half and a **min-heap** for the upper half, kept balanced (sizes differ ≤ 1) → add O(log n), median O(1). Also used by **Dijkstra**, task schedulers, and **Huffman** coding. For a max-heap use `Collections.reverseOrder()` or a comparator — and avoid `(a,b)->b-a` overflow.",
      code: `// Top K frequent elements  O(n log k)
static int[] topKFrequent(int[] nums, int k) {
    Map<Integer, Integer> freq = new HashMap<>();
    for (int n : nums) freq.merge(n, 1, Integer::sum);

    PriorityQueue<Map.Entry<Integer, Integer>> pq =
        new PriorityQueue<>(Map.Entry.comparingByValue());       // min-heap by frequency
    for (Map.Entry<Integer, Integer> e : freq.entrySet()) {
        pq.offer(e);
        if (pq.size() > k) pq.poll();                            // drop least frequent
    }
    int[] res = new int[k];
    for (int i = k - 1; i >= 0; i--) res[i] = pq.poll().getKey();
    return res;
}

// Kth largest element: min-heap of size k
static int findKthLargest(int[] nums, int k) {
    PriorityQueue<Integer> pq = new PriorityQueue<>();
    for (int n : nums) {
        pq.offer(n);
        if (pq.size() > k) pq.poll();
    }
    return pq.peek();
}

// Merge K sorted lists  O(N log k)
static ListNode mergeKLists(ListNode[] lists) {
    PriorityQueue<ListNode> pq = new PriorityQueue<>((a, b) -> Integer.compare(a.val, b.val));
    for (ListNode n : lists) if (n != null) pq.offer(n);
    ListNode dummy = new ListNode(0), tail = dummy;
    while (!pq.isEmpty()) {
        ListNode n = pq.poll();
        tail.next = n; tail = n;
        if (n.next != null) pq.offer(n.next);
    }
    return dummy.next;
}

// Median of a data stream: two heaps
class MedianFinder {
    private final PriorityQueue<Integer> low  = new PriorityQueue<>(Collections.reverseOrder()); // max-heap
    private final PriorityQueue<Integer> high = new PriorityQueue<>();                           // min-heap

    void addNum(int n) {
        low.offer(n);
        high.offer(low.poll());                       // keep every low <= every high
        if (high.size() > low.size()) low.offer(high.poll());   // low has >= elements
    }
    double findMedian() {
        return low.size() > high.size() ? low.peek() : (low.peek() + high.peek()) / 2.0;
    }
}`,
      codeLanguage: "java",
      tags: ["Heap", "PriorityQueue", "Top K", "Merge K Lists", "Median", "QuickSelect"],
      difficulty: "hard",
      source: "LeetCode",
    },

    // ───────────────────────── Java pitfalls ─────────────────────────
    {
      id: "algo-9",
      question: "What Java-specific pitfalls cause bugs in algorithm interviews (overflow, boxing, remove(), String concatenation, recursion depth)?",
      answer:
        "**1. Integer overflow**: `int` wraps silently — use `long` for sums/products, `Math.addExact`, and `lo + (hi - lo) / 2`. **2. Comparator by subtraction** overflows → `Integer.compare`. **3. Boxed equality**: `Integer a = 1000, b = 1000; a == b` is **false** (cache only −128..127) → use `.equals()` or unbox, especially when comparing values from `List<Integer>`/`Map`. **4. `List.remove(int index)` vs `remove(Object o)`**: `list.remove(1)` removes index 1; use `list.remove(Integer.valueOf(1))`. **5. `Arrays.asList(int[])`** gives a `List<int[]>` with one element; use `Arrays.stream(a).boxed().toList()`. **6. `String +=` in a loop** is O(n²) → `StringBuilder`. **7. `ConcurrentModificationException`** when mutating a collection during for-each → use `Iterator.remove()` / `removeIf`. **8. Deep recursion** (~10-20k frames) → `StackOverflowError`; convert to iteration or an explicit stack. **9. Shallow copy**: `res.add(path)` stores a reference — add `new ArrayList<>(path)`. **10. Arrays as keys/in Sets** compare by identity — wrap in `List` or `Arrays.toString`. **11. `Math.abs(Integer.MIN_VALUE)`** is still negative.",
      code: `// 1. Overflow
int a = Integer.MAX_VALUE;
int bad = a + 1;                    // -2147483648
long ok = (long) a + 1;             // 2147483648
Math.addExact(a, 1);                // throws ArithmeticException

// 3. Boxed equality
Integer x = 127, y = 127;   System.out.println(x == y);   // true  (cached)
Integer p = 1000, q = 1000; System.out.println(p == q);   // false!
System.out.println(p.equals(q));                          // true

// 4. remove(int) vs remove(Object)
List<Integer> list = new ArrayList<>(List.of(5, 1, 7));
list.remove(1);                     // removes index 1 -> [5, 7]
list.remove(Integer.valueOf(7));    // removes value 7 -> [5]

// 5. Arrays.asList with primitives
int[] arr = {1, 2, 3};
List<int[]> wrong = Arrays.asList(arr);                     // size 1!
List<Integer> right = Arrays.stream(arr).boxed().toList();  // size 3

// 6. String building
String s = "";
for (int i = 0; i < 100_000; i++) s += i;          // O(n^2) copies
StringBuilder sb = new StringBuilder();
for (int i = 0; i < 100_000; i++) sb.append(i);    // O(n)

// 9. Backtracking: copy the path!
res.add(path);                      // BUG: later mutations change stored result
res.add(new ArrayList<>(path));     // correct snapshot

// 7. Safe removal while iterating
list.removeIf(v -> v % 2 == 0);

// 11. abs edge case
System.out.println(Math.abs(Integer.MIN_VALUE));    // -2147483648`,
      codeLanguage: "java",
      tags: ["Java Pitfalls", "Integer Overflow", "Autoboxing", "StringBuilder", "Comparator", "Interview Tips"],
      difficulty: "medium",
      source: "Baeldung",
    },
  ],
};
