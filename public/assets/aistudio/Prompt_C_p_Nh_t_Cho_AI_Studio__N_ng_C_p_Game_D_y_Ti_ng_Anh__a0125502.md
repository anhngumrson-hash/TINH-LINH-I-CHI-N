# PROMPT CẬP NHẬT (UPDATE) CHO DỰ ÁN ĐÃ TẠO TRÊN GOOGLE AI STUDIO
*(Sao chép toàn bộ nội dung từ phần "YÊU CẦU CẬP NHẬT NÂNG CẤP" trở xuống và dán trực tiếp vào đúng cuộc trò chuyện/dự án game hôm qua trên Google AI Studio)*

---

## YÊU CẦU CẬP NHẬT NÂNG CẤP HỆ THỐNG CÂU HỎI TIẾNG ANH ĐA LỚP & BÀI KIỂM TRA

Hãy cập nhật dự án game hiện tại để chuyển đổi thành **Game Dạy & Học Tiếng Anh theo nhiều Lớp học và nhiều Bài kiểm tra (Topics)** trên màn hình Laptop & Tivi 16:9.

### 0. NGUYÊN TẮC BẮT BUỘC: GIỮ NGUYÊN 100% NỀN TẢNG CŨ
* **TUYỆT ĐỐI KHÔNG THAY ĐỔI** danh sách 12 quái thú gốc + 12 dạng tiến hóa, mã ID (`forest_01` $\rightarrow$ `cosmos_03_evo`), tên tiếng Việt, cốt truyện, hệ nguyên tố và toàn bộ đường dẫn tài nguyên trong `assetsConfig.ts` (`/assets/monsters/...`, `/assets/backgrounds/...`, `/assets/ui/...`, `/assets/audio/...`).
* **GIỮ NGUYÊN** bố cục 16:9 không thanh cuộn (`h-screen w-screen overflow-hidden`), cơ chế Fallback SVG & Web Audio, chuỗi hiệu ứng ném cầu 6 nhịp, Cut-in Boss, Monster Dex, Cửa hàng, điều khiển Bàn phím (`1–4`, `Q/W/E`, `F`, `M`, `Esc`) & Tay cầm (Gamepad).
* **Xử lý an toàn `localStorage`:** Khi nâng cấp cấu trúc dữ liệu mới, tự động kiểm tra và tương thích/di chuyển dữ liệu cũ để không gây lỗi trắng màn hình trên trình duyệt đã lưu bản hôm qua.

---

### 1. NÂNG CẤP CẤU TRÚC NGÂN HÀNG ĐỀ 3 CẤP & CHUẨN CSV 12 CỘT
Cập nhật kiểu dữ liệu câu hỏi sang cấu trúc 3 cấp thực tế của giáo viên Tiếng Anh:
```ts
interface QuestionItem {
  id: string;
  className: string;     // Cấp 1: Lớp học (VD: "Lớp 9SE1", "Lớp 8A"...)
  testName: string;      // Cấp 2: Bài kiểm tra / Topic (VD: "Unit 7: Natural Wonders of the World")
  section: string;       // Cấp 3: Phần bài tập (VD: "1. Trắc nghiệm", "2. Viết lại câu", "3. Tìm lỗi sai", "4. Word Form")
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
* **Chuẩn Parser CSV RFC-4180 (Rất quan trọng):** Nâng cấp bộ đọc file `.csv` (UTF-8) xử lý chuẩn các ô có dấu ngoặc kép `"..."`, dấu phẩy bên trong câu hỏi/đáp án và dấu ngoặc kép lồng nhau `""` (vì câu tường thuật Tiếng Anh chứa rất nhiều dấu ngoặc kép và dấu phẩy).
* **Tự động nạp file CSV mặc định:** Khi game khởi động, tự động `fetch('/assets/data/questions.csv')`. Nếu file tồn tại, nạp tự động vào ngân hàng đề (ưu tiên giữ lại các lớp/bài kiểm tra người dùng đã tự thêm trong `localStorage`).
* **Dữ liệu mẫu dự phòng (Fallback):** Thay bộ câu hỏi tiếng Việt cũ bằng tối thiểu 12 câu Tiếng Anh mẫu của **`Lớp 9SE1`** (chia làm 2 bài: *Unit 7: Natural Wonders of the World* và *Unit 8: Tourism*, đủ cả 4 phần *Trắc nghiệm, Viết lại câu, Tìm lỗi sai, Word Form*) để chạy ngay cả khi chưa có file CSV ngoài.

---

### 2. TÁCH ĐỘC LẬP 4 VÙNG ĐẤT ANIME VỚI CHỦ ĐỀ CÂU HỎI
* Gỡ bỏ ràng buộc cứng chủ đề cũ trên 4 vùng đất. 4 vùng đất (*Đảo Rừng Nguyên Sinh, Thành Phố Tân Kỹ Thuật, Đỉnh Tuyết Vĩnh Cửu, Đền Cổ Tinh Không*) nay là **4 Bản đồ Săn Quái Thú độc lập**.
* **Bộ chọn Bài Kiểm Tra Đang Chơi (Active Test Selector):**
  * **Ở Màn hình Tiêu đề (Title Screen):** Hiển thị một thẻ gọn đẹp ở góc dưới trái báo rõ **Lớp & Bài kiểm tra đang chọn + Tổng số câu hỏi**, kèm nút **Đổi Lớp / Đổi Đề nhanh**.
  * **Ở Bản đồ Thế giới (World Map):** Thêm 1 thanh chọn nhỏ gọn phía trên cùng (1 dòng, không phá bố cục 16:9) gồm 3 bộ lọc liên kết nhau:
    1. **Chọn Lớp (`className`)**
    2. **Chọn Bài kiểm tra (`testName` / Topic):** Cho phép chọn 1 bài hoặc tick chọn gộp nhiều bài ôn tập cùng lúc.
    3. **Chọn Phần bài tập (`section`):** Mặc định là *"Tất cả các phần (Trộn đề)"* hoặc lọc riêng từng phần (*Trắc nghiệm / Viết lại câu / Tìm lỗi sai / Word Form...*).
* **Logic bốc câu hỏi thông minh:** Khi người chơi vào bất kỳ vùng đất nào để săn thú, game lấy câu hỏi từ chính **Bài kiểm tra đang chọn** (ưu tiên `difficulty 1` cho thú Thường, `2` cho thú Hiếm, `3` cho Boss; nếu Bài kiểm tra không đủ câu đúng mức độ khó đó thì tự động lấy các câu còn lại trong cùng Bài kiểm tra và tránh lặp lại liên tiếp).

---

### 3. HIỂN THỊ CHUYÊN BIỆT ĐỀ TIẾNG ANH TRÊN TIVI 16:9 & PHÁT ÂM (TTS)
Nâng cấp **Bảng Câu Hỏi JRPG** trong màn hình Sân khấu Bắt thú (`Battle / Quiz Stage`):
1. **Nhãn thông tin đề:** Thêm 1 dòng nhãn nhỏ phía trên câu hỏi hiển thị: `[Tên Bài Kiểm Tra] • [Phần bài tập]` (VD: *Unit 7: Natural Wonders • 3. Tìm lỗi sai*).
2. **Định dạng thông minh cho các dạng đề Tiếng Anh Việt Nam (đọc cực rõ từ xa trên Tivi):**
   * **Tìm lỗi sai (`[A]`, `[B]`, `[C]`, `[D]`):** Tự động nhận diện và tô sáng nổi bật (badge màu vàng/cyan + gạch chân từ ngay sau nhãn) để học sinh ngồi cuối lớp nhìn thấy rõ vị trí A, B, C, D.
   * **Word Form (`(TỪ IN HOA)`):** Tự động nhận diện từ gốc trong ngoặc ở cuối câu (như `(CONSERVE)`, `(DESTROY)`) và hiển thị dưới dạng thẻ huy hiệu (*pill badge*) màu nổi bật.
   * **Viết lại câu (`=>` hoặc `⇒`):** Tự động tách câu hỏi làm 2 dòng rõ ràng: Dòng 1 là câu gốc, Dòng 2 là câu viết lại kèm mũi tên nổi bật.
   * **Tự động co giãn cỡ chữ (Smart Auto-Scale):** Câu hỏi & đáp án ngắn hiển thị cỡ lớn (`26px–32px`), câu viết lại dài tự động giảm cỡ chữ hợp lý (`18px–22px`, cho phép xuống dòng gọn trong ô) để **tuyệt đối không bị cắt chữ hay tràn khung 16:9**.
3. **Tích hợp Phát âm Tiếng Anh chuẩn (Web Speech API – TTS):**
   * Thêm nút **Loa Phát âm (`[R]`)** ngay trên khung câu hỏi để đọc to câu hỏi Tiếng Anh (ưu tiên giọng `en-US` / `en-GB`, tự động bỏ qua các ký hiệu `______`, `[A]`, `=>` khi đọc cho tự nhiên).
   * Bấm phím **`R`** bất kỳ lúc nào trong trận để nghe đọc lại câu hỏi.

---

### 4. NÂNG CẤP MÀN HÌNH "QUẢN LÝ LỚP HỌC & BÀI KIỂM TRA"
Thay thế màn hình Quản lý Câu hỏi cũ bằng giao diện 2 cột trực quan cho giáo viên (nằm gọn trong khung 16:9, chỉ cuộn nội bộ trong danh sách):
* **Cột trái – Cây Lớp học & Bài kiểm tra:**
  * Liệt kê từng **Lớp học** và các **Bài kiểm tra (Topics)** bên trong kèm số lượng câu hỏi.
  * Có nút **+ Tạo Lớp mới**, **+ Tạo Bài kiểm tra mới**, đổi tên, hoặc xóa Lớp/Bài kiểm tra.
  * Có nút **"Chọn làm đề đang chơi"** trực tiếp trên từng Bài kiểm tra.
* **Cột phải – Quản lý Câu hỏi chi tiết:**
  * Bộ lọc theo **Phần bài tập (`section`)** + ô tìm kiếm nhanh.
  * Nút **+ Thêm câu hỏi mới** (mở modal nhập đủ: Lớp, Bài kiểm tra, Phần bài tập, Độ khó 1–3, Câu hỏi, 4 đáp án A–D, Đáp án đúng, Giải thích tiếng Việt) và nút **Sửa / Xóa** trên từng dòng câu hỏi.
* **Nhập & Xuất file siêu linh hoạt:**
  * **Nhập file `.csv` / `.json` với 2 tùy chọn rõ ràng:**
    1. **Bổ sung thêm (Append / Merge):** Cộng dồn thêm lớp mới, bài kiểm tra mới hoặc câu hỏi mới vào ngân hàng hiện có (tự bỏ qua nếu trùng `id`).
    2. **Thay thế toàn bộ (Replace):** Xóa bộ câu hỏi cũ và nạp mới hoàn toàn từ file.
  * Nút **Tải file mẫu `.csv` (12 cột)** và nút **Xuất `.csv` / `.json`** (xuất toàn bộ hoặc chỉ xuất Lớp/Bài kiểm tra đang chọn) để giáo viên sao lưu.

---

### 5. CHẾ ĐỘ GIÁO VIÊN & CÀI ĐẶT DẠY HỌC TRÊN TIVI
Bổ sung các tùy chọn sau vào màn hình **Cài đặt (Settings)** và áp dụng ngay vào trận đấu:
1. **Chế độ Giáo viên (Teacher Pause Mode – Bật/Tắt):** Khi bật chế độ này, sau khi học sinh trả lời **SAI** (hoặc hết giờ) và bảng **Đáp án đúng + Giải thích ngữ pháp Tiếng Việt** hiện ra, game sẽ **tạm dừng không tự đóng sau 3 giây** mà giữ nguyên bảng giải thích để thầy/cô giảng bài cho cả lớp, đến khi bấm **`Space` / `Enter` / nút Tiếp tục** mới sang lượt tiếp theo.
2. **Tùy chỉnh Thời gian trả lời:** Cho phép chọn `15 giây`, `25 giây`, `40 giây`, hoặc `Không giới hạn (Tắt đồng hồ)` để phù hợp với các bài Viết lại câu dài.
3. **Tùy chỉnh Giọng đọc Tiếng Anh (TTS):** Thanh trượt âm lượng giọng đọc riêng, chọn tốc độ đọc (`0.8x Chậm – Dễ nghe` / `1.0x Chuẩn`), và công tắc **Tự động đọc câu hỏi khi quái thú xuất hiện**.
4. **Cập nhật Chế độ Thi Đấu 2 Đội (Party Mode trên Tivi):** Cho phép giáo viên nhập tên 2 đội (VD: *Tổ 1 vs Tổ 2* hoặc *Team Blue vs Team Red*), chọn số vòng (`8 / 12 / 20 câu`) và dùng chính **Lớp & Bài kiểm tra đang chọn** để thi đấu ngay trên lớp.