# Đưa lên VPS

1. Trên máy: `npm ci && npm run build` (ra thư mục `dist/`).
2. Chép `dist/` lên VPS, ví dụ `rsync -az --delete dist/ user@vps:/var/www/giang-sinh/dist/`.
3. nginx: dùng `deploy/nginx.conf` (sửa `server_name`, `root`), rồi `certbot --nginx -d <tên miền>` để có HTTPS.
4. Server phòng hai người (lane O, khi có): `node server/room.mjs` chạy sau pm2/systemd, cổng 8787, nginx chuyển `/ws` vào.

Chính sách cache: file trong `/assets/` có hash nên cache vĩnh viễn; model, texture, nhạc cache 7 ngày rồi kiểm ETag;
ảnh kỷ niệm, lá thư, `index.html` và `sw.js` luôn kiểm lại, nên sửa lời thư là thấy ngay.
