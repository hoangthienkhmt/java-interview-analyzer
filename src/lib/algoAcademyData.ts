// ============================================================
// ALGO ACADEMY — INTERACTIVE JAVA COLLECTIONS & ALGORITHMS COURSE
// Inspired by Java Collections Framework Overview & Algorithm Patterns
// Structure per module: Lesson (Theory + Big-O + Walkthrough) -> Quiz -> Practice Exercises
// ============================================================

export interface BigORow {
  operation: string;
  col1: string;
  col2: string;
  col3: string;
  col4: string;
  col5?: string;
  col6?: string;
}

export interface LessonSection {
  heading: string;
  body: string;
  bulletPoints?: string[];
  callout?: {
    type: "tip" | "warning" | "info";
    title: string;
    text: string;
  };
  codeExample?: {
    title: string;
    code: string;
    output?: string;
    walkthrough?: string;
  };
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AcademyExercise {
  id: string;
  number: number;
  title: string;
  scenario: string;
  task: string;
  expectedOutput: string;
  hint: string;
  starterCode: string;
  solutionCode: string;
  keyTakeaway: string;
}

export interface AcademyModule {
  id: string;
  chapter: number;
  title: string;
  subtitle: string;
  readTime: string;
  priority: "High Priority" | "Core Pattern" | "Essential";
  icon: string;
  color: string;
  hierarchyDiagram?: string;
  bigOTable?: {
    headers: string[];
    rows: string[][];
    notes: string[];
  };
  sections: LessonSection[];
  quiz: QuizQuestion[];
  exercises: AcademyExercise[];
}

export const ACADEMY_MODULES: AcademyModule[] = [
  // ═════════════════════════════════════════════════════════════
  // CHƯƠNG 1: COLLECTIONS OVERVIEW (TỔNG QUAN JAVA COLLECTIONS)
  // ═════════════════════════════════════════════════════════════
  {
    id: "mod-1-collections-overview",
    chapter: 1,
    title: "Collections Overview — Tổng quan Khung Tập hợp Java",
    subtitle:
      "Tại sao không dùng mảng thuần? 4 họ cấu trúc dữ liệu (List, Set, Queue, Map), phân tầng Interface - Implementation và bảng tra cứu Big-O",
    readTime: "12 phút đọc",
    priority: "High Priority",
    icon: "🏛️",
    color: "#3b82f6",
    hierarchyDiagram: `Iterable<E>  (Duyệt được bằng vòng lặp for-each)
    │
Collection<E>
    ├── List<E>   ──► Giữ thứ tự thêm vào, CHO PHÉP trùng lặp   (ArrayList, LinkedList)
    ├── Set<E>    ──► Các phần tử DUY NHẤT, cấm trùng lặp       (HashSet, LinkedHashSet, TreeSet)
    └── Queue<E>  ──► Xử lý theo hàng đợi FIFO / Độ ưu tiên     (ArrayDeque, PriorityQueue)

Map<K, V>    (Nhánh độc lập — Lưu cặp Key -> Value, KHÔNG kế thừa Collection)
    └── HashMap, LinkedHashMap, TreeMap`,
    bigOTable: {
      headers: [
        "Thao tác",
        "ArrayList",
        "LinkedList",
        "HashSet",
        "TreeSet",
        "HashMap",
        "TreeMap",
      ],
      rows: [
        [
          "Thêm vào cuối (Add end)",
          "O(1) amortized",
          "O(1)",
          "O(1) avg",
          "O(log n)",
          "O(1) avg",
          "O(log n)",
        ],
        [
          "Thêm vào đầu (Add front)",
          "O(n)",
          "O(1)",
          "n/a",
          "n/a",
          "n/a",
          "n/a",
        ],
        [
          "Lấy theo vị trí get(i)",
          "O(1)",
          "O(n)",
          "n/a",
          "n/a",
          "n/a",
          "n/a",
        ],
        [
          "Tra cứu theo Key / Value",
          "n/a",
          "n/a",
          "O(1) avg",
          "O(log n)",
          "O(1) avg",
          "O(log n)",
        ],
        [
          "Kiểm tra tồn tại (contains)",
          "O(n)",
          "O(n)",
          "O(1) avg",
          "O(log n)",
          "O(1) avg",
          "O(log n)",
        ],
        [
          "Xóa theo giá trị",
          "O(n)",
          "O(n)",
          "O(1) avg",
          "O(log n)",
          "O(1) avg",
          "O(log n)",
        ],
        [
          "Thứ tự duyệt",
          "Thứ tự chèn",
          "Thứ tự chèn",
          "Không thứ tự",
          "Tăng dần",
          "Không thứ tự",
          "Tăng dần theo Key",
        ],
      ],
      notes: [
        "ArrayList.get(i) là cấu trúc DUY NHẤT truy cập vị trí trong O(1). Đừng bao giờ gọi LinkedList.get(i) bên trong vòng lặp for vì mỗi lần gọi phải dò từ đầu dây xích -> biến vòng lặp thành O(n²).",
        "ArrayList.add(0, item) tốn O(n) vì phải dịch toàn bộ phần tử sang phải 1 ô. Nếu cần thêm/xóa ở cả 2 đầu, hãy dùng ArrayDeque.",
        "HashSet và HashMap cho tốc độ tra cứu trung bình O(1) — vũ khí số 1 để khử vòng lặp lồng nhau O(n²) xuống O(n).",
        "TreeSet và TreeMap tốn O(log n) cho mọi thao tác nhưng đổi lại dữ liệu luôn tự động sắp xếp tăng dần.",
      ],
    },
    sections: [
      {
        heading: "1. Tại sao phải cần Collections Framework thay vì Mảng (Array)?",
        body: "Trước khi Java Collections Framework ra đời, lập trình viên phải tự xoay xở với mảng tĩnh (`String[]`). Hãy thử tưởng tượng bài toán **Giỏ hàng (Shopping Cart)**: khách hàng thêm món mới khi lướt web, xóa món khi đổi ý, kiểm tra mã giảm giá đã dùng chưa, và tính tổng tiền lúc thanh toán. Mảng thuần có 3 điểm yếu chí mạng:",
        bulletPoints: [
          "Kích thước cố định cứng nhắc: Khai báo `new String[10]`, đến món thứ 11 bạn phải tự cấp phát mảng mới lớn hơn và tự chép dữ liệu sang.",
          "Thiếu hàm tiện ích chuẩn: Muốn xóa phần tử ở giữa, kiểm tra tồn tại (`contains`), hay khử trùng lặp đều phải tự viết vòng lặp thủ công.",
          "Mỗi người tự viết một kiểu: Gây khó hiểu khi đọc code chung trong dự án lớn.",
        ],
        callout: {
          type: "info",
          title: "Giá trị cốt lõi của Collections Framework",
          text: "Cung cấp sẵn các cấu trúc tự co giãn bộ nhớ và thống nhất chung bộ Interface chuẩn (List, Set, Queue, Map). Học một lần, dùng nhất quán ở mọi nơi!",
        },
      },
      {
        heading: "2. Bốn họ cấu trúc dữ liệu trả lời 4 câu hỏi khác nhau",
        body: "Đọc kỹ đề bài thuật toán sẽ chỉ thẳng cho bạn biết cần chọn họ nào trước cả khi chọn class cụ thể:",
        bulletPoints: [
          "List (Danh sách): 'Khách hàng đã thêm những món gì và theo thứ tự nào?' — Giữ nguyên thứ tự thêm vào và cho phép trùng lặp (VD: mua 2 cuốn Notebook).",
          "Set (Tập hợp): 'Tôi đã gặp phần tử này trước đây chưa?' — Tự động từ chối phần tử trùng lặp (VD: danh sách email đăng ký nhận tin, mã coupon đã áp dụng).",
          "Queue (Hàng đợi): 'Phần tử nào cần được xử lý tiếp theo?' — Xếp hàng xử lý theo thứ tự đến trước phục vụ trước (FIFO) hoặc theo độ ưu tiên (PriorityQueue).",
          "Map (Ánh xạ Key -> Value): 'Cho biết mã định danh (Key), giá trị gắn với nó là gì?' — Tra cứu tức thì O(1) mà không cần viết vòng lặp dò tìm (VD: Mã sản phẩm -> Giá tiền).",
        ],
        codeExample: {
          title: "So sánh trực quan 4 họ trong cùng 1 chương trình",
          code: `import java.util.*;

public class FourFamiliesDemo {
    public static void main(String[] args) {
        // 1. LIST: Giữ thứ tự & cho phép mua trùng 2 cuốn Notebook
        List<String> cart = new ArrayList<>();
        cart.add("Notebook");
        cart.add("Pen");
        cart.add("Notebook");
        System.out.println("List (Cart): " + cart);

        // 2. SET: Tự động loại bỏ mã giảm giá bị nhập trùng
        Set<String> coupons = new HashSet<>();
        coupons.add("WELCOME10");
        coupons.add("WELCOME10"); // Lệnh này bị bỏ qua (no-op)
        System.out.println("Set (Coupons): " + coupons);

        // 3. QUEUE: Đơn hàng nào đến trước được xử lý trước (FIFO)
        Queue<String> orderQueue = new ArrayDeque<>();
        orderQueue.offer("Order-1001");
        orderQueue.offer("Order-1002");
        System.out.println("Queue next up: " + orderQueue.peek());

        // 4. MAP: Tra cứu giá tiền từ tên sản phẩm trong O(1)
        Map<String, Double> priceCatalog = new HashMap<>();
        priceCatalog.put("Notebook", 4.99);
        priceCatalog.put("Pen", 1.50);
        System.out.println("Map lookup Notebook: $" + priceCatalog.get("Notebook"));
    }
}`,
          output: `List (Cart): [Notebook, Pen, Notebook]
Set (Coupons): [WELCOME10]
Queue next up: Order-1001
Map lookup Notebook: $4.99`,
          walkthrough:
            "Quan sát từng dòng kết quả: List giữ cả 2 chữ 'Notebook'. Set chỉ giữ đúng 1 mã 'WELCOME10'. Queue trả về 'Order-1001' ở đầu hàng đợi. Map trả ngay giá 4.99 mà không cần vòng lặp.",
        },
      },
      {
        heading: "3. Tư duy 2 tầng: Lập trình hướng Interface (Program to an Interface)",
        body: "Collections Framework tách rõ 2 tầng: **Interface** (quy định bạn làm được gì: `add`, `get`, `size`, `contains`) và **Implementation** (quy định dữ liệu lưu trữ thế nào bên dưới: mảng động, danh sách liên kết, bảng băm hay cây đỏ-đen).",
        callout: {
          type: "tip",
          title: "Thói quen chuẩn Senior Java",
          text: "Luôn khai báo kiểu biến và tham số hàm bằng Interface thay vì class cụ thể: viết `List<String> items = new ArrayList<>();` và `void printCart(List<String> cart)` thay vì ép cứng `ArrayList<String>`. Sau này muốn đổi sang `LinkedList` không phải sửa các hàm bên dưới!",
        },
        codeExample: {
          title: "Kết hợp List + Set + Map trong luồng Thanh toán thực tế",
          code: `import java.util.*;

public class CheckoutWorkflow {
    // Tham số nhận Interface List & Map thay vì class cứng
    public static double calculateSubtotal(List<String> cart, Map<String, Double> catalog) {
        double total = 0.0;
        // Duyệt for-each hoạt động vì List kế thừa Iterable
        for (String item : cart) {
            total += catalog.getOrDefault(item, 0.0); // O(1) lookup trên Map
        }
        return total;
    }

    public static void main(String[] args) {
        List<String> cart = List.of("Notebook", "Pen", "Notebook");
        Map<String, Double> catalog = Map.of("Notebook", 5.0, "Pen", 2.0);
        Set<String> uniqueItems = new HashSet<>(cart); // Đếm số mặt hàng khác nhau

        System.out.println("Tổng số món: " + cart.size());
        System.out.println("Số mặt hàng phân biệt: " + uniqueItems.size());
        System.out.println("Tạm tính: $" + calculateSubtotal(cart, catalog));
    }
}`,
          output: `Tổng số món: 3
Số mặt hàng phân biệt: 2
Tạm tính: $12.0`,
        },
      },
    ],
    quiz: [
      {
        id: "m1-q1",
        question:
          "Tại sao interface Map<K, V> KHÔNG kế thừa từ Collection<E>?",
        options: [
          "Vì Map cũ hơn Collection từ thời Java 1.0",
          "Vì Collection quản lý từng phần tử đơn lẻ (single element), còn Map quản lý các cặp khóa - giá trị (key-value pairs) với hợp đồng hàm put(k,v) / get(k) khác biệt",
          "Vì Map không thể duyệt được bằng bất kỳ cách nào",
          "Vì Map chỉ lưu được kiểu nguyên thủy (int, double)",
        ],
        correctIndex: 1,
        explanation:
          "Collection<E> biểu diễn tập hợp các phần tử đơn lẻ E (add(E)), trong khi Map<K, V> ánh xạ khóa K sang giá trị V (put(K, V), get(K)). Vì vậy Map nằm ở một nhánh phân cấp độc lập.",
      },
      {
        id: "m1-q2",
        question:
          "Bạn cần lưu danh sách mã voucher đã áp dụng cho 1 đơn hàng để đảm bảo khách KHÔNG thể nhập trùng 1 mã hai lần, và cần kiểm tra mã đã dùng trong O(1). Bạn chọn gì?",
        options: [
          "List<String> vouchers = new ArrayList<>();",
          "Queue<String> vouchers = new ArrayDeque<>();",
          "Set<String> vouchers = new HashSet<>();",
          "List<String> vouchers = new LinkedList<>();",
        ],
        correctIndex: 2,
        explanation:
          "Set tự động cấm phần tử trùng lặp, và HashSet cho thời gian thêm + kiểm tra tồn tại (contains) trung bình O(1).",
      },
      {
        id: "m1-q3",
        question:
          "Đoạn code nào dưới đây gây ra thảm họa hiệu năng O(n²) ngầm định?",
        options: [
          "Duyệt ArrayList bằng vòng lặp for (int i = 0; i < list.size(); i++) list.get(i)",
          "Duyệt LinkedList bằng vòng lặp for (int i = 0; i < list.size(); i++) list.get(i)",
          "Duyệt LinkedList bằng vòng lặp for-each: for (String s : list)",
          "Tra cứu phần tử trong HashMap bằng map.get(key) trong vòng lặp n lần",
        ],
        correctIndex: 1,
        explanation:
          "Mỗi lần gọi LinkedList.get(i) phải dò dọc theo dây liên kết mất O(n). Gọi n lần trong vòng for khiến tổng thời gian thành O(n²). Nếu dùng for-each (Iterator), thời gian chỉ là O(n).",
      },
      {
        id: "m1-q4",
        question:
          "Khi nào bạn nên chấp nhận chi phí O(log n) của TreeMap / TreeSet thay vì O(1) trung bình của HashMap / HashSet?",
        options: [
          "Khi dữ liệu có kích thước rất lớn",
          "Khi bạn cần các phần tử / khóa luôn được duyệt theo thứ tự sắp xếp tăng dần (hoặc cần tìm phần tử lớn nhất/nhỏ nhất gần X nhất như floor/ceiling)",
          "Khi cần cho phép lưu các phần tử trùng lặp",
          "Khi chỉ cần truy cập theo chỉ số index 0, 1, 2",
        ],
        correctIndex: 1,
        explanation:
          "TreeSet / TreeMap cài đặt bằng cây tìm kiếm nhị phân tự cân bằng (Red-Black Tree), giữ cho các phần tử luôn có thứ tự tăng dần với chi phí O(log n).",
      },
    ],
    exercises: [
      {
        id: "m1-ex1",
        number: 1,
        title: "Exercise 1: Khử trùng lặp & Giữ nguyên thứ tự xuất hiện",
        scenario:
          "Hệ thống ghi nhận lịch sử từ khóa tìm kiếm của người dùng: [\"java\", \"spring\", \"java\", \"docker\", \"spring\", \"sql\"].",
        task: "Viết hàm `uniqueSearchHistory(List<String> rawSearches)` trả về `List<String>` chỉ giữ lại các từ khóa DUY NHẤT nhưng vẫn bảo toàn đúng thứ tự người dùng đã gõ lần đầu.",
        expectedOutput: "[java, spring, docker, sql]",
        hint: "HashSet làm mất thứ tự chèn, TreeSet sắp xếp theo bảng chữ cái, còn `LinkedHashSet` vừa khử trùng O(1) vừa giữ nguyên thứ tự chèn!",
        starterCode: `import java.util.*;

public class Exercise1 {
    public static List<String> uniqueSearchHistory(List<String> rawSearches) {
        // Viết code của bạn ở đây (chỉ cần 1-2 dòng với Collection phù hợp!)
        return new ArrayList<>();
    }
}`,
        solutionCode: `import java.util.*;

public class Exercise1 {
    public static List<String> uniqueSearchHistory(List<String> rawSearches) {
        Set<String> uniqueOrdered = new LinkedHashSet<>(rawSearches);
        return new ArrayList<>(uniqueOrdered);
    }
}`,
        keyTakeaway:
          "Hiểu rõ biến thể trong cùng họ Set (`HashSet` vs `LinkedHashSet` vs `TreeSet`) giúp giải quyết bài toán chỉ bằng 2 dòng code chuẩn O(n).",
      },
      {
        id: "m1-ex2",
        number: 2,
        title: "Exercise 2: Tối ưu hóa tra cứu Bảng giá từ O(n*m) xuống O(n+m)",
        scenario:
          "Bạn có danh sách `m` sản phẩm trong kho (mỗi sản phẩm có mã SKU và giá) và giỏ hàng `n` mã SKU khách mua.",
        task: "Thay vì dùng 2 vòng lặp lồng nhau dò giá từng món, hãy chuyển danh mục sang `Map<String, Integer>` để tính tổng hóa đơn trong thời gian tuyến tính.",
        expectedOutput: "Tổng tiền = 250",
        hint: "Đưa toàn bộ cặp (sku, price) vào `HashMap<String, Integer>`, sau đó duyệt `cart` và cộng `priceMap.getOrDefault(sku, 0)`.",
        starterCode: `import java.util.*;

public class Exercise2 {
    public static int checkoutTotal(String[] skus, int[] prices, List<String> cart) {
        // 1. Tạo Map ánh xạ sku -> price
        // 2. Duyệt cart và cộng tổng tiền
        return 0;
    }
}`,
        solutionCode: `import java.util.*;

public class Exercise2 {
    public static int checkoutTotal(String[] skus, int[] prices, List<String> cart) {
        Map<String, Integer> catalog = new HashMap<>();
        for (int i = 0; i < skus.length; i++) {
            catalog.put(skus[i], prices[i]);
        }

        int total = 0;
        for (String item : cart) {
            total += catalog.getOrDefault(item, 0);
        }
        return total;
    }
}`,
        keyTakeaway:
          "Bất cứ khi nào bạn thấy mình viết vòng lặp 'dò danh sách để tìm phần tử có ID == X', hãy thay bằng `HashMap`!",
      },
      {
        id: "m1-ex3",
        number: 3,
        title: "Exercise 3: Sửa lỗi hiệu năng O(n²) khi thao tác hai đầu",
        scenario:
          "Một đồng nghiệp dùng `ArrayList.add(0, log)` để chèn N dòng log mới nhất lên đầu danh sách, khiến server bị treo khi N = 200.000.",
        task: "Viết hàm `buildRecentLogs(String[] incomingLogs)` dùng `Deque<String>` (`ArrayDeque`) để thêm mỗi dòng log mới vào đầu hàng đợi trong O(1).",
        expectedOutput: "[Log-3, Log-2, Log-1]",
        hint: "Khởi tạo `Deque<String> deque = new ArrayDeque<>()` và gọi `deque.addFirst(log)`.",
        starterCode: `import java.util.*;

public class Exercise3 {
    public static Deque<String> buildRecentLogs(String[] incomingLogs) {
        // Dùng ArrayDeque để chèn đầu trong O(1)
        return new ArrayDeque<>();
    }
}`,
        solutionCode: `import java.util.*;

public class Exercise3 {
    public static Deque<String> buildRecentLogs(String[] incomingLogs) {
        Deque<String> deque = new ArrayDeque<>();
        for (String log : incomingLogs) {
            deque.addFirst(log); // O(1) amortized bằng mảng vòng (circular buffer)
        }
        return deque;
    }
}`,
        keyTakeaway:
          "`ArrayDeque` dùng mảng vòng (ring buffer) nên `addFirst`, `addLast`, `pollFirst`, `pollLast` đều đạt O(1) mà tốn ít RAM hơn `LinkedList`.",
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════
  // CHƯƠNG 2: LIST & TWO POINTERS / SLIDING WINDOW
  // ═════════════════════════════════════════════════════════════
  {
    id: "mod-2-list-two-pointers",
    chapter: 2,
    title: "List (ArrayList) & Tư duy Two Pointers / Sliding Window",
    subtitle:
      "Tận dụng truy cập chỉ số O(1) của mảng và ArrayList để giải các bài toán mảng con & hai con trỏ",
    readTime: "15 phút đọc",
    priority: "Core Pattern",
    icon: "👉",
    color: "#06b6d4",
    sections: [
      {
        heading: "1. Vì sao ArrayList là nền tảng của Two Pointers & Sliding Window?",
        body: "Nhờ bộ nhớ liên tiếp (contiguous array), `arr[i]` và `list.get(i)` chỉ tốn đúng **O(1)**. Điều này cho phép ta đặt 2 chỉ số `left` và `right` nhảy tự do trên dãy mà không tốn chi phí dò tìm.",
        bulletPoints: [
          "Two Pointers ngược chiều (`left = 0`, `right = n - 1`): Dùng cho kiểm tra đối xứng (Palindrome), đảo mảng, hoặc tìm cặp số trên mảng đã sắp xếp (Two Sum II, 3Sum).",
          "Two Pointers cùng chiều (`slow`, `fast`): Dùng để lọc phần tử tại chỗ (Remove Duplicates, Move Zeroes) trong O(1) bộ nhớ phụ.",
          "Sliding Window (`[left..right]`): Mở rộng `right` để thu nạp phần tử, thu hẹp `left` khi cửa sổ vi phạm điều kiện.",
        ],
        codeExample: {
          title: "Mẫu chuẩn: Dồn toàn bộ số 0 về cuối mảng (Two Pointers cùng chiều)",
          code: `import java.util.*;

public class MoveZeroesDemo {
    public static void moveZeroes(int[] nums) {
        int insertPos = 0; // Con trỏ chậm đánh dấu vị trí ghi số khác 0
        for (int fast = 0; fast < nums.length; fast++) {
            if (nums[fast] != 0) {
                int temp = nums[insertPos];
                nums[insertPos] = nums[fast];
                nums[fast] = temp;
                insertPos++;
            }
        }
    }
}`,
          output: `Input:  [0, 1, 0, 3, 12]
Output: [1, 3, 12, 0, 0]`,
          walkthrough:
            "Con trỏ `fast` quét tìm số khác 0; mỗi lần tìm thấy sẽ đổi chỗ về vị trí `insertPos` và nhích `insertPos` lên 1. Toàn bộ chạy trong O(n) time, O(1) space.",
        },
      },
      {
        heading: "2. Khung xương vạn năng cho Sliding Window",
        body: "Hầu hết người mới học bị rối khi viết vòng lặp cửa sổ trượt. Hãy ghi nhớ đúng 1 khung code 4 bước sau:",
        codeExample: {
          title: "Template Sliding Window co giãn (Tìm mảng con ngắn nhất có tổng >= S)",
          code: `public int minSubArrayLen(int target, int[] nums) {
    int left = 0, windowSum = 0;
    int minLen = Integer.MAX_VALUE;

    for (int right = 0; right < nums.length; right++) {
        // Bước 1: Thêm nums[right] vào cửa sổ
        windowSum += nums[right];

        // Bước 2: Chừng nào cửa sổ thỏa điều kiện -> cập nhật kết quả & thu hẹp left
        while (windowSum >= target) {
            minLen = Math.min(minLen, right - left + 1);
            windowSum -= nums[left];
            left++;
        }
    }
    return minLen == Integer.MAX_VALUE ? 0 : minLen;
}`,
          walkthrough:
            "Mặc dù có vòng `while` nằm trong vòng `for`, biến `left` chỉ tăng tối đa `n` lần trong suốt chương trình -> tổng số phép tính là 2n = O(n), KHÔNG phải O(n²)!",
        },
      },
    ],
    quiz: [
      {
        id: "m2-q1",
        question:
          "Độ phức tạp thời gian của thuật toán Sliding Window có vòng while (left++) nằm bên trong vòng for (right++) là bao nhiêu?",
        options: ["O(n²)", "O(n log n)", "O(n)", "O(1)"],
        correctIndex: 2,
        explanation:
          "Mỗi phần tử chỉ được thêm vào cửa sổ tối đa 1 lần (khi right đi qua) và bị loại khỏi cửa sổ tối đa 1 lần (khi left đi qua). Tổng thao tác tối đa là 2n -> O(n).",
      },
      {
        id: "m2-q2",
        question:
          "Khi xóa phần tử trong lúc đang duyệt ArrayList, cách nào sau đây AN TOÀN và KHÔNG ném lỗi ConcurrentModificationException?",
        options: [
          "for (Integer x : list) { if (x < 0) list.remove(x); }",
          "list.removeIf(x -> x < 0); hoặc dùng Iterator.remove()",
          "Xóa trực tiếp bằng list.remove(i) và luôn tăng i++",
          "Không thể xóa phần tử khỏi ArrayList",
        ],
        correctIndex: 1,
        explanation:
          "Duyệt for-each mà gọi list.remove() trực tiếp sẽ ném ConcurrentModificationException. Dùng list.removeIf(...) (Java 8+) vừa gọn vừa đạt O(n).",
      },
    ],
    exercises: [
      {
        id: "m2-ex1",
        number: 1,
        title: "Exercise 1: Two Sum II trên danh sách đã sắp xếp",
        scenario:
          "Cho `List<Integer> numbers` ĐÃ SẮP XẾP TĂNG DẦN và số `target`. Tìm vị trí 2 số (0-indexed) có tổng bằng `target` mà chỉ dùng O(1) bộ nhớ (không dùng HashMap).",
        task: "Sử dụng 2 con trỏ `left = 0` và `right = numbers.size() - 1`.",
        expectedOutput: "numbers = [2, 7, 11, 15], target = 9 -> [0, 1]",
        hint: "Nếu sum < target thì cần tổng lớn hơn -> tăng left++. Nếu sum > target thì giảm right--.",
        starterCode: `import java.util.*;

public class TwoSumSorted {
    public static int[] twoSum(List<Integer> numbers, int target) {
        // Dùng left và right
        return new int[]{-1, -1};
    }
}`,
        solutionCode: `import java.util.*;

public class TwoSumSorted {
    public static int[] twoSum(List<Integer> numbers, int target) {
        int left = 0, right = numbers.size() - 1;
        while (left < right) {
            int sum = numbers.get(left) + numbers.get(right);
            if (sum == target) return new int[]{left, right};
            if (sum < target) left++;
            else right--;
        }
        return new int[]{-1, -1};
    }
}`,
        keyTakeaway:
          "Khi mảng/danh sách đã sắp xếp, Two Pointers đạt O(n) time và O(1) space — tối ưu hơn cả HashMap về mặt bộ nhớ!",
      },
      {
        id: "m2-ex2",
        number: 2,
        title: "Exercise 2: Tổng lớn nhất của cửa sổ kích thước K",
        scenario:
          "Cho mảng doanh thu theo ngày `revenues` và số ngày `k`. Tìm tổng doanh thu lớn nhất của `k` ngày liên tiếp.",
        task: "Dùng Sliding Window cố định kích thước `k`: cộng phần tử mới `revenues[i]`, trừ phần tử cũ `revenues[i - k]`.",
        expectedOutput: "revenues = [2, 1, 5, 1, 3, 2], k = 3 -> 9 (cửa sổ [5, 1, 3])",
        hint: "Tính tổng k phần tử đầu tiên trước, sau đó trượt cửa sổ từ i = k đến n - 1.",
        starterCode: `public class MaxWindowSum {
    public static int maxSumSubarrayOfSizeK(int[] revenues, int k) {
        // Viết Sliding Window kích thước cố định k
        return 0;
    }
}`,
        solutionCode: `public class MaxWindowSum {
    public static int maxSumSubarrayOfSizeK(int[] revenues, int k) {
        int windowSum = 0;
        for (int i = 0; i < k; i++) {
            windowSum += revenues[i];
        }
        int maxSum = windowSum;
        for (int i = k; i < revenues.length; i++) {
            windowSum += revenues[i] - revenues[i - k];
            maxSum = Math.max(maxSum, windowSum);
        }
        return maxSum;
    }
}`,
        keyTakeaway:
          "Thay vì tính lại tổng K phần tử mỗi lần tốn O(n*k), kỹ thuật cộng đuôi - trừ đầu giúp giảm xuống O(n).",
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════
  // CHƯƠNG 3: SET & MAP — BẢNG BĂM & ĐẾM TẦN SUẤT / PREFIX SUM
  // ═════════════════════════════════════════════════════════════
  {
    id: "mod-3-set-map-hashing",
    chapter: 3,
    title: "HashSet & HashMap — Vũ khí giảm O(n²) xuống O(n)",
    subtitle:
      "Các phép toán tập hợp, mẫu Đếm tần suất (Frequency Map), Gom nhóm (Grouping) và Prefix Sum + HashMap",
    readTime: "15 phút đọc",
    priority: "High Priority",
    icon: "🗂️",
    color: "#8b5cf6",
    sections: [
      {
        heading: "1. 3 Mẫu HashMap xuất hiện trong 70% đề phỏng vấn Java",
        body: "Chỉ cần thành thạo 3 Idiom hiện đại của Java 8+ trên `Map` dưới đây, code thuật toán của bạn sẽ ngắn đi một nửa:",
        bulletPoints: [
          "Mẫu 1 — Đếm tần suất: `freq.merge(x, 1, Integer::sum)` hoặc `freq.put(x, freq.getOrDefault(x, 0) + 1)`.",
          "Mẫu 2 — Gom nhóm (Multi-map): `groups.computeIfAbsent(key, k -> new ArrayList<>()).add(item)` (cực mạnh cho bài Group Anagrams hoặc xây dựng Danh sách kề đồ thị!).",
          "Mẫu 3 — Lưu vị trí / Prefix Sum đã gặp: Lưu `(prefixSum -> count/firstIndex)` để tìm mảng con có tổng bằng K trong O(n).",
        ],
        codeExample: {
          title: "Ba Idiom vàng của HashMap trong Java 8+",
          code: `import java.util.*;

public class HashMapIdioms {
    public static void main(String[] args) {
        String[] words = {"eat", "tea", "tan", "ate", "nat", "bat"};

        // Gom nhóm các từ là Anagram của nhau chỉ với computeIfAbsent!
        Map<String, List<String>> anagramGroups = new HashMap<>();
        for (String w : words) {
            char[] chars = w.toCharArray();
            Arrays.sort(chars);
            String sortedKey = new String(chars);

            anagramGroups.computeIfAbsent(sortedKey, k -> new ArrayList<>()).add(w);
        }

        System.out.println(anagramGroups.values());
    }
}`,
          output: `[[eat, tea, ate], [bat], [tan, nat]]`,
        },
      },
      {
        heading: "2. Phép toán Tập hợp với HashSet (Giao, Hợp, Hiệu)",
        body: "`Set` hỗ trợ sẵn các phép toán tập hợp toán học thông qua Bulk Operations:",
        bulletPoints: [
          "Hợp (Union): `setA.addAll(setB)`",
          "Giao (Intersection — tìm phần tử chung): `setA.retainAll(setB)`",
          "Hiệu (Difference — có trong A nhưng không có trong B): `setA.removeAll(setB)`",
        ],
        callout: {
          type: "warning",
          title: "Cảnh báo hợp đồng equals() & hashCode()",
          text: "Nếu dùng Object tự định nghĩa (VD: `class Point { int x, y; }`) làm khóa trong HashSet / HashMap, bạn BẮT BUỘC phải override cả `equals()` và `hashCode()` (hoặc dùng `record Point(int x, int y) {}` từ Java 16+ tự sinh sẵn!).",
        },
      },
    ],
    quiz: [
      {
        id: "m3-q1",
        question:
          "Hàm nào trong Java 8+ giúp tự động khởi tạo ArrayList mới nếu key chưa tồn tại trong Map rồi thêm phần tử vào chỉ trong 1 dòng?",
        options: [
          "map.getOrDefault(key, new ArrayList<>()).add(val) (Lưu ý: cách này KHÔNG tự put list mới vào map!)",
          "map.computeIfAbsent(key, k -> new ArrayList<>()).add(val)",
          "map.putIfAbsent(key, val)",
          "map.replace(key, val)",
        ],
        correctIndex: 1,
        explanation:
          "Cực kỳ nhiều ứng viên mắc bẫy câu A: getOrDefault trả về list mới nhưng KHÔNG lưu list đó vào map! Còn computeIfAbsent sẽ tạo list mới, put vào map rồi trả về chính list đó để gọi .add(val).",
      },
      {
        id: "m3-q2",
        question:
          "Nếu dùng Java 17+, cách nhanh nhất và an toàn nhất để tạo một khóa tọa độ (row, col) bất biến dùng cho HashSet / HashMap là gì?",
        options: [
          "Tạo class thường không cần override hashCode",
          "Dùng mảng int[]{row, col} làm key trực tiếp trong HashSet",
          "Dùng `record Coord(int r, int c) {}` (tự động cài đặt chuẩn equals, hashCode và bất biến)",
          "Dùng StringBuilder làm key",
        ],
        correctIndex: 2,
        explanation:
          "Mảng `int[]` không override equals/hashCode theo nội dung (nó so sánh địa chỉ bộ nhớ!). Trong khi đó `record` tự sinh chuẩn equals() và hashCode() theo các trường dữ liệu.",
      },
    ],
    exercises: [
      {
        id: "m3-ex1",
        number: 1,
        title: "Exercise 1: Tìm phần tử chung của 2 danh sách (Intersection)",
        scenario:
          "Cho 2 danh sách mã khách hàng `listA` và `listB`. Hãy tìm tập hợp các khách hàng xuất hiện ở CẢ HAI danh sách.",
        task: "Sử dụng `HashSet` để tìm giao (intersection) trong thời gian O(n + m).",
        expectedOutput: "A = [1, 2, 2, 3], B = [2, 3, 4] -> [2, 3]",
        hint: "Tạo `Set<Integer> setA = new HashSet<>(listA)`, rồi dùng `setA.retainAll(new HashSet<>(listB))` hoặc kiểm tra `setA.contains(x)`.",
        starterCode: `import java.util.*;

public class SetIntersection {
    public static Set<Integer> intersection(List<Integer> listA, List<Integer> listB) {
        // Tìm giao của hai danh sách trong O(n + m)
        return new HashSet<>();
    }
}`,
        solutionCode: `import java.util.*;

public class SetIntersection {
    public static Set<Integer> intersection(List<Integer> listA, List<Integer> listB) {
        Set<Integer> setA = new HashSet<>(listA);
        Set<Integer> result = new HashSet<>();
        for (Integer x : listB) {
            if (setA.contains(x)) {
                result.add(x);
            }
        }
        return result;
    }
}`,
        keyTakeaway:
          "Duyệt `listB` và kiểm tra `setA.contains(x)` tránh phải tạo thêm Set trung gian và đạt chuẩn O(n + m).",
      },
      {
        id: "m3-ex2",
        number: 2,
        title: "Exercise 2: Ký tự đầu tiên không lặp lại (First Unique Character)",
        scenario:
          "Cho chuỗi `s` (ví dụ `\"leetcode\"`). Tìm vị trí (index) của ký tự đầu tiên chỉ xuất hiện đúng 1 lần, nếu không có trả về `-1`.",
        task: "Quét lần 1 đếm tần suất, quét lần 2 trả về index đầu tiên có count == 1.",
        expectedOutput: 's = "loveleetcode" -> 2 (ký tự \'v\')',
        hint: "Dùng `Map<Character, Integer>` hoặc mảng `int[26]` nếu chỉ gồm chữ thường.",
        starterCode: `import java.util.*;

public class FirstUnique {
    public static int firstUniqChar(String s) {
        // Đếm tần suất và tìm vị trí đầu tiên có tần suất = 1
        return -1;
    }
}`,
        solutionCode: `public class FirstUnique {
    public static int firstUniqChar(String s) {
        int[] freq = new int[26];
        for (int i = 0; i < s.length(); i++) {
            freq[s.charAt(i) - 'a']++;
        }
        for (int i = 0; i < s.length(); i++) {
            if (freq[s.charAt(i) - 'a'] == 1) {
                return i;
            }
        }
        return -1;
    }
}`,
        keyTakeaway:
          "Khi tập khóa chỉ là 26 chữ cái thường `'a'..'z'`, mảng `int[26]` chính là một bảng băm hoàn hảo nhanh gấp nhiều lần `HashMap<Character, Integer>`!",
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════
  // CHƯƠNG 4: QUEUE, DEQUE & PRIORITYQUEUE (STACK, BFS & TOP-K)
  // ═════════════════════════════════════════════════════════════
  {
    id: "mod-4-queue-deque-heap",
    chapter: 4,
    title: "ArrayDeque & PriorityQueue — Stack, BFS & Bài toán Top-K",
    subtitle:
      "Tại sao bỏ class Stack cũ? Cách dùng ArrayDeque làm cả Stack lẫn Queue, và PriorityQueue (Heap) cho Top-K",
    readTime: "14 phút đọc",
    priority: "Core Pattern",
    icon: "⚡",
    color: "#f59e0b",
    sections: [
      {
        heading: "1. ArrayDeque: Một class cân cả Stack (LIFO) và Queue (FIFO)",
        body: "Trong tài liệu chính thức của JDK, Java khuyên **KHÔNG dùng `java.util.Stack`** vì nó kế thừa `Vector` và khóa `synchronized` không cần thiết trên mọi thao tác. Thay vào đó, `Deque<E> = new ArrayDeque<>()` đảm nhiệm hoàn hảo cả 2 vai trò:",
        bulletPoints: [
          "Dùng làm Stack (Vào sau ra trước - LIFO): `push(x)`, `pop()`, `peek()`.",
          "Dùng làm Queue (Vào trước ra trước - FIFO cho thuật toán BFS): `offer(x)`, `poll()`, `peek()`.",
          "Dùng làm Monotonic Deque (2 đầu): `offerFirst`, `offerLast`, `pollFirst`, `pollLast`.",
        ],
      },
      {
        heading: "2. PriorityQueue (Binary Heap) & Quy tắc ngược trực giác cho Top-K",
        body: "Mặc định `new PriorityQueue<Integer>()` trong Java là **Min-Heap** (phần tử NHỎ NHẤT luôn nổi lên đỉnh `peek()`).",
        callout: {
          type: "tip",
          title: "Mẹo nhớ Top-K cực dễ",
          text: "Muốn tìm K phần tử LỚN NHẤT -> dùng MIN-HEAP kích thước K! Tại sao? Vì thằng nhỏ nhất trong nhóm K thằng lớn nhất sẽ nằm ở đỉnh Heap làm 'người gác cổng': bất kỳ ai mới đến mà lớn hơn người gác cổng thì đuổi người gác cổng ra (`poll()`) và vào thay (`offer()`). Độ phức tạp chỉ O(n log K) thay vì sort toàn bộ O(n log n)!",
        },
        codeExample: {
          title: "Tìm K số lớn nhất bằng Min-Heap (PriorityQueue)",
          code: `import java.util.*;

public class TopKDemo {
    public static int findKthLargest(int[] nums, int k) {
        // Min-Heap giữ đúng k phần tử lớn nhất đã gặp
        PriorityQueue<Integer> minHeap = new PriorityQueue<>(k);
        for (int num : nums) {
            minHeap.offer(num);
            if (minHeap.size() > k) {
                minHeap.poll(); // Loại bỏ phần tử nhỏ nhất
            }
        }
        return minHeap.peek(); // Đỉnh Min-Heap chính là phần tử lớn thứ K!
    }
}`,
          walkthrough:
            "Với nums = [3, 2, 1, 5, 6, 4] và k = 2: Sau khi duyệt hết, minHeap chỉ giữ [5, 6]. Đỉnh minHeap.peek() là 5 (lớn thứ 2)!",
        },
      },
    ],
    quiz: [
      {
        id: "m4-q1",
        question:
          "Mặc định `new PriorityQueue<Integer>()` trong Java lấy phần tử nào ra trước khi gọi `poll()`?",
        options: [
          "Phần tử được thêm vào đầu tiên (FIFO)",
          "Phần tử lớn nhất (Max-Heap)",
          "Phần tử nhỏ nhất theo thứ tự tự nhiên (Min-Heap)",
          "Phần tử ngẫu nhiên",
        ],
        correctIndex: 2,
        explanation:
          "Mặc định PriorityQueue trong Java là Min-Heap. Để tạo Max-Heap, truyền `Collections.reverseOrder()` hoặc `(a, b) -> Integer.compare(b, a)`.",
      },
      {
        id: "m4-q2",
        question:
          "Tại sao khi so sánh 2 số nguyên trong Comparator, nên viết `Integer.compare(a, b)` thay vì `a - b`?",
        options: [
          "Vì a - b không biên dịch được trong Java",
          "Vì a - b có thể bị tràn số nguyên (Integer Overflow) khi a âm rất nhỏ (VD: Integer.MIN_VALUE) và b dương",
          "Vì Integer.compare chạy trong O(1) còn a - b chạy trong O(n)",
          "Hai cách hoàn toàn giống hệt nhau trong mọi trường hợp",
        ],
        correctIndex: 1,
        explanation:
          "Ví dụ a = -2_000_000_000 và b = 1_000_000_000: a < b nhưng `a - b` bị tràn số thành số dương (+1_294_967_296), làm đảo lộn kết quả sắp xếp! `Integer.compare(a, b)` an toàn tuyệt đối.",
      },
    ],
    exercises: [
      {
        id: "m4-ex1",
        number: 1,
        title: "Exercise 1: Phần tử lớn hơn tiếp theo (Next Greater Element - Monotonic Stack)",
        scenario:
          "Cho mảng `nums`. Với mỗi phần tử `nums[i]`, tìm phần tử đầu tiên bên phải lớn hơn nó (nếu không có ghi `-1`).",
        task: "Dùng `ArrayDeque<Integer>` lưu các chỉ số (index) đang chờ tìm số lớn hơn.",
        expectedOutput: "nums = [2, 1, 2, 4, 3] -> [4, 2, 4, -1, -1]",
        hint: "Khi `nums[i] > nums[stack.peek()]`, pop chỉ số đó ra và gán đáp án của nó bằng `nums[i]`.",
        starterCode: `import java.util.*;

public class NextGreater {
    public static int[] nextGreaterElements(int[] nums) {
        int[] res = new int[nums.length];
        Arrays.fill(res, -1);
        // Dùng Deque<Integer> lưu index
        return res;
    }
}`,
        solutionCode: `import java.util.*;

public class NextGreater {
    public static int[] nextGreaterElements(int[] nums) {
        int[] res = new int[nums.length];
        Arrays.fill(res, -1);
        Deque<Integer> stack = new ArrayDeque<>();

        for (int i = 0; i < nums.length; i++) {
            while (!stack.isEmpty() && nums[i] > nums[stack.peek()]) {
                int idx = stack.pop();
                res[idx] = nums[i];
            }
            stack.push(i);
        }
        return res;
    }
}`,
        keyTakeaway:
          "Monotonic Stack giải bài toán 'phần tử lớn hơn/nhỏ hơn gần nhất' trong O(n) thay vì 2 vòng for O(n²).",
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════
  // CHƯƠNG 5: COMPARABLE, COMPARATOR & COLLECTIONS UTILITY
  // ═════════════════════════════════════════════════════════════
  {
    id: "mod-5-comparable-comparator",
    chapter: 5,
    title: "Comparable, Comparator & Collections Utility",
    subtitle:
      "Làm chủ sắp xếp đa tiêu chí, tìm kiếm nhị phân và các thuật toán dựng sẵn trong java.util.Collections",
    readTime: "10 phút đọc",
    priority: "Essential",
    icon: "⚖️",
    color: "#10b981",
    sections: [
      {
        heading: "1. Phân biệt Comparable (Thứ tự tự nhiên) vs Comparator (Chiến lược bên ngoài)",
        body: "Trong phỏng vấn Java, đây là câu hỏi lý thuyết đi kèm thực hành code cực kỳ phổ biến:",
        bulletPoints: [
          "Comparable<T> (`compareTo`): Cài đặt BÊN TRONG chính class đó để định nghĩa 1 thứ tự mặc định duy nhất (VD: `String` tự xếp A-Z, `Integer` tự xếp tăng dần).",
          "Comparator<T> (`compare`): Truyền từ BÊN NGOÀI vào `list.sort(...)`, `Arrays.sort(...)` hoặc `new PriorityQueue<>(comparator)` khi cần sắp xếp linh hoạt theo nhiều tiêu chí (VD: xếp theo Lương giảm dần, nếu bằng lương thì xếp theo Tên A-Z).",
        ],
        codeExample: {
          title: "Comparator Chaining hiện đại trong Java 8+",
          code: `import java.util.*;

public class ComparatorDemo {
    record Candidate(String name, int score, int age) {}

    public static void main(String[] args) {
        List<Candidate> list = new ArrayList<>(List.of(
            new Candidate("Binh", 90, 24),
            new Candidate("An",   95, 22),
            new Candidate("Cuong",90, 21)
        ));

        // Sắp xếp: Điểm GIẢM DẦN -> nếu bằng điểm thì Tuổi TĂNG DẦN -> Tên A-Z
        list.sort(
            Comparator.comparingInt(Candidate::score).reversed()
                      .thenComparingInt(Candidate::age)
                      .thenComparing(Candidate::name)
        );

        list.forEach(System.out::println);
    }
}`,
          output: `Candidate[name=An, score=95, age=22]
Candidate[name=Cuong, score=90, age=21]
Candidate[name=Binh, score=90, age=24]`,
        },
      },
    ],
    quiz: [
      {
        id: "m5-q1",
        question:
          "Hàm `Collections.binarySearch(list, target)` trả về giá trị gì khi KHÔNG tìm thấy `target` trong danh sách đã sắp xếp?",
        options: [
          "Luôn trả về -1",
          "Ném ngoại lệ NoSuchElementException",
          "Trả về `-(insertionPoint) - 1`, trong đó `insertionPoint` là vị trí đầu tiên có phần tử lớn hơn target (cực hữu ích để tìm vị trí chèn!)",
          "Trả về 0",
        ],
        correctIndex: 2,
        explanation:
          "Nhờ công thức `-(insertionPoint) - 1`, nếu kết quả `< 0`, bạn khôi phục ngay được vị trí cần chèn bằng `int idx = -pos - 1;`!",
      },
    ],
    exercises: [
      {
        id: "m5-ex1",
        number: 1,
        title: "Exercise 1: Sắp xếp công việc theo Độ ưu tiên & Deadline",
        scenario:
          "Cho danh sách các Task `int[]{priority, deadline}` (priority càng CAO càng làm trước; nếu cùng priority thì deadline NHỎ HƠN làm trước).",
        task: "Viết hàm sắp xếp mảng 2 chiều `int[][] tasks` bằng `Arrays.sort` và `Comparator` an toàn không tràn số.",
        expectedOutput: "[[1, 5], [3, 10], [3, 4]] -> [[3, 4], [3, 10], [1, 5]]",
        hint: "So sánh `b[0]` với `a[0]` bằng `Integer.compare(b[0], a[0])`; nếu bằng 0 thì trả về `Integer.compare(a[1], b[1])`.",
        starterCode: `import java.util.*;

public class TaskSorter {
    public static void sortTasks(int[][] tasks) {
        // Sắp xếp priority giảm dần, deadline tăng dần
    }
}`,
        solutionCode: `import java.util.*;

public class TaskSorter {
    public static void sortTasks(int[][] tasks) {
        Arrays.sort(tasks, (a, b) -> {
            int cmp = Integer.compare(b[0], a[0]); // priority giảm dần
            if (cmp != 0) return cmp;
            return Integer.compare(a[1], b[1]);    // deadline tăng dần
        });
    }
}`,
        keyTakeaway:
          "Sắp xếp mảng 2 chiều `int[][]` là bước khởi đầu bắt buộc cho hàng loạt bài toán Intervals và Greedy!",
      },
    ],
  },
];
