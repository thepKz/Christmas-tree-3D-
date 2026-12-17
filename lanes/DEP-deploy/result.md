# Lane DEP-deploy result

## Done (what, where: file:line)

- `deploy/release.sh:5` dựng bản cục bộ, `:29` tạo bản VPS từ hai lockfile, `:58` đổi symlink, kiểm cấu hình và kích hoạt, `:77` thử khôi phục nếu lỗi. Có lệnh rollback bằng ID. Không chạy publish trên máy này.
- `deploy/prepare.mjs:6` kiểm quà và đường dẫn media, đóng dấu worker, tạo Brotli và gzip bằng zlib của Node rồi báo dung lượng. `deploy/stamp-sw.mjs:10` tránh băm và tải lại các bản nén. Không thay `package.json`, Vite hay mã cảnh.
- `deploy/nginx.conf:1` cache theo URI và trạng thái, `:15` chuyển HTTP sang TLS trừ ACME, `:36` MIME, `:63` nén tĩnh, `:72` giữ auth_request cho cả quà, `:91` WebSocket có giới hạn bắt tay, `:105` phân biệt trang HTML và tệp thiếu. `deploy/giang-sinh.service:5` chạy Node 24 riêng với kho phòng bền vững.
- `deploy/smoke.mjs:4` kiểm theo origin, `deploy/local.mjs:18` HTTP loopback mô phỏng phần tĩnh, gọi máy chủ phòng thật bằng thư mời tạm. `deploy/README.md:19` hướng dẫn Ubuntu, `:44` cập nhật, `:58` mời và thu hồi, `:71` kiểm tra và rollback.
- Đã đọc `lanes/coord.md`, `lanes/DEP-deploy/BRIEF.md`. Brief không liệt kê tệp research bắt buộc. Đối chiếu `src/net/sync.ts:23`, `src/net/boot.ts:124`, `server/room.mjs:75`, `server/social.mjs:4`, worker và hợp đồng quà. Đường dẫn thực là `/ws`, không có máy chủ social thứ hai.

## Evidence

Windows, Node v24.18.0, npm 11.16.0, nhánh `lane/dep-deploy` từ `5fd9fbb`. Chỉ `npm ci --prefix server --omit=dev --ignore-scripts --no-fund --no-audit --fetch-retries=1` ở `server/` riêng chưa có `node_modules` (`added 1 package in 674ms`). Không cài lại phụ thuộc gốc.

`npm run typecheck` (exit 0):

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` (exit 0):

```text
dist/assets/three-vrm.module.min-Bujx-irF.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-lvDelpqS.js                   737.20 kB │ gzip: 283.66 kB

✓ built in 631ms
```

`bash -n deploy/release.sh` (exit 0). `bash deploy/release.sh build` chạy `npm run build`, `node deploy/prepare.mjs`, `node deploy/local.mjs` (Git Bash, exit 0). Đuôi lệnh:

```text
dist/assets/index-lvDelpqS.js                   737.20 kB │ gzip: 283.66 kB

✓ built in 643ms
sw 81cee6e4dbfcbf4daac9: index.html + 228 resources
MB (original): assets=2.241 characters=5.504 gift=1.385 icons=0.690 .=0.015 models=15.527 sound=0.940 textures=9.091 ui=1.123 wardrobe=3.219
237 files, 24 pairs | bytes: original=39734779 gzip=588113 br=542253 disk=40865145
OK / /index.html /sw.js 200 no-cache, release 81cee6e4dbfcbf4daac9
OK /assets/index-lvDelpqS.js immutable, br = gzip = identity (737209 bytes)
OK /gift/config.json private, no-cache: anonymous 403, invited 200 JSON
OK /models/cabin.glb glTF 2 (362824 bytes), WebP SHA-256, max-age=604800
OK missing GLB/WebP and internal URLs 404, /noel HTML 200 JSON 404
```

Sau `npx vite build` độc lập, chạy lại `node deploy/prepare.mjs` và `node deploy/local.mjs` cho cùng ID, dung lượng và 5 dòng OK. Đối chiếu riêng từng tệp với `node:zlib` (`brotliDecompressSync`, `gunzipSync` và `Buffer.equals`): `PASS 24 br+gzip pairs against 1918246 bytes; assets 2241092`. Chỉ cộng các bản nén khi tính đĩa, không coi đây là dung lượng tải trang đầu.

`$env:VERIFY_DIST='1'; node --test server/room.test.mjs server/sw.test.mjs src/net/net.test.mjs` (exit 0):

```text
ℹ tests 39
ℹ suites 0
ℹ pass 39
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2632.761
```

Kiểm bổ sung bằng Nginx Windows 1.30.9 trên 127.0.0.1, không dùng trình duyệt hay dev server. Bản sao QA đổi đường dẫn, chứng chỉ tự ký tạm, chỉ nghe IPv4 cổng 39561/39562, phòng thật 39563, bỏ hai dòng `brotli_static` do bản Windows không có module. `nginx.exe -t -c conf/ct-test.conf` báo `syntax is ok` và `test is successful`. Probe tạm `& ./assets-src/DEP-deploy/qa/run.ps1` (không commit, dừng Nginx sau phép thử) trả:

```text
PASS HTTPS 308/200, gzip bytes, immutable + Vary, SPA 200/404, 7 missing/internal URLs 404
PASS GLB 200/304, WebP 200, config+video 403; invited GET/HEAD 200, video Range 206 (64 bytes)
PASS WSS /ws upgrade 101 + room challenge
True
```

**Texture và chênh lệch**: một lượt Astra qua `node tools/gen-image.mjs assets-src/DEP-deploy/noel.png "..." opaque 1024x1024` cho mẫu gấm đỏ thêu kim tuyến, cành thông và tinh thể tuyết. Đã mở ảnh gốc 1254 x 1254, cắt ô trung tâm và thu bằng Pillow Lanczos, WebP q84. `public/textures/DEP-deploy/noel.webp` 384 x 384, 59.630 byte, SHA-256 `2509853d8742039e0b87178300c2a38b963a6c0b0e9b705a37f0fc13b46493ae`. Mẫu kiểm tra đường truyền ảnh, không phải thay đổi cảnh. Smoke đầu tiên phát hiện thiếu tệp này (404) vì `dist/` còn ở bản đo gốc. Dựng lại đã xác nhận đúng từng byte.

Trước thay đổi, `npm run build` rồi `node deploy/stamp-sw.mjs`: 39.675.075 byte, `dist/assets/` 2.241.050 byte, 227 tài nguyên worker. Sau: +59.704 byte trước nén = 59.630 WebP + 42 JS do `src/net/boot.ts:35` tự liệt kê tệp + 32 worker. Hai bản nén thêm 1.130.366 byte trên đĩa. Tăng **0 draw call, 0 tam giác** ở từng tier 0/1/2 vì không thêm mesh/material, không đo FPS hay tổng hình học của các lane khác.

## Not verified / risks

- Không triển khai thật. Chưa chạy `publish`/`rollback` trên Linux, systemd, Certbot, giới hạn tải theo IP hay `brotli_static` của Ubuntu. Đã kiểm Brotli qua HTTP Node và đối chiếu giải nén riêng, không suy diễn sang Nginx Windows.
- Cấu hình quà và media yêu cầu xác thực phía Nginx. Tên tệp xuất hiện trong JS/worker. Mọi link hợp lệ cùng host dùng chung một bộ quà. Cập nhật hoặc thu hồi không xóa bản offline trên máy đã mở.

## Requests to coordinator

- Không cần đổi contract. Sau khi ghép các lane, dựng lại bằng `bash deploy/release.sh build` với phụ thuộc gốc và `server/` đã cài. Không dùng đơn lẻ `vite build` làm bản phát hành cuối vì sẽ mất dấu worker và các bản nén.
- Chỉ khi được duyệt: theo `deploy/README.md`, chạy smoke HTTPS, thử hai hồ sơ, kiểm tra cập nhật/rollback trên VPS thử trước khi gửi link thật. Không đưa khóa, cookie hay URL mời vào log.
