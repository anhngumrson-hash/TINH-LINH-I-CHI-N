# ỨNG DỤNG KHO SKILL `dylantarre/animation-principles` VÀO GAME BẮT THÚ ANIME

## 1. KHO GITHUB NÀY LÀ GÌ & TẠI SAO CỰC HỢP VỚI GAME CỦA BẠN?
Kho **`dylantarre/animation-principles`** gồm **144 file Skill** dạy AI áp dụng **12 Nguyên lý Hoạt hình của Disney** vào lập trình giao diện và game.

Trong game web do AI tự viết thông thường, các hiệu ứng hay bị cảm giác "cứng/nhạt" vì dùng tốc độ đều (`linear`) và đổi trạng thái đột ngột. Khi áp dụng bộ skill này vào game **Bắt Thú Tri Thức Tiếng Anh (16:9 Laptop & Tivi)**, học sinh nhìn lên Tivi sẽ thấy mọi hành động đều có **"Game Juice"** (sống động, có lực, có trọng lượng và cực kỳ cuốn mắt).

### 5 Skill "Vàng" đáng dùng nhất trong 144 skill cho game của bạn
*(Không nên nhồi hết 144 skill vì sẽ loãng; chỉ cần lấy tinh hoa từ đúng 5 skill này)*:
1. **`game-designer` & `game-development`:** Tạo cảm giác đòn đánh có lực (*hit-stop*, giật lùi, độ nặng của Boss khác thú nhỏ).
2. **`joy-delight`:** Tạo cảm giác vỡ òa sung sướng khi trả lời đúng, thu phục thú, nâng Combo hoặc Tiến hóa (độ nảy đàn hồi *overshoot*, pháo hoa lệch pha).
3. **`micro-interactions`:** Làm nút đáp án A/B/C/D, thẻ bài Monster Dex và nút vật phẩm phản hồi cực nhạy khi rê chuột hoặc bấm phím `1–4`.
4. **`css-native` / `framer-motion`:** Tối ưu hoàn toàn trên GPU (`transform`, `opacity`) để màn hình Tivi 4K luôn chạy mượt **60 FPS** không bị giật lag.
5. **`staging` & `attention-direction`:** Điều hướng mắt học sinh ngồi cuối lớp nhìn đúng chỗ (làm tối nền khi gặp Boss, dẫn ánh nhìn từ đáp án đúng $\rightarrow$ cầu thu phục $\rightarrow$ quái thú).

---

## 2. ÁP DỤNG CỤ THỂ 12 NGUYÊN LÝ VÀO TỪNG KHOẢNH KHẮC TRONG GAME CỦA BẠN

| Nguyên lý Disney | Áp dụng trực tiếp vào Game Bắt Thú Anime của bạn |
| :--- | :--- |
| **1. Squash & Stretch** *(Nén & Kéo giãn)* | • Khi quái thú đáp xuống sân đấu: **nén dẹt xuống (`scaleX: 1.15, scaleY: 0.85`) rồi bật nảy về bình thường** — tạo cảm giác có trọng lượng thật.<br>• Khi quả cầu thu phục bay nhanh: kéo giãn nhẹ theo hướng bay; lúc đập trúng quái thú nén nhẹ lại.<br>• Khi bấm nút đáp án `1–4`: nút nén nhẹ `scale(0.96)` rồi bung bật `scale(1.03)`. |
| **2. Anticipation** *(Lấy đà trước hành động)* | • **Trước khi ném cầu:** Quả cầu ở góc dưới trái **lùi nhẹ ngược lại và xoay tụ sáng 120ms** rồi mới phóng vút đi.<br>• **Trước khi vỡ cầu / quái thú bỏ chạy:** Cầu phồng lên và run rẩy gấp gáp 200ms trước khi nổ tung.<br>• **Trước khi tiến hóa:** Quái thú thu người nhỏ lại một nhịp trước khi bùng sáng lớn lên. |
| **3. Staging** *(Dàn dựng tiêu điểm)* | • Khi câu hỏi Reading/Listening hiện ra hoặc khi có **Cut-in Boss**, làm tối và mờ nhẹ hậu cảnh để 100% ánh mắt cả lớp đổ dồn vào đúng 1 điểm duy nhất trên Tivi. |
| **4. Pose to Pose + Straight Ahead** | • Dùng khung hình khóa (*Keyframes*) chính xác cho chuỗi ném cầu 6 nhịp, kết hợp hiệu ứng hạt ngẫu nhiên (*particles/confetti*) bay tự nhiên ở pháo hoa ăn mừng. |
| **5. Follow Through & Overlapping** *(Chuyển động nối tiếp & lệch pha)* | • **Không hiện mọi thứ cùng 1 lúc:** Khi vào trận, sân khấu hiện trước $\rightarrow$ sau `80ms` quái thú rơi xuống $\rightarrow$ sau `150ms` bảng câu hỏi trượt lên $\rightarrow$ 4 ô đáp án A, B, C, D lần lượt nảy ra cách nhau `50ms` (*stagger*).<br>• Hào quang nguyên tố phía sau quái thú chuyển động chậm hơn thân thú 1 nhịp. |
| **6. Slow In & Slow Out** *(Gia tốc tự nhiên)* | • **Cấm dùng `linear` cho UI:** Mọi hộp thoại, bảng câu hỏi, thẻ bài dùng đường cong `cubic-bezier(0.34, 1.56, 0.64, 1)` (nảy nhẹ kiểu *Joy & Delight*) khi xuất hiện và `ease-in` khi biến mất. |
| **7. Arc** *(Quỹ đạo vòng cung)* | • Quả cầu thu phục bay theo **đường cong Parabol** (vồng lên rồi cắm xuống mục tiêu), xoay tròn theo quỹ đạo thay vì bay thẳng như robot. |
| **8. Secondary Action** *(Hành động phụ hỗ trợ)* | • Khi trả lời ĐÚNG: hành động chính là phóng cầu; hành động phụ là ngọn lửa Combo bùng phồng lên + các hạt sáng hệ nguyên tố bung tỏa + số điểm vàng bay nảy lên (`+80G`).<br>• Khi trả lời SAI: màn hình rung nhẹ + khung câu hỏi lắc ngang (*head-shake*). |
| **9. Timing** *(Nhịp điệu & Trọng lượng)* | • **Thú Thường (nhỏ, nhẹ):** Thở/nhún nhịp nhanh, lanh lợi (`1.8s/nhịp`).<br>• **Boss Huyền Thoại (to, uy nghiêm):** Đáp xuống chậm, nặng kèm chấn động màn hình, nhịp thở sâu và chậm (`3.2s/nhịp`).<br>• **3 nhịp lắc cầu:** Có khoảng nghỉ hồi hộp rõ rệt giữa nhịp 1 – 2 – 3 để cả lớp nín thở theo dõi! |
| **10. Exaggeration** *(Phóng đại cảm xúc)* | • Phá khiên Boss, bắt được thú Huyền thoại hoặc lên chuỗi Combo x5+: phóng đại độ sáng, dùng **Hit-Stop** (đứng hình cực ngắn `60–80ms` lúc va chạm) + biểu ngữ chiến thắng bung vượt kích thước (`scale 1.18 -> 1.0`). |
| **11. Solid Drawing** *(Giữ khối & Tâm xoay)* | • Đặt đúng `transform-origin: bottom center` cho quái thú (để khi nén/nảy chân thú vẫn bám chặt mặt sân đấu, không bị trượt lơ lửng) và `bottom center` cho quả cầu khi lắc 3 nhịp. |
| **12. Appeal** *(Sức hút sinh động)* | • Quái thú đứng chờ không đứng im như ảnh dán: có chuyển động thở co giãn nhẹ + ánh sáng viền nhịp nhàng + nghiêng nhẹ khi người chơi rê chuột qua các đáp án. |

---

## 3. PROMPT CẬP NHẬT SẴN DÙNG CHO GOOGLE AI STUDIO (NÂNG CẤP "GAME JUICE")
*(Vì Google AI Studio không cài trực tiếp plugin GitHub của Claude Code, tôi đã đúc kết toàn bộ tinh hoa của 5 skill trên thành bản Prompt cập nhật chuẩn. Bạn chỉ cần **copy từ dòng "YÊU CẦU NÂNG CẤP..." trở xuống** dán vào dự án game trên Google AI Studio)*

---

### YÊU CẦU NÂNG CẤP HOẠT ẢNH & "GAME JUICE" THEO 12 NGUYÊN LÝ HOẠT HÌNH DISNEY

Hãy nâng cấp toàn bộ hệ thống hoạt ảnh (*animations & micro-interactions*) của dự án game hiện tại dựa trên **12 Nguyên lý Hoạt hình của Disney** (tập trung vào **Game Feel**, **Joy & Delight** và **60 FPS GPU-accelerated CSS**) để game trông sống động, có lực và cuốn hút như một game Anime thương mại khi chiếu trên Laptop & Tivi 16:9.

#### 0. NGUYÊN TẮC BẮT BUỘC
* **TUYỆT ĐỐI KHÔNG THAY ĐỔI** logic game, hệ thống Lớp học & Bài kiểm tra Tiếng Anh, đồng bộ Google Drive, tính năng Reading/Listening, danh sách 24 quái thú, mã ID, tên tiếng Việt và đường dẫn tài nguyên trong `assetsConfig.ts`.
* **CHỈ DÙNG thuộc tính tối ưu GPU** (`transform`, `opacity`, `filter`) để đạt **60 FPS mượt mà trên Tivi 4K**, không animate `width`, `height`, `top`, `left`, `margin`.
* Hỗ trợ tôn trọng `@media (prefers-reduced-motion: reduce)` trong CSS (hoặc thêm tùy chọn giảm hiệu ứng nhẹ trong Cài đặt nếu cần).

#### 1. CHUẨN HÓA HỆ THỐNG ĐƯỜNG CONG GIA TỐC (SLOW IN / SLOW OUT & JOY-DELIGHT)
Khai báo bộ biến CSS Easing trong file CSS gốc (`index.css`) và thay thế toàn bộ các chuyển động `linear` khô cứng:
```css
:root {
  --ease-out-snappy: cubic-bezier(0.0, 0.0, 0.2, 1);
  --ease-in-exit: cubic-bezier(0.4, 0.0, 1, 1);
  --ease-joy-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);      /* Nảy vui mắt cho phần thưởng & nút */
  --ease-anticipation: cubic-bezier(0.68, -0.55, 0.265, 1.55); /* Lùi lấy đà trước khi bung */
}
```

#### 2. NÂNG CẤP QUÁI THÚ CÓ HỒN & TRỌNG LƯỢNG (SQUASH & STRETCH + TIMING + SOLID DRAWING)
* Đặt chuẩn `transform-origin: bottom center` cho toàn bộ sprite quái thú để chân thú luôn bám chặt mặt sân khấu:
  * **Hoạt ảnh Xuất hiện (Encounter Drop-in):** Quái thú lao từ trên xuống (kéo dọc `scaleX(0.85) scaleY(1.2)`) $\rightarrow$ chạm sân **nén dẹt (`scaleX(1.22) scaleY(0.78)`)** kèm vòng sóng xung kích lan rộng $\rightarrow$ bật nảy đàn hồi (`scaleX(0.95) scaleY(1.06)`) $\rightarrow$ đứng vững (`scale(1)`).
  * **Nhịp thở (Idle Appeal) phân theo Độ hiếm (Timing):**
    * Thú Thường (`common`): Nhún thở nhẹ, lanh lợi (`1.8s` chu kỳ).
    * Thú Hiếm (`rare`): Lơ lửng êm ái kèm hào quang nhịp nhàng (`2.4s`).
    * Boss Huyền Thoại (`legendary`): Đáp xuống nặng kèm rung nhẹ màn hình (`camera-thud`), nhịp thở chậm và uy lực (`3.2s`), lớp Khiên Năng Lượng phía trước chuyển động lệch pha (*overlapping action*).

#### 3. NÂNG CẤP CHUỖI NÉM CẦU & PHÁ KHIÊN (ANTICIPATION + ARC + HIT-STOP + FOLLOW THROUGH)
* **Nhịp Lấy đà (Anticipation – 120ms):** Khi chọn đáp án đúng, quả cầu ở góc dưới trái hơi thu người lại, lùi chéo xuống nhẹ và xoay tụ ánh sáng trước khi phóng đi.
* **Đường bay Vòng cung (Arc + Stretch):** Quả cầu phóng theo **quỹ đạo Parabol cong tự nhiên** (kết hợp kéo giãn nhẹ theo hướng bay và xoay tròn + để lại 4–6 vệt dư ảnh mờ *motion trail* nối tiếp nhau).
* **Hit-Stop & Impact Frame (Exaggeration):** Ngay khoảnh khắc cầu chạm quái thú (hoặc phá 1 lớp Khiên Boss), kích hoạt **chớp tương phản cao ~75ms + khựng khung hình (Hit-stop)**, quái thú bị giật lùi nén nhẹ rồi hóa chùm sáng hút vào cầu.
* **3 Nhịp Lắc Cầu Kịch Tính (Solid Drawing + Timing):** Đặt `transform-origin: bottom center` cho quả cầu khi lắc:
  * Nhịp 1: Nghiêng trái `-24deg` kèm nén nhẹ đáy cầu $\rightarrow$ bật về giữa + nghỉ `380ms` hồi hộp.
  * Nhịp 2: Nghiêng phải `+22deg` $\rightarrow$ bật về giữa + nghỉ `420ms`.
  * Nhịp 3: Nghiêng trái `-18deg` mạnh hơn 1 chút $\rightarrow$ khóa chốt *CLICK* $\rightarrow$ cầu nảy bật lên (`scale(1.22) -> 1.0`) kèm pháo hoa ngôi sao nhiều kích cỡ bay theo đường cong tự nhiên (*Straight Ahead particles*) và biểu ngữ **"THU PHỤC THÀNH CÔNG!"** bung đàn hồi bằng `--ease-joy-bounce`.
* **Chuỗi Trả lời SAI (Anticipation + Secondary Action):**
  * Ô đáp án sai lắc ngang nhanh (`head-shake 320ms`), khung sân khấu rung nhẹ (`camera-shake`).
  * Quả cầu phồng nhẹ lấy đà `120ms` rồi nổ tách thành các mảnh ánh sáng bay theo đường cong vòng cung; quái thú cúi lấy đà `100ms` rồi lao vút ra khỏi khung hình (kéo giãn theo hướng chạy).

#### 4. MICRO-INTERACTIONS & STAGGERED UI (OVERLAPPING ACTION + STAGING)
* **Vào câu hỏi mượt mà (Staggered Entrance):** Khi chuyển sang câu hỏi mới, khung câu hỏi trượt lên trước (`0ms`), sau đó 4 ô đáp án A, B, C, D lần lượt xuất hiện cách nhau `45ms` (`45ms, 90ms, 135ms, 180ms`) bằng đường cong `--ease-joy-bounce`.
* **Phản hồi bấm phím/chuột cực nhạy:**
  * Hover / Focus trên Tivi: Thẻ đáp án nâng lên `-3px`, viền neon chạy sáng, mũi tên/badge phím `[1]–[4]` nảy nhẹ (`Secondary Action`).
  * Lúc nhấn chọn (`:active`): Nén nhanh `scale(0.96)` trong `60ms` (tạo cảm giác nút vật lý bấm rất "đã tay").
* **Số thưởng bay nổi (Floating Rewards):** Khi nhận Vàng (`+80G`), điểm Combo (`x3 COMBO!`) hay điểm Đội Xanh/Đỏ, cho con số bật nảy theo đường cong hướng lên trên với hiệu ứng đàn hồi rồi tan biến mượt mà.
* **Màn hình Tiến Hóa (Evolution Spectacle):** Quái thú cũ thu nhỏ lấy đà $\rightarrow$ xoay nhanh dần (*Slow In*) trong luồng sáng trắng $\rightarrow$ chớp sáng toàn màn hình $\rightarrow$ dạng Tiến hóa bung lớn vượt kích thước (`scale(1.25) -> 1.0`) với hào quang tỏa tròn!

---

## 4. CÁCH CÀI TRỰC TIẾP REPO NÀY (NẾU SAU NÀY BẠN DÙNG CLAUDE CODE / CURSOR)
Nếu bạn tải mã nguồn game từ GitHub về máy tính và dùng **Claude Code** hoặc công cụ hỗ trợ `skills` để chỉnh sửa sâu hơn, bạn có thể cài trực tiếp 2 skill phù hợp nhất từ repo bạn vừa gửi bằng lệnh:

```bash
# Cài riêng skill thiết kế chuyển động Game & cảm giác ăn mừng (nhẹ, không cần cài hết 144 skill)
npx skills add dylantarre/animation-principles --skill game-designer
npx skills add dylantarre/animation-principles --skill joy-delight
npx skills add dylantarre/animation-principles --skill css-native
```

Sau đó chỉ cần ra lệnh cho AI:
> *"Dùng skill `animation-principles:game-designer` và `animation-principles:joy-delight` để nâng cấp hiệu ứng xuất hiện quái thú, ném cầu 6 nhịp và màn hình tiến hóa trong game của tôi ở 60 FPS."*