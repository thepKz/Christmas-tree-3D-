# Anh | Bàn giao kỹ thuật

Nguồn `public/characters/him/` và `public/wardrobe/` tại `25bb144` (S12 và T7) cộng hiệu chỉnh MO `geometry/him.bin` (66.936 byte). Cao 1,800 m từ đế giày, đế ở 0 m. Hệ glTF +Y lên, +Z trước. Tóc ngắn đen ánh tím và áo duffle xanh đêm. [Góc xoay](../renders/him-turntable.webp), [tư thế](../renders/him-poses.webp), [lễ phục S11](../renders/him-formal.webp), [đối chiếu T7](../renders/look/him.webp).

| Mức | Thân và tóc | Mặt | Mắt | Tổng tam giác | Xương tác động |
|---|---:|---:|---:|---:|---:|
| 0 | 21.176 | 3.184 | 1.440 | 25.800 | 60 |
| 1 | 9.896 | 1.316 | 604 | 11.816 | 60 |
| 2 | 3.614 | 840 | 394 | 4.848 | 58 |

Mỗi mức có 3 lượt vẽ gốc và 3 vật liệu. GLB thân 1.134.888 / 867.644 byte, mặt 471.852 / 246.452 byte. LOD2 chỉ thay chỉ mục trên buffer LOD1. Giữ rig 70 node; bảng skin 60 thay vì 66 xương có ảnh hưởng ban đầu. Chuyển đốt cuối ngón giữa, áp út, út hai bên về đốt liền trước trong găng. Không còn chuyển động riêng ở sáu đầu ngón đó. Giữ ngón trỏ, ngón cái, khớp mắt và hàm. Tối đa hai ảnh hưởng mỗi đỉnh. `Shoulder.L`, `Shoulder.R`, `Knee.L`, `Knee.R` chạy trước skin.

## Bản đồ

- `textures/MO-model/him.webp` 1024², sRGB, UV0 không lật Y, 318.624 byte. Giữ nguyên alpha tóc S12, ngưỡng MASK 0,44. Thay atlas thân nếu tích hợp MO. `cashmere.webp` 512² là mẫu độ sáng bake vào ô dạ phía trên trái, không cần sampler riêng. `COLOR_0.rgb` tuyến tính gồm AO, `_AO` chỉ để kiểm. `_SURFACE.xy` là mã vật liệu và độ dày viền, `_OUTLINE` là hướng trong không gian model.
- `mask.webp` tuyến tính: R ô atlas, G nhám, B phản sáng tóc. `ramp.webp` sRGB: cột theo sáng, hàng theo vật liệu. Atlas mặt nhúng 1024² sRGB. `face_sdf.webp` 1024² tuyến tính: R ngưỡng góc đèn, G AO, B mã vùng và độ bóng môi. `Face.COLOR_0.rg` mã hóa hướng viền bát diện, B bề rộng; `eye_over._glint` đánh dấu điểm sáng. Xem `public/characters/him/face_sdf.md`.
- Áo `winter` dùng `duffle.webp` 704², `wool`, `lantern`, `star`, `snow` dùng WebP cùng tên 1024². sRGB, màu đỉnh tuyến tính, `_finish.x` trộn vải với màu nhuộm. Một lượt vẽ bổ sung sau cắt áo gốc bằng bảng cắt LOD1.

## Giới hạn

Chưa gắn vào runtime K/X. Không tính viền, bóng, phụ kiện rời, cánh và hiệu ứng. Kiểm va chạm theo cặp tại năm tư thế, chưa kiểm gió và tương tác cả hai cùng lúc. Xem [kiểm tra R3](../result3.md), [lưới LOD2](../renders/lod2.webp) và [thứ tự nạp](../result.md#requests-to-coordinator).
