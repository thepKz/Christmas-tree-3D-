# T8 gửi K13 | Màu và khối gương mặt

Giữ hợp đồng T7. Mặt và mắt dùng chung WebP sRGB nhúng trong GLB, chỉ giải mã sang linear một lần. `face_sdf.webp` là dữ liệu tuyến tính: R đổi hướng theo đèn, G là AO, B của da 32/255 và son 33..60/255. Lấy G và B bằng UV gốc, không lật theo đèn. Giữ `_glint` và `_fringe_ink` riêng.

T8 tăng tương phản hông mũi, má và nếp mí, để lại một vệt bóng ngắn ở môi dưới ngay trên albedo. K giữ sắc albedo khi nhân ramp, tránh nâng trắng cả da. Phần `play` gần cuối `toon.ts` đang pha màu tím vào vị trí cố định (0.5, 0.51). Hãy dùng mặt nạ B thay vị trí đó để không xóa ánh son, nhất là khi nói. Đối chiếu 0°, 30°, 60° ở 667×375 với mặt LOD1, nhất là phía má sáng và sống mũi. T không thay shader K.
