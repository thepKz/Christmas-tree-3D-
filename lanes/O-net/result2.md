# Lane O-net result 2

Windows, Node v24.18.0, Chromium 158.0.8127.18 headless, RTX 3060. Nhánh `lane/o-net`, mốc trước sửa `d803328`. Mỗi lượt chạy một Chromium.

## Done

- V04: `src/net/boot.ts:8`, `:68`, `:130` tải thư với `priority: 'high'` sau bước cấp cookie và trước khi đăng ký worker. Dùng chung promise trong thẻ, không đợi bấm mới tải. Tối đa 3 lượt mỗi đợt, dừng khi 401/403, bỏ promise lỗi. Nút **Thử lại** ngay trong hộp thoại, vẫn cần đúng mật mã. Không đưa nội dung thư vào localStorage hay bundle.
- `public/sw.js:21`, `:45`, `:107` ưu tiên cấu hình khi làm ấm cache, vẫn kiểm tra mạng trước khi đọc quà. Lỗi mạng, 5xx hoặc 200 trả HTML không ghi đè bản thư tốt; không dùng cache thay cho 403.
- V05: `public/sw.js:101`, `:119` trả HEAD của GLB bằng header của GET trong cache, thân rỗng. Nếu chưa có thì gửi HEAD thực, không dùng nó ghi đè GET. Không sửa loader dùng chung. Ảnh đối chứng còn cho thấy mất khung nút và icon: `src/net/boot.ts:35`, `public/sw.js:9`, `deploy/stamp-sw.mjs:12` thêm `ui/`, `icons/`, manifest và giữ khóa `@2x` đúng URL CSS.
- Nhãn: `src/net/index.ts:33` đặt text của nút và `aria-label` của vùng thư theo `ctx.config.herName` trước khi tách nhánh solo, giữ SVG và listener. `src/net/net.css:79` giới hạn độ rộng cho tên dài. `rg -n '\bEm\b' src` xác định hai placeholder nhận thư trong `src/story/view.ts:71` và `:74`; cập nhật cả hai lúc chạy, không sửa tệp lane G. `src/main.ts:28`, `src/props/welcome.ts:113`, `src/particles/lettering.ts:13` chỉ dùng tên dự phòng. `src/social/hud.ts:349` phân biệt vai nói Em/Anh, không phải người nhận thư. Không thay đại từ trong nội dung quà.

## Evidence

[Ảnh Chromium 844×390](offline-review.webp), từ trên xuống: **offline trước sửa**, **online sau sửa**, **offline sau sửa**. So sánh mặt tiền, bệ tròn, quà, viền nút và tên người nhận. Vị trí tuyết, đèn bay thay đổi theo thời gian.

### Chạy lại QA trên cả hai bản

```powershell
npx vite build
node deploy/stamp-sw.mjs
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node tests/e2e/network.mjs slow offline
```

```text
Trước (a1d8657495bd8e764c11):
offline RECORDED SW and media cached, offline reload and reveal, offline video console groups: 56
slow RECORDED 3G loading, skip, quick letter response, network recovery console groups: 5
Sau (3552736a094069918b73), exit 0:
offline RECORDED SW and media cached, offline reload and reveal, offline video console groups: 15
slow RECORDED 3G loading, skip, quick letter response, network recovery console groups: 5
```

`RECORDED` không tự kiểm tra nội dung hay số nhà. Đã so JSON với `public/gift/config.json` và assert thêm `onlineGLB === offlineGLB && offlineGLB > 0`, `fromWorker`, `!cache.hasSocket`.

| Chỉ số | Trước | Sau |
| --- | ---: | ---: |
| 3G 400 ms, 50.000 byte/s, tắt SW và HTTP cache: bấm Vào luôn, progress = 0 | 42.717 ms | 42.630 ms |
| Khớp nguyên văn 4 đoạn và chữ ký, 222 ký tự | Có | Có |
| `scene-ready` từ đầu điều hướng sau khôi phục mạng | 49.070 ms | 49.284 ms |
| Nhà `house_*/glb` online → offline | 6 → 0 | 6 → 6 |
| Số mục cache, gồm 23 GLB | 119 | 164 |
| Nhóm request cùng origin lỗi trong log, trong đó HEAD GLB | 29 (11) | 0 (0) |

V04 xảy ra gián đoạn: lần 3G trước sửa ở đây **không** tái hiện lỗi trong ảnh QA. Đã tái hiện bằng `node src/net/letter.e2e.mjs` trên dist gốc: từ request model đầu tiên, chặn riêng `gift/config.json`, tắt SW, kích hoạt handler bỏ qua không đợi timer. Dist cũ in `config requests after disconnect: 1 passcode prompt: false`, assert `1 !== 0`. Dist mới, exit 0:

```text
config requests after disconnect: 0 passcode prompt: true
PASS: offline quick letter, wrong code rejected, correct code opens full text
PASS: dock and accessible name: Thư gửi Mây
PASS: 503 retries, in-place recovery, passcode still required
```

V05: bản này đo 6 instance chi tiết thay vì 9 ở ảnh QA cũ. Probe bổ sung tại worktree `node assets-src/O-net/check.mjs` (cục bộ, không đưa vào bundle), đọc scene ở cùng góc, kiểm HEAD, Range, tua video thật và click nút bằng accessible name. Kết quả:

```text
online {"house":6,"lod":2,"giftTris":20647,"memories":6,"cam":["-1.0","4.4","16.8"],"read":"Thư gửi Công Túa","aria":"Thư gửi Công Túa"}
offline {"house":6,"lod":2,"giftTris":20647,"memories":6,"cam":["-1.0","4.4","16.8"],"read":"Thư gửi Công Túa","aria":"Thư gửi Công Túa"}
HEAD and Range [ 200, 'model/gltf-binary', 0, 206, 'bytes 32768-33023/358926', 256 ]
seeked {"target":4.199999999999999,"time":4.199999,"duration":6}
letter opened
```

Không cắt chữ ở 844×390, 667×375, 1024×768. 375×812 và 320×568 có lớp nhắc xoay ngang; chỉ kiểm DOM nằm dưới lớp này (khoảng cách hai nút 38 và 9 px). Log và ảnh thô cục bộ: `assets-src/O-net/r2-before/`, `assets-src/O-net/r2-after/`. Lần đầu chạy lại gặp cổng 5191 bận; kết quả sau sửa lấy từ lần chạy lại thành công, không dùng log cũ.

### Build và kiểm thử

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

npx vite build
dist/assets/meshopt_decoder.module-DJFPZKxS.js   26.46 kB │ gzip:   7.28 kB
dist/assets/GLTFLoader-LuQok_bL.js               50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js    147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BXND32iZ.js                   649.21 kB │ gzip: 251.64 kB
✓ built in 460ms

node deploy/stamp-sw.mjs
sw 3552736a094069918b73: index.html + 163 resources

$env:VERIFY_DIST='1'; node --test server/room.test.mjs server/sw.test.mjs src/net/net.test.mjs
✔ SW: all stamped dist resources readable byte for byte offline (265.2002ms)
ℹ offline 164/164, 3552736a094069918b73
ℹ tests 37
ℹ suites 0
ℹ pass 37
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 941.8163

npm run check:dau
check-dau: 0 hits
```

Trước bản sửa worker, `node --test server/sw.test.mjs` với ca mới: 1 đạt, 3 lỗi. Sau sửa 4/4, thêm kiểm dist là 5/5. Entry JS 646,94 → 649,21 kB (+0,57 kB gzip), CSS 63,41 → 63,74 kB (+0,07 kB gzip). Tier 0/1/2 của O-net không thêm draw call hay tam giác: solo 0/0, khi phải vẽ sprite 1/2 (một Sprite, `geometry.index.count / 3`). Không cần tạo texture mới: khôi phục đúng tài nguyên gốc, không đổi mô hình hay vật liệu.

## Not verified / risks

- Không thử máy thật, VPS, HTTPS/nginx hoặc thu hồi link. Lần đầu nếu chưa hề nhận được cấu hình hợp lệ và mất mạng thì cần kết nối lại và thử lại. Worker không lưu URL ngoài origin: offline còn một request `fonts.gstatic.com` lỗi; ảnh không khẳng định đồng nhất từng pixel. 3G lạnh có timeout pine, cabin và gifts ở cả hai bản, khác với mở lại khi cache đã ấm.
- Đã thấy nút kỷ niệm có focus gần nút toàn màn hình sau khi đóng video bằng Escape trong probe resize, ngoài phạm vi O. Không thay lớp xoay màn hình hay HUD lane khác.

## Requests to coordinator

- Chạy `node deploy/stamp-sw.mjs` sau build chính. `src/main.ts:33` vẫn có loader cấu hình riêng, nên lần đầu có thể có thêm GET nhỏ cho thư nhanh. Muốn gộp hoàn toàn cần dùng chung promise ở entry do điều phối sở hữu. Không thay `main.ts`, `core`, `story`, `social` hoặc các kịch bản QA. Khi ghép Q giữ cả `addressLetter` và phần nối social trong `src/net/index.ts`.
