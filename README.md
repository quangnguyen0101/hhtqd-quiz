# HHTQD · Ôn tập — Hệ hỗ trợ quyết định & Trí tuệ kinh doanh

Web quiz tĩnh giúp ôn tập môn **Hệ hỗ trợ quyết định và trí tuệ kinh doanh** (DSS & BI), bám sát tài liệu gốc 7 chương (Chương 1–6 và Chương 11) và **ma trận đề thi cuối kỳ theo chuẩn đầu ra (LO)**.

- 🌐 **Học trực tuyến (GitHub Pages):** <https://quangnguyen0101.github.io/hhtqd-quiz/>
- 📚 **Ngân hàng câu hỏi:** 280 câu trắc nghiệm (có giải thích chi tiết) + sổ tay lý thuyết cho cả 7 chương.
- 🎯 **Thi cuối kỳ mô phỏng:** 60 câu / 70 phút, rút ngẫu nhiên đúng số câu từng ô theo ma trận LO (xem bên dưới).
- 💾 **Không cần máy chủ, không cần đăng nhập:** tiến độ học tập được lưu ngay trên trình duyệt của bạn.

> **Lưu ý:** Đây là công cụ học tập cá nhân, câu hỏi được biên soạn dựa trên các file PDF bài giảng trong [`materials/`](materials/). Đề “Thi cuối kỳ mô phỏng” được sinh tự động theo ma trận đề cương, **không phải đề thi chính thức**.

---

## 1. Tính năng

| Tính năng | Mô tả |
| --- | --- |
| **Thi cuối kỳ mô phỏng** | 60 câu / 70 phút theo đúng ma trận LO: LO.1 (15) · LO.2 (15) · LO.3 (15) · LO.4 (15). Mỗi lần vào thi bốc ngẫu nhiên câu từ ngân hàng (280 câu), đảo thứ tự câu; đồng hồ đếm ngược, hết giờ tự động nộp; xem lại bài theo từng mục tiêu LO. |
| **Luyện tập** | Chọn chương, nguồn câu (tất cả / chưa nắm / sai gần nhất / đã đánh dấu), độ khó, số câu, trộn câu hỏi. Chấm ngay sau mỗi câu kèm đáp án đúng và giải thích. |
| **Thi thử tự thiết kế** | Tự chọn chương, số câu (20 / 30 / 40 / 60 / tất cả), thời gian (tự động 1 phút/câu, 15–60 phút, không giới hạn), ngưỡng đạt. |
| **Sổ tay ôn tập** | Tóm tắt ý chính, quy tắc – mô hình, công thức, thuật ngữ (có tìm kiếm) cho từng chương; link mở PDF gốc. |
| **Theo dõi tiến độ** | Câu đã nắm, độ chính xác, lịch sử từng lượt làm bài, câu đánh dấu ★, xóa dữ liệu học tập bất cứ lúc nào. |
| **Đa thiết bị** | Tối ưu từ điện thoại nhỏ 320px, điện thoại lớn, điện thoại xoay ngang, tablet, laptop đến màn hình 2K/4K: thanh thao tác dính đáy và bảng câu hỏi dạng bottom-sheet trên điện thoại/tablet dọc, nút bắt đầu dính đáy ở trang thiết lập, bảng lịch sử chuyển dạng thẻ trên điện thoại, vùng chạm ≥ 44px, an toàn tai thỏ/home bar (safe-area). |
| **Âm thanh học tập** | Hiệu ứng tổng hợp bằng Web Audio API (không cần file mp3): tiếng gõ nhẹ khi chọn đáp án, chùm nốt marimba khi đúng, hai nốt trầm nhẹ khi sai, tiếng “ting” khi đánh dấu ★, tick đếm ngược 10 giây cuối, nhạc hiệu kết thúc (đạt/chưa đạt). **Nhạc nền ambient rất nhỏ** (vòng hợp âm ấm Cmaj7–Am7–Fmaj7–G6, tự tạm dừng khi chuyển tab) có **nút riêng** trên header hoặc phím `N`; nút loa (phím `S`) bật/tắt hiệu ứng; nút thanh trượt mở bảng **âm lượng riêng cho hiệu ứng và nhạc nền**. Mọi lựa chọn được lưu trên thiết bị. |
| **Giao diện & tiện ích** | Sáng/tối theo hệ thống hoặc tự chọn, thao tác bàn phím (A–D / 1–4, Enter, M đánh dấu, S bật/tắt hiệu ứng, N bật/tắt nhạc nền, Esc đóng bảng câu hỏi / bảng âm lượng), không phụ thuộc thư viện ngoài, không cần đăng nhập. |

### Ma trận đề thi cuối kỳ & độ phủ ngân hàng câu hỏi

Đề thi cuối kỳ: **trắc nghiệm tiếng Việt 60 câu, 70 phút, được dùng tài liệu giấy (không cần máy tính bỏ túi) — in bản đích C1–C6, C11.**

| Nhóm LO | Mã LO | Nội dung | Câu trên đề | Ngân hàng | Chương |
| --- | --- | --- | ---: | ---: | --- |
| **LO.1** — Nền tảng & dữ liệu (15 câu) | LO.1.1.1 | Mô hình SOAR & trực quan hóa | 5 | 42 | C1.5, C1.6 |
| | LO.1.2 | Giá trị, dữ liệu – thông tin, vai trò & 5 loại phân tích | 5 | 24 | C1.1–C1.4 |
| | LO.1.3 | Nguồn dữ liệu, kiểu dữ liệu, ETL & đạo đức dữ liệu | 5 | 37 | C2 |
| **LO.2** — Thống kê & phân tích khám phá (15 câu) | LO.2.1 | Lấy mẫu, thống kê & kiểm định | 5 | 31 | C3 |
| | LO.2.2 | Phân tích mô tả | 5 | 19 | C4 (mô tả) |
| | LO.2.3 | Phân tích chẩn đoán | 5 | 19 | C4 (chẩn đoán) |
| **LO.3** — Dự đoán, đề xuất & công nghệ tiên tiến (15 câu) | LO.3.1 | Phân tích dự đoán | 5 | 19 | C5 (dự đoán) |
| | LO.3.2 | Phân tích đề xuất | 5 | 19 | C5 (đề xuất) |
| | LO.3.3 | Phân tích thích ứng/tự chủ & công nghệ xu hướng | 5 | 26 | C11 |
| **LO.4** — Trực quan hóa & báo cáo (15 câu) | LO.4.1 | Biểu đồ & trực quan hóa khám phá/xác nhận | 8 | 23 | C6.1–C6.4 |
| | LO.4.4 | Báo cáo, dashboard & kể chuyện dữ liệu | 7 | 21 | C6.5–C6.6 |
| | LO.4.3 | Phối hợp nhóm & bảo vệ kết quả | 0 | 0 | — |
| **Tổng** | | | **60** | **280** | 7 chương |

Phân bổ câu hỏi theo chương: Chương 1 **66** · Chương 2 **37** · Chương 3 **31** · Chương 4 **38** · Chương 5 **38** · Chương 6 **44** · Chương 11 **26**.

Mỗi ô kiến thức có ngân hàng câu hỏi nhiều hơn số câu được rút (3×–8,4×), nhờ đó mỗi lần thi cuối kỳ mô phỏng cho một đề khác nhau nhưng vẫn bao quát đủ mọi phần của đề cương. Chạy `node scripts/validate-data.mjs` để xem bảng đối chiếu này bất cứ lúc nào.

---

## 2. Cấu trúc thư mục

```text
.
├── index.html                        # Trang duy nhất (single-page app), tải dữ liệu bằng fetch()
├── assets/
│   ├── css/styles.css                # Giao diện sáng/tối, responsive
│   ├── img/favicon.svg
│   ├── js/app.js                     # Toàn bộ logic quiz (không phụ thuộc thư viện ngoài)
│   ├── js/sound.js                   # Hiệu ứng âm thanh + nhạc nền tổng hợp bằng Web Audio API (2 bus âm lượng)
│   └── data/                         # ✨ DỮ LIỆU — sửa/thêm/xóa tại đây
│       ├── README.md                 # Hướng dẫn chi tiết schema & cách chỉnh sửa dữ liệu
│       ├── chapters.json             # Danh sách chương + trạng thái + đường dẫn file
│       ├── blueprint.json            # Ma trận đề thi cuối kỳ (60 câu / 70 phút / các LO)
│       ├── questions/
│       │   ├── ch01.json … ch06.json, ch11.json
│       └── handbook/
│           ├── ch01.json … ch06.json, ch11.json
├── materials/                        # 7 file PDF bài giảng gốc (đã đổi tên dễ đọc)
│   ├── chuong-01-xac-dinh-cau-hoi.pdf
│   ├── chuong-02-thu-thap-du-lieu.pdf
│   ├── chuong-03-thong-ke-co-ban.pdf
│   ├── chuong-04-phan-tich-kham-pha.pdf
│   ├── chuong-05-phan-tich-xac-nhan.pdf
│   ├── chuong-06-bao-cao-ket-qua.pdf
│   └── chuong-11-phan-tich-kinh-doanh-nang-cao.pdf
├── scripts/
│   └── validate-data.mjs             # Kiểm tra dữ liệu + đối chiếu blueprint (Node.js)
├── .nojekyll                         # Giúp GitHub Pages phục vụ file/thư mục bình thường
├── LICENSE                           # MIT
└── README.md
```

### Thay đổi cấu trúc so với ban đầu

Các file PDF rời ở thư mục gốc đã được gom vào [`materials/`](materials/) và đổi tên không dấu, có số chương để dễ trích dẫn:

| Tên cũ | Tên mới |
| --- | --- |
| `Chương 1.pdf` | `materials/chuong-01-xac-dinh-cau-hoi.pdf` |
| `Chương 2 Final.pdf` | `materials/chuong-02-thu-thap-du-lieu.pdf` |
| `Chương 3 Final.pdf` | `materials/chuong-03-thong-ke-co-ban.pdf` |
| `Chương 4 Final.pdf` | `materials/chuong-04-phan-tich-kham-pha.pdf` |
| `Chương 5 Final.pdf` | `materials/chuong-05-phan-tich-xac-nhan.pdf` |
| `Chương 6 Final.pdf` | `materials/chuong-06-bao-cao-ket-qua.pdf` |
| `Chương 11 Final.pdf` | `materials/chuong-11-phan-tich-kinh-doanh-nang-cao.pdf` |

---

## 3. Chạy thử trên máy

Trang đọc dữ liệu JSON bằng `fetch()` nên **cần chạy qua HTTP** (không mở trực tiếp `index.html` bằng `file://`):

```bash
# Tại thư mục gốc dự án
python3 -m http.server 8000
# Mở http://localhost:8000
```

Kiểm tra dữ liệu sau khi sửa:

```bash
node scripts/validate-data.mjs
```

Lệnh này kiểm tra JSON hợp lệ, id trùng, đáp án hợp lệ, nhãn `lo` có trong blueprint, mỗi ô LO có đủ câu dự phòng, đồng thời **cảnh báo chất lượng phương án** (đáp án đúng dài/ngắn bất thường so với nhiễu, phương án chứa từ tuyệt đối hoặc dạng “tất cả đáp án trên”) và in bảng độ phủ của ngân hàng câu hỏi.

---

## 4. Chỉnh sửa câu hỏi, thêm/xóa nội dung

Toàn bộ nội dung quiz nằm trong [`assets/data/`](assets/data/) — **không cần sửa code** khi thêm, sửa hay xóa câu hỏi. Chi tiết schema và ví dụ từng bước xem tại **[`assets/data/README.md`](assets/data/README.md)**.

Tóm tắt nhanh:

- **Sửa một câu hỏi:** mở file chương tương ứng trong `assets/data/questions/chXX.json`, sửa `prompt`, `options`, `answer`, `explanation`… rồi chạy `node scripts/validate-data.mjs`. Giao diện tự cập nhật ở lần tải trang sau.
- **Thêm câu hỏi mới:** thêm một object vào mảng `questions` với `id` mới (ví dụ `c03-17`), `lo` hợp lệ (ví dụ `"LO.2.1"`), `difficulty`, `type` (`single`/`multi`), `options`, `answer`, `explanation`.
- **Xóa câu hỏi:** xóa object khỏi mảng. Không cần sửa chỗ khác; các thống kê, đề thi, sổ tay tự tính lại theo dữ liệu.
- **Thêm chương mới:** tạo `questions/chXX.json` + `handbook/chXX.json`, khai báo trong `chapters.json` với `"status": "available"`. Nếu chương đóng góp câu cho đề cuối kỳ, gắn `lo` tương ứng trong `blueprint.json` (hoặc thêm mục LO mới).
- **Đổi cấu trúc đề thi cuối kỳ:** sửa `assets/data/blueprint.json` (`totalQuestions`, `durationMin`, `passThreshold`, số câu từng LO). Validator sẽ báo nếu ngân hàng không đủ câu.
- **Sửa sổ tay:** `assets/data/handbook/chXX.json` gồm `summary` (ý chính), `quickRules` (quy tắc/mô hình/công thức) và `glossary` (thuật ngữ).

> Mẹo: nên commit sau mỗi lần sửa dữ liệu để dễ khôi phục; `git diff` sẽ cho thấy chính xác câu hỏi nào đã thay đổi.

---

## 5. Dữ liệu học tập được lưu ở đâu?

Tất cả nằm trong **localStorage / sessionStorage** của trình duyệt bạn đang dùng — không có máy chủ, không thu thập dữ liệu cá nhân:

| Khóa | Nội dung |
| --- | --- |
| `hhtqd:store:v1` | Tiến độ từng câu, câu đánh dấu ★, lịch sử làm bài, giao diện sáng/tối, bật/tắt hiệu ứng + nhạc nền và âm lượng từng kênh |
| `hhtqd:session:v1` | Bài đang làm dở (để tiếp tục sau; bài thi có đồng hồ vẫn tiếp tục tính giờ) |
| `hhtqd:result:v1` | Kết quả lượt làm gần nhất để xem lại khi tải lại trang |

Muốn xóa: vào **Tiến độ → Xóa toàn bộ dữ liệu học tập** (hoặc xóa dữ liệu trang web trong trình duyệt).

---

## 6. Triển khai GitHub Pages

Repo được cấu hình để xuất bản trực tiếp từ nhánh `main`, thư mục gốc (`/`), không cần GitHub Actions:

1. Đẩy code lên repo public `quangnguyen0101/hhtqd-quiz`.
2. Trong **Settings → Pages**: Source = *Deploy from a branch*, Branch = `main` / `/ (root)`.
3. File `.nojekyll` có sẵn để Pages không chạy Jekyll (giữ nguyên cấu trúc thư mục).
4. Truy cập <https://quangnguyen0101.github.io/hhtqd-quiz/>.

Mọi đường dẫn trong ứng dụng đều là đường dẫn tương đối nên chạy tốt dưới thư mục con `/hhtqd-quiz/`.

---

## 7. Giấy phép & lưu ý

- Mã nguồn phát hành theo giấy phép [MIT](LICENSE).
- Tài liệu gốc trong `materials/` được sử dụng cho mục đích học tập; vui lòng giữ ghi công tác giả/giảng viên trên tài liệu khi chia sẻ lại.
- Câu hỏi và sổ tay do dự án biên soạn lại từ nội dung tài liệu, có thể còn sai sót — nếu phát hiện, hãy sửa trực tiếp file JSON tương ứng và chạy validator.
