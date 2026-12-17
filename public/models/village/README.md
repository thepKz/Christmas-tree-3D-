# Làng đêm Giáng sinh

GLB theo mét, +Y lên, mặt tiền hướng +Z. Mỗi mẫu là một **node gốc** độc lập, tâm đáy hộp bao tại (0,0,0). Các mẫu trong cùng tệp chồng tại gốc để lấy riêng bằng `scene.getObjectByName(name)`, không thêm cả thư viện vào cảnh. Giữ biến đổi con `*_body` do Meshopt lượng tử hóa. Nếu gộp/instance hãy nhân ma trận tương đối của từng mesh con, không lấy trực tiếp `geometry` rồi bỏ qua scale. Điểm neo là con trực tiếp của gốc, không nằm trong mesh.

## Kích thước sau nén

| Tệp | Byte | Tam giác | Lượt vẽ khi hiện mỗi mẫu một lần |
|---|---:|---:|---:|
| houses.glb | 1475652 | 66870 | 16 |
| church.glb | 613448 | 24128 | 2 |
| market.glb | 698640 | 28704 | 15 |
| plaza.glb | 1014144 | 16476 | 2 |

Kích thước dưới đây gồm cả diềm mái và trang trí. Cột va chạm là gợi ý hộp X × Z cho người đi bộ, sau `@` là lệch tâm X, Z trong hệ cục bộ, xoay cùng mẫu. Đo theo đỉnh thấp tới 1,75 m, làm tròn ra ngoài. Với cột, biển và giếng có thể dùng trụ tròn. Đây không phải collider đã đăng ký.

| Node | X × Z (m) | Cao (m) | Va chạm gợi ý (m) | Tam giác | Lượt vẽ |
|---|---:|---:|---|---:|---:|
| house_01 | 7.269 × 7.709 | 8.925 | 6.82 × 6.92 @ 0, -0.17 | 7798 | 2 |
| house_02 | 8.852 × 8.608 | 8.426 | 8.42 × 8.32 @ 0, 0.08 | 7762 | 2 |
| house_03 | 6.676 × 8.409 | 11.825 | 6.22 × 8.14 @ 0, 0.09 | 8988 | 2 |
| house_04 | 8.936 × 7.208 | 8.685 | 8.82 × 6.42 @ 0, -0.18 | 8736 | 2 |
| house_05 | 7.974 × 8.104 | 9.175 | 7.53 × 7.32 @ 0, -0.18 | 8600 | 2 |
| house_06 | 8.975 × 7.808 | 9.070 | 8.52 × 7.54 @ 0, 0.09 | 8020 | 2 |
| house_07 | 6.361 × 9.207 | 11.295 | 5.92 × 8.92 @ 0, 0.08 | 8576 | 2 |
| house_08 | 9.466 × 8.708 | 8.915 | 9.02 × 7.92 @ 0, -0.17 | 8390 | 2 |
| church | 11.623 × 12.868 | 17.647 | 11.41 × 12.68 @ -0.08, 0.07 | 24128 | 2 |
| stall_01 | 3.631 × 2.305 | 3.019 | 3.24 × 2.19 @ 0, 0.03 | 5694 | 2 |
| stall_02 | 3.631 × 2.305 | 3.047 | 3.24 × 2.19 @ 0, 0.03 | 5970 | 2 |
| stall_03 | 3.631 × 2.305 | 3.073 | 3.24 × 2.19 @ 0, 0.03 | 4584 | 2 |
| stall_04 | 3.631 × 2.305 | 3.101 | 3.24 × 2.19 @ 0, 0.03 | 6838 | 2 |
| lamp_post | 0.814 × 0.750 | 3.452 | r = 0.27 | 1732 | 2 |
| bench | 1.931 × 0.704 | 1.010 | 1.94 × 0.71 | 916 | 1 |
| fence | 2.570 × 0.494 | 1.255 | 2.58 × 0.50 | 1130 | 2 |
| signpost | 1.278 × 0.391 | 2.520 | r = 0.20 ở chân | 392 | 1 |
| well | 2.582 × 1.990 | 3.045 | r = 1.06, tay quay nhô sang +X | 1448 | 1 |
| plaza | 28 × 28 | 1.162 | Chỉ chặn tường, không chặn đĩa | 16476 | 2 |

## Điểm neo và mặt đất

- `lights_<mái>_<L hoặc R>_<0..2>` lần lượt đầu, giữa, cuối từng mép mái theo hệ cục bộ. Mái `01`, `02`, `03`, `04a`, `04b`, `05`, `05c`, `06`, `07`, `08`, `church`. `smoke_01` đến `smoke_08` và `smoke_08b` tại miệng ống khói.
- `lights_stall_01_0` đến `lights_stall_04_2`: ba điểm ngang diềm mỗi quầy. Bánh gừng, châu thủy tinh, rượu nóng, hộp quà theo thứ tự 01 đến 04. `steam_03` phía trên nồi rượu, XYZ xấp xỉ (0.426, 1.604, 0.436).
- `plaza`: r = 14. Mặt lát y = 0.032 trên gốc, có thể đặt gốc y = -0.03 để khớp nền phẳng y = 0. Vòng trang trí gốc cây r = 3.315 đến 3.821, đỉnh y = 0.204. Tám đoạn tường chừa lối giữa các đoạn. `wall_<0..7>_<0..8>` nằm ở tâm từng khối, r = 13.272. Hộp 0.77 × 0.66, đỉnh y = 0.778, hai trụ đầu cuối mỗi đoạn 0.80 × 0.80, đỉnh y = 1.162. Hướng chiều rộng theo tiếp tuyến.

## Vật liệu và dựng lại

`alpine` dùng atlas gỗ, đá, vữa, tuyết, kim loại, normal và roughness/metallic. `paving` dùng đá lát và normal riêng. Bảo toàn `COLOR_0` tuyến tính vì chứa màu sơn, AO và ánh hắt ấm. `window_emissive` dùng atlas kính màu HDR, hệ số 3.65, gồm cả đèn. Cần giải mã Meshopt, hỗ trợ WebP và `KHR_materials_emissive_strength`. Không có đèn động, camera hoặc hệ hạt trong GLB.

Từ gốc repo, dùng Blender 5.1, Python có Pillow/NumPy, Node và công cụ ảnh của repo. `sources.py` chỉ tạo ảnh còn thiếu, tối đa ba yêu cầu đồng thời; ảnh mới sinh có thể khác. Duyệt năm PNG trong `assets-src/L-village-blender` trước khi đóng gói. Thư mục đó không phát hành. Đặt `-B` để không tạo cache Python trong thư mục mã nguồn.

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
python -X utf8 -B tools/blender/village/sources.py
python -B tools/blender/village/textures.py
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/village/build.py --
python -X utf8 -B tools/blender/village/package.py
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/village/verify.py --
python -B tools/blender/village/sheets.py
```

`package.py` dùng glTF Transform CLI 4, lưu bản giải nén từ chính tệp public cho Blender. `verify.py -- --measure` chỉ đo, không render. Giới hạn byte tính theo hệ thập phân.
