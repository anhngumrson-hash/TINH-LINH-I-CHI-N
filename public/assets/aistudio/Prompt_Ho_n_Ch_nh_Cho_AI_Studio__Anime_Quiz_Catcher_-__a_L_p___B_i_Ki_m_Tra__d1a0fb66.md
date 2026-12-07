# MASTER PROMPT CHO GOOGLE AI STUDIO
*(Sao chép toàn bộ nội dung từ phần "1. VAI TRÒ & MỤC TIÊU" trở xuống để dán vào Google AI Studio)*

---

## 1. VAI TRÒ & MỤC TIÊU
Hãy đóng vai một Senior Game Developer & EdTech UI/UX Designer chuyên làm game JRPG/Anime. Hãy xây dựng hoàn chỉnh một Web Game **Học Tiếng Anh – Bắt Quái Thú Tri Thức** theo **phong cách Anime hiện đại** (lấy cảm hứng từ giao diện và hiệu ứng của *Pokémon Horizons, Honkai: Star Rail, Persona 5*), thiết kế **chuyên biệt cho màn hình ngang 16:9 trên Laptop và Tivi (Full HD / 4K)** phục vụ giảng dạy trực tiếp tại lớp học hoặc ôn tập nhóm trên Tivi.

* **Ngôn ngữ hiển thị:**
  * Giao diện điều hướng, quản lý lớp/bài kiểm tra, cốt truyện quái thú và phần giải thích ngữ pháp: **100% Tiếng Việt** sắc nét, dễ dùng cho giáo viên.
  * Nội dung câu hỏi bài kiểm tra & 4 đáp án A/B/C/D: **100% Tiếng Anh** (tích hợp **Đọc phát âm chuẩn bản xứ** bằng Web Speech API).
* **Công nghệ:** React + TypeScript + Tailwind CSS + Web Audio API + Web Speech API (TTS) + Gamepad API (font `Be Vietnam Pro` & `Montserrat` từ Google Fonts).
* **Nguyên tắc hiển thị bắt buộc:** Toàn bộ giao diện nằm gọn trong khung nhìn **16:9 toàn màn hình** (`h-screen w-screen overflow-hidden`, không thanh cuộn ngoài khung), co giãn hoàn hảo trên Laptop & Tivi 4K.

---

## 2. KIẾN TRÚC NGÂN HÀNG ĐỀ THEO LỚP HỌC & BÀI KIỂM TRA (CỐT LÕI)
Hệ thống nội dung được tổ chức theo đúng cấu trúc **3 cấp thực tế của giáo viên Tiếng Anh**:

1. **Cấp 1 – Lớp học (`className`):** Ví dụ: *Lớp 9SE1*, *Lớp 8A*, *Lớp 7B*, *Lớp Starter*...
2. **Cấp 2 – Bài kiểm tra / Chủ đề ôn tập (`testName` / Topic):** Mỗi lớp chứa nhiều bài kiểm tra khác nhau (ví dụ: *Unit 7: Natural Wonders*, *Unit 8: Tourism*, *Ôn tập Tổng hợp Unit 4, 5, 6*, *Kiểm tra Giữa kỳ 2*...).
3. **Cấp 3 – Phần bài tập (`section`):** Trong mỗi Bài kiểm tra gồm nhiều dạng bài khác nhau như *Trắc nghiệm (Multiple Choice)*, *Viết lại câu (Sentence Transformation)*, *Tìm lỗi sai (Error Identification)*, *Word Form*, *V-ing & To-V*, *Thì động từ*, *Phrasal Verbs*...

* **Tách độc lập 4 Vùng đất Anime với Bài kiểm tra:**
  * 4 Vùng đất (*Đảo Rừng Nguyên Sinh, Thành Phố Tân Kỹ Thuật, Đỉnh Tuyết Vĩnh Cửu, Đền Cổ Tinh Không*) là **4 Bản đồ Săn Quái Thú** (mỗi vùng có 3 loài quái thú + hình nền + Boss riêng).
  * Trước khi đi săn, giáo viên/người chơi chỉ cần chọn **Lớp học** $\rightarrow$ chọn **1 hoặc nhiều Bài kiểm tra (Topic)** (có thể chọn lọc riêng từng *Phần bài tập* hoặc chơi *Trộn toàn bài kiểm tra*). Sau đó học sinh được tự do chọn **bất kỳ Vùng đất nào** trong 4 bản đồ để săn mọi loài quái thú bằng chính bộ câu hỏi của Bài kiểm tra đang chọn!
  * Phân bổ độ khó thông minh: Gặp *Thú Thường* sẽ bốc câu `difficulty = 1`, *Thú Hiếm* bốc `difficulty = 2`, *Boss Huyền Thoại* bốc `difficulty = 3` (nếu Bài kiểm tra chưa đủ câu đúng độ khó đó, hệ thống tự lấy câu còn lại trong cùng Bài kiểm tra để không bao giờ bị lỗi hay hết câu).

---

## 3. ĐỊNH HƯỚNG PHONG CÁCH & GIAO DIỆN 10-FOOT UI (LAPTOP & TIVI)
* **Thẩm mỹ Modern Anime:** Nền tối giàu chiều sâu, khung kính mờ (*Glassmorphism*), góc vát chéo sắc sảo (*angled clip-path panels*), viền phát sáng neon theo hệ nguyên tố (Thảo - Xanh ngọc, Lôi - Xanh điện, Băng - Xanh lam, Tinh Không - Tím vàng).
* **Vùng an toàn Tivi (TV Safe Zone):** Toàn bộ nội dung quan trọng cách mép màn hình tối thiểu `4%–5%`.
* **Hiển thị chuyên biệt cho các dạng bài thi Tiếng Anh Việt Nam trên màn hình lớn:**
  * **Dạng Tìm lỗi sai (`Error Identification`):** Tự động làm nổi bật (highlight màu vàng/cyan + gạch chân) các đoạn có nhãn `[A]`, `[B]`, `[C]`, `[D]` ngay trong câu hỏi để học sinh ngồi cuối lớp nhìn lên Tivi thấy cực rõ.
  * **Dạng Word Form:** Tự động hiển thị từ gốc trong ngoặc (ví dụ `(CONSERVE)`) dưới dạng huy hiệu nổi bật ngay cạnh câu hỏi.
  * **Dạng Viết lại câu (`Sentence Transformation`):** Nếu câu hỏi có ký tự `=>` (hoặc `⇒`), tự động ngắt thành 2 dòng rõ ràng: Dòng 1 là câu gốc, Dòng 2 là câu viết lại cần hoàn thành.
  * **Tự động co cỡ chữ thông minh:** Câu ngắn hiển thị cỡ lớn `30px–34px`, câu viết lại dài tự động điều chỉnh `22px–26px` để không bao giờ tràn khung trên màn hình 16:9.

---

## 4. CẤU TRÚC CÁC MÀN HÌNH (SCREENS)

1. **Màn hình Tiêu đề (Title Screen):**
   * Nền anime có hạt sáng trôi nổi (*particles*) và hiệu ứng *parallax* nhẹ.
   * Góc dưới trái hiển thị **Thẻ Bài Kiểm Tra Đang Chọn** (hiển thị rõ: *Lớp* + *Tên Bài kiểm tra* + *Tổng số câu*) kèm nút **Đổi Lớp / Đổi Đề nhanh**.
   * Cụm menu dọc bên phải: **Chơi Đơn**, **Thi Đấu 2 Đội (Lớp học / Tivi)**, **Bản Đồ Săn Thú**, **Bộ Sưu Tập (Monster Dex)**, **Cửa Hàng**, **Quản Lý Lớp & Bài Kiểm Tra**, **Cài Đặt**.
2. **Bản đồ Săn Thú & Bộ lọc Bài Kiểm Tra (World Map 16:9):**
   * Thanh điều khiển phía trên (compact 1 dòng) cho phép chọn nhanh: **Lớp học** $\rightarrow$ **Bài kiểm tra (Topic)** (hỗ trợ tick chọn 1 bài hoặc gộp nhiều bài ôn tập cùng lúc) $\rightarrow$ **Phần bài tập (`Tất cả các phần` hoặc lọc riêng từng phần)**.
   * Phía dưới là 4 vùng đất Anime 16:9 (*Rừng Nguyên Sinh, Thành Phố Tân Kỹ Thuật, Đỉnh Tuyết Vĩnh Cửu, Đền Cổ Tinh Không*). Rê chuột tới vùng nào, vùng đó sáng rực và hiện 3 loài thú đặc trưng + tiến độ đã thu phục.
3. **Sân khấu Bắt Thú (Battle / Quiz Stage – 16:9):**
   * **Góc trên trái (HUD Người chơi):** Avatar Huấn luyện viên, Cầu thu phục, Tim/Mạng, Vàng, ngọn lửa **Chuỗi Combo** (hoặc thanh điểm Đội Xanh vs Đội Đỏ khi bật chế độ Lớp học 2 Đội).
   * **Góc trên phải (HUD Quái thú & Thời gian):** Tên quái thú, huy hiệu Hệ, số sao Độ hiếm, thanh **Khiên Năng Lượng** (Boss), **đồng hồ vòng tròn năng lượng**, nút Âm thanh (`M`), Đọc phát âm (`R`), Fullscreen (`F`).
   * **Khu vực trung tâm (58%–60% chiều cao):** Sân khấu chiều sâu, quái thú lơ lửng/thở động kèm hào quang nguyên tố, quả cầu năng lượng bên dưới trái.
   * **Khu vực bên dưới (40%–42% chiều cao – Bảng Câu hỏi JRPG):**
     * Thanh nhãn nhỏ trên cùng: Hiển thị `[Tên Bài Kiểm Tra] • [Phần bài tập]` (ví dụ: *Unit 7: Natural Wonders • Tìm lỗi sai*) + số thứ tự câu đã làm + nút **Loa Phát âm (`[R]`)**.
     * Khung câu hỏi Tiếng Anh tương phản cao (hỗ trợ highlight `[A][B][C][D]`, `(WORD FORM)` và xuống dòng cho câu viết lại `=>`).
     * Lưới `2x2` cho 4 đáp án A, B, C, D kèm phím tắt `[1] [2] [3] [4]`.
     * Cột bên phải gồm 3 ô Vật phẩm hỗ trợ kèm phím tắt: `[Q] 50/50`, `[W] +10s`, `[E] Lưới Giữ Chân`.
4. **Thư viện Quái thú (Monster Dex):**
   * Chia 2 cột: Trái là lưới 12 loài quái thú (lọc theo Vùng/Hệ, chưa bắt hiện bóng đen `?`); Phải là khung trưng bày lớn dạng động, cốt truyện, chỉ số và nút **Tiến Hóa (Evolution)** bằng Vàng.
5. **Cửa hàng (Shop):**
   * Quầy hàng JRPG có chân dung NPC anime kèm lời thoại khi mua: *Cầu Thu Phục*, *Cầu 50/50*, *Tinh Thể Thời Gian*, *Lưới Giữ Chân*.
6. **Quản lý Lớp học & Bài Kiểm Tra (Class & Test Manager – RẤT QUAN TRỌNG):**
   * **Cột trái – Danh sách Lớp & Bài kiểm tra:** Hiển thị cây thư mục phân cấp `Lớp học` $\rightarrow$ `Các Bài kiểm tra (Topics)` kèm số lượng câu hỏi mỗi bài. Có nút **+ Tạo Lớp mới**, **+ Tạo Bài kiểm tra mới**, đổi tên, hoặc xóa.
   * **Cột phải – Danh sách câu hỏi trong Bài kiểm tra đang chọn:** Có thanh lọc theo **Phần bài tập (`section`)**, ô tìm kiếm, nút **+ Thêm câu hỏi mới** (form nhập đủ: `section`, `difficulty`, `question`, `optionA–D`, `correctIndex`, `explanation`), nút Sửa / Xóa từng câu.
   * **Nhập file `.csv` / `.json` siêu linh hoạt (2 chế độ):**
     * **Tạo Bài kiểm tra mới / Thay thế:** Nạp file `.csv` của một lớp hoặc một đề kiểm tra mới thành Topic riêng mà không ảnh hưởng các lớp/đề cũ.
     * **Bổ sung thêm câu hỏi (Append):** Cộng dồn thêm phần bài tập hoặc câu hỏi mới vào Bài kiểm tra hiện có (tự bỏ qua câu trùng `id`).
   * **Định dạng CSV chuẩn 12 cột:**
     `id,className,testName,section,difficulty,question,optionA,optionB,optionC,optionD,correctIndex,explanation`
   * Có nút **Tải file mẫu `.csv`** và nút **Xuất Lớp / Bài kiểm tra ra `.csv` hoặc `.json`** để giáo viên sao lưu hoặc chuyển sang máy tính khác.

---

## 5. LỐI CHƠI CỐT LÕI & CHẾ ĐỘ LỚP HỌC TRÊN TIVI
* **Vòng lặp:** Chọn Lớp & Bài kiểm tra $\rightarrow$ Chọn Vùng đất săn thú $\rightarrow$ Gặp quái thú $\rightarrow$ Trả lời câu hỏi $\rightarrow$ Ném cầu thu phục $\rightarrow$ Nhận Vàng/EXP.
* **Độ hiếm & Boss:**
  * *Thường:* 1 câu hỏi (`difficulty 1`).
  * *Hiếm:* 1 câu hỏi (`difficulty 2`), hào quang sáng, thưởng Vàng x2.
  * *Boss Huyền Thoại:* Có **2–3 lớp Khiên Năng Lượng**. Mỗi câu đúng phá 1 lớp khiên (kèm hiệu ứng vỡ khiên); phá hết khiên mới tung cú ném cầu thu phục.
* **Xử lý Đúng / Sai cho lớp học:**
  * *ĐÚNG:* Tăng Combo, phát hiệu ứng ném cầu 6 nhịp.
  * *SAI / Hết giờ:* Mất 1 Cầu/Tim, reset Combo, hiện bảng **Đáp án đúng + Giải thích ngữ pháp Tiếng Việt cực rõ**. Có tùy chọn bật/tắt **"Chế độ Giáo viên (Tạm dừng chờ bấm Space/Enter)"** để thầy cô giảng giải xong cho học sinh mới bấm chuyển câu!
* **Chế độ Thi Đấu 2 Đội trên Tivi (Classroom Party Mode):** Đặt tên 2 đội (ví dụ *Team Dragon vs Team Phoenix* hoặc *Tổ 1 vs Tổ 2*), chọn số vòng (`8 / 12 / 20 vòng`), luân phiên trả lời câu hỏi từ Bài kiểm tra đã chọn để bắt thú ghi điểm và vinh danh đội thắng cuộc.

---

## 6. HIỆU ỨNG HÌNH ẢNH & QUAY PHIM ANIME (VFX – 60 FPS)
1. **Xuất hiện (Encounter):** Chuyển cảnh chớp chéo $\rightarrow$ **Anime Speedlines** $\rightarrow$ Sóng xung kích (*shockwave*). Gặp Boss sẽ tối trời và chạy dải **Cut-in** mắt/tên Boss trong 1.2 giây.
2. **Gấp rút (< 5 giây):** Viền màn hình nháy đỏ neon, đồng hồ rung nhịp tim.
3. **Dùng Vật phẩm:** Dải Cut-in nhanh 0.5 giây báo tên vật phẩm.
4. **Chuỗi Ném Cầu – ĐÚNG (Đủ 6 nhịp):**
   * Nhịp 1: Đáp án phát sáng xanh ngọc.
   * Nhịp 2: Quả cầu bay đường cong (*parabolic arc*) để lại vệt sáng.
   * Nhịp 3: **Impact Frame** (chớp tương phản cao ~80ms) khi cầu chạm thú.
   * Nhịp 4: Quái thú hút vào cầu; sân khấu **zoom nhẹ (1.15x)**.
   * Nhịp 5: Quả cầu **lắc 3 nhịp kịch tính** kèm tia sáng nút giữa.
   * Nhịp 6: Khóa chốt $\rightarrow$ Pháo hoa sao $\rightarrow$ Biểu ngữ *"THU PHỤC THÀNH CÔNG!"*.
5. **Chuỗi Thất Bại – SAI:**
   * Ô đáp án chớp đỏ + **Camera Shake** $\rightarrow$ Cầu nứt vỡ tan tia lửa $\rightarrow$ Quái thú lao vút khỏi khung hình $\rightarrow$ Hiện bảng giải thích Tiếng Việt.

---

## 7. ĐIỀU KHIỂN, ÂM THANH & KIẾN TRÚC TÀI NGUYÊN
* **Điều khiển:** Phím `1–4` / `A–D` (chọn đáp án), `Q/W/E` (vật phẩm), `R` (đọc phát âm Tiếng Anh), `Mũi tên + Enter/Space` (điều hướng & chuyển câu), `F` (Fullscreen), `M` (Tắt/mở âm), `Esc` (Quay lại), kèm hỗ trợ Chuột & Tay cầm (Gamepad API + Focus Ring nổi bật trên Tivi).
* **Cấu trúc tài nguyên tập trung (`src/config/assetsConfig.ts`):**
  * `/assets/monsters/{id}.png` & `/assets/monsters/{id}_evo.png`
  * `/assets/backgrounds/{bg_name}.webp`
  * `/assets/ui/{asset_name}.png`
  * `/assets/audio/bgm/{track}.mp3` & `/assets/audio/sfx/{effect}.mp3`
  * `/assets/data/monsters.json` & `/assets/data/questions.csv`
* **Cơ chế Fallback tự động (Bắt buộc):**
  * Thiếu ảnh $\rightarrow$ tự hiển thị đồ họa **Anime Vector SVG sắc nét**.
  * Thiếu nhạc/SFX $\rightarrow$ tự dùng **Web Audio API Synthesizer**.
* **Cài đặt chuyên dụng cho dạy học:** Chỉnh âm lượng riêng (BGM / SFX / Giọng đọc Tiếng Anh), tốc độ đọc TTS (`0.8x / 1.0x`), bật/tắt Tự động đọc câu hỏi, chỉnh thời gian trả lời (`15s / 25s / 40s / Không giới hạn`), bật/tắt **Chế độ Giáo viên chờ bấm Space khi xem giải thích**.
* **Dữ liệu tích hợp sẵn:** Nhúng sẵn 12 quái thú + 12 dạng tiến hóa (`forest_01` $\rightarrow$ `cosmos_03_evo`) và dữ liệu mẫu gồm ít nhất 2 Bài kiểm tra (Ví dụ: *Lớp 9SE1 – Unit 7: Natural Wonders* & *Unit 8: Tourism* đủ cả 4 dạng Trắc nghiệm, Viết lại câu, Tìm lỗi sai, Word Form), đồng thời tự động nạp toàn bộ câu hỏi từ `/assets/data/questions.csv` nếu tồn tại. Lưu mọi Lớp, Bài kiểm tra mới và tiến trình chơi vào `localStorage` kèm Xuất/Nhập sao lưu `.json`.