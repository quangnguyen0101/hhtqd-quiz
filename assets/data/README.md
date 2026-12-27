# Hướng dẫn dữ liệu quiz (`assets/data/`)

Toàn bộ nội dung của web quiz nằm trong thư mục này dưới dạng **JSON** — muốn thêm, sửa hay xóa câu hỏi, chương học, ma trận đề hay sổ tay ôn tập thì chỉ cần sửa file JSON tương ứng, **không cần đụng tới code**.

Sau mỗi lần sửa, chạy kiểm tra:

```bash
node scripts/validate-data.mjs
```

Script sẽ báo lỗi cụ thể (file, câu số mấy, sai chỗ nào) và in bảng độ phủ câu hỏi theo ma trận đề.

---

## 1. Các file & vai trò

| File | Vai trò |
| --- | --- |
| `chapters.json` | Danh sách chương: tiêu đề, mô tả, trạng thái, đường dẫn file câu hỏi / sổ tay / PDF, đường dẫn tới trang **Sổ tay**. |
| `blueprint.json` | Ma trận đề thi cuối kỳ: tổng số câu, thời gian, ngưỡng đạt, các nhóm LO và số câu mỗi LO. Dùng để sinh đề "Thi cuối kỳ mô phỏng" và hiển thị ma trận ở Trang chủ / trang Thi. |
| `questions/chXX.json` | Ngân hàng câu hỏi của một chương (`XX` = 01, 02, …, 06, 11). |
| `handbook/chXX.json` | Sổ tay ôn tập của chương: ý chính, quy tắc/mô hình/công thức, thuật ngữ. |

> `XX` trong tên file phải trùng với `id` chương trong `chapters.json` (ví dụ chương 11 → `ch11.json`). Trong code, `id` chương được dùng để nối câu hỏi với chương.

---

## 2. `chapters.json`

```json
{
  "updated": "2026-12-27",
  "note": "Ghi chú tuỳ ý",
  "chapters": [
    {
      "id": 3,
      "number": "3",
      "slug": "thong-ke-co-ban",
      "title": "Thống kê cơ bản",
      "fullTitle": "Phân tích dữ liệu: Thống kê cơ bản và các công cụ cần thiết trong phân tích kinh doanh",
      "description": "Mô tả ngắn hiển thị trên thẻ chương ở Trang chủ.",
      "status": "available",
      "questionsFile": "assets/data/questions/ch03.json",
      "handbookFile": "assets/data/handbook/ch03.json",
      "pdf": "materials/chuong-03-thong-ke-co-ban.pdf",
      "pdfLabel": "Chương 3 — bản PDF gốc"
    }
  ]
}
```

- `id`: số nguyên, duy nhất. Đây cũng là phần số trong tên file và tiền tố `id` câu hỏi (`c03-xx`).
- `number`: số hiển thị trên giao diện (có thể là chuỗi, ví dụ `"11"`).
- `status`:
  - `"available"` — chương đã có dữ liệu, hiện trong Luyện tập / Thi thử / Sổ tay.
  - `"planned"` — chương chưa biên soạn, hiển thị mờ kèm link PDF; không xuất hiện trong bộ lọc câu hỏi.
- `questionsFile`, `handbookFile`: đường dẫn tương đối từ thư mục gốc repo; bắt buộc khi `status = "available"`.
- `pdf`: đường dẫn tới file PDF trong `materials/`.

### Thêm một chương mới

1. Tạo `questions/ch12.json` và `handbook/ch12.json` (xem mẫu bên dưới).
2. Thêm một phần tử vào `chapters` trong `chapters.json` với `"id": 12`, `"status": "available"`.
3. (Nếu chương đóng góp câu cho đề cuối kỳ) gắn nhãn `lo` phù hợp cho câu hỏi và cập nhật `blueprint.json`.
4. Chạy `node scripts/validate-data.mjs`.

### Tạm ẩn một chương

Đổi `"status"` thành `"planned"` (vẫn giữ file dữ liệu để dùng lại sau). Không cần xóa file.

---

## 3. `questions/chXX.json`

```json
{
  "chapter": 3,
  "title": "Chương 3 — Thống kê cơ bản",
  "updated": "2026-12-27",
  "note": "Ghi chú tuỳ ý",
  "questions": [ /* ... */ ]
}
```

Mỗi câu hỏi là một object:

```json
{
  "id": "c03-17",
  "topic": "3.3 Hiểu về thống kê cơ bản",
  "lo": "LO.2.1",
  "difficulty": "medium",
  "type": "single",
  "prompt": "Nội dung câu hỏi...",
  "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
  "answer": 2,
  "explanation": "Giải thích vì sao đáp án đúng và vì sao các phương án khác sai/chưa chính xác."
}
```

| Trường | Kiểu | Bắt buộc | Quy tắc |
| --- | --- | --- | --- |
| `id` | chuỗi | ✅ | Duy nhất toàn bộ ngân hàng; dạng `cXX-NN` (ví dụ `c03-17`, `c11-01`). Nên đánh số tăng dần, không tái sử dụng id cũ cho câu mới. |
| `topic` | chuỗi | ✅ | Mục/bài học tương ứng, hiển thị trên thẻ câu hỏi và phần xem lại. Ví dụ `"4.5 Từ phân tích mô tả đến phân tích chẩn đoán"`. |
| `lo` | chuỗi | ✅ | Mã LO **có trong `blueprint.json`** (ví dụ `"LO.1.3"`, `"LO.3.2"`). Quyết định câu hỏi thuộc ô nào của đề cuối kỳ. |
| `difficulty` | chuỗi | ✅ | `"easy"` (Dễ), `"medium"` (Trung bình) hoặc `"hard"` (Khó). |
| `type` | chuỗi | ✅ | `"single"` (chọn 1 đáp án) hoặc `"multi"` (chọn nhiều đáp án). |
| `prompt` | chuỗi | ✅ | Đề bài. Có thể dùng ký tự tiếng Việt, ngoặc kép “ ”, công thức đơn giản; không trùng lặp giữa các câu. |
| `options` | mảng chuỗi | ✅ | Từ 2 đến 5 phương án, không trùng nhau. Thường dùng 4 phương án A–D. |
| `answer` | số / mảng số | ✅ | Với `single`: chỉ số (0-based) của đáp án đúng — `0` = A, `1` = B, `2` = C, `3` = D. Với `multi`: mảng các chỉ số đáp án đúng, ví dụ `[0, 2]`. |
| `explanation` | chuỗi | ✅ | Giải thích chi tiết; nên nêu cả lý do đáp án đúng và vì sao các phương án khác chưa đúng, có thể nhắc mục lý thuyết liên quan. |

### Câu hỏi nhiều đáp án (`multi`)

```json
{
  "id": "c01-21",
  "topic": "1.5 Mô hình phân tích SOAR",
  "lo": "LO.1.1.1",
  "difficulty": "medium",
  "type": "multi",
  "prompt": "Những hoạt động nào sau đây thuộc bước “Thu thập dữ liệu” (Obtain the data)? (Chọn tất cả đáp án đúng)",
  "options": ["...", "...", "...", "..."],
  "answer": [0, 2],
  "explanation": "..."
}
```

- Trong chế độ luyện tập, học viên chọn nhiều ô rồi nhấn **Kiểm tra**; đúng khi chọn đúng **chính xác** tập đáp án đúng (không thừa, không thiếu).
- Trong đề thi cuối kỳ, câu `multi` cũng được tính đúng nếu chọn đúng đủ tập đáp án.

### Thêm câu hỏi

1. Mở `questions/chXX.json` của chương tương ứng.
2. Chọn `id` mới chưa dùng (ví dụ chương 3 đang có tới `c03-16` → thêm `c03-17`).
3. Copy một object câu hỏi mẫu, sửa nội dung; nhớ điền `lo` đúng mã trong `blueprint.json`.
4. Nếu muốn câu hỏi xuất hiện trong đề thi cuối kỳ, `lo` phải thuộc một mục được kiểm tra (`count > 0`); câu có `lo` của mục 0 câu vẫn dùng để luyện tập nhưng sẽ không được rút vào đề.
5. Chạy `node scripts/validate-data.mjs`.

### Sửa câu hỏi

Sửa trực tiếp trường tương ứng trong file JSON. Nếu đổi thứ tự `options` thì **phải cập nhật lại `answer`** (và kiểm tra lại nội dung `explanation` có còn nhắc đúng phương án A/B/C/D không). Nếu đổi `id`, lịch sử tiến độ cũ của câu đó sẽ không còn khớp (tiến độ lưu theo `id`) — tránh đổi `id` khi không cần thiết.

### Xóa câu hỏi

Xóa object khỏi mảng `questions`. Không cần sửa chỗ khác:
- Tổng số câu, độ phủ blueprint, tiến độ chương tự tính lại.
- Nếu câu từng được làm, bản ghi tiến độ cũ trong trình duyệt sẽ bị bỏ qua (không gây lỗi).
- Validator sẽ báo nếu sau khi xóa, một ô LO không còn đủ câu dự phòng cho đề cuối kỳ.

### Quy tắc nội dung nên theo

- Bám sát PDF gốc trong `materials/`; ghi `topic` theo số mục trong tài liệu.
- Mỗi câu chỉ kiểm tra **một** ý chính và có **một đáp án đúng duy nhất** (toàn bộ ngân hàng hiện dùng `type: "single"`).
- Phương án nhiễu nên hợp lý, dựa trên các hiểu nhầm thường gặp; bốn phương án đồng nhất về ngữ pháp, cấu trúc và độ dài — không để đáp án đúng dài hơn hẳn hoặc khác kiểu diễn đạt.
- Không dùng phương án "tất cả đáp án trên", "không có đáp án nào đúng", "tất cả đều đúng/sai".
- Tránh từ tuyệt đối trong phương án ("luôn luôn", "không bao giờ", "tất cả", "mọi", "chỉ", "duy nhất", "chắc chắn", "hoàn toàn", "không thể", "bắt buộc", "tuyệt đối", "bất kỳ") vì dễ bị loại bằng mẹo; diễn đạt trung tính, chính xác.
- Hạn chế câu hỏi phủ định ("KHÔNG thuộc…"); nếu buộc phải dùng thì in hoa "KHÔNG" và giải thích rõ trong `explanation`.
- Với câu tính toán: kiểm tra lại số liệu; dùng định dạng số thống nhất (bài đang dùng dấu chấm ngăn cách nghìn, dấu phẩy thập phân: `1.759,20`).
- Trải đều đáp án đúng ở các vị trí A/B/C/D (validator cảnh báo nếu > 42% đáp án rơi vào cùng một vị trí).
- `explanation` không nên phụ thuộc vào thứ tự phương án (tránh "phương án A/B…" hoặc "lần lượt là…") để có thể xáo/đổi vị trí đáp án mà không phải sửa giải thích.
- Validator cũng cảnh báo khi đáp án đúng dài/ngắn bất thường so với phương án nhiễu, độ dài các phương án chênh lệch quá lớn, hoặc phương án chứa từ tuyệt đối / dạng "tất cả đáp án trên".

---

## 4. `blueprint.json` — ma trận đề thi cuối kỳ

```json
{
  "title": "Thi cuối kỳ — Hệ hỗ trợ quyết định & Trí tuệ kinh doanh",
  "examFormat": "Trắc nghiệm tiếng Việt 60 câu, 70 phút, được dùng tài liệu giấy ...",
  "totalQuestions": 60,
  "durationMin": 70,
  "passThreshold": 70,
  "groups": [
    {
      "code": "LO.1",
      "short": "LO.1 · Nền tảng & dữ liệu",
      "title": "Mô tả nhóm chuẩn đầu ra...",
      "count": 15,
      "items": [
        {
          "code": "LO.1.3",
          "short": "Nguồn dữ liệu, kiểu dữ liệu, ETL & đạo đức dữ liệu",
          "title": "Mô tả đầy đủ chuẩn đầu ra...",
          "count": 5,
          "sections": "C2",
          "chapters": [2],
          "assessed": true
        }
      ]
    }
  ]
}
```

Cách hoạt động của **Thi cuối kỳ mô phỏng**:
1. Với mỗi `item` có `assessed: true` và `count > 0`, ứng dụng lọc tất cả câu hỏi có `lo === item.code`, xáo trộn và lấy đúng `count` câu.
2. Gộp toàn bộ câu đã rút rồi xáo trộn thứ tự → bài thi `totalQuestions` câu, đồng hồ `durationMin` phút, ngưỡng đạt `passThreshold` %.
3. Kết quả được chia theo từng ô LO để biết phần nào còn yếu.

Ràng buộc (validator kiểm tra):
- Tổng `count` các `item` trong một nhóm = `group.count`; tổng các nhóm = `totalQuestions`.
- `code` của các `item` là duy nhất.
- Mỗi `item` được kiểm tra phải có ngân hàng câu hỏi (`lo` tương ứng) **≥ `count`**; khuyến nghị ≥ 1,5× để có đề khác nhau mỗi lần thi (validator cảnh báo nếu thấp hơn).
- `chapters` của mỗi `item` nên khớp với chương chứa câu hỏi (validator cảnh báo nếu lệch).

Ví dụ muốn đề cuối kỳ còn **50 câu / 60 phút**: sửa `totalQuestions`, `durationMin` và giảm `count` ở các `item`/`group` cho khớp. Muốn thêm ô kiến thức mới: thêm object vào `items` (và tăng `group.count`), gắn `"lo": "<mã mới>"` cho các câu hỏi liên quan, rồi chạy validator.

> `LO.4.3` (phối hợp nhóm & bảo vệ kết quả) có `count: 0`, `assessed: false` — giữ lại để ma trận hiển thị đúng theo đề cương; không rút câu vào đề.

---

## 5. `handbook/chXX.json` — sổ tay ôn tập

```json
{
  "chapter": 3,
  "title": "Thống kê cơ bản",
  "summary": ["Ý chính thứ nhất...", "Ý chính thứ hai..."],
  "quickRules": [
    {
      "title": "Công thức thống kê cần nhớ",
      "items": ["Điểm z: z = (x − μ) / σ...", "IQR = Q3 − Q1..."]
    }
  ],
  "glossary": [
    { "term": "Tổng thể (Population)", "definition": "Một nhóm các hiện tượng có điểm chung..." }
  ]
}
```

- `summary`: mảng đoạn văn, hiển thị ở mục **Ý chính cần nhớ**.
- `quickRules`: mảng nhóm quy tắc; mỗi nhóm có `title` và `items` (mảng chuỗi) — dùng cho công thức, bảng so sánh nhanh, quy trình…
- `glossary`: mảng thuật ngữ `{ term, definition }`, có ô tìm kiếm phía trên (tìm không dấu vẫn ra kết quả).
- `chapter` phải trùng `id` chương trong `chapters.json`.

---

## 6. Chạy kiểm tra & xem độ phủ

```bash
node scripts/validate-data.mjs
```

Ví dụ đầu ra rút gọn:

```text
Chương 3 · 16 câu hỏi — độ khó: dễ 2 / TB 13 / khó 1 — single 16 / multi 0
  Phân bổ theo LO: LO.2.1: 16
  Sổ tay: 10 ý chính, 5 nhóm quy tắc, 21 thuật ngữ.
...
=== Ma trận đề thi cuối kỳ (blueprint.json) ===
Đề: 60 câu / 70 phút — ngân hàng hiện có: 154 câu.
Mã LO       | Câu trên đề | Ngân hàng | Dự phòng | Chương | Nội dung
LO.2.1      |            5 |        16 |       11 | 3      | Lấy mẫu, thống kê & kiểm định
...
✓ Dữ liệu hợp lệ.
```

Khi có lỗi, script liệt kê từng lỗi và thoát với mã khác 0 (có thể dùng trong CI hoặc pre-commit hook nếu muốn).
