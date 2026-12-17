# Lane A-tree, vòng 2

## Done

Đã mở đủ bốn ảnh trong `lanes/review/`. Bản nền `54cd93c`, nhánh `lane/a-tree`. Không đổi `profile.ts`, giao diện `createTree`, cấu hình hay dependency.

- P1: `src/tree/growth.ts:75`, `src/tree/growth.ts:206`, `src/tree/growth.ts:235`. Cụm lá chéo ở đuôi cành, thêm chồi ở nửa trên; lớp lá đan hướng vào trong chỉ lấp nền phía xa, chừa cành thật phía trước. Thu bề rộng cành gần ảnh, cho lớp lót lùi theo chiều nghiêng của khung. Bớt đoạn gỗ và lá sát thân trên điện thoại để giữ ngân sách.
- P1: `src/tree/foliage.ts:52`, `src/tree/shading.ts:45`, `src/tree/shading.ts:143`. Đầu lá thuôn, giữ atlas gốc, mip bias âm nhẹ, giảm ngưỡng và biên độ dither. Thân tán xanh sẫm, mặt trên đọng sương bạc. Dùng alpha test vì renderer không bật MSAA.
- P1: `src/tree/index.ts:8`, `src/tree/shading.ts:14`. Bốn điểm `tree:touch` theo thứ tự đến, chuyển tọa độ thế giới sang hệ cây. Lấy thời gian từ `uTime`, tính lò xo một lần mỗi điểm mỗi frame. Vertex shader áp ảnh hưởng đến 0,45 m, giới hạn biên độ cộng dồn, làm mỏng lớp tuyết trên lá. Điểm thứ năm thay điểm cũ nhất; bỏ qua chạm khi giảm chuyển động, gỡ listener ở `dispose`.
- P1 và P2: `src/tree/foliage.ts:15`, `src/tree/shading.ts:37`, `src/tree/shading.ts:67`. Lõi ấm theo khoảng cách tới thân, nhịp thở chậm; viền vàng theo `uReveal`, trăng xanh và tím ngọc ở phía khuất. Ước lượng tiến độ dọc dây theo độ dài cung. Băng lấp lánh theo vị trí cành ở T1 và T2, hạt nhỏ hơn ở T2; T0 giữ viền nhưng bỏ bước tính hạt.
- P2: `src/tree/skirt.ts:4`. Thảm nhung đỏ rượu, nếp gom ở gốc, chín cụm thêu bông tuyết, viền chỉ nổi; mặt thảm và chỉ kim loại dùng chung một lượt vẽ. Nạp và giải phóng texture trong `src/tree/index.ts:42`.

## Evidence

### Kiểm tra dự án

`npm run typecheck` (exit 0):

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` (exit 0, stdout):

```text
✓ 58 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index-qdg8bkX5.js   1,216.45 kB │ gzip: 365.63 kB

✓ built in 10.16s
```

Cùng lệnh trước sửa: `dist/assets/index-rL2LL4Rn.js   1,209.34 kB │ gzip: 363.13 kB`. Chênh lệch **+7,11 kB JS, +2,50 kB gzip**. Cảnh báo chunk >900 kB có cả ở bản nền. Lần cuối còn có PLUGIN_TIMINGS về vite:css-post và vite:css. `git diff --check` sạch.

### Hình học và khung

Các lệnh QA sau dùng tệp cục bộ trong `assets-src/A-tree/` (gitignored), không thêm bộ chạy thử vào ứng dụng. `node assets-src/A-tree/verify2.mjs` đo `performance.now` quanh `await createTree(ctx)` trên Node 24.18.0, kiểm đường dẫn rồi thay phần tải ảnh bằng texture rỗng. Tính số tam giác theo index nhân số instance, không gồm thời gian giải mã, compile hoặc upload. Thứ tự 12, 6, 7, 8, 9, 10, 11, 12 ảnh. Hash của hai lần 12 ảnh trùng nhau, tất cả chỉ số hợp lệ, dữ liệu hữu hạn, thu hồi 21 tài nguyên riêng.

| Tier | Lượt vẽ | Tam giác lớn nhất / trần | Dựng cây chậm nhất |
|---|---:|---:|---:|
| 0 | 7 | 44.652 / 45.000 | 24,4 ms |
| 1 | 7 | 89.434 / 90.000 | 36,6 ms |
| 2 | 7 | 216.646 / 220.000 | 81,7 ms |

```text
T2: 66020+5022+70740+47196+18360+4080+4928=216346 calls=7 max=216646.0000 ms=81.7,60.9,55.8,41.6,44.4,45.4,40.7,41.8 hash12=a9740a7423b7c31e
T1: 32694+2688+13314+27360+9180+1632+2496=89364 calls=7 max=89434.0000 ms=36.6,36.0,29.5,32.5,29.2,36.2,32.3,29.2 hash12=5a383700a46c76c6
T0: 17094+1280+4905+13680+5636+1152+896=44643 calls=7 max=44652.0000 ms=21.6,20.4,24.4,19.2,18.0,24.4,21.6,22.9 hash12=db8d6f03f026bfc6
```

`node assets-src/A-tree/frames2.mjs`: 0 giao cắt với hộp 34 cm của vòng 1 ở cả ba tier. `node assets-src/A-tree/actual.mjs` kiểm thêm hộp 0,417 × 0,410 × 0,050 m, ghép chiều rộng và chiều cao tối đa từ `frameSize`, đặt theo yaw, pitch, roll và độ nhô 6 cm của khung lúc đứng yên. Tính cả phần trong suốt của card:

```text
{ tier: 0, frames: 63, tests: 1579561, collisions: 0, tally: {} }
{ tier: 1, frames: 63, tests: 3153234, collisions: 0, tally: {} }
{ tier: 2, frames: 63, tests: 7761804, collisions: 0, tally: {} }
```

### Texture, hình ảnh và độ phủ

Dùng astra-local qua `node tools/gen-image.mjs` với hai yêu cầu `opaque 1024x1024`: lá Nordmann đan kín dạng tile và viền chỉ kim loại trên nhung đỏ. Đã mở cả hai ảnh gốc, sau đó ghép mép, chỉnh màu, thu nhỏ bằng `python assets-src/A-tree/materials2.py` và xem mẫu lặp. Kiểm SHA-256 của từng WebP với `dist/textures/tree/` bằng `Get-FileHash`:

```text
saved assets-src/A-tree/balsam.png 3870027 bytes
saved assets-src/A-tree/velvet.png 2897717 bytes
SHA256 ok balsam.webp 513752
SHA256 ok bark-n.webp 174574
SHA256 ok bark.webp 197652
SHA256 ok fir.webp 407936
SHA256 ok velvet.webp 332116
TOTAL: 1626030
```

Hai WebP mới 1024 × 1024 và 1024 × 944, tăng 845.868 byte. Tổng dưới 2,5 MB.

```powershell
$qa='assets-src/A-tree'
foreach ($tier in 0,1,2) {
  node "$qa/point.mjs" $tier (12-3*$tier)
  python "$qa/points.py" "final$tier"
}
python "$qa/sheet2.py"
```

Trích chương trình Three sau `onBeforeCompile`, compile/link và vẽ 7 mesh thật qua EGL/ANGLE GLES3 trên RTX 3060. Nguồn sáng điểm lấy từ `createLights` (3, 4, 8 tùy tier). Camera thử 1024 × 768, FOV 40°, cao 2 m, cách trục 3,25 m, quay từ 0,326 rad, 12 góc cách nhau 30°. Đếm pixel nền màu khóa ở dải y = 2,00 đến 3,12 m theo mặt phẳng trục cây. 90% nghĩa là |x| < 0,9 × radiusAt(y). Khe ảnh dùng đĩa chiếu bán kính 0,32 m tại độ sâu slot, không vẽ ảnh che đi. Xem `assets-src/A-tree/round2.jpg`, hàng dưới là R1, T2, T1, T0; R1 là đối chứng hình học cùng máy, chưa có đèn điểm nên không so độ sáng tuyệt đối.

```text
final0 sky px at 75/85/90/95% [0, 0, 81, 7309] out of [1355856, 1536696, 1627056, 1717368]
outside memory [0, 0, 0, 659] front [0, 0, 0, 460]
final1 sky px at 75/85/90/95% [0, 0, 11, 5868] out of [1355856, 1536696, 1627056, 1717368]
outside memory [0, 0, 0, 627] front [0, 0, 0, 645]
final2 sky px at 75/85/90/95% [0, 0, 90, 3118] out of [1355856, 1536696, 1627056, 1717368]
outside memory [0, 0, 0, 341] front [0, 0, 0, 412]
```

T2 trước sửa (`node assets-src/A-tree/export.mjs 2 6` rồi `python assets-src/A-tree/compare2.py r1` ở bản nền): 149.401 pixel nền trong 1.627.056 mẫu ở 90%. Sau sửa còn 90, đều nằm trong vùng chiếu khe ảnh. Ở cả ba tier, **0 pixel nền ngoài khe ảnh trong 90% bề rộng tán** ở 12 góc. Viền ngoài vẫn tách nhánh, không tuyên bố che kín 100% đường bao.

### Phản ứng chạm

```powershell
node assets-src/A-tree/touch.mjs
node assets-src/A-tree/export2.mjs 2 6
python assets-src/A-tree/motion.py final2
python assets-src/A-tree/glow.py
```

Phát CustomEvent vào bus. Kiểm biên độ tâm lý thuyết từ uniform ở 0, 60, 180, 300, 600, 640 ms, bốn điểm đồng thời, điểm thứ năm, lực 0 và 0,5, hệ tọa độ, dispose và reduced motion. So ảnh T2 với cùng thời điểm gió để tách ảnh hưởng của chạm (`assets-src/A-tree/final2-motion.jpg`). Ở 600 ms không còn pixel sai khác. Kiểm riêng thay đổi theo reveal và thời gian khi gió tắt.

```text
T2 uniform dip mm 0,-72.96,31.62,-13.42,0,0 4 + replacement, half strength, world-to-local, cleanup ok
reduced motion ok
linked 7 GLES3 programs
sample 0 changed px 0 box []
sample 1 changed px 65829 box [320, 205, 705, 590]
sample 2 changed px 60993 box [323, 216, 705, 589]
sample 3 changed px 53491 box [324, 225, 688, 582]
sample 4 changed px 0 box []
reveal wind=0 changed>1 333314 maximum delta 155
breath/glitter wind=0 changed>1 124802 maximum delta 151
```

## Not verified / risks

- Không mở browser hoặc dev server theo quy tắc lane. Đây là ảnh riêng cây, camera gần giống ảnh review, AgX với môi trường thử màu hằng; chưa có hậu kỳ toàn cảnh, ảnh thật, trang trí, quà hay các thay đổi của lane khác. Không suy ra FPS, ngân sách cả cảnh hoặc chất lượng trên điện thoại thật từ phép đo ngoài màn hình.
- Chưa kiểm chuỗi chạm thật từ UI qua các lane. Ở bản nền chỉ có hợp đồng `tree:touch`. Độ lùi khung đo tĩnh, không phải mọi tư thế hover. Góc hình học card xa nhất vượt bán kính danh định 10,33 cm ở T2, gồm cả góc trong suốt. Một số góc sát hốc ảnh có thể thấy lớp lá lót ở rìa.
- Đã xử lý lỗi GLSL trùng tên biến khi thử và các va chạm khung trong quá trình tinh chỉnh. Bộ xuất thử Node cục bộ đã bổ sung resolve cho import tương đối của đèn. Không thay mã lane khác.

## Requests to coordinator

Không cần thay hợp đồng. Khi ghép, kiểm một lần chạm ảnh và quả châu với tuyết, nảy cành và đèn, nhất là nhiều chạm liên tiếp. So lại silhouette ở mép ảnh, độ sáng sau bloom, tiếp xúc thảm với hộp quà và thời gian GPU trên điện thoại.
