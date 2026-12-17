# Lane O-net result

## Done (what, where: file:line)

- `server/room.mjs:15` tạo link với ID và khóa ngẫu nhiên, lưu ngoài web root. `server/room.mjs:71` chạy trên loopback, kiểm Origin, HMAC nonce và ID, giới hạn lượt vào/tốc độ/kích thước gói, hai ID/phòng, tab mới thắng. `server/package.json:6` chỉ thêm `ws@8.23.3` ở server. Không sửa dependency gốc.
- `server/room.mjs:62`, `src/net/boot.ts:93`, `deploy/nginx.conf:50`: bảo vệ cả `/gift/` qua nginx `auth_request` với HMAC riêng trong cookie phiên giới hạn đường dẫn. Khóa gốc không đi vào URL HTTP hay gói WS. Xem cách triển khai tại `deploy/README.md:1`.
- `src/net/index.ts:33`, `src/net/sync.ts:108`: 15 Hz, payload vị trí/hướng/vận tốc/trạng thái/nhân vật; server xác nhận emote và thêm vào snapshot. Vẫy trong 6 m, ôm hai chiều trong 1,2 m nếu hai mẫu còn mới. Quà, đèn trời, pháo hoa chuyển cho bạn cùng phòng. Không dừng game khi WS lỗi. Backoff 1, 2, 4, 8, 16, 30 giây, giữ ID, tab hiện lại xin mẫu mới.
- `src/net/sync.ts:61`, `src/net/presence.ts:7`: nội suy 100 ms theo thời điểm nhận, góc ngắn qua biên pi, ngoại suy tối đa 150 ms, ngừng bước nếu hết mẫu. Mất kết nối mờ ngay, đứng hình quá 5 giây mờ trong 900 ms. Có hình đồng hành theo vị trí nếu chưa có rig nhận sự kiện. `src/net/presence.ts:42` quản lý chấm trạng thái, thông báo lỗi, thao tác gần nhau và ảnh ôm chung.
- `src/net/boot.ts:67`, `src/net/net.css:1`: lắng nghe trước khi chạy các factory, giữ phong thư có sẵn. Thanh tiến độ từ `boot-progress`, dọn ở `scene-ready`. Sau 20 giây, **Vào luôn** phát `boot-skip`; nếu chưa ai nhận thì mở thư 2D, vẫn kiểm mật mã và cho trở lại khi cảnh sẵn sàng.
- `public/sw.js:20`, `public/sw.js:82`, `deploy/stamp-sw.mjs:1`: precache HTML, JS, CSS và tải trước media. Network-first cho trang/quà, cache-first cho tài nguyên, hỗ trợ Range khi offline. Không đụng WS, cache của ứng dụng khác hoặc URL ngoài origin. `src/net/boot.ts:7` chỉ đăng ký ở production HTTPS/localhost. Vite dùng tên bundle có hash, chạy thêm bước stamp để đổi phiên bản khi sửa nội dung file tĩnh cùng tên.

## Evidence (exact commands + output tail; draw calls / triangles per tier; bundle size delta)

Windows, Node v24.18.0, npm 11.16.0. Đã chạy từ worktree `lane/o-net` gốc `888ae3f`. Cài `npm install --prefix server --omit=dev --ignore-scripts --no-audit --no-fund`. Không chạy npm ci vào node_modules dùng chung.

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

npm run check:dau
check-dau: 0 hits

npx vite build
dist/index.html                           0.79 kB │ gzip:   0.47 kB
dist/assets/hug-DjcbIP3r.webp            43.55 kB
dist/assets/midwinter-DxdjCmSp.webp      89.39 kB
dist/assets/travellers-BPCeEcaJ.webp    126.03 kB
dist/assets/index-B97dI9j_.css           19.33 kB │ gzip:   5.82 kB
dist/assets/index-BfVUE2R9.js         1,237.05 kB │ gzip: 374.49 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 293ms

node deploy/stamp-sw.mjs
sw bd7ce2a7463d7cf08b2e: index.html + 49 resources

$env:VERIFY_DIST='1'; node --test server/room.test.mjs server/sw.test.mjs src/net/net.test.mjs
✔ loopback: two real clients join, walk, hug, one exits, other fades (73.854ms)
✔ SW: shell install, version cleanup, no room or external requests cached (30.4725ms)
✔ SW: cache-first media, network-first invite + gift, offline reload and range seek (8.8867ms)
✔ SW: all stamped dist resources readable byte for byte offline (79.0504ms)
ℹ offline 50/50, bd7ce2a7463d7cf08b2e
✔ no link stays solo; malformed invite never dials (2.617ms)
✔ missing server, 404, refusal, stalled handshake and stale pong all degrade to solo (0.997ms)
✔ wrong, full and replaced are terminal; no reconnect loop in older tab (0.3917ms)
✔ disconnect fades to ghost; backoff 1,2,4,8,16,30,30 seconds; identity retained (7.0051ms)
✔ 15 Hz, hidden tab suppresses sends; resync on return (0.506ms)
✔ 100 ms buffer, short turn at pi, local clock ignores skew, extrapolation capped; freeze fades after 5s (0.2648ms)
✔ bad packet cannot overwrite pose; only known events go through (0.273ms)
ℹ tests 21
ℹ suites 0
ℹ pass 21
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 531.5565
```

- `server/room.test.mjs` dùng cổng loopback ngẫu nhiên, thư mục phòng tạm, gọi thật CLI `--new`, 2 kết nối `ws` chạy client `connect()`, thử khóa sai, gửi chuyển động, nhận ôm, ngắt kết nối, kiểm quyền HTTP 403/204. `src/net/net.test.mjs` dùng clock và socket giả để kiểm các lỗi kết nối và thời gian. `server/sw.test.mjs` chạy worker trong Node VM, mô phỏng CacheStorage và ngắt mạng, so byte với `dist/` thật. Lần đầu đọc dist cũ chỉ 3/50, sau khi build và stamp lại đúng thứ tự đạt 50/50. `node --check dist/sw.js` và `git diff --cached --check` exit 0.
- Build gốc đo trước khi sửa: JS 1.223,42 kB (gzip 369,58), CSS 15,91 kB (gzip 5,03). Chênh lệch JS **+13,63 kB** (gzip +4,91), CSS **+3,42 kB** (gzip +0,79). Cảnh báo chunk 900 kB đã có trước. Worker đã stamp 6.033 byte, thêm ba ảnh 258.974 byte, dưới 2,5 MB.
- `node tools/gen-image.mjs` dùng router cục bộ cấu hình sẵn cho `assets-src/O-net/midwinter.png` (opaque 1536x1024, 2.464.769 byte), `travellers.png` (transparent 1536x1024, 1.840.528 byte), `hug.png` (transparent 1024x1024, 2.598.151 byte). Đã mở kiểm tra từng ảnh qua `check.png`, `atlas-check.png`, `final-check.png`. Pillow thu ảnh nền 1024 px, tách alpha và căn chân 4 nhân vật vào atlas 1024x512, ảnh ôm 336 px. Để tuân thủ quyền tệp, 3 WebP ở `src/net/`, Vite phát hành vào `dist/assets/` với hash, không ghi vào `public/textures/` ngoài phạm vi. Không commit PNG gốc hoặc `.env`.
- Đo hình học bằng `node --input-type=module`, `Group.traverseVisible` với nhóm rỗng và một `THREE.Sprite` như `presence.ts:7`, cộng `geometry.index.count / 3` hoặc `geometry.attributes.position.count / 3`. Không phải số đo GPU.

```text
tier 0: solo 0 calls / 0 triangles, sprite 1 calls / 2 triangles
tier 1: solo 0 calls / 0 triangles, sprite 1 calls / 2 triangles
tier 2: solo 0 calls / 0 triangles, sprite 1 calls / 2 triangles
```

## Not verified / risks

- `lanes/coord.md` mục 9 cấm mở trình duyệt/dev server trong lane. Không có screenshot hai tab, screenshot offline, đo FPS hay kiểm tra UI trên điện thoại. Ảnh minh họa đã xem không phải screenshot game. Không có nginx trên máy nên chưa `nginx -t` hoặc chạy HTTPS/VPS. Không deploy, không push.
- Ở base này K/N vẫn là stub. Hai client WS và fallback không chứng minh cả hai rig K đã chơi clip ôm hoặc N đã nhận tap và tạo hiệu ứng đồng thời. Chưa thể tự thay đổi `src/main.ts` để dừng vòng nạp. `Vào luôn` không hủy các promise đang chạy của coordinator.
- `auth_request` cần dịch vụ phòng và cấu hình đúng ở VPS. Thiếu dịch vụ kiểm quyền trên lần đầu thì chỉ còn quà dự phòng. Không dùng Vite preview làm host riêng tư. Cache không phải kho mã hóa: thiết bị đã mở link có thể giữ quà offline. Mỗi host dùng một bộ quà; người có link có quyền đọc. Quota và tốc độ tải có thể ảnh hưởng lần đầu. Xem `deploy/README.md:1`.

## Requests to coordinator

1. K: `ctx.player` đọc thêm `character`, `velocity`, `yaw`, `anim`, `emote` nếu có. Trên `ctx.bus` nghe `net:partner`, `event.detail` là `Partner` ở `src/net/sync.ts` hoặc `null`; khi rig đã nhận pose gọi `event.preventDefault()` để bỏ sprite, thay companion mặc định chứ không vẽ hai lần. `net:emote` có `{emote, local, partner}`, ôm bật cả hai. Gắn vào hai gait. Không phát ngược emote từ dữ liệu remote.
2. N: tại chỗ thả đèn từ tap phát `sky:lantern` trên `ctx.bus`. Nhận `sky:lantern` và `sky:fireworks` với `detail.remote === true` để chạy hiệu ứng không phát lại. Có thể gửi qua `net:send` với `{action}` thay thế, không gửi hai lần. O đã gửi `gift` khi `story:phase` là `reveal`, `fireworks` khi `finale`; phía nhận có `gift:open` với `{remote:true}` và thông báo. Không tự bỏ qua khóa quà của khách.
3. Boot: nghe `window` `boot-skip`, chỉ `preventDefault()` khi thực sự có thể bỏ qua các module tùy chọn và chuyển thẳng vào scene. Giữ `scene-ready` khi cảnh đã dùng được. Chạy `node deploy/stamp-sw.mjs` sau mỗi Vite build và kiểm lại với `VERIFY_DIST=1`.
4. Nghiệm thu trên HTTPS với hai **hồ sơ trình duyệt khác nhau** cùng link để chụp ảnh đi cùng, ôm và hiệu ứng; cùng hồ sơ phải thay thế tab. Chờ SW sẵn sàng, tắt mạng, reload link, tua video và chụp ảnh. Bật lại mạng để kiểm reconnect. Che link trong ảnh.
