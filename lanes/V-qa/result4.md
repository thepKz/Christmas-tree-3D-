# V-qa | Vòng 4 | 17/12/2026

**Chưa nên phát hành bản đã kiểm.** [Vòng 4 trong ISSUES](ISSUES.md#vòng-4): 11/12 lỗi cũ đạt ở các góc và điều kiện đã đo. **V11 vẫn chặn 8/8 lối vào trên cảm ứng**. Hai lỗi mới: mất chữ viết tay khi chỉ còn cache worker (V13) và tên người lơ lửng trong phòng (V14).

## Đã làm

- Nhánh `lane/v-qa`, mã sản phẩm `5fd9fbbb90180938f60ba76fd860fcfcb3a83d56`, trùng main khi bắt đầu, sau `a63b2b7\. Không sửa mã sản phẩm theo `lanes/V-qa/BRIEF.md:1\. Không thêm gói, không thêm texture hoặc ảnh sinh vào bằng chứng. Chênh lệch bundle do QA: **0 byte**.
- `tests/e2e/doors.mjs:4` và `:111`: đến cả tám nhà bằng nút về gốc, Shift và WASD. Không đặt tọa độ cho tuyến cửa. Kéo dọc 24 px rồi trả lại để giữ hướng, thay vì 1 px bị hiểu là chạm mở ảnh khi đi qua cây. Chỉnh lối đi 02 quanh tường thấp. Đo tâm nút, hai điểm bên, phím thay thế, tệp, mốc spawn, sự kiện, tuyết và va chạm. [Dữ liệu gốc của 16 ca](r4/flows.json), [17 số đo](r4/perf.json), [log](r4/console.log).
- `tests/e2e/network.mjs:178`, `:252` và `:320`: kiểm lời chào khi tải lại, lần vào thẳng, vị trí, âm thanh, tủ đồ, nhận quà, chat, cửa và tua video khi mất mạng. `tests/e2e/harness.mjs:6` tách dữ liệu r4; thêm tín hiệu Santa. `tests/e2e/evidence.mjs:4` chỉ gộp lượt hoàn tất. `tests/e2e/check.mjs:52` kiểm hai danh sách phòng theo đúng thứ tự, tách kiểm đủ dữ liệu khỏi điều kiện phát hành.

## Việc cần xử lý trước tiên

**V11:** [ảnh hai hướng 01](shots/r4/porch.webp), [tám lối vào](shots/r4/doors.webp), [lối ra](shots/r4/exits.webp). Chạm tâm thực sự mở vòng tương tác thay vì nhà. Trên bản gốc, 667×375 có mạng và 844×390 offline đều phải dùng E ở 8/8 cửa. Cả 16 lần ra đều dùng chạm. Không coi việc vào được bằng E là đã sửa.

**Thử nghiệm cách sửa, không trộn vào kết quả chính:** [ảnh trước và sau](shots/r4/control.webp), [hai lượt riêng](r4/offset.json). `tests/e2e/door-control.mjs:6` chạm tâm 01 trên bản gốc, kiểm vòng mở, đóng lại rồi mới chèn quy tắc dịch lối vào sang trái 72 px **chỉ trong trang thử**. Hai hình chữ nhật cách nhau 18 px. 667×375 và 844×390 đều qua 8 vào + 8 ra bằng chạm, tổng 32/32. Điều hướng giữa nhà vẫn bằng phím. Không sửa CSS sản phẩm. Bài đối chứng này chủ ý đòi tái hiện lỗi trước, không dùng làm điều kiện phát hành sau khi nhóm Q/M sửa.

## Trải nghiệm và chi phí dựng hình

Chromium 158.0.8127.18 headless, Playwright 1.65.2, ANGLE D3D11, RTX 3060. Các mẫu trong bảng có cảm ứng, kể cả 1366 và 1920. Số liệu là JSON từ bảng `?debug=perf\. Dọc xoay thành 844×390 trước khi chơi. Thời gian sẵn sàng tính từ điều hướng tới `scene-ready\. Mẫu lúc yêu cầu xoay và tier 0 không dùng để chấm trần tier 1/2.

| Cỡ đầu | Tier | Sẵn sàng (ms) | Ngắm cây: calls / tris / fps | Dạo làng: calls / tris / fps |
|---|---:|---:|---:|---:|
| 844×390 | 1 | 4.189 | 61 / 362.574 / 44,7 | 80 / 443.366 / 29,6 |
| 915×412 | 1 | 2.400 | 61 / 365.658 / 60 | 79 / 441.208 / 46,2 |
| 667×375 | 1 | 2.773 | 61 / 357.778 / 59,5 | 79 / 439.056 / 51,5 |
| 390×844 | 1 | 7.878 | 61 / 364.054 / 59,4 | 78 / 441.212 / 55 |
| 1366×768 | 2 | 4.376 | 71 / 654.171 / 81 | 88 / 752.975 / 99,9 |
| 1920×1080 | 2 | 2.481 | 71 / 654.175 / 100 | 89 / 752.975 / 100 |

[Bảng ảnh và số đo](shots/r4/budget.webp). 12/12 trong bảng và 2/2 ở ca cửa đạt trần V02, không có nghĩa đạt 60 fps liên tục. Ca cửa 667×375: 61 / 357.778 và 78 / 439.060. Từ chạm phong bì đến reveal 19 ms, hộp toàn màn hình 4.442 ms, Dạo làng nhận chạm sau Để sau ở 4.596 ms. Ca mật mã tier 0: 64 / 228.987 và 77 / 283.593.

[Câu chuyện](shots/r4/story.webp): 6/6 cỡ qua tắt/bật âm, phong bì, chạm ảnh 3D, đủ 36 lượt xem gồm 6 lượt video, đi, chạy, nhảy, kéo, chụm, mũi tên về cây, đọc thư, ước, kết và phát lại. 915×412 vào toàn màn hình. [Mặt tiền và phóng gần](shots/r4/return.webp): khoảng cách ngang 16,84 → 6,46 m. Thấy ảnh treo, châu, ruy băng, khung gỗ và ban công. Dây đèn có điểm chói khi chồng nhau.

[Phục hồi](shots/r4/recovery.webp): mật mã trống, sai, đúng và khóa lại khi tải giữa lúc đi. Fixture chỉ trong phiên thử. Sau xoay, đóng băng, mất và khôi phục WebGL: thời gian cảnh 17,14 → 25,85 s, 78 → 79 calls, nhảy lại được. Thẻ nền Puppeteer giữ cùng khung 1362 từ 16.655 đến 19.246 ms. Desktop riêng không cảm ứng qua chuột, E, đổi cỡ, Shift+D, Space, Escape và đóng thư.

## Tải lại và mất mạng

[Ba lần vào](shots/r4/welcome.webp), P4 844×390. Mở lần đầu, đổi sang Anh, tắt âm, đi sang phải tới x=2,110864 z=7. Tải lại có mạng, chạm Vào làng; tải lại khi mất mạng rồi chạm lần nữa. Cả hai có `story:direct` một lần, giữ vai, âm và vị trí sai lệch dưới 0,001 m. Thời gian sẵn sàng 3.075 / 1.952 / 2.044 ms.

- Worker `8f7d774fe6406d596fd9`, 228 mục gồm 51 GLB, không có socket. Tắt cache HTTP qua CDP, đặt context offline và mô phỏng Network offline. Kiểm lại sau tải bằng phản hồi điều hướng từ worker, `navigator.onLine=false` và GET ngoài phạm vi worker trả `net::ERR_INTERNET_DISCONNECTED\. Ở thử sơ bộ chỉ đặt context offline, cờ trình duyệt vẫn true nên đã bổ sung đối chứng mạng thật này.
- [Hai bộ đồ và Santa](shots/r4/santa.webp): chạm Mặc ngay rồi mở lại kiểm trạng thái chọn Tuyết Tinh cho Anh, Đêm Sao cho Công Túa, mỗi tủ giải mã 4 ảnh. Đến x=-3,55 z=4,34, thấy mô hình quà, ghi đúng một tín hiệu Santa. Có góc bạn đồng hành đứng giữa máy và quà. Chat cục bộ khi offline không phải chuyển tin qua mạng.
- [Hai tab độc lập](shots/r4/social.webp): server phòng cục bộ, hai nhân vật, vẫy tay, ôm có đồng ý, trả điều khiển, chat hai chiều, giữ gửi lời nhanh, Enter khi mô phỏng bàn phím, từ chối ngồi và đổi chiều cao 430 → 431 → 375. Chỉ ca gợi ý ghế dùng tọa độ thử có sẵn của Q. Không chấm V03 bằng bản control.
- [3G](shots/r4/slow.webp): thư đã hiện trước khi bỏ giới hạn và khớp nội dung cấu hình. [Biểu tượng và video](shots/r4/offline.webp): hai DPR nhận đúng signs, tua tới 3,6 s, đo sau tua 3,615 và 3,6198 s ở DPR 2 và 1. Ca DPR 1 dùng context riêng, ngắt mạng sau lần mở đầu, giữ cache HTTP.

### Đối chiếu tám nội thất

[667×375](shots/r4/rooms.webp) | [844×390 offline](shots/r4/offline-rooms.webp). Mỗi lượt một mục tài nguyên GLB, 200, cùng số byte trên hai bản, đúng cặp sự kiện theo ID. Thời gian dưới đây của tài nguyên, không tính rèm hay giải mã.

| Nhà | Nút | Byte | Collider | ms có mạng / offline |
|---|---|---:|---:|---:|
| 01 | Vào nhà | 888.176 | 13 | 5 / 2 |
| 02 | Vào hiệu sách | 651.040 | 17 | 9 / 2 |
| 03 | Vào xưởng đồ chơi | 520.868 | 11 | 4 / 2 |
| 04 | Vào tiệm bánh | 1.023.152 | 14 | 9 / 5 |
| 05 | Vào bếp bánh | 637.492 | 10 | 16 / 2 |
| 06 | Vào phòng áp mái | 500.036 | 11 | 5 / 2 |
| 07 | Vào nhà mình | 881.104 | 13 | 9 / 2 |
| 08 | Vào nhà thờ | 666.552 | 22 | 6 / 2 |

## Kiểm tra và chạy lại

Node 24.18.0. Playwright, Puppeteer và ws đã có trên máy; dùng sharp từ công cụ W qua NODE_PATH chỉ đọc. Vite 5190 đã chạy trong đúng worktree (PID 43188). Lệnh thử khởi động 5290 báo khóa Vite nên dùng lại 5190, không dừng dịch vụ khác. Nếu chưa chạy thì mở `npm run dev -- --port 5190 --strictPort` trước. Chạy từ gốc với mã sản phẩm đúng SHA trên, để trống 5191. Với offline đủ phòng phải đóng dấu sau build như hướng dẫn triển khai, không triển khai ra ngoài.

~~~powershell
$env:NODE_PATH=(Resolve-Path '../W-vrm/tools/vrm/node_modules').Path
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
$env:QA_PORT='5190'
Get-ChildItem tests/e2e/*.mjs | ForEach-Object { node --check $_.FullName }
npm run typecheck
$suite=@(git ls-tree -r --name-only HEAD | Where-Object { $_ -match '\.test\.mjs$' })
node --test $suite
npx vite build
node deploy/stamp-sw.mjs
node tests/e2e/gift.mjs
node tests/e2e/resilience.mjs
node tests/e2e/background.mjs
node tests/e2e/doors.mjs
node tests/e2e/network.mjs social
node tests/e2e/network.mjs slow
node tests/e2e/network.mjs control
node tests/e2e/network.mjs offline
node tests/e2e/network.mjs offline1x
node tests/e2e/evidence.mjs
node tests/e2e/check.mjs
node tests/e2e/check.mjs --gate
node tests/e2e/door-control.mjs
~~~

Hai lệnh check đọc được bằng chứng đã commit, không cần trình duyệt. Chỉ chạy evidence sau khi đủ JSON thô tại `assets-src/V-qa/r4/\. Các lượt offset độc lập không vào flows; offset.json trích khung nút và thao tác từ hai tệp offset-667 và offset-844. Đuôi đầu ra thật của lần kiểm cuối:

~~~text
9/9 node --check
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck: 0
suite: 0
ℹ tests 151
ℹ suites 0
ℹ pass 151
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 22480.7804
build: 0
dist/assets/index--T7VRar1.js                   737.16 kB │ gzip: 283.65 kB
✓ built in 3.90s
sw 8f7d774fe6406d596fd9: index.html + 227 resources
16 runs, 17 reports, 33 unique console/network messages
check: 0
gate: 1
Evidence OK: 16 runs, 6 viewports, 17 perf samples, 16 room visits
V11 offline interior_08 entryButton covered by Cùng nhau, gợi ý: Ôm nhau (E (occluded))
V13 offline welcome script missing
~~~

**Kiểm đủ bằng chứng trả 0; điều kiện phát hành trả 1** với 16 dòng V11 và một V13. V14 do xem ảnh, không tự động. Không có pageerror. Còn cảnh báo THREE.Clock, WebGL glGetProgramiv, request bị hủy, lỗi phông và 503 hai VRM tùy chọn không có trong bản dựng. Hai nhân vật Blender vẫn hiện. Dòng worker bị chặn của ca 3G và mất WebGL là phép thử chủ động.

## Ảnh đã xem và giới hạn

Đã mở 60 ảnh gốc ở `lanes/review/` qua các bảng đối chiếu, gồm r5-tier1-houses, r7-santa, r8-wardrobe, r9-q7-wheel, r10-k7-compare, r11-l5-rooms, r12-first-visit, r12-names, r12-welcome-back và các ảnh issue. Đã xem 16 bảng WebP vòng này, bao gồm [nhãn nổi tại 02 và 04](shots/r4/names.webp). Chú thích và khoanh đỏ chỉ ở bằng chứng QA. Không kiểm mọi góc, điện thoại vật lý, bàn phím hệ điều hành, âm thanh mic hay VPS. Main đã đi tới `1ffbe81` khi đối chiếu cuối, không gán kết quả này cho HUD U3, Santa Y3 hay áp mái F3 ghép sau bản thử.

## Requests to coordinator

1. Q và M kiểm lại V11 trước khi phát hành trên HUD mới, lấy thử nghiệm 72 px làm đối chứng. Không dùng E thay việc kiểm chạm.
2. P và O xác nhận đường phân phối font offline, G và M xử lý nhãn khi người đã khuất. Kiểm lại [V13 và V14](ISSUES.md#vòng-4) bằng ảnh cùng góc sau ghép.
