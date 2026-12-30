// ============================================================
// DANH MỤC CHI TIẾT CÁC EXCEPTION / ERROR TRONG JAVA
// Chức năng, khi nào bị ném, cách dùng (tự ném), cách xử lý, code mẫu
// ============================================================

export type ExKind = "error" | "checked" | "unchecked";

export interface ExCatalogEntry {
  name: string;
  pkg: string;
  kind: ExKind;
  parent: string;
  purpose: string; // chức năng / ý nghĩa
  thrownBy: string; // API/tình huống nào ném ra
  whenToThrow: string; // trường hợp dùng khi tự ném trong code của mình
  handling: string; // cách xử lý đúng
  pitfalls: string; // bẫy / lưu ý
  code: string;
}

export const EX_CATALOG: ExCatalogEntry[] = [
  // ───────────── UNCHECKED (RuntimeException) ─────────────
  {
    name: "NullPointerException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Báo hiệu dùng tham chiếu null ở nơi cần đối tượng thật (gọi method, truy cập field, unboxing, throw null, lấy length mảng null).",
    thrownBy: "JVM tự ném. Map.get trả null rồi gọi tiếp, Objects.requireNonNull, Optional.get không an toàn không ném NPE nhưng NoSuchElementException.",
    whenToThrow: "Tham số bắt buộc không được null: dùng Objects.requireNonNull(param, \"param\") ở đầu constructor/method (fail fast).",
    handling: "Không catch để che bug. Sửa gốc: validate sớm, trả Optional/danh sách rỗng thay null, dùng default hợp lý. Java 14+ có Helpful NPE message chỉ rõ biểu thức nào null.",
    pitfalls: "Auto-unboxing Integer null thành int; switch trên String null; chuỗi gọi liên tiếp a.b().c() khó biết cái nào null.",
    code: `public Order(Customer customer, List<Item> items) {
    this.customer = Objects.requireNonNull(customer, "customer");
    this.items = List.copyOf(Objects.requireNonNull(items, "items"));
}

Map<String, Integer> stock = new HashMap<>();
// int qty = stock.get("A");        // NPE do unboxing null
int qty = stock.getOrDefault("A", 0);   // an toàn`,
  },
  {
    name: "IllegalArgumentException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Tham số truyền vào method có giá trị không hợp lệ về mặt nghiệp vụ hoặc phạm vi.",
    thrownBy: "Thread.setPriority(99), new ArrayList<>(-1), Enum.valueOf sai tên, nhiều API JDK/Spring (Assert.isTrue).",
    whenToThrow: "Validate tham số đầu vào của method public: số âm, chuỗi rỗng, giá trị ngoài miền cho phép. Message nêu rõ giá trị sai và miền hợp lệ.",
    handling: "Caller sửa dữ liệu đầu vào. Ở tầng web, ánh xạ sang HTTP 400. Không retry vì cùng đầu vào sẽ lỗi lại.",
    pitfalls: "Đừng dùng cho trạng thái object (dùng IllegalStateException). Đừng ném khi tham số null (dùng NPE theo quy ước JDK).",
    code: `public void setDiscount(int percent) {
    if (percent < 0 || percent > 100) {
        throw new IllegalArgumentException("percent phải trong [0,100], nhận: " + percent);
    }
    this.discount = percent;
}`,
  },
  {
    name: "NumberFormatException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "IllegalArgumentException",
    purpose: "Chuỗi không thể chuyển thành số do sai định dạng.",
    thrownBy: "Integer.parseInt, Long.parseLong, Double.parseDouble, new BigDecimal(String)...",
    whenToThrow: "Hiếm khi tự ném; dùng khi viết parser riêng và muốn tương thích hành vi JDK.",
    handling: "Catch tại nơi parse input người dùng, trả lỗi validation. Nếu cần kiểm tra nhiều, kiểm tra regex/ký tự trước thay vì dùng exception làm luồng.",
    pitfalls: "Chuỗi có khoảng trắng đầu/cuối ' 12' vẫn lỗi (cần trim). Integer.parseInt('') cũng lỗi. Dải giá trị vượt int cũng ném NFE.",
    code: `static OptionalInt parseInt(String s) {
    if (s == null || s.isBlank()) return OptionalInt.empty();
    try {
        return OptionalInt.of(Integer.parseInt(s.trim()));
    } catch (NumberFormatException e) {
        return OptionalInt.empty();
    }
}`,
  },
  {
    name: "IllegalStateException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Method được gọi khi đối tượng đang ở trạng thái không cho phép thao tác đó.",
    thrownBy: "Iterator.remove sai thời điểm, Scanner đã đóng, Stream đã dùng lại (stream has already been operated upon), Optional/Builder dùng sai trình tự.",
    whenToThrow: "State machine: đơn hàng đã SHIPPED mà gọi cancel(); gọi start() hai lần; dùng object sau close().",
    handling: "Là lỗi lập trình hoặc sai quy trình: sửa luồng gọi. Ở API có thể ánh xạ HTTP 409 Conflict.",
    pitfalls: "Đừng nhầm với IllegalArgumentException: ở đây đối số hợp lệ nhưng trạng thái object không phù hợp.",
    code: `public void ship() {
    if (status != Status.PAID) {
        throw new IllegalStateException("Chỉ giao hàng khi đã thanh toán, trạng thái hiện tại: " + status);
    }
    status = Status.SHIPPED;
}`,
  },
  {
    name: "IndexOutOfBoundsException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Chỉ số truy cập nằm ngoài [0, size) của List/String/Array. Có hai lớp con: ArrayIndexOutOfBoundsException và StringIndexOutOfBoundsException.",
    thrownBy: "list.get(i), arr[i], str.charAt(i), substring(begin, end), List.subList sai.",
    whenToThrow: "Khi tự cài collection/buffer riêng: dùng Objects.checkIndex(index, length) cho chuẩn.",
    handling: "Sửa off-by-one; kiểm tra isEmpty/size; dùng for-each hoặc stream; với getFirst dùng Optional/orElse.",
    pitfalls: "Lỗi hay gặp: i <= arr.length thay vì i < arr.length; xóa phần tử trong vòng lặp theo chỉ số; List rỗng gọi get(0).",
    code: `int get(int index) {
    Objects.checkIndex(index, size);   // ném IndexOutOfBoundsException có message chuẩn
    return data[index];
}

for (int i = 0; i < arr.length; i++) { /* đúng: < chứ không phải <= */ }`,
  },
  {
    name: "ClassCastException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Ép kiểu một đối tượng sang lớp mà nó không phải là thể hiện.",
    thrownBy: "Phép cast (T) obj sai; raw type và heap pollution; deserialization trả kiểu khác kỳ vọng.",
    whenToThrow: "Hầu như không tự ném; dùng generics và instanceof để tránh.",
    handling: "Kiểm tra instanceof hoặc pattern matching (Java 16+); dùng generics thay raw type; thiết kế visitor/sealed interface thay cho cast.",
    pitfalls: "Warning unchecked cast bị bỏ qua dẫn tới CCE xa chỗ gây lỗi.",
    code: `Object o = fetch();
if (o instanceof String s) {
    System.out.println(s.toUpperCase());
} else if (o instanceof Integer i && i > 0) {
    System.out.println(i + 1);
}`,
  },
  {
    name: "ArithmeticException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Phép toán số học không hợp lệ, điển hình là chia số nguyên cho 0, hoặc BigDecimal chia không kết thúc.",
    thrownBy: "int / 0, int % 0, Math.addExact/multiplyExact/toIntExact khi tràn số, BigDecimal.divide không chỉ định làm tròn.",
    whenToThrow: "Dùng Math.xxxExact để phát hiện tràn số thay vì để kết quả sai âm thầm (tiền tệ, số lượng).",
    handling: "Kiểm tra mẫu số khác 0; BigDecimal.divide(x, scale, RoundingMode). Chia double cho 0 không ném mà ra Infinity/NaN.",
    pitfalls: "int overflow không ném exception (wrap-around) nếu không dùng Exact.",
    code: `int total = Math.addExact(a, b);                       // ném ArithmeticException nếu tràn int
BigDecimal share = amount.divide(BigDecimal.valueOf(3), 2, RoundingMode.HALF_UP);`,
  },
  {
    name: "ConcurrentModificationException",
    pkg: "java.util",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Phát hiện (fail-fast) collection bị thay đổi cấu trúc trong khi đang được duyệt bằng iterator.",
    thrownBy: "Iterator của ArrayList/HashMap/HashSet... khi modCount thay đổi ngoài iterator.",
    whenToThrow: "Khi tự cài collection có iterator fail-fast (so sánh modCount).",
    handling: "Dùng Iterator.remove(), removeIf, duyệt trên bản sao, hoặc collection đồng thời (ConcurrentHashMap, CopyOnWriteArrayList). Đa luồng: đồng bộ hóa hoặc dùng cấu trúc thread-safe.",
    pitfalls: "Fail-fast chỉ là best-effort, không đảm bảo trong đa luồng. Sửa giá trị (không đổi cấu trúc) của Map thì không ném.",
    code: `list.removeIf(x -> x.isExpired());                       // an toàn

Iterator<Item> it = list.iterator();
while (it.hasNext()) { if (it.next().isExpired()) it.remove(); }`,
  },
  {
    name: "UnsupportedOperationException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Thao tác không được đối tượng hỗ trợ (thường do collection bất biến hoặc view chỉ đọc).",
    thrownBy: "List.of(...).add, Collections.unmodifiableList(...).add, Arrays.asList(...).add/remove, Map.of().put, Iterator.remove mặc định.",
    whenToThrow: "Khi cài interface lớn mà chỉ hỗ trợ một phần (read-only view): ném UOE cho các method không hỗ trợ.",
    handling: "Sao chép sang ArrayList trước khi sửa; hiểu hợp đồng của factory method; trả về bản bất biến có chủ đích và tài liệu hóa.",
    pitfalls: "Arrays.asList cho phép set nhưng không add/remove; List.of không cho null.",
    code: `List<Integer> fixed = List.of(1, 2, 3);
// fixed.add(4);                        // UnsupportedOperationException
List<Integer> copy = new ArrayList<>(fixed);
copy.add(4);                            // OK`,
  },
  {
    name: "NoSuchElementException",
    pkg: "java.util",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Yêu cầu phần tử không tồn tại: iterator hết, Optional rỗng, Scanner hết token, deque rỗng.",
    thrownBy: "Iterator.next khi hết, Optional.get/orElseThrow, Scanner.next/nextLine, Deque.getFirst/removeFirst, Collections.max rỗng.",
    whenToThrow: "Khi tự cài iterator/queue và next() không còn phần tử.",
    handling: "Kiểm tra hasNext/isPresent/isEmpty trước; dùng Optional.orElse/orElseThrow(custom); với queue dùng poll/peek (trả null) thay cho remove/element.",
    pitfalls: "Optional.get() không kiểm tra là code smell; dùng orElseThrow với exception nghiệp vụ rõ ràng.",
    code: `User u = repo.findById(id)
    .orElseThrow(() -> new UserNotFoundException(id));      // thay vì Optional.get()

String line = scanner.hasNextLine() ? scanner.nextLine() : "";`,
  },
  {
    name: "InputMismatchException",
    pkg: "java.util",
    kind: "unchecked",
    parent: "NoSuchElementException",
    purpose: "Scanner đọc token không khớp kiểu mong đợi (đọc int nhưng gặp chữ).",
    thrownBy: "Scanner.nextInt, nextDouble, nextBoolean...",
    whenToThrow: "Hầu như không tự ném.",
    handling: "Dùng hasNextInt() để kiểm tra; khi lỗi nhớ scanner.next() để bỏ token sai, tránh vòng lặp vô hạn.",
    pitfalls: "Token sai không bị tiêu thụ khi ném exception nên vòng lặp nhập liệu dễ treo.",
    code: `while (!sc.hasNextInt()) { System.out.println("Nhập số nguyên"); sc.next(); }
int n = sc.nextInt();`,
  },
  {
    name: "ArrayStoreException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Gán phần tử kiểu sai vào mảng đối tượng do tính covariant của mảng.",
    thrownBy: "Object[] a = new String[1]; a[0] = 1;",
    whenToThrow: "Không tự ném.",
    handling: "Dùng generics/List thay mảng đối tượng; tránh ép mảng sang kiểu cha.",
    pitfalls: "Mảng covariant nhưng generics thì invariant nên List<Object> không nhận List<String>.",
    code: `Object[] arr = new String[1];
// arr[0] = Integer.valueOf(1);         // ArrayStoreException lúc chạy`,
  },
  {
    name: "NegativeArraySizeException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Tạo mảng với kích thước âm.",
    thrownBy: "new int[n] khi n < 0.",
    whenToThrow: "Không tự ném; validate n trước khi cấp phát.",
    handling: "Kiểm tra giá trị đầu vào, đặc biệt khi n lấy từ input hoặc phép tính có thể tràn số.",
    pitfalls: "Tràn số khi nhân kích thước có thể ra số âm.",
    code: `if (n < 0) throw new IllegalArgumentException("n phải >= 0");
int[] a = new int[n];`,
  },
  {
    name: "DateTimeException",
    pkg: "java.time",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Lỗi chung của API ngày giờ java.time. Lớp con DateTimeParseException khi parse chuỗi sai.",
    thrownBy: "LocalDate.of(2024, 2, 30), LocalDate.parse(\"abc\"), ZoneId.of(\"Sai/Zone\"), TemporalAdjuster không hợp lệ.",
    whenToThrow: "Hiếm; dùng khi viết tiện ích thời gian riêng.",
    handling: "Catch DateTimeParseException khi parse input người dùng; truyền DateTimeFormatter tường minh với Locale và múi giờ.",
    pitfalls: "Không phụ thuộc múi giờ máy chủ; dùng Clock để dễ test.",
    code: `try {
    LocalDate d = LocalDate.parse(input, DateTimeFormatter.ISO_LOCAL_DATE);
} catch (DateTimeParseException e) {
    throw new IllegalArgumentException("Ngày không hợp lệ: " + input, e);
}`,
  },
  {
    name: "UncheckedIOException",
    pkg: "java.io",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Bọc IOException (checked) thành unchecked để dùng trong lambda/stream hoặc API không cho throws.",
    thrownBy: "Files.lines/list/walk khi lỗi đọc trong quá trình duyệt stream, BufferedReader.lines().",
    whenToThrow: "Trong lambda: catch IOException rồi throw new UncheckedIOException(e).",
    handling: "Ở tầng trên, bắt UncheckedIOException và getCause() để lấy IOException gốc.",
    pitfalls: "Nhớ đóng stream (Files.lines) bằng try-with-resources.",
    code: `try (Stream<String> lines = Files.lines(path)) {
    return lines.filter(l -> !l.isBlank()).toList();
} catch (UncheckedIOException e) {
    throw e.getCause() instanceof IOException io ? new StorageException("Đọc lỗi", io) : e;
} catch (IOException e) {
    throw new StorageException("Mở file lỗi", e);
}`,
  },
  {
    name: "SecurityException",
    pkg: "java.lang",
    kind: "unchecked",
    parent: "RuntimeException",
    purpose: "Vi phạm chính sách bảo mật (SecurityManager đã deprecated for removal, nay hay gặp ở reflection module, JAR signing).",
    thrownBy: "Truy cập reflection vào module đóng, nạp class từ JAR bị ký sai.",
    whenToThrow: "Khuyến nghị dùng exception riêng của framework (Spring Security AccessDeniedException) thay vì SecurityException.",
    handling: "Mở module bằng --add-opens khi bắt buộc; sửa quyền truy cập.",
    pitfalls: "Đừng dùng SecurityException cho phân quyền ứng dụng.",
    code: `// Spring: ném AccessDeniedException để Spring Security xử lý thành HTTP 403
throw new org.springframework.security.access.AccessDeniedException("Không đủ quyền");`,
  },

  // ───────────── CHECKED ─────────────
  {
    name: "IOException",
    pkg: "java.io",
    kind: "checked",
    parent: "Exception",
    purpose: "Lỗi vào/ra chung: file, stream, socket. Cha của FileNotFoundException, EOFException, SocketException...",
    thrownBy: "Files.readAllBytes, InputStream.read, Socket, Reader/Writer.",
    whenToThrow: "Khi cài API I/O mà lỗi môi trường là thường xuyên và caller cần quyết định (retry, fallback).",
    handling: "try-with-resources; retry có giới hạn với lỗi tạm thời (mạng); log context (đường dẫn); bọc thành exception nghiệp vụ ở ranh giới tầng.",
    pitfalls: "Quên đóng tài nguyên; catch rỗng; nhầm lẫn giữa EOF và lỗi thật.",
    code: `public String readConfig(Path p) {
    try {
        return Files.readString(p, StandardCharsets.UTF_8);
    } catch (NoSuchFileException e) {
        throw new ConfigMissingException("Thiếu file cấu hình: " + p, e);
    } catch (IOException e) {
        throw new ConfigReadException("Không đọc được: " + p, e);
    }
}`,
  },
  {
    name: "FileNotFoundException",
    pkg: "java.io",
    kind: "checked",
    parent: "IOException",
    purpose: "Không mở được file (không tồn tại, là thư mục, không đủ quyền).",
    thrownBy: "new FileInputStream/FileReader/PrintWriter(path). NIO.2 dùng NoSuchFileException/AccessDeniedException cụ thể hơn.",
    whenToThrow: "Hiếm; ưu tiên NIO.2.",
    handling: "Kiểm tra Files.exists trước chỉ để thông báo thân thiện (vẫn có race condition TOCTOU); luôn vẫn catch exception khi mở.",
    pitfalls: "Thông báo của exception không phân biệt rõ nguyên nhân; NIO.2 chi tiết hơn.",
    code: `try (var in = new FileInputStream(path)) { /* ... */ }
catch (FileNotFoundException e) { log.warn("Không thấy file {}", path); }`,
  },
  {
    name: "SQLException",
    pkg: "java.sql",
    kind: "checked",
    parent: "Exception",
    purpose: "Lỗi truy cập cơ sở dữ liệu qua JDBC: có getSQLState(), getErrorCode(), getNextException() (chuỗi lỗi).",
    thrownBy: "DriverManager.getConnection, Statement.execute*, ResultSet.next, Connection.commit...",
    whenToThrow: "Không tự ném; chỉ bọc/chuyển đổi.",
    handling: "Phân loại bằng SQLState: 23xxx ràng buộc, 40001 serialization/deadlock (retry), 08xxx lỗi kết nối. Rollback khi lỗi; dùng try-with-resources đóng Connection/Statement/ResultSet. Spring dịch sang DataAccessException.",
    pitfalls: "Không đóng ResultSet/Statement gây rò rỉ; log câu SQL kèm tham số nhạy cảm.",
    code: `try (Connection c = ds.getConnection();
     PreparedStatement ps = c.prepareStatement("INSERT INTO users(email) VALUES (?)")) {
    ps.setString(1, email);
    ps.executeUpdate();
} catch (SQLException e) {
    if ("23505".equals(e.getSQLState())) {          // unique_violation (PostgreSQL)
        throw new DuplicateEmailException(email, e);
    }
    throw new DataAccessException("Lỗi DB", e) {};
}`,
  },
  {
    name: "InterruptedException",
    pkg: "java.lang",
    kind: "checked",
    parent: "Exception",
    purpose: "Thread đang block (sleep, wait, join, queue.take, lock.lockInterruptibly) bị thread khác ngắt. Là cơ chế hủy hợp tác (cooperative cancellation).",
    thrownBy: "Thread.sleep, Object.wait, Thread.join, BlockingQueue.put/take, Future.get, CountDownLatch.await.",
    whenToThrow: "Khi cài method blocking, hãy khai báo throws InterruptedException để caller hủy được.",
    handling: "Không nuốt. Hoặc ném tiếp, hoặc gọi Thread.currentThread().interrupt() rồi dọn dẹp và thoát. ExecutorService.shutdownNow() ngắt các worker.",
    pitfalls: "Ném InterruptedException sẽ xóa cờ interrupted; nếu catch mà không khôi phục thì tầng trên không biết đã bị ngắt.",
    code: `public void worker() {
    try {
        while (true) {
            Task t = queue.take();          // block, có thể bị ngắt
            handle(t);
        }
    } catch (InterruptedException e) {
        Thread.currentThread().interrupt(); // khôi phục cờ ngắt
        log.info("Worker dừng theo yêu cầu");
    }
}`,
  },
  {
    name: "ExecutionException",
    pkg: "java.util.concurrent",
    kind: "checked",
    parent: "Exception",
    purpose: "Bọc exception thực sự mà task bất đồng bộ đã ném khi bạn gọi Future.get().",
    thrownBy: "Future.get, FutureTask.get, ExecutorService.invokeAny. CompletableFuture.get cũng bọc.",
    whenToThrow: "Không tự ném.",
    handling: "Gọi getCause() để lấy lỗi gốc và phân loại; cân nhắc cancel các task còn lại.",
    pitfalls: "Quên get() làm lỗi biến mất; CompletableFuture.join ném CompletionException (unchecked).",
    code: `try {
    return future.get(5, TimeUnit.SECONDS);
} catch (ExecutionException e) {
    throw new ServiceException("Task lỗi", e.getCause());
} catch (TimeoutException e) {
    future.cancel(true);
    throw new ServiceException("Quá thời gian chờ", e);
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();
    throw new ServiceException("Bị ngắt", e);
}`,
  },
  {
    name: "TimeoutException",
    pkg: "java.util.concurrent",
    kind: "checked",
    parent: "Exception",
    purpose: "Một thao tác có thời hạn chờ đã hết thời gian.",
    thrownBy: "Future.get(timeout), CompletableFuture.orTimeout, CyclicBarrier.await(timeout), Exchanger.",
    whenToThrow: "Khi cài API blocking có timeout riêng.",
    handling: "Hủy task (cancel), ghi nhận, fallback hoặc retry với backoff; dùng circuit breaker cho dịch vụ ngoài.",
    pitfalls: "Timeout không dừng task đang chạy nếu không cancel/ngắt được.",
    code: `try {
    return future.get(2, TimeUnit.SECONDS);
} catch (TimeoutException e) {
    future.cancel(true);
    return fallback();
}`,
  },
  {
    name: "ClassNotFoundException",
    pkg: "java.lang",
    kind: "checked",
    parent: "ReflectiveOperationException",
    purpose: "Nạp class động theo tên chuỗi nhưng không tìm thấy trong classpath.",
    thrownBy: "Class.forName(\"...\"), ClassLoader.loadClass, JDBC driver cũ nạp bằng tên.",
    whenToThrow: "Không tự ném.",
    handling: "Kiểm tra tên đầy đủ và dependency; dùng ServiceLoader hoặc DI thay vì nạp theo chuỗi.",
    pitfalls: "Khác NoClassDefFoundError (Error, thiếu lúc chạy dù có lúc compile).",
    code: `try {
    Class<?> c = Class.forName("com.acme.plugin.CsvExporter");
    Exporter e = (Exporter) c.getDeclaredConstructor().newInstance();
} catch (ReflectiveOperationException ex) {
    throw new PluginLoadException("Không nạp được plugin", ex);
}`,
  },
  {
    name: "CloneNotSupportedException",
    pkg: "java.lang",
    kind: "checked",
    parent: "Exception",
    purpose: "Gọi Object.clone() trên class không implements Cloneable.",
    thrownBy: "super.clone() trong class không đánh dấu Cloneable.",
    whenToThrow: "Không nên cài clone; dùng copy constructor hoặc factory.",
    handling: "Ưu tiên copy constructor / record / static factory thay clone.",
    pitfalls: "clone() mặc định shallow copy; Effective Java khuyến cáo tránh Cloneable.",
    code: `public record Point(int x, int y) {
    public Point withX(int nx) { return new Point(nx, y); }   // thay thế clone
}`,
  },
  {
    name: "ParseException",
    pkg: "java.text",
    kind: "checked",
    parent: "Exception",
    purpose: "Lỗi phân tích chuỗi của API java.text cũ (SimpleDateFormat, NumberFormat).",
    thrownBy: "SimpleDateFormat.parse, NumberFormat.parse, DecimalFormat.parse.",
    whenToThrow: "Khi viết parser riêng và muốn báo vị trí lỗi (getErrorOffset).",
    handling: "Ưu tiên java.time (DateTimeFormatter, thread-safe) thay SimpleDateFormat (không thread-safe).",
    pitfalls: "SimpleDateFormat dùng chung giữa các thread gây lỗi ngẫu nhiên.",
    code: `try {
    Date d = new SimpleDateFormat("yyyy-MM-dd").parse(s);
} catch (ParseException e) {
    log.warn("Sai định dạng tại vị trí {}", e.getErrorOffset());
}`,
  },

  // ───────────── ERROR ─────────────
  {
    name: "OutOfMemoryError",
    pkg: "java.lang",
    kind: "error",
    parent: "VirtualMachineError",
    purpose: "JVM không thể cấp phát thêm bộ nhớ và GC không giải phóng đủ. Có nhiều biến thể thông điệp: Java heap space, Metaspace, GC overhead limit exceeded, unable to create native thread, Direct buffer memory.",
    thrownBy: "new object/array khi heap đầy; tạo quá nhiều thread/class; ByteBuffer.allocateDirect; cache không giới hạn.",
    whenToThrow: "Không bao giờ tự ném.",
    handling: "Thu heap dump (-XX:+HeapDumpOnOutOfMemoryError), phân tích bằng Eclipse MAT, tìm leak (static collection, ThreadLocal, listener không hủy, cache vô hạn); giới hạn kích thước cache; stream dữ liệu lớn thay vì nạp hết; tune -Xmx, -XX:MaxMetaspaceSize.",
    pitfalls: "Catch OOM và chạy tiếp thường không an toàn; container (Docker) cần đặt -XX:MaxRAMPercentage để heap phù hợp memory limit.",
    code: `// java -Xmx512m -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/tmp/dump.hprof -jar app.jar
// Tránh: static Map<String, byte[]> CACHE = new HashMap<>();   // phình vô hạn
Cache<String, byte[]> cache = Caffeine.newBuilder().maximumSize(10_000).build();`,
  },
  {
    name: "StackOverflowError",
    pkg: "java.lang",
    kind: "error",
    parent: "VirtualMachineError",
    purpose: "Call stack của thread đầy (mặc định khoảng 512KB–1MB, chỉnh bằng -Xss).",
    thrownBy: "Đệ quy vô hạn hoặc rất sâu; vòng gọi toString/equals/hashCode giữa các object tham chiếu lẫn nhau (quan hệ hai chiều JPA).",
    whenToThrow: "Không bao giờ tự ném.",
    handling: "Thêm base case; chuyển đệ quy thành vòng lặp hoặc stack tường minh; cắt vòng tham chiếu trong toString (@ToString.Exclude); tăng -Xss chỉ là giải pháp tạm.",
    pitfalls: "Lombok @Data trên entity quan hệ hai chiều gây StackOverflow trong toString/hashCode.",
    code: `// DFS đệ quy sâu => chuyển sang stack tường minh
Deque<Node> stack = new ArrayDeque<>();
stack.push(root);
while (!stack.isEmpty()) {
    Node n = stack.pop();
    visit(n);
    for (Node c : n.children()) stack.push(c);
}`,
  },
  {
    name: "NoClassDefFoundError",
    pkg: "java.lang",
    kind: "error",
    parent: "LinkageError",
    purpose: "Class có mặt khi compile nhưng không nạp/khởi tạo được lúc chạy.",
    thrownBy: "Thiếu JAR trong classpath, xung đột phiên bản dependency, hoặc lỗi trong static initializer trước đó (ExceptionInInitializerError).",
    whenToThrow: "Không tự ném.",
    handling: "mvn dependency:tree để tìm xung đột; kiểm tra classpath/shading; xem log lỗi static init đầu tiên.",
    pitfalls: "Thông báo Could not initialize class nghĩa là lần khởi tạo đầu đã lỗi.",
    code: `// mvn dependency:tree -Dincludes=org.slf4j
// Kiểm tra static init:
class Config { static final Props P = load(); /* nếu load() ném lỗi => ExceptionInInitializerError */ }`,
  },
  {
    name: "ExceptionInInitializerError",
    pkg: "java.lang",
    kind: "error",
    parent: "LinkageError",
    purpose: "Exception xảy ra trong static initializer hoặc khởi tạo biến static; getCause() là exception gốc.",
    thrownBy: "Khối static {} hoặc static field khởi tạo ném exception.",
    whenToThrow: "Không tự ném.",
    handling: "Đọc getCause(); tránh logic nặng/ có thể lỗi trong static init; dùng lazy holder hoặc DI.",
    pitfalls: "Lần truy cập sau của class sẽ là NoClassDefFoundError.",
    code: `class Settings {
    static final Map<String,String> DEFAULTS = Map.of("a", null); // NPE => ExceptionInInitializerError
}`,
  },
  {
    name: "AssertionError",
    pkg: "java.lang",
    kind: "error",
    parent: "Error",
    purpose: "Một assertion (assert) thất bại, hoặc invariant không thể xảy ra bị vi phạm.",
    thrownBy: "assert condition : message (khi chạy với -ea); JUnit/AssertJ ném AssertionError khi test fail.",
    whenToThrow: "Đánh dấu nhánh 'không thể xảy ra': throw new AssertionError(\"unreachable\"). Trong test framework.",
    handling: "Là lỗi lập trình, không catch. assert mặc định tắt ở production nên không dùng cho validate dữ liệu.",
    pitfalls: "Không đặt side effect trong assert vì có thể bị tắt.",
    code: `switch (type) {
    case A -> handleA();
    case B -> handleB();
    default -> throw new AssertionError("Không thể tới đây: " + type);
}`,
  },
];
