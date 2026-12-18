# V-qa | Nghiệm thu vòng 11 | 18/12/2026

**Không thấy lỗi P1 trong hành trình đã kiểm. Chưa đạt yêu cầu cận cảnh trên 3G chậm.** Tên và nội dung quà vẫn đúng, vào được làng, nhưng nhân vật có thể ở mẫu dự phòng suốt phiên. Đã sửa hai lỗi giao diện nhỏ. Không cam kết 60 fps trên điện thoại thật.

## Phạm vi và đối chứng

- Nhánh `lane/v-qa`, mã sản phẩm `f2a65ee` với brief `b3dfd0a`. Trước sửa: `index-B9adQZlQ.js`, SW `fae4e2a125f567696378`. Sau sửa: `index-CJL09DQ8.js`, SW `cbc551e1d3edb9ae3b6f`. JS chính 977.159 → 977.504 byte (+345). Hai thay đổi chỉ có DOM và chữ: không thêm draw call, tam giác hay texture ở tier 0/1/2. Không sinh ảnh astra-local để thay bằng chứng nghiệm thu.
- Chromium `158.0.8127.18` headless, Windows, ANGLE D3D11 RTX 3060. Mỗi lần chỉ một trình duyệt. Dùng Vite `preview()` tại `http://127.0.0.1:<port>/?debug=perf` cho ma trận và cửa. Dùng chính dist qua HTTPS loopback với Brotli, `server/room.mjs`, phòng tạm và `?debug=qa` cho chơi chung, SW và 3G. Không lưu liên kết mời. Không thay cấu hình thật, không đặt tọa độ nhân vật.
- Mở 174 ảnh trong `lanes/review/` qua ba bảng thu nhỏ. Xem lớn [mốc VRoid](../review/r50-vroid-ingame.jpg), [màu](../review/r51-w4-color.jpg), [ánh sáng](../review/r52-w5-shading.jpg), [W6 Em](../review/r53-w6-her.jpg), [W6 Anh](../review/r53-w6-him.jpg). So với ảnh hạ cánh, tủ đồ, cận mặt sau khi tải lại ở dưới. Không chấm tư thế thuộc W7.

## Lỗi theo ưu tiên

### V26 P2 | Còn mở | W, PF và điều phối | 844×390, DPR 2

[Phong bì, thư sớm và nhân vật khoanh đỏ](shots/r11/slow.webp) | [Trace tải lạnh](r11/slow.json). Mở liên kết HTTPS trong context mới, bỏ HTTP cache, CDP 400 ms, 50.000 B/s mỗi chiều, mở ngay phong bì, chọn Để sau, Dạo làng. Giữ giới hạn tới hơn 96 giây sau scene-ready.

- Mốc lấy mẫu: phong bì 13,308 s, thư sớm 14,708 s, scene-ready 28,098 s với 19/19 mô-đun, đã đi bộ ở 36,388 s. Không dùng thời điểm chụp làm thời điểm vẽ đầu tiên. Đến 124,107 s vẫn là mẫu dự phòng, không có xương `J_Bip_C_Head`. Sau đó đi thêm 1,04 m. Cả hai GET `her.vrm` và `him.vrm` ghi `net::ERR_ABORTED`. Đây là lỗi chất lượng cận cảnh, không phải kẹt tải.
- Nghi `src/character/index.ts:52` hủy yêu cầu sau 90 s với plaza pack. Tại `:60` và `:64` không gắn mẫu mới khi request đã bị hủy. Hai VRM tổng 2.913.376 byte, còn tranh băng thông với cảnh. Đề nghị W/PF ưu tiên tải đúng mẫu và thử lại khi mạng tốt lên, kiểm cả hai vai trước khi xác nhận chất lượng 3G. Điều phối tải không phải sửa UI dưới 30 dòng.

### V27 P2 | Đã sửa, V | Desktop 1366×768

[Trước và sau, hàng cuối đối chứng 844×390](shots/r11/recovery.webp) | [Trace desktop](r11/1366.json). Từ Chào mừng trở lại vào làng, gọi `WEBGL_lose_context`. Trước sửa chỉ còn HUD và tên lơ lửng trên màn xanh. `src/mobile/index.ts:17` trả về sớm ở desktop. Nay chỉ tạo hộp phục hồi khi mất context, tái dùng nhánh recovery có sẵn, hủy hộp và timer khi khôi phục. Không bật xoay màn hình hay giới hạn tốc độ mobile trên desktop.

Kiểm mất 10,5 s trên desktop: hiện “Đang thắp lại đèn…”, có nút “Tải lại ở chế độ nhẹ” sau 8 s, đóng khi khôi phục. Mobile 844 mất 1,8 s. Hai máy nhận đủ lost → restored, sau đó có 63 và 41 draw call, còn đi, chạy và nhảy được. Không bấm nút tải lại vì bài này kiểm phục hồi **không reload**.

### V28 P3 | Đã sửa, V | 667×375

[Trước bên trái, sau bên phải](shots/r11/wardrobe.webp). Mở tủ đồ, chọn Trang phục. `src/wardrobe/panel.ts:95` lộ tên định dạng trong “Giữ trang phục VRM”. Thay bằng lời nhắc giữ kiểu áo, đổi màu, chọn cánh và phụ kiện. Kiểm text và ảnh sau build; không khôi phục nhầm bộ thẻ áo Blender. Không sửa rig, nguồn VRM hoặc hợp đồng đồng bộ.

## Kiểm tra hành trình

### Ma trận sau sửa

[Ảnh ngang](shots/r11/mobile.webp) | [Dọc và xoay](shots/r11/rotate.webp) | [Desktop](shots/r11/desktop.webp). Mỗi dòng là một browser context riêng. Mã số thử chỉ được gắn vào phản hồi config trong Playwright. Bỏ trống, nhập sai, nhập đúng, bấm phong bì, qua cây, đọc thư, Dạo làng. Tải lại giữa lượt chơi, thấy “Chào mừng trở lại”, ô mật mã trống và vẫn bắt buộc, nhập đúng để vào thẳng làng. Kiểm dạng sóng bằng AnalyserNode sau mixer, không phải nghe loa. Hai đỉnh là mẫu lần đầu / quay lại, không phải âm lượng cài đặt.

| Kích thước và trace | Ready ms đầu / lại | Đỉnh âm | Tier | Draw | Tam giác | FPS debug | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [667×375](r11/667.json) | 2974 / 2375 | 0,478 / 0,649 | 0 | 62 | 260523 | 27,8 | 40,1 |
| [844×390](r11/844.json) | 1847 / 2971 | 0,508 / 0,530 | 0 | 62 | 264133 | 27,7 | 55,6 |
| [932×430](r11/932.json) | 2162 / 2940 | 0,218 / 0,641 | 0 | 61 | 264131 | 29,5 | 40,2 |
| [390×844](r11/390.json) | 4048 / 2648 | 0,619 / 0,642 | 1 | 73 | 456298 | 60 | 59,9 |
| [1366×768](r11/1366.json) | 3528 / 3369 | 0,616 / 0,699 | 2 | 89 | 772085 | 70,2 | 12,1 |
| [1920×1080](r11/1920.json) | 2249 / 2945 | 0,252 / 0,709 | 2 | 90 | 779329 | 100 | 11,4 |

- Cảm ứng giả lập DPR 2, desktop chuột và bàn phím DPR 1. 390×844 mở và quay lại dọc, chuyển 844×390 để chơi, xoay dọc khi đang đi rồi trở lại ngang. 844×390 còn vào toàn màn hình. Perf lấy khi chơi ngang, một cửa sổ mẫu ngắn của HUD, không phải đo bền. Ba mẫu tier 0 có tiết kiệm pin, scale 0,8. Tốc độ D và Shift+D xấp xỉ 1,88 và 5,60 m/s, nhảy bằng chạm hoặc Space rồi chạm đất.

### Tám cửa sau sửa

[Ảnh từng hàng: ngưỡng cửa, bên trong, lối ra](shots/r11/rooms.webp) | [Điểm chạm, GLB và sự kiện](r11/doors.json). 667×375, điều khiển joystick theo camera, chạm đúng tâm nút cho cả 16 lượt vào/ra. Nhà, hiệu sách, xưởng đồ chơi, tiệm bánh, bếp bánh, áp mái, nhà mình, nhà thờ. Đủ tám GLB HTTP 200, đúng spawn, đúng từng cặp world:enter / world:exit. Sau mỗi lượt làng hiện lại, 356 collider như ban đầu, trong đó 12 của Santa khi chốt mốc.

### Hai người trên bản gốc theo brief

- [41 mốc và sự kiện](r11/journey.json). Hai context 667×375 trong cùng PID 56164, vai khác nhau, cả hai thấy xương VRM và WinterKnit. [Chat hai chiều](shots/r11/sync.webp). [Ông già Noel và xe](shots/r11/santa.webp): ba lượt thoại, nhận quà, lời mời lên xe, chọn Lên xe ở máy kia, thấy cùng chuyến tại 8/31/58 s, hạ cánh sau 76,144 s thời gian game. Cả hai socket có lưu lượng hai chiều, không đóng trước lúc thử offline.
- [Khăn, màu, cánh và lượn](shots/r11/flight.webp). Đỏ lựu, Lam ngọc, Băng ngọc. Giữ nhảy qua 3 m, máy kia nhận độ cao trên 2 m, thả phím, đo vận tốc dọc âm, về y = 0. [Kỷ niệm](shots/r11/memories.webp): bấm vào vật thể ở áp mái, chợ và cây; giải mã đúng m6, m3, m1, phim v1.mp4 720×720 tăng 9 → 35 khung, 0,1626 → 1,0224 s. Không suy ra đã mở cả 6 tệp.
- [Chợ](r11/market.json), PID 20016. Cùng nhặt 5, luân phiên treo 5, tải lại lúc 2/5 và 5/5, hai phía giữ các vị trí đã treo và mỗi người đúng một phần thưởng market-starlight. Trao quà thành công. Ảnh 2/5, chiến thắng và quà ở [bảng đồng bộ](shots/r11/sync.webp).
- [Kết và offline](shots/r11/offline.webp). Đủ 6 sao, ở lại làng rồi đóng tab, chuyển context offline và mở lại cùng URL. SW /sw.js, 308 mục cache, 152 phản hồi qua SW gồm điều hướng và cấu hình. navigator.onLine false, truy vấn ngoài cache thất bại, thấy 6 kỷ niệm trong config, 6 sao, đi thêm 1,68 m, giữ màu áo tới bình minh. Không phải thử lần đầu ngoại tuyến.

## Lưu ý cho điều phối

- **PF / điều phối, cảnh báo kỹ thuật chưa thấy nhòe hay mất hình sau restore.** Tại 1366×768 phát lại V27, [log](r11/1366.json) ghi 15 lần `INVALID_OPERATION: delete: object does not belong to this context`; lần trước sửa cũng có 14. [Ảnh đã đánh dấu ở V27](shots/r11/recovery.webp) cho thấy nơi mất cảnh, không phải ảnh console. Đối chiếu quản lý tài nguyên cũ khi khôi phục ở `src/main.ts:129` và `src/mobile/session.ts:110`. Không thay vòng đời renderer trong bản vá giao diện. Còn cảnh báo THREE.Clock và glGetProgramiv đã có ở V10, chưa chứng minh nguyên nhân hoặc ảnh hưởng trực quan.
- Không tính lượt hụt test vào số liệu: V10 bấm thẻ áo Blender mà VRM không có. Lộ trình phím cố định chạy lệch cửa 03 khi camera xoay, đã chuyển sang joystick tính theo góc thật. Ở cửa 01 từng thấy số collider tăng 344 → 356: Santa nạp khi đi bộ (`src/santa/index.ts:44`, `src/santa/visit.ts:97`). Không suy luận rò bộ nhớ. Đổi từ chờ số lượng cố định sang đợi đúng tag santa trước khi chốt mốc ngoài nhà. Camera nghỉ có thể quay 180° sau 8 giây (`src/character/camera.ts:155`); kiểm quãng đường XZ thay vì bắt phím D luôn tăng X. Không nới điều kiện tốc độ, khớp cửa hay đồng bộ.
- Vite preview không thử máy chủ mời. Chơi đôi và offline kiểm cùng bản gốc qua HTTPS, không chạy lại toàn bộ đôi sau hai sửa UI; kiểm lại trực tiếp tủ đồ và WebGL ở bản sửa. Không thử VPS, Safari, thiết bị thật, hạn ngạch cache hoặc pin thật. Gói kiểm chứng lưu log, ảnh ghép từ ảnh chụp, không lưu cookie hay URL mời.

## Chạy lại và đầu ra

Node 24.18.0. Không cài dependency. Worktree thiếu sharp và @gltf-transform nên trỏ tới module sẵn có của checkout chính như V10. Playwright dùng bản có sẵn qua NODE_PATH. Chạy tuần tự; dùng mã nguồn tương ứng với từng phần ở đầu báo cáo nếu muốn so sánh hai lần build.

~~~powershell
$modules=(Resolve-Path '../../christmas-tree/node_modules').Path
$env:NODE_PATH=$modules+';'+$env:NODE_PATH
$hook='import {registerHooks} from "node:module";import {pathToFileURL} from "node:url";registerHooks({resolve(id,ctx,next){return next(id,id==="sharp"||id.startsWith("@gltf-transform/")?{...ctx,parentURL:pathToFileURL(process.env.NODE_PATH.split(";")[0]+"/../package.json").href}:ctx)}})'
$env:NODE_OPTIONS='--import=data:text/javascript,'+[uri]::EscapeDataString($hook)
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
$env:QA_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
npm run typecheck
npm run check:dau
Get-ChildItem tests/e2e/*.mjs | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }
$files=git ls-files '*.test.mjs'
node --test $files
npx vite build
node deploy/prepare.mjs
$env:VERIFY_DIST='1'
node deploy/local.mjs
node tests/e2e/round7.mjs r11-market
node tests/e2e/round7.mjs r11-journey
node tests/e2e/round11.mjs r11-667 r11-844 r11-932 r11-390 r11-1366 r11-1920
node tests/e2e/round11.mjs r11-doors
node tests/e2e/slow11.mjs r11-slow
node tests/e2e/check-r11.mjs --pack
node tests/e2e/check-r11.mjs
~~~

`node tests/e2e/check-r11.mjs` đọc lại bằng chứng đã commit, không cần Chromium. `node tests/e2e/shots-r11.mjs` ghép ảnh ở `assets-src/V-qa/r11/`, cần giữ `before-lost.jpg` và `before-outfit.jpg` từ lượt trước sửa (bản sao r11-1366-lost.jpg và outfit.jpg). Không dùng ảnh sau sửa để thay các ảnh trước.

Đuôi thực, các cổng sau sửa trả mã 0:

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
check-dau: 0 hits
ℹ tests 480
ℹ suites 0
ℹ pass 480
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13397.8879
dist/assets/index-CJL09DQ8.js                   977.50 kB │ gzip: 372.49 kB
✓ built in 685ms
sw cbc551e1d3edb9ae3b6f: index.html + 307 resources
316 files, 39 pairs | bytes: original=43732038 gzip=938156 br=874219 disk=45544413
OK / /index.html /sw.js 200 no-cache, release cbc551e1d3edb9ae3b6f
OK /gift/config.json private, no-cache: anonymous 403, invited 200 JSON
OK missing GLB/WebP and internal URLs 404, /noel HTML 200 JSON 404
Checked 29 E2E scripts
8 rooms, 2 contexts, 41 online checkpoints, 6 stars, 152 SW responses
5 baubles, 2 rejoins, 3G envelope/village samples (ms) 13308 36388
~~~

Vite còn cảnh báo JS chính vượt 900 kB. Các dòng build đã bỏ mã màu terminal.
