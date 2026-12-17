# Giáng sinh của hai ta | Mô hình tĩnh

GLB tự chứa, mét, +Y lên, +Z hướng ra trước trừ tàu và xe tuần lộc (đi theo +X). Gốc ở giữa đáy hộp bao, riêng đoàn tàu lấy tâm ray. Đo ở hệ tọa độ cảnh sau khi giải nén, bao gồm cả mép trong suốt của thẻ lá. Sai số đáy do lượng tử hóa dưới 0,4 mm.

| Tệp | Byte GLB | Tam giác | Draw/pass | min XYZ (m) | max XYZ (m) |
| --- | ---: | ---: | ---: | --- | --- |
| gifts.glb | 427964 | 20647 | 4 | -0.59020, 0, -0.37851 | 0.59020, 0.41734, 0.37851 |
| cabin.glb | 362824 | 13328 | 2 | -3.76503, -0.00015, -3.68505 | 3.76503, 6.17865, 3.68505 |
| pine.glb | 220552 | 3752 | 3 | -2.02227, 0, -2.10018 | 2.02227, 6.79000, 2.10018 |
| train.glb | 282832 | 22244 | 5 | -1.26400, 0, -1.26400 | 1.26400, 0.43200, 1.27101 |
| snowman.glb | 290428 | 11540 | 3 | -0.69762, 0, -0.42473 | 0.69762, 1.69785, 0.42473 |
| sleigh.glb | 147340 | 7618 | 1 | -4.35660, 0.00032, -0.43982 | 4.35660, 2.15741, 0.43982 |
| lantern_star.glb | 171360 | 2824 | 2 | -0.34292, 0, -0.10402 | 0.34292, 1.24946, 0.10402 |
| grotto.glb | 350164 | 13114 | 3 | -1.01550, -0.00004, -0.48672 | 1.01550, 1.57204, 0.48672 |

- **gifts**: `letterpress`, `gilt_fans` (AO Cycles đã nhân vào màu), `satin`, `seals_and_braid`. Đây là một cụm năm hộp, không có lỗ cho thân cây. Đặt lệch về phía người xem, không đặt trùng thân. Cần ánh sáng môi trường để bắt sáng kim loại và nơ.
- **cabin**: `winter_cedar`, `window_emissive`. Cửa sổ và đèn dùng chung bản đồ phát sáng, cường độ 5.8. Đỉnh ống khói xấp xỉ (1.573, 6.179, -1.463) m trước khi đặt nhà.
- **pine**: `pine_needles` (hai mặt, MASK 0.39), `pine_bark`, `pine_snow`. Giữ alpha test và depth write. Tạo ba nhóm instance theo vật liệu; chi phí hình học là 3752 × số cây hiện, không phải 3752 cho cả rừng.
- **train**: `poinsettia_enamel`, `express_glow` (4, cửa cabin và đèn pha). Bánh và tay biên tĩnh theo thân. Không cần ghép lại các toa.
- **snowman**: `sugar_snow`, `holly_and_coal`, `cranberry_knit`. Giữ UV lặp theo vòng khăn.
- **sleigh**: `midnight_carving`. Một mesh tối, bốn tuần lộc nối đuôi. Nhìn từ +Z để thấy rõ gạc và chân. Không thêm phát sáng.
- **lantern_star**: `bamboo_and_leaf_gold`, `star_glow` (2.68). Giấy đục hoa bằng bản đồ sáng, không dùng alpha blend. Tâm đèn ở Y = 0.89 m, đáy cán ở Y = 0.
- **grotto**: `paper_slate`, `carved_sanctuary`, `manger_glow` (4.5). Hốc sáng, nến và sao dùng chung atlas. Không có đèn động nhúng trong GLB.

## Chạy tàu quanh gốc cây

- Giữ `track` tại gốc (6528 tam giác, 1 draw). Tâm đường chạy R = 1.15 m, tâm hai thanh ray ở R = 1.075 và 1.225 m, mặt ray Y = 0.029 m. Tà vẹt chạm vào trong tới R = 1.036 m.
- Ba pivot giữa đáy là `engine` (7944, 2 draw), `wagon_1` (3424, 1), `wagon_2` (4348, 1). Cả ba hướng +X cục bộ, đã đặt tiếp tuyến trên ray. Giữ nguyên pose và xoay chung ba pivot quanh +Y, hoặc với quãng đường `s` mét và độ trễ lần lượt 0, 0.399, 0.760 m, đặt `a = (s - trễ) / 1.15`, `position = (1.15 sin a, 0.029, 1.15 cos a)`, `rotation.y = a`. Không ghi đè transform các con `*_body`.
- Không đặt ray cùng bố trí quà vòng 1 chưa chỉnh: đỉnh lưới quà vươn tới R = 1.219 m. Với tâm đáy cụm quà tại (-0.09, 0, 0.56), scale đều 0.92 và góc Y = -0.21 rad, bán kính lớn nhất còn 0.930 m. Kiểm lại cành thấp và bóng sau khi tích hợp.

## Nạp mô hình

Dùng `loadGLB` với MeshoptDecoder. Giữ `COLOR_0`, UV và ma trận của mesh con: Meshopt dùng `KHR_mesh_quantization` nên khi lấy geometry ra để instance, cập nhật ma trận thế giới và nhân cả transform của mesh nguồn vào transform từng cây. Không thay scale/position của mesh con bằng transform đặt cảnh. Texture WebP nhúng sẵn, không cần tệp phụ hay Draco.

Quy trình dựng lại, kiểm tra và ảnh Eevee: `lanes/H-blender/result.md` và `lanes/H-blender/result2.md` trong repo.
