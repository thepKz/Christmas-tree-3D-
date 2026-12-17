# Công Túa | Bàn giao kỹ thuật

Nguồn `public/characters/her/` và `public/wardrobe/` tại `25bb144` (S12 và T7) cộng hiệu chỉnh MO `geometry/her.bin` (83.852 byte). Cao 1,700 m, đế giày ở 0 m, không tính mũ. Hệ glTF +Y lên, +Z trước. Tóc đen, kẹp hồng và mũ nồi giữ riêng ở nguồn. [Góc xoay](../renders/her-turntable.webp), [tư thế](../renders/her-poses.webp), [lễ phục](../renders/her-formal.webp), [đối chiếu T7](../renders/look/her.webp).

| Mức | Thân và tóc | Mặt | Mắt | Tổng tam giác | Xương tác động |
|---|---:|---:|---:|---:|---:|
| 0 | 24.414 | 3.184 | 1.640 | 29.238 | 47 |
| 1 | 9.532 | 1.316 | 632 | 11.480 | 47 |
| 2 | 3.616 | 840 | 392 | 4.848 | 47 |

Mỗi mức có 3 lượt vẽ gốc và 3 vật liệu. GLB thân 1.291.956 / 895.316 byte, mặt 501.352 / 254.844 byte. LOD2 dùng chung buffer đỉnh, UV, morph và texture của LOD1; chỉ thay chỉ mục. Bảng skin 51 xương thay vì 75; vẫn giữ node điều khiển và ngón tay trong rig. Tối đa hai ảnh hưởng mỗi đỉnh. Bốn morph `Shoulder.L`, `Shoulder.R`, `Knee.L`, `Knee.R` chạy trước skin. Tóc gáy bám ngực ở vùng khăn, ngọn giữ chuyển động; tóc mai dịch ra trước tối đa 28 mm. Thử lại chuyển động gió khi thay rig.

## Bản đồ

- `textures/MO-model/her.webp` 1024², sRGB, UV0 không lật Y, 327.290 byte. Giữ nguyên alpha tóc S12, ngưỡng MASK 0,44. Thay atlas thân nếu tích hợp MO. `cashmere.webp` 512² là mẫu độ sáng để bake phần dạ ở góc trên trái, không cần sampler riêng. `COLOR_0.rgb` tuyến tính đã nhân AO; không nhân `_AO` lần nữa. `_SURFACE.xy` là mã vật liệu và độ dày viền, `_OUTLINE` là hướng trong không gian model.
- `mask.webp` tuyến tính: R ô atlas, G nhám, B phản sáng tóc. `ramp.webp` sRGB: cột theo sáng, hàng theo vật liệu. Atlas mặt nhúng 1024² sRGB. `face_sdf.webp` 1024² tuyến tính: R ngưỡng góc đèn, G AO, B mã vùng và độ bóng môi. `Face.COLOR_0.rg` mã hóa hướng viền bát diện, B bề rộng. `eye_over._glint` đánh dấu điểm sáng. Xem `public/characters/her/face_sdf.md`.
- Trang phục `winter`, `wool`, `lantern`, `star`, `snow`: WebP sRGB 1024², màu đỉnh tuyến tính, `_finish.x` trộn vải với màu nhuộm. Một lượt vẽ bổ sung sau khi cắt phần áo gốc. Dùng bảng cắt LOD1, không dùng chỉ mục rút gọn cho tủ đồ.

## Giới hạn

Chưa gắn vào runtime K/X. Không tính viền, bóng, phụ kiện rời, cánh và hiệu ứng. Kiểm va chạm theo cặp tại năm tư thế, không phải kiểm liên tục hai người. Xem [kiểm tra R3](../result3.md), [lưới LOD2](../renders/lod2.webp) và [thứ tự nạp](../result.md#requests-to-coordinator).
