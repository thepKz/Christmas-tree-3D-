# Chữ Việt cho Giáng sinh của hai ta

`src/styles/base.css` cấp các biến bên dưới. Dùng lại chúng, không nạp thêm phông. Xem mẫu ở `tools/type-specimen.html`.

| Vai trò | CSS | Quy tắc |
| --- | --- | --- |
| Tiêu đề | `font: 600 3rem/var(--leading-title) var(--serif)` | Cormorant Garamond, dòng 1.26, `text-wrap: balance`. Nhấn bằng italic 600 màu `--foil`, không giả nét. |
| Lời đề tặng, thư, chữ ký | `font: 400 1.5rem/var(--leading-script) var(--script)` | Great Vibes, dòng 1.52, `letter-spacing: normal`, không ép nghiêng. Dùng `--ink` và `--ink-red` trên giấy ngà. |
| Chú thích ảnh | `font: italic 600 1.5rem/1.38 var(--serif)` | Cân dòng, giữ đủ khoảng trống cho dấu trên và đuôi chữ. |
| Nút, nhãn | `font: 500 1rem/var(--leading-ui) var(--sans)` | Be Vietnam Pro, dòng 1.5. Đếm ảnh dùng 400, ngày dùng 500 và `font-variant-numeric: tabular-nums`. |

- Trên cảnh sáng, đặt nền đủ tối để chữ thường đạt 4.5:1. Giữ vùng chạm tối thiểu 46 px. Không cắt chữ bằng chiều cao cố định hoặc `overflow: hidden`.
- Dùng `lang="vi"`, Unicode NFC, xưng “Anh” và “Em”. Dấu câu sát chữ bên trái. Dùng “ngoặc kép”, dấu ba chấm … và khoảng trắng giữa các cụm; tránh U+00B7 và U+2014. Không tự viết hoa cả dòng. Đoạn văn dùng `text-wrap: pretty`, giữ hai tiếng cuối cùng dòng.
- Với canvas, lấy stack bằng `getComputedStyle(document.documentElement).getPropertyValue('--serif')` hoặc `--script`, nạp đúng kiểu và chuỗi bằng `document.fonts.load(font, text)` trước khi đo. Chừa cả `actualBoundingBoxAscent` và `actualBoundingBoxDescent`, đặc biệt với “Ước”, “Gửi”, “Ễ”, “Đặng”.
- Hiện dùng CSS2 `display=swap`. `node tools/fetch-fonts.mjs --check` chỉ kiểm CSS. Sau khi được duyệt, điều phối viên chạy `node tools/fetch-fonts.mjs --download` rồi thay ba thẻ liên kết Google trong `index.html` bằng `<link rel="stylesheet" href="/fonts/fonts.css">`. Phân phối cả các tệp OFL. Công cụ không tự sửa HTML.
