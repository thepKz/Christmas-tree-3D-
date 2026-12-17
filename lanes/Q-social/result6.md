# Q-social vòng 6: V03 trong bản mặc định

**Đạt V03.** Trên `lane/q-social`, nền `d803328`, số nút chat trên hai trang từ `[0,0]` thành `[1,1]`, mic `[1,1]`. Hai bên gửi và nhận được tin, kể cả câu nhanh và Enter khi soạn trên màn hình hẹp. Chạy `social` trên `dist` của Vite, không dùng `control`, plugin thử hay socket giả.

## Done

- `src/main.ts:23` và `src/main.ts:89`: đăng ký `createSocial` sau `createNet`, khi nhân vật và VFX đã khởi tạo. `src/net/index.ts:3` và `src/net/index.ts:47`: truyền `dial: socialDial(ctx)` cho `connect`. Q nghe trên chính WebSocket của phòng, không thay khóa, phiên, server hay giao thức.
- `src/social/hud.ts:187`: khi bàn phím thu nhỏ nhật ký đang nhập, cuộn tới tin mới nhất sau khi kích thước đổi. Gỡ observer khi hủy HUD. `src/social/social.css:152` và `:154`: cho câu dài đủ rộng, tách hai viền vàng khi bóng thoại xếp chồng. Giữ lớp và hình trang trí của U. Dùng lại giấy, tuyết và tim từ astra-local của Q, không thêm texture hoặc dependency.
- `tests/e2e/network.mjs:24`: chỉ cập nhật ca `social`. Trước đây thiếu chat vẫn trả thành công. Sau khi nối, ca gốc dừng ở `locator('.net-emotes button').last()` sau 6 s vì Q ẩn nút ôm một phía và `server/room.mjs:173` chặn lệnh đó. Ca mới yêu cầu đúng một nút chat và mic mỗi bên, giữ kiểm tra vẫy tay, mời và nhận lời ôm trên hai trang, đợi cả hai được trả điều khiển. Không bật lại đường tắt bỏ qua sự đồng ý.

## Evidence

Đã mở các ảnh trong `lanes/review/` qua bảng ghép, xem riêng `r5-q-social.jpg`, `r6-walk-jump-667.jpg` và [ảnh V03 của QA](../V-qa/shots/V03-chat.webp). Đã xem 12 ảnh gốc bên dưới, phóng 2× các vùng mic/chat, nhật ký, bàn phím, bánh xe câu nói, bóng thoại và ôm để kiểm chữ, viền và vị trí. Ảnh lưu theo pixel CSS, không vẽ thêm giao diện.

| Kiểm tra | Ảnh và kết quả |
| --- | --- |
| Hai phiên trong một phòng tạm | [Trước 844](shots/r6/before-social-hud.jpg), [JSON trước](shots/r6/before-social.json): `chat unavailable`. [Sau 844](shots/r6/social-hud.jpg), [JSON sau](shots/r6/social.json): thứ tự mic, chat, thư, âm thanh; không còn nút Ôm cũ ở giữa. |
| Cử chỉ | [Trang nhận vẫy tay](shots/r6/social-wave.jpg), [lời mời](shots/r6/social-invite.jpg), [sau khi đồng ý](shots/r6/social-hug.jpg). Có `net:emote` phía nhận vẫy, cả hai có nút Dừng lúc ôm, sau đó lại thấy Ôm nhau. |
| Tin hai chiều | [Em 844×390](shots/r6/social-chat-844.jpg) gửi “Mình tới rồi!”, [Anh 915×412](shots/r6/social-chat.jpg) đáp “Cùng ngắm tuyết nhé!”. Cả hai nhật ký đúng người và thứ tự. [Bóng thoại khi đóng nhật ký](shots/r6/social-bubbles.jpg). |
| Giữ nút cảm ứng | [Sáu câu](shots/r6/social-phrases.jpg) mở bằng `touchStart` và `touchEnd` thật qua CDP. “Giáng sinh vui vẻ” vừa một dòng. [Trang kia nhận “Đẹp quá”](shots/r6/social-phrase-received.jpg), hai bóng cùng người không chồng viền. |
| Bàn phím mô phỏng 844×390 | [Sau nối, trước sửa cuộn](shots/r6/wired-keyboard-sim.jpg): đáy tin mới y=132, vượt đáy nhật ký y=95 đúng 37 px, assertion `latestVisible` thất bại. [Sau sửa](shots/r6/social-keyboard-sim.jpg): y=87, thấy đủ “Đẹp quá”. Form kết thúc ở y=153, cách đáy vùng nhìn y=168 là 15 px. Ô nhập giữ focus. Enter gửi “Mình cùng ngắm tuyết nhé!” tới bóng thoại bên kia. |

### Chạy lại

Node 24.18.0, Playwright có sẵn trên máy, một Chromium headless 158.0.8127.18 với hai browser context cảm ứng DPR 2. Script tự mở `server/room.mjs` và Vite preview, cần cổng 5191 trống. Lần đầu cổng bận, đã chạy lại khi cổng trống, không dừng tiến trình khác. Trước và sau đều chạy `npx vite build` rồi `node tests/e2e/network.mjs social` ở gốc repo. Bản trước dùng script gốc tại `d803328`.

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
npx vite build
node tests/e2e/network.mjs social
```

```text
Trước:
dist/assets/index-JMPVb9Dl.js                   646.94 kB │ gzip: 251.07 kB
✓ built in 1.52s
social RECORDED two players, wave, hug, chat unavailable console groups: 24

Sau:
social RECORDED chat and mic on both pages, two players, wave, hug accepted and controls restored, chat in both directions, touch hold and quick phrase delivered, latest message visible and Enter delivered above simulated keyboard console groups: 25
```

Lần đầu `node --test` đạt 90, lỗi 1 vì `tools/vrm/codec.mjs` không tìm thấy `sharp`. `npm ls --depth=0` xác nhận thiếu cả `@gltf-transform/core` và `@gltf-transform/extensions`. Khôi phục từ cache theo lock bằng `npm install --offline --no-save --ignore-scripts --no-audit --no-fund` trong `node_modules` riêng: thêm 8 gói, không thay phiên bản, không sửa manifest hay lock. Các lệnh kiểm tra sau đều exit 0:

```text
$ node --test src/social/hud.test.mjs src/social/scene.test.mjs src/net/net.test.mjs server/room.test.mjs
ℹ tests 40
ℹ suites 0
ℹ pass 40
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1563.3753

$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$ node --test
ℹ tests 99
ℹ suites 0
ℹ pass 99
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9043.8977

$ npx vite build
dist/assets/index-CVooNDiq.js                   680.25 kB │ gzip: 265.03 kB
✓ built in 671ms
```

Tổng dung lượng `dist/assets` theo đuôi tệp, cộng byte gốc và `node:zlib.gzipSync` từng tệp:

| Loại | Trước (gốc / gzip) | Sau (gốc / gzip) | Tăng (gốc / gzip) |
| --- | ---: | ---: | ---: |
| JS | 1.647.333 / 507.545 | 1.680.648 / 521.400 | 33.315 / 13.855 |
| CSS | 63.417 / 15.825 | 71.511 / 17.523 | 8.094 / 1.698 |

`src/social/scene.test.mjs` đo hình học Q khi có tuyết vỡ, hai vòng mic, người tuyết J và năm lời khắc. Đây là số lệnh vẽ/tam giác của hiệu ứng Q, không phải toàn cảnh hay chi phí thường trực khi chat. HUD dùng DOM.

```text
tier 0: splat+rings 2/964, J 1/4348, fallback 4348, total 8/5392, CPU median 0.0207 ms
tier 1: splat+rings 2/3964, J 3/11540, fallback 6582, total 10/15584, CPU median 0.0185 ms
tier 2: splat+rings 2/11524, J 3/11540, fallback 11036, total 10/23144, CPU median 0.0181 ms
```

## Not verified / risks

- Headless không có bàn phím hệ điều hành. `tests/e2e/network.mjs:84` đo sau khi mô phỏng `visualViewport.height=156`, `offsetTop=12` rồi khôi phục. Chưa kiểm IME iOS/Android thật, thu mic, đàm thoại WebRTC qua hai mạng hoặc FPS điện thoại. Không cấp quyền thu âm.
- Lượt cuối có 25 nhóm cảnh báo, không có `pageerror`, console error hay HTTP lỗi trong log. `THREE.Clock` và cảnh báo hẹn giờ GLB cũng có ở bản trước. Trang thứ hai ghi 12 lần `GL_INVALID_VALUE: glGetProgramiv` trong một nhóm; QA từng ghi nhận ở `lanes/V-qa/result2.md:117`. Chưa xác định nguyên nhân, không đổi renderer hoặc loader trong Q.

## Requests to coordinator

Không cần chèn thêm factory hoặc hook mạng. Sau khi ghép, chạy lại lệnh `social` trên bản build chung và kiểm bàn phím, quyền mic trên hai máy thật qua HTTPS.
