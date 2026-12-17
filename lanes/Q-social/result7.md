# Q-social vòng 7: ba nút khi đi cùng nhau

Nhánh `lane/q-social`, nền `0b0da26`. Ở 667×375 và 844×390, khi hai người ở gần và chưa chọn hành động, góc phải dưới giảm từ **9 xuống 3** nút: Vẫy tay, Nhảy và Cùng nhau. Chạm tim chỉ mở vòng, không tự gửi lời mời.

## Done

- `src/social/hud.ts:170`, `:235`, `:338`, `:422` và `src/social/social.css:104`: với chiều cao tối đa 430 px, sáu hành động dùng chung một mặt tròn. Từ trên theo chiều kim đồng hồ: Ôm nhau, Nắm tay, Khiêu vũ, Ngồi bên nhau, Ném tuyết và Chụp ảnh. Chạm biểu tượng hoặc vùng quạt. Nút giữa giữ Đắp người tuyết, Thả đèn trời và Viết lên tuyết. Khi chọn, ẩn hai nút di chuyển bên phải, tim đổi thành nút đóng. Chạm ngoài, Escape, mất focus cửa sổ, ra ngoài tầm, mở bảng khác hay nhận lời mời đều thu vòng. Không thay cơ chế đồng ý của hai bên. Trên 430 px vẫn là cung trực tiếp.
- `src/social/motion.ts:66`, `:146`, `:163` và `src/social/index.ts:211`: gợi ý mặc định là Ôm nhau. Khi có ghế cách điểm ngồi dưới 2,35 m, biểu tượng trong tim, tên truy cập và ô đỏ cùng chuyển sang Ngồi bên nhau. Dùng lại ghế trong `layout`, kiểm tại trung điểm hai người như lời mời trên máy chủ hoặc vị trí người chơi khi đi với bạn đồng hành. Giữ ngưỡng tương tác 1,5 m.
- Dùng `.qs-icon`, `data-action`, `--winter-crests`, `--winter-signs` của U ở mật độ màn hình tương ứng. Không sinh thêm ảnh astra-local: viền và biểu tượng có sẵn cả bản 2x, hình tim là SVG. Không thêm texture, dependency, vòng render hay thay đổi mạng.
- `src/social/hud.test.mjs:131`, `src/social/scene.test.mjs:62`: kiểm trạng thái, chuyển ngữ cảnh khi vòng vẫn mở, cách tính ghế, mất tầm, đóng và đổi kích thước. `tests/e2e/network.mjs:31` cập nhật riêng ca `social`. `src/social/proof.mjs:19` cập nhật cách tìm và mở nút trong kịch bản cũ.

## Evidence

Đã xem ảnh trong `lanes/review/` qua ba bảng ghép, đối chiếu `hud-v2-667x375.jpg`, `r5-q-social.jpg`, `r6-walk-jump-667.jpg` và mở riêng [ảnh lỗi 667](../review/r8-social-arc-667.jpg). Ở lần thử đầu viền vòng sát nút đóng. Đã tách ra, xem lại **11 ảnh thật** sau đây từ bản build cuối, không ghép thêm HUD.

| Trạng thái | 667×375 | 844×390 |
| --- | --- | --- |
| Hai người ở gần | [Ba nút](shots/r7/social-near-667.jpg) | [Ba nút](shots/r7/social-near-844.jpg) |
| Mở vòng, gợi ý ôm | [Sáu ô](shots/r7/social-wheel-667.jpg) | [Sáu ô](shots/r7/social-wheel-844.jpg) |
| Đứng cạnh ghế | [Ghế trong tim](shots/r7/social-bench-667.jpg) | [Ô dưới sáng lên](shots/r7/social-bench-844.jpg) |

- [Cận tim 2x](shots/r7/social-near-detail.png) và [cận vòng 2x](shots/r7/social-wheel-detail.png): cắt trực tiếp từ trang ở DPR 2. Nhìn rõ hình đôi trong tim, ngôi sao ở 12 giờ, viền vàng tách khỏi nút đóng. Ảnh toàn màn hình dùng pixel CSS.
- [Lời mời](shots/r7/social-invite.jpg), [sau khi đồng ý](shots/r7/social-hug.jpg), [bàn phím mô phỏng](shots/r7/social-keyboard-sim.jpg). Hai bên nhận lại điều khiển sau khi ôm và sau khi từ chối ngồi. Nhật ký vẫn thấy dòng cuối, đáy form 153 px nằm trên đáy viewport 168 px.
- [JSON của E2E](shots/r7/social.json): cả hai cỡ có **0 cặp vùng chạm chồng nhau** trong cụm hành động. Tâm mọi nút trúng chính nút đó qua `elementFromPoint`. Khi thu: 50, 70, 54 px. Khi mở: sáu nút phẳng 54×54 px trên một vòng đường kính 211 px, hai nút có khung riêng là Thêm và Đóng. Viền vòng cách nút đóng 10 px. Kiểm cả menu phụ, bộ lọc ảnh, vẫy tay, chat hai chiều, giữ để gửi câu nhanh, mốc 430 / 431 px và trở lại 375 px.

### Chạy lại và đuôi lệnh

Node 24.18.0, Playwright trên máy, cổng 5191. Một Chromium headless 158.0.8127.18 mỗi lượt, hai context cảm ứng DPR 2 trong một phòng tạm, Vite preview trên `dist`, không dùng plugin thử. Trang đầu 844×390, trang hai mở ở 915×412 và đổi sang 667×375 để đo và chụp. Ca ghế đặt vị trí hai người bằng `__ctx.player.position` gần ghế phía đông bắc, không ép trạng thái gợi ý hay giả lập socket.

```text
$ node --test src/social/hud.test.mjs src/social/scene.test.mjs src/net/net.test.mjs server/room.test.mjs
ℹ tests 42
ℹ suites 0
ℹ pass 42
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1784.8837

$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$ node --test
ℹ tests 123
ℹ suites 0
ℹ pass 123
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10707.3493

$ npx vite build
dist/assets/index-DcDoBmgK.js                   706.98 kB │ gzip: 273.35 kB
✓ built in 567ms

$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node tests/e2e/network.mjs social
social RECORDED chat and mic on both pages, compact arc 844x390, compact arc 667x375, two players, wave, hug accepted and controls restored, chat in both directions, touch hold and quick phrase delivered, latest message visible and Enter delivered above simulated keyboard, bench suggestion, sit invite declined, controls restored, 430 compact, 431 direct, 375 collapsed console groups: 25
```

Tất cả lệnh trên exit 0. `git diff --check` sạch. `impeccable detect --json src/social/hud.ts src/social/social.css` trả `[]`.

Tổng byte trong `dist/assets` trước và sau, cộng theo đuôi tệp, gzip từng tệp bằng `node:zlib.gzipSync`:

| Loại | Trước (gốc / gzip) | Sau (gốc / gzip) | Tăng (gốc / gzip) |
| --- | ---: | ---: | ---: |
| JS | 1.745.341 / 547.195 | 1.746.673 / 547.646 | 1.332 / 451 |
| CSS | 82.108 / 20.520 | 84.472 / 21.056 | 2.364 / 536 |

Vòng dùng DOM nên không thêm draw call hay tam giác WebGL. `src/social/scene.test.mjs` đếm riêng hiệu ứng Q với tuyết vỡ, hai vòng mic, người tuyết J và năm lời viết, không phải cả cảnh:

```text
tier 0: splat+rings 2/964, J 1/4348, fallback 4348, total 8/5392, CPU median 0.0159 ms
tier 1: splat+rings 2/3964, J 3/11540, fallback 6582, total 10/15584, CPU median 0.0177 ms
tier 2: splat+rings 2/11524, J 3/11540, fallback 11036, total 10/23144, CPU median 0.0171 ms
```

## Not verified / risks

- Lượt đầu ghi HTTP 503 cho `enamel@2x.webp` và `garland@2x.webp` trên hai trang. Cả hai tệp có trong `public/ui` và `dist/ui`. Lượt cuối không có HTTP lỗi, console error hay `pageerror`. Vẫn có 25 nhóm cảnh báo gồm `THREE.Clock`, GLB timeout và 12 lần `GL_INVALID_VALUE: glGetProgramiv` ở trang hai. Cùng loại cảnh báo đã ghi trong `result6.md`. Không đổi service worker, renderer hay loader.
- Chưa đo FPS máy thật, vùng khuyết màn hình thật, IME hệ điều hành hay gọi mic. Đã kiểm vị trí và tâm chạm của cả sáu lựa chọn, nhưng không chạy lại trọn bộ chín hoạt cảnh trong `src/social/proof.mjs`. E2E vòng này chạy ôm, từ chối ngồi, mở bộ lọc và menu phụ.

## Requests to coordinator

Không cần thay đổi hợp đồng tích hợp. Sau ghép, chạy lại `node tests/e2e/network.mjs social` trên build chung và kiểm vùng an toàn trên điện thoại ngang, nhất là khi tai thỏ bên phải.
