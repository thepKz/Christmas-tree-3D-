# Đưa lên VPS

1. Máy build riêng, Node 24: `npm ci && npm run build && node deploy/stamp-sw.mjs`. Bước cuối băm cả nội dung file không đổi tên, đóng dấu `dist/sw.js` và lập danh sách tải offline. Chạy lại sau mỗi lần đổi quà. Không dùng `npm ci` trên `node_modules` dùng chung của các lane.
2. Chép **chỉ** `dist/` vào web root, ví dụ `/var/www/giang-sinh/dist/`. Chép `server/room.mjs`, `server/package.json`, `server/package-lock.json` vào thư mục `server/` bên ngoài web root. Không chép `.env`. Chạy `npm ci --prefix server --omit=dev --ignore-scripts` trên VPS.
3. Dùng cùng tài khoản dịch vụ, cùng `ROOM_DIR` và `ROOM_ORIGIN` trong terminal tạo link và trong systemd/pm2. Thay `example.com` bằng đúng tên miền HTTPS, không có đường dẫn phụ. Server chỉ lắng nghe ở `127.0.0.1:8787`, không mở cổng đó ra Internet. Đặt `ROOM_DIR` ở đĩa bền vững, riêng cho tài khoản dịch vụ, ngoài `dist/` và ngoài Git.

```sh
export ROOM_ORIGIN=https://example.com
export ROOM_DIR="$HOME/.giang-sinh/rooms"
node server/room.mjs
```

4. nginx cần `http_auth_request_module` và `http_mp4_module`. Dùng `deploy/nginx.conf`, sửa `server_name`, `root`, kiểm `nginx -t`, cài HTTPS với `certbot --nginx -d <tên miền>`, chuyển HTTP sang HTTPS. Giữ nguyên `/ws`, `/_gift_access` và `location ^~ /gift/`. Không log cookie, header xác thực hay toàn bộ URL ở frontend. Không dùng CDN lưu chung `/gift/`. Nếu có proxy trước nginx, cấu hình real IP chỉ từ proxy tin cậy.
5. Tại terminal riêng, cùng thiết lập ở bước 3: `node server/room.mjs --new`. Gửi nguyên liên kết cho một người, bao gồm `#k=...`. Không đưa đầu ra lệnh này vào log. Không cần khởi động lại dịch vụ. Mỗi lần chạy tạo thêm một phòng, **không** hủy phòng cũ. Muốn thu hồi, chủ VPS chuyển tệp mang tên ID khỏi thư mục phòng và khởi động lại dịch vụ để ngắt các phiên cũ.

## Quyền riêng tư và offline

- Một VPS/host phục vụ **một bộ quà**. Mọi link hợp lệ trên host đọc cùng bộ quà. Hạn mức hai người áp dụng cho phòng realtime, không phải hai danh tính cố định hay số người từng xem. Tab cùng hồ sơ trình duyệt dùng cùng ID, tab mới thay tab cũ. Thử hai người bằng hai hồ sơ tách biệt.
- Khóa gốc nằm ở fragment. WebSocket xác thực bằng HMAC theo nonce, phòng và ID. HTTPS dùng một HMAC khác trong cookie phiên `ct_gift` chỉ trên `/gift/`. Cookie là quyền đọc quà, giữ kín như liên kết. nginx gọi nội bộ `/verify-gift`; không hợp lệ trả 403. Thiếu dịch vụ kiểm quyền, lần đầu chỉ có thể dùng quà dự phòng, không tự mở dữ liệu riêng. Vite dev/preview hoặc host tĩnh không qua cấu hình nginx này **không bảo vệ `/gift/`**.
- Cache HTTP: `/assets/` có hash, model/texture/nhạc cache 7 ngày, thư/ảnh cần kiểm lại. Worker chỉ đăng ký ở build production chạy HTTPS hoặc localhost. Worker ưu tiên mạng cho trang và quà, ưu tiên cache cho tài nguyên 3D. Sau deploy đóng các thẻ cũ và mở lại khi có mạng. Chờ cài đặt, kiểm cache đủ tệp trước khi ngắt mạng. Dung lượng thiết bị, chế độ riêng tư hoặc trình duyệt xóa cache có thể buộc tải lại. Không có phòng khi offline.
- Thiết bị đã mở quà có thể giữ bản sao offline kể cả sau khi thu hồi link. Chỉ dùng trên thiết bị riêng. Xóa dữ liệu trang để bỏ bản sao. Không coi mật mã trên giao diện là bảo vệ phía server.

## Kiểm tra trước khi gửi

```sh
npm run typecheck && npx vite build && node deploy/stamp-sw.mjs
VERIFY_DIST=1 node --test server/room.test.mjs server/sw.test.mjs src/net/net.test.mjs
```

Không có cookie: kiểm `/gift/config.json` và một video trả 403. Với link hợp lệ: kiểm cấu hình trả 200, video tua được, WS trả 101, không có khóa trong URL request. Dùng hai hồ sơ cùng link để dạo làng, rồi một thẻ nữa trong hồ sơ đầu để kiểm tra thay thế. Kiểm tải lại offline và thử lại sau khi bật mạng.
