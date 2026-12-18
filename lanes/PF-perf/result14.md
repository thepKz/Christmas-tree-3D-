# PF14: độ nét trên điện thoại (P1-B)

**Đã sửa lỗi toàn khung bị dựng ở DPR 1 trên hai cấu hình UA, chưa đạt ngưỡng đi bộ 6×.** Nhánh `lane/pf-perf`, nền `49497b5`, ngày 18/12/2026. Không có kết quả Safari hoặc điện thoại vật lý trong vòng này.

## Đã sửa

- [Chọn tier](../../src/render/mobileTier.ts#L18): trước đây, chỉ cần mạng trễ để có `#plaza-pack` là máy tier 1 bị ép xuống 0. Máy báo bốn luồng còn có thể bị xếp 0 trước đó, khi `detectQuality` chạy. Giờ dùng tier 1 cho UA iPhone và Android báo từ sáu luồng, tối thiểu 4 GB nếu có thông tin bộ nhớ. Giữ `?tier=0|1|2`, desktop, đường nhẹ trên máy yếu và phép dò CPU cho trường hợp chưa rõ. [Gói vào làng](../../src/render/plaza.ts#L22) vẫn phục vụ tier 1 và nâng từ bản xem trước lên tài nguyên chi tiết. Độ trễ không chọn GPU.
- [Kích thước và hậu kỳ](../../src/render/post.ts#L110): ở nền, tier 0 tiết kiệm pin mặc định có `min(3,1.25) × 0.8 = 1`. Canvas và đích màu cùng chỉ 844×390, được kéo lên 2532×1170. Không phải cả cảnh bị lấy mẫu ở mức 0,375: đó chỉ là nhánh tách sáng. Khi khởi tạo mobile tier 0/1, đặt trần DPR chung của resize và pacing thành 4 trước lần resize đầu. Chọn kích thước ngay từ đầu, thêm FXAA 4 mẫu trong pass sẵn có. Tier 0 DPR cao chỉ tách sáng ở 1/4, không giảm ảnh màu. Không sửa `main.ts`, `core`, VRM hay phụ thuộc.
- [Scale động](../../src/mobile/pacing.ts#L6): ở cạnh ngắn ≤600 CSS px, sàn 0,75 mỗi trục cho tier 0/1 kể cả xoay màn hình, giảm nhiệt và tiết kiệm pin. Mục tiêu 2 triệu pixel cho tier 1 DPR ≥2, ưu tiên sàn nếu vượt mục tiêu. [Theo dõi nhiệt](../../src/mobile/pacing.ts#L26) vẫn chạy, không hạ điện thoại nhóm chi tiết từ tier 1 xuống 0. Cờ tiết kiệm pin vẫn giới hạn nhịp.
- [Cảnh xa](../../src/render/distance.ts#L123): PF11 chỉ khởi tạo trên tier 0. Không hề tạo proxy ở hai cấu hình chi tiết, kể cả đang đi. Proxy không giải thích ảnh cảnh kết: ở chế độ truyện cả bản cũ lẫn mới đều không vẽ proxy. Tier 0 khi camera di chuyển ở góc rộng chỉ bỏ pass vẽ viền nhân vật cách ≥3,2 m. Khôi phục trong `finally`, giữ viền ở gần, khi dừng hoặc phóng to. [Duyệt rig](../../src/render/skinPalettes.ts#L40) bỏ qua nhánh điều khiển thuần khi lên danh sách vẽ, vẫn cập nhật ma trận và phục hồi khi gắn phụ kiện.

## Ảnh và số đo

Đã mở [ảnh iPhone toàn cảnh](../review/r58/phone-overview-pixelated.jpg) và vùng biển ở kích thước gốc, [cận cảnh kết](../review/r58/phone-closing-tpose.jpg), [0–12 s](../review/r58/video-00-12s.jpg), [13–24 s](../review/r58/video-13-24s.jpg), [25–36 s](../review/r58/video-25-36s.jpg), [37–48 s](../review/r58/video-37-48s.jpg), [sáu khung lỗi](../review/r58/video-problems.jpg) và ba bảng thu nhỏ của 178 ảnh còn lại ở `lanes/review/`. HUD còn sắc khi mép mái, đường ray và viền áo đã thành bậc. Không cần astra-local: biển có sẵn chữ canvas 1024×320, sai ở số pixel đưa ra màn hình, không thiếu texture.

[Harness](round14.mjs) chạy Chromium 158.0.8127.18, WebGL2, Vite preview, 844×390 CSS, DPR thiết bị 3, cảm ứng, không ép tier. CDP cho độ trễ 190 ms tới DOMContentLoaded để kích hoạt gói thật rồi bỏ trễ. Chờ cả hai đầu VRM, Santa và làng chi tiết. Máy chủ thử báo 32 GB qua `deviceMemory`; thay UA và số luồng không mô phỏng phần cứng GPU, RAM hay WebKit. 30 ảnh gốc đều 2532×1170. Kiểm khớp `canvas`, drawing buffer GL và target màu của renderer, không suy DPR từ kích thước ảnh. Không thấy lỗi console, page hay GL trong các mẫu.

| UA và luồng | Trước: tier / scale / DPR thực / màu | Sau: tier / scale / DPR thực / màu | Lúc đi: proxy tạo / hiện sau | Log |
|---|---|---|---|---|
| iPhone iOS 17.6, 4 | 0 / 0,8 / 1 / 844×390 | 1 / 0,82166 / 2,465 / 2080×961 | 0 / 0 | [trước](shots/r14/iphone-before.json), [sau](shots/r14/iphone-ready.json) |
| Android Pixel 8 Pro, 8 | 0 / 0,8 / 1 / 844×390 | 1 / 0,82166 / 2,465 / 2080×961 | 0 / 0 | [trước](shots/r14/android-before.json), [sau](shots/r14/android-ready.json) |
| Android 11, 4 | 0 / 0,8 / 1 / 844×390 | 0 / 0,75 / 2,25 / 1899×877 | 2 / 2 | [trước](shots/r14/low-before.json), [sau](shots/r14/low-ready.json) |

Đã mở cả sáu bảng dưới đây. Trái là nền, phải là bản cuối. Năm hàng lần lượt là toàn cảnh, biển, vào làng, cận mặt và đi bằng phím S. Hai hàng đầu cố định cùng camera, góc toàn cảnh dùng thông số `stage.ts` sau 22,5 s trong chế độ truyện, không phải chạy lại đoạn phim kết. Ba hàng còn lại cùng thao tác, không khóa pha chuyển động, tuyết, góc quay tự động hoặc chớp mắt. Bảng chi tiết cắt trực tiếp 724×428 mỗi ô, không phóng nội suy.

- iPhone: [toàn khung](shots/r14/iphone-scene.webp), [chi tiết](shots/r14/iphone-detail.webp). Đọc được “Gửi Công Túa”, vân gỗ, kẹp hồng, nếp mũ và dải tàu rõ hơn. Chữ vẫn nhỏ ở góc rộng.
- Android: [toàn khung](shots/r14/android-scene.webp), [chi tiết](shots/r14/android-detail.webp). Viền tóc, trụ đèn, dải tuyết trên biển ít răng cưa hơn. Một bông tuyết lướt qua chữ ở hàng hai.
- Tier 0: [toàn khung](shots/r14/low-scene.webp), [chi tiết](shots/r14/low-detail.webp). Viền mắt, mũ và ray giữ được ở cận. Khi di chuyển, cây dùng lại ảnh xa, mềm hơn tier 1. `outlines` trong JSON chỉ đếm cờ viền trên `PoseGroup.skins` của PF10, không phải số pass vẽ toàn cảnh. Danh sách chỉ được điền ở tier 0: 4 khi cận, 0 khi đi ở bản mới.

Mẫu tier 1 sau sửa: iPhone toàn cảnh 63 lượt / 378.900 tam giác, cận mặt 54 / 234.416, đang đi 82 / 509.932. Android lần lượt 62 / 380.714, 52 / 234.284, 82 / 509.354. Khi đi, cả hai vượt ngân sách cũ 80 / 450k. Tier 0 sau sửa tương ứng 55 / 257.334, 42 / 146.418, 46 / 160.379. Các số này là mẫu, không phải mức đỉnh mọi góc.

## Đi bộ 4× và 6×

[Báo cáo gốc](shots/r14/walk.json), [khoảng thời gian, GPU, draw và tam giác từng khung](shots/r14/intervals.json.gz). [Vòng PF10](round10.mjs) trên i5-13500, RTX 3060, CPU affinity `0xfff` như PF12, 667×375, DPR thiết bị 2, touch Chromium không thay UA, `?debug=perf`, tự chọn tier 0. Trước 667×375, sau 1000×562, DPR thực 1,5. Route 17 chặng qua cây, chợ và Santa. Không gộp số đo UA ở trên với profile CPU này. Cùng hai VRM. Hai lần khởi động harness cũ dừng vì tổng 20.961 khác 19.584. Đã kiểm riêng `WinterKnit` 1.377 / 640 và giữ nguyên kiểm tra thân + mặt 19.584 / 17.460.

| Lượt | FPS TB | p50 / p95 ms | >50 ms | Draw / tam giác trung vị | GPU trung vị ms |
|---|---:|---|---|---|---:|
| 4× nền a | 29,51 | 30,2 / 41,7 | 14/1042 (1,34%) | 44 / 167.657 | 4,436 |
| 4× nền a2 | 29,59 | 30,2 / 40,3 | 13/1045 (1,24%) | 44 / 167.357 | 6,360 |
| 4× cuối d1 | 29,66 | 30,1 / 40,2 | 8/1037 (0,77%) | 41 / 148.274 | 6,759 |
| 4× cuối d2 | 29,98 | 30,1 / 40,2 | 2/1044 (0,19%) | 41 / 148.446 | 5,574 |
| 6× nền a | 19,20 | 51,3 / 67,8 | 409/744 (54,97%) | 44 / 167.325 | 12,638 |
| 6× nền a2 | 27,19 | 35,4 / 48,5 | 39/960 (4,06%) | 43 / 167.357 | 10,186 |
| 6× cuối d1 | 26,03 | 37,3 / 49,8 | 40/919 (4,35%) | 41 / 148.115 | 10,036 |
| 6× cuối d2 | 24,17 | 39,8 / 55,9 | 98/867 (11,30%) | 41 / 147.797 | 9,586 |

**4× đạt, 6× không đạt** đồng thời ≥28 FPS trung bình, p95 ≤50 ms và <3% khung dài. Đã tính lại từ tổng thời gian, kiểm p95, đếm nghiêm ngặt >50 ms và đủ 17 mốc. Nền biến động lớn; không thể nói 6× không thoái lui. Với mask `0x555` (sideA/sideD), nền 28,59 FPS so với 25,76 sau sửa; với affinity mặc định (nativeD rồi nativeA), sau 19,01 so với nền 26,10, có khoảng dừng 3375,7 ms ở bản sau. Giữ cả các lượt này trong JSON. Không quy toàn bộ chênh lệch cho tải máy.

Lượt b/b2 chỉ đổi DPR, tier và FXAA: 6× 24,83 / 25,94 FPS. [Trace riêng trên b](shots/r14/profile.json) có 131/787 khung dài, 90 nhãn draw, 20 DOM, 14 rig, 5 update, 1 program, 1 GC theo bộ phân loại PF12. Đây là dấu hiệu, không phải thời gian GPU thuần. Sau giảm pass viền xa và vùng tách sáng (c1/c2) còn 41–42 lượt trung vị nhưng 24,72 / 25,87 FPS. Duyệt ít nhánh rig hơn ở d1/d2 chưa đủ. Không hạ dưới 0,75 để lấy FPS.

## Tái lập và đuôi log

Chạy từng Chromium, cùng harness bản cuối cho cả hai build. `base` được dựng trước khi sửa bằng `npx vite build --outDir assets-src/PF-perf/r14/base` trên `49497b5`. Dữ liệu trung gian nằm trong `assets-src/PF-perf/r14` và `assets-src/PF-perf/r10`, không đưa vào bản web. JS chính 981,31 → 987,94 kB, gzip 373,99 → 375,31 kB. Cảnh báo chunk đã có ở nền.

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node --test lanes/PF-perf/distance.test.mjs lanes/PF-perf/mobileTier.test.mjs lanes/PF-perf/skinPalettes.test.mjs lanes/PF-perf/plaza.test.mjs src/mobile/pacing.test.mjs
npm run typecheck
npm run check:dau
node --test
npx vite build
$base='assets-src/PF-perf/r14/base'
node lanes/PF-perf/round14.mjs before $base
node lanes/PF-perf/round14.mjs ready dist
$env:PF_WALK_ONLY=1
$me=Get-Process -Id $PID; $mask=$me.ProcessorAffinity
try {
  $me.ProcessorAffinity=0xfff
  foreach($name in 'pf14a','pf14a2'){node lanes/PF-perf/round10.mjs $name $base 6 4}
  foreach($name in 'pf14d1','pf14d2'){node lanes/PF-perf/round10.mjs $name dist 6 4}
} finally { $me.ProcessorAffinity=$mask; $env:PF_WALK_ONLY=$null }
node deploy/prepare.mjs
$env:VERIFY_DIST='1'; node --test server/sw.test.mjs; $env:VERIFY_DIST=$null
```

```text
ℹ tests 41
ℹ pass 41
ℹ fail 0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
check-dau: 0 hits
ℹ tests 498
ℹ pass 498
ℹ fail 0
ℹ skipped 0
ℹ duration_ms 22779.0523
dist/assets/index-BMxHRi7N.js                   987.94 kB │ gzip: 375.31 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 696ms
ℹ offline 307/307, 43bc911c503ba4602c3b
ℹ tests 7
ℹ pass 7
ℹ fail 0
```

## Giới hạn và đề nghị điều phối

Chưa kiểm tra nhiệt, pin, mất ngữ cảnh trên máy thật hoặc tổng thời gian tải ở đường truyền chậm liên tục. UA iPhone không được dùng để suy ra đời máy cụ thể. Android che số luồng có thể bị xếp thấp; máy tám luồng yếu có thể được xếp cao. Trần DPR là cấu hình chung trong một lần khởi tạo ứng dụng, không phải cài đặt riêng cho nhiều renderer. Đề nghị kiểm trên iPhone thật qua đường hầm, chỉnh tier 0 thủ công nếu cần, đo thêm 6× trên máy nhàn sau khi tích hợp. Không coi các thay đổi camera, dấu chân, T-pose hay AI của lane khác là đã sửa trong PF14.
