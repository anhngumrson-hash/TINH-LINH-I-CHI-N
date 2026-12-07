# MASTER PROMPT CHO GOOGLE AI STUDIO
*(Sao chép toàn bộ nội dung từ phần "VAI TRÒ & MỤC TIÊU" trở xuống để dán vào Google AI Studio)*

---

## 1. VAI TRÒ & MỤC TIÊU
Hãy đóng vai một Senior Game Developer & UI/UX Designer chuyên làm game JRPG/Anime. Hãy xây dựng hoàn chỉnh một Web Game giải đố bắt quái thú theo **phong cách Anime hiện đại** (lấy cảm hứng từ giao diện và hiệu ứng của *Pokémon Horizons, Honkai: Star Rail, Persona 5*), thiết kế **chuyên biệt cho màn hình ngang 16:9 trên Laptop và Tivi (Full HD / 4K)**.

* **Ngôn ngữ hiển thị trong game:** 100% Tiếng Việt tự nhiên, sắc nét.
* **Công nghệ:** React + TypeScript + Tailwind CSS + Web Audio API + Gamepad API (sử dụng font `Be Vietnam Pro` và `Montserrat` từ Google Fonts).
* **Nguyên tắc quan trọng nhất:** Toàn bộ ứng dụng phải nằm gọn trong khung nhìn **16:9 toàn màn hình** (`h-screen w-screen overflow-hidden`, không bao giờ xuất hiện thanh cuộn dọc/ngang), tự co giãn mượt mà trên cả màn hình Laptop lẫn Tivi 4K.

---

## 2. ĐỊNH HƯỚNG PHONG CÁCH & GIAO DIỆN 10-FOOT UI (LAPTOP & TIVI)
* **Thẩm mỹ Modern Anime:** Nền tối giàu chiều sâu, khung kính mờ (*Glassmorphism*), góc vát chéo sắc sảo (*angled clip-path panels*), viền phát sáng neon tinh tế theo hệ nguyên tố (Lửa - Đỏ cam, Lôi - Vàng tím, Thảo - Xanh ngọc, Băng - Xanh lam, Tinh Không - Tím ngân hà).
* **Vùng an toàn Tivi (TV Safe Zone):** Toàn bộ nội dung quan trọng cách mép màn hình tối thiểu `4%–5%` để không bị cắt trên Tivi.
* **Cỡ chữ đọc từ xa (2–3 mét):** Câu hỏi tối thiểu `24px–32px` in đậm, đáp án `20px–24px`, độ tương phản cực cao trên nền tối bán trong suốt.
* **Nút Toàn màn hình (Fullscreen):** Tích hợp nút bật/tắt Fullscreen góc trên phải (phím tắt `F`).

---

## 3. CẤU TRÚC CÁC MÀN HÌNH (SCREENS)

1. **Màn hình Tiêu đề (Title Screen):**
   * Nền anime có hiệu ứng hạt sáng trôi nổi (*particles*) và hiệu ứng chiều sâu (*parallax* nhẹ theo chuột).
   * Logo game phát sáng ở bên trái, cụm menu dọc sắc sảo ở bên phải: **Chơi Đơn**, **Chơi Nhóm 2 Đội (Chế độ Tivi)**, **Bản Đồ Vùng Đất**, **Bộ Sưu Tập (Monster Dex)**, **Cửa Hàng**, **Quản Lý Câu Hỏi**, **Cài Đặt**.
2. **Bản đồ Thế giới (World Map 16:9):**
   * Gồm 4 vùng đất tương ứng 4 chủ đề câu hỏi:
     1. *Đảo Rừng Nguyên Sinh* (Chủ đề: Tự nhiên & Khoa học – Hệ Thảo)
     2. *Thành Phố Tân Kỹ Thuật* (Chủ đề: Công nghệ & Tiếng Anh – Hệ Lôi)
     3. *Đỉnh Tuyết Vĩnh Cửu* (Chủ đề: Địa lý & Lịch sử – Hệ Băng)
     4. *Đền Cổ Tinh Không* (Chủ đề: Kiến thức tổng hợp & Boss Huyền Thoại – Hệ Lửa/Tinh Không)
   * Rê chuột hoặc di chuyển phím tới vùng nào, vùng đó phát sáng và hiển thị xem trước các quái thú đặc trưng & tỷ lệ đã bắt.
3. **Sân khấu Bắt Thú (Battle / Quiz Stage - Bố cục 16:9 chuẩn):**
   * **Góc trên trái (HUD Người chơi):** Avatar Huấn luyện viên, số Cầu thu phục còn lại, số Tim/Mạng, số Vàng, và biểu tượng ngọn lửa **Chuỗi Combo** (bùng sáng dần khi trả lời đúng liên tiếp). Trong chế độ 2 Đội, hiển thị thanh điểm và lượt của Đội 1 vs Đội 2.
   * **Góc trên phải (HUD Quái thú & Thời gian):** Tên quái thú, huy hiệu Hệ, số sao Độ hiếm (1–5 sao), thanh **Khiên Năng Lượng** (nếu là Boss), **đồng hồ đếm ngược dạng vòng tròn năng lượng**, nút Âm thanh (`M`) và Fullscreen (`F`).
   * **Khu vực trung tâm (62% chiều cao):** Sân khấu có chiều sâu, quái thú đứng nổi bật với hoạt ảnh thở/lơ lửng và hào quang nguyên tố. Phía dưới trái là quả cầu năng lượng sẵn sàng phóng đi.
   * **Khu vực bên dưới (38% chiều cao - Bảng Câu hỏi JRPG):**
     * Thanh ngang lớn hiển thị nội dung câu hỏi (và ảnh minh họa nhỏ nếu câu hỏi có ảnh).
     * Lưới `2x2` cho 4 đáp án A, B, C, D kèm nhãn phím tắt rõ ràng `[1]`, `[2]`, `[3]`, `[4]`.
     * Cột bên phải gồm 3 ô Vật phẩm hỗ trợ kèm số lượng và phím tắt: `[Q] Cầu 50/50`, `[W] Tinh Thể +10s`, `[E] Lưới Giữ Chân`.
4. **Thư viện Quái thú (Monster Dex):**
   * Chia 2 cột lớn: Trái là lưới thẻ bài quái thú (chưa bắt hiện bóng đen bí ẩn + dấu `?`, có bộ lọc theo Hệ/Vùng đất); Phải là khung trưng bày cỡ lớn hiển thị quái thú dạng động, cốt truyện, hệ, ngày bắt được và nút **Tiến Hóa (Evolution)** khi đủ Vàng.
5. **Cửa hàng (Shop):**
   * Thiết kế kiểu quầy hàng JRPG có khung chân dung nhân vật NPC anime bên trái kèm hộp thoại tương tác mỗi khi bấm mua: *Cầu Thu Phục*, *Cầu 50/50*, *Tinh Thể Thời Gian*, *Lưới Giữ Chân*.
6. **Quản lý Câu hỏi (Custom Question Manager):**
   * Cho phép người dùng bấm nút **Nhập file `.json` hoặc `.csv`** trực tiếp từ máy tính để thay đổi bộ câu hỏi ngay lập tức, kèm nút **Tải file mẫu (.json / .csv)** và nút khôi phục bộ câu hỏi mặc định.

---

## 4. LỐI CHƠI CỐT LÕI (GAMEPLAY MECHANICS)
* **Vòng lặp:** Chọn vùng đất -> Gặp quái thú ngẫu nhiên theo tỷ lệ độ hiếm -> Trả lời câu hỏi trước khi hết giờ -> Ném cầu thu phục -> Nhận Vàng/EXP -> Tiếp tục hoặc về Bản đồ.
* **Độ hiếm & Cơ chế Boss:**
  * *Thường (Common):* 1 câu hỏi dễ (15 giây).
  * *Hiếm (Rare):* 1 câu hỏi trung bình/khó (18 giây), có hào quang sáng xung quanh, thưởng Vàng x2.
  * *Huyền Thoại / Boss (Legendary):* Có **Khiên Năng Lượng 2–3 lớp**. Mỗi lần trả lời đúng sẽ phá 1 lớp khiên (kèm hiệu ứng vỡ khiên); chỉ khi phá hết khiên và trả lời đúng câu cuối mới kích hoạt chuỗi ném cầu thu phục.
* **Xử lý Đúng / Sai:**
  * *Trả lời ĐÚNG:* Tăng chuỗi Combo (nhân hệ số thưởng Vàng), kích hoạt chuỗi ném cầu bắt thú thành công.
  * *Trả lời SAI hoặc Hết giờ:* Mất 1 Cầu thu phục/Tim, reset Combo, hiển thị thẻ **Giải thích đáp án đúng** trong 3 giây (có nút bấm tiếp ngay). Nếu không kích hoạt *Lưới Giữ Chân*, quái thú sẽ phá cầu và bỏ chạy.
* **Vật phẩm hỗ trợ:**
  * `[Q]` *Cầu 50/50:* Gạch bỏ/làm mờ 2 đáp án sai (kèm hiệu ứng chém sáng).
  * `[W]` *Tinh Thể Thời Gian:* Cộng thêm 10 giây và đóng băng đồng hồ trong 3 giây (viền đồng hồ phủ ánh băng).
  * `[E]` *Lưới Giữ Chân:* Tạo vòng khóa năng lượng dưới chân quái thú; nếu trả lời sai câu hiện tại, quái thú không bỏ chạy mà cho trả lời câu hỏi mới.
* **Tiến hóa (Evolution):** Trong Monster Dex, người chơi dùng Vàng để tiến hóa quái thú lên bậc 2 (đổi hình ảnh/hào quang mạnh hơn, đổi tên bậc tiến hóa, kèm hoạt ảnh chớp sáng tiến hóa).
* **Chế độ Chơi Nhóm 2 Đội trên Tivi (Party Mode):** Hai đội (Đội Xanh & Đội Đỏ) thi đấu theo số lượt cài đặt (ví dụ: 10 vòng), luân phiên gặp quái thú và bắt để tính tổng điểm + số thú thu phục. Kết thúc hiển thị màn hình Vinh danh Đội chiến thắng.

---

## 5. HIỆU ỨNG HÌNH ẢNH & QUAY PHIM ANIME (VFX & ANIMATIONS)
Bắt buộc hiện thực hóa mượt mà bằng CSS Keyframes / Canvas ở 60 FPS:
1. **Xuất hiện (Encounter):** Chuyển cảnh chớp chéo -> Hiệu ứng **Anime Speedlines** chạy quanh viền -> Sóng xung kích (*shockwave*) khi quái thú đáp xuống. Nếu là Boss Huyền Thoại, màn hình tối lại và xuất hiện dải **Cut-in** (khung dải ngang cận cảnh mắt/tên Boss) lướt qua trong 1.2 giây.
2. **Gấp rút (< 5 giây):** Viền màn hình nhấp nháy đỏ neon nhẹ, đồng hồ rung theo nhịp tim.
3. **Dùng Vật phẩm:** Hiện dải Cut-in nhanh 0.5 giây báo tên vật phẩm trước khi kích hoạt.
4. **Chuỗi Ném Cầu – Trả lời ĐÚNG (Bắt buộc đủ 6 nhịp):**
   * Nhịp 1: Ô đáp án phát sáng xanh ngọc.
   * Nhịp 2: Quả cầu bay theo quỹ đạo đường cong (*parabolic arc*) để lại vệt sáng đuôi.
   * Nhịp 3: **Impact Frame** (chớp màn hình tương phản cao trong ~80ms) khi cầu chạm quái thú.
   * Nhịp 4: Quái thú biến thành chùm sáng hút vào cầu; sân khấu **zoom nhẹ (scale 1.15)** vào quả cầu.
   * Nhịp 5: Quả cầu **lắc 3 nhịp kịch tính** (trái -> nghỉ -> phải -> nghỉ -> trái), mỗi nhịp phát tia sáng nhỏ ở nút giữa.
   * Nhịp 6: Khóa chốt thành công -> Bùng nổ pháo hoa ngôi sao & hạt sáng -> Biểu ngữ *"THU PHỤC THÀNH CÔNG!"* trượt vào kèm nút Tiếp tục (`Enter` / `Space`).
5. **Chuỗi Thất Bại – Trả lời SAI:**
   * Ô đáp án chớp đỏ + **Camera Shake** (rung mạnh màn hình).
   * Quả cầu rung dữ dội, xuất hiện vết nứt phát sáng rồi **vỡ tan thành các mảnh tia lửa**.
   * Quái thú phóng lớn thoáng chốc (gầm nhẹ) rồi lao vút ra khỏi khung hình -> Hiện khung giải thích đáp án đúng.

---

## 6. HỆ THỐNG ĐIỀU KHIỂN (LAPTOP & TIVI)
* **Bàn phím:**
  * `1, 2, 3, 4` hoặc `A, B, C, D`: Chọn đáp án nhanh.
  * `Q, W, E`: Sử dụng 3 vật phẩm hỗ trợ.
  * `Phím mũi tên` + `Enter` / `Space`: Di chuyển mọi menu và xác nhận.
  * `Esc`: Tạm dừng / Quay lại. `F`: Bật/tắt Toàn màn hình. `M`: Tắt/mở âm thanh.
* **Chuột:** Hiệu ứng rê chuột (*hover*) làm thẻ đáp án/menu nâng nhẹ và phát sáng viền.
* **Tay cầm (Gamepad API):** Lắng nghe `navigator.getGamepads()` để điều hướng bằng D-pad/Joystick, chọn đáp án bằng 4 nút mặt (A/B/X/Y), và luôn hiển thị **viền sáng Focus Ring** cực rõ để chơi dễ dàng khi ngồi xa trước Tivi.

---

## 7. HỆ THỐNG ÂM THANH & KIẾN TRÚC TÀI NGUYÊN (QUAN TRỌNG)
* **Tập trung hóa đường dẫn tài nguyên:** Tạo một file cấu hình duy nhất `src/config/assetsConfig.ts` ánh xạ toàn bộ tài nguyên trỏ vào thư mục `/assets/...` theo đúng cấu trúc:
  * `/assets/monsters/{id}.png` và `/assets/monsters/{id}_evo.png`
  * `/assets/backgrounds/{bg_name}.jpg` (hoặc `.webp`)
  * `/assets/ui/{item_or_character}.png`
  * `/assets/audio/bgm/{track}.mp3`
  * `/assets/audio/sfx/{effect}.mp3`
* **Cơ chế Fallback tự động (Bắt buộc):**
  * Nếu file ảnh trong `/assets/...` chưa tồn tại hoặc tải lỗi (`onError`), game **KHÔNG ĐƯỢC hiển thị ảnh vỡ**, mà tự động chuyển sang đồ họa **Anime Vector SVG sắc nét thiết kế sẵn** (với hình dáng quái thú độc đáo, mắt anime phát sáng, hào quang nguyên tố và sân khấu gradient parallax đẹp mắt) để game chạy hoàn hảo 100% ngay lập tức.
  * Nếu file nhạc/SFX `.mp3` chưa tồn tại, hệ thống tự động sử dụng **Web Audio API Synthesizer** để tạo âm thanh chuẩn anime (tiếng click pha lê, tiếng vút ném cầu, 3 nhịp lắc tăng cao độ dần, đoạn nhạc Victory Fanfare khi bắt thành công, tiếng kính vỡ khi sai).
  * Có thanh trượt âm lượng tách biệt cho **Nhạc nền (BGM)** và **Hiệu ứng (SFX)** trong phần Cài đặt.

---

## 8. DỮ LIỆU MẪU & LƯU TIẾN TRÌNH
* Tích hợp sẵn ít nhất **12 quái thú** (mỗi vùng 3 loài: Thường, Hiếm, Huyền Thoại) kèm **dạng Tiến hóa bậc 2** và mô tả cốt truyện hấp dẫn bằng tiếng Việt.
* Tích hợp sẵn **40 câu hỏi trắc nghiệm tiếng Việt** chia đều 4 vùng đất (đủ 3 mức độ khó 1–3, kèm giải thích ngắn gọn), có thuật toán trộn câu hỏi thông minh tránh lặp lại liên tiếp.
* Lưu tự động toàn bộ tiến trình (Bộ sưu tập, thú đã tiến hóa, vàng, vật phẩm, cài đặt) vào `localStorage`, kèm nút **Xuất file Save (.json)** và **Nhập file Save (.json)** trong phần Cài đặt.