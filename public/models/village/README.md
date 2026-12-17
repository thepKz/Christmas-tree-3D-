# Làng đêm Giáng sinh

GLB theo mét, +Y lên, mặt tiền hướng +Z. Mỗi mẫu là một **node gốc** độc lập, tâm đáy hộp bao tại (0,0,0). Các mẫu trong cùng tệp chồng tại gốc để lấy riêng bằng `scene.getObjectByName(name)`, không thêm cả thư viện vào cảnh. Giữ biến đổi con `*_body` do Meshopt lượng tử hóa. Nếu gộp/instance hãy nhân ma trận tương đối của từng mesh con, không lấy trực tiếp `geometry` rồi bỏ qua scale. Điểm neo là con trực tiếp của gốc, không nằm trong mesh.

## Kích thước sau nén

| Tệp | GLB (byte) | Cache trống (byte) | Tam giác | Lượt vẽ gốc |
|---|---:|---:|---:|---:|
| church.glb | 193508 | 316990 | 24128 | 52 |
| houses.glb | 889068 | 1012550 | 66870 | 348 |
| interior_01.glb | 225500 | 551578 | 40134 | 29 |
| interior_02.glb | 406832 | 628204 | 41520 | 20 |
| interior_03.glb | 245776 | 571854 | 34750 | 22 |
| interior_04.glb | 343784 | 669862 | 50536 | 28 |
| interior_05.glb | 291264 | 617342 | 42373 | 22 |
| interior_06.glb | 268332 | 594410 | 36346 | 24 |
| interior_07.glb | 242740 | 568818 | 42604 | 29 |
| interior_08.glb | 391152 | 717230 | 47012 | 20 |
| market.glb | 325708 | 449190 | 28704 | 23 |
| plaza.glb | 374020 | 468920 | 16476 | 2 |

Phát hành cùng thư mục, không tách GLB khỏi các URI tương đối. Tổng 4.647.244 byte không kể README. Cột cache trống cộng tất cả phụ thuộc của từng tệp, không cộng dồn cột này. Ngoại thất dùng chung alpine.webp, alpine_normal.webp, response.webp, light.webp. Tám phòng dùng heirlooms.bin (221.372 byte, dữ liệu Meshopt chung), bảy phòng dùng textiles.webp, phòng 02 có atlas gáy sách riêng. Các phòng giữ lightmap riêng trên UV2, cỡ 1024. Tám ghế dài 08 dùng EXT_mesh_gpu_instancing. Ngoại thất lặp mesh theo ma trận con, lane M gộp lại trước khi vẽ. Lượt vẽ trong bảng tính trước khi gộp, bỏ collider.

Kích thước dưới đây gồm cả diềm mái và trang trí. Cột va chạm là gợi ý hộp X × Z cho người đi bộ, sau `@` là lệch tâm X, Z trong hệ cục bộ, xoay cùng mẫu. Đo theo đỉnh thấp tới 1,75 m, làm tròn ra ngoài. Với cột, biển và giếng có thể dùng trụ tròn. Đây không phải collider đã đăng ký.

| Node | X × Z (m) | Cao (m) | Va chạm gợi ý (m) | Tam giác | Lượt vẽ |
|---|---:|---:|---|---:|---:|
| house_01 | 7.269 × 7.709 | 8.925 | 6.82 × 6.92 @ 0, -0.17 | 7798 | 37 |
| house_02 | 8.852 × 8.608 | 8.426 | 8.42 × 8.32 @ 0, 0.08 | 7762 | 39 |
| house_03 | 6.676 × 8.409 | 11.825 | 6.22 × 8.14 @ 0, 0.09 | 8988 | 65 |
| house_04 | 8.936 × 7.208 | 8.685 | 8.82 × 6.42 @ 0, -0.18 | 8736 | 35 |
| house_05 | 7.974 × 8.104 | 9.175 | 7.53 × 7.32 @ 0, -0.18 | 8600 | 35 |
| house_06 | 8.975 × 7.808 | 9.070 | 8.52 × 7.54 @ 0, 0.09 | 8020 | 47 |
| house_07 | 6.361 × 9.207 | 11.295 | 5.92 × 8.92 @ 0, 0.08 | 8576 | 53 |
| house_08 | 9.466 × 8.708 | 8.915 | 9.02 × 7.92 @ 0, -0.17 | 8390 | 37 |
| church | 11.623 × 12.868 | 17.647 | 11.41 × 12.68 @ -0.08, 0.07 | 24128 | 52 |
| stall_01 | 3.631 × 2.305 | 3.019 | 3.24 × 2.19 @ 0, 0.03 | 5694 | 4 |
| stall_02 | 3.631 × 2.305 | 3.047 | 3.24 × 2.19 @ 0, 0.03 | 5970 | 4 |
| stall_03 | 3.631 × 2.305 | 3.073 | 3.24 × 2.19 @ 0, 0.03 | 4584 | 4 |
| stall_04 | 3.631 × 2.305 | 3.101 | 3.24 × 2.19 @ 0, 0.03 | 6838 | 4 |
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
Từ gốc repo, dùng Blender 5.1, Python với Pillow, Node và CLI glTF Transform 4. Cần các bản gốc của `assets-src/L-village-blender`. Nếu chưa có, làm theo kết quả L3, L5, L6 để sinh rồi duyệt ảnh astra-local và chạy `build.py` cùng `bake_rooms.py` cho cả tám phòng. Không dùng lại `package.py` hoặc `pack_rooms.py` để xuất bản đơn lẻ: đó là bộ đóng gói độc lập trước vòng 7.

~~~powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$raw = 'assets-src/L-village-blender'
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/village/instances.py
python -X utf8 -B tools/blender/village/web_textures.py
node tools/blender/village/pack_village.mjs
if ($LASTEXITCODE) { throw 'Pack failed' }
Copy-Item "$raw/web/*.glb","$raw/web/*.webp","$raw/web/heirlooms.bin" public/models/village/
node --test tools/blender/village/rooms.test.mjs src/village/doors.test.mjs
Get-ChildItem public/models/village/*.glb | ForEach-Object {
  $copy = "$raw/$($_.BaseName)-decoded.glb"
  npx --yes @gltf-transform/cli@4 copy $_.FullName $copy
  npx --yes @gltf-transform/cli@4 validate $copy
}
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/village/verify.py -- --measure
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/village/see_rooms.py -- --mobile
~~~
