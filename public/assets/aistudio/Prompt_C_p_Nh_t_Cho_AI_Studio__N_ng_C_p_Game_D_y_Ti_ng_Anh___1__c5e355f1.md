# PROMPT CẬP NHẬT (UPDATE) CHO DỰ ÁN ĐÃ TẠO TRÊN GOOGLE AI STUDIO
*(Sao chép toàn bộ nội dung từ phần "YÊU CẦU CẬP NHẬT NÂNG CẤP" trở xuống và dán trực tiếp vào đúng cuộc trò chuyện/dự án game hôm qua trên Google AI Studio)*

---

## YÊU CẦU CẬP NHẬT NÂNG CẤP HỆ THỐNG ĐỀ KIỂM TRA TIẾNG ANH CHƠI LIỀN MẠCH

Hãy cập nhật dự án game hiện tại để hỗ trợ dạy & ôn tập Tiếng Anh theo nhiều **Lớp học** và nhiều **Bài kiểm tra (Topics)** trên màn hình Laptop & Tivi 16:9, với trải nghiệm **bấm chọn Bài kiểm tra là chơi xuyên suốt toàn bộ đề ngay lập tức**.

### 0. NGUYÊN TẮC BẮT BUỘC: GIỮ NGUYÊN 100% NỀN TẢNG CŨ
* **TUYỆT ĐỐI KHÔNG THAY ĐỔI** danh sách 12 quái thú gốc + 12 dạng tiến hóa, mã ID (`forest_01` $\rightarrow$ `cosmos_03_evo`), tên tiếng Việt, cốt truyện, hệ nguyên tố và toàn bộ đường dẫn tài nguyên trong `assetsConfig.ts` (`/assets/monsters/...`, `/assets/backgrounds/...`, `/assets/ui/...`, `/assets/audio/...`).
* **GIỮ NGUYÊN** bố cục 16:9 không thanh cuộn (`h-screen w-screen overflow-hidden`), cơ chế Fallback SVG & Web Audio, chuỗi hiệu ứng ném cầu 6 nhịp, Cut-in Boss, Monster Dex, Cửa hàng, điều khiển Bàn phím (`1–4`, `Q/W/E`, `F`, `M`, `Esc`) & Tay cầm (Gamepad).
* **Xử lý an toàn `localStorage`:** Khi nâng cấp cấu trúc dữ liệu mới, tự động tương thích dữ liệu cũ để không gây lỗi trắng màn hình.

---

### 1. CẤU TRÚC NGÂN HÀNG ĐỀ: MỖI BÀI KIỂM TRA LÀ 1 CHỦ ĐỀ CHƠI XUYÊN SUỐT
Tổ chức ngân hàng câu hỏi theo cấu trúc đơn giản, nhanh gọn cho giáo viên:
```ts
interface QuestionItem {
  id: string;
  className: string;     // Cấp 1: Lớp học (VD: "Lớp 9SE1", "Lớp 8A"...)
  testName: string;      // Cấp 2: Tên Bài kiểm tra / Topic trọn gói (VD: "Ôn tập Unit 4, 5, 6, 7, 8")
  section: string;       // Nhãn loại bài CHỈ ĐỂ HIỂN THỊ trên thẻ câu hỏi (VD: "Unit 7 • Tìm lỗi sai", "Unit 8 • Word Form")
  difficulty: 1 | 2 | 3; // 1: Thường, 2: Hiếm, 3: Boss
  question: string;      // Nội dung câu hỏi (Tiếng Anh)
  optionA: string;       // Đáp án A (Tiếng Anh)
  optionB: string;       // Đáp án B (Tiếng Anh)
  optionC: string;       // Đáp án C (Tiếng Anh)
  optionD: string;       // Đáp án D (Tiếng Anh)
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;   // Giải thích ngữ pháp ngắn gọn (Tiếng Việt)
}
```
* **CHƠI XUYÊN SUỐT KHÔNG CHIA CẮT PHẦN:**
  * Mỗi **Bài kiểm tra (`testName`)** gộp trọn toàn bộ các dạng bài (Từ vựng, Ngữ pháp, Viết lại câu, Tìm lỗi sai, Word Form, Cụm động từ...) thành **một gói duy nhất**.
  * **KHÔNG** bắt người chơi phải chọn riêng phần Từ vựng, chơi xong lại thoát ra chọn phần Ngữ pháp. Chỉ cần chọn **Lớp** $\rightarrow$ bấm vào **Bài kiểm tra** là hệ thống tự động cho chơi xuyên suốt toàn bộ các câu hỏi trong bài kiểm tra đó!
  * Trường `section` chỉ dùng làm **nhãn hiển thị nhỏ** ngay phía trên câu hỏi trong trận đấu để học sinh biết yêu cầu câu hiện tại (ví dụ: *Unit 7 • Tìm lỗi sai* hoặc *Unit 8 • Word Form*).
* **Chuẩn Parser CSV RFC-4180 (Rất quan trọng):** Nâng cấp bộ đọc file `.csv` (UTF-8) xử lý chuẩn các ô bọc ngoặc kép `"..."`, dấu phẩy nằm bên trong tên bài kiểm tra / câu hỏi / đáp án và dấu ngoặc kép đôi `""`.
* **Tự động nạp file CSV mặc định:** Khi game khởi động, tự động `fetch('/assets/data/questions.csv')`. Nếu file tồn tại, nạp tự động vào ngân hàng đề (vẫn giữ các đề giáo viên đã tự nhập thêm trong `localStorage`).
* **Dữ liệu mẫu dự phòng (Fallback):** Nhúng sẵn ít nhất 12 câu Tiếng Anh mẫu gộp chung trong 1 bài kiểm tra **`Lớp 9SE1` $\rightarrow$ `Ôn tập Unit 4, 5, 6, 7, 8`** (đủ các dạng Trắc nghiệm, Viết lại câu, Tìm lỗi sai, Word Form, Phrasal Verbs) để chạy ngay cả khi chưa đặt file CSV ngoài.

---

### 2. LUỒNG CHỌN ĐỀ 1 CHẠM & TÁCH ĐỘC LẬP 4 BẢN ĐỒ SĂN THÚ
* Gỡ bỏ ràng buộc cứng chủ đề cũ trên 4 vùng đất. 4 vùng đất (*Đảo Rừng Nguyên Sinh, Thành Phố Tân Kỹ Thuật, Đỉnh Tuyết Vĩnh Cửu, Đền Cổ Tinh Không*) là **4 Bản đồ Săn Quái Thú độc lập** — chọn bất kỳ Bài kiểm tra nào cũng có thể vào cả 4 vùng đất để săn đủ 12 loài quái thú.
* **Luồng chọn đề siêu nhanh (chỉ 2 bước: Lớp $\rightarrow$ Bấm Bài kiểm tra là chơi luôn):**
  * **Ở Màn hình Tiêu đề (Title Screen):** Góc dưới trái hiển thị thẻ **Bài kiểm tra đang chọn** (Tên Lớp + Tên Bài kiểm tra + Tổng số câu hỏi, VD: *Lớp 9SE1 • Ôn tập Unit 4, 5, 6, 7, 8 — 103 câu*) kèm nút **Đổi Bài Kiểm Tra** (mở bảng chọn nhanh gồm danh sách Lớp và các thẻ Bài kiểm tra; bấm vào thẻ Bài kiểm tra là kích hoạt ngay).
  * **Ở Bản đồ Thế giới (World Map):** Phía trên cùng chỉ có 1 thanh gọn gồm: Dropdown **Chọn Lớp** $\rightarrow$ Dropdown **Chọn Bài kiểm tra** (KHÔNG thêm bộ lọc chọn phần từ vựng/ngữ pháp gây rườm rà) + nút chuyển nhanh **Trộn ngẫu nhiên / Theo thứ tự đề**.
* **Cơ chế bốc câu hỏi liền mạch:**
  * Chơi liên tục qua tất cả câu hỏi trong Bài kiểm tra đang chọn, tự động đánh dấu các câu đã hỏi trong phiên để **không bao giờ lặp lại câu cũ** cho đến khi đi hết toàn bộ bài kiểm tra (có bộ đếm tiến độ gọn gàng: VD *Đã làm: 14 / 103 câu*).
  * Ở chế độ **Trộn ngẫu nhiên** (mặc định): ưu tiên bốc `difficulty 1` cho thú Thường, `2` cho thú Hiếm, `3` cho Boss; nếu hết câu đúng độ khó đó thì tự lấy mượt các câu chưa làm khác trong cùng Bài kiểm tra.
  * Ở chế độ **Theo thứ tự đề**: chạy lần lượt đúng thứ tự từ câu 1 đến câu cuối của bài kiểm tra (rất tiện khi giáo viên muốn chữa bài lần lượt theo phiếu bài tập của học sinh).

---

### 3. HIỂN THỊ CHUYÊN BIỆT ĐỀ TIẾNG ANH TRÊN TIVI 16:9 & PHÁT ÂM (TTS)
Nâng cấp **Bảng Câu Hỏi JRPG** trong màn hình Sân khấu Bắt thú (`Battle / Quiz Stage`):
1. **Nhãn thông tin gọn:** Dòng nhãn nhỏ phía trên câu hỏi hiển thị: `[Tên Bài Kiểm Tra] • [Nhãn dạng bài section] • [Câu X / Tổng số câu]`.
2. **Định dạng thông minh giúp học sinh ngồi cuối lớp nhìn lên Tivi đọc cực rõ:**
   * **Tìm lỗi sai (`[A]`, `[B]`, `[C]`, `[D]`):** Tự động tô sáng nổi bật các nhãn `[A] [B] [C] [D]` (màu vàng/cyan) kèm gạch chân từ/cụm từ ngay sau nhãn.
   * **Word Form (`(TỪ IN HOA)`):** Tự động tách từ gốc trong ngoặc ở cuối câu (như `(CONSERVE)`, `(HOSPITAL)`) thành huy hiệu (*pill badge*) màu nổi bật.
   * **Viết lại câu (`=>` hoặc `⇒`):** Tự động ngắt thành 2 dòng rõ ràng: Dòng 1 là câu gốc, Dòng 2 là câu viết lại kèm mũi tên nổi bật.
   * **Tự động co giãn cỡ chữ (Smart Auto-Scale):** Câu hỏi & đáp án ngắn hiển thị chữ lớn (`26px–32px`), câu viết lại dài tự động giảm cỡ chữ hợp lý (`18px–22px`, tự xuống dòng gọn trong ô) để **không bao giờ tràn hay mất chữ trên màn hình 16:9**.
3. **Tích hợp Phát âm Tiếng Anh chuẩn (Web Speech API – TTS):**
   * Thêm nút **Loa Phát âm (`[R]`)** ngay góc khung câu hỏi để đọc to câu hỏi Tiếng Anh (ưu tiên giọng `en-US` / `en-GB`, tự động lược bỏ ký hiệu `______`, `[A]`, `=>` khi đọc).
   * Bấm phím **`R`** bất kỳ lúc nào trong trận để nghe đọc lại.

---

### 4. NÂNG CẤP MÀN HÌNH "QUẢN LÝ LỚP HỌC & BÀI KIỂM TRA"
Thay thế màn hình Quản lý Câu hỏi cũ bằng giao diện 2 cột trực quan (nằm gọn khung 16:9, chỉ cuộn bên trong danh sách):
* **Cột trái – Lớp học & Các Bài kiểm tra:**
  * Liệt kê từng **Lớp học** và danh sách **Bài kiểm tra** bên trong kèm tổng số câu.
  * Nút **+ Tạo Lớp mới**, **+ Tạo Bài kiểm tra mới**, đổi tên, xóa, và nút **Chơi ngay bài này** (chọn làm đề đang chơi và chuyển thẳng ra Bản đồ săn thú chỉ bằng 1 click).
* **Cột phải – Danh sách câu hỏi trong Bài kiểm tra:**
  * Ô tìm kiếm nhanh, nút **+ Thêm câu hỏi mới** (nhập đủ: Lớp, Bài kiểm tra, Nhãn dạng bài `section`, Độ khó 1–3, Câu hỏi, 4 đáp án A–D, Đáp án đúng, Giải thích tiếng Việt), nút **Sửa / Xóa** từng câu.
* **Nhập & Xuất file `.csv` / `.json` siêu tiện cho giáo viên:**
  * **Nhập file `.csv` / `.json` (2 chế độ):**
    1. **Thêm vào ngân hàng (Append / Merge – mặc định):** Nạp thêm file đề kiểm tra của lớp mới hoặc bổ sung thêm câu vào bài kiểm tra hiện có mà không làm mất các đề cũ (tự bỏ qua câu trùng `id`).
    2. **Thay thế toàn bộ (Replace):** Xóa dữ liệu cũ và nạp mới hoàn toàn từ file.
  * Nút **Tải file mẫu `.csv` (12 cột)** và nút **Xuất `.csv` / `.json`** để sao lưu.

---

### 5. CHẾ ĐỘ GIÁO VIÊN & CÀI ĐẶT DẠY HỌC TRÊN TIVI
Bổ sung các tùy chọn sau vào màn hình **Cài đặt (Settings)**:
1. **Chế độ Giáo viên (Teacher Pause Mode – Bật/Tắt):** Khi bật, nếu học sinh trả lời **SAI** (hoặc hết giờ), bảng **Đáp án đúng + Giải thích ngữ pháp Tiếng Việt** sẽ **dừng chờ** để thầy/cô giảng bài cho cả lớp, chỉ chuyển sang lượt tiếp theo khi bấm **`Space` / `Enter` / nút Tiếp tục**.
2. **Thứ tự câu hỏi trong Bài kiểm tra:** Chọn **Trộn ngẫu nhiên toàn đề** (mặc định) hoặc **Chạy lần lượt theo thứ tự phiếu bài tập**.
3. **Thời gian trả lời:** Cho phép chọn `15s`, `25s`, `40s`, hoặc `Không giới hạn (Tắt đồng hồ)`.
4. **Giọng đọc Tiếng Anh (TTS):** Chỉnh âm lượng giọng đọc, tốc độ đọc (`0.8x Chậm` / `1.0x Chuẩn`), và bật/tắt **Tự động đọc câu hỏi**.
5. **Chế độ Thi Đấu 2 Đội trên Tivi (Party Mode):** Cho phép đặt tên 2 đội (VD: *Tổ 1 vs Tổ 2*), chọn số vòng (`10 / 16 / 24 câu`) và dùng ngay **Bài kiểm tra đang chọn** để thi đấu xuyên suốt không bị ngắt quãng.