# Q-social, vòng 5: HUD và tương tác đôi

Nhánh `lane/q-social`, nền `fecd9d3`. **Đã chạy trong Chromium bằng cấu hình Q; bản build mặc định ở nền này chưa gọi Q.** Hai điểm nối ngoài quyền ghi được mô tả ở cuối. Không đổi dependency và không đụng vào tệp dùng chung.

## Done

- `src/social/hud.ts:156`, `src/social/social.css:54`: chat bên trái thư, mic bên trái chat khi có người và trình duyệt hỗ trợ thoại. Nút nghe, ngắt thoại, lưu ảnh và dừng đều dùng SVG và tên truy cập tiếng Việt. Không thêm nhãn chữ lên HUD chơi. Lane U có thể đổi `--qs-medallion`, `--qs-rim`, `--qs-sheet` cùng các lớp `.qs-bar`, `.qs-arc`, `[data-action]`.
- `src/social/hud.ts:169` và `:227`: sáu nút đôi trực tiếp và nút ba chấm cho đắp người tuyết, thả đèn, viết lên tuyết. Cung hiện trong 1,5 m khi không có bảng mở hay hành động đang diễn ra. Trên màn hình cảm ứng, cung chừa hai nút Vẫy tay và Nhảy. `src/social/index.ts:17` theo dõi cả lúc G ẩn điều khiển đi bộ.
- `src/social/hud.ts:102`, `:180`, `:261`, `:309`: tránh hàng nút khi hai người cùng nhắn. Nhấn chat để gõ, giữ 320 ms để chọn câu, theo dõi pointerId và hủy khi mất capture. Phím T mở vòng câu; Q/E trả cho K. Khung chat dùng `data-mobile-chat` và viewport của R, không cộng chiều cao bàn phím lần hai. Có kiểm tra IME, nhấn ngắn/dài, phím và khoảng cách trong `src/social/hud.test.mjs`.
- `src/social/motion.ts:76`, `:115`: bạn đồng hành đứng chếch trước người chơi về phía cây, hướng mặt tới người chơi, tiếp tục đi theo, đáp vẫy tay và nói. Có test quay lại sau ngắt kết nối. Chỉnh góc ôm, nhịp ném của người thứ hai, tay ngoài khi chụp ảnh và góc nhìn từ trên xuống lúc viết, đắp. `src/social/effects.ts:164` đặt 15 đỉnh theo nền và lớp tuyết thật khi tạo lời nhắn, thay cho mặt phẳng bị chìm nét.
- Dùng lại ba texture astra-local của Q (giấy, tim, tuyết), 216.328 byte. Không sinh thêm ảnh: vấn đề ở vị trí, độ sâu và cử chỉ; biểu tượng cần đổi màu theo CSS và rõ ở 22 px.

## Evidence

Đã mở bảng ghép toàn bộ ảnh `lanes/review/`, đặc biệt `issue-hud-v1.png`, `hud-v2-667x375.jpg`, `r4-walk-667.jpg`, `r4-mobile.jpg`, `r3-walk-front.jpg`, `r3-walk-back.jpg` và `wip-k-faces.jpg`. Từ ảnh chạy thử đã sửa bóng chạm mic, nút hủy đè số đếm, mặt người bị tay che, chữ mất nét trên đường nối hai mặt tuyết. Đã xem lại **30 ảnh JPEG** dưới `shots/` (6.079.069 byte), gồm 14 cặp ghép đối chiếu và hai ảnh đơn:

| Tình huống | Cảm ứng 844×390 | Desktop 1366×768 |
| --- | --- | --- |
| Gần | [near-844](shots/near-844.jpg) | [near-1366](shots/near-1366.jpg) |
| Xa | [far-844](shots/far-844.jpg) | [far-1366](shots/far-1366.jpg) |
| Giữ chat / T | [phrases-844](shots/phrases-844.jpg) | [phrases-1366](shots/phrases-1366.jpg) |
| Chat hai chiều | [chat-844](shots/chat-844.jpg) | [chat-1366](shots/chat-1366.jpg) |
| Chờ / nhận lời | [invite-844](shots/invite-844.jpg) | [invite-1366](shots/invite-1366.jpg) |
| Ôm | [hug-844](shots/hug-844.jpg) | [hug-1366](shots/hug-1366.jpg) |
| Nắm tay | [hands-844](shots/hands-844.jpg) | [hands-1366](shots/hands-1366.jpg) |
| Ngồi | [sit-844](shots/sit-844.jpg) | [sit-1366](shots/sit-1366.jpg) |
| Khiêu vũ | [dance-844](shots/dance-844.jpg) | [dance-1366](shots/dance-1366.jpg) |
| Ném tuyết | [throw-844](shots/throw-844.jpg) | [throw-1366](shots/throw-1366.jpg) |
| Thả đèn | [lantern-844](shots/lantern-844.jpg) | [lantern-1366](shots/lantern-1366.jpg) |
| Viết lên tuyết | [write-844](shots/write-844.jpg) | [write-1366](shots/write-1366.jpg) |
| Đắp người tuyết | [build-844](shots/build-844.jpg) | [build-1366](shots/build-1366.jpg) |
| Chụp ảnh | [photo-844](shots/photo-844.jpg) | [photo-1366](shots/photo-1366.jpg) |
| Chơi đơn, vẫy đáp | [companion-844](shots/companion-844.jpg) | |
| Bàn phím mô phỏng | [keyboard-sim-844](shots/keyboard-sim-844.jpg) | |

**Cách chạy lại** trên máy này: Node 24.18.0, Playwright 1.65.2 có sẵn ngoài repo. Không cài gói. `src/social/proof.mjs:132` chạy Vite trên loopback với cấu hình Q, phòng tạm từ `server/room.mjs` và proxy /ws. Một Chromium headless, hai trang trong hai browser context cùng một link phòng. Đi qua Mở quà và Dạo làng, hai trang chọn hai vai khác nhau. Không giả lập gói mạng, sự đồng ý hay tư thế. Ảnh ghi vào thư mục shots; không ghi link mời. Chỉ cần đặt Q_CHROME nếu khác Chromium mặc định của Playwright.

~~~powershell
$env:Q_CHROME = "$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node src/social/proof.mjs
~~~

Đầu ra phiên thành công (exit 0):

~~~text
Chromium 158.0.8127.18
walk 844
walk 1366
{ width: 844, measured: 18, conflicts: [] }
{ width: 1366, measured: 15, conflicts: [] }
{ width: 844, measured: 20, conflicts: [] }
{ width: 1366, measured: 17, conflicts: [] }
keyboard simulation: input bottom 152 viewport bottom 168
hug ok
hands ok
sit ok
dance ok
throw ok
lantern ok
write ok
build ok
PNG [ 844, 390, 789941 ]
PNG [ 1366, 768, 2461931 ]
photo ok
far: hidden; page errors: 0
~~~

Đo giao nhau của bounding box có ít nhất một thành phần Q, ở trạng thái gần và có hai bóng thoại. Hai PNG được đọc từ blob và giải mã bằng createImageBitmap, không phải kích thước JPEG. Kiểm lời mời bằng thao tác chấp nhận từ desktop; khi hành động có nút dừng, kịch bản dừng từ desktop để thử quay lại. REPL thử ban đầu hết thời gian, đã chạy lại trọn vẹn bằng script độc lập trên.

**Kiểm tra mã** (exit 0):

~~~text
$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$ node --test src/social/hud.test.mjs src/social/scene.test.mjs
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 631.3424

$ node --test
IK peak wrist gap (m): 2.9873046363423827e-15
tier 0: splat+rings 2/964, J 1/4348, fallback 4348, total 8/5392, CPU median 0.0147 ms
tier 1: splat+rings 2/3964, J 3/11540, fallback 6582, total 10/15584, CPU median 0.0150 ms
tier 2: splat+rings 2/11524, J 3/11540, fallback 11036, total 10/23144, CPU median 0.0151 ms
ℹ tests 58
ℹ suites 0
ℹ pass 58
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1454.6046

$ npx vite build
dist/assets/index-DzJANj1p.js                 644.50 kB │ gzip: 248.29 kB
✓ built in 291ms

$ node src/social/bundle-check.mjs
base { js: 1593774, jsGzip: 486107, css: 39605, cssGzip: 10836 }
integrated { js: 1626855, jsGzip: 500495, css: 47626, cssGzip: 12704 }
delta { js: 33081, jsGzip: 14388, css: 8021, cssGzip: 1868 }

$ npx vite build --config src/social/vite.social.mjs --outDir dist/q-social
dist/q-social/assets/index-DywCNJfy.js                 677.58 kB │ gzip: 262.83 kB
✓ built in 326ms
~~~

Tổng là số lệnh vẽ/tam giác tính từ hình học của hiệu ứng Q với tuyết vỡ, hai vòng mic, người tuyết J và năm dòng khắc, không gồm hai rig K đã tồn tại. CPU là trung vị cập nhật tư thế và hạt trong fixture Node, không tính render, DOM hay bước tạo lời nhắn. Delta là toàn bộ Q so với entry mặc định chưa nối, không phải phần tăng riêng vòng 5.

## Not verified / risks

- `src/social/proof.mjs:112` mô phỏng visualViewport cao 156 px, offsetTop 12 px, có focus và nhập văn bản thật trong Chromium. Ảnh chỉ có ứng dụng, không có phím hệ điều hành. Chưa kiểm trên iOS/Android thật, WebRTC hai mạng, micro thật hoặc TURN. Test từ chối mic là mock.
- Không suy ra 60 FPS hay GPU ms từ chi phí CPU. Hai viewport trên không thay thế kiểm tra các máy khác, UI U khi hợp nhất hoặc mọi địa hình. Ảnh động tác viết/đắp chụp trước khi dừng, không chứng minh lưu trên ổ đĩa sau reconnect.

## Requests to coordinator

Ở `fecd9d3`, mã Q đã merge nhưng chưa có hai lệnh nối. Theo `lanes/coord.md` mục 3, Q không sửa các tệp này. Để bản mặc định có đúng chức năng đã thử:

1. `src/main.ts:21` import `createSocial` từ `./social`, đặt sau `createNet` trong factories tại `src/main.ts:87`.
2. `src/net/index.ts:45` import `socialDial` từ `../social/channel` rồi thêm `dial: socialDial(ctx),` cạnh `state: ui.state,`. Không mở socket khác.

Trước khi nối, chạy `npx vite --config src/social/vite.social.mjs` để xem chơi đơn hoặc script hai trang ở trên. `src/social/vite.social.mjs:5` dùng lại đúng plugin in-memory từ bundle-check, bỏ qua mỗi nối đã có. Không ghi vào mã nguồn của K, O, R, G hoặc U.
