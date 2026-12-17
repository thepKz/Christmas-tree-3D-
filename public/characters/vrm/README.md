# Thử hai nhân vật Giáng sinh

## Xem trước trên máy

1. Mở trang với `?vrm`, hoặc chọn **Thử VRM** trong bảng `?debug=perf`. Nếu đường dẫn đã có `?`, thêm `&vrm` trước phần `#` và giữ nguyên phần còn lại.
2. Kéo tệp `.vrm` vào cảnh hoặc bấm **Chọn tệp VRM**. Tệp chỉ được đọc trên thiết bị, không tải lên máy chủ. Có thể thả tệp mới để thay người đang xem. Dùng tên `him.vrm` cho Anh (1,80 m), `her.vrm` cho Em (1,70 m). Phòng thử mặc định chọn Em.
3. Chọn đứng, đi bộ hoặc chạy. Thử nút nhảy, chớp mắt và lần lượt chọn mỉm cười, ngạc nhiên, ngượng. Dùng nút xoay và cận mặt để xem tóc, vai, cổ áo và ánh mắt. Nút máy ảnh lưu khung cảnh PNG không kèm thanh công cụ. Bấm nút đóng để trở về món quà.
4. Nếu thấy **Cần giảm tải**, bản thử vẫn mở nhưng bản chơi sẽ dùng nhân vật dự phòng. Kiểm tra lại số tam giác và lượt vẽ sau khi xuất.

## Xuất từ VRoid Studio

- Ưu tiên **VRM 1.0**. Có thể thử lại bản 0.x có sẵn. Giữ xương người, mắt, biểu cảm và chuyển động tóc, khăn, váy. Mỗi nhân vật là một tệp, có đủ hình và texture bên trong.
- Trong phần giảm đa giác, ưu tiên giảm lớp áo khuất và chi tiết tóc nhỏ. Giữ đường viền mặt, mi mắt, bàn tay và các khớp. Mục tiêu điện thoại là khoảng **12.000 tam giác**. Kiểm tra lại khi chạy và nhảy để phát hiện tay áo bị xuyên.
- Gộp các texture dùng chung vào atlas, ưu tiên **2 đến 4 vật liệu**. Đừng gộp nhầm phần trong suốt của tóc với da. Nhắm tới tối đa **5 lượt vẽ và 24.998 tam giác** trong số đo của phòng thử. Bóng dưới chân dùng thêm một lượt và hai tam giác. Viền nổi sẽ tự tắt nếu vượt ngân sách.
- Texture khuôn mặt 1.024 px cho điện thoại, tối đa 2.048 px nếu chỉ xem trên máy tính. Các phần khác tối đa 1.024 px. Giữ bản gốc riêng để xuất lại. Công cụ nén không tự giảm đa giác.
- Tên biểu cảm nên có `blink`, `happy`, `surprised` và `shy` hoặc `blush`. Nếu không có `shy`, phòng thử dùng biểu cảm thư giãn và hạ ánh mắt khi tệp hỗ trợ. Không có xương động thì tóc và khăn sẽ không tự đung đưa.

## Dùng trong món quà

Đặt tệp của Em tại `public/characters/vrm/her.vrm` và của Anh tại `public/characters/vrm/him.vrm`. Có thể thay từng người. Xây dựng lại trang rồi thử chế độ đi bộ ở đường dẫn bình thường, không có `?vrm`.

Mỗi người được kiểm tra riêng. Nếu thiếu tệp, tệp hỏng hoặc vượt giới hạn, trang thử mô hình Blender rồi dùng nhân vật có sẵn. Trang thử không tự thay tệp chính. Chỉ đặt vào `public` những nhân vật mà hai người đồng ý chia sẻ vì người xem có thể tải tệp về.

## Nén bản dành cho điện thoại

Trong thư mục dự án, dùng Node.js 24 và các gói công cụ riêng trong `tools/vrm`. Ví dụ khi bản xuất gốc tên `her.vrm` nằm ở thư mục dự án:

```sh
node tools/vrm/optimize.mjs her.vrm her-mobile.vrm 1024
```

Tệp đích phải có tên mới. Dùng bản xuất VRoid gốc, không nén lại bản đã dùng Meshopt. Công cụ báo dung lượng, số tam giác, lượt vẽ gốc và kết quả nạp lại. Sau khi thấy `Reload OK`, mở `?vrm` và thử bản mới, nhất là lúc chớp mắt, xoay và nhảy. Số lượt vẽ khi chơi có thể cao hơn nếu bật viền. Chỉ thay bản đang dùng sau khi đã kiểm tra.
