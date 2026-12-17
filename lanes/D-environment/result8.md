# Lane D, vòng 8: Bình minh khi trở lại

## Done

Mốc so sánh `75a5271`, nhánh `lane/d-environment`. Tiếp tục bản D8 chưa commit đã có trong worktree. Chỉ sửa `src/environment/`, không đổi UI, nội dung quà, tài sản công khai, va chạm hay nhịp đi của NPC.

- `src/environment/timeOfDay.ts:8` và `index.ts:88`: chụp điều kiện lúc tạo module. Chỉ mở khi `visitFor` đọc được lượt đã mở và có mốc `finale` (story ghi khi nhận `finale:heart`). Lần đầu và quà chưa đến finale vẫn là đêm. Mở lại mặc định bình minh, trừ khi đã chọn đêm. Lưu riêng theo `visitKey(url) + ':time'`. Không đọc được thì khóa; hết quota khi ghi vẫn đổi trong phiên.
- `src/environment/sky.ts:50`, `:120`, `:167`: mây đào trên nền lam, trăng mờ còn địa hình, sao yếu dần trong 32 giây theo uTime. Một lớp mẫu mây ở tier 0, thêm lớp mảnh ở tier 1/2. Đổi hướng đèn, màu bán cầu và phản chiếu; chỉ chụp thêm PMREM cho lượt đủ điều kiện. Không chụp lại khi chuyển chế độ.
- `src/environment/flurry.ts:56`, `weather.ts:87`, `index.ts:138`: tắt cả lụa trên trời và lụa sinh muộn khi đi xe. Khi phát lại finale trả đêm ngay, hết phim trở về lựa chọn đã lưu. Trả vật liệu và giải phóng texture khi gỡ.
- `src/environment/dawn.ts:10`, `:71`, `streets.ts:114`: chiếu bóng mềm theo hướng nắng lên một bản đồ R8 tĩnh, 256/512/1024 px. Dùng bố cục làng và vị trí thông sau khi dọn lối. Thêm lóe phụ thuộc góc mắt, giữ vệt trượt và sắc lam thay vì phủ trắng mặt băng. Tier 0 và khi mất atlas dùng hạt đơn giản.
- `src/environment/dawn.ts:95`, `:108`: giảm sáng cửa kính theo từng nhà, thêm phản xạ viền. Hạ mí, chớp chậm, giữ mống mắt và điểm sáng. `horizon.ts:178`, `clearing.ts:190`, `props.ts:74` và `index.ts:113`: đổi ánh sương, đỉnh núi, băng sông, tuyết, nến và cửa sổ nhà gỗ. Không tạo thêm ảnh bằng astra-local vì brief yêu cầu cùng bộ tài sản. Dùng lại texture có sẵn, không thêm lượt tải. `public/textures/env/` vẫn 2.435.796 byte.

### API cho lane U

Import từ `../environment` (hoặc `../environment/timeOfDay`). Đọc khi mở Cài đặt. `getTimeOfDay(ctx)` trả `null` nếu chưa mở khóa hoặc không có D, khi đó ẩn mục **Thời điểm**. Nếu có, trả `'night'` hoặc `'dawn'` theo lựa chọn. Hai nút **Đêm** và **Bình minh** gọi `setTimeOfDay(ctx, value)`; trả boolean đã nhận hay không. Chỉ cần `ctx.bus`. Trong finale, đổi lựa chọn không thay trời phim. Tùy chọn cục bộ theo quà/phòng, không phát qua mạng.

## Evidence

Đã mở 107 ảnh trong `lanes/review/` theo 4 bảng, rồi soi riêng `r23-d5-horizon.jpg` (khe núi sau trăng), `r25-d6-ground.jpg` (bóng và vân đá), `r28-l6-u6-d7.jpg` (khung cửa và tuyết), `r22-n7-finale.jpg` (chữ và xe qua trăng), `r31-u7-settings.jpg` và `r32-ct-orbit-667.jpg`. Từ ảnh nháp đã sửa vệt mây dọc chân trời, vùng băng quá sáng và mí mắt làm mờ con ngươi. Sửa phép biến đổi nhân vật bị nhân hai lần trong bộ dựng cục bộ trước khi nghiệm thu.

### Sáu cặp ảnh đã mở

Khung hình ngoại tuyến cùng vị trí, uTime 48 s, seed tuyết 711, tier 1, **667×375**. 12 WebP lossless khớp từng pixel RGB với PNG đọc lại từ GPU, tổng 2.987.728 byte chỉ trong thư mục bằng chứng.

| Vị trí (x, y, z) | Đêm | Bình minh | Chi tiết đối chiếu |
| --- | --- | --- | --- |
| Nhà thờ (4.2, 2.15, -5) | [Đêm](proof8/bell-night.webp) | [Sáng](proof8/bell-dawn.webp) | Không còn lụa; cửa tròn tầng áp mái vẫn màu hổ phách. |
| Ca đoàn (-1.39, 1.63, -29.46) | [Đêm](proof8/choir-night.webp) | [Sáng](proof8/choir-dawn.webp) | Cận mắt, sợi đan trên mũ, khăn và nơ cửa. |
| Giếng chợ (-18, 2, 20) | [Đêm](proof8/market-night.webp) | [Sáng](proof8/market-dawn.webp) | Tuyết lóe quanh vũng băng, bóng thông sau giếng. |
| Quảng trường (-12, 4.4, 7) | [Đêm](proof8/shadow-night.webp) | [Sáng](proof8/shadow-dawn.webp) | Bóng cây kéo chéo qua hai vệt xe. |
| Sân băng (25.6, 1.52, -6.85) | [Đêm](proof8/rink-night.webp) | [Sáng](proof8/rink-dawn.webp) | Vệt hồng dưới mặt trời, còn thấy băng lam và đèn. |
| Thung lũng (6, 60, -12) | [Đêm](proof8/ride-night.webp) | [Sáng](proof8/ride-dawn.webp) | Trăng bạc, dãy núi xa, sông không còn phản chiếu cực quang. |

Ảnh nhà thờ: trung bình thang xám PIL L của ô tròn (103,94,123,113) giảm 148,03 xuống 123,84; cửa tháp (477,152,489,176) giảm 143,85 xuống 107,52. Mẫu bóng tại (-6.4,4.8) và (-4,8) lần lượt 221/0, 222/0, 221/0 trên ba tier. Đã xem thêm cảnh nhà thờ bình minh/finale và thung lũng bình minh ở tier 0 (667×375) và tier 2 (1366×768).

Công cụ cục bộ trong `assets-src/D-environment/` (gitignored, nối tiếp vòng 7), không trình duyệt, không dev server. Dựng từng tier riêng vì bảng shader theo tier. Các lệnh chính:

~~~powershell
$env:TIERS='1'; $env:SHOTS='bell,street,choir,rink,market,ride,shadow,sun'; $env:STATES='night,dawn'
node assets-src/D-environment/preview8.mjs
$env:TIER='1'; $env:SHOT='bell-night,bell-dawn,choir-night,choir-dawn,rink-night,rink-dawn,market-night,market-dawn,ride-night,ride-dawn,shadow-night,shadow-dawn,sun-night,sun-dawn'
python -X utf8 assets-src/D-environment/proof8.py
offline framing: shadow-night-1 (667, 375)
offline framing: shadow-dawn-1 (667, 375)
offline framing: sun-night-1 (667, 375)
offline framing: sun-dawn-1 (667, 375)
~~~

### Chi phí

`cost()` trên cây scene D, cộng đụn tuyết dùng chung shader của làng. Đếm đủ index, không suy ra từ tốc độ khung hình. 8 cách có/thiếu pine, cabin, gifts GLB × 3 tier; 7 góc × 5 trạng thái và quét thêm 72 góc mỗi cấu hình. Mức cao nhất của từng cột có thể ở các cấu hình khác nhau. Không thêm draw call hoặc tam giác khi đổi giờ.

| Tier | Đủ GLB: calls / tam giác | Max trong 8 cấu hình | Trần |
| --- | ---: | ---: | ---: |
| 0 | 15 / 50.403 | 19 / 50.403 | 25 / 60.000 |
| 1 | 18 / 92.807 | 22 / 92.807 | 25 / 120.000 |
| 2 | 18 / 135.941 | 22 / 135.941 | 25 / 300.000 |

~~~powershell
$env:MASK='0,1,2,3,4,5,6,7'; $env:TIERS='0,1,2'; $env:CHECK=1
$env:SHOTS='bell,street,choir,rink,market,ride,shadow'; $env:STATES='night,dawn,blue,storm,finale'
node assets-src/D-environment/preview8.mjs
mask=7 tier=0 added=0/0 upperBeforeCull=14/39177 maxSampled=15/50403
mask=7 tier=1 added=1/12684 upperBeforeCull=16/65173 maxSampled=18/92807
mask=7 tier=2 added=1/24462 upperBeforeCull=16/96555 maxSampled=18/135941
~~~

Đo riêng các lớp shader môi trường và mặt đường có trong góc máy, ANGLE GLES 3 trên RTX 3060, 20 khung làm nóng, 64 mẫu, disjoint 0. Không bao gồm PBR, vật liệu nhà và NPC, hậu kỳ hay chi phí tạo PMREM. Không phải phép đo điện thoại.

~~~powershell
$env:PROFILE='1'; $env:TIER='1'; $env:SHOT='bell-night,bell-dawn,rink-dawn,ride-dawn'
python -X utf8 assets-src/D-environment/proof8.py
EXT_disjoint_timer_query, draws 10 frames 64 disjoint 0 min/median/p95 ms [0.0543 0.0553 0.3987]
offline framing: bell-night-1 (667, 375)
EXT_disjoint_timer_query, draws 10 frames 64 disjoint 0 min/median/p95 ms [0.0543 0.0584 0.4077]
offline framing: bell-dawn-1 (667, 375)
EXT_disjoint_timer_query, draws 9 frames 64 disjoint 0 min/median/p95 ms [0.0707 0.0727 0.2339]
offline framing: rink-dawn-1 (667, 375)
EXT_disjoint_timer_query, draws 9 frames 64 disjoint 0 min/median/p95 ms [0.0502 0.0532 0.0784]
offline framing: ride-dawn-1 (667, 375)
~~~

### Kiểm thử và build

`src/environment/dawn.test.mjs:38` và `:78`: khóa theo lượt và phòng, dữ liệu hỏng hoặc bị chặn, hết quota, chuyển cảnh, lụa sinh trễ, vật liệu thật, thiếu atlas, không có GLB, chiều bóng, khôi phục và dispose. Mốc đối chứng ban đầu rơi vào bóng nhà. Đã đo lại cạnh bóng cây, kiểm độ chênh thay vì giả định không có bóng thông chồng vào.

Node 24.18.0. Worktree thiếu sharp ở node_modules gốc. Lần chạy đầu với NODE_PATH không tìm thấy import ESM của MO-model; lần thử ánh xạ cả CommonJS làm VRM không nạp được. Lần cuối giữ CommonJS bình thường, chỉ định vị import ESM của sharp bằng bản cài riêng sẵn có 0.35.6 trùng lockfile. MO và VRM 16/16, sau đó chạy toàn bộ. Không mock sharp, sửa test ngoài lane, bỏ test hay cập nhật gói của dự án.

~~~powershell
$env:NODE_PATH=(Resolve-Path 'assets-src/D-environment/verify5/node_modules').Path
node --test src/environment/*.test.mjs
ℹ tests 20
ℹ suites 0
ℹ pass 20
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1117.9396

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
# exit 0

$hook="import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';const parentURL=pathToFileURL(process.env.NODE_PATH+'/../check.mjs').href;registerHooks({resolve(spec,ctx,next){return next(spec,spec==='sharp' && ctx.conditions.includes('import')?{...ctx,parentURL}:ctx)}})"
$env:NODE_OPTIONS='--import=data:text/javascript,'+[uri]::EscapeDataString($hook)
node --test
ℹ tests 391
ℹ suites 0
ℹ pass 391
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13330.4831
Remove-Item Env:NODE_OPTIONS

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BYCvm1ba.js                   956.97 kB │ gzip: 365.06 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 643ms
~~~

Đo cùng cách bằng Vite build và Node gzipSync: entry JS mốc 75a5271 (Vite write:false, load mã D từ git show) 946.787 / 359.296 byte; sau 956.971 / 362.754 byte, tăng 10.184 byte hoặc 3.458 byte gzip. Vite báo kích thước gzip riêng trong log. Entry đã vượt cảnh báo 900 kB trước D8.

## Not verified / risks

- Ảnh dùng shader và hình học xuất từ module, PBR xấp xỉ, PMREM giả lập, không HUD, bloom, AgX hay phim đầy đủ. Không dùng để kết luận màu cuối hoặc FPS thiết bị thật. Lượt mở khóa cần thêm một PMREM, bản đồ bóng và thời gian khởi tạo. Bóng tĩnh xấp xỉ theo bố cục, không phải shadow map động của nhân vật.
- Móc vật liệu phụ thuộc tên hai lớp lụa và mã shader làng. Nếu M đổi shader cần chạy test lại. Góc phụ street thấy vài nhánh thông sát cửa sổ bên phải ở cả hai thời điểm; cần đối chiếu cảnh tích hợp trước khi kết luận giao hình. Không dời mô hình trong vòng chỉ đổi ánh sáng.
- Khi gọi Python từ môi trường con thiếu biến hệ thống, trình quản lý tự tải runtime 3.15 ngoài ý muốn. Đã chuyển đúng thư mục mới vào vùng tạm gitignored của D. Bản dựng cuối dùng Python 3.14 sẵn có với PIL và NumPy. Không đưa runtime vào commit.

## Requests to coordinator

Lane U nối mục Thời điểm theo API trên. Kiểm trên điện thoại thật: quà mới, mở lại sau mốc tim, đổi giờ rồi tải lại, đi xe, phát lại finale và quay về. Đo GPU và bộ nhớ đỉnh khi nạp hai PMREM. Không cần đổi hợp đồng core.
