# F4 gửi U và K: quyền nhận chạm trong phòng 06

V15: HUD có thể nhận cả chạm lệch vài px khỏi biên CSS. Với m3 tại 844×390, V5 ghi nhận canvas khi gọi `elementFromPoint` nhưng đích của `pointerdown` là `.walk-zone`. Không thu nhỏ vùng đi bộ hoặc khoét lỗ cố định theo ảnh chụp.

- U: giữ nút và bảng đang mở phía trên vùng điều khiển, không đặt lớp nhận chạm mới trên ảnh. Xin xuất điều kiện chặn UI trong `src/ui/prompts.ts:22` thành hàm dùng chung khi U thay đổi HUD. Hiện F kiểm tra riêng menu, bàn phím, dialog, chuyển phòng, HUD ẩn/inert và bảng xã hội; không phụ thuộc module U được tải.
- K: giữ `.walk-zone` là đích của cần, nhận giữ con trỏ tại phần tử, không bắt trước F trên window. F chỉ giữ lần nhấn trúng đích 3D trong phòng 06. Khi kéo từ 8 px, F trả điểm bắt đầu về chính vùng cần bằng một `pointerdown` không nổi bọt, cùng pointerId, trước khi sự kiện di chuyển đến K. Không phát thêm click hay mở ảnh bên K.
- Nghiệm thu: chạy `node lanes/F-memories/touch4.mjs` với harness V. Mỗi cỡ cần mở đúng 25/25 ảnh và 5/5 phim, không trôi nhân vật. Thử thêm kéo từ ảnh trái, kéo vùng trống, xoay bên phải và mở menu trên dây ảnh. Không thay bố cục HUD trong lane F.
