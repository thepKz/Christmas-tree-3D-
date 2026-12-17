# Lane Q-social result

## Done (what, where: file:line)

Nhánh `lane/q-social`, nền `a2ae935`. **Module đã được build thử cùng K/O trong bộ nhớ, chưa nằm trong entry sản phẩm**. Hai điểm nối nằm ngoài phạm vi ghi của Q, xem cuối báo cáo. Không sửa `src/main.ts`, K/O/G, type chung, manifest hoặc cấu hình build.

- `src/social/index.ts:13` tạo `createSocial(ctx)`. Theo dõi `ctx.player`, `net:partner`, `mode:change`, visibility và `sound:mute`. Dùng `uTime` của cảnh. Chạy sau K và O, dùng hai rig K thay sprite O. Tắt giao diện trùng của O khi đang đi bộ. Rời cảnh hay ẩn trang thì ngắt mic và hủy tương tác.
- `src/social/hud.ts:55`, `src/social/hud.ts:91`, `src/social/hud.ts:132`, `src/social/social.css:1`: nhật ký tối đa 50 lời, Enter để nhập, chờ kết thúc IME, NFC, 200 code point, chữ qua `textContent`, emoji theo cụm khi có `Intl.Segmenter`. Mỗi người ba bóng thoại có đuôi, hiện từng chữ rồi mờ từ giây thứ 6. Q hoặc nhấn giữ ngôi sao mở vòng sáu câu. Nút Cùng nhau trong 1,5 m, đồng ý hoặc hủy, Esc và nút Dừng. Bảng nhập theo `visualViewport`, safe area và giảm chuyển động.
- `src/social/channel.ts:17`, `src/social/audio.ts:24`: bám hook `dial` của O, không mở socket thứ hai. Giữ V hoặc nhấn giữ mic để nói, chạm để bật/tắt, Nghe để nhận mà không mở mic. Tuân thủ opt-in hai phía trước khi chuyển SDP/ICE. Stereo theo góc nhìn, giảm âm theo khoảng cách, mức tín hiệu điều khiển hai vòng chân. Khi mất quyền hoặc nhả trước lúc được cấp mic, ngừng track; chat vẫn dùng được.
- `server/room.mjs:79`, `server/room.mjs:154`, `server/social.mjs:27`, `server/social.mjs:98`, `server/social-rules.ts:1`: tái sử dụng xác thực và giới hạn gói của O. Hạn 1 KiB cho tin thông thường, tối đa 16 KiB cho tín hiệu đã vào phòng. Chat 1 tin/s, burst 4. Kiểm khoảng cách và mẫu mới khi mời lẫn khi đồng ý, hết hạn 10 s, loại nhận lời của chính mình, chặn ôm cũ khi có Q. Hai phía đều hủy được. Sau reconnect nhận lại vật kỷ niệm, không tự nối lại mic hay tư thế cũ. `server/social.mjs:48` lưu một người tuyết và năm lời viết gần nhất vào `<room>.snow` ngoài web root; không ghi chat, giọng nói, ảnh hay lời ước vào tệp.
- `src/social/motion.ts:29`, `src/social/motion.ts:62`, `src/social/index.ts:148`: IK hai đoạn tay, bước theo người mời, resolve va chạm, ghế từ `layout()` của M, chỗ ngồi cạnh cây, ôm, waltz, ném, đắp, thả đèn, chụp, viết. Không vô hiệu collider. Bạn đồng hành dùng locomotion của K, bám người chơi, vẫy đáp, ngồi cùng và nói lời có sẵn khi đi một mình.
- `src/social/effects.ts:8`, `src/social/effects.ts:35`, `src/social/effects.ts:104`, `src/social/effects.ts:245`: PNG tại mỗi máy sau cùng tín hiệu đếm ngược, ba bộ lọc, ẩn HUD và nút Lưu ảnh. Chữ khắc tuyết bằng phông có sẵn, người tuyết thu nhỏ dùng chung geometry/material của J. Hai lời ước dùng cụm đèn giấy của N, tim đá đỏ, quỹ đạo cầu tuyết sần và bụi vỡ theo tier. Hợp âm và tiếng cười cách điệu tổng hợp bằng Web Audio, không thu âm hay thêm thư viện.

## Evidence (exact commands + output tail; draw calls / triangles per tier; bundle size delta)

Node v24.18.0. Cài đúng dependency của server bằng `npm install --prefix server --omit=dev --ignore-scripts --no-fund --no-audit --package-lock=false --prefer-offline --fetch-retries=0 --fetch-timeout=12000`. Không thay lockfile hay chạy `npm ci` trên junction.

```text
node --test --test-concurrency=1 server/room.test.mjs server/sw.test.mjs src/net/net.test.mjs src/character/physics.test.mjs src/social/hud.test.mjs src/social/scene.test.mjs
IK peak wrist gap (m): 2.9873046363423827e-15
tier 0: splat+rings 2/964, J 1/4348, fallback 4348, total 8/5322, CPU median 0.0149 ms
tier 1: splat+rings 2/3964, J 3/11540, fallback 6582, total 10/15514, CPU median 0.0138 ms
tier 2: splat+rings 2/11524, J 3/11540, fallback 11036, total 10/23074, CPU median 0.0147 ms
✔ solo follows; measured hand IK, matching feet, blocked formation releases (18.7004ms)
✔ all poses finite; bench, waltz, shared camera and photo framing at 0.462 (6.1901ms)
✔ all poses finite; bench, waltz, shared camera and photo framing at 1.779 (2.7843ms)
✔ instancing counts with full splat, mic rings, five inscriptions and J snowman (283.5709ms)
ℹ tests 47
ℹ suites 0
ℹ pass 47
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2655.1134
tests exit 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

npm run check:dau
> node scripts/check-dau.mjs
check-dau: 0 hits
check:dau exit 0

npx vite build
dist/assets/three-vrm.module.min-Bbgv6ZIo.js  147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-BdIGgq3j.js                 616.92 kB │ gzip: 238.17 kB
✓ built in 305ms
vite exit 0

node src/social/bundle-check.mjs
base { js: 1566157, jsGzip: 476045, css: 29074, cssGzip: 8233 }
integrated { js: 1597234, jsGzip: 489527, css: 35560, cssGzip: 9747 }
delta { js: 31077, jsGzip: 13482, css: 6486, cssGzip: 1514 }
bundle exit 0
```

- Build CLI là entry gốc. `src/social/bundle-check.mjs:1` dùng Vite `write:false` hai lần, chỉ ghép hai import và hai điểm gọi trong bộ nhớ, xác nhận sáu module TS thực sự vào bundle. Chênh lệch JS + CSS nén gzip là 14.996 byte, không tính ảnh tĩnh. Không dùng số của entry chưa nối để nhận Q đã hoạt động.
- `server/room.test.mjs:104` thử đủ chín loại, luân phiên người hủy, chat sai, hạn, lời ước, signaling và phòng trống. `server/room.test.mjs:208` mở hai client O thật trên loopback, Q dùng chung đúng hai WS, chat, mời nhảy, nhận, ẩn và đồng bộ lại. `src/social/hud.test.mjs:1` dùng DOM giả, không phải trình duyệt. `src/social/scene.test.mjs:1` dùng Three.js và skeleton K thật; `stripTypeScriptTypes` của Node cảnh báo experimental khi nạp constructor TS của J. Đã sửa lỗi nhận tín hiệu khi chưa có cuộc gọi, thứ tự chờ peer của test, IME, tốc độ bám và cách nạp TS rồi chạy lại.
- Chi phí **tăng thêm**, không tính K/J/N đã có. Khi trống 0 draw. Lúc cả hai vòng mic và bụi vỡ cùng hiện: 2 draw, 964 / 3.964 / 11.524 tam giác. Cộng 5 mặt chữ và bản sao J: 8 / 10 / 10 draw, 5.322 / 15.514 / 23.074 tam giác tương ứng tier 0 / 1 / 2. Đếm hình học và số instance, dùng accessor GLB cho J tier 1, 2. Tim thay bụi khi ôm, 1 draw với 12 / 22 / 34 tam giác. CPU trên máy này là trung vị 40 lô 100 lần `motion.update` + `effects.update` khi ném, sau 600 lần làm nóng. Không gồm render, DOM, mạng hay frame K. Brief Q không đặt trần riêng cho draw/triangles.

### Texture astra-local

```powershell
node tools/gen-image.mjs assets-src/social/gem.png 'An isolated small heart shaped vintage rose cut ruby glass jewel charm, delicate ornate champagne gold filigree rim inlaid with tiny stars and brilliant pink crystals. Front orthographic, symmetrical heart floating isolated on a fully transparent background. Sparkling cinematic warm reflections in the facets. No loop, no chain, no shadow, no text. Photoreal macro jewelry.' transparent 1024x1024
node tools/gen-image.mjs assets-src/social/frost.png 'Seamless tileable texture, top-down, flat even lighting, no shadows, no text, photoreal macro of densely packed fresh powder snow crystals glinting in moonlight. Fine icy facets, granules and clustered little sparkling flakes. Neutral white silvery blue. Edge to edge.' opaque 1024x1024
node tools/gen-image.mjs assets-src/social/paper.png 'Seamless tileable texture, top-down, flat even lighting, no shadows, no text, artisanal translucent mulberry ivory ivory paper fibers flecked with tiny champagne gold flakes and beautifully sparse little gold foil stars and six-point snowflakes embossed in Japanese lantern paper, intricate luxury photoreal macro, edge to edge, plain flat sheet.' opaque 1024x1024
saved assets-src/social/gem.png 2245728 bytes
saved assets-src/social/frost.png 3285510 bytes
saved assets-src/social/paper.png 2715770 bytes
```

Đã mở đủ ba ảnh trên bảng ghép `assets-src/social/proof.jpg`, kiểm alpha tim 0..255. Pillow LANCZOS và WebP q85 method 6: `public/textures/social/gem.webp` 21.780 byte, `frost.webp` 170.222, `paper.webp` 24.326. Tổng 216.328 byte, cạnh dài tương ứng 256, 768 và 512 px. Không stage đầu ra thô hay `.env`.

## Not verified / risks

- Theo `lanes/coord.md` mục 9, không mở trình duyệt hay dev server. **Không có screenshot hai tab, số GPU ms / FPS, đo kích thước DOM, kiểm máy thật hoặc kết quả nghe giọng nói.** 375x812 và 1366x768 là kiểm tra phép chiếu đầu và chân trong khung ảnh, không chứng minh HUD không đè nhau. Chưa nghiệm thu WebGL, IME hệ điều hành, WebRTC trên hai mạng, TURN, PNG hoặc đồng bộ âm thanh trên máy thật.
- Không có caller phát `mode:change` trong base này. Q chỉ chạy khi K ở walk. Q chiếm phím Q trong walk, thay xoay trái của K; kéo vẫn xoay được. Kiểm thanh G/R mới, cả khi bàn phím mở. K dùng tên xương fallback; VRM ngoài chưa xác nhận. Khi cùng chọn Em, động tác đôi dùng vai của người mời, máy khách vào rig còn lại trong động tác. Không đổi lựa chọn K lâu dài.
- Camera và hai tư thế theo tín hiệu bắt đầu chung, tính từ thời điểm nhận ở từng máy, không khóa frame qua Internet. Ảnh PNG là hai bản chụp tại máy với cùng bộ lọc và đếm ngược, không chuyển ảnh qua server, không đảm bảo trùng pixel. Tiếng cười là âm tổng hợp. Chưa thử chuyển động khi đứng sát tường hay vùng dốc. Nếu J/N không tải thì thiếu hình người tuyết hoặc cụm đèn. Chơi không có phòng chỉ giữ kỷ niệm trong phiên. Khi reconnect, ưu tiên hủy an toàn và đọc lại tuyết, không khôi phục một tương tác dang dở.

## Requests to coordinator

1. `src/main.ts:21` import `createSocial` từ `./social`, trong danh sách factory `src/main.ts:87` đặt `createSocial` ngay sau `createNet`. `src/net/index.ts:33` import `socialDial` từ `../social/channel` và đặt `dial: socialDial(ctx),` cạnh `state: ui.state,` trong options của `connect`. Không tạo socket mới hoặc thay identity. Đây là đúng hai chỗ `bundle-check.mjs` đã thử. G cần phát `mode:change` với `mode: 'walk'` và trả về `story`.
2. Khi đóng gói server Node 24 cần chép cả `server/social.mjs` và `server/social-rules.ts` cạnh `room.mjs` ngoài web root, cho phép ghi `ROOM_DIR`. Mặc định chỉ STUN. Nếu có TURN kiểu REST, đặt `ROOM_TURN_URL` và `ROOM_TURN_SECRET` ở dịch vụ phòng; chỉ cấp credential ngắn hạn khi cả hai chấp nhận, không đặt khóa trong client. Cập nhật hướng dẫn deploy của O và stamp SW sau build cuối.
3. Trên HTTPS dùng hai hồ sơ trình duyệt riêng (cùng hồ sơ sẽ thay tab theo O). Vào walk, ở xa và trong 1,5 m, quay đủ chín hành động, thử từ chối, chờ 10 giây, hủy hai phía, bỏ mạng rồi vào lại. Kiểm Q, V, nhấn giữ, chat tiếng Việt, mic từ chối, hai tệp PNG, tồn tại dấu tuyết, so ảnh 375x812 và desktop, đo GPU/FPS. Không đưa link mời vào ảnh.
