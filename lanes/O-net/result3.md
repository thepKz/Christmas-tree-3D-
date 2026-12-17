# O-net vòng 3: thư, làng offline và tên người nhận

## Done

Hoàn tất lượt merge có sẵn giữa `lane/o-net` (`817d1a3`) và `main` (`0b0da26`). Có hai xung đột, không chỉ worker. Giữ nguyên `src/net/index.ts` của main để bảo toàn `socialDial`, đồng bộ trang phục và điều khiển phòng. Chuyển việc đặt tên khỏi module mạng về nơi dựng nhãn, kể cả khi chơi một mình.

- **V04**: `src/net/boot.ts:8` tải cấu hình ưu tiên cao, dùng chung yêu cầu cho thư nhanh, thử tối đa ba lượt, cho thử lại tại chỗ và vẫn hỏi mật mã. `public/sw.js:24` kiểm nội dung trước khi thay bản tốt. `:51` xếp config đầu hàng đợi, `:115` ưu tiên mạng, không dùng bản cũ để vượt qua 401/403.
- **V05 và cache R**: `public/sw.js:45` và `:80` bỏ tải hàng loạt khi Save-Data. `:60` dùng cache HTTP mặc định cho `assets/` có hash, revalidate tài nguyên khác, ưu tiên thấp khi tải nền. `:101` ưu tiên mạng cho HTML, quà, UI, icon, manifest. `:109` trả metadata HEAD từ GET của GLB, không ghi thân rỗng lên GET. `:119` gắn lần ghi vào `event.waitUntil`, không giữ phản hồi chờ ghi. Giữ Range, loại no-store/HTML giả tài nguyên và không chạm `/ws`.
- `deploy/stamp-sw.mjs:12`, `src/net/boot.ts:35`, `public/sw.js:9`: cùng nhận thư mục `wardrobe/` vừa có trên main, gồm 16 GLB và 22 WebP (3.218.504 byte). Giữ đúng URL `@2x` của CSS. Không phát sinh tệp đồ họa mới.
- `src/story/view.ts:71`, `src/story/index.ts:52`: chữ và tên truy cập của thư theo `herName`. `src/wardrobe/panel.ts:95` và `:124`, `src/wardrobe/wardrobe.css:52`: tên tủ, lời nhắc VRM, cho ngắt tên dài. `src/character/index.ts:103`, `src/character/input.ts:68` và `src/social/hud.ts:358`: bỏ tên gắn cứng trong nhãn chọn nhân vật và tên người gửi chat. Chỉ thay phần nhãn, không đổi thao tác, rig hay giao thức.
- `rg -n 'Thư gửi Em|Tủ đồ của Em|Anh và Em|Công Túa' src -g '!vendor'` không còn kết quả. `Em` còn là dự phòng khi thiếu tên. Không sửa câu thoại, thư hay dòng cuối “Em yêu” trong `public/gift/config.json`.

## Evidence

Windows, Node 24.18.0, Chromium 158.0.8127.18 headless, ANGLE RTX 3060, mỗi lần một browser. Đã mở bảng ảnh từ toàn bộ `lanes/review/` và phóng riêng [dock cũ](../review/r6-explore-667.jpg), [tủ cũ](../review/r8-wardrobe-667.jpg), [social](../review/r8-social-arc-667.jpg). Đối chiếu [V04](../V-qa/shots/V04-slow.webp) và [V05](../V-qa/shots/V05-offline.webp).

### Ảnh sau sửa đã xem

| Ảnh chụp từ dist | Nhận xét |
| --- | --- |
| [3G, Vào luôn](proof3/slow-skip.jpg) | Chạm lúc 43.652 ms, progress 0. Đã xem `slow-letter.jpg` và `slow-recovered.jpg` ở `assets-src/V-qa/`. Thư khớp cả 222 ký tự gồm chữ ký trước khi bỏ giới hạn mạng. Không nhân bản ảnh nội dung thư vào báo cáo. |
| [Online](proof3/offline-baseline.jpg) và [mở lại offline](proof3/offline-explore.jpg), 844×390 | Giữ bệ tròn, đường ray, quà, mặt tiền nhà, khung nút và tên. 6 → 6 instance nhà GLB, 6 → 6 kỷ niệm, `fromWorker=true`, `hasSocket=false`. Không so khớp từng pixel: tuyết, tàu và đèn di chuyển. |
| [Dock offline](proof3/dock-667.jpg), [tủ Công Túa](proof3/wardrobe-her-667.jpg), [tủ Anh](proof3/wardrobe-him-667.jpg), 667×375 | Chuyển sang Tuyết Tinh khi đã offline, hiện đủ bốn ảnh trang phục. Hai nút dock cách 285 px. Chữ tủ nữ cách nút đóng 43 px. |
| [Tủ với tên thay thế](proof3/wardrobe-her-1366.jpg), 1366×768 | Truyền tên Mây ở dạng Unicode tách dấu và có khoảng trắng ngoài. Đã xem cả `dock-1366.jpg`: tên hiển thị đúng trên biển, nút và tủ. Tên truy cập của thư và nút chọn nhân vật cũng được assert. |
| [Chat hai chiều](proof3/social-chat-844.jpg) | Hiện Công Túa và Anh. Đã xem thêm `social-hug.jpg`, `social-phrase-received.jpg`, `social-keyboard-sim.jpg`. Với bàn phím giả lập, đáy form 153 < 168 px, tin cuối 87 < 95 px. |

### Lệnh và đuôi log thật

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
exit 0

npm run check:dau
check-dau: 0 hits

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DsY7rUG-.js                   709.34 kB │ gzip: 273.76 kB
✓ built in 443ms

node deploy/stamp-sw.mjs
sw 8829b46965d9a305fd31: index.html + 219 resources
node --check dist/sw.js
exit 0

node --test
ℹ tests 125
ℹ suites 0
ℹ pass 125
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10473.4529

$env:VERIFY_DIST='1'; node --test
ℹ offline 220/220, 8829b46965d9a305fd31
ℹ tests 126
ℹ suites 0
ℹ pass 126
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7475.4102
```

`server/sw.test.mjs:76` kiểm HEAD trước và sau lưu, cấu hình và từ chối truy cập, Save-Data khi cài đặt và nhận message, ghi qua waitUntil, no-store, HTML, quy tắc cache và Range. Kiểm `VERIFY_DIST` so byte từng tệp, không chỉ đếm cache. Lần đầu test cũ mong UI cache-first (15 thay vì 12 request). Đã tách assertion cho đúng ba URL UI cần kiểm lại qua mạng và đọc lại chúng offline. Lần đầu chạy toàn bộ thiếu `sharp` và hai gói `@gltf-transform` có sẵn trong lock. `npm install --no-save --prefer-offline --no-audit --no-fund --ignore-scripts` trong `node_modules` riêng, hash lockfile không đổi. Chạy lại VRM 10/10 rồi toàn bộ như trên.

```text
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node tests/e2e/network.mjs slow offline social
social RECORDED chat and mic on both pages, two players, wave, hug accepted and controls restored, chat in both directions, touch hold and quick phrase delivered, latest message visible and Enter delivered above simulated keyboard console groups: 25
offline RECORDED SW and media cached, offline reload and reveal, offline video console groups: 17
slow RECORDED 3G loading, skip, quick letter response, network recovery console groups: 5
network: 0

node src/net/letter.e2e.mjs
config requests after disconnect: 0 passcode prompt: true
PASS: offline quick letter, wrong code rejected, correct code opens full text
PASS: dock and accessible name: Thư gửi Mây
PASS: 503 retries, in-place recovery, passcode still required

node lanes/O-net/verify3.mjs
3G: exact letter + signature 222 chars; skip / ready ms: 43652 50303
SW: 8829b46965d9a305fd31 220 entries; 46 GLBs; houses: 6 -> 6
Offline HEAD, GET, Range: [ 200, 0, 200, 'glTF', 206, 256 ]
667 Thư gửi Công Túa Tủ đồ của Công Túa gaps: 285 43
667 Thư gửi Công Túa Tủ đồ của Anh gaps: 285 111
1366 Thư gửi Mây Tủ đồ của Mây gaps: 953 274
1366 Thư gửi Mây Tủ đồ của Anh gaps: 953 273
```

Lần đầu cổng 5191 bận, không dùng JSON cũ. Chạy lại ba ca khi cổng trống. `verify3.mjs` kiểm đúng ID dist và kết quả của cả ba ca rồi dùng hai context lần lượt. `offline-video.jpg` cho thấy video mở; harness đợi `currentTime > 0.2`. Yêu cầu riêng `bytes=1024-1279` trả 206 đúng 256 byte. Không suy ra mọi thao tác tua trên máy thật.

**Chi phí:** so `npx vite build assets-src/O-net/r3/base` từ `git archive MERGE_HEAD` với bản cuối: JS entry 705,65 → 709,34 kB (gzip +0,85), CSS 79,66 → 80,02 kB (gzip +0,07). Worker đóng dấu 11.886 byte. Tier 0/1/2 đều thêm 0 draw call, 0 tam giác. O-net solo 0/0; khi cần fallback `src/net/presence.ts:7` tạo một `Sprite` với hai tam giác. Không sửa mesh hay vật liệu, không cần tạo texture bằng astra-local.

### Cache VPS theo ghi chú điều phối

`deploy/nginx.conf:37` giữ `/assets/` có hash ở chế độ immutable một năm, thêm `wardrobe/` vào nhóm có ETag và hạn bảy ngày. `:49` áp dụng `private, no-cache` cả khi bị từ chối cho `/gift/`, gồm `config.json`, vẫn qua `auth_request`. `/index.html` và `/sw.js` luôn trả `no-cache, no-store, must-revalidate`. Đã kiểm tĩnh, chưa chạy `nginx -t` do không có nginx cục bộ và Docker daemon không chạy. Trước khi phát hành cần `nginx -t` và kiểm header thực tế trên VPS, cả với cookie hợp lệ và khi thiếu cookie.

```text
node lanes/O-net/cache3.mjs
First install: media cached 146 total cached 220 server requests 152
Second visit to walk SW 94 / 94 unique 81 server 0
Explicit GET all + HEAD GLBs SW 192 / 192 unique 146 server 0
After activation: giang-sinh:/:8829b46965d9a305fd31-next, other-site model marker: second
Quota: [ 'QuotaExceededError', 200 ] uncached GET usable, walk active, no page errors
cache3: 0
```

- Vite preview tại localhost, Chromium vẫn online, CDP tắt HTTP cache. Đếm `fromServiceWorker()` trên trang và đếm request HTTP độc lập tại middleware. Tập 146 URL lấy từ manifest: `models`, `textures`, `characters`, `sound`, `wardrobe` và WebP trong `assets`. Tất cả có trong cache ngay lần đầu, trước Dạo làng. Số request lần đầu có thể dao động do tải cảnh đồng thời. Không khẳng định 0 mạng cho `/gift`, UI, HTML, font ngoài hoặc kiểm tra VRM không có trong bản phát hành.
- Mô phỏng deploy trên cùng origin bằng cách đổi URL worker và release ID trong bộ nhớ. Khi còn tab cũ có cả hai cache. Sau khi đóng tab và worker mới kích hoạt, chỉ còn 220 mục của bản mới cùng cache ứng dụng khác; kiểm lại marker trong response của `houses.glb`. Các lần đo đầu đọc khóa quá sớm hoặc hết hạn khi chờ sự kiện, nên probe cuối đợi worker mới theo đúng URL, trạng thái và vòng đời cache, không dùng thời gian chờ cố định.
- Hạ quota origin xuống 1.024 byte bằng CDP, xác nhận ghi thử 1 MiB ném `QuotaExceededError`. GET model bằng URL mới vẫn trả 200, không ghi được vào cache, vẫn đi bộ được. Đây là lỗi ghi khi thiếu chỗ, không phải cam kết lưu offline nếu thiết bị không đủ dung lượng.

## Not verified / risks

- Không thử điện thoại vật lý, VPS, nginx/HTTPS hoặc cuộc gọi thật. Save-Data được kiểm bằng VM, không cam kết đủ tài nguyên offline chưa từng tải ở chế độ đó. 3G là CDP 400 ms, 50.000 byte/s mỗi chiều, tắt SW và HTTP cache. Lần đầu chưa nhận cấu hình mà mất kết nối cần thử lại khi có mạng.
- Không có `pageerror`. Log còn cảnh báo timeout GLB, THREE.Clock, WebGL. Khi offline, hai URL `.vrm` tùy chọn không có trong dist trả 503, dùng nhân vật GLB dự phòng (`src/character/vrm/index.ts:194`); có một request font Google ngoài origin mất mạng. Không cache phản hồi lỗi. Detector báo một cảnh báo sẵn có `transition: width` của progress ở `src/net/net.css:36`, không thuộc phần đổi nhãn.

## Requests to coordinator

Sau khi tích hợp, đóng dấu lại dist và chạy lại ba ca trước `verify3.mjs`. Khi ghép Q/K giữ tên người gửi và nhãn chọn nhân vật từ config. Không thay nội dung quà, không deploy hay push.
