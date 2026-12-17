# Giáng sinh của hai ta | Mô hình tĩnh

GLB tự chứa, mét, +Y lên, +Z hướng ra trước. Gốc ở giữa đáy hộp bao. Đo ở hệ tọa độ cảnh sau khi giải nén, bao gồm cả mép trong suốt của thẻ lá. Sai số đáy do lượng tử hóa dưới 0,2 mm.

| Tệp | Byte GLB | Tam giác | Draw/pass | min XYZ (m) | max XYZ (m) |
| --- | ---: | ---: | ---: | --- | --- |
| gifts.glb | 427964 | 20647 | 4 | -0.59020, 0, -0.37851 | 0.59020, 0.41734, 0.37851 |
| cabin.glb | 362824 | 13328 | 2 | -3.76503, -0.00015, -3.68505 | 3.76503, 6.17865, 3.68505 |
| pine.glb | 220552 | 3752 | 3 | -2.02227, 0, -2.10018 | 2.02227, 6.79000, 2.10018 |

- **gifts**: `letterpress`, `gilt_fans` (AO Cycles đã nhân vào màu), `satin`, `seals_and_braid`. Đây là một cụm năm hộp, không có lỗ cho thân cây. Đặt lệch về phía người xem, không đặt trùng thân. Cần ánh sáng môi trường để bắt sáng kim loại và nơ.
- **cabin**: `winter_cedar`, `window_emissive`. Cửa sổ và đèn dùng chung bản đồ phát sáng, cường độ 5.8. Đỉnh ống khói xấp xỉ (1.573, 6.179, -1.463) m trước khi đặt nhà.
- **pine**: `pine_needles` (hai mặt, MASK 0.39), `pine_bark`, `pine_snow`. Giữ alpha test và depth write. Tạo ba nhóm instance theo vật liệu; chi phí hình học là 3752 × số cây hiện, không phải 3752 cho cả rừng.

Dùng `loadGLB` với MeshoptDecoder. Giữ `COLOR_0`, UV và ma trận của mesh con: Meshopt dùng `KHR_mesh_quantization` nên khi lấy geometry ra để instance, cập nhật ma trận thế giới và nhân cả transform của mesh nguồn vào transform từng cây. Không thay scale/position của mesh con bằng transform đặt cảnh. Texture WebP nhúng sẵn, không cần tệp phụ hay Draco.

Quy trình dựng lại, kiểm tra và ảnh Eevee: `lanes/H-blender/result.md` trong repo.
