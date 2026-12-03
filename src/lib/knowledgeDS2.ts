// ============================================================
// DATA STRUCTURES — PART 2
// Circular LinkedList, Ring Buffer, AVL Tree, Trie, Binary Heap
// Full CRUD operations: add, update, delete, search, print
// Self-balancing rotations, heapify, autocomplete, Morris traversal
// ============================================================
import type { KnowledgeTopic } from "./knowledgeBase";

// ─────────────────────────────────────────────────────────────
// CIRCULAR LINKEDLIST & RING BUFFER
// ─────────────────────────────────────────────────────────────
export const DS_CIRCULAR_DEQUE_TOPIC: KnowledgeTopic = {
  id: "ds-circular-deque",
  title: "Circular LinkedList & Ring Buffer",
  icon: "🔄",
  color: "#06b6d4",
  description:
    "Circular LinkedList, Ring Buffer (Array Deque), Josephus Problem, add, update, delete, print tránh lặp vô hạn",
  qnas: [
    // ───────────────────── Circular Singly LinkedList ─────────────────────
    {
      id: "ds-cll-1",
      question:
        "Implement a Circular Singly LinkedList from scratch with addHead, addTail, update, delete, search, print, and solve the Josephus Problem.",
      answer:
        "Trong **Circular LinkedList (CLL)**, node cuối (`tail`) trỏ ngược lại `head` thay vì `null`. Nếu chỉ giữ con trỏ `tail`, ta có thể truy xuất cả `tail` và `head` (`tail.next`) trong **O(1)**. **addHead** O(1), **addTail** O(1). **deleteHead** O(1), **deleteTail** O(n) (cần tìm node trước tail). Khi duyệt hoặc in (print), dùng vòng lặp `do-while` bắt đầu từ `head` và dừng khi quay lại `head` để **tránh vòng lặp vô hạn**. Ứng dụng: Round-Robin CPU scheduling, playlist lặp lại, bài toán Josephus.",
      code: `public class MyCircularLinkedList<E> {
    private static class Node<E> {
        E data;
        Node<E> next;
        Node(E data) { this.data = data; }
    }

    private Node<E> tail; // tail.next chính là head!
    private int size;

    // ─── ADD HEAD ─── O(1)
    public void addHead(E data) {
        Node<E> newNode = new Node<>(data);
        if (tail == null) {
            tail = newNode;
            tail.next = tail; // tự trỏ vào chính nó
        } else {
            newNode.next = tail.next; // trỏ tới old head
            tail.next = newNode;      // tail trỏ tới new head
        }
        size++;
    }

    // ─── ADD TAIL ─── O(1)
    public void addTail(E data) {
        addHead(data); // chèn vào trước head
        tail = tail.next; // dịch tail sang node mới
    }

    // ─── DELETE HEAD ─── O(1)
    public E deleteHead() {
        if (tail == null) throw new NoSuchElementException("Empty list");
        Node<E> head = tail.next;
        E val = head.data;
        if (tail == head) {
            tail = null;
        } else {
            tail.next = head.next;
        }
        size--;
        return val;
    }

    // ─── DELETE TAIL ─── O(n) — phải tìm node trước tail
    public E deleteTail() {
        if (tail == null) throw new NoSuchElementException("Empty list");
        if (tail.next == tail) return deleteHead();

        Node<E> curr = tail.next; // head
        while (curr.next != tail) {
            curr = curr.next;
        }
        E val = tail.data;
        curr.next = tail.next; // curr trỏ tới head
        tail = curr;           // cập nhật tail mới
        size--;
        return val;
    }

    // ─── UPDATE ─── O(n)
    public boolean update(E oldValue, E newValue) {
        if (tail == null) return false;
        Node<E> curr = tail.next;
        do {
            if (curr.data.equals(oldValue)) {
                curr.data = newValue;
                return true;
            }
            curr = curr.next;
        } while (curr != tail.next);
        return false;
    }

    // ─── SEARCH ─── O(n)
    public boolean contains(E data) {
        if (tail == null) return false;
        Node<E> curr = tail.next;
        do {
            if (curr.data.equals(data)) return true;
            curr = curr.next;
        } while (curr != tail.next);
        return false;
    }

    // ─── PRINT (tránh vòng lặp vô hạn) ─── O(n)
    public void print() {
        if (tail == null) {
            System.out.println("[] (empty circular list)");
            return;
        }
        StringBuilder sb = new StringBuilder("[");
        Node<E> curr = tail.next; // start at head
        do {
            sb.append(curr.data);
            curr = curr.next;
            if (curr != tail.next) sb.append(" -> ");
        } while (curr != tail.next);
        sb.append(" -> (back to head)]");
        System.out.println(sb.toString());
    }

    public int size() { return size; }
    public boolean isEmpty() { return size == 0; }
}

// ─── JOSEPHUS PROBLEM: n người xếp vòng tròn, đếm k loại 1 người ───
class JosephusSolver {
    public static int findWinner(int n, int k) {
        // Cách 1: Mô phỏng bằng Circular List / Queue
        Queue<Integer> q = new LinkedList<>();
        for (int i = 1; i <= n; i++) q.offer(i);
        while (q.size() > 1) {
            for (int i = 1; i < k; i++) q.offer(q.poll()); // xoay k-1 người ra sau
            q.poll(); // loại người thứ k
        }
        return q.peek();
    }

    // Cách 2: Toán học O(n) thời gian, O(1) bộ nhớ
    public static int josephusMath(int n, int k) {
        int ans = 0; // J(1, k) = 0
        for (int i = 2; i <= n; i++) {
            ans = (ans + k) % i;
        }
        return ans + 1; // 1-based index
    }
}

// ─── Demo ───
MyCircularLinkedList<String> cll = new MyCircularLinkedList<>();
cll.addTail("A"); cll.addTail("B"); cll.addTail("C"); cll.addHead("START");
cll.print(); // [START -> A -> B -> C -> (back to head)]
cll.update("B", "B_MODIFIED");
cll.deleteHead(); // xóa START
cll.deleteTail(); // xóa C
cll.print(); // [A -> B_MODIFIED -> (back to head)]
System.out.println("Josephus (n=7, k=3) Winner: " + JosephusSolver.findWinner(7, 3)); // 4`,
      codeLanguage: "java",
      tags: [
        "Circular LinkedList",
        "Josephus",
        "Round Robin",
        "addHead",
        "addTail",
        "delete",
        "update",
        "print",
      ],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },

    // ───────────────────── Circular Queue / Ring Buffer ─────────────────────
    {
      id: "ds-cll-2",
      question:
        "Implement a Circular Queue (Ring Buffer) using an Array with enqueue, dequeue, update, isFull, isEmpty, and dynamic resize.",
      answer:
        "**Ring Buffer (Circular Queue)** là cấu trúc dùng mảng cố định với hai con trỏ `head` (chỉ vị trí lấy ra) và `tail` (chỉ vị trí chèn vào tiếp theo), index được tính theo phép chia dư `% capacity`. Ưu điểm: **O(1) cho mọi thao tác chèn/xóa ở 2 đầu**, không cần dịch chuyển mảng như `ArrayList.remove(0)`, bộ nhớ liền kề tối ưu cache locality CPU. Đây là cấu trúc cốt lõi của LMAX Disruptor, Linux kernel packet ring buffer, Audio buffer.",
      code: `public class CircularRingBuffer<E> {
    private Object[] buffer;
    private int head;  // index phần tử đầu tiên
    private int tail;  // index vị trí chèn kế tiếp
    private int count; // số phần tử hiện có
    private int capacity;

    public CircularRingBuffer(int capacity) {
        this.capacity = capacity;
        this.buffer = new Object[capacity];
        this.head = 0;
        this.tail = 0;
        this.count = 0;
    }

    // ─── ENQUEUE (ADD) ─── O(1)
    public boolean enqueue(E item) {
        if (isFull()) {
            resize(capacity * 2); // hoặc throw Exception / return false nếu cố định
        }
        buffer[tail] = item;
        tail = (tail + 1) % capacity;
        count++;
        return true;
    }

    // ─── DEQUEUE (REMOVE) ─── O(1)
    @SuppressWarnings("unchecked")
    public E dequeue() {
        if (isEmpty()) throw new NoSuchElementException("Buffer is empty");
        E item = (E) buffer[head];
        buffer[head] = null; // tránh memory leak
        head = (head + 1) % capacity;
        count--;
        return item;
    }

    // ─── PEEK ─── O(1)
    @SuppressWarnings("unchecked")
    public E peek() {
        if (isEmpty()) throw new NoSuchElementException("Buffer is empty");
        return (E) buffer[head];
    }

    // ─── UPDATE (SET) ─── O(n)
    public boolean update(int logicalIndex, E newItem) {
        if (logicalIndex < 0 || logicalIndex >= count) {
            throw new IndexOutOfBoundsException();
        }
        int actualIndex = (head + logicalIndex) % capacity;
        buffer[actualIndex] = newItem;
        return true;
    }

    // ─── PRINT BUFFER ─── O(n)
    public void printBuffer() {
        System.out.print("[");
        for (int i = 0; i < count; i++) {
            int actualIndex = (head + i) % capacity;
            System.out.print(buffer[actualIndex]);
            if (i < count - 1) System.out.print(", ");
        }
        System.out.printf("] (head=%d, tail=%d, count=%d, cap=%d)%n", head, tail, count, capacity);
    }

    // ─── DYNAMIC RESIZE ─── O(n)
    private void resize(int newCap) {
        Object[] newBuf = new Object[newCap];
        for (int i = 0; i < count; i++) {
            newBuf[i] = buffer[(head + i) % capacity];
        }
        buffer = newBuf;
        head = 0;
        tail = count;
        capacity = newCap;
    }

    public boolean isFull() { return count == capacity; }
    public boolean isEmpty() { return count == 0; }
    public int size() { return count; }
}

// ─── Demo ───
CircularRingBuffer<Integer> rb = new CircularRingBuffer<>(4);
rb.enqueue(10); rb.enqueue(20); rb.enqueue(30); rb.enqueue(40);
rb.printBuffer(); // [10, 20, 30, 40] (head=0, tail=0, count=4, cap=4)
rb.dequeue();     // bỏ 10
rb.dequeue();     // bỏ 20
rb.enqueue(50);   // bọc vòng lại index 0
rb.enqueue(60);   // bọc vòng lại index 1
rb.printBuffer(); // [30, 40, 50, 60] (head=2, tail=2, count=4, cap=4)
rb.update(0, 999); // update phần tử đầu (index 30 -> 999)
rb.printBuffer(); // [999, 40, 50, 60]`,
      codeLanguage: "java",
      tags: [
        "Ring Buffer",
        "Circular Queue",
        "Array Deque",
        "enqueue",
        "dequeue",
        "update",
        "print",
      ],
      difficulty: "medium",
      source: "GeeksForGeeks",
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// SELF-BALANCING TREES (AVL TREE)
// ─────────────────────────────────────────────────────────────
export const DS_AVL_TREE_TOPIC: KnowledgeTopic = {
  id: "ds-avl-tree",
  title: "AVL Tree & Self-Balancing",
  icon: "🌲",
  color: "#10b981",
  description:
    "Cây tự cân bằng AVL: Balance Factor, Left/Right Rotations (LL, RR, LR, RL), Insert, Delete, Update, Print",
  qnas: [
    // ───────────────────── AVL Tree Full Implementation ─────────────────────
    {
      id: "ds-avl-1",
      question:
        "Implement an AVL Tree from scratch with insert (add), search, update, 4 rotation cases (LL, RR, LR, RL), and print.",
      answer:
        "**AVL Tree** là BST tự cân bằng, đảm bảo chiều cao luôn là **O(log n)**. Mỗi node lưu `height`. **Balance Factor (BF)** = `height(left) - height(right)`. Điều kiện cân bằng: `BF ∈ {-1, 0, 1}`. Khi mất cân bằng sau khi chèn: (1) **Left-Left (LL)**: xoay phải 1 lần. (2) **Right-Right (RR)**: xoay trái 1 lần. (3) **Left-Right (LR)**: xoay trái con trái rồi xoay phải node hiện tại. (4) **Right-Left (RL)**: xoay phải con phải rồi xoay trái node hiện tại. Tra cứu, thêm, xóa luôn đạt chặt chẽ **O(log n)** trong mọi trường hợp.",
      code: `public class AVLTree<V> {
    private class Node {
        int key;
        V value;
        int height;
        Node left, right;

        Node(int key, V value) {
            this.key = key;
            this.value = value;
            this.height = 1; // node mới có chiều cao 1
        }
    }

    private Node root;

    // ─── HEIGHT & BALANCE FACTOR ───
    private int height(Node n) { return n == null ? 0 : n.height; }
    private int getBalance(Node n) { return n == null ? 0 : height(n.left) - height(n.right); }
    private void updateHeight(Node n) {
        n.height = 1 + Math.max(height(n.left), height(n.right));
    }

    // ─── RIGHT ROTATION (cho LL case) ───
    //        y                               x
    //       / \\                            /   \\
    //      x   T3   -- Right Rotate -->    T1     y
    //     / \\                                    / \\
    //    T1  T2                                 T2  T3
    private Node rightRotate(Node y) {
        Node x = y.left;
        Node T2 = x.right;

        // Perform rotation
        x.right = y;
        y.left = T2;

        // Update heights (y trước vì y nay là con của x)
        updateHeight(y);
        updateHeight(x);

        return x; // new root of this subtree
    }

    // ─── LEFT ROTATION (cho RR case) ───
    private Node leftRotate(Node x) {
        Node y = x.right;
        Node T2 = y.left;

        // Perform rotation
        y.left = x;
        x.right = T2;

        // Update heights
        updateHeight(x);
        updateHeight(y);

        return y; // new root
    }

    // ─── INSERT (ADD) với tự cân bằng ─── O(log n)
    public void insert(int key, V value) {
        root = insertRec(root, key, value);
    }

    private Node insertRec(Node node, int key, V value) {
        // 1. Chèn BST thông thường
        if (node == null) return new Node(key, value);
        if (key < node.key)      node.left = insertRec(node.left, key, value);
        else if (key > node.key) node.right = insertRec(node.right, key, value);
        else {
            node.value = value; // update nếu key trùng
            return node;
        }

        // 2. Cập nhật chiều cao
        updateHeight(node);

        // 3. Kiểm tra độ lệch
        int balance = getBalance(node);

        // 4. Xử lý 4 trường hợp mất cân bằng:
        // Case 1: Left-Left (LL)
        if (balance > 1 && key < node.left.key) {
            return rightRotate(node);
        }
        // Case 2: Right-Right (RR)
        if (balance < -1 && key > node.right.key) {
            return leftRotate(node);
        }
        // Case 3: Left-Right (LR)
        if (balance > 1 && key > node.left.key) {
            node.left = leftRotate(node.left);
            return rightRotate(node);
        }
        // Case 4: Right-Left (RL)
        if (balance < -1 && key < node.right.key) {
            node.right = rightRotate(node.right);
            return leftRotate(node);
        }

        return node;
    }

    // ─── SEARCH ─── O(log n)
    public V search(int key) {
        Node curr = root;
        while (curr != null) {
            if (key == curr.key) return curr.value;
            curr = (key < curr.key) ? curr.left : curr.right;
        }
        return null;
    }

    // ─── UPDATE ─── O(log n)
    public boolean update(int key, V newValue) {
        Node curr = root;
        while (curr != null) {
            if (key == curr.key) {
                curr.value = newValue;
                return true;
            }
            curr = (key < curr.key) ? curr.left : curr.right;
        }
        return false;
    }

    // ─── PRINT (Inorder: hiển thị key, val, height, balance) ───
    public void printInorder() {
        System.out.print("AVL Inorder: ");
        inorderRec(root);
        System.out.println();
    }
    private void inorderRec(Node n) {
        if (n == null) return;
        inorderRec(n.left);
        System.out.printf("[%d: %s | h=%d, bf=%d] ", n.key, n.value, n.height, getBalance(n));
        inorderRec(n.right);
    }

    // ─── PRINT VISUAL TREE ───
    public void printTree() { printTreeRec(root, "", true); }
    private void printTreeRec(Node n, String prefix, boolean isRight) {
        if (n == null) return;
        System.out.println(prefix + (isRight ? "└── " : "├── ") + n.key + " (h=" + n.height + ")");
        printTreeRec(n.left, prefix + (isRight ? "    " : "│   "), false);
        printTreeRec(n.right, prefix + (isRight ? "    " : "│   "), true);
    }
}

// ─── Demo: Chèn mảng tăng dần 10, 20, 30, 40, 50 (BST thông thường sẽ biến thành O(n) linked list) ───
AVLTree<String> avl = new AVLTree<>();
avl.insert(10, "Ten");
avl.insert(20, "Twenty");
avl.insert(30, "Thirty"); // Trigger RR rotation -> 20 lên làm root
avl.insert(40, "Forty");
avl.insert(50, "Fifty");  // Trigger RR rotation tiếp
avl.printInorder(); // Sorted, mọi node đều có bf ∈ {-1, 0, 1}
avl.printTree();
//        20
//       /  \\
//      10   40
//          /  \\
//         30   50`,
      codeLanguage: "java",
      tags: [
        "AVL Tree",
        "Self-Balancing",
        "Rotation",
        "Left Rotate",
        "Right Rotate",
        "Balance Factor",
      ],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────── AVL Delete with Rebalancing ─────────────────────
    {
      id: "ds-avl-2",
      question:
        "Implement delete in an AVL Tree with complete rebalancing logic. Compare AVL Tree vs Red-Black Tree.",
      answer:
        "**Xóa node trong AVL Tree**: (1) Xóa BST thông thường: nếu 2 con thì thế bằng inorder successor. (2) Quay ngược lên gốc (backtracking) cập nhật `height`. (3) Kiểm tra `balance factor` tại mỗi node cha và thực hiện xoay nếu bị lệch. Khác với Insert (chỉ cần tối đa 1 lần xoay), **Delete có thể kích hoạt nhiều lần xoay lan truyền lên tận root** ($O(\\log n)$ rotations). **So sánh AVL vs Red-Black Tree**: AVL cân bằng chặt chẽ hơn ($|h_L - h_R| \\le 1$), nên **Read nhanh hơn**; Red-Black Tree lỏng hơn (đường dài nhất không quá 2× đường ngắn nhất), cần ít lần xoay hơn khi thêm/xóa nên **Write nhanh hơn** (JDK dùng Red-Black Tree trong `TreeMap`, `TreeSet`, `HashMap` bucket).",
      code: `// Bổ sung phương thức delete vào AVLTree
public void delete(int key) {
    root = deleteRec(root, key);
}

private Node deleteRec(Node node, int key) {
    // Bước 1: Xóa chuẩn BST
    if (node == null) return null;

    if (key < node.key) {
        node.left = deleteRec(node.left, key);
    } else if (key > node.key) {
        node.right = deleteRec(node.right, key);
    } else {
        // Node cần xóa tìm thấy!
        if (node.left == null || node.right == null) {
            Node temp = (node.left != null) ? node.left : node.right;
            if (temp == null) { // Không có con
                node = null;
            } else {            // Có 1 con
                node = temp;
            }
        } else {
            // Có 2 con: tìm inorder successor (nhỏ nhất bên phải)
            Node successor = getMinValueNode(node.right);
            node.key = successor.key;
            node.value = successor.value;
            node.right = deleteRec(node.right, successor.key);
        }
    }

    if (node == null) return null; // nếu cây chỉ có 1 node ban đầu

    // Bước 2: Cập nhật chiều cao
    updateHeight(node);

    // Bước 3: Cân bằng lại nếu mất cân bằng
    int balance = getBalance(node);

    // Left-Left (LL)
    if (balance > 1 && getBalance(node.left) >= 0) {
        return rightRotate(node);
    }
    // Left-Right (LR)
    if (balance > 1 && getBalance(node.left) < 0) {
        node.left = leftRotate(node.left);
        return rightRotate(node);
    }
    // Right-Right (RR)
    if (balance < -1 && getBalance(node.right) <= 0) {
        return leftRotate(node);
    }
    // Right-Left (RL)
    if (balance < -1 && getBalance(node.right) > 0) {
        node.right = rightRotate(node.right);
        return leftRotate(node);
    }

    return node;
}

private Node getMinValueNode(Node n) {
    Node curr = n;
    while (curr.left != null) curr = curr.left;
    return curr;
}`,
      codeLanguage: "java",
      tags: [
        "AVL Delete",
        "Red-Black Tree",
        "Tree Balancing",
        "Inorder Successor",
      ],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },
  ],
};

// ─────────────────────────────────────────────────────────────
// TRIE & BINARY HEAP (PRIORITY QUEUE)
// ─────────────────────────────────────────────────────────────
export const DS_TRIE_HEAP_TOPIC: KnowledgeTopic = {
  id: "ds-trie-heap",
  title: "Trie, Heap & Advanced Tree",
  icon: "🎋",
  color: "#f59e0b",
  description:
    "Trie (Autocomplete, Prefix), Min/Max Heap (PriorityQueue), Morris Traversal O(1) space, Construct Tree from Traversal",
  qnas: [
    // ───────────────────── Custom Trie ─────────────────────
    {
      id: "ds-trie-1",
      question:
        "Implement a Trie (Prefix Tree) with insert (add), search, startsWith, update, delete, printAllWords, and autocomplete.",
      answer:
        "**Trie** là cây tiền tố chuyên xử lý chuỗi. Mỗi node có mảng `children[26]` (hoặc Map), `isEndOfWord`, và có thể lưu thêm `frequency`. **Insert/Search/StartsWith** đều chạy trong **O(L)** với $L$ là độ dài từ, hoàn toàn độc lập với tổng số từ $N$ trong từ điển. **Delete** dùng đệ quy từ dưới lên: chỉ xóa node con nếu nó không còn nhánh con nào khác và không phải là điểm kết thúc của từ khác. **Autocomplete**: đi đến node cuối tiền tố rồi DFS in toàn bộ từ con.",
      code: `public class Trie {
    private static class TrieNode {
        TrieNode[] children = new TrieNode[26];
        boolean isEndOfWord = false;
        int wordCount = 0; // số lượng từ kết thúc tại đây (hỗ trợ update/tần suất)
    }

    private final TrieNode root = new TrieNode();

    // ─── INSERT (ADD) ─── O(L)
    public void insert(String word) {
        TrieNode curr = root;
        for (char c : word.toLowerCase().toCharArray()) {
            int idx = c - 'a';
            if (curr.children[idx] == null) {
                curr.children[idx] = new TrieNode();
            }
            curr = curr.children[idx];
        }
        curr.isEndOfWord = true;
        curr.wordCount++;
    }

    // ─── SEARCH (EXACT) ─── O(L)
    public boolean search(String word) {
        TrieNode node = findNode(word);
        return node != null && node.isEndOfWord;
    }

    // ─── STARTS WITH (PREFIX) ─── O(L)
    public boolean startsWith(String prefix) {
        return findNode(prefix) != null;
    }

    // ─── UPDATE ─── O(L1 + L2): xóa từ cũ, chèn từ mới
    public boolean update(String oldWord, String newWord) {
        if (!search(oldWord)) return false;
        delete(oldWord);
        insert(newWord);
        return true;
    }

    // ─── DELETE ─── O(L) đệ quy dọn dẹp các node không dùng
    public boolean delete(String word) {
        return deleteRec(root, word.toLowerCase(), 0);
    }

    private boolean deleteRec(TrieNode curr, String word, int depth) {
        if (curr == null) return false;

        if (depth == word.length()) {
            if (!curr.isEndOfWord) return false; // từ không tồn tại
            curr.isEndOfWord = false;
            curr.wordCount--;
            // Nếu không có con nào, node này có thể bị cha xóa
            return hasNoChildren(curr);
        }

        int idx = word.charAt(depth) - 'a';
        TrieNode nextNode = curr.children[idx];
        if (nextNode == null) return false;

        boolean canDeleteChild = deleteRec(nextNode, word, depth + 1);

        if (canDeleteChild) {
            curr.children[idx] = null; // giải phóng node con
            // Chỉ xóa tiếp node cha nếu cha không phải là từ khác và không còn con
            return !curr.isEndOfWord && hasNoChildren(curr);
        }
        return false;
    }

    private boolean hasNoChildren(TrieNode n) {
        for (TrieNode child : n.children) if (child != null) return false;
        return true;
    }

    private TrieNode findNode(String s) {
        TrieNode curr = root;
        for (char c : s.toLowerCase().toCharArray()) {
            int idx = c - 'a';
            if (curr.children[idx] == null) return null;
            curr = curr.children[idx];
        }
        return curr;
    }

    // ─── PRINT ALL WORDS ─── O(total characters)
    public void printAllWords() {
        System.out.println("All words in Trie:");
        List<String> words = new ArrayList<>();
        collectWords(root, new StringBuilder(), words);
        System.out.println(words);
    }

    // ─── AUTOCOMPLETE (PRINT WITH PREFIX) ───
    public List<String> autocomplete(String prefix) {
        List<String> results = new ArrayList<>();
        TrieNode prefixNode = findNode(prefix);
        if (prefixNode != null) {
            collectWords(prefixNode, new StringBuilder(prefix), results);
        }
        return results;
    }

    private void collectWords(TrieNode node, StringBuilder sb, List<String> result) {
        if (node == null) return;
        if (node.isEndOfWord) result.add(sb.toString());

        for (int i = 0; i < 26; i++) {
            if (node.children[i] != null) {
                sb.append((char) ('a' + i));
                collectWords(node.children[i], sb, result);
                sb.deleteCharAt(sb.length() - 1); // backtrack
            }
        }
    }
}

// ─── Demo ───
Trie trie = new Trie();
trie.insert("apple"); trie.insert("app"); trie.insert("application");
trie.insert("banana"); trie.insert("bat");
System.out.println(trie.search("app"));        // true
System.out.println(trie.startsWith("appl"));    // true
System.out.println(trie.autocomplete("app"));   // [app, apple, application]
trie.delete("apple");
System.out.println(trie.autocomplete("app"));   // [app, application]
trie.printAllWords();`,
      codeLanguage: "java",
      tags: [
        "Trie",
        "Prefix Tree",
        "Autocomplete",
        "insert",
        "delete",
        "search",
        "startsWith",
      ],
      difficulty: "medium",
      source: "LeetCode",
    },

    // ───────────────────── Custom Binary Heap / PriorityQueue ─────────────────────
    {
      id: "ds-heap-1",
      question:
        "Implement a Min-Heap (PriorityQueue) from scratch with insert (add), poll (deleteMin), update (decreaseKey), buildHeap O(n), and print.",
      answer:
        "**Binary Heap** là cây nhị phân gần hoàn chỉnh lưu trữ trên mảng: Node $i$ có con trái ở `2*i + 1`, con phải ở `2*i + 2`, cha ở `(i - 1) / 2`. **Insert** O(log n): đặt phần tử ở cuối mảng rồi `siftUp / bubbleUp`. **Poll (delete root)** O(log n): hoán đổi root với phần tử cuối, giảm size, rồi `siftDown / bubbleDown`. **Build Heap (heapify)** O(n): chạy siftDown từ vị trí `(size/2) - 1` về 0 (nhanh hơn n lần insert). **Update (decreaseKey)**: đổi giá trị rồi siftUp hoặc siftDown.",
      code: `public class MyMinHeap {
    private int[] heap;
    private int size;
    private int capacity;

    public MyMinHeap(int capacity) {
        this.capacity = capacity;
        this.heap = new int[capacity];
        this.size = 0;
    }

    // ─── INSERT (ADD) ─── O(log n)
    public void insert(int val) {
        if (size == capacity) resize();
        heap[size] = val;
        siftUp(size);
        size++;
    }

    // ─── POLL (DELETE MIN) ─── O(log n)
    public int poll() {
        if (size == 0) throw new NoSuchElementException("Heap is empty");
        int min = heap[0];
        heap[0] = heap[size - 1]; // đưa phần tử cuối lên gốc
        size--;
        if (size > 0) siftDown(0);
        return min;
    }

    // ─── PEEK ─── O(1)
    public int peek() {
        if (size == 0) throw new NoSuchElementException();
        return heap[0];
    }

    // ─── UPDATE (thay đổi giá trị tại index) ─── O(log n)
    public void update(int index, int newVal) {
        if (index < 0 || index >= size) throw new IndexOutOfBoundsException();
        int oldVal = heap[index];
        heap[index] = newVal;
        if (newVal < oldVal) {
            siftUp(index);   // giá trị nhỏ hơn -> nổi lên
        } else {
            siftDown(index); // giá trị lớn hơn -> chìm xuống
        }
    }

    // ─── BUILD HEAP (HEAPIFY) ─── O(n)
    public static MyMinHeap buildHeap(int[] arr) {
        MyMinHeap h = new MyMinHeap(arr.length * 2);
        System.arraycopy(arr, 0, h.heap, 0, arr.length);
        h.size = arr.length;
        // Bắt đầu từ node cha cuối cùng lên đến root
        for (int i = (h.size / 2) - 1; i >= 0; i--) {
            h.siftDown(i);
        }
        return h;
    }

    // ─── SIFT UP (BUBBLE UP) ───
    private void siftUp(int i) {
        while (i > 0) {
            int parent = (i - 1) / 2;
            if (heap[i] < heap[parent]) {
                swap(i, parent);
                i = parent;
            } else break;
        }
    }

    // ─── SIFT DOWN (BUBBLE DOWN) ───
    private void siftDown(int i) {
        while (2 * i + 1 < size) {
            int left = 2 * i + 1;
            int right = 2 * i + 2;
            int smallest = left;

            if (right < size && heap[right] < heap[left]) {
                smallest = right;
            }

            if (heap[smallest] < heap[i]) {
                swap(i, smallest);
                i = smallest;
            } else break;
        }
    }

    private void swap(int i, int j) {
        int tmp = heap[i]; heap[i] = heap[j]; heap[j] = tmp;
    }
    private void resize() {
        capacity *= 2;
        heap = Arrays.copyOf(heap, capacity);
    }

    // ─── PRINT HEAP ───
    public void printArray() {
        System.out.println("Heap Array: " + Arrays.toString(Arrays.copyOf(heap, size)));
    }

    public void printTree() {
        System.out.println("Heap Tree view:");
        int level = 0;
        int itemsInLevel = 1;
        int count = 0;
        for (int i = 0; i < size; i++) {
            System.out.print(heap[i] + " ");
            count++;
            if (count == itemsInLevel) {
                System.out.println();
                itemsInLevel *= 2;
                count = 0;
            }
        }
        System.out.println();
    }
}

// ─── Demo ───
MyMinHeap heap = new MyMinHeap(10);
heap.insert(30); heap.insert(10); heap.insert(20); heap.insert(5); heap.insert(40);
heap.printArray(); // [5, 10, 20, 30, 40]
heap.printTree();
// 5
// 10 20
// 30 40
System.out.println("Min: " + heap.poll()); // 5
heap.update(0, 50); // đổi root 10 thành 50 -> chìm xuống
heap.printArray();`,
      codeLanguage: "java",
      tags: [
        "Binary Heap",
        "PriorityQueue",
        "MinHeap",
        "siftUp",
        "siftDown",
        "heapify",
        "insert",
        "poll",
      ],
      difficulty: "hard",
      source: "GeeksForGeeks",
    },

    // ───────────────────── Advanced Tree Algorithms: Morris & Reconstruct ─────────────────────
    {
      id: "ds-tree-adv-1",
      question:
        "Morris Inorder Traversal (O(1) extra space) and Construct Binary Tree from Preorder & Inorder arrays.",
      answer:
        "**Morris Traversal**: Duyệt cây nhị phân không dùng Recursion, không dùng Stack (O(1) bộ nhớ phụ) bằng cách tạo **Threaded Binary Tree**: trước khi đi sang con trái, tìm *predecessor* (node tận cùng bên phải của cây con trái) và nối con phải của predecessor vào node hiện tại. Khi quay lại lần hai, hủy nối và in node. **Construct Tree from Preorder & Inorder**: Phần tử đầu của Preorder luôn là `root`. Tìm vị trí của `root` trong Inorder mảng để chia thành Left Subtree và Right Subtree, sau đó đệ quy.",
      code: `// ─── 1. MORRIS INORDER TRAVERSAL ─── O(n) time, O(1) space!
static List<Integer> morrisInorder(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    TreeNode curr = root;

    while (curr != null) {
        if (curr.left == null) {
            result.add(curr.val); // thăm node
            curr = curr.right;    // sang phải
        } else {
            // Tìm inorder predecessor (phải nhất của nhánh trái)
            TreeNode pred = curr.left;
            while (pred.right != null && pred.right != curr) {
                pred = pred.right;
            }

            if (pred.right == null) {
                // Tạo liên kết tạm (thread)
                pred.right = curr;
                curr = curr.left; // đi tiếp sang trái
            } else {
                // Đã duyệt xong nhánh trái -> xóa thread
                pred.right = null;
                result.add(curr.val); // thăm node
                curr = curr.right;    // sang phải
            }
        }
    }
    return result;
}

// ─── 2. CONSTRUCT BINARY TREE FROM PREORDER & INORDER ─── O(n)
static Map<Integer, Integer> inMap = new HashMap<>(); // value -> index in inorder
static int preIndex = 0;

static TreeNode buildTree(int[] preorder, int[] inorder) {
    inMap.clear();
    preIndex = 0;
    for (int i = 0; i < inorder.length; i++) inMap.put(inorder[i], i);
    return splitTree(preorder, 0, inorder.length - 1);
}

static TreeNode splitTree(int[] preorder, int inStart, int inEnd) {
    if (inStart > inEnd) return null;

    int rootVal = preorder[preIndex++];
    TreeNode root = new TreeNode(rootVal);

    int inIndex = inMap.get(rootVal);

    // Xây dựng cây con trái trước (vì preorder duyệt Root -> Left -> Right)
    root.left = splitTree(preorder, inStart, inIndex - 1);
    root.right = splitTree(preorder, inIndex + 1, inEnd);

    return root;
}
// preorder = [3, 9, 20, 15, 7], inorder = [9, 3, 15, 20, 7]
// -> Cây tái lập:
//     3
//    / \\
//   9   20
//      /  \\
//     15   7`,
      codeLanguage: "java",
      tags: [
        "Morris Traversal",
        "Threaded Binary Tree",
        "Build Tree",
        "Preorder Inorder",
        "O(1) space",
        "LeetCode",
      ],
      difficulty: "hard",
      source: "LeetCode",
    },
  ],
};

