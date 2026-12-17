# Lane H-blender | Vòng 2

## Done

Đã mở cả bốn ảnh trong `lanes/review/` (wide, closeup, mobile, intro). Giữ đỏ rượu, vàng ấm và xanh đêm của thiệp. Mỗi mẫu có chi tiết đọc được khi đến gần, còn khi thu nhỏ ưu tiên đường bao. Không sửa cảnh web. [Thông số và cách đặt](../../public/models/README.md).

| Mẫu và ảnh Eevee | Mã dựng trong tools/blender | Byte | Tam giác / trần | Draw |
| --- | --- | ---: | ---: | ---: |
| [Tàu hỏa](preview-train.png) | train.py:16, :32, :67, :136, :164 | 282832 | 22244 / 25000 | 5 |
| [Người tuyết](preview-snowman.png) | snowman.py:15, :31, :55, :90, :119 | 290428 | 11540 / 12000 | 3 |
| [Xe tuần lộc](preview-sleigh.png) | sleigh.py:16, :51, :83, :113 | 147340 | 7618 / 8000 | 1 |
| [Đèn ông sao](preview-lantern_star.png) | lantern_star.py:14, :25, :36 | 171360 | 2824 / 3000 | 2 |
| [Hang đá](preview-grotto.png) | grotto.py:41, :91, :106, :138, :160 | 350164 | 13114 / 15000 | 3 |
| Một bản mỗi mẫu | | 1242124 | 57340 | 14 |

- Tàu có 96 tà vẹt, 14 bánh nan hoa, tay biên, ống khói rỗng, đèn pha, hai toa chở quà và thông nhỏ. `build.py:14` tách pivot khỏi transform lượng tử. `verify.py:33` kiểm đáy, hướng +X tiếp tuyến, tâm ray và cao độ bánh. Tâm đường chạy thiết kế 1.15 m, sau nén đo 1.15002 m.
- Người tuyết đeo khăn có tua, đội mũ nghiêng gắn lá nhựa ruồi, có chim nhỏ đậu tay. Xe có bốn tuần lộc lệch nhịp chân, gạc phân nhánh, dây cương, càng uốn và bao quà. Đèn hai mặt có năm cánh đỏ, nan dát vàng, họa tiết sen, cán tre và hai tua. Hang đá có ba hình tượng không nét mặt, máng gỗ, rơm, nến và sao đuôi dài.
- Đã xem ảnh sau khi nhập lại. Sửa nắp bít ống khói, mũi cà rốt nhìn thẳng bị ngắn, mặt lá trùng, quà trên xe và góc máy cắt sao. Giảm lưới người tuyết từ 12600 và xe từ 8694 để đạt trần. Không thêm thư viện.

## Evidence

### Nguồn và xuất GLB

`tools/blender/sources.py:47` gọi astra-local qua `tools/gen-image.mjs`, tối đa ba yêu cầu đồng thời. Bốn ảnh mới, tái dùng cedar, wine và tartan vòng 1. Đã mở xem các nguồn và atlas. `winter_maps.py:10` ghép atlas, :38 tạo vùng sáng, :52 tạo hoa văn trên giấy. Ảnh nguồn trong `assets-src/H-blender` được gitignore. Dùng lại ảnh để giữ đúng hoa văn, sinh mới có thể khác.

```powershell
python tools/blender/sources.py --winter
python -B tools/blender/winter_maps.py
$blender = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$names = 'train','snowman','sleigh','lantern_star','grotto'
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/build.py -- @names
```

```text
saved assets-src\H-blender\express.png 3435561 bytes
saved assets-src\H-blender\wool.png 3296762 bytes
saved assets-src\H-blender\cellophane.png 2784227 bytes
saved assets-src\H-blender\slate.png 3883190 bytes
TOTAL train 22244 triangles
TOTAL snowman 11540 triangles
TOTAL sleigh 7618 triangles
TOTAL lantern_star 2824 triangles
TOTAL grotto 13114 triangles
```

Lệnh gom theo tệp để chạy lại. Gọi npx qua entry point Node do wrapper PowerShell trong REPL lỗi LASTEXITCODE. Giữ hierarchy, không gộp toa hay giản lược tự động. Blender 5.1.2 dùng bản đã giải Meshopt, đối chiếu nodes, materials, số chỉ mục và thuộc tính với bản giao trước khi import (`verify.py:53`). `verify.py:109` dựng sân khấu Eevee 64 mẫu, không đưa sàn, camera và đèn preview vào GLB.

```powershell
$cli = 'C:/nvm4w/nodejs/node_modules/npm/bin/npx-cli.js'
$base = 'assets-src/H-blender'
foreach ($name in $names) {
  node $cli --yes @gltf-transform/cli@4 optimize "$base/$name.glb" "public/models/$name.glb" --compress meshopt --texture-compress webp --texture-size 1024 --flatten false --join false --simplify false
  node $cli --yes @gltf-transform/cli@4 copy "public/models/$name.glb" "$base/$name-decoded.glb"
  node $cli --yes @gltf-transform/cli@4 validate "$base/$name-decoded.glb"
}
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/verify.py -- @names
```

5/5 bản giải nén: `info: No errors found.` và `info: No warnings found.`. Trích các dòng đo từ lần nhập lại cuối:

```text
GLB train 282832 bytes 93134 image bytes 5 draws ['poinsettia_enamel', 'express_glow']
IMPORTED train 22244 tris, Y-up min [-1.264, -0.0, -1.264] max [1.264, 0.432, 1.27101]
PIVOT engine base 1.4e-05 tri 7944
PIVOT wagon_1 base -1.2e-05 tri 3424
PIVOT wagon_2 base 0.0 tri 4348
RAILS 512 points; mean radius 1.15002
PIVOT track base -4e-06 tri 6528
MAPS [('candle', (128, 128)), ('carols', (1024, 512))]
GLB snowman 290428 bytes 210590 image bytes 3 draws ['sugar_snow', 'holly_and_coal', 'cranberry_knit']
IMPORTED snowman 11540 tris, Y-up min [-0.69762, 0.0, -0.42473] max [0.69762, 1.69785, 0.42473]
MAPS [('stitches', (1024, 1024)), ('ice', (384, 384))]
GLB sleigh 147340 bytes 92604 image bytes 1 draws ['midnight_carving']
IMPORTED sleigh 7618 tris, Y-up min [-4.3566, 0.00032, -0.43982] max [4.3566, 2.15741, 0.43982]
MAPS [('carols', (1024, 512))]
GLB lantern_star 171360 bytes 143488 image bytes 2 draws ['bamboo_and_leaf_gold', 'star_glow']
IMPORTED lantern_star 2824 tris, Y-up min [-0.34292, 0.0, -0.10402] max [0.34292, 1.24946, 0.10402]
MAPS [('paper', (1024, 1024))]
GLB grotto 350164 bytes 204166 image bytes 3 draws ['paper_slate', 'carved_sanctuary', 'manger_glow']
IMPORTED grotto 13114 tris, Y-up min [-1.0155, -4e-05, -0.48672] max [1.0155, 1.57204, 0.48672]
MAPS [('cavern', (1024, 1024)), ('bethlehem', (512, 512))]
TOTAL image bytes: 743982
```

Ảnh WebP nhúng tối đa 1024 px. Cộng cả 549018 byte của vòng 1 là 1293000 byte, dưới 2500000 byte. Đếm theo primitive và tổng chỉ mục chia 3, một pass màu. Mẫu tĩnh, không tự đổi chi tiết theo tier. Chi phí thực tăng **0 draw và 0 tam giác** trong nhánh này vì không sửa loader hay scene. Nếu tích hợp, ví dụ dựa trên mốc trong `lanes/ROUND2.md` (không phải đo lại FPS):

| Tier | Ví dụ hiện đồng thời | Thêm draw / tri | Cả cảnh ước tính draw / tri |
| --- | --- | ---: | ---: |
| 0 | Chỉ đèn ông sao | 2 / 2824 | Chưa có mốc |
| 1 | Mỗi mẫu một bản trừ hang đá | 11 / 44226 | 74 / 442226 |
| 2 | Cả năm, mỗi mẫu một bản | 14 / 57340 | 84 / 885340 |

### TypeScript, Vite và bản giao

```text
> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0

> npx vite build
vite v8.4.4 building client environment for production...
transforming...
✓ 57 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index-rL2LL4Rn.js   1,209.34 kB │ gzip: 363.13 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 2.59s
vite exit 0
```

`(Get-ChildItem dist -Recurse -File | Measure-Object Length -Sum).Sum`: 7968969 tại `54cd93c` trước khi thêm mẫu, 9213422 sau, **+1244453 byte** (1242124 GLB + 2329 README). Hash tên và kích thước JS/CSS không đổi. Cảnh báo 900 kB có từ trước. `Get-FileHash -Algorithm SHA256` khớp toàn bộ giữa `public/models` và `dist/models` (in 16 ký tự đầu):

```text
SHA256 OK train.glb 8AE57DB6C550C37A
SHA256 OK snowman.glb 0D6B4C3C4301276A
SHA256 OK sleigh.glb B2FBDEC042AE52EE
SHA256 OK lantern_star.glb FE8DA6D1BE01A781
SHA256 OK grotto.glb 6C718A2E6B49A968
SHA256 OK README.md 6915CF27A3EAE05C
```

Kiểm độc lập bằng `node --input-type=module -e` với `MeshoptDecoder.decodeGltfBuffer` như `result.md`, mở rộng để đọc POSITION int16 chuẩn hóa, nhân TRS đầy đủ từ root rồi lấy Box3. Giải được 60 bufferView mới trên bản build. So thêm gifts.glb với phép đặt của `src/environment/index.ts:11` và :84. Hai dòng cuối lần lượt là vị trí cũ và phương án lùi quà, cùng góc Y = -0.21 rad:

```text
train 21 views -1.26400,-0.00000,-1.26400 1.26400,0.43200,1.27101 8ae57db6c550c37a
snowman 13 views -0.69762,0.00000,-0.42473 0.69762,1.69785,0.42473 0d6b4c3c4301276a
sleigh 5 views -4.35660,0.00032,-0.43982 4.35660,2.15741,0.43982 b2fbdec042ae52ee
lantern_star 8 views -0.34292,0.00000,-0.10402 0.34292,1.24946,0.10402 fe8da6d1be01a781
grotto 13 views -1.01550,-0.00004,-0.48672 1.01550,1.57204,0.48672 6c718a2e6b49a968
gifts 16 views -0.59020,0.00000,-0.37851 0.59020,0.41734,0.37851 c7fe3be33877fac7
gift scale 1.020751 offset [ -0.19, 0, 0.7863601208459214 ] radial extent 0.44481 1.21911 vertices y=.095..355 and r=1.06..1.24: 2370
gift scale 0.920000 offset [ -0.09, 0, 0.56 ] radial extent 0.24413 0.92955 vertices y=.095..355 and r=1.06..1.24: 0
```

## Not verified / risks

- Không mở trình duyệt hay dev server theo quy định. Chưa xác nhận vật liệu trong ánh sáng web, bloom, FPS, va chạm cành khi có gió hay thời gian tải trên máy thật. Bánh và thanh truyền cố định theo thân, không có clip chuyển động.
- Vị trí cũ có đỉnh quà trong hành lang chạy tàu. Đây là kiểm tra bán kính, không phải mô phỏng va chạm. Không sửa logic bố trí thuộc lane khác.

## Requests to coordinator

- Khi ghép tàu, giữ nguyên R = 1.15 m và các pivot, đặt lại quà theo `public/models/README.md:25`. Phương án đã đo còn hở ít nhất 0.106 m so với mép trong tà vẹt. Kiểm thêm gốc, cành và bóng trong cảnh thật.
- Không bật cả năm cùng lúc ở tier 1: với mốc 398k sẽ lên khoảng 455340 tam giác. Đo lại `renderer.info` sau khi ghép các lane. Điều khiển `express_glow`, `star_glow`, `manger_glow` theo `uReveal`, ưu tiên độ sáng của cây.
