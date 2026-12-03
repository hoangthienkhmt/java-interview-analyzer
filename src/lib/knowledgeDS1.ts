// ============================================================
// DATA STRUCTURES — PART 1
// ArrayList, LinkedList, Tree: Implementation & Problem Solving
// Full CRUD operations: add, update, delete, search, print
// Classic interview coding problems for each data structure
// ============================================================
import type { QnA, KnowledgeTopic } from "./knowledgeBase";

// ─────────────────────────────────────────────────────────────
// ARRAYLIST — IMPLEMENTATION & PROBLEM SOLVING
// ─────────────────────────────────────────────────────────────
export const DS_ARRAYLIST_TOPIC: KnowledgeTopic = {
  id: "ds-arraylist",
  title: "ArrayList — Giải bài toán",
  icon: "📋",
  color: "#3b82f6",
  description:
    "ArrayList: add, update, delete, search, print, reverse, sort, remove duplicates, merge sorted arrays",
  qnas: [
    // ───────────────────── Custom ArrayList Implementation ─────────────────────
    {
      id: "ds-al-1",
      question:
        "Implement a custom ArrayList from scratch with add, get, set, remove, size, and dynamic resizing.",
      answer:
        "ArrayList nội bộ dùng **mảng Object[]** với capacity ban đầu (thường 10). Khi `size == capacity`, tạo mảng mới **gấp đôi** (hoặc 1.5× trong JDK thực tế) rồi `System.arraycopy`. **add(e)** O(1) amortized, **add(index, e)** O(n) vì phải dịch phải. **get(i)** O(1) trực tiếp qua index. **set(i, e)** O(1). **remove(index)** O(n) vì dịch trái. Luôn kiểm tra bounds và xử lý `null` cuối mảng để tránh memory leak.",
      code: `public class MyArrayList<E> {
    private Object[] data;
    private int size;

    public MyArrayList() {
        data = new Object[10];   // initial capacity
        size = 0;
    }

    // ─── ADD (cuối) ─── O(1) amortized
    public void add(E element) {
        ensureCapacity();
        data[size++] = element;
    }

    // ─── ADD (tại index) ─── O(n) — dịch phải
    public void add(int index, E element) {
        checkIndexForAdd(index);   // [0, size]
        ensureCapacity();
        System.arraycopy(data, index, data, index + 1, size - index);
        data[index] = element;
        size++;
    }

    // ─── GET ─── O(1)
    @SuppressWarnings("unchecked")
    public E get(int index) {
        checkIndex(index);         // [0, size-1]
        return (E) data[index];
    }

    // ─── SET (update) ─── O(1)
    @SuppressWarnings("unchecked")
    public E set(int index, E element) {
        checkIndex(index);
        E old = (E) data[index];
        data[index] = element;
        return old;                // trả về giá trị cũ
    }

    // ─── REMOVE ─── O(n) — dịch trái
    @SuppressWarnings("unchecked")
    public E remove(int index) {
        checkIndex(index);
        E old = (E) data[index];
        int moveCount = size - index - 1;
        if (moveCount > 0)
            System.arraycopy(data, index + 1, data, index, moveCount);
        data[--size] = null;       // help GC — tránh memory leak
        return old;
    }

    // ─── SEARCH ─── O(n)
    public int indexOf(E element) {
        for (int i = 0; i < size; i++) {
            if (element == null ? data[i] == null : element.equals(data[i]))
                return i;
        }
        return -1;
    }

    // ─── CONTAINS ─── O(n)
    public boolean contains(E element) { return indexOf(element) >= 0; }

    // ─── PRINT ─── O(n)
    public void print() {
        System.out.print("[");
        for (int i = 0; i < size; i++) {
            System.out.print(data[i]);
            if (i < size - 1) System.out.print(", ");
        }
        System.out.println("]");
    }

    public int size() { return size; }
    public boolean isEmpty() { return size == 0; }

    // ─── Helpers ───
    private void ensureCapacity() {
        if (size == data.length) {
            int newCap = data.length + (data.length >> 1); // 1.5x (giống JDK)
            data = Arrays.copyOf(data, newCap);
        }
    }
    private void checkIndex(int i) {
        if (i < 0 || i >= size) throw new IndexOutOfBoundsException(i + " / " + size);
    }
    private void checkIndexForAdd(int i) {
        if (i < 0 || i > size) throw new IndexOutOfBoundsException(i + " / " + size);
    }
}

// ─── Demo ───
MyArrayList<String> list = new MyArrayList<>();
list.add("A");          // [A]
list.add("B");          // [A, B]
list.add("C");          // [A, B, C]
list.add(1, "X");       // [A, X, B, C]   — chèn tại index 1
list.set(2, "Y");       // [A, X, Y, C]   — update index 2
list.remove(0);         // [X, Y, C]      — xóa index 0
list.print();           // [X, Y, C]
System.out.println(list.indexOf("Y"));  // 1
System.out.println(list.contains("Z")); // false`,
      codeLanguage: "java",
      tags: [
        "ArrayList",
        "Custom Implementation",
        "Dynamic Array",
        "add",
        "remove",
        "set",
        "get",
      ],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────── ArrayList Operations with Java Collections ─────────────────────
    {
      id: "ds-al-2",
      question:
        "Tổng hợp các thao tác CRUD với ArrayList (Java Collections): add, update, delete, search, print, sort, reverse.",
      answer:
        "Sử dụng `java.util.ArrayList` có sẵn: **add** cuối hoặc tại index, **set** cập nhật, **remove** theo index hoặc object, **get** đọc, **indexOf/contains** tìm, **sort** sắp xếp, **Collections.reverse** đảo, **forEach/stream** in. Lưu ý: `remove(Integer)` xung đột giữa remove(int) và remove(Object) → dùng `remove(Integer.valueOf(x))` khi xóa theo giá trị.",
      code: `import java.util.*;

public class ArrayListCRUD {
    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>(Arrays.asList(10, 20, 30, 40, 50));

        // ─── ADD ───
        list.add(60);           // cuối: [10, 20, 30, 40, 50, 60]
        list.add(2, 25);        // tại index 2: [10, 20, 25, 30, 40, 50, 60]
        list.addAll(List.of(70, 80));  // thêm nhiều phần tử

        // ─── UPDATE (SET) ───
        list.set(0, 99);        // update index 0: [99, 20, 25, ...]
        // Update theo điều kiện
        list.replaceAll(n -> n < 30 ? n * 2 : n); // nhân đôi giá trị < 30

        // ─── DELETE ───
        list.remove(0);                     // xóa theo index
        list.remove(Integer.valueOf(40));    // xóa theo giá trị (phải dùng valueOf!)
        list.removeIf(n -> n > 70);         // xóa theo điều kiện
        // list.clear();                    // xóa tất cả

        // ─── SEARCH ───
        int idx = list.indexOf(25);         // tìm index đầu tiên, -1 nếu không có
        int last = list.lastIndexOf(25);    // tìm từ cuối
        boolean has = list.contains(25);    // true/false
        // Tìm bằng Stream
        Optional<Integer> found = list.stream()
            .filter(n -> n > 50)
            .findFirst();

        // ─── PRINT ───
        System.out.println(list);                // [20, 25, 30, ...]
        list.forEach(System.out::println);       // mỗi phần tử 1 dòng
        // In kèm index
        for (int i = 0; i < list.size(); i++) {
            System.out.printf("[%d] = %d%n", i, list.get(i));
        }

        // ─── SORT ───
        Collections.sort(list);                  // tăng dần
        list.sort(Comparator.reverseOrder());    // giảm dần

        // ─── REVERSE ───
        Collections.reverse(list);

        // ─── COPY / CONVERT ───
        List<Integer> copy = new ArrayList<>(list);      // shallow copy
        int[] arr = list.stream().mapToInt(Integer::intValue).toArray(); // to array
        List<Integer> fromArr = Arrays.stream(arr).boxed().toList();     // array to list
    }
}`,
      codeLanguage: "java",
      tags: [
        "ArrayList",
        "CRUD",
        "add",
        "set",
        "remove",
        "sort",
        "reverse",
        "search",
      ],
      difficulty: "easy",
      source: "GeeksForGeeks",
    },

    // ───────────────────── Classic Problems: Two Sum, Remove Duplicates ─────────────────────
    {
      id: "ds-al-3",
      question:
        "Bài toán kinh điển ArrayList: Two Sum, Remove Duplicates, Merge Sorted Arrays, Find Missing Number.",
      answer:
        "**Two Sum**: dùng HashMap lưu complement → O(n). **Remove Duplicates (sorted)**: two-pointer, so sánh liên tiếp → O(n) in-place. **Merge 2 sorted arrays**: two-pointer merge → O(m+n). **Find missing number**: tổng công thức vs tổng thực tế, hoặc XOR. Đây là các bài LeetCode cơ bản nhất, rất hay hỏi phỏng vấn.",
      code: `// ─── 1. TWO SUM ─── O(n) — trả về index của 2 số có tổng = target
static int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> map = new HashMap<>(); // value -> index
    for (int i = 0; i < nums.length; i++) {
        int complement = target - nums[i];
        if (map.containsKey(complement))
            return new int[]{map.get(complement), i};
        map.put(nums[i], i);
    }
    return new int[]{};
}
// twoSum([2, 7, 11, 15], 9) → [0, 1]

// ─── 2. REMOVE DUPLICATES (sorted array) ─── O(n) in-place
static int removeDuplicates(int[] nums) {
    if (nums.length == 0) return 0;
    int slow = 0;
    for (int fast = 1; fast < nums.length; fast++) {
        if (nums[fast] != nums[slow]) {
            nums[++slow] = nums[fast];
        }
    }
    return slow + 1; // new length
}
// [1,1,2,3,3] → [1,2,3,...] length=3

// ─── 3. REMOVE DUPLICATES (unsorted ArrayList) ───
static <E> List<E> removeDupsKeepOrder(List<E> list) {
    return new ArrayList<>(new LinkedHashSet<>(list)); // LinkedHashSet giữ thứ tự
}
// Hoặc dùng Stream:
// list.stream().distinct().toList();

// ─── 4. MERGE TWO SORTED ARRAYS ─── O(m + n)
static int[] mergeSorted(int[] a, int[] b) {
    int[] result = new int[a.length + b.length];
    int i = 0, j = 0, k = 0;
    while (i < a.length && j < b.length) {
        result[k++] = (a[i] <= b[j]) ? a[i++] : b[j++];
    }
    while (i < a.length) result[k++] = a[i++];
    while (j < b.length) result[k++] = b[j++];
    return result;
}
// mergeSorted([1,3,5], [2,4,6]) → [1,2,3,4,5,6]

// ─── 5. FIND MISSING NUMBER ─── {0,1,...,n} thiếu 1 số
static int findMissing(int[] nums) {
    int n = nums.length;
    int expectedSum = n * (n + 1) / 2;
    int actualSum = 0;
    for (int x : nums) actualSum += x;
    return expectedSum - actualSum;
}
// findMissing([3,0,1]) → 2

// ─── 6. ROTATE ARRAY ─── xoay phải k bước — O(n) time, O(1) space
static void rotate(int[] nums, int k) {
    k %= nums.length;
    reverse(nums, 0, nums.length - 1);
    reverse(nums, 0, k - 1);
    reverse(nums, k, nums.length - 1);
}
static void reverse(int[] a, int l, int r) {
    while (l < r) { int tmp = a[l]; a[l++] = a[r]; a[r--] = tmp; }
}
// [1,2,3,4,5] rotate 2 → [4,5,1,2,3]`,
      codeLanguage: "java",
      tags: [
        "Two Sum",
        "Remove Duplicates",
        "Merge Sorted",
        "Rotate Array",
        "LeetCode",
        "ArrayList",
      ],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────── Advanced: Sliding Window, Subarray Problems ─────────────────────
    {
      id: "ds-al-4",
      question:
        "Bài toán nâng cao ArrayList/Array: Maximum Subarray (Kadane), Sliding Window Maximum, Product of Array Except Self.",
      answer:
        "**Kadane's Algorithm**: tìm subarray có tổng lớn nhất → O(n), theo dõi `currentMax` và `globalMax`. **Sliding Window**: giữ cửa sổ kích thước k, trượt qua mảng → tính max/sum/average. **Product Except Self**: tính prefix product từ trái và suffix product từ phải, nhân lại → O(n) không dùng phép chia.",
      code: `// ─── 1. KADANE: Maximum Subarray Sum ─── O(n)
static int maxSubarraySum(int[] nums) {
    int currentMax = nums[0];
    int globalMax = nums[0];
    for (int i = 1; i < nums.length; i++) {
        currentMax = Math.max(nums[i], currentMax + nums[i]);
        globalMax = Math.max(globalMax, currentMax);
    }
    return globalMax;
}
// [-2,1,-3,4,-1,2,1,-5,4] → 6 (subarray [4,-1,2,1])

// ─── 2. SLIDING WINDOW: Max sum of subarray size k ─── O(n)
static int maxSumSubarrayK(int[] nums, int k) {
    int windowSum = 0;
    for (int i = 0; i < k; i++) windowSum += nums[i]; // first window

    int maxSum = windowSum;
    for (int i = k; i < nums.length; i++) {
        windowSum += nums[i] - nums[i - k]; // slide: add right, remove left
        maxSum = Math.max(maxSum, windowSum);
    }
    return maxSum;
}
// [2,1,5,1,3,2], k=3 → 9 (subarray [5,1,3])

// ─── 3. PRODUCT OF ARRAY EXCEPT SELF ─── O(n), no division
static int[] productExceptSelf(int[] nums) {
    int n = nums.length;
    int[] result = new int[n];

    // Left pass: result[i] = product of all elements to the LEFT of i
    result[0] = 1;
    for (int i = 1; i < n; i++)
        result[i] = result[i - 1] * nums[i - 1];

    // Right pass: multiply with product of all elements to the RIGHT
    int right = 1;
    for (int i = n - 1; i >= 0; i--) {
        result[i] *= right;
        right *= nums[i];
    }
    return result;
}
// [1,2,3,4] → [24,12,8,6]

// ─── 4. MOVE ZEROES to end ─── O(n) in-place
static void moveZeroes(int[] nums) {
    int insertPos = 0;
    for (int n : nums) {
        if (n != 0) nums[insertPos++] = n;
    }
    while (insertPos < nums.length) nums[insertPos++] = 0;
}
// [0,1,0,3,12] → [1,3,12,0,0]`,
      codeLanguage: "java",
      tags: [
        "Kadane",
        "Sliding Window",
        "Product Array",
        "Subarray",
        "LeetCode",
        "Array",
      ],
      difficulty: "medium",
      source: "LeetCode",
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// LINKEDLIST — IMPLEMENTATION & PROBLEM SOLVING
// ─────────────────────────────────────────────────────────────
export const DS_LINKEDLIST_TOPIC: KnowledgeTopic = {
  id: "ds-linkedlist",
  title: "LinkedList — Giải bài toán",
  icon: "🔗",
  color: "#10b981",
  description:
    "LinkedList: add, update, delete, search, print, reverse, detect cycle, merge sorted, find middle",
  qnas: [
    // ───────────────────── Custom Singly LinkedList ─────────────────────
    {
      id: "ds-ll-1",
      question:
        "Implement a custom Singly LinkedList from scratch with add (head/tail/index), update, delete, search, print.",
      answer:
        "Singly LinkedList gồm các **Node** chứa `data` và `next`. Không cần resize như ArrayList. **addFirst** O(1), **addLast** O(1) nếu giữ `tail`, **add(index)** O(n) phải traverse. **get/set(index)** O(n). **removeFirst** O(1), **removeLast** O(n) vì phải tìm node trước tail. **search** O(n). Dùng **dummy head** (sentinel) để đơn giản hóa edge cases.",
      code: `public class MySinglyLinkedList<E> {

    // ─── Node ───
    private static class Node<E> {
        E data;
        Node<E> next;
        Node(E data) { this.data = data; }
    }

    private Node<E> head;
    private Node<E> tail;
    private int size;

    // ─── ADD FIRST ─── O(1)
    public void addFirst(E data) {
        Node<E> node = new Node<>(data);
        node.next = head;
        head = node;
        if (tail == null) tail = head;
        size++;
    }

    // ─── ADD LAST ─── O(1)
    public void addLast(E data) {
        Node<E> node = new Node<>(data);
        if (tail == null) {
            head = tail = node;
        } else {
            tail.next = node;
            tail = node;
        }
        size++;
    }

    // ─── ADD AT INDEX ─── O(n)
    public void add(int index, E data) {
        if (index < 0 || index > size) throw new IndexOutOfBoundsException();
        if (index == 0) { addFirst(data); return; }
        if (index == size) { addLast(data); return; }
        Node<E> prev = getNode(index - 1);
        Node<E> node = new Node<>(data);
        node.next = prev.next;
        prev.next = node;
        size++;
    }

    // ─── GET ─── O(n)
    public E get(int index) { return getNode(index).data; }

    // ─── UPDATE (SET) ─── O(n)
    public E set(int index, E data) {
        Node<E> node = getNode(index);
        E old = node.data;
        node.data = data;
        return old;
    }

    // ─── REMOVE FIRST ─── O(1)
    public E removeFirst() {
        if (head == null) throw new NoSuchElementException();
        E data = head.data;
        head = head.next;
        if (head == null) tail = null;
        size--;
        return data;
    }

    // ─── REMOVE LAST ─── O(n) — phải tìm prev of tail
    public E removeLast() {
        if (head == null) throw new NoSuchElementException();
        if (head == tail) return removeFirst();
        Node<E> prev = head;
        while (prev.next != tail) prev = prev.next;
        E data = tail.data;
        tail = prev;
        tail.next = null;
        size--;
        return data;
    }

    // ─── REMOVE AT INDEX ─── O(n)
    public E remove(int index) {
        if (index < 0 || index >= size) throw new IndexOutOfBoundsException();
        if (index == 0) return removeFirst();
        Node<E> prev = getNode(index - 1);
        E data = prev.next.data;
        prev.next = prev.next.next;
        if (prev.next == null) tail = prev;
        size--;
        return data;
    }

    // ─── REMOVE BY VALUE ─── O(n) — xóa lần xuất hiện đầu tiên
    public boolean removeValue(E data) {
        if (head == null) return false;
        if (data.equals(head.data)) { removeFirst(); return true; }
        Node<E> curr = head;
        while (curr.next != null) {
            if (data.equals(curr.next.data)) {
                if (curr.next == tail) tail = curr;
                curr.next = curr.next.next;
                size--;
                return true;
            }
            curr = curr.next;
        }
        return false;
    }

    // ─── SEARCH ─── O(n)
    public int indexOf(E data) {
        Node<E> curr = head;
        for (int i = 0; curr != null; i++, curr = curr.next) {
            if (data.equals(curr.data)) return i;
        }
        return -1;
    }

    public boolean contains(E data) { return indexOf(data) >= 0; }

    // ─── PRINT ─── O(n)
    public void print() {
        Node<E> curr = head;
        while (curr != null) {
            System.out.print(curr.data);
            if (curr.next != null) System.out.print(" -> ");
            curr = curr.next;
        }
        System.out.println(" -> null");
    }

    public int size() { return size; }
    public boolean isEmpty() { return size == 0; }

    // ─── Helper ───
    private Node<E> getNode(int index) {
        if (index < 0 || index >= size) throw new IndexOutOfBoundsException();
        Node<E> curr = head;
        for (int i = 0; i < index; i++) curr = curr.next;
        return curr;
    }
}

// ─── Demo ───
MySinglyLinkedList<Integer> ll = new MySinglyLinkedList<>();
ll.addLast(10);   // 10 -> null
ll.addLast(20);   // 10 -> 20 -> null
ll.addLast(30);   // 10 -> 20 -> 30 -> null
ll.addFirst(5);   // 5 -> 10 -> 20 -> 30 -> null
ll.add(2, 15);    // 5 -> 10 -> 15 -> 20 -> 30 -> null
ll.set(1, 99);    // 5 -> 99 -> 15 -> 20 -> 30 -> null (update)
ll.remove(3);     // 5 -> 99 -> 15 -> 30 -> null (delete index 3)
ll.removeValue(99); // 5 -> 15 -> 30 -> null (delete by value)
ll.print();       // 5 -> 15 -> 30 -> null
System.out.println("indexOf(15) = " + ll.indexOf(15));  // 1
System.out.println("contains(20) = " + ll.contains(20)); // false`,
      codeLanguage: "java",
      tags: [
        "LinkedList",
        "Singly Linked List",
        "add",
        "remove",
        "update",
        "search",
        "print",
        "Custom Implementation",
      ],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────── Doubly LinkedList ─────────────────────
    {
      id: "ds-ll-2",
      question:
        "Implement a Doubly LinkedList with add, update, delete from both ends, and bidirectional traversal.",
      answer:
        "Doubly LinkedList mỗi Node có cả `prev` và `next`. **addFirst/addLast** O(1). **removeLast** O(1) (không cần traverse như singly). Có thể duyệt **cả 2 chiều**. Java `LinkedList` chính là doubly linked. Tốn thêm bộ nhớ cho `prev` pointer. Dùng **sentinel nodes** (dummy head/tail) giúp code gọn hơn.",
      code: `public class MyDoublyLinkedList<E> {
    private static class Node<E> {
        E data;
        Node<E> prev, next;
        Node(E data) { this.data = data; }
    }

    // Sentinel nodes: tránh null checks
    private final Node<E> HEAD = new Node<>(null);  // dummy
    private final Node<E> TAIL = new Node<>(null);  // dummy
    private int size;

    public MyDoublyLinkedList() {
        HEAD.next = TAIL;
        TAIL.prev = HEAD;
    }

    // ─── ADD FIRST ─── O(1)
    public void addFirst(E data) { insertAfter(HEAD, data); }

    // ─── ADD LAST ─── O(1)
    public void addLast(E data) { insertAfter(TAIL.prev, data); }

    // ─── INSERT after a node ───
    private void insertAfter(Node<E> node, E data) {
        Node<E> newNode = new Node<>(data);
        newNode.next = node.next;
        newNode.prev = node;
        node.next.prev = newNode;
        node.next = newNode;
        size++;
    }

    // ─── REMOVE FIRST ─── O(1)
    public E removeFirst() { return removeNode(HEAD.next); }

    // ─── REMOVE LAST ─── O(1) — doubly: truy cập trực tiếp TAIL.prev
    public E removeLast() { return removeNode(TAIL.prev); }

    // ─── REMOVE NODE ───
    private E removeNode(Node<E> node) {
        if (node == HEAD || node == TAIL) throw new NoSuchElementException();
        node.prev.next = node.next;
        node.next.prev = node.prev;
        size--;
        return node.data;
    }

    // ─── PRINT FORWARD ─── O(n)
    public void printForward() {
        System.out.print("Forward:  ");
        Node<E> curr = HEAD.next;
        while (curr != TAIL) {
            System.out.print(curr.data + " <-> ");
            curr = curr.next;
        }
        System.out.println("null");
    }

    // ─── PRINT BACKWARD ─── O(n)
    public void printBackward() {
        System.out.print("Backward: ");
        Node<E> curr = TAIL.prev;
        while (curr != HEAD) {
            System.out.print(curr.data + " <-> ");
            curr = curr.prev;
        }
        System.out.println("null");
    }

    // ─── UPDATE ─── O(n)
    public E set(int index, E data) {
        Node<E> node = getNodeAt(index);
        E old = node.data;
        node.data = data;
        return old;
    }

    private Node<E> getNodeAt(int index) {
        if (index < 0 || index >= size) throw new IndexOutOfBoundsException();
        Node<E> curr;
        if (index < size / 2) {          // từ đầu nhanh hơn
            curr = HEAD.next;
            for (int i = 0; i < index; i++) curr = curr.next;
        } else {                          // từ cuối nhanh hơn
            curr = TAIL.prev;
            for (int i = size - 1; i > index; i--) curr = curr.prev;
        }
        return curr;
    }

    public int size() { return size; }
}

// ─── Demo ───
MyDoublyLinkedList<String> dll = new MyDoublyLinkedList<>();
dll.addLast("A"); dll.addLast("B"); dll.addLast("C"); dll.addFirst("Z");
dll.printForward();   // Forward:  Z <-> A <-> B <-> C <-> null
dll.printBackward();  // Backward: C <-> B <-> A <-> Z <-> null
dll.set(1, "X");      // update index 1
dll.removeFirst();    // remove Z
dll.removeLast();     // remove C
dll.printForward();   // Forward:  X <-> B <-> null`,
      codeLanguage: "java",
      tags: [
        "Doubly LinkedList",
        "Sentinel",
        "add",
        "remove",
        "bidirectional",
        "print",
      ],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────── Classic Problems: Reverse, Cycle, Middle ─────────────────────
    {
      id: "ds-ll-3",
      question:
        "Bài toán kinh điển LinkedList: Reverse, Detect Cycle (Floyd), Find Middle, Merge Two Sorted Lists, Remove Nth from End.",
      answer:
        "**Reverse**: 3 pointer (prev, curr, next) lật từng link → O(n). **Detect Cycle (Floyd's Tortoise & Hare)**: slow đi 1 bước, fast đi 2 bước — nếu gặp nhau thì có cycle. Tìm điểm bắt đầu cycle: reset 1 pointer về head, cả 2 đi 1 bước → gặp nhau tại cycle start. **Find Middle**: slow/fast pointer. **Merge Sorted**: dùng dummy node rồi so sánh từng cặp. **Remove Nth from End**: 2 pointer cách nhau n bước.",
      code: `// ─── 1. REVERSE LINKED LIST ─── O(n) iterative
static ListNode reverse(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        ListNode next = curr.next; // save next
        curr.next = prev;          // reverse link
        prev = curr;               // move prev forward
        curr = next;               // move curr forward
    }
    return prev; // new head
}
// 1->2->3->4->null  →  4->3->2->1->null

// ─── Reverse (Recursive) ───
static ListNode reverseRecursive(ListNode head) {
    if (head == null || head.next == null) return head;
    ListNode newHead = reverseRecursive(head.next);
    head.next.next = head;    // node sau trỏ ngược lại
    head.next = null;
    return newHead;
}

// ─── 2. DETECT CYCLE (Floyd's Algorithm) ─── O(n)
static boolean hasCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;          // 1 step
        fast = fast.next.next;     // 2 steps
        if (slow == fast) return true;
    }
    return false;
}

// ─── Find cycle start ───
static ListNode findCycleStart(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) {
            slow = head;           // reset one pointer to head
            while (slow != fast) { // both move 1 step → meet at cycle start
                slow = slow.next;
                fast = fast.next;
            }
            return slow;
        }
    }
    return null; // no cycle
}

// ─── 3. FIND MIDDLE NODE ─── O(n)
static ListNode findMiddle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    return slow; // middle node
}
// 1->2->3->4->5 → node 3

// ─── 4. MERGE TWO SORTED LISTS ─── O(m + n)
static ListNode mergeSorted(ListNode l1, ListNode l2) {
    ListNode dummy = new ListNode(0);
    ListNode curr = dummy;
    while (l1 != null && l2 != null) {
        if (l1.val <= l2.val) {
            curr.next = l1; l1 = l1.next;
        } else {
            curr.next = l2; l2 = l2.next;
        }
        curr = curr.next;
    }
    curr.next = (l1 != null) ? l1 : l2; // append remaining
    return dummy.next;
}
// 1->3->5 + 2->4->6 → 1->2->3->4->5->6

// ─── 5. REMOVE NTH NODE FROM END ─── O(n) one pass
static ListNode removeNthFromEnd(ListNode head, int n) {
    ListNode dummy = new ListNode(0);
    dummy.next = head;
    ListNode fast = dummy, slow = dummy;
    for (int i = 0; i <= n; i++) fast = fast.next; // gap = n+1
    while (fast != null) {
        fast = fast.next;
        slow = slow.next;
    }
    slow.next = slow.next.next; // skip the target node
    return dummy.next;
}
// 1->2->3->4->5, n=2 → 1->2->3->5 (removed 4)`,
      codeLanguage: "java",
      tags: [
        "Reverse LinkedList",
        "Floyd Cycle",
        "Fast Slow Pointer",
        "Merge Sorted",
        "Remove Nth",
        "LeetCode",
      ],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────── Advanced: Palindrome, Intersection, LRU Cache ─────────────────────
    {
      id: "ds-ll-4",
      question:
        "Bài nâng cao: Check Palindrome, Intersection of Two Lists, Add Two Numbers, flatten LinkedList, LRU Cache.",
      answer:
        "**Palindrome check**: tìm middle → reverse nửa sau → so sánh → O(n) time O(1) space. **Intersection**: tính chiều dài, align 2 list → compare. Hoặc: khi chạy hết list A thì chuyển sang head B và ngược lại → gặp nhau tại intersection hoặc cả 2 null. **Add Two Numbers** (reverse order): cộng từng digit + carry. **LRU Cache** = **HashMap + Doubly LinkedList**: get/put O(1).",
      code: `// ─── 1. CHECK PALINDROME ─── O(n) time, O(1) space
static boolean isPalindrome(ListNode head) {
    if (head == null || head.next == null) return true;
    // Step 1: find middle
    ListNode slow = head, fast = head;
    while (fast.next != null && fast.next.next != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    // Step 2: reverse second half
    ListNode secondHalf = reverse(slow.next);
    // Step 3: compare
    ListNode p1 = head, p2 = secondHalf;
    boolean result = true;
    while (p2 != null) {
        if (p1.val != p2.val) { result = false; break; }
        p1 = p1.next; p2 = p2.next;
    }
    slow.next = reverse(secondHalf); // restore (optional)
    return result;
}
// 1->2->3->2->1 → true

// ─── 2. INTERSECTION OF TWO LISTS ─── O(m+n)
static ListNode getIntersection(ListNode a, ListNode b) {
    ListNode pa = a, pb = b;
    while (pa != pb) {
        pa = (pa != null) ? pa.next : b;  // switch to other list
        pb = (pb != null) ? pb.next : a;
    }
    return pa; // intersection node or null
}

// ─── 3. ADD TWO NUMBERS (reverse digit order) ─── O(max(m,n))
// Input:  (2->4->3) + (5->6->4)  =  342 + 465 = 807
// Output: 7->0->8
static ListNode addTwoNumbers(ListNode l1, ListNode l2) {
    ListNode dummy = new ListNode(0);
    ListNode curr = dummy;
    int carry = 0;
    while (l1 != null || l2 != null || carry > 0) {
        int sum = carry;
        if (l1 != null) { sum += l1.val; l1 = l1.next; }
        if (l2 != null) { sum += l2.val; l2 = l2.next; }
        carry = sum / 10;
        curr.next = new ListNode(sum % 10);
        curr = curr.next;
    }
    return dummy.next;
}

// ─── 4. LRU CACHE ─── HashMap + DoublyLinkedList = O(1) get/put
class LRUCache {
    private final int capacity;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0); // dummy
    private final Node tail = new Node(0, 0); // dummy
    LRUCache(int cap) {
        capacity = cap;
        head.next = tail;
        tail.prev = head;
    }

    int get(int key) {
        if (!map.containsKey(key)) return -1;
        Node node = map.get(key);
        removeNode(node);     // detach
        addToFront(node);     // move to front (most recent)
        return node.val;
    }

    void put(int key, int value) {
        if (map.containsKey(key)) {
            removeNode(map.get(key));
        }
        Node node = new Node(key, value);
        map.put(key, node);
        addToFront(node);
        if (map.size() > capacity) {
            Node lru = tail.prev;    // least recently used
            removeNode(lru);
            map.remove(lru.key);
        }
    }

    private void addToFront(Node n) {
        n.next = head.next; n.prev = head;
        head.next.prev = n; head.next = n;
    }
    private void removeNode(Node n) {
        n.prev.next = n.next; n.next.prev = n.prev;
    }

    static class Node { int key, val; Node prev, next;
        Node(int k, int v) { key = k; val = v; }
    }
}`,
      codeLanguage: "java",
      tags: [
        "Palindrome",
        "Intersection",
        "Add Two Numbers",
        "LRU Cache",
        "LinkedList",
        "LeetCode",
      ],
      difficulty: "hard",
      source: "LeetCode",
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// TREE — IMPLEMENTATION & PROBLEM SOLVING
// ─────────────────────────────────────────────────────────────
export const DS_TREE_TOPIC: KnowledgeTopic = {
  id: "ds-tree",
  title: "Tree — Giải bài toán",
  icon: "🌳",
  color: "#8b5cf6",
  description:
    "BST: insert, update, delete, search, print (traversals), height, validate BST, LCA, level order",
  qnas: [
    // ───────────────────── BST Implementation ─────────────────────
    {
      id: "ds-tree-1",
      question:
        "Implement a Binary Search Tree with insert (add), search, update, delete, and all traversals (print).",
      answer:
        "**BST**: mỗi node: left < node < right. **Insert** O(log n avg): so sánh và đi trái/phải tới null. **Search** O(log n avg). **Update**: search rồi thay giá trị (nếu key-value), hoặc delete + insert (nếu thay key). **Delete** 3 cases: (1) leaf → xóa thẳng, (2) 1 child → nối child lên, (3) 2 children → thay bằng **inorder successor** (nhỏ nhất bên phải) hoặc **inorder predecessor** (lớn nhất bên trái) rồi xóa successor. **Traversals**: Inorder (left-root-right → sorted), Preorder (root-left-right), Postorder (left-right-root), Level Order (BFS).",
      code: `public class BST {
    private static class Node {
        int key;
        String value;   // key-value pair
        Node left, right;
        Node(int key, String value) { this.key = key; this.value = value; }
    }

    private Node root;

    // ─── INSERT (ADD) ─── O(log n) average, O(n) worst (skewed)
    public void insert(int key, String value) {
        root = insertRec(root, key, value);
    }
    private Node insertRec(Node node, int key, String value) {
        if (node == null) return new Node(key, value);
        if (key < node.key)      node.left = insertRec(node.left, key, value);
        else if (key > node.key) node.right = insertRec(node.right, key, value);
        else                      node.value = value; // key exists → UPDATE
        return node;
    }

    // ─── SEARCH ─── O(log n)
    public String search(int key) {
        Node node = searchRec(root, key);
        return node != null ? node.value : null;
    }
    private Node searchRec(Node node, int key) {
        if (node == null || node.key == key) return node;
        return key < node.key ? searchRec(node.left, key) : searchRec(node.right, key);
    }

    // ─── UPDATE ─── O(log n) — tìm rồi đổi value
    public boolean update(int key, String newValue) {
        Node node = searchRec(root, key);
        if (node == null) return false;
        node.value = newValue;
        return true;
    }

    // ─── DELETE ─── O(log n)
    public void delete(int key) {
        root = deleteRec(root, key);
    }
    private Node deleteRec(Node node, int key) {
        if (node == null) return null;
        if (key < node.key)      node.left = deleteRec(node.left, key);
        else if (key > node.key) node.right = deleteRec(node.right, key);
        else {
            // Case 1 & 2: no child or one child
            if (node.left == null) return node.right;
            if (node.right == null) return node.left;
            // Case 3: two children → inorder successor
            Node successor = findMin(node.right);
            node.key = successor.key;
            node.value = successor.value;
            node.right = deleteRec(node.right, successor.key);
        }
        return node;
    }
    private Node findMin(Node node) {
        while (node.left != null) node = node.left;
        return node;
    }

    // ─── PRINT: INORDER ─── left → root → right (SORTED order!)
    public void printInorder() {
        System.out.print("Inorder: ");
        inorder(root);
        System.out.println();
    }
    private void inorder(Node n) {
        if (n == null) return;
        inorder(n.left);
        System.out.print(n.key + "(" + n.value + ") ");
        inorder(n.right);
    }

    // ─── PRINT: PREORDER ─── root → left → right (serialize/copy tree)
    public void printPreorder() {
        System.out.print("Preorder: ");
        preorder(root);
        System.out.println();
    }
    private void preorder(Node n) {
        if (n == null) return;
        System.out.print(n.key + " ");
        preorder(n.left);
        preorder(n.right);
    }

    // ─── PRINT: POSTORDER ─── left → right → root (delete tree)
    public void printPostorder() {
        System.out.print("Postorder: ");
        postorder(root);
        System.out.println();
    }
    private void postorder(Node n) {
        if (n == null) return;
        postorder(n.left);
        postorder(n.right);
        System.out.print(n.key + " ");
    }

    // ─── PRINT: LEVEL ORDER (BFS) ─── dùng Queue
    public void printLevelOrder() {
        if (root == null) return;
        Queue<Node> queue = new LinkedList<>();
        queue.offer(root);
        System.out.print("Level Order: ");
        while (!queue.isEmpty()) {
            Node n = queue.poll();
            System.out.print(n.key + " ");
            if (n.left != null) queue.offer(n.left);
            if (n.right != null) queue.offer(n.right);
        }
        System.out.println();
    }

    // ─── PRINT TREE (visual) ───
    public void printTree() {
        printTreeRec(root, "", true);
    }
    private void printTreeRec(Node n, String prefix, boolean isRight) {
        if (n == null) return;
        System.out.println(prefix + (isRight ? "└── " : "├── ") + n.key);
        printTreeRec(n.left, prefix + (isRight ? "    " : "│   "), false);
        printTreeRec(n.right, prefix + (isRight ? "    " : "│   "), true);
    }
}

// ─── Demo ───
BST tree = new BST();
tree.insert(50, "CEO");
tree.insert(30, "VP1"); tree.insert(70, "VP2");
tree.insert(20, "Mgr1"); tree.insert(40, "Mgr2");
tree.insert(60, "Mgr3"); tree.insert(80, "Mgr4");

tree.printInorder();     // 20 30 40 50 60 70 80 (sorted!)
tree.printPreorder();    // 50 30 20 40 70 60 80
tree.printLevelOrder();  // 50 30 70 20 40 60 80

System.out.println(tree.search(40));  // "Mgr2"
tree.update(40, "Director");          // update value
tree.delete(30);                      // delete node with 2 children
tree.printInorder();                  // 20 40 50 60 70 80
tree.printTree();                     // visual tree structure`,
      codeLanguage: "java",
      tags: [
        "BST",
        "Binary Search Tree",
        "insert",
        "delete",
        "search",
        "update",
        "traversal",
        "Inorder",
        "Level Order",
      ],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────── Tree Problems: Height, Validate, LCA ─────────────────────
    {
      id: "ds-tree-2",
      question:
        "Bài toán Tree: Height/Depth, Validate BST, Lowest Common Ancestor (LCA), Symmetric Tree, Diameter.",
      answer:
        "**Height** (max depth): `max(left, right) + 1` → O(n). **Validate BST**: truyền min/max range xuống mỗi node, hoặc inorder traversal phải tăng dần. **LCA trong BST**: nếu cả 2 node nhỏ hơn root → đi trái, cả 2 lớn hơn → đi phải, khác phía → root là LCA. **LCA trong Binary Tree**: nếu tìm thấy p hoặc q ở cả 2 bên → root là LCA. **Symmetric**: so sánh left subtree với mirror of right subtree. **Diameter**: đường dài nhất giữa 2 node bất kỳ = leftHeight + rightHeight qua mỗi node.",
      code: `// ─── 1. HEIGHT / MAX DEPTH ─── O(n)
static int height(TreeNode root) {
    if (root == null) return 0;
    return 1 + Math.max(height(root.left), height(root.right));
}
// Tree:    1
//        / \\
//       2   3
//      / \\
//     4   5
// height = 3

// ─── 2. VALIDATE BST ─── O(n)
static boolean isValidBST(TreeNode root) {
    return validate(root, Long.MIN_VALUE, Long.MAX_VALUE);
}
static boolean validate(TreeNode node, long min, long max) {
    if (node == null) return true;
    if (node.val <= min || node.val >= max) return false;
    return validate(node.left, min, node.val)
        && validate(node.right, node.val, max);
}

// Cách 2: Inorder traversal phải tăng dần
static Integer prev = null;
static boolean isValidBSTInorder(TreeNode root) {
    if (root == null) return true;
    if (!isValidBSTInorder(root.left)) return false;
    if (prev != null && root.val <= prev) return false;
    prev = root.val;
    return isValidBSTInorder(root.right);
}

// ─── 3. LOWEST COMMON ANCESTOR (BST) ─── O(log n)
static TreeNode lcaBST(TreeNode root, TreeNode p, TreeNode q) {
    if (p.val < root.val && q.val < root.val)
        return lcaBST(root.left, p, q);    // cả 2 bên trái
    if (p.val > root.val && q.val > root.val)
        return lcaBST(root.right, p, q);   // cả 2 bên phải
    return root;                            // split point = LCA
}

// ─── LCA (General Binary Tree) ─── O(n)
static TreeNode lcaBinaryTree(TreeNode root, TreeNode p, TreeNode q) {
    if (root == null || root == p || root == q) return root;
    TreeNode left = lcaBinaryTree(root.left, p, q);
    TreeNode right = lcaBinaryTree(root.right, p, q);
    if (left != null && right != null) return root; // p, q ở 2 bên → root là LCA
    return left != null ? left : right;
}

// ─── 4. SYMMETRIC TREE ─── O(n)
static boolean isSymmetric(TreeNode root) {
    return root == null || isMirror(root.left, root.right);
}
static boolean isMirror(TreeNode a, TreeNode b) {
    if (a == null && b == null) return true;
    if (a == null || b == null) return false;
    return a.val == b.val
        && isMirror(a.left, b.right)
        && isMirror(a.right, b.left);
}

// ─── 5. DIAMETER OF BINARY TREE ─── O(n)
static int diameter;
static int diameterOfBinaryTree(TreeNode root) {
    diameter = 0;
    depthForDiameter(root);
    return diameter;
}
static int depthForDiameter(TreeNode node) {
    if (node == null) return 0;
    int left = depthForDiameter(node.left);
    int right = depthForDiameter(node.right);
    diameter = Math.max(diameter, left + right); // đường qua node này
    return 1 + Math.max(left, right);
}`,
      codeLanguage: "java",
      tags: [
        "Tree Height",
        "Validate BST",
        "LCA",
        "Symmetric",
        "Diameter",
        "Binary Tree",
        "LeetCode",
      ],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────── Level Order Variations, Zigzag, Right View ─────────────────────
    {
      id: "ds-tree-3",
      question:
        "Bài toán Tree BFS: Level Order Traversal (in từng tầng), Zigzag, Right Side View, Max Width, Invert Tree.",
      answer:
        "**Level Order (in từng tầng)**: BFS với Queue, dùng `queue.size()` để biết số node mỗi tầng. **Zigzag**: level order nhưng đảo thứ tự mỗi tầng lẻ. **Right Side View**: lấy node cuối cùng mỗi tầng. **Max Width**: node cuối - node đầu mỗi tầng (dùng index encoding). **Invert Tree**: swap left/right recursively. Tất cả đều O(n).",
      code: `// ─── 1. LEVEL ORDER TRAVERSAL (in từng tầng) ─── O(n)
static List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> result = new ArrayList<>();
    if (root == null) return result;
    Queue<TreeNode> queue = new LinkedList<>();
    queue.offer(root);
    while (!queue.isEmpty()) {
        int levelSize = queue.size();     // số node tầng hiện tại
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < levelSize; i++) {
            TreeNode node = queue.poll();
            level.add(node.val);
            if (node.left != null) queue.offer(node.left);
            if (node.right != null) queue.offer(node.right);
        }
        result.add(level);
    }
    return result;
}
//      3
//     / \\
//    9   20
//       / \\
//      15   7
// → [[3], [9, 20], [15, 7]]

// ─── 2. ZIGZAG LEVEL ORDER ─── O(n)
static List<List<Integer>> zigzagLevelOrder(TreeNode root) {
    List<List<Integer>> result = new ArrayList<>();
    if (root == null) return result;
    Queue<TreeNode> queue = new LinkedList<>();
    queue.offer(root);
    boolean leftToRight = true;
    while (!queue.isEmpty()) {
        int size = queue.size();
        LinkedList<Integer> level = new LinkedList<>();
        for (int i = 0; i < size; i++) {
            TreeNode node = queue.poll();
            if (leftToRight) level.addLast(node.val);
            else             level.addFirst(node.val);  // reverse
            if (node.left != null) queue.offer(node.left);
            if (node.right != null) queue.offer(node.right);
        }
        result.add(level);
        leftToRight = !leftToRight;
    }
    return result;
}
// → [[3], [20, 9], [15, 7]]

// ─── 3. RIGHT SIDE VIEW ─── O(n) — node cuối mỗi tầng
static List<Integer> rightSideView(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    if (root == null) return result;
    Queue<TreeNode> queue = new LinkedList<>();
    queue.offer(root);
    while (!queue.isEmpty()) {
        int size = queue.size();
        for (int i = 0; i < size; i++) {
            TreeNode node = queue.poll();
            if (i == size - 1) result.add(node.val); // last of each level
            if (node.left != null) queue.offer(node.left);
            if (node.right != null) queue.offer(node.right);
        }
    }
    return result;
}
// → [3, 20, 7]

// ─── 4. INVERT BINARY TREE ─── O(n)
static TreeNode invertTree(TreeNode root) {
    if (root == null) return null;
    TreeNode temp = root.left;
    root.left = invertTree(root.right);
    root.right = invertTree(temp);
    return root;
}
//     4              4
//    / \\    →      / \\
//   2   7         7   2
//  /\\  /\\       /\\  /\\
// 1  3 6  9     9  6 3  1

// ─── 5. ITERATIVE INORDER (dùng Stack, không đệ quy) ─── O(n)
static List<Integer> inorderIterative(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    Deque<TreeNode> stack = new ArrayDeque<>();
    TreeNode curr = root;
    while (curr != null || !stack.isEmpty()) {
        while (curr != null) {    // đi tận cùng bên trái
            stack.push(curr);
            curr = curr.left;
        }
        curr = stack.pop();
        result.add(curr.val);     // visit
        curr = curr.right;        // sang phải
    }
    return result;
}

// ─── 6. FLATTEN TREE TO LINKED LIST (preorder) ─── O(n)
static void flatten(TreeNode root) {
    TreeNode curr = root;
    while (curr != null) {
        if (curr.left != null) {
            TreeNode rightmost = curr.left;
            while (rightmost.right != null) rightmost = rightmost.right;
            rightmost.right = curr.right;
            curr.right = curr.left;
            curr.left = null;
        }
        curr = curr.right;
    }
}`,
      codeLanguage: "java",
      tags: [
        "Level Order",
        "Zigzag",
        "Right Side View",
        "Invert Tree",
        "BFS",
        "Tree",
        "LeetCode",
      ],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────── Advanced: Serialize, Path Sum, BST to Sorted List ─────────────────────
    {
      id: "ds-tree-4",
      question:
        "Bài nâng cao Tree: Serialize/Deserialize, Path Sum, Kth Smallest in BST, BST from sorted array, Count Nodes.",
      answer:
        "**Serialize**: level-order/preorder, dùng 'null' cho node trống → string. **Deserialize**: parse ngược lại. **Path Sum**: đếm đường từ root đến leaf có tổng = target. **Kth Smallest in BST**: inorder traversal đếm k node. **BST from sorted array**: chọn middle làm root → đệ quy 2 nửa → balanced BST. **Count complete tree**: O(log²n) bằng cách so sánh left height vs right height.",
      code: `// ─── 1. SERIALIZE / DESERIALIZE BINARY TREE ─── BFS approach
static String serialize(TreeNode root) {
    if (root == null) return "";
    StringBuilder sb = new StringBuilder();
    Queue<TreeNode> queue = new LinkedList<>();
    queue.offer(root);
    while (!queue.isEmpty()) {
        TreeNode node = queue.poll();
        if (node == null) { sb.append("null,"); continue; }
        sb.append(node.val).append(",");
        queue.offer(node.left);
        queue.offer(node.right);
    }
    return sb.toString();
}

static TreeNode deserialize(String data) {
    if (data.isEmpty()) return null;
    String[] vals = data.split(",");
    TreeNode root = new TreeNode(Integer.parseInt(vals[0]));
    Queue<TreeNode> queue = new LinkedList<>();
    queue.offer(root);
    int i = 1;
    while (!queue.isEmpty() && i < vals.length) {
        TreeNode parent = queue.poll();
        if (!vals[i].equals("null")) {
            parent.left = new TreeNode(Integer.parseInt(vals[i]));
            queue.offer(parent.left);
        }
        i++;
        if (i < vals.length && !vals[i].equals("null")) {
            parent.right = new TreeNode(Integer.parseInt(vals[i]));
            queue.offer(parent.right);
        }
        i++;
    }
    return root;
}

// ─── 2. PATH SUM (root to leaf = target) ─── O(n)
static boolean hasPathSum(TreeNode root, int target) {
    if (root == null) return false;
    target -= root.val;
    if (root.left == null && root.right == null) return target == 0; // leaf
    return hasPathSum(root.left, target) || hasPathSum(root.right, target);
}

// ─── All root-to-leaf paths with given sum ─── O(n)
static List<List<Integer>> pathSum(TreeNode root, int target) {
    List<List<Integer>> result = new ArrayList<>();
    dfs(root, target, new ArrayList<>(), result);
    return result;
}
static void dfs(TreeNode node, int remain, List<Integer> path, List<List<Integer>> result) {
    if (node == null) return;
    path.add(node.val);
    if (node.left == null && node.right == null && remain == node.val) {
        result.add(new ArrayList<>(path));  // copy path
    } else {
        dfs(node.left, remain - node.val, path, result);
        dfs(node.right, remain - node.val, path, result);
    }
    path.remove(path.size() - 1);  // backtrack
}

// ─── 3. KTH SMALLEST IN BST ─── O(H + k) — inorder
static int kthSmallest(TreeNode root, int k) {
    Deque<TreeNode> stack = new ArrayDeque<>();
    TreeNode curr = root;
    while (true) {
        while (curr != null) { stack.push(curr); curr = curr.left; }
        curr = stack.pop();
        if (--k == 0) return curr.val;
        curr = curr.right;
    }
}

// ─── 4. SORTED ARRAY TO BALANCED BST ─── O(n)
static TreeNode sortedArrayToBST(int[] nums) {
    return buildBST(nums, 0, nums.length - 1);
}
static TreeNode buildBST(int[] nums, int lo, int hi) {
    if (lo > hi) return null;
    int mid = lo + (hi - lo) / 2;
    TreeNode node = new TreeNode(nums[mid]);       // middle = root
    node.left = buildBST(nums, lo, mid - 1);       // left half
    node.right = buildBST(nums, mid + 1, hi);      // right half
    return node;
}
// [1,2,3,4,5,6,7] →     4
//                      /   \\
//                     2     6
//                    / \\   / \\
//                   1   3 5   7

// ─── 5. MAX PATH SUM (any to any) ─── O(n) — hard!
static int maxSum;
static int maxPathSum(TreeNode root) {
    maxSum = Integer.MIN_VALUE;
    maxGain(root);
    return maxSum;
}
static int maxGain(TreeNode node) {
    if (node == null) return 0;
    int left = Math.max(0, maxGain(node.left));    // ignore negative paths
    int right = Math.max(0, maxGain(node.right));
    maxSum = Math.max(maxSum, node.val + left + right); // path qua node
    return node.val + Math.max(left, right);            // chỉ chọn 1 nhánh
}`,
      codeLanguage: "java",
      tags: [
        "Serialize",
        "Deserialize",
        "Path Sum",
        "Kth Smallest",
        "Sorted Array to BST",
        "Max Path Sum",
        "LeetCode",
      ],
      difficulty: "hard",
      source: "LeetCode",
    },
  ],
};

