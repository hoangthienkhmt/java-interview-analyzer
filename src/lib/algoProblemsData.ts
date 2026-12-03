// ============================================================
// INTERACTIVE ALGORITHM PRACTICE PROBLEMS BANK (JAVA)
// From Zero/Beginner (Mất gốc) to Interview Ready (Easy/Medium/Hard)
// ============================================================

export type PracticeTier = "starter" | "easy" | "medium" | "hard";

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface PracticeProblem {
  id: string;
  number: number;
  title: string;
  tier: PracticeTier;
  pattern: string;
  estimatedMinutes: number;
  description: string;
  examples: ProblemExample[];
  constraints: string[];
  hints: string[];
  edgeCases: string[];
  starterCode: string;
  solutionCode: string;
  timeComplexity: string;
  spaceComplexity: string;
  solutionExplanation: string;
}

export const PRACTICE_PROBLEMS: PracticeProblem[] = [
  // ─────────────────────────────────────────────
  // TIER 0: STARTER (MẤT GỐC)
  // ─────────────────────────────────────────────
  {
    id: "prob-1",
    number: 1,
    title: "Tìm số lớn thứ hai trong mảng (Second Largest)",
    tier: "starter",
    pattern: "Array Traversal",
    estimatedMinutes: 10,
    description:
      "Cho một mảng số nguyên `nums`. Hãy tìm và trả về giá trị **lớn thứ hai** (khác với giá trị lớn nhất) trong mảng. Nếu không tồn tại số lớn thứ hai (ví dụ mảng có ít hơn 2 phần tử hoặc tất cả phần tử bằng nhau), trả về `-1`.",
    examples: [
      {
        input: "nums = [12, 35, 1, 10, 34, 1]",
        output: "34",
        explanation: "Số lớn nhất là 35, số lớn thứ hai là 34.",
      },
      {
        input: "nums = [10, 10, 10]",
        output: "-1",
        explanation: "Mọi phần tử đều bằng 10 nên không có số lớn thứ hai.",
      },
    ],
    constraints: ["1 <= nums.length <= 10^5", "0 <= nums[i] <= 10^9"],
    hints: [
      "Tư duy cơ bản: Dùng 2 biến `first` (lớn nhất) và `second` (lớn thứ 2), khởi tạo bằng `-1`.",
      "Khi duyệt phần tử `x`: nếu `x > first`, cập nhật `second = first; first = x;`. Ngược lại nếu `x > second && x != first`, cập nhật `second = x;`.",
    ],
    edgeCases: [
      "Mảng có các phần tử trùng nhau bằng max (vd: [5, 5, 3] -> kết quả phải là 3, không phải 5).",
      "Mảng chỉ có 1 phần tử -> trả về -1.",
    ],
    starterCode: `class Solution {
    public int secondLargest(int[] nums) {
        // Viết code của bạn ở đây
        return -1;
    }
}`,
    solutionCode: `class Solution {
    public int secondLargest(int[] nums) {
        int first = -1, second = -1;
        for (int x : nums) {
            if (x > first) {
                second = first;
                first = x;
            } else if (x > second && x != first) {
                second = x;
            }
        }
        return second;
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Chỉ cần duyệt mảng đúng 1 lần (1 vòng `for`). Không cần sort mảng `O(n log n)`, giữ được độ phức tạp tối ưu `O(n)` time và `O(1)` space.",
  },
  {
    id: "prob-2",
    number: 2,
    title: "Đảo ngược mảng tại chỗ (Reverse Array In-Place)",
    tier: "starter",
    pattern: "Two Pointers",
    estimatedMinutes: 10,
    description:
      "Cho một mảng số nguyên `nums`. Hãy đảo ngược thứ tự các phần tử **trực tiếp trên mảng đó** mà không tạo mảng mới.",
    examples: [
      {
        input: "nums = [1, 2, 3, 4, 5]",
        output: "[5, 4, 3, 2, 1]",
      },
      {
        input: "nums = [10, 20]",
        output: "[20, 10]",
      },
    ],
    constraints: ["0 <= nums.length <= 10^5"],
    hints: [
      "Đặt con trỏ `left = 0` ở đầu mảng và `right = nums.length - 1` ở cuối mảng.",
      "Trong khi `left < right`: hoán đổi `nums[left]` và `nums[right]` rồi tăng `left++`, giảm `right--`.",
    ],
    edgeCases: [
      "Mảng rỗng hoặc chỉ có 1 phần tử (vòng `while (left < right)` tự động không chạy).",
    ],
    starterCode: `class Solution {
    public void reverseArray(int[] nums) {
        // Hoán đổi trực tiếp trên mảng nums
    }
}`,
    solutionCode: `class Solution {
    public void reverseArray(int[] nums) {
        int left = 0, right = nums.length - 1;
        while (left < right) {
            int temp = nums[left];
            nums[left] = nums[right];
            nums[right] = temp;
            left++;
            right--;
        }
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Đây là bài nhập môn của kỹ thuật **Two Pointers** chạy từ hai đầu vào giữa. Số phép hoán đổi là `n / 2`, bộ nhớ phụ chỉ dùng 1 biến `temp` nên là `O(1)`.",
  },
  {
    id: "prob-3",
    number: 3,
    title: "Kiểm tra chuỗi đối xứng (Valid Palindrome)",
    tier: "starter",
    pattern: "Two Pointers + String",
    estimatedMinutes: 15,
    description:
      "Cho một chuỗi `s`. Sau khi chuyển tất cả chữ hoa thành chữ thường và loại bỏ mọi ký tự không phải chữ cái hoặc chữ số, hãy kiểm tra xem chuỗi có đọc xuôi và đọc ngược giống nhau không.",
    examples: [
      {
        input: 's = "A man, a plan, a canal: Panama"',
        output: "true",
        explanation: 'Sau khi lọc còn "amanaplanacanalpanama", đối xứng.',
      },
      {
        input: 's = "race a car"',
        output: "false",
        explanation: 'Sau khi lọc còn "raceacar", không đối xứng.',
      },
    ],
    constraints: ["1 <= s.length <= 2 * 10^5"],
    hints: [
      "Dùng `left = 0` và `right = s.length() - 1`.",
      "Dùng `Character.isLetterOrDigit(c)` để bỏ qua dấu cách/dấu câu và `Character.toLowerCase(c)` khi so sánh.",
    ],
    edgeCases: [
      "Chuỗi toàn khoảng trắng hoặc dấu câu (trả về `true`).",
      "Chữ hoa và chữ thường phải coi là giống nhau.",
    ],
    starterCode: `class Solution {
    public boolean isPalindrome(String s) {
        // Viết code của bạn ở đây
        return false;
    }
}`,
    solutionCode: `class Solution {
    public boolean isPalindrome(String s) {
        int left = 0, right = s.length() - 1;
        while (left < right) {
            while (left < right && !Character.isLetterOrDigit(s.charAt(left))) {
                left++;
            }
            while (left < right && !Character.isLetterOrDigit(s.charAt(right))) {
                right--;
            }
            if (Character.toLowerCase(s.charAt(left)) != Character.toLowerCase(s.charAt(right))) {
                return false;
            }
            left++;
            right--;
        }
        return true;
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Dùng Two Pointers bỏ qua ký tự đặc biệt trực tiếp trên chuỗi `s` giúp tiết kiệm bộ nhớ `O(1)` thay vì tạo `StringBuilder` mới.",
  },
  {
    id: "prob-4",
    number: 4,
    title: "Đếm số lần xuất hiện phần tử (Frequency Map)",
    tier: "starter",
    pattern: "HashMap",
    estimatedMinutes: 10,
    description:
      "Cho một mảng số nguyên `nums`. Trả về phần tử xuất hiện **nhiều lần nhất** (Majority / Most Frequent). Nếu có nhiều phần tử cùng tần suất cao nhất, trả về phần tử nào cũng được.",
    examples: [
      {
        input: "nums = [1, 3, 2, 1, 4, 1]",
        output: "1",
        explanation: "Số 1 xuất hiện 3 lần (nhiều nhất).",
      },
    ],
    constraints: ["1 <= nums.length <= 10^5"],
    hints: [
      "Dùng `HashMap<Integer, Integer>` lưu `(giá trị -> số lần xuất hiện)`.",
      "Dùng `map.put(x, map.getOrDefault(x, 0) + 1)` và cập nhật `bestVal` ngay trong vòng lặp.",
    ],
    edgeCases: ["Mảng chỉ có 1 phần tử.", "Các phần tử có thể là số âm."],
    starterCode: `import java.util.*;

class Solution {
    public int mostFrequent(int[] nums) {
        // Dùng HashMap để đếm tần suất
        return nums[0];
    }
}`,
    solutionCode: `import java.util.*;

class Solution {
    public int mostFrequent(int[] nums) {
        Map<Integer, Integer> freq = new HashMap<>();
        int bestVal = nums[0], maxCount = 0;
        for (int x : nums) {
            int count = freq.getOrDefault(x, 0) + 1;
            freq.put(x, count);
            if (count > maxCount) {
                maxCount = count;
                bestVal = x;
            }
        }
        return bestVal;
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    solutionExplanation:
      "`getOrDefault` là phương thức cực kỳ hữu ích trong Java giúp đếm tần suất gọn gàng chỉ trong 1 dòng.",
  },

  // ─────────────────────────────────────────────
  // TIER 1: EASY (CƠ BẢN PHỎNG VẤN)
  // ─────────────────────────────────────────────
  {
    id: "prob-5",
    number: 5,
    title: "Two Sum",
    tier: "easy",
    pattern: "HashMap Lookup",
    estimatedMinutes: 15,
    description:
      "Cho một mảng số nguyên `nums` và một số nguyên `target`. Hãy tìm **chỉ số (index)** của hai phần tử sao cho tổng của chúng bằng `target`. Mỗi input đảm bảo có đúng một nghiệm và không được dùng cùng một phần tử hai lần.",
    examples: [
      {
        input: "nums = [2, 7, 11, 15], target = 9",
        output: "[0, 1]",
        explanation: "Vì nums[0] + nums[1] == 9.",
      },
      {
        input: "nums = [3, 2, 4], target = 6",
        output: "[1, 2]",
      },
    ],
    constraints: ["2 <= nums.length <= 10^4", "-10^9 <= nums[i], target <= 10^9"],
    hints: [
      "Cách ngây thơ: 2 vòng `for` kiểm tra `nums[i] + nums[j] == target` tốn `O(n²)`.",
      "Tối ưu `O(n)`: Khi đứng tại `nums[i]`, ta cần tìm số `need = target - nums[i]`. Dùng `HashMap` lưu `(giá trị -> index)` các số đã đi qua để tra cứu `need` trong `O(1)`.",
    ],
    edgeCases: [
      "Không dùng lại chính phần tử hiện tại (kiểm tra `map.containsKey(need)` TRƯỚC khi `map.put(nums[i], i)`).",
    ],
    starterCode: `import java.util.*;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Viết code tối ưu O(n)
        return new int[]{};
    }
}`,
    solutionCode: `import java.util.*;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need)) {
                return new int[]{seen.get(need), i};
            }
            seen.put(nums[i], i);
        }
        return new int[]{};
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    solutionExplanation:
      "Bài toán kinh điển nhất để hiểu **Trade-off Space for Time**: dùng `HashMap` `O(n)` bộ nhớ để giảm thời gian từ `O(n²)` xuống `O(n)`.",
  },
  {
    id: "prob-6",
    number: 6,
    title: "Valid Parentheses",
    tier: "easy",
    pattern: "Stack (ArrayDeque)",
    estimatedMinutes: 15,
    description:
      "Cho một chuỗi `s` chỉ chứa các ký tự `'('`, `')'`, `'{'`, `'}'`, `'['` và `']'`. Xác định xem chuỗi có hợp lệ hay không: dấu mở phải được đóng bởi đúng loại dấu và theo đúng thứ tự.",
    examples: [
      { input: 's = "()[]{}"', output: "true" },
      { input: 's = "(]"', output: "false" },
      { input: 's = "([])"', output: "true" },
    ],
    constraints: ["1 <= s.length <= 10^4"],
    hints: [
      "Dùng `Deque<Character> stack = new ArrayDeque<>()`.",
      "Mẹo cực gọn: Khi gặp dấu mở `'('`, push dấu đóng tương ứng `')'` vào stack. Khi gặp dấu đóng, kiểm tra `stack.isEmpty() || stack.pop() != c`.",
    ],
    edgeCases: [
      'Chuỗi chỉ có dấu đóng như `"]"` -> `stack.isEmpty()` trước khi `pop()`.',
      'Chuỗi còn dư dấu mở ở cuối như `"(()"` -> cuối cùng phải trả về `stack.isEmpty()`.',
    ],
    starterCode: `import java.util.*;

class Solution {
    public boolean isValid(String s) {
        // Dùng ArrayDeque làm Stack
        return false;
    }
}`,
    solutionCode: `import java.util.*;

class Solution {
    public boolean isValid(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(') stack.push(')');
            else if (c == '[') stack.push(']');
            else if (c == '{') stack.push('}');
            else if (stack.isEmpty() || stack.pop() != c) {
                return false;
            }
        }
        return stack.isEmpty();
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    solutionExplanation:
      "Thay vì dùng lớp `Stack` cũ (bị đồng bộ hóa synchronized chậm), trong Java luôn ưu tiên dùng `ArrayDeque`.",
  },
  {
    id: "prob-7",
    number: 7,
    title: "Best Time to Buy and Sell Stock",
    tier: "easy",
    pattern: "Greedy / Running Min",
    estimatedMinutes: 15,
    description:
      "Cho mảng `prices` trong đó `prices[i]` là giá cổ phiếu vào ngày thứ `i`. Bạn chỉ được chọn **1 ngày mua** và **1 ngày bán trong tương lai**. Trả về lợi nhuận tối đa có thể đạt được (nếu không có lãi trả về `0`).",
    examples: [
      {
        input: "prices = [7, 1, 5, 3, 6, 4]",
        output: "5",
        explanation: "Mua ngày 2 (giá 1) và bán ngày 5 (giá 6) -> lãi 6 - 1 = 5.",
      },
      {
        input: "prices = [7, 6, 4, 3, 1]",
        output: "0",
      },
    ],
    constraints: ["1 <= prices.length <= 10^5", "0 <= prices[i] <= 10^4"],
    hints: [
      "Nếu bán ở ngày `i`, bạn muốn mua ở ngày trước đó có giá thấp nhất.",
      "Duy trì `minPrice` từ đầu mảng đến hiện tại, tính `price - minPrice` và cập nhật `maxProfit`.",
    ],
    edgeCases: ["Giá giảm liên tục -> `maxProfit` phải là `0` (không âm)."],
    starterCode: `class Solution {
    public int maxProfit(int[] prices) {
        // Theo dõi minPrice và maxProfit
        return 0;
    }
}`,
    solutionCode: `class Solution {
    public int maxProfit(int[] prices) {
        int minPrice = Integer.MAX_VALUE;
        int maxProfit = 0;
        for (int price : prices) {
            if (price < minPrice) {
                minPrice = price;
            } else {
                maxProfit = Math.max(maxProfit, price - minPrice);
            }
        }
        return maxProfit;
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Chỉ cần 1 lần quét mảng, vừa cập nhật đáy thấp nhất vừa tính biên lợi nhuận tốt nhất tính tới hiện tại.",
  },
  {
    id: "prob-8",
    number: 8,
    title: "Binary Search",
    tier: "easy",
    pattern: "Binary Search",
    estimatedMinutes: 15,
    description:
      "Cho mảng số nguyên `nums` đã **sắp xếp tăng dần** và số `target`. Viết hàm tìm kiếm `target` trong `nums` với độ phức tạp `O(log n)`. Nếu thấy trả về index, không thấy trả về `-1`.",
    examples: [
      { input: "nums = [-1, 0, 3, 5, 9, 12], target = 9", output: "4" },
      { input: "nums = [-1, 0, 3, 5, 9, 12], target = 2", output: "-1" },
    ],
    constraints: ["1 <= nums.length <= 10^4", "Mảng đã sắp xếp tăng dần, các phần tử phân biệt."],
    hints: [
      "Dùng `left = 0`, `right = nums.length - 1`, vòng lặp `while (left <= right)`.",
      "Tính `mid = left + (right - left) / 2` để tránh tràn số `int` khi `left + right` quá lớn.",
    ],
    edgeCases: [
      "Mảng chỉ có 1 phần tử (`while (left <= right)` giúp kiểm tra cả trường hợp `left == right`).",
    ],
    starterCode: `class Solution {
    public int search(int[] nums, int target) {
        // Tìm kiếm nhị phân O(log n)
        return -1;
    }
}`,
    solutionCode: `class Solution {
    public int search(int[] nums, int target) {
        int left = 0, right = nums.length - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) left = mid + 1;
            else right = mid - 1;
        }
        return -1;
    }
}`,
    timeComplexity: "O(log n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Mỗi bước loại bỏ một nửa không gian tìm kiếm. Lưu ý công thức `left + (right - left) / 2` là chuẩn phỏng vấn Java để tránh integer overflow.",
  },
  {
    id: "prob-9",
    number: 9,
    title: "Reverse Linked List",
    tier: "easy",
    pattern: "LinkedList In-Place",
    estimatedMinutes: 15,
    description:
      "Cho `head` của một danh sách liên kết đơn (Singly Linked List). Hãy đảo ngược danh sách đó và trả về `head` mới.",
    examples: [
      { input: "head = [1, 2, 3, 4, 5]", output: "[5, 4, 3, 2, 1]" },
      { input: "head = []", output: "[]" },
    ],
    constraints: ["Số node trong khoảng [0, 5000]"],
    hints: [
      "Dùng 2 con trỏ `prev = null` và `curr = head`.",
      "Ở mỗi bước: lưu `ListNode next = curr.next;`, đảo mũi tên `curr.next = prev;`, rồi tịnh tiến `prev = curr; curr = next;`.",
    ],
    edgeCases: ["`head == null` hoặc danh sách chỉ có 1 node."],
    starterCode: `// Definition for singly-linked list:
// public class ListNode { int val; ListNode next; }

class Solution {
    public ListNode reverseList(ListNode head) {
        // Đảo ngược con trỏ next
        return null;
    }
}`,
    solutionCode: `class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null;
        ListNode curr = head;
        while (curr != null) {
            ListNode next = curr.next;
            curr.next = prev;
            prev = curr;
            curr = next;
        }
        return prev;
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Cách lặp (iterative) dùng 3 con trỏ đạt bộ nhớ `O(1)`, an toàn hơn cách đệ quy (`O(n)` call stack).",
  },

  // ─────────────────────────────────────────────
  // TIER 2: MEDIUM (PHỎNG VẤN JUNIOR / MID)
  // ─────────────────────────────────────────────
  {
    id: "prob-10",
    number: 10,
    title: "Longest Substring Without Repeating Characters",
    tier: "medium",
    pattern: "Sliding Window",
    estimatedMinutes: 25,
    description:
      "Cho một chuỗi `s`. Hãy tìm độ dài của **chuỗi con liên tiếp (substring)** dài nhất không chứa ký tự lặp lại.",
    examples: [
      {
        input: 's = "abcabcbb"',
        output: "3",
        explanation: 'Chuỗi con dài nhất là "abc", độ dài 3.',
      },
      { input: 's = "bbbbb"', output: "1" },
      { input: 's = "pwwkew"', output: "3", explanation: '"wke"' },
    ],
    constraints: ["0 <= s.length <= 5 * 10^4"],
    hints: [
      "Dùng Sliding Window `[left..right]` và `HashMap<Character, Integer>` lưu vị trí xuất hiện gần nhất của từng ký tự.",
      "Nếu ký tự tại `right` đã xuất hiện ở vị trí `idx >= left`, dịch `left = idx + 1` (hoặc `left = Math.max(left, lastSeen + 1)`).",
    ],
    edgeCases: [
      'Chuỗi rỗng `""` trả về `0`.',
      'Khi gặp ký tự trùng nằm TRƯỚC `left` (vd `"abba"`), không được lùi `left` ngược lại phía sau -> dùng `Math.max(left, map.get(c) + 1)`.',
    ],
    starterCode: `import java.util.*;

class Solution {
    public int lengthOfLongestSubstring(String s) {
        // Sliding Window [left..right]
        return 0;
    }
}`,
    solutionCode: `import java.util.*;

class Solution {
    public int lengthOfLongestSubstring(String s) {
        Map<Character, Integer> lastIndex = new HashMap<>();
        int left = 0, maxLen = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            if (lastIndex.containsKey(c)) {
                left = Math.max(left, lastIndex.get(c) + 1);
            }
            lastIndex.put(c, right);
            maxLen = Math.max(maxLen, right - left + 1);
        }
        return maxLen;
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(min(n, charset))",
    solutionExplanation:
      "Cả `left` và `right` chỉ tiến về phía trước nên tổng thời gian là `O(n)`.",
  },
  {
    id: "prob-11",
    number: 11,
    title: "Container With Most Water",
    tier: "medium",
    pattern: "Two Pointers",
    estimatedMinutes: 20,
    description:
      "Cho mảng `height` độ dài `n` biểu diễn chiều cao các cột thẳng đứng. Tìm hai cột cùng trục hoành tạo thành bể chứa được **nhiều nước nhất**.",
    examples: [
      {
        input: "height = [1, 8, 6, 2, 5, 4, 8, 3, 7]",
        output: "49",
        explanation: "Chọn cột 1 (cao 8) và cột 8 (cao 7): min(8, 7) * (8 - 1) = 49.",
      },
    ],
    constraints: ["2 <= height.length <= 10^5"],
    hints: [
      "Bắt đầu từ độ rộng lớn nhất: `left = 0`, `right = n - 1`.",
      "Diện tích bị giới hạn bởi cột thấp hơn. Do đó hãy dịch con trỏ ở phía cột thấp hơn vào trong để tìm cơ hội gặp cột cao hơn.",
    ],
    edgeCases: ["Hai cột cao bằng nhau -> dịch bên nào cũng đúng."],
    starterCode: `class Solution {
    public int maxArea(int[] height) {
        // Two Pointers từ hai đầu
        return 0;
    }
}`,
    solutionCode: `class Solution {
    public int maxArea(int[] height) {
        int left = 0, right = height.length - 1;
        int max = 0;
        while (left < right) {
            int h = Math.min(height[left], height[right]);
            max = Math.max(max, h * (right - left));
            if (height[left] < height[right]) {
                left++;
            } else {
                right--;
            }
        }
        return max;
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Nếu giữ nguyên cột thấp hơn và dịch cột cao hơn vào trong, chiều rộng giảm mà chiều cao tối đa vẫn không thể vượt quá cột thấp -> chắc chắn không tốt hơn. Vì vậy luôn dịch cột thấp hơn.",
  },
  {
    id: "prob-12",
    number: 12,
    title: "Merge Intervals",
    tier: "medium",
    pattern: "Sorting + Intervals",
    estimatedMinutes: 25,
    description:
      "Cho một mảng các khoảng `intervals[i] = [start_i, end_i]`. Hãy gộp tất cả các khoảng **chồng lấn (overlapping)** lại và trả về mảng các khoảng không chồng lấn.",
    examples: [
      {
        input: "intervals = [[1,3],[2,6],[8,10],[15,18]]",
        output: "[[1,6],[8,10],[15,18]]",
        explanation: "[1,3] và [2,6] giao nhau nên gộp thành [1,6].",
      },
    ],
    constraints: ["1 <= intervals.length <= 10^4"],
    hints: [
      "Bước 1: Sort `intervals` theo thời gian bắt đầu `a[0] - b[0]` (dùng `Integer.compare(a[0], b[0])`).",
      "Bước 2: Duyệt từng khoảng, nếu `curr[0] <= lastMerged[1]` thì gộp `lastMerged[1] = Math.max(lastMerged[1], curr[1])`.",
    ],
    edgeCases: ["Một khoảng nằm trọn trong khoảng trước đó, ví dụ `[1, 10]` và `[2, 5]` -> `Math.max` giữ nguyên `10`."],
    starterCode: `import java.util.*;

class Solution {
    public int[][] merge(int[][] intervals) {
        // Sort theo start rồi gộp
        return new int[][]{};
    }
}`,
    solutionCode: `import java.util.*;

class Solution {
    public int[][] merge(int[][] intervals) {
        Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
        List<int[]> res = new ArrayList<>();
        for (int[] interval : intervals) {
            if (res.isEmpty() || res.get(res.size() - 1)[1] < interval[0]) {
                res.add(interval);
            } else {
                int[] last = res.get(res.size() - 1);
                last[1] = Math.max(last[1], interval[1]);
            }
        }
        return res.toArray(new int[res.size()][]);
    }
}`,
    timeComplexity: "O(n log n)",
    spaceComplexity: "O(n)",
    solutionExplanation:
      "Chi phí chính nằm ở bước `Arrays.sort` mất `O(n log n)`, vòng lặp gộp sau đó chỉ mất `O(n)`.",
  },
  {
    id: "prob-13",
    number: 13,
    title: "Binary Tree Level Order Traversal",
    tier: "medium",
    pattern: "Tree BFS (Queue)",
    estimatedMinutes: 20,
    description:
      "Cho gốc `root` của một cây nhị phân. Trả về danh sách giá trị các node theo từng tầng (từ trên xuống dưới, từ trái sang phải).",
    examples: [
      {
        input: "root = [3, 9, 20, null, null, 15, 7]",
        output: "[[3], [9, 20], [15, 7]]",
      },
    ],
    constraints: ["Số node trong khoảng [0, 2000]"],
    hints: [
      "Dùng `Queue<TreeNode> q = new ArrayDeque<>()`.",
      "Mỗi vòng lặp ngoài xử lý 1 tầng: lấy `int size = q.size();` rồi lặp đúng `size` lần để tách riêng các node cùng tầng.",
    ],
    edgeCases: ["`root == null` -> trả về danh sách rỗng `new ArrayList<>()`, không đưa `null` vào Queue."],
    starterCode: `import java.util.*;

class Solution {
    public List<List<Integer>> levelOrder(TreeNode root) {
        // BFS theo từng tầng
        return new ArrayList<>();
    }
}`,
    solutionCode: `import java.util.*;

class Solution {
    public List<List<Integer>> levelOrder(TreeNode root) {
        List<List<Integer>> res = new ArrayList<>();
        if (root == null) return res;

        Queue<TreeNode> q = new ArrayDeque<>();
        q.offer(root);
        while (!q.isEmpty()) {
            int size = q.size();
            List<Integer> level = new ArrayList<>(size);
            for (int i = 0; i < size; i++) {
                TreeNode node = q.poll();
                level.add(node.val);
                if (node.left != null) q.offer(node.left);
                if (node.right != null) q.offer(node.right);
            }
            res.add(level);
        }
        return res;
    }
}`,
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    solutionExplanation:
      "Mẫu BFS chuẩn cho mọi bài toán duyệt theo tầng trên Cây và Đồ thị.",
  },
  {
    id: "prob-14",
    number: 14,
    title: "Number of Islands",
    tier: "medium",
    pattern: "Grid DFS / BFS",
    estimatedMinutes: 25,
    description:
      "Cho một lưới 2D `grid` gồm `'1'` (đất) và `'0'` (nước). Hãy đếm số lượng hòn đảo. Một hòn đảo được tạo bởi các ô `'1'` nối liền nhau theo chiều ngang hoặc chiều dọc.",
    examples: [
      {
        input: 'grid = [["1","1","0"],["1","1","0"],["0","0","1"]]',
        output: "2",
      },
    ],
    constraints: ["1 <= m, n <= 300"],
    hints: [
      "Duyệt qua từng ô `(r, c)`. Nếu `grid[r][c] == '1'`, tăng `islands++` và gọi DFS để 'nhấn chìm' toàn bộ hòn đảo đó thành `'0'`.",
    ],
    edgeCases: ["Kiểm tra biên `r < 0 || r >= m || c < 0 || c >= n || grid[r][c] == '0'` ngay đầu hàm DFS."],
    starterCode: `class Solution {
    public int numIslands(char[][] grid) {
        // Duyệt lưới + DFS đánh dấu đảo
        return 0;
    }
}`,
    solutionCode: `class Solution {
    public int numIslands(char[][] grid) {
        int count = 0;
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == '1') {
                    count++;
                    dfs(grid, r, c);
                }
            }
        }
        return count;
    }

    private void dfs(char[][] grid, int r, int c) {
        if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length || grid[r][c] == '0') {
            return;
        }
        grid[r][c] = '0'; // đánh dấu đã thăm
        dfs(grid, r + 1, c);
        dfs(grid, r - 1, c);
        dfs(grid, r, c + 1);
        dfs(grid, r, c - 1);
    }
}`,
    timeComplexity: "O(m * n)",
    spaceComplexity: "O(m * n)",
    solutionExplanation:
      "Mỗi ô được thăm tối đa 1 lần rồi chuyển thành `'0'`, nên tổng thời gian tuyến tính theo số ô `m * n`.",
  },

  // ─────────────────────────────────────────────
  // TIER 3: HARD / SYSTEM DESIGN (NÂNG CAO)
  // ─────────────────────────────────────────────
  {
    id: "prob-15",
    number: 15,
    title: "Coin Change",
    tier: "medium",
    pattern: "Dynamic Programming (1D)",
    estimatedMinutes: 30,
    description:
      "Cho mảng các mệnh giá tiền `coins` và tổng tiền `amount`. Hãy tính **số lượng đồng xu ít nhất** cần thiết để tạo thành `amount` (mỗi mệnh giá có số lượng vô hạn). Nếu không thể tạo được, trả về `-1`.",
    examples: [
      {
        input: "coins = [1, 2, 5], amount = 11",
        output: "3",
        explanation: "11 = 5 + 5 + 1",
      },
      { input: "coins = [2], amount = 3", output: "-1" },
    ],
    constraints: ["1 <= coins.length <= 12", "0 <= amount <= 10^4"],
    hints: [
      "Gọi `dp[a]` là số đồng xu ít nhất để tạo ra số tiền `a`. Khởi tạo `dp[0] = 0` và các giá trị khác bằng `amount + 1` (vô cực).",
      "Với mỗi `a` từ `1` đến `amount`, thử mọi `coin`: nếu `a >= coin`, `dp[a] = Math.min(dp[a], 1 + dp[a - coin])`.",
    ],
    edgeCases: ["`amount == 0` -> trả về `0`.", "Cẩn thận không dùng `Integer.MAX_VALUE + 1` vì sẽ bị tràn thành số âm."],
    starterCode: `import java.util.*;

class Solution {
    public int coinChange(int[] coins, int amount) {
        // Quy hoạch động bottom-up
        return -1;
    }
}`,
    solutionCode: `import java.util.*;

class Solution {
    public int coinChange(int[] coins, int amount) {
        int max = amount + 1;
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, max);
        dp[0] = 0;

        for (int a = 1; a <= amount; a++) {
            for (int coin : coins) {
                if (a >= coin) {
                    dp[a] = Math.min(dp[a], 1 + dp[a - coin]);
                }
            }
        }
        return dp[amount] > amount ? -1 : dp[amount];
    }
}`,
    timeComplexity: "O(amount * coins.length)",
    spaceComplexity: "O(amount)",
    solutionExplanation:
      "Bài toán Unbounded Knapsack kinh điển. Lưu ý dùng `amount + 1` làm giá trị vô cực để tránh tràn số khi cộng thêm `1`.",
  },
  {
    id: "prob-16",
    number: 16,
    title: "LRU Cache (Least Recently Used)",
    tier: "hard",
    pattern: "HashMap + Doubly LinkedList",
    estimatedMinutes: 35,
    description:
      "Thiết kế cấu trúc dữ liệu `LRUCache(int capacity)` hỗ trợ 2 thao tác `get(key)` và `put(key, value)` đều chạy trong thời gian **`O(1)`**. Khi cache đầy, xóa phần tử ít được sử dụng gần đây nhất.",
    examples: [
      {
        input: "LRUCache(2); put(1,1); put(2,2); get(1); put(3,3); get(2);",
        output: "get(1) -> 1, get(2) -> -1 (vì key 2 bị đẩy ra khi put(3,3))",
      },
    ],
    constraints: ["1 <= capacity <= 3000", "Yêu cầu bắt buộc O(1) cho cả get và put."],
    hints: [
      "Dùng `HashMap<Integer, Node>` để truy cập node theo `key` trong `O(1)`.",
      "Dùng Doubly LinkedList với 2 dummy node `head` và `tail` để thêm vào đầu và xóa ở cuối trong `O(1)`.",
    ],
    edgeCases: [
      "Cập nhật `key` đã tồn tại trong `put`: phải cập nhật `val` VÀ đưa node đó lên đầu danh sách.",
    ],
    starterCode: `import java.util.*;

class LRUCache {
    public LRUCache(int capacity) {
        // Khởi tạo HashMap + Doubly LinkedList
    }
    
    public int get(int key) {
        return -1;
    }
    
    public void put(int key, int value) {
    }
}`,
    solutionCode: `import java.util.*;

class LRUCache {
    private static class Node {
        int key, val;
        Node prev, next;
        Node(int k, int v) { key = k; val = v; }
    }

    private final int capacity;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0);
    private final Node tail = new Node(0, 0);

    public LRUCache(int capacity) {
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    public int get(int key) {
        Node node = map.get(key);
        if (node == null) return -1;
        remove(node);
        insertFront(node);
        return node.val;
    }

    public void put(int key, int value) {
        if (map.containsKey(key)) {
            Node node = map.get(key);
            node.val = value;
            remove(node);
            insertFront(node);
        } else {
            if (map.size() == capacity) {
                Node lru = tail.prev;
                remove(lru);
                map.remove(lru.key);
            }
            Node newNode = new Node(key, value);
            insertFront(newNode);
            map.put(key, newNode);
        }
    }

    private void remove(Node node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
    }

    private void insertFront(Node node) {
        node.next = head.next;
        node.prev = head;
        head.next.prev = node;
        head.next = node;
    }
}`,
    timeComplexity: "O(1) cho cả get & put",
    spaceComplexity: "O(capacity)",
    solutionExplanation:
      "Một trong những câu hỏi thiết kế CTDL được hỏi nhiều nhất ở level Mid/Senior Java. Hai dummy node `head` và `tail` giúp loại bỏ hoàn toàn các lệnh `if (head == null)` phức tạp.",
  },
];
