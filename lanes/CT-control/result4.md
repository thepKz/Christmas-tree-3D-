# CT-control / Vòng 4: cảm giác đi, chạy và nhảy

## Done

- Tiếp tục phần đang dở trên `lane/ct-control`, nền `98b39bf`. Đọc coord, ART-DIRECTION, ROUND3 chung, TYPE, BRIEF, các ROUND và result trước của CT. Dùng bảng tham số của RESEARCH-controller-feel để đối chiếu, ưu tiên con số trong ROUND4.
- `src/character/input.ts:15` và `:153`: vùng chết 0,12; tuyến tính từng đoạn tới 1,6 m/s ở 0,6 và 4,2 m/s khi kéo hết. Giữ nút, nhấn đúp hoặc Shift cho phép 6 m/s; vẫn hỗ trợ chạm bật/tắt. Hủy khi mất focus.
- `src/character/physics.ts:90` và `:112`: gia tốc và hãm theo sai số vận tốc; dò tiếp tuyến còn trống khi kẹt giữa cột đèn và tường. `src/character/camera.ts:94`: giới hạn xoay 720°/s; đảo hướng đang chạy phát pivot. `src/character/perform.ts:107` và `:237`: trộn walk/jog/run/sprint theo tốc độ, nghiêng khi đổi hướng tối đa 8°, hãm và thu chân khi dừng.
- Checkout này không có `walk*.ts` hay `src/character/vrm/animation.ts`. Đường chạy thật là `index.ts` → `animation.ts` → `perform.ts` → `kinematics.ts`. Chỉ sửa phần vận động trong các tệp tương ứng. `perform.ts:276` tính pha từ quãng đường, đồng bộ mềm với người đồng hành gần, cùng hướng và gần tốc độ. `kinematics.ts:43` khóa chân trong tọa độ thế giới theo tỉ lệ rig, bám sàn và bậc. `index.ts:263` không giữ pose cũ khi người chơi đang đi. Đây là nguyên nhân thấy trượt tới 10 cm trên tier 0 trong thử nghiệm trước sửa; bạn đồng hành cũng từng trượt tới 15,66 cm khi quay lại nhìn.
- `index.ts:146`, `physics.ts:183`, `animation.ts:135` và `perform.ts:317`: lấy đà trên đất 60 ms, coyote 100 ms, buffer 120 ms, đỉnh 0,9 m, trọng lực rơi gấp 1,6 lần; co chân và nhún khi chạm đất. Bảo toàn lệnh bật trực tiếp và lực nâng ngoài của cánh. Tận dụng burst khi tiếp đất của VFX.
- `camera.ts:182` và `:207`: trễ nhẹ, đón theo vận tốc ngang, không thêm dao động đầu. Bỏ trễ ngang khi đổi điểm xuất hiện, tính cả phần FOV sẵn có của VFX. `perform.ts:333` phát cùng lúc step-snow và vfx:cue tại tọa độ đặt chân. Dùng lại atlas tuyết hiện có, không cần tạo thêm texture bằng astra-local.

## Evidence

Đã mở cả bảy ảnh trong `lanes/review/r58/`: `video-00-12s.jpg` (hai người đi cạnh nhau ở giây 5–9), `video-13-24s.jpg` (sát cây, tuần lộc che khung ở giây 19), `video-25-36s.jpg` (đổi hướng cạnh nhà và mép quảng trường), `video-37-48s.jpg` (góc thấp, camera rất gần nhân vật), `video-problems.jpg`, `phone-closing-tpose.jpg` và `phone-overview-pixelated.jpg`. Hai ảnh cuối là bối cảnh, không phải bằng chứng đo trượt chân. Không suy ra vận tốc từ các ảnh chụp rời.

Đã xem [dải bốn khung hình](./feel-844.png) dựng từ replay: bắt đầu 0,450 s, giữa pivot 3,383 s, hãm 4,117 s, gần đỉnh 6,117 s. PNG 1688 × 780, mỗi khung 844 × 390. `strip.mjs:60` dùng camera thật của controller, mesh đã biến dạng và UV VRM, raster CPU trên lưới tham chiếu. Đây không phải ảnh chụp WebGL hay ảnh người dùng.

```powershell
$env:CT4_STRIP='1'
node --test --test-name-pattern=CT4 lanes/CT-control/control.test.mjs
$env:CT4_STRIP=$null
```

4/4 đạt. `control.test.mjs:306` gọi `feel.mjs:44`: sự kiện chạm giả lập đi qua controls, createCharacter, social và VFX. Thay manifest Vite trong Node để nạp hai VRM cục bộ, dùng DOM và TextureLoader giả. Mẫu vật lý 60 Hz, không phải FPS đo trên máy thật.

| Chỉ số | Đo được ở cả ba tier |
| --- | ---: |
| Đứng yên đến 1,6 / 4,2 / 6 m/s | 183,33 / 216,67 / 233,33 ms |
| Đi / chạy về 0 | 133,33 / 133,33 ms |
| Đảo hướng / tốc độ xoay lớn nhất | 180° / 720° mỗi giây |
| FOV tăng khi nước rút, tính cả VFX | 3,9997° |
| Đỉnh / số khung trên không / số khung rơi | 0,89984375 m / 34 / 15 |
| Bước có âm / sự kiện âm / decal trên đoạn tuyết phẳng | 17 / 17 / 17 |
| Hạt POWDER mới lúc tiếp đất, tier 0 / 1 / 2 | 8 / 15 / 26 |
| Sai lệch pha tại ba mẫu cuối đoạn đi / chạy / nước rút thẳng | 0 / 0 / 0 chu kỳ |
| Dốc 18% dài 2 m và 2 bậc 16 cm | cao độ cuối 0,68 m |

Đo khoảng cách 3D lớn nhất tới vị trí đầu mỗi lần chống chân bằng đỉnh thấp nhất của từng đế giày trên mesh Body sau skinning, không đo mục tiêu IK. Tính cả trạng thái đứng, chuyển pha, quay, dừng và đoạn địa hình. Không tính lúc chân rời đất. Mỗi tier 80 khoảng tiếp xúc: Em trái/phải 17/20, Anh trái/phải 22/21. Cả 240 khoảng đều dưới 2 cm. Cực đại tier 0 là 0,907 cm; tier 1 và 2 là 0,0000115 cm. Giá trị gần 0 phản ánh khóa điểm trong mô phỏng, không phải độ chính xác màn hình.

<details>
<summary>Log cm mỗi lần chống chân, theo thứ tự tier 0, 1, 2</summary>

```text
tier 0
sole 4688 longest 37 cm per plant 3.371e-6 3.413e-6 9.070e-1 5.254e-6 5.203e-6 7.467e-6 3.402e-6 5.624e-7 5.344e-6 5.554e-6 7.919e-6 1.113e-1 1.018e-5 8.824e-6 9.283e-6 2.054e-3 2.644e-7
sole 4815 longest 36 cm per plant 1.504e-7 5.004e-6 4.064e-6 1.060e-6 2.892e-6 5.230e-6 7.960e-6 5.265e-6 2.340e-7 1.764e-6 2.769e-6 5.399e-6 3.379e-6 0.000e+0 1.785e-6 4.859e-6 8.648e-6 9.366e-6 2.703e-6 1.550e-6
sole 5304 longest 37 cm per plant 6.072e-6 3.647e-6 2.646e-6 3.725e-6 5.515e-6 5.505e-6 9.895e-7 0.000e+0 9.352e-6 2.622e-6 3.245e-6 5.612e-6 5.875e-6 5.599e-6 5.842e-6 3.751e-6 1.962e-6 1.150e-5 2.737e-6 2.855e-6 4.357e-6 2.305e-6
sole 5448 longest 28 cm per plant 6.368e-7 3.101e-6 3.728e-6 2.710e-6 5.349e-6 5.532e-6 5.070e-7 2.704e-6 4.372e-6 3.114e-6 2.888e-6 5.720e-6 4.626e-6 5.613e-6 2.647e-6 3.919e-6 7.460e-6 3.518e-6 1.100e-5 3.112e-6 2.604e-6
tier 1
sole 4688 longest 37 cm per plant 3.371e-6 3.413e-6 1.831e-6 5.254e-6 5.203e-6 7.467e-6 3.402e-6 5.624e-7 5.344e-6 5.554e-6 7.919e-6 2.897e-6 1.018e-5 8.824e-6 9.283e-6 4.692e-6 2.644e-7
sole 4815 longest 36 cm per plant 1.504e-7 5.004e-6 4.064e-6 1.060e-6 2.892e-6 5.230e-6 7.960e-6 5.265e-6 2.340e-7 1.764e-6 2.769e-6 5.399e-6 3.379e-6 0.000e+0 1.785e-6 4.859e-6 8.648e-6 9.366e-6 2.703e-6 1.550e-6
sole 5304 longest 37 cm per plant 6.072e-6 3.647e-6 2.646e-6 3.725e-6 5.515e-6 5.505e-6 9.895e-7 0.000e+0 9.352e-6 2.622e-6 3.245e-6 5.612e-6 5.875e-6 5.599e-6 5.842e-6 3.798e-6 1.962e-6 1.150e-5 2.737e-6 2.855e-6 4.357e-6 2.343e-6
sole 5448 longest 28 cm per plant 6.819e-7 3.101e-6 3.728e-6 2.753e-6 5.349e-6 5.532e-6 5.070e-7 2.704e-6 4.372e-6 3.116e-6 2.888e-6 5.720e-6 4.626e-6 5.613e-6 2.647e-6 3.902e-6 7.460e-6 3.518e-6 1.100e-5 3.112e-6 2.604e-6
tier 2
sole 4688 longest 37 cm per plant 3.371e-6 3.413e-6 1.831e-6 5.254e-6 5.203e-6 7.467e-6 3.402e-6 5.624e-7 5.344e-6 5.554e-6 7.919e-6 2.897e-6 1.018e-5 8.824e-6 9.283e-6 4.692e-6 2.644e-7
sole 4815 longest 36 cm per plant 1.504e-7 5.004e-6 4.064e-6 1.060e-6 2.892e-6 5.230e-6 7.960e-6 5.265e-6 2.340e-7 1.764e-6 2.769e-6 5.399e-6 3.379e-6 0.000e+0 1.785e-6 4.859e-6 8.648e-6 9.366e-6 2.703e-6 1.550e-6
sole 5304 longest 37 cm per plant 6.072e-6 3.647e-6 2.646e-6 3.725e-6 5.515e-6 5.505e-6 9.895e-7 0.000e+0 9.352e-6 2.622e-6 3.245e-6 5.612e-6 5.875e-6 5.599e-6 5.842e-6 3.798e-6 1.962e-6 1.150e-5 2.737e-6 2.855e-6 4.357e-6 2.343e-6
sole 5448 longest 28 cm per plant 6.819e-7 3.101e-6 3.728e-6 2.753e-6 5.349e-6 5.532e-6 5.070e-7 2.704e-6 4.372e-6 3.116e-6 2.888e-6 5.720e-6 4.626e-6 5.613e-6 2.647e-6 3.902e-6 7.460e-6 3.518e-6 1.100e-5 3.112e-6 2.604e-6
```
</details>

`control.test.mjs:517`: khung đầu nhận bật nhảy ở 66,67 ms, tiếp đất 633,33 ms tại 30/60/120 Hz; đỉnh lần lượt 0,89844 / 0,89984 / 0,89984 m. Kiểm coyote 90/110 ms và buffer 110/130 ms. V21: 24 trường hợp bước đầu sau 150 ms. Plaza: 200 chặng/tier với 332/339/339 collider, 313,71 m/tier, 70 chặng chạm, 0 kẹt, 0 chồng lấn.

Bản dở ban đầu có 12 lỗi ở điều khiển, va chạm, nhảy và cánh. Đã sửa; cũng đã tách mock lồng của hai phiên V21 làm ca VRM timeout khi chạy chung. Kết quả cuối:

```text
> node --test --test-reporter=spec lanes/CT-control/control.test.mjs src/character/physics.test.mjs lanes/PF-perf/movement.test.mjs src/vfx/movement.test.mjs src/wardrobe/flight.test.mjs src/wardrobe/wardrobe.test.mjs
ℹ tests 72
ℹ pass 72
ℹ fail 0

> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
TYPECHECK EXIT = 0

> node --test
ℹ tests 521
ℹ suites 0
ℹ pass 521
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 30116.7477
TEST EXIT = 0

> npx vite build
dist/assets/perform-mNLjDC31.js                  57.42 kB │ gzip:  19.56 kB
dist/assets/index-C14Q5pXc.js                   995.74 kB │ gzip: 378.92 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 642ms
VITE EXIT = 0
```

Không thêm mesh hay batch: delta 0 draw / 0 tam giác ở cả ba tier. Test wardrobe đo VRM cơ sở Em 3 draw / 20.961 tam giác, Anh 3 / 18.100, mỗi tier. Batch VFX hiện hữu 1 draw mỗi tier, tối đa 96/224/352 tam giác. Đối chiếu Vite build(write:false) trên cùng checkout, lần đầu dùng load hook đọc 7 TS gốc qua git show 98b39bf, lần hai dùng bản mới. Tổng chunk JS 2.219.458 → 2.221.911 byte (+2.453), tổng gzipSync riêng từng chunk 730.044 → 731.265 byte (+1.221). Không đổi dependency.

## Not verified / risks

Theo quy định lane không chạy trình duyệt hay dev server. Chưa đo độ trễ phần cứng, FPS/GPU, nghe âm thanh thực hoặc kiểm hai kết nối mạng. Cập nhật xương khi di chuyển thay vì giữ pose ở tier 0 có thể tăng CPU. Ảnh CPU không có vật liệu shader cuối, môi trường, HUD hay hạt; ở khung nhảy chân Anh chạm mép dưới khung. Đã kiểm tín hiệu âm, vị trí decal và buffer hạt bằng test. Main chunk còn cảnh báo kích thước.

## Requests to coordinator

Sau ghép nhánh, thử đường đi cạnh tuần lộc và nhà trên điện thoại 844 × 390, kiểm khung đôi khi nhảy, tiếng tuyết, FPS tier 0 và chuyển nhịp lúc người thứ hai bắt kịp qua mạng. Không cần đổi contract.
