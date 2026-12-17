# Lane Y-santa, vòng 3: Ánh trăng đêm Noel

## Done

- `src/santa/encounter.ts:10`, `encounter.css` và `portrait.webp`: một nút “Gặp ông già Noel” khi tới gần (chạm, click hoặc G, không chiếm Enter của chat). Hộp thoại có chân dung, ba câu tiếng Việt, gọi `config.herName` bằng textContent. Có thể đóng bằng Escape hoặc nút Để sau rồi nói lại. Không tự nhận khi đứng chờ.
- `src/santa/visit.ts:63`: dời ông từ Z = 3,30 sang 4,67 m trên cùng xe đỗ ở (-7,05; 4,54), tránh bạn đồng hành che khuất khi đi chéo từ điểm xuất phát. Giữ 12 vật cản khi đỗ, dọn lúc rời đi.
- `src/santa/visit.ts:141`: hộp thật đi từ găng ông sang tay trái nhân vật, rồi xoay theo cung lên túi. Đưa tọa độ màn hình về không gian camera; sao trên HUD theo tâm hộp, không tốn thêm lượt vẽ WebGL. Tại 3,2 giây, cất một món “Ánh trăng đêm Noel”, phát sparkle và vẫy tay. Tại 5,2 giây, phát chuông và lên xe theo tuyến finale hiện có. Chuyến chia tay không tái xuất khi quay về điểm đỗ. Một lượt tính từ khi vào Đi bộ tới khi về chuyện. Finale vẫn chạy độc lập, kể cả khi bỏ qua Đi bộ.
- `src/santa/formation.ts:35` và `finish.ts:42`: chồng chuyển động đầu và cổ lên clip, hai cặp cọ mũi lệch pha, trả lại tư thế mixer sau khi ghi ma trận. Tai giật riêng theo phía và instance. Một mũi đỏ lên xuống theo nhịp. Cùng một InstancedMesh bốn con.
- `src/santa/index.ts:27` và `encounter.ts:79`: chưa có API chung cho túi và prompt tại `613e748`. Lưu món quà theo lượt trong `santa.userData.inventory` và báo `inventory:add`. Không ghi bộ nhớ lâu dài hay thay đổi dữ liệu người chơi khác.

## Evidence

Đã mở cả bộ ảnh review dạng bảng và phóng to `issue-santa-spot-pine.jpg`, `issue-santa-spot-terrain.jpg`, `r5-x-y.jpg`, `r7-santa-667.jpg`, `r7-y-k.jpg`. Ở lượt chụp đầu bạn đồng hành chắn mặt ông, túi trùng nút tủ đồ. Đã dời điểm đứng, chuyển đích túi sang 68% ngang, 26% dọc và kiểm hình chữ nhật cả túi lẫn dòng báo nhận với nút đang hiển thị.

### Ảnh đã xem

Đã mở và xem 32 ảnh của lượt đạt, gồm 28 ảnh trong game và bốn ảnh riêng đội xe. Đã soi riêng cảnh trao hộp 1366, hai cận cảnh tuần lộc và các khung 667. SHA-256 cả 32 file khớp bản lưu của lượt đạt. Ảnh hàng “Góc từ chỗ đứng” chỉ chứng minh tầm nhìn thực, không phải ảnh thấy trăng. Xem “Trăng cuối truyện” để thấy đội xe cắt ngang đĩa trăng.

| Cảnh | 667×375 cảm ứng, tier 1 | 1366×768, tier 2 |
| --- | --- | --- |
| Đường sao | [667](renders/r3/667-approach.jpg) | [1366](renders/r3/1366-approach.jpg) |
| Nút gặp | [667](renders/r3/667-prompt.jpg) | [1366](renders/r3/1366-prompt.jpg) |
| Thoại 1 | [667](renders/r3/667-talk1.jpg) | [1366](renders/r3/1366-talk1.jpg) |
| Thoại 2 | [667](renders/r3/667-talk2.jpg) | [1366](renders/r3/1366-talk2.jpg) |
| Thoại 3 | [667](renders/r3/667-talk3.jpg) | [1366](renders/r3/1366-talk3.jpg) |
| Trao quà | [667](renders/r3/667-give.jpg) | [1366](renders/r3/1366-give.jpg) |
| Bàn tay | [667](renders/r3/667-gift.jpg) | [1366](renders/r3/1366-gift.jpg) |
| Bay vào túi | [667](renders/r3/667-lift.jpg) | [1366](renders/r3/1366-lift.jpg) |
| Đã cất | [667](renders/r3/667-bag.jpg) | [1366](renders/r3/1366-bag.jpg) |
| Tạm biệt | [667](renders/r3/667-wave.jpg) | [1366](renders/r3/1366-wave.jpg) |
| Cất cánh | [667](renders/r3/667-takeoff.jpg) | [1366](renders/r3/1366-takeoff.jpg) |
| Vòng cây | [667](renders/r3/667-orbit.jpg) | [1366](renders/r3/1366-orbit.jpg) |
| Góc từ chỗ đứng | [667](renders/r3/667-moon.jpg) | [1366](renders/r3/1366-moon.jpg) |
| Trăng cuối truyện | [667](renders/r3/667-finale.jpg) | [1366](renders/r3/1366-finale.jpg) |
| Cọ mũi | [667](renders/r3/667-nuzzle.jpg) | [1366](renders/r3/1366-nuzzle.jpg) |
| Mũi đỏ | [667](renders/r3/667-nose.jpg) | [1366](renders/r3/1366-nose.jpg) |

Một Chromium headless dùng Playwright đã có, mỗi lượt một context, Vite preview bản dist tại 127.0.0.1:48927. `?debug&tier=N` chỉ đọc tình trạng game. Bấm Mở quà, Để sau nếu có, vào Đi bộ, giữ W+A rồi thả. Thử đóng và mở lại, dùng chạm hoặc G và Enter. Kéo camera bằng chuột, nhận, chờ xe rời làng, đọc thư và ước. Không dịch chuyển người chơi hoặc giả sự kiện tương tác. Riêng hai hàng cuối dùng camera sao chép, render riêng nhóm santa sau khi hạ cánh, không có hậu kỳ toàn cảnh. Không dùng ảnh đó thay cho ảnh gameplay.

~~~powershell
node --check lanes/Y-santa/walk.mjs
$env:CHROMIUM_PATH = "$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
node lanes/Y-santa/walk.mjs
~~~

Kết quả lượt chính, exit 0. Mốc Đi bộ tính từ lúc nhấn phím tới khi kiểm thấy nút, không phải thời gian tải. Khoảng cách tính từ tâm hộp đến joint bàn tay. Góc tính từ tâm đoàn xe so với hướng trăng lúc 13,7 giây, độc lập với việc mái nhà che tầm nhìn.

| Rộng | Đến nút | Tâm hộp tới tay | Lệch lúc chia tay | Lệch finale | Lỗi JS, HTTP ≥400, console.error |
| --- | ---: | ---: | ---: | ---: | ---: |
| 667 | 2,814 s | 0,160 m | 0,043° | 0,059° | 0 |
| 1366 | 6,318 s | 0,160 m | 0,038° | 0,049° | 0 |

### Chi phí

Đo riêng Y bằng traverseVisible mỗi bước của `src/santa/santa.test.mjs:56`, tính cả bốn con, bóng, dây và đường sao. Mỗi ô là lượt vẽ / tam giác. Đường sao lúc tới gần thêm một lượt điểm vào trạng thái đỗ, không thêm tam giác. Trần cả chuỗi là 6, trước đây 7 lúc trao.

| Tier | Đỗ | Đưa hộp | Bay | GLB và atlas | Kể cả JS nén tải muộn |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0, 1 | 5 / 33780 | 6 / 34080 | 5 / 33768 | 1700382 B | 1717760 B |
| 2 | 5 / 57076 | 6 / 57376 | 5 / 57064 | 2382250 B | 2399628 B |

Không đổi file public. Tái dùng atlas astra-local của Y (nhung, lông và giấy gói); không cần sinh thêm texture. Chân dung là bản WebP 160×160, 6432 B của [render gốc](renders/close.jpg), nhúng cùng CSS vào chunk visit. Cả hai lượt chỉ thấy sáu request của Y khi vào Đi bộ, không có lúc mở đầu: visit, santa, deer, sleigh, present, noel.webp. Tier 0 đo bằng Node và cùng LOD1 với tier 1. So Vite build trước và sau bằng độ dài JS và tổng gzipSync từng chunk: 1757262 / 551286 → 1775754 / 562806 B, tăng 18492 / 11520 B. Riêng visit 13558 / 5880 → 32007 / 17378 B. Không thêm request nhưng có tăng byte JS.

### Kiểm tra và lệnh

Node 24.18.0. Test tập trung dùng GLB thật, texture thay thế, không kiểm DOM bằng mock. Kiểm ba mức, chạm mũi so với lúc đứng, chờ không tự nhận, huỷ, quà theo tay, tới túi, nhận đúng một lần, không tái kích hoạt khi quay lại, chuông và fallback, đổi chế độ, finale trực tiếp, hạ cánh và dọn tài nguyên. DOM và shader kiểm riêng bằng trình duyệt.

~~~text
node --test src/santa/santa.test.mjs
✔ tier 0: village, handoff, moon and teardown (313.413ms)
✔ tier 1: village, handoff, moon and teardown (272.5872ms)
✔ tier 2: village, handoff, moon and teardown (191.2747ms)
ℹ tests 3
ℹ pass 3
ℹ fail 0
~~~

Trước khi sửa, `node --test` có 122 đạt và 1 lỗi nạp `tools/vrm/codec.mjs` do thiếu sharp. Dùng cache npm offline để cấp devDependencies đúng package.json cho test qua thư mục tạm, không sửa node_modules dự án, manifest hoặc lockfile:

~~~powershell
$testDeps = Join-Path $env:TEMP 'ct-y3-verify'
npm install --offline --prefix $testDeps --no-save --ignore-scripts --no-audit --no-fund sharp@0.35.6 @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1
$env:NODE_PATH = Join-Path $testDeps 'node_modules'
node --test
~~~

~~~text
✔ optional coordinator VRM 0.x: vulpek (3832.4096ms)
ℹ tests 132
ℹ suites 0
ℹ pass 132
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9298.7178
~~~

`npm run typecheck`, exit 0:

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
~~~

`npx vite build`, exit 0:

~~~text
dist/assets/GLTFLoader-BYS_08L1.js               50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bujx-irF.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DKUASmeD.js                   717.61 kB │ gzip: 277.10 kB

✓ built in 561ms
~~~

## Not verified / risks

- Đi bộ không cưỡng chế hướng camera. Cây và mái nhà có thể che trăng dù xe đi đúng hướng. Thử phụ sau lượt chính: chạy D rồi Shift+S xuống phố nam. [Ảnh 667 phía nam](renders/r3/667-south.jpg) thấy xe trên trăng giữa dây đèn, lệch 0,045°. Một lần camera tự quay sau khi nhả phím. Lần sau ở 1366 phép đọc muộn tại giây 13,960 lệch 1,462°, không đạt ngưỡng 0,6°. Không dùng thử phụ đó để báo đạt; giữ nguyên kịch bản chính đã đạt và ngưỡng cũ.
- Không có console.error ở lượt chính. Có cảnh báo Clock và timeout của loader chung (11 tệp tier 1, 12 tệp tier 2, không có models/santa/). Tier 1 còn 12 cảnh báo glGetProgramiv không liên tục; không kết luận nguyên nhân. Chưa kiểm điện thoại vật lý, FPS, loa thật, hai người từ xa hay mọi hướng camera.

## Requests to coordinator

- U: bắt `prompt:show` với `detail: {id:'santa',label,action}`, gọi `preventDefault()` khi UI chung nhận hiển thị để tránh nút đôi, gọi `action()` khi chọn. `prompt:hide` có cùng id.
- I: `sound:sfx` hiện chỉ hiểu `sleigh`. Y phát `sleigh-bells` dạng cancelable, dự phòng bằng `sleigh` nếu chưa có bên nhận. Khi hỗ trợ tên mới hãy gọi `preventDefault()` để không đánh hai lần. Đã kiểm event và nhánh dự phòng, không đồng nhất với đã nghe thử.
- Nếu bổ sung kho chung, nhận `inventory:add` với `{id:'santa-moonlight',name:'Ánh trăng đêm Noel'}`. Chưa có hợp đồng lưu bền.
