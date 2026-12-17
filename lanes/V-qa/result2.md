# Lane V-qa | Vòng 2 | 17/12/2026

**Hoàn tất kiểm tra trong phạm vi V. Chưa nên phát hành.** [10 lỗi có ảnh](ISSUES.md): 2 p1, 6 p2, 2 p3. Ưu tiên nút quay về bằng cảm ứng và ngân sách khung hình. Bản mặc định chưa cho hai người trò chuyện trong lượt kiểm. Không sửa mã sản phẩm theo `lanes/V-qa/BRIEF.md:1`.

## Đã làm

- Nền `c598fa9`, nhánh `lane/v-qa`. Không có `lanes/V-qa/result.md` trong cây làm việc hay lịch sử nhánh. Dùng lại 14 lượt hoàn tất từ `assets-src/V-qa`, không chạy lại ma trận vòng 1. Đã xem ảnh `lanes/review/`, so bản cũ và mới, gồm HUD, cửa nhà và mặt tiền tier 1.
- `tests/e2e/doors.mjs:4` và `:43`: chạy mới **667×375**. Dùng WASD + Shift qua các lối mở, kéo dọc ngắn để giữ hướng, không đặt tọa độ nhân vật bằng mã. Chạm biểu tượng đổi hai nhân vật, xác nhận có hai mesh `Face`, đo HUD, camera, mốc mở quà và các nhà trong khung. Mở cửa thật, đợi rèm, kiểm sự kiện, GLB, va chạm và quay lại. [Ảnh ba nhà](shots/doors.webp).
- `tests/e2e/harness.mjs:11`, `gift.mjs:103`, `resilience.mjs:4`, `background.mjs:7`, `network.mjs:13`: bàn giao script vòng trước. Mật mã và ảnh dọc chỉ gắn qua chặn request trong phiên thử. Giữ lại [ảnh dọc Christmas](shots/keepsake.webp) của lượt trước, không tạo thêm texture vì ảnh QA phải phản ánh cảnh thật.
- `tests/e2e/evidence.mjs:5` gộp 14 lượt cũ và 1 lượt mới thành [flows.json](flows.json), [perf.json](perf.json) và [console.log](console.log). `tests/e2e/check.mjs:7` kiểm tính đủ và nhất quán; `:43` phân biệt thu đủ dữ liệu với đạt yêu cầu sản phẩm. V01 đến V06 có kiểm tự động. V07 đến V10 cần xem ảnh hoặc đối chiếu console. [Ảnh các bước câu chuyện](shots/story.webp).

## Bằng chứng

### Lượt mới và kết quả ghi lại

Vite dev của chính worktree đã nghe `127.0.0.1:5190` với `--port 5190 --strictPort` (PID 43188 lúc kiểm). Node 24.18.0, Playwright 1.65.2, Chromium 158.0.8127.18 headless, ANGLE D3D11 trên RTX 3060. Không cài thêm gói. Đã dùng đường dẫn Chromium cục bộ vì trình duyệt mặc định của Playwright không có bản 1255.

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node tests/e2e/doors.mjs
```

```text
interior_07 last position [ -5.896039277219103, 0.14654730541478894, -17.12334140410363 ]
doors RECORDED switch him and her, interior_01 in and out (tap), interior_04 in and out (E), interior_07 in and out (tap), story restored after doors console groups: 14
```

`scene-ready`: 6.753 ms từ điều hướng. Tính riêng từ cú chạm phong bì: quan sát `reveal` ở 99 ms, hộp toàn màn hình ở 7.129 ms, có thể chạm Dạo làng ở 7.291 ms sau chọn bỏ qua. Một mẫu đạt mốc 8 giây, chưa đủ loại trừ báo cáo chậm trên máy bận. `Escape` mới đưa về câu chuyện sau khi chạm biểu tượng cây.

| Nhà | Điều khiển cửa | HTTP / byte | Collider trong nhà → ngoài | Sự kiện |
|---|---|---:|---:|---|
| 01 | Chạm | 200 / 888.176 | 13 → 338 | enter + exit đúng ID |
| 04, tiệm bánh | E | 200 / 1.023.152 | 14 → 338 | enter + exit đúng ID |
| 07, nhà mình | Chạm | 200 / 881.104 | 13 → 338 | enter + exit đúng ID |

Mỗi phòng có `mount=spawn`, bên ngoài ẩn trong lúc ở trong nhà, sau đó làng hiện lại và nhân vật vẫn đi bộ. Ở góc ngắm cây, 8/8 tâm nhà trong khung thuộc `/lod`. Ở góc đi bộ, `.gs-back` không có vùng chạm, `homeStillWalking=true`.

### Phạm vi vòng trước

- Sáu cấu hình có đủ 6 chỉ số ảnh/video khác nhau mỗi lượt, tổng cộng 36 mục mở được, video đã chạy ở cả sáu. Có đổi âm, phong bì, chạm ảnh 3D, đi, chạy, nhảy, kéo, pinch, thư, ước, kết và xem lại. 915×412 vào toàn màn hình. 390×844 hiện yêu cầu xoay, sau đó kiểm câu chuyện tại 844×390. Hai màn hình lớn trong ma trận cũng bật cảm ứng; `desktop` riêng kiểm chuột và phím, thu 1366×768 về 1024×640.
- `passcode`: rỗng, sai, đúng, mở và đóng thư lúc đang đi, tải lại khi đang đi yêu cầu nhập lại. `lifecycle`: xoay khi đi, đóng băng/khôi phục, mất và phục hồi WebGL rồi nhảy, 114 calls sau phục hồi. Chuyển tab Playwright chưa tạo được `hidden`; lượt Puppeteer riêng ghi `hidden` và `visible` cách 2.686 ms tại cùng frame 6392 rồi tiếp tục chạy và nhảy.
- `social` nhận vẫy tay và ôm, không có nút chat. Chỉ `control` dùng plugin thử trong thư mục bỏ qua bởi Git mới nhận tin hai chiều ở R1. R2 kiểm tĩnh 11 tệp JS của build mặc định: có `village-door` và `Về ngắm cây`, không thấy `qs-log`, `qs-history` hay nhãn chat. Không tuyên bố đã kiểm lại chat trực tiếp trên build R2.
- `slow` ghi lỗi đọc nhanh, sau đó phục hồi. `offline` nhận tài liệu từ SW và vẫn phát video, nhưng mất nhà GLB. Không có `pageerror` trong 15 lượt đã tổng hợp. 69 nhóm thông báo bao gồm cảnh báo, request bị hủy và mất mạng có chủ ý, không phải 69 lỗi độc lập.

### Hiệu năng toàn khung

Mỗi ô là **calls / tam giác / fps / GPU ms** lấy từ JSON của `?debug=perf`. Không cộng dồn các lượt. Cột `p95`, khựng trên 50 ms, DPR, scale và số texture ở [perf.json](perf.json).

| Nguồn và viewport | Tier | Ngắm cây | Dạo làng |
|---|---:|---|---|
| R2 667×375 | 1 | 115 / 582144 / 93.9 / 6.65 | 125 / 642996 / 62.8 / 7.41 |
| R1 844×390 | 1 | 114 / 582138 / 100 / 5.25 | 114 / 626639 / 100 / 4.25 |
| R1 915×412 | 1 | 114 / 580822 / 82.1 / 2.29 | 113 / 626631 / 49.7 / 1.90 |
| R1 667×375 | 1 | 114 / 582138 / 100 / 5.94 | 113 / 626427 / 86.6 / 3.72 |
| R1 390×844, sau xoay 844×390 | 1 | 114 / 582138 / 91 / 5.13 | 113 / 626643 / 96.9 / 4.91 |
| R1 1366×768 | 2 | 127 / 1179904 / 100 / 5.97 | 125 / 1177345 / 100 / 6.89 |
| R1 1920×1080 | 2 | 127 / 1179904 / 95.7 / 9.25 | 125 / 1177341 / 60.6 / 7.40 |
| R1 667×375 ép tier 0 | 0 | 110 / 286659 / 80.2 / 0.75 | 106 / 294870 / 90.2 / 1.55 |

Mẫu còn lại là màn yêu cầu xoay 390×844, tier 1: 105 / 567284 / 100 / 6.87. R2 lúc đi bộ có p95 12,3 ms nhưng `worst` tích lũy 822,9 ms. Không quy lần khựng này cho một module. Phần V không tham gia render, không thêm draw call hay tam giác và không có tệp nào vào bundle web (delta từ QA: 0 byte); 13 WebP chỉ để kiểm và báo cáo, ngoài `public/`.

### Lệnh và đuôi kết quả thực tế

Tất cả 8 tệp `tests/e2e/*.mjs` qua `node --check`. Dùng `node tests/e2e/check.mjs` để kiểm trực tiếp dữ liệu đã commit, không cần trình duyệt hay thư mục tạm. `--gate` trả 1 nếu còn lỗi tự động, không phải lỗi thu thập dữ liệu.

```text
> node tests/e2e/evidence.mjs
15 runs, 17 reports, 69 unique console/network messages
> node tests/e2e/check.mjs --gate
Evidence OK: 15 runs, 6 viewports, 17 perf samples, 3 interiors
V01 touch return: 6/6 in matrix, latest back rects=0
V02 over budget: 15/15 tier 1/2 samples
V03 chat: default buttons=0,0, control=1,1
V04 quick letter unavailable on 3G
V05 house instances: 9 online, 0 offline
V06 only proxies: 8 projected house centers
gate exit: 1
```

```text
npm run typecheck

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit: 0
npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CymT9wL0.js                   623.92 kB │ gzip: 242.25 kB

✓ built in 385ms
build exit: 0
```

## Chạy lại sau tích hợp

Chạy từ gốc repo. Cần các dependency hiện có, `ws` cho `server/room.mjs`, Playwright, Puppeteer (lượt nền) và Chromium. Dùng bản cài QA ngoài repo, không chạy `npm ci` trên `node_modules` dùng chung. Khởi động `npm run dev -- --port 5190 --strictPort` ở terminal riêng nếu chưa có. Cổng 5191 phải trống. Đặt `QA_CHROME` như trên hoặc dùng Chromium tương thích có sẵn. Không chạy song song các trình duyệt.

```powershell
node tests/e2e/gift.mjs
node tests/e2e/resilience.mjs
node tests/e2e/background.mjs
node tests/e2e/doors.mjs
npx vite build
node tests/e2e/network.mjs
node tests/e2e/network.mjs control
node tests/e2e/evidence.mjs
node tests/e2e/check.mjs --gate
```

Để kiểm một ca: `node tests/e2e/gift.mjs 667x375`, `node tests/e2e/resilience.mjs lifecycle` hoặc `node tests/e2e/network.mjs offline`. `network.mjs:130` chỉ tạo bản đối chứng khi truyền `control`. Phòng thử và proxy được tạo cục bộ. Dùng thư mục `assets-src/V-qa/` của đúng đợt khi tổng hợp 15 JSON thô. Ảnh khoanh trong báo cáo được chú thích thủ công từ ảnh chụp, không tự cập nhật theo lần chạy sau.

## Chưa kiểm và rủi ro

- Không biết SHA chính xác của dữ liệu R1. Không dùng số R1 để tuyên bố hiệu năng hiện tại trên thiết bị thật. Không đo Safari/iOS, GPU điện thoại hay FPS 60 kéo dài. Chưa kiểm 3G, offline và hai người lại trên bản tích hợp mới theo yêu cầu không lặp lượt xong.
- Lần dò đường đầu đi thẳng vào tường quảng trường, hết thời gian trước nhà 04. Đã đổi lộ trình qua lối mở. Lượt dò có cảnh báo `GL_INVALID_VALUE: glGetProgramiv` và request hủy; không lặp lại trong lượt hoàn chỉnh, chưa kết luận nguyên nhân. Lượt hoàn chỉnh vẫn có `THREE.Clock` cũ và hẹn giờ GLB báo sai. V07 và V09 phụ thuộc góc camera.

## Đề nghị điều phối

Giao K/G giữ nút quay về độc lập với joystick, đo lại ngân sách cùng M trước khi tăng LOD, nối Q với O trong entry mặc định. Kiểm lại [V01 đến V10](ISSUES.md) sau khi ghép nhánh, đặc biệt góc máy cửa, tuyết trong phòng và trường hợp mất mạng. Không dùng kết quả typecheck hoặc build thay cho kiểm thử phát hành.
