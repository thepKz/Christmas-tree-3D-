# Chạy phòng riêng bằng systemd

Một VPS, một tiến trình Node 24, một bộ quà cho mỗi tên miền. Hai điện thoại mở **cùng một liên kết**, bằng hai hồ sơ trình duyệt khác nhau. Nếu đã phát hành bằng `deploy/release.sh`, unit đã được cài: bắt đầu từ bước 2. Xem `deploy/README.md` để chuẩn bị DNS, HTTPS, Nginx, tài khoản hệ thống `giang-sinh` và bản phát hành.

## 1. Cài dịch vụ lần đầu nếu quản lý thủ công

Chạy từ gốc mã nguồn. Thay `qua.example.com` bằng tên miền HTTPS thật. Đường dẫn `/srv/giang-sinh/current/server` phải trỏ đến bản đã duyệt, có `room.mjs`, `social.mjs`, `social-rules.ts`, hai tệp npm và `node_modules` cài bằng `npm ci --prefix server --omit=dev --ignore-scripts` **trên bản riêng trước khi kích hoạt**. Không cài lại vào thư mục dịch vụ đang chạy.

```sh
export DOMAIN=qua.example.com
/usr/bin/node -v
id giang-sinh
sudo -u giang-sinh /usr/bin/node --check /srv/giang-sinh/current/server/room.mjs
sed "s|https://example.com|https://$DOMAIN|" deploy/giang-sinh.service \
  | sudo tee /etc/systemd/system/giang-sinh.service >/dev/null
sudo systemd-analyze verify /etc/systemd/system/giang-sinh.service
sudo systemctl daemon-reload
sudo systemctl enable --now giang-sinh.service
```

Unit dùng `StateDirectory=giang-sinh` (0700) và `UMask=0077`. Kho phòng là `/var/lib/giang-sinh/rooms`, không nằm trong thư mục web hay thư mục phát hành. Node chỉ nghe `127.0.0.1:8787`. Không mở cổng này trên firewall. `ROOM_ORIGIN` phải đúng giao thức, hostname và cổng bên ngoài, không dùng IP nội bộ. Nếu dùng TURN, đặt cấu hình trong `/etc/giang-sinh/turn.env` với quyền 0600 của root như hướng dẫn chung, không đặt khóa trong unit hoặc Git.

## 2. Kiểm tra trước khi gửi quà

```sh
sudo systemctl is-enabled giang-sinh
sudo systemctl is-active giang-sinh
sudo systemctl status giang-sinh --no-pager
sudo nginx -t
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8787/verify-gift
curl -sS -o /dev/null -w '%{http_code}\n' "https://$DOMAIN/gift/config.json"
```

Mong đợi `enabled`, `active` và **hai mã 403** khi không có quyền đọc quà. 200 không phải kết quả đúng. Dùng `deploy/nginx.conf` đã thay tên miền: `/ws` chuyển tiếp HTTP/1.1 Upgrade, giữ Origin, ghi đè `X-Real-IP`; `/_gift_access` nội bộ kiểm cookie qua `/verify-gift`. Không phục vụ `server/`, kho phòng hoặc `.env`. Không dùng Vite preview làm máy chủ công khai.

## 3. Tạo liên kết

Đặt lại `DOMAIN` nếu đã đổi terminal. Chỉ chạy trong terminal riêng, không ghi log kết quả:

```sh
sudo -u giang-sinh env ROOM_ORIGIN="https://$DOMAIN" ROOM_DIR=/var/lib/giang-sinh/rooms \
  /usr/bin/node /srv/giang-sinh/current/server/room.mjs --new
```

Gửi nguyên liên kết gồm `?r=…#k=…` qua kênh riêng. Không chụp thanh địa chỉ. Mỗi lần `--new` tạo phòng khác, không cần khởi động lại. Mở trên hai máy, chọn hai vai khác nhau, đi vài bước, gửi một tin, tắt mạng một máy rồi bật lại. Kiểm tra cả hai thấy đúng trang phục, vị trí và tin nhắn. Tab mới cùng hồ sơ thay tab cũ. Nếu chỉ một người vào, vẫn dạo làng được. Mở lần đầu cần mạng; chờ tải tài nguyên trước khi thử offline.

## 4. Vận hành và khôi phục

```sh
sudo journalctl -u giang-sinh -n 40 --no-pager
sudo systemctl show giang-sinh -p MainPID -p NRestarts -p Result
```

- Nếu sai khóa, kiểm tra liên kết còn phần `#k=…`, đúng tên miền và cùng `ROOM_DIR`. Nếu không bắt tay được, kiểm tra Origin và proxy `/ws`. Không xóa kho phòng hay bỏ kiểm quyền để sửa lỗi.
- Nếu tiến trình lỗi, systemd tự thử lại sau 3 giây. Khi cần bảo trì, chạy `sudo systemctl restart giang-sinh` rồi kiểm tra lại bước 2. Sau khi thay unit, chạy `sudo systemctl daemon-reload` trước khi restart. Không tạo liên kết mới chỉ vì restart.
- Client tự thử lại sau 1, 2, 4, 8, 16 rồi tối đa 30 giây. Không chia tải qua nhiều tiến trình: thành viên, tư thế, trang phục và tối đa 50 tin đã nhận nằm trong RAM phòng. Lịch sử chỉ trả cho ID tham gia từng tin, hết khi phòng trống hoặc tiến trình dừng. Hội thoại với bạn đồng hành khi chơi một mình không gửi cho người kia. Không lưu chat vào tệp `.snow`.
- Sao lưu kho phòng ở nơi riêng, bảo vệ như khóa. Nếu lộ link, chuyển đúng tệp ID ra khỏi kho vào nơi riêng và restart theo `deploy/README.md`. Thu hồi không xóa bản đã tải về máy người nhận. Để quay lại phiên bản cũ, dùng quy trình rollback ở cùng tài liệu.
