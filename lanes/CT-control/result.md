# Lane CT-control result

## Done (what, where: file:line)

- `src/character/input.ts:15` và `:201`, `src/ui/walk-hud.css:16`: cần nổi theo điểm chạm bên trái 45% vùng an toàn, trừ mép 18 px và thanh trên. Bán kính 52 px, vùng chết 12%, tốc độ liên tục lên 4,35 m/s. Vòng vàng bật ở 82% và nhả dưới 69%. `input.ts:140`: chạm dưới 240 ms để bật/tắt hoặc giữ để chạy nước rút, tối đa 5,6 m/s. Tách ID ngón tay, dọn trạng thái khi hủy hoặc mất focus. Giữ bộ đọc độc lập cho replay ảnh.
- `src/character/input.ts:167` và `:221`: WASD, Shift, Space, F, kéo chuột, chụm hai ngón. E không còn xoay người. `input.ts:20` dùng lại một `winter-prompt`, không gắn thêm thanh hành động. Ưu tiên ảnh đang mở được theo story, cửa, ông già Noel, ghế, quả châu rồi ôm. E vẫn dùng được cho lời mời G/B. Khi HUD gọn, E mở nút trái tim sẵn có nếu không có lời mời khác. Chạm quả châu kiểm tra tầm, hướng, raycast và chuyển cho bộ gõ chuông hiện có. `src/ui/walk-hud.css:219`: hình tương tác.
- `src/character/camera.ts:79`: xoay theo hướng ngắn nhất, chuyển từ xoay tại chỗ sang bước đi, hạ trần xoay lúc chạy. `:108` và `:138`: thu cần trước tường và bạn đồng hành, tìm góc thoáng khi quá gần, trả dần khoảng cách, nhìn đón hướng đi. Tự căn sau 1,5 s di chuyển không kéo camera, giữ hệ trục lệnh đang giữ để tránh chạy thành vòng. Tôn trọng giảm chuyển động và nhường cảnh đôi cho `src/character/framing.ts:86` qua director cũ. `:203`: 3 mức 0,82 / 3,55 / 5,85 m.
- `src/character/physics.ts:6`, `:65`, `:77`, `:162`: nhảy trong 120 ms sau mép, đệm 150 ms trước tiếp đất, bám bậc lên và xuống 35 cm. Loại vận tốc ép vào vật cản và trợ trượt quanh vật nhỏ, thử lối tiếp tuyến trống tại góc kẹp hai collider. Chia đôi bước dài hơn 40 ms. Giữ phản ứng khi mặt sàn biến mất và va chạm bay trên mái.
- Hook AN duy nhất: `onLocomotion(ctx.bus, receive, signal)` từ `src/character/camera.ts:21`. Callback nhận `LocomotionCue` gồm `character`, `clip` (`turn90`, `turn180`, `pivot`, `start`, `stop`), góc còn lại có dấu `radians` và tốc độ yêu cầu `speed` m/s. Phát theo lần chuyển trạng thái, không phát lặp theo khung. Không ghi đè mixer, gán nhầm `start` của nhảy hay chỉnh tệp AN.

## Evidence

Nhánh `lane/ct-control`, mốc so sánh `122e265`, Node v24.18.0. Không mở trình duyệt hoặc dev server.

### Chuỗi 667×375 và số đo

[Đi, chạy, nhảy và xoay camera](sprint.webp) và [quay 180 độ](turn.webp). Mỗi bảng 2×2, mỗi ô 667×375. `lanes/CT-control/control.test.mjs:133` chạy `createCharacter`, đầu vào, vật lý và camera thực của repo với DOM giả lập. `lanes/CT-control/proof.mjs:1` chiếu các đỉnh skinned của rig dự phòng theo camera từng khung lên lưới CPU, ghép atlas điều khiển và số đo. Đã mở xem cả hai bảng. Đây là minh họa kiểm tra chuyển động, không phải ảnh chụp WebGL hay bằng chứng bố cục CSS.

| Phép đo | Kết quả |
| --- | --- |
| Kéo thẳng từ đứng yên, 60 bước mô phỏng/s | 18,79 mm sau lần cập nhật đầu, 1 tick = 16,67 ms mô phỏng |
| Quay 90 / 180 độ | 89,99° / 179,98°, tối đa 12°/khung, không đảo dấu |
| Đảo hướng khi chạy | 179,97°, tối đa 9°/khung, tương ứng 540°/s |
| Cần camera gặp tường / khung sau dỡ tường | 1,219 / 1,441 m |
| Cần hướng vào bạn đứng cách 2 m | 1,335 m; thử vòng cung 180 khung, khoảng cách ngang nhỏ nhất tới bạn 1,195 m |
| Hook đã nhận | `turn90/start/stop/turn180/start/pivot/start/stop` |

`control.test.mjs:367`: mỗi tier chạy cùng seed 2317, 200 đoạn liên tục, mỗi đoạn 30 khung 1/60 s. Dùng `layout`, `register`, `walls([])` của làng với kích thước footprint nhánh có model và bán kính cây `BASE_RADIUS + 0.14`. Đổi hướng ngẫu nhiên, hướng về tâm khi xa hơn 15 m. Kẹt nếu dịch chuyển ròng dưới 5 cm trong 0,5 s. Đo chồng lấn từng khung bằng `World.resolve` tại bán kính 0,275 m, sai số 1 mm. Kiểm nhảy vị trí ngang trên 14 cm/khung. `control.test.mjs:113` đếm geometry khi chỉ gắn bộ điều khiển vào scene trống, không tính nhân vật hoặc làng sẵn có.

| Tier | Collider | Quãng đường | Đoạn sát vật cản | Dịch chuyển nhỏ nhất | Kẹt | Chồng lấn | Draw calls / tam giác thêm |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 331 | 322,13 m | 57 | 0,346 m | 0/200 | 0/6000 | 0 / 0 |
| 1 | 338 | 322,13 m | 57 | 0,346 m | 0/200 | 0/6000 | 0 / 0 |
| 2 | 338 | 322,13 m | 57 | 0,346 m | 0/200 | 0/6000 | 0 / 0 |

### Lệnh và đuôi kết quả

```text
$env:CT_PROOF='1'; node --test lanes/CT-control/control.test.mjs
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2276.1984
```

Trong PowerShell mới, không đặt CT_PROOF, cả ba lệnh sau exit 0:

```text
node --test
✔ optional coordinator VRM 0.x: vulpek (3867.1384ms)
ℹ tests 336
ℹ suites 0
ℹ pass 336
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11781.4275

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CY2TwKCc.js                   921.84 kB │ gzip: 351.47 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 799ms
```

Đã sửa các lỗi phát hiện ở lượt đầu: suy luận kiểu của bước vật lý, replay camera tối giản ở gác mái, rơi khi mất sàn, bay qua mái nhà thờ, thời điểm tiếp đất trong test, pinch và trường hợp kẹt giữa cột đèn với tường. Không sửa test có sẵn. `git diff --check` không báo lỗi.

### Astra và dung lượng

Hai yêu cầu astra-local riêng qua `node tools/gen-image.mjs assets-src/CT-control/<tên>.png $prompt transparent 1024x1024`. Đã mở xem cả hai trước khi dùng. Bảng 2×2 huy hiệu men đêm, khắc viền vàng và giày có cánh: chọn ô 1 và 2, cắt alpha, ghép Pillow Lanczos WebP q89. Quả châu thủy tinh đỏ sao vàng: cắt alpha WebP q90. PNG nguồn nằm trong thư mục bị bỏ qua.

```text
saved assets-src/CT-control/sprint.png 2279852 bytes
saved assets-src/CT-control/bauble.png 1811051 bytes
public/textures/CT-control/sprint.webp   320x160  27836 bytes
public/textures/CT-control/bauble.webp    76x96    5456 bytes
```

Đo trước/sau `npx vite build` bằng `Get-ChildItem dist/assets -File | Group-Object Extension | ForEach-Object { $_.Name; ($_.Group | Measure-Object Length -Sum).Sum }`. JS 2.018.086 → 2.023.404 byte (+5.318); CSS 152.685 → 154.215 (+1.530); WebP trong assets giữ 382.082. Hai WebP công khai +33.292 byte, có trong `dist/textures/CT-control` và CSS build. Tổng chênh lệch các mục trên +40.140 byte chưa gzip. Chunk index từ 918,93 lên 921,84 kB, gzip từ 350,23 lên 351,47 kB. Cảnh báo 900 kB đã tồn tại ở mốc gốc.

## Not verified / risks

- Chưa đo độ trễ ngón tay tới màn hình, 60 fps trên máy thật, CSS safe area, trình duyệt, fullscreen hoặc hai người qua mạng. Kết quả plaza không bao gồm toàn bộ nội thất và các đối tượng do module khác thêm muộn. Không suy ra không thể kẹt ở mọi điểm từ một seed.
- Chưa kiểm clip AN mới trên nhánh ghép. Nhánh này phát tín hiệu và dùng animator hiện có; kiểm thử kiểm thứ tự tín hiệu, không khẳng định đã phát clip chưa có. Phép xoay dựa vào hệ số 14 và 2,7 trong `src/character/index.ts:155`. Camera dùng vị trí bạn do social cập nhật ở khung trước.

## Requests to coordinator

1. Nối AN qua `onLocomotion`, giữ hệ số quay hoặc đồng bộ khi thay đổi. Kiểm động tác thực khi chuyển giữa đi, quay, chạy và ôm.
2. Trên phiên trình duyệt duy nhất, kiểm 667×375 và máy thật: vừa giữ cần vừa kéo phải, pinch, nhảy, chạy giữ/chạm, mở menu rồi nhả; thử E ở ảnh, cửa, ông già Noel, trái tim và quả châu. Kiểm clipping khi bạn chạy cắt ngang camera, gom góc sát tường và trả góc sau cảnh đôi.
