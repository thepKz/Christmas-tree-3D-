# V-qa | Vòng 3 | 17/12/2026

**Chưa nên phát hành.** [Các lỗi xếp theo ưu tiên](ISSUES.md#vòng-3). Đơn vị kiểm là phiên bản được dựng từ Git, không phải sản phẩm đã triển khai.

## Đã làm

- Bắt đầu khi `lane/v-qa` trùng `main` ở `0a433db`. Trong lúc chạy, Q nối chat và X nối tủ đồ. Chốt lại ma trận trên bản trích `87edcf803018564d6830e0dd84259bf31244d6d7` để kiểm bản đã ghép, không dùng số đo của hai bản trong cùng một bảng. Giữ nguyên nhánh, không merge, không sửa mã sản phẩm theo `lanes/V-qa/BRIEF.md:1`.
- `tests/e2e/gift.mjs:103` và `harness.mjs:6`: cho phép cổng riêng, tách thư mục thô, mở phong bì khi còn dọc, đo màn yêu cầu xoay sau hộp toàn màn hình, kiểm tỉ lệ camera sau xoay. Gửi phím tới `window` chỉ để bật/tắt bảng đo khi dialog giữ bàn phím. Số do nút JSON của ứng dụng trả về, không dựng lại từ ảnh.
- `tests/e2e/doors.mjs:105`: kiểm tên truy cập của nút biểu tượng, góc nhìn ngược, nút thật tại tâm bằng `elementFromPoint`, thời gian tải và trạng thái tuyết khi đi qua cửa. Nếu nút bị che, ghi nhận rồi dùng **E** để kiểm tiếp, không ép click, không coi là qua cảm ứng. Tăng bộ đệm Resource Timing để không bỏ sót tệp tải cuối. Chụp thêm cảnh phóng gần sau khi trở lại.
- `tests/e2e/network.mjs`: phân biệt nhà chi tiết, nhà GLB giản lược và nhà dự phòng. Thực hiện tua khi ngoại tuyến, so từng đoạn thư 3G với cấu hình sau phục hồi, không đưa nội dung thư vào JSON. Thử nghiệm ban đầu cho thấy điều kiện chèn chat phụ thuộc hai tên hàm liền nhau đã lỗi thời. Bản đối chứng chỉ chèn khi thiếu điểm nối. Giữ phần `social` của Q trong phép kiểm bản ghép.
- `tests/e2e/evidence.mjs:4` và `check.mjs:4`: dữ liệu ở [r3/flows.json](r3/flows.json), [r3/perf.json](r3/perf.json), [r3/console.log](r3/console.log). Tách tính đủ của bằng chứng và tiêu chí phát hành. Không thay dữ liệu vòng 2. Delta bundle do thay đổi QA: **0 byte**, chỉ có test, báo cáo và ảnh ngoài `public`.

## Luồng và hiệu năng

Chromium 158.0.8127.18 headless, Playwright 1.65.2, ANGLE D3D11 trên RTX 3060. [Hành trình 667×375](shots/r3/story.webp) và [mở quà dọc](shots/r3/rotation.webp). Sáu cấu hình cảm ứng qua tắt/bật âm, mở phong bì, thắp sáng, chạm khung 3D, đủ 6 mục mỗi lượt (36 lượt xem, 6 lượt video), joystick, chạy, nhảy, kéo, chụm, chạm mũi tên về cây, thư, ước, kết và phát lại. 915×412 thực sự vào fullscreen; 390×844 xoay thành 844×390. 1366 và 1920 trong bảng vẫn có cảm ứng; ca `desktop` riêng không có cảm ứng.

| Cấu hình ban đầu | Tier | Sẵn sàng (ms) | Ngắm cây: calls / tris / fps | Dạo làng: calls / tris / fps |
|---|---:|---:|---:|---:|
| 844×390 | 1 | 4223 | 115 / 594.497 / 60 | 135 / 669.408 / 33,7 |
| 915×412 | 1 | 4542 | 115 / 594.753 / 58,7 | 135 / 670.324 / 58,5 |
| 667×375 | 1 | 3912 | 115 / 602.937 / 39,6 | 134 / 667.672 / 35,3 |
| 390×844 | 1 | 2751 | 115 / 594.773 / 46,2 | 134 / 669.408 / 55,8 |
| 1366×768 | 2 | 4498 | 126 / 1.048.952 / 45,2 | 144 / 1.129.379 / 89,4 |
| 1920×1080 | 2 | 2204 | 126 / 1.038.492 / 96,1 | 145 / 1.129.379 / 87,5 |

[Ảnh kèm thống kê](shots/r3/budget.webp). Thời gian tính từ điều hướng đến `scene-ready`, không phải từ cú chạm mở quà. Mẫu dọc khi có hướng dẫn xoay không phải gameplay. `passcode` ép tier 0, không áp trần tier 1. FPS là cửa sổ ngắn của `?debug=perf` trong phiên có chụp ảnh, không chứng minh 60 fps kéo dài trên điện thoại.

[Kiểm tra phục hồi](shots/r3/recovery.webp): mật mã trống, sai, đúng và khóa lại khi tải lại giữa lúc đi. Cấu hình và ảnh dọc chỉ thay qua chặn request trong phiên thử. Xoay khi đi, CDP freeze/resume, mất WebGL thật bằng extension rồi phục hồi: thời gian cảnh 21,03 → 27,70 s, 134 → 135 calls, nhân vật nhảy lại được. Chuột và bàn phím trên desktop: E, 1366×768 → 1024×640, Shift+D (x từ 0 lên 1,775), Space, Escape và đóng thư.

Puppeteer ghi `hidden` ở 27.533 ms và `visible` ở 30.098 ms, cùng khung 2552. Sau 2.565 ms trong nền vẫn đi và nhảy lại được. Ca mật mã ép tier 0: ngắm cây 108 calls / 331.295 tris / 29,7 fps, đi bộ 120 / 372.819 / 22,9. Ca cửa riêng ở 667×375: sau chạm phong bì 116 ms đến reveal, 4.583 ms đến lời mời toàn màn hình, 4.871 ms nút Dạo làng sẵn sàng nhận chạm sau khi chọn Để sau.

## Kết luận theo ưu tiên

- **p1 V11:** [Trên bản 87edcf8](shots/r3/door-hud.webp) nút Ôm nhau nhận chạm tại (610, 248) thay cho nút vào nhà. 01, 04 và 07 đều cần dùng E trong lượt thử. Giữ bằng chứng cả hai hướng nhìn tại 01, không thấy cây chắn khi quay lại. [Ba phòng](shots/r3/rooms.webp) nhận đúng tên, 13 / 14 / 13 collider bên trong, 350 trở lại ở ngoài. Không còn tuyết bay trong phòng. Cả ba tâm lối ra nhận đúng nút. 01 và 07 thoát bằng chạm, 04 dùng E. [Trở về](shots/r3/return.webp): về gốc khác với quay về câu chuyện. V01, V07, V08 và V09 đạt ở góc thử.
- **p1 V02:** 14/14 mẫu chơi tier 1 và 2 vượt cả hai giới hạn. Mặt tiền đã có ban công, cửa và dây đèn. V06 đạt tại góc thử. [Phóng gần cây](shots/r3/close.webp) sau khi về từ làng: khoảng cách ngang 16,84 → 6,46 m. Nhìn thấy ảnh treo, nơ, châu, dải ruy băng và chi tiết gỗ ở nhà sau cây. Ánh sáng mạnh nơi dây đèn giao nhau. Đây là kiểm tra tại các góc đã chụp, không chứng nhận mọi bề mặt.
- **p2 V05 và V12:** [Ngoại tuyến](shots/r3/offline.webp), 30 GLB trong cache nhưng từ 8 instance nhà GLB về 0; cùng lúc có 17 URL giao diện trả 503. Phân biệt lỗi HEAD của mô hình với GET của atlas. Vẫn tua được video. [3G](shots/r3/slow.webp) đọc được thư, không tái hiện V04 lần này. [Hai người](shots/r3/social.webp) qua V03 trên bản mặc định, chat hai chiều, ôm cần đồng ý, tin mới nhất ở trên bàn phím mô phỏng. Ca `control` cũng hoàn tất nhưng không phải căn cứ chấm V03.
- **p3 V10:** [Ba cảnh báo sau khi đã dựng phòng](shots/r3/timeout.webp). HTTP 200 và mốc spawn đúng, vậy mà cả ba bộ hẹn giờ đều in cảnh báo. Không đánh đồng mọi cảnh báo khác trong log là lỗi giả.

### Kiểm lại sau khi ghép M, T và Q7

Đo riêng hai ca `doors` và `social` trên `2849f3c790af7309702ecb99f0f614ef679ff62c`. [JSON riêng](r3/q7.json), không đưa vào 17 mẫu của bảng. [So sánh lối vào và lối ra](shots/r3/q7-doors.webp): thu gọn từ nhiều nút thành một hình tim chưa giải quyết V11. 3/3 tâm bị nút Cùng nhau chặn, 3/3 tâm lối ra đúng. V10 còn ở ba nhà. Ngắm cây 111 / 575.529 và đi bộ 131 / 651.371, vẫn vượt 80 / 450.000.

[Vòng hành động và chat](shots/r3/q7-social.webp): thử riêng ở quảng trường. 844×390 và 667×375 nhận đúng cả 3 tâm lúc đóng và 8 tâm lúc mở, không chồng khung. Chat hai chiều, ôm có đồng ý, gợi ý ở ghế, từ chối ngồi và phục hồi điều khiển đều qua. Đổi chiều cao 430 → 431 → 375 đổi đúng kiểu hiển thị. Phép thử của Q tại quảng trường không có nút cửa, vì thế không mâu thuẫn với V11 ở thềm nhà.

### Ảnh đã xem

Đã mở bộ 46 ảnh trong `lanes/review/` của nhánh và xem bổ sung R8–R10 từ Git. Các ảnh dùng làm mốc gồm `r5-tier1-houses-667.jpg`, `r6-intro-667.jpg`, `r6-dialog-667.jpg`, `r6-walk-jump-667.jpg`, `r7-santa-667.jpg`, `r8-social-arc-667.jpg`, `r8-wardrobe-667.jpg`, `r9-m-village-667.webp`, `r9-q7-wheel-667.jpg`, `r9-s-look.jpg`, `r9-t3-comparison.jpg`, `r10-k7-compare.jpg` và `r10-k7-front-667.jpg`. Khác biệt đáng chú ý: bảng R9 cho thấy vòng hành động khi đứng cạnh cây, không cho thấy điểm chạm trùng cửa tại nhà. R10 dùng so sánh mặt và tóc, không phải bằng chứng K7 đã tích hợp. Đã mở lại cả 14 bảng WebP đính kèm sau khi ghép từ ảnh chụp Chromium. Không dùng ảnh sinh hay sửa texture sản phẩm để minh họa lỗi.

## Chạy lại và đầu ra thực

Node 24.18.0. Dùng gói Playwright, Puppeteer, ws và Chromium có sẵn. Lần đầu chạy bộ test Node thiếu `sharp`. Dùng `sharp@0.35.6` đã có ở công cụ VRM của W qua `NODE_PATH`, chỉ đọc, không cài hay đổi dependency. Đầu ra kiểm lại ở gốc nhánh V:

```powershell
$env:NODE_PATH=(Resolve-Path '../W-vrm/tools/vrm/node_modules').Path
Get-ChildItem 'tests/e2e/*.mjs' | ForEach-Object { node --check $_.FullName }
npm run typecheck
$suite = @(git ls-tree -r --name-only HEAD | Where-Object { $_ -match '\.test\.mjs$' })
node --test $suite
npx vite build
```

```text
8/8 node --check
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

ℹ tests 109
ℹ suites 0
ℹ pass 109
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8741.2559
dist/assets/index-Dx48z-7r.js                   652.48 kB │ gzip: 251.48 kB

✓ built in 575ms
```

Trên các bản trích, lấy `$suite` từ cây Git gốc, thay `HEAD` bằng đúng SHA rồi mới chạy trong thư mục bản trích. Cả hai lần `npm run typecheck` trả 0. Bản 87 dùng `npx --offline vite build`, bản 284 chạy lại `npx vite build`:

```text
87edcf8
> tsc --noEmit
ℹ tests 121
ℹ pass 121
ℹ fail 0
ℹ duration_ms 7077.8647
dist/assets/index-BeW-tsVg.js                   705.65 kB │ gzip: 272.90 kB
✓ built in 561ms

2849f3c
> tsc --noEmit
ℹ tests 126
ℹ pass 126
ℹ fail 0
ℹ duration_ms 6766.9556
dist/assets/index-56iGltP7.js                   711.55 kB │ gzip: 274.71 kB
✓ built in 604ms
```

**Tái hiện trên bản tích hợp:** dùng đúng mã sản phẩm, bao gồm `src`, `public` và `server` tại SHA cần kiểm. Dùng kịch bản của V sau khi ghép phần `social` trong `network.mjs` từ Q ở chính SHA đó. Không chép đè phần của Q bằng bản cũ `0a433db`: chưa có chat mặc định. Các thay đổi của V ở tệp này chỉ thuộc phần từ `offline` trở xuống. Chạy Vite dev ở terminal riêng (`npm run dev -- --port 5290 --strictPort`), build trước khi kiểm mạng, giữ 5191 trống. Chạy tuần tự một trình duyệt, ở thư mục sạch của bản đang đo:

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$env:QA_PORT='5290'
node tests/e2e/gift.mjs
node tests/e2e/resilience.mjs
node tests/e2e/background.mjs
node tests/e2e/doors.mjs
node tests/e2e/network.mjs
node tests/e2e/network.mjs control
node tests/e2e/evidence.mjs
node tests/e2e/check.mjs
node tests/e2e/check.mjs --gate
```

Ca bổ sung 284 dùng Vite `createServer` cổng 5292, `QA_PORT=5292` và nạp `tests/e2e/doors.mjs` trước khi đóng server. Sau đó chạy build và `node tests/e2e/network.mjs social`. Cả hai ca trả 0. Trong khi hiệu chỉnh kịch bản, vị trí giới hạn tường 07 khiến bài thử chạy quá đích. Bài thử nay dừng khi nút hiện, vẫn kiểm đúng tên. Khi camera trùng vị trí nhân vật ở góc nhìn thứ nhất, dùng `getWorldDirection` thay vì trừ hai vị trí để tìm hướng đi ra. Không dịch chuyển nhân vật qua cửa bằng cách đặt tọa độ.

**Kiểm ngay dữ liệu đã lưu:** hai lệnh `check.mjs` không cần trình duyệt. Chỉ chạy `evidence.mjs` khi có đủ 15 JSON thô cùng phiên bản trong `assets-src/V-qa/r3/`. Bằng chứng đủ (exit 0); gate phát hành không đạt (exit 1). Dòng đầu dưới đây là kết quả tổng hợp, các dòng sau là đầu ra gate:

```text
15 runs, 17 reports, 92 unique console/network messages
Evidence OK: 15 runs, 6 viewports, 17 perf samples, 3 interiors
V02 over budget: 14/14 tier 1/2 samples
V05 GLB houses: 8 online, 0 offline
V10 timeout after load: interior_01
V11 interior_01 entryButton covered by Ôm nhau
V10 timeout after load: interior_04
V11 interior_04 entryButton covered by Ôm nhau
V10 timeout after load: interior_07
V11 interior_07 entryButton covered by Ôm nhau
V12 offline HUD signs missing
```

## Chưa kiểm và rủi ro

Không kiểm thiết bị thật, iOS, bàn phím hệ điều hành, chất lượng âm thanh mic hoặc triển khai ngoài máy. Không dùng số đo RTX để xác nhận hiệu năng điện thoại. Việc xoay/phục hồi và chơi tiếp không chứng minh phiên dài không rò bộ nhớ. Bản cập nhật âm thanh sau 2849f3c không nằm trong phạm vi đo. Bài kiểm tự động không thay cho xem bằng mắt V07 và V09.

## Requests to coordinator

1. Q và M xử lý ưu tiên cửa khi có bạn đồng hành. Kiểm chạm trực tiếp cả ba lối, không chấp nhận E là giải pháp cho cảm ứng. PF đo theo nhóm để đưa cả calls và tam giác về trần.
2. O cùng core xử lý HEAD trên cache ấm, O cùng U và R làm ấm atlas giao diện. Kiểm lần tải lại đầu tiên khi ngoại tuyến, cả DPR 1 và 2. Core dừng hẹn giờ khi đã tải xong, vẫn báo lỗi khi thật sự hết thời gian.
3. Giữ phần `social` mới của Q khi ghép test. Sau khi các nhóm sửa, chạy lại đủ 15 ca và `--gate`, xem lại ảnh cả ba cửa và mặt tiền trước khi phát hành.
