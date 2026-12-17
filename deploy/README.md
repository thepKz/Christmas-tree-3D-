# Đưa Giáng sinh của hai ta lên VPS

Mỗi tên miền phục vụ **một bộ quà** ở đường dẫn `/`. Chỉ chạy `publish` khi đã duyệt phát hành. Dùng VPS riêng, tài khoản thường có `sudo`, bản sao mã nguồn riêng và một tiến trình phát hành tại một thời điểm. Không chép `.env`, khóa, bản sao lưu hoặc thư mục phòng vào `public/`.

## Dựng và kiểm tra không cần VPS

Từ thư mục gốc, dùng Node 24 và Bash. Chỉ cài lại phụ thuộc trên bản sao riêng, không chạy `npm ci` trên `node_modules` dùng chung.

```sh
npm ci --ignore-scripts
npm ci --prefix server --omit=dev --ignore-scripts
bash deploy/release.sh build
```

`build` và `publish` đều chạy `npm run build` đúng một lần (kiểm TypeScript, Vite tạo `dist/assets/` có hash). Cấu hình mặc định nhúng thiệp và hai ảnh WebP vào `dist/index.html` để hiện trước JavaScript của cảnh. Phông chữ nằm trên cùng máy chủ. Không cần cấu hình riêng hay tệp trong `lanes/`. `npm run dev` không chèn thiệp này.

`VERIFY_DIST=1 node --test src/story/postcard.test.mjs` kiểm tra chính HTML vừa dựng, không build lại. Script dừng trước khi đóng gói nếu thiếu thiệp hoặc còn liên kết Google Fonts.

`node deploy/prepare.mjs` kiểm tra quà, đóng dấu `dist/sw.js`, tạo `.gz` và `.br` cạnh tệp văn bản/wasm công khai và in MB từng thư mục. Bản nén không nằm trong danh sách offline. Sau mỗi lần chạy Vite riêng phải kiểm tra và đóng gói lại. Không xuất bản `dist/` chưa đóng dấu.

Bước cuối `node deploy/local.mjs` mở hai cổng ngẫu nhiên trên loopback, dùng máy chủ phòng thật, thư mời tạm và HTTP mô phỏng các quy tắc tĩnh của Nginx. Nó kiểm tra cả 403 lẫn 200 của quà rồi tự đóng. Không thay thế kiểm thử TLS, WebSocket và systemd trên VPS. Vite dev/preview hoặc host tĩnh thông thường **không bảo vệ `/gift/`**.

## Chuẩn bị Ubuntu 24.04 LTS một lần

Trỏ DNS A về VPS, chỉ khai báo AAAA khi IPv6 hoạt động. Cho phép TCP 80/443 và giữ đường quản trị SSH. Không mở 8787. Thay tên miền sau bằng tên thật, không có giao thức hay đường dẫn. Giữ cùng biến `DOMAIN` cho các bước tiếp theo.

```sh
export DOMAIN=qua.example.com
sudo apt update
sudo apt install -y ca-certificates curl gnupg git software-properties-common
sudo add-apt-repository -y universe
sudo install -d -m 0755 /etc/apt/keyrings
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
sudo chmod 644 /etc/apt/keyrings/nodesource.gpg
echo 'deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main' | sudo tee /etc/apt/sources.list.d/nodesource.list
sudo apt update
sudo apt install -y nodejs nginx libnginx-mod-http-brotli-static certbot
/usr/bin/node -v
sudo useradd --system --user-group --home-dir /var/lib/giang-sinh --shell /usr/sbin/nologin giang-sinh
sudo nginx -t
sudo systemctl enable --now nginx
sudo certbot certonly --webroot -w /var/www/html -d "$DOMAIN" --deploy-hook 'systemctl reload nginx'
sudo certbot renew --dry-run
```

Dùng Nginx từ Ubuntu có `http_auth_request`, `http_gzip_static` và module `brotli_static` đã nạp. Lần xin chứng chỉ đầu dùng site mặc định của Ubuntu phục vụ `/var/www/html`. Site mới giữ `/.well-known/acme-challenge/` ở đó để gia hạn, chuyển phần còn lại sang HTTPS. Nếu không có module hoặc DNS chưa đúng, xử lý trước khi tiếp tục. Không bỏ kiểm quyền để khắc phục lỗi 403/500.

## Phát hành và cập nhật quà

Chép bản mã nguồn được duyệt vào thư mục riêng ngoài web root, giữ hai lockfile. Không chép `node_modules` từ máy khác. Trong thư mục gốc của bản này:

1. Sửa `public/gift/config.json` bằng UTF-8. Giữ cấu trúc mẫu: `herName`, `fromName`, `initials`, `letter` là danh sách đoạn văn không rỗng, `finale`, `memories`. `passcode` là chuỗi, ví dụ cần giữ số 0 đầu; bỏ trường hoặc để `""` để bỏ lời nhắc.
2. Đặt ảnh, video và ảnh bìa trong `public/gift/`. Mỗi kỷ niệm có `type` là `image` hoặc `video`, `src` tương đối như `m1.jpg` hoặc `v1.mp4`, `caption`, tùy chọn `poster`, `date`, `place`. `music` nếu có cũng tương đối với thư mục này. Dùng tên tệp trung tính, đúng chữ hoa/thường. **Tên tệp có thể xuất hiện trong JS và worker công khai.** Chỉ giữ tệp muốn chia sẻ. Đừng commit nội dung riêng tư.
3. Kiểm tra đúng mã nguồn và đúng quà, sau đó chạy một lệnh cho cả lần đầu lẫn cập nhật:

```sh
bash deploy/release.sh publish "$DOMAIN"
```

Script cài phụ thuộc theo lockfile, dựng, chạy smoke cục bộ rồi tạo bản riêng trong `/srv/giang-sinh/releases/<ID>`. Nó đổi liên kết `current`, cài site `/etc/nginx/sites-enabled/giang-sinh` và unit `/etc/systemd/system/giang-sinh.service`, kiểm `nginx -t`, khởi động lại phòng và nạp lại Nginx. Chỉ `current/dist/` được phục vụ. Máy chủ phòng cần cả `room.mjs`, `social.mjs`, `social-rules.ts` và `ws`. Mỗi lần khởi động lại ngắt kết nối đang mở trong chốc lát. Không sửa trực tiếp tệp trong `current`.

## Tạo liên kết riêng

Chạy trong terminal riêng, không ghi lại đầu ra. Unit và lệnh dưới dùng cùng tài khoản, đúng `ROOM_DIR` bền vững do systemd tạo và cùng `ROOM_ORIGIN`.

```sh
sudo -u giang-sinh env ROOM_ORIGIN="https://$DOMAIN" ROOM_DIR=/var/lib/giang-sinh/rooms \
  /usr/bin/node /srv/giang-sinh/current/server/room.mjs --new
```

Gửi kín nguyên liên kết `/?r=<id>#k=<khóa>` cho người nhận. Phần sau `#` không đi trong URL HTTP. Client dùng khóa để chứng minh quyền vào phòng qua HMAC với nonce trên `wss://<tên miền>/ws`, đồng thời tạo HMAC riêng trong cookie phiên `ct_gift` giới hạn `/gift/`. Nginx hỏi nội bộ `/verify-gift` trước khi phục vụ cả cấu hình lẫn ảnh/video. Thiếu quyền trả 403, mất dịch vụ thì đóng quyền truy cập. Không ghi log cookie, khóa hay toàn bộ URL. Mật mã trong cấu hình chỉ là bước mở quà trên giao diện, **không thay thế liên kết riêng**.

Mỗi lần `--new` tạo thêm phòng, không thu hồi phòng cũ. Mọi phòng hợp lệ đọc cùng bộ quà. Tối đa hai người đồng thời trong một phòng, không giới hạn số người từng xem. Tab cùng hồ sơ có thể thay nhau. Để thu hồi, quản trị viên chuyển tệp đúng ID ra khỏi `rooms/` vào nơi riêng và chạy `sudo systemctl restart giang-sinh`. Không cần khởi động lại khi chỉ tạo link. Nếu cần TURN cho thoại, đặt `ROOM_TURN_URL` và `ROOM_TURN_SECRET` trong `/etc/giang-sinh/turn.env` do root giữ, quyền 0600, rồi khởi động lại dịch vụ.

## Kiểm tra và khôi phục

```sh
node deploy/smoke.mjs "https://$DOMAIN"
sudo systemctl status giang-sinh --no-pager
sudo journalctl -u giang-sinh -n 30 --no-pager
readlink /srv/giang-sinh/current
ls /srv/giang-sinh/releases
```

- Smoke chỉ nhận origin, không truyền link mời. Nó kiểm tra HTML, worker đã đóng dấu, JS immutable với cả Brotli/gzip, cấu hình 403 khi chưa mời, GLB thật, WebP, lỗi 404 và phân biệt điều hướng HTML với JSON. Mở link trên hai hồ sơ riêng để kiểm thêm cấu hình 200, tua video 206, `/ws` 101 và kết nối lại. Nginx giới hạn bắt tay theo IP, không giới hạn khung hình WebSocket. Nếu có proxy phía trước, chỉ tin IP do proxy đã xác thực cung cấp và không cache chung `/gift/`.
- Chỉ `/assets/` có hash được lưu bất biến một năm. Model, texture, nhân vật và nhạc công khai giữ bảy ngày. Quà luôn phải kiểm tra lại; HTML và worker không được dùng bản HTTP cũ. Chỉ đường dẫn HTML một đoạn, không đuôi như `/noel` mới nhận trang thay thế vì Vite dùng URL tương đối. Tài nguyên thiếu trả 404.
- Sau cập nhật, đóng các thẻ cũ rồi mở khi có mạng. Đợi tải xong trước khi thử offline. Thiết bị có thể giữ bản sao quà cả sau thu hồi; xóa dữ liệu trang trên máy đó nếu cần. Trình duyệt có thể tự dọn cache và phòng không hoạt động khi ngoại tuyến.
- Script thử khôi phục bản trước nếu kích hoạt hoặc smoke thất bại. Kiểm tra `current` và trạng thái hai dịch vụ. Để quay lại thủ công, lấy đúng ID thư mục cũ từ `ls`, chạy `bash deploy/release.sh rollback 20261217T120000Z` với ID thật. Thao tác này khôi phục cả nội dung quà, mã máy chủ và cấu hình tương ứng, **không** thay kho phòng, chứng chỉ hoặc bí mật TURN. Giữ các bản cũ và bản sao phòng ở nơi có kiểm soát truy cập.
