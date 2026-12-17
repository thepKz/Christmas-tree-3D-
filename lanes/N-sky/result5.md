# N-sky | Vòng 5: bầu trời trên làng

Nhánh `lane/n-sky`, nền `2096f31`. Giữ nguyên `createSky(ctx)`, đồng hồ, sự kiện, dome, hậu kỳ và camera của các lane khác. Không thêm dependency.

## Done

- `src/sky/lanterns.ts:44`: 18/32/48 đèn nền theo tier, đi thành nhóm lệch pha từ 6/8/8 điểm. Lửa đổi cường độ và sắc ấm, có lõi và quầng tản. Đèn nền gần mặt trăng dịu đi lúc xe qua, phần trời cao nhường chỗ cho màn kết. Chạm trời vẫn thả một cụm riêng.
- `src/sky/fireworks.ts:38` và `src/sky/layers.ts:69`: nâng bệ phóng, đuôi cong, tia lóe, tàn liễu, khói trôi bắt màu. Mỗi quả giữ bán kính riêng. Cánh sao và tim nằm trong mặt phẳng nhìn. Màn kết đưa tim sang phải, sao sang trái, tách khỏi trăng và đỉnh mái. Chớp môi trường đo được 0,84985 sau nổ 30 ms, về 0 ở 740 ms. Âm thanh vẫn phát sự kiện theo khoảng cách chia 343.
- `src/sky/flight.ts:42`: dùng lại xe của J, tôn ván trượt, mở sải chân và gạc trên nền trăng bằng cách đổi tỉ lệ, dáng chạy và cung bay, thêm đuôi bụi vàng hai nhánh. Khi giữ góc, xe qua tâm theo phương ngang sau khoảng 24 s. Khi camera tự xoay, dành khoảng trống sớm để xe qua ở khoảng 16,8 s, thay vì đợi tới lúc trăng đã rời khung.
- `src/sky/stars.ts:11` và `src/sky/index.ts:97`: sao băng từ góc phải, đầu vàng, đuôi xanh thuôn, chòm tim cao hơn. Khi khám phá, dời lịch phóng và sao băng nếu bận chuyến xe. Khoảng phóng cơ sở 20 ± 3 s, chu kỳ sao băng 52 s, xe 90 s. Giữ bốn quả màn kết cách nhau 1,67 s. Không chạy thêm đồng hồ hay hệ hạt CPU.
- `src/sky/sky.test.mjs:1` kiểm từng tier ở bước 1/60 s, mô phỏng quỹ đạo, chặn trùng sự kiện, điểm nổ, độ trễ bốn tín hiệu, quay về intro, giảm chuyển động và khôi phục lớp xe khi dispose.

## Evidence

### Ảnh đã xem

Đã mở 25 ảnh trong `lanes/review/` dạng hai bảng, soi riêng `r4-tree-scale-667.jpg`. Mái che một phần trăng; so với `r3-village.jpg` khoảng trời trống sát ngọn cây rất hẹp. Bản gốc thử ở 844×390 còn che xe, tim bị nuốt vào trăng và sao băng đi qua vùng sáng. Ảnh đối chiếu cũ nằm ở `assets-src/N-sky/before-*.webp` (local).

Một Chromium headless 158.0.8127.18 mỗi lượt, một trang duy nhất đổi kích cỡ tuần tự, DPR 1. Không chạy dev server. `node assets-src/N-sky/verify5.cjs` là probe cục bộ trong thư mục gitignore. Playwright route trả đúng file `dist/`, chặn mạng ngoài và service worker. Qua `?debug&tier=0|1|2` lấy `window.__ctx`, giữ reveal=1, bước callback render thật theo uTime, phát `story:phase` và pointerdown/up; đọc trực tiếp canvas sau hậu kỳ, không lấy lớp DOM. Không thêm debug hook vào sản phẩm. Đã xem 42 khung cuối theo bảng và nhiều khung cận riêng, giữ 31 WebP gốc:

| Hiệu ứng | Tier 1, 844×390 | Tier 2, 1366×768 |
| --- | --- | --- |
| Đèn làng và giấy in khi chạm | [lanterns](shots/t1-844x390-lanterns.webp), [tap](shots/t1-844x390-tap.webp) | [lanterns](shots/t2-1366x768-lanterns.webp), [tap](shots/t2-1366x768-tap.webp) |
| Phóng, chớp, mẫu đơn, khói | [rocket](shots/t1-844x390-rocket.webp), [flash](shots/t1-844x390-flash.webp), [peony](shots/t1-844x390-peony.webp), [smoke](shots/t1-844x390-smoke.webp) | [rocket](shots/t2-1366x768-rocket.webp), [flash](shots/t2-1366x768-flash.webp), [peony](shots/t2-1366x768-peony.webp), [smoke](shots/t2-1366x768-smoke.webp) |
| Liễu, sao, tim | [willow](shots/t1-844x390-willow.webp), [star](shots/t1-844x390-star.webp), [heart](shots/t1-844x390-heart.webp) | [willow](shots/t2-1366x768-willow.webp), [star](shots/t2-1366x768-star.webp), [heart](shots/t2-1366x768-heart.webp) |
| Góc giữ, cận xe, tự xoay mô phỏng | [sleigh](shots/t1-844x390-sleigh.webp), [moon](shots/t1-844x390-moon.webp), [orbit](shots/t1-844x390-orbit.webp) | [sleigh](shots/t2-1366x768-sleigh.webp), [moon](shots/t2-1366x768-moon.webp), [orbit](shots/t2-1366x768-orbit.webp) |
| Sao băng và chòm sao | [meteor](shots/t1-844x390-meteor.webp), [sign](shots/t1-844x390-sign.webp) | [meteor](shots/t2-1366x768-meteor.webp), [sign](shots/t2-1366x768-sign.webp) |

Tier 0, 844×390: [sleigh](shots/t0-844x390-sleigh.webp), [star](shots/t0-844x390-star.webp), [heart](shots/t0-844x390-heart.webp). Viền hạt ít dày hơn nhưng đọc được hai hình. Ở ảnh cận thấy sao ép nhũ, gân giấy, bốn con tuần lộc, dây kéo và ván trượt. Ở góc orbit đã kiểm đèn nền không phủ thân tuần lộc. Ảnh khói là sợi mờ phía trái trên mái, rõ hơn khi nổ và trên tier 2.

Mốc tái hiện (giây): explore 0,01, đèn 3, phóng 10,02, đuôi 10,92, chớp 11,25, mẫu đơn 11,96, khói 13,37, sao băng 16,02/16,36, xe 20,22/24. Finale 30, các lần phóng kế 31,68/33,36/35,04; chụp liễu 33,93, sao 35,39, tim 37,05 và chòm sao 40,56. Giữ camera tại (-1,044; 4,35; 16,807) nhìn (0; 4,2; 0) hoặc (0; 5,7; 18,84) nhìn (0; 3,5; 0) cho finale, FOV 40°. Ảnh moon và tap dùng FOV 11° và 18° để soi, không phải zoom mặc định. Orbit dùng bán kính 16,84, góc -0,062 + 0,048 × max(0, t - 5), chụp ở 16,78 s.

### GPU, chi phí

[30 mẫu mỗi trường hợp](shots/gpu.json). WebGL2 `EXT_disjoint_timer_query_webgl2` trên ANGLE D3D11, NVIDIA RTX 3060. Target hậu kỳ thật, half float (1016). Chỉ render group N, không tính cảnh còn lại và pass hậu kỳ. Sau 14 lần làm nóng, lấy mỗi mẫu theo lô 10 render chia 10, bỏ disjoint. Đếm bằng `renderer.info.render` sau reset. Cột thường tại mốc sao finale; cột ép tải bật cả tám lớp, đặt thêm giờ xe và sao băng dù lịch thật tách nhau. Không phải mọi hạt đều sáng. Tổng thời gian GPU dao động giữa lô, đây không phải kết quả điện thoại.

| Tier | Kích thước | Thường p50/p95 ms | Ép tải p50/p95 ms | Draw thường/ép | Tam giác thường/ép | Điểm thường/ép |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 844×390 | 0,0081 / 0,0494 | 0,0117 / 0,0920 | 5/8 | 8.286/10.368 | 1.800/1.900 |
| 1 | 844×390 | 0,0388 / 0,1316 | 0,0541 / 0,1605 | 5/8 | 18.224/20.390 | 5.940/6.160 |
| 2 | 1366×768 | 0,0378 / 0,1164 | 0,0389 / 0,0979 | 5/8 | 33.536/41.212 | 15.360/15.740 |

Tier 1 dưới 1,5 ms trong phép thử này, tối đa 8/10 draw. `glError=0` cả ba tier. JS chính trước `index-BFYtTO4n.js` 619.269 B, sau `index-P1-6rXbp.js` 622.461 B, +3.192 B, gzip từ 240,78 lên 241,87 kB. Giấy sao tám cánh và viền lá thông tạo bằng astra-local qua `node tools/gen-image.mjs assets-src/N-sky/filigree.png <prompt> opaque 1024x1024`. Đã mở ảnh gốc 3.208.065 B và bản Pillow WebP q88 512×512. `mulberry.webp` 74.080 B, +32.374 B. Ba texture 175.866 B tổng cộng, khớp từng byte với dist. Ảnh kiểm tra không nằm trong bundle.

### Lệnh và cuối log thực tế

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

node --test src/sky/sky.test.mjs
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 292.2104

node --test
ℹ tests 68
ℹ suites 0
ℹ pass 68
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3848.3587
tests exit 0

npx vite build
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-P1-6rXbp.js                 622.46 kB │ gzip: 241.87 kB

✓ built in 435ms
build exit 0

node assets-src/N-sky/verify5.cjs
Chromium 158.0.8127.18
missing [ '/characters/her.vrm', '/characters/him.vrm' ] WebGL/boot errors []
~~~

## Not verified / risks

- Không suy ra 60 fps hay giới hạn GPU trên thiết bị thật. Chưa kiểm máy dọc, UI toàn hành trình, nhạc thực hoặc mọi góc người chơi. Các mốc camera được đặt qua probe, không quay video tương tác. Một lượt thăm dò desktop bị ngắt bởi giới hạn REPL, đã chạy lại trọn bộ bằng probe riêng, exit 0.
- Không đổi nhân vật: hai VRM trên trả 404 trong dist. Đã nhận xe của J trên cả ba tier; callback cũ của J vẫn có thể thêm đốm sáng hoặc sao băng riêng vào batch chung. Test kiểm thời điểm phát cue, không chứng minh loa phát tiếng.

## Requests to coordinator

Quét 27 góc cách 0,5 s bằng `node assets-src/N-sky/verify5.cjs --sweep`. Ở tier 2, góc mô phỏng 10,5 đến 12,5 s sau reveal xuyên cành thông, có lúc che gần hết cảnh. Xem `assets-src/N-sky/round5/t2-1366x768-check120.webp` local. Đã dời mốc xe qua đoạn khuất, không sửa camera hoặc cây của lane khác. Nhờ kiểm đường orbit với vật cản trên integration và đo lại timer trên máy tier 1 thật.
