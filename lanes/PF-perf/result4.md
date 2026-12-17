# PF-perf vòng 4: ngân sách dựng hình và CPU khi dạo làng

## Done

**26/26 tư thế nằm trong ngân sách.** Đỉnh độc lập tier 1: **78 lượt, 440.470 tam giác**. Ở 667×375 sau Dạo làng, build thường ghi 60 fps, p50 20,0 ms, p95 20,2 ms, GPU 3,21 ms. Không tái hiện ổn định mức 29,9/40,4 ms của ghi chú R24. Không có bằng chứng một module tăng 13 ms. Không coi đây là phép thử điện thoại thật.

- Nhánh `lane/pf-perf` nhận merge dang dở `ce19136`, giải quyết bốn xung đột ở `7af377b`. `src/environment/sky.ts` dùng D5 thay hẳn các trụ cũ. `src/sky/flight.ts:154` còn giới hạn thời gian hiện đàn cú và nhận mốc bay riêng N7. `src/sky/sky.test.mjs:164` kiểm cả đèn gộp quầng lẫn cánh hoa. `src/ornaments/index.ts:29` giữ đồ treo đặt riêng A6, tách hàng ma trận đơn vị của quà tĩnh khỏi chỉ số móc. Mốc đo đầu `4041ac0` gồm main `7157cc6`.
- `87547bb`: `src/environment/horizon.ts:47` và `:134` gộp hàng thông, phố ven sông, hai lớp núi vào một lượt. Giữ UV, alpha, ánh trăng, phản chiếu, sương riêng và phương án dự phòng T0. Gom chỉ mục thông theo 128 cung, chừa biên 5 m cho lá quay theo máy ảnh; kiểm độ rộng lá, ba lớp còn lại và dispose trong `src/environment/horizon.test.mjs`. Cắt phần ngoài khung của nền và sương. Ở T1 walk môi trường từ 13/43.673 còn 10/31.897.
- `src/ornaments/index.ts:111`, `src/ornaments/finishes.ts:247`, `src/render/ranges.ts:3`: cùng một lượt cho khung sao, đá hổ phách và đồ lưu niệm. Giữ góc xoay, phản sáng, quầng và vùng chạm. Khôi phục ngưỡng 12 m của A6 riêng cho móc, không bỏ thân đồ treo hay quà. Không đổi DPR, trần hay số dân. Không thêm texture, không gọi astra-local: lỗi là khối lượng dựng và CPU; giữ nguyên bản đồ gốc để đối chiếu.
- Ghép G8/main `7b2b53c` tại `9c0b4fb` trước khi thử CPU cùng nội dung. Bản sản phẩm `f2a1a8a`: `src/social/hud.ts:133` và `src/story/names.ts:125` chiếu thoại và tên bằng kích thước CSS hiện tại của renderer thay vì đọc viewport xen giữa ghi DOM. Giữ kiểm che khuất G8. `src/wardrobe/flight.ts:13`, `index.ts:171` và `rooftops.ts:59` tránh tính nghiêng cánh khi nghỉ, ghi lại góc không đổi và dọn bản đồ mái trống. [Patch đối chiếu](patches/render-round4.patch) đã nằm trong nhánh, không áp dụng lại.

## Evidence

### 26 tư thế trên build không gắn đồng hồ CPU

Chromium 158.0.8127.18 headless, ANGLE D3D11 RTX 3060. Một trình duyệt mỗi lần. Dùng Vite preview trên loopback, mỗi tổ hợp context mới, chặn SW, sáu kỷ niệm. 667×375 mô phỏng touch DPR 2 (T1 thực dựng 1,6), 1366×768 desktop DPR 1. [Dữ liệu thô](matrix4.json) gồm overlay và 60 khung tiếp theo; kiểm từng khung khớp renderer.info, lấy cực đại riêng của calls và triangles. Guard không nới trần T0/T1 80/450.000 và T2 95/900.000. Tên PF3 trong lần live là tên test cũ; sau đó chỉ đổi nhãn, tên thư mục mặc định và chuyển fixture sang matrix4.json.

Ảnh ghép đã xem, trái trước, phải sau. Các hàng lần lượt là ngắm, dạo, gặp Santa, gác mái. Không khóa thời gian: tuyết, hành động của nhân vật, thoại, pháo hoa và xe trên trời có thể khác pha. Trước còn dùng G7, sau có cả G8. Không quy toàn bộ thay đổi cho PF.

| Ảnh | Ngắm | Dạo | Santa | Phòng 06 |
|---|---:|---:|---:|---:|
| [t0-667](shots/r4/t0-667.webp) | 60/221910 → 56/214102 | 71/276590 → 73/280472 | 56/163565 → 53/161641 | 19/50742 → 19/50742 |
| [t0-1366](shots/r4/t0-1366.webp) | 60/221210 → 57/215450 | 72/276686 → 72/276686 | 53/161553 → 54/161909 | 19/50742 → 19/50742 |
| [t1-667](shots/r4/t1-667.webp) | 63/353856 → 57/328124 | 80/441252 → 77/429620 | 65/262748 → 63/249084 | 20/59822 → 20/59822 |
| [t1-1366](shots/r4/t1-1366.webp) | 63/353858 → 57/328124 | 81/439586 → 78/431428 | 66/266430 → 63/249086 | 20/59822 → 20/59822 |
| [t2-667](shots/r4/t2-667.webp) | 76/597563 → 70/542649 | 95/753511 → 91/729639 | 77/453383 → 76/425623 | 30/71384 → 30/71384 |
| [t2-1366](shots/r4/t2-1366.webp) | 75/597561 → 70/542649 | 94/753507 → 91/729639 | 77/458766 → 75/425347 | 30/71384 → 30/71384 |

[Hai góc T1 667×375](shots/r4/plaza-ring.webp): lùi bằng S tới z ≈ 13,93 m **84/445602 → 77/421990**; vành đai x=2 z=16,5 m **82/461768 → 77/440470**. Đỉnh sau sửa T0 73/280472, T2 91/729639. T0 mobile p95 ngắm/dạo/Santa/gác mái: 40,2/40,1/40,1/40,1 ms ở chế độ mặc định tiết kiệm; không khẳng định khóa 30 fps. T1 mobile tương ứng 20,2/20,2/20,2/20,1 ms. Đây là cửa sổ cuộn, gồm cả chuyển cảnh khi chưa đủ 220 mẫu mới. Chỉ T0 667 trong ma trận có bước làm ấm riêng.

### Đối chiếu hình

Đã mở 85 ảnh trong `lanes/review/` theo bảng ảnh thu nhỏ; xem riêng [r19](../review/r19-perf-667.jpg), [r22](../review/r22-ingame-667.jpg), [A6](../review/r21-a6-tree.jpg), [D5](../review/r23-d5-horizon.jpg). R19 ghi 60 fps, 84/466k; R22 ghi 33,2 fps, 83/433k. Camera khác nhau, không dùng hai ảnh này làm phép so A/B.

Kiểm thêm T2 1280×720 cùng điểm nhìn trước/sau: [crop 1:1](shots/r4/crown.webp) còn viền sao, vân bánh gừng, ria, cầu vai và chỉ áo lính chì; [gốc cây và thung lũng](shots/r4/valley.webp) còn nơ, thẻ quà, tàu, rừng trước bờ sông, phản chiếu nhà, hai dãy núi và cửa sổ trăng. Ép camera tạm khi chụp qua hook của scene, không dùng góc này để tính ngân sách. Không thấy trụ trời cũ hoặc mảng đen do thiếu shader. Không phải so pixel tuyệt đối.

### Điều tra CPU

[11 lượt đo](cpu4.json), [ảnh overlay](shots/r4/profiles.webp) theo thứ tự baseline26, cpu26, baseline26b, cpu26b. `lanes/PF-perf/round4.mjs:21` tạo build đo riêng, gắn [đồng hồ](updates.ts) vào vòng đời module qua transform trong bộ nhớ, chỉ khi `?debug=perf`. Nút JSON có `cpu.updateMs`, tổng, p95 tổng và CPU gọi post.render (không phải thời gian GPU). Không sửa main.ts, core hay types. [Patch hai dòng](patches/debug-perf.patch) cho điều phối nếu muốn đưa vào bản build thường. Ba module không có update ghi null, không gán thời gian bằng 0.

Đứng ở (0,0,7), camera x≈0 y≈1,511 z≈10,537, T1 mobile 667×375. Đợi nhóm Santa, bật overlay, đếm 240 khung dựng. Báo cáo 220 khung gần nhất, fps theo 120 khung. Đồng hồ dùng performance.now quanh lời gọi đồng bộ, gồm cả thời gian tiến trình bị tạm ngừng, không gồm microtask chạy sau update. Đo Performance.getMetrics độc lập trên 240 khung. CPU profile V8 bốn giây chạy **sau** cửa sổ đo; không cộng chi phí lấy mẫu vào số đo đó.

R20 = `94347bc`, R24 = `0da6bf7`; chạy đảo thứ tự R24/R20/R20/R24 (ab24, ab20, ba20, ba24). Cột trước/sau CPU là hai lượt mỗi bản `9c0b4fb` và `f2a1a8a`, cùng G8. Đơn vị ms/khung, trung bình hai lượt. Không chọn lượt đẹp nhất.

| Module | R20 | R24 | Trước CPU | Sau CPU |
|---|---:|---:|---:|---:|
| environment | 0,0470 | 0,0404 | 0,0441 | 0,0491 |
| village | 0,1282 | 0,1237 | 0,1182 | 0,1402 |
| sky | 0,0229 | 0,0252 | 0,0266 | 0,0273 |
| tree | 0,0009 | 0,0047 | 0,0097 | 0,0057 |
| props | 0,0520 | 0,0486 | 0,0485 | 0,0509 |
| ornaments | 0,2319 | 0,2464 | 0,1500 | 0,1634 |
| lights | 0,0052 | 0,0041 | 0,0025 | 0,0036 |
| memories | 0,0395 | 0,0391 | 0,0312 | 0,0395 |
| particles | 0,0068 | 0,0056 | 0,0050 | 0,0037 |
| mobile | n/a | n/a | n/a | n/a |
| story | 0,0123 | 0,0095 | 0,0119 | 0,0168 |
| character | 0,2229 | 0,2254 | 0,2014 | 0,2334 |
| wardrobe | 0,0132 | 0,0280 | 0,0277 | 0,0241 |
| santa | 0,1704 | 0,1782 | 0,1593 | 0,1855 |
| vfx | 0,0116 | 0,0112 | 0,0080 | 0,0134 |
| net | n/a | n/a | n/a | n/a |
| social | 0,2304 | 0,2550 | 0,2336 | 0,1255 |
| sound | 0,0139 | 0,0127 | 0,0111 | 0,0123 |
| walk-hud | n/a | n/a | n/a | n/a |
| Tổng update | 1,2093 | 1,2579 | 1,0886 | 1,0943 |
| CPU post.render | 2,3432 | 2,3652 | 2,2037 | 2,3916 |
| RecalcStyleCount/khung | 1,9354 | 1,9333 | 1,9250 | 1,7458 |

| Lượt | fps | p50 ms | p95 ms | GPU ms cuối | p95 tổng update ms |
|---|---:|---:|---:|---:|---:|
| ab20 | 60 | 19.9 | 20.1 | 1.21 | 1.3 |
| ba20 | 59.9 | 19.8 | 20.6 | 4.78 | 2.1 |
| ab24 | 60 | 19.9 | 20.1 | 1.15 | 1.5 |
| ba24 | 60 | 19.9 | 20.4 | 4.62 | 1.7 |
| baseline26 | 60 | 19.8 | 20.8 | 5.96 | 1.8 |
| baseline26b | 60 | 20 | 20.1 | 4.75 | 1.2 |
| cpu26 | 56.6 | 19.2 | 23.4 | 8.09 | 2.2 |
| cpu26b | 60 | 20 | 20.1 | 2.21 | 1.1 |

- R24 tăng rõ nhất theo giá trị trung bình ở social (+0,0246 ms); wardrobe tăng cả hai cặp nhưng chỉ khoảng +0,015 ms. Không có bước nhảy hàng chục ms ở sky, Santa hay nơi khác. V8 trong ab24/ba24 có 39/45 mẫu trực tiếp ở callback bảng tên (đọc chiều cao), 13/13 ở cập nhật thoại. Bảng tên do queueMicrotask, không quy các mẫu đó vào story.update. Sau sửa, social giảm khoảng 46%, số lần tính lại style giảm khoảng 9%; tổng update cùng G8 **không giảm rõ rệt**. Không suy ra đã chữa mọi lần tụt fps.
- Ba lượt thăm dò ban đầu cũng lưu: cmp20 có nhiễu lớn (20,4 fps, p95 52,4, tổng update trung bình 11,4345 nhưng p95 7,3 ms); cmp24 và cmpMerge đều 60 fps. Không biết độ bận CPU của máy ở lần điều phối đo. Dấu hiệu tải máy không phải bằng chứng nhân quả. Lần cpu26 còn 56,6 fps, p95 23,4 ms; cpu26b 60 fps, p95 20,1 ms. Worst và hitches trong JSON tính từ lúc khởi chạy, không riêng cảnh dạo.

### Lệnh và kết quả

Node 24.18.0. Đặt QA_CHROME trỏ Chromium 1254. Bản R20/R24 dùng git archive vào assets-src/PF-perf/<SHA> (src, public, server, package.json, tsconfig.json, vite.config.ts, index.html, thêm lanes/T-char-face/acting.ts ở R24, nối node_modules hiện có). Lần build snapshot R24 đầu thiếu acting.ts, đã bổ sung từ đúng commit và build lại thành công. Không đưa source tạm, profile thô hay bản sao test vào bộ test nhánh.

~~~text
npm run typecheck  (exit 0)
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-9H7QlCfJ.js                   840.96 kB │ gzip: 320.85 kB

✓ built in 604ms

$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$env:PF_RUN='mergePF4'; $env:PF_BASELINE='1'; node lanes/PF-perf/round3.mjs  (trên 4041ac0)
t2-1366 attic 30 71384 p95 12.3 gpu 6.1
t2-1366 RECORDED  console groups: 1

$env:PF_RUN='finalPF4'; $env:PF_LIVE='1'; node --test lanes/PF-perf/budget.test.mjs
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 233344.631

$env:PF_LIVE='0'; $env:PF_TRACE='1'; $env:PF_ROOT='.'; $env:PF_RUN='cpu26b'
node lanes/PF-perf/round4.mjs
  TaskDuration: 4.2456
}
walk RECORDED  console groups: 2

node --test
ℹ tests 273
ℹ suites 0
ℹ pass 273
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12000.1588
~~~

Đo lại bản cũ bằng cách đặt PF_ROOT tới thư mục snapshot tương ứng rồi chạy round4.mjs. Không đặt PF_ROOT khi đo nhánh hiện tại. Đã kiểm kiểu riêng updates.ts bằng tsc --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler --types vite/client. JS build thường so với main `7b2b53c`, tổng 24 chunk, gzip từng tệp với node:zlib: 1.935.251 → 1.938.286 byte (+3.035), gzip 623.468 → 624.741 (+1.273). Không thêm dependency.

## Not verified / risks

- Không xác minh trên GPU điện thoại, mọi thứ tự pha ngẫu nhiên hoặc mọi hành trình. Vẫn gặp THREE.Clock deprecated và ở T0 667 có GL_INVALID_VALUE: glGetProgramiv: Program object expected như vòng trước. Không ghi nhận lỗi JS hoặc module khởi tạo bị bỏ trong 26 tư thế. Không tuyên bố hết giật khi tải.
- E2E bổ sung `node lanes/PF-perf/round3.mjs 667x375` **exit 1**: harness.mjs:153 chạm Home đang ẩn, locator.tap: Timeout 6000ms exceeded, đã có từ PF3. Đã xem ảnh failure-0, trước lỗi đã qua khung ảnh, video, đi/chạy, nhảy, kéo, pinch. Không sửa harness chung. [Chạy lại với adapter tạm](shots/r4/gift.webp) dùng hàm hud để mở menu trước Home; Home chỉ về gốc, vẫn cần Escape để thoát đi bộ. Thay kỳ vọng replay về intro cũ bằng N7: đợi thiệp hết inert, chạm Xem lại, Bỏ qua, Ở lại làng, kiểm player.active. Đã xem ảnh sau Home, đôi nhân vật giữa finale, thiệp và sau khi về làng. Không phải bằng chứng nút thoát cảm ứng hoạt động hay ảnh chụp đúng mốc xe cắt trăng.

~~~text
667x375 RECORDED mute, envelope, reveal, explore, 3D tap, gallery, playback, move, run, jump, drag, pinch, touch back unavailable: Escape workaround, back, letter, wish, finale, replay console groups: 2
~~~

## Requests to coordinator

1. Áp dụng patches/debug-perf.patch nếu muốn có CPU trên nút JSON của bản thường. Đã kiểm git apply --check. Bản đo PF hoạt động độc lập. Không áp dụng lại render-round4.patch.
2. V cập nhật đường Home và replay N7 trong harness. Đo lại trên thiết bị thật, cùng vị trí và cùng mức tải. Sau ghép D6 và nội dung mới, chạy lại guard live sau build vì phần dư T1 còn 2 lượt và 9.530 tam giác ở hai đỉnh khác nhau.
