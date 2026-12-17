# G-story vòng 9: mở quà từ liên kết riêng

Nhánh `lane/g-story`, nền `7b2b53c`. Đã kiểm bản cục bộ bằng một Chrome headless. **Để có phong bì trước JS trên VPS, cần dùng cấu hình build bên dưới.** Không chỉnh `index.html`, `vite.config.ts`, `src/main.ts`, mobile, net, service worker hay lệnh phát hành chung.

## Done

- `src/story/view.ts:73`, `arrival.css:78`: hướng xoay ngay ở phong bì dọc. Có thể mở quà trước khi xoay. Cất gợi ý khi chuyển ngang hoặc nhập mật mã.
- `src/story/arrival.ts:1`, `arrival.ts:46`: cho sao chép sớm trong WebView, sau đó nhường cho hướng dẫn hiện có của mobile, giữ “Chơi tại đây”. Chỉ sao chép khi bấm, giữ cả fragment. Trường chọn thủ công khi clipboard bị chặn. Dùng cơ chế cài đặt một lần, standalone và công tắc pin thật của mobile. Ẩn hạt sáng khi tiết kiệm pin. Không đọc mức pin hệ điều hành.
- `lanes/G-story/vite.gift.mts:1` và `postcard.html:1`: build riêng kế thừa cấu hình chung. Nhúng phong bì và nền đêm vào HTML, không chờ CSS toàn cảnh và không gọi Google Fonts cho bản riêng. Tái dùng ảnh đã có từ các vòng trước: thu nhỏ giấy, ghép bóng và dấu sáp thành `src/story/parcel.webp` (5.464 byte), nền `dusk.webp` (2.802 byte). Không tạo lại texture bằng astra-local vì cần giữ nguyên chi tiết và ngân sách lần tải đầu. Không tải hay cài thêm gì.
- `src/story/load.ts:14`: đoạn đầu của vòng chiếm 1/4, đếm tài liệu và các URL JS/CSS hoàn thành qua Resource Timing. Phần sau bám `boot-progress` và `scene-ready`, hiện dung lượng thân ảnh/mô hình đã xong, có thể gồm cache. Không phải phần trăm byte toàn bộ trò chơi. `arrival.ts:28` ưu tiên bản rõ của dấu và phong bì ở lượt đầu. Không đổi thứ tự các module 3D do điều phối viên quản lý.
- `src/story/walk.ts:48`, `index.ts:118`: chỉ chuyển khi net phát trạng thái `wrong`. Lời nhắn, đèn lồng và nút “Chơi một mình” vào thẳng làng. Không cho lời báo cũ hoặc trạng thái chờ người kia hiện chồng. Giữ kiểm mật mã nếu cấu hình có yêu cầu. Khi thông báo đến muộn, không đóng màn hình người dùng đang xem. Không coi mất mạng, đầy phòng hoặc thay thẻ là sai khóa.
- `src/story/visit.ts:11`: dùng chung khóa lượt ghé theo đường dẫn và phòng để chào lại từ HTML, không lưu khóa riêng trong đó. Chờ cấu hình trước khi ghi tên. Không lưu vị trí khi phòng từ chối.

## Evidence

Đã xem 85 ảnh `lanes/review/` theo bảng ảnh, phóng riêng `r12-first-visit-667.jpg` (quả cầu che phong bì), `r12-welcome-back-667.jpg`, `r12-names-667.jpg`, `r18-g7-journey.jpg` và `start-after-passcode-error-667x375.jpg`. Đã mở bảng 20 ảnh mới và phóng các màn hình chính. Ảnh chụp nội dung trang, không có thanh địa chỉ.

| Tình huống | Ảnh đã xem và kết quả |
| --- | --- |
| Điện thoại dọc sang ngang | [375×667](proof9/375-portrait.jpg), [667×375](proof9/667-rotated.jpg). Thẻ xoay ở dưới nút, biến mất sau khi xoay. [Desktop 1366×768](proof9/1366-desktop.jpg). |
| WebView | [Messenger](proof9/667-messenger.jpg), [đã sao chép](proof9/667-copied.jpg), [Zalo](proof9/667-zalo.jpg), [Instagram](proof9/667-instagram.jpg). Đã so liên kết đủ fragment kể cả khi mô phỏng clipboard bị từ chối. Không chụp trường lộ URL. Bấm “Chơi tại đây” rồi mở quà đều đến explore. |
| iOS | [Safari thiếu cả hai API fullscreen](proof9/667-ios-install.jpg), [đã cài](proof9/667-installed.jpg). Sau “Tiếp tục tại đây”, hai lần vào lại không bật hướng dẫn nữa. |
| Pin | [Intro](proof9/667-battery.jpg), [cài đặt](proof9/667-battery-settings.jpg). `gift:fps=30` trên tier 1, xác nhận công tắc bật. |
| 3G | [Phong bì](proof9/667-3g-first.jpg) hiện 1/15, [khi tải](proof9/667-3g-progress.jpg) 2/15, [bàn giao](proof9/667-3g-handoff.jpg) chuyển sang kB. CDP 50.000 byte/s mỗi chiều, trễ 1.500 ms, HTML gzip. TTFB 1.502 ms, hết HTML 1.744 ms, FCP 1.836 ms trước JS. Gỡ giới hạn **sau** ảnh thứ hai, không tuyên bố cảnh 3D sẵn trong 2 giây. CDP ghi High cho JS, CSS, cấu hình, dấu và phong bì. |
| Phòng không nhận | [Sai định dạng](proof9/667-wrong.jpg), [từ chối 4403](proof9/667-expired.jpg), [đi bộ một mình](proof9/667-alone.jpg). Mô phỏng thêm HTTP 403 cho gift. Đã bấm cả hai nút vào làng, không thấy nhãn chờ. |
| Ghé lại | [Online](proof9/667-welcome.jpg), [offline](proof9/667-offline.jpg), [dạo làng offline](proof9/667-offline-walk.jpg). FCP online 128 ms, scene-ready 2.794 ms. Offline FCP 1.796 ms, scene-ready 5.331 ms. Cả hai: 31/31 phản hồi JS/CSS/phông quan sát được qua worker. Offline đã tắt cache HTTP, navigator.onLine=false và probe ngoài cache trả ERR_INTERNET_DISCONNECTED. Worker có 276 đường dẫn, gồm 10 phông. |

[Kịch bản](proof9.cjs) và [log gốc](proof9/trace.txt). Node 24.18.0, Playwright 1.65.2 cài sẵn, Chrome 159.0.8154.107. Một trình duyệt, từng context riêng, dùng localhost, UA/API mô phỏng và giảm chuyển động. Đuôi lệnh PowerShell, exit 0:

~~~text
node --test src/story/*.test.mjs
ℹ tests 23
ℹ suites 0
ℹ pass 23
ℹ fail 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CxHWJ2ft.js                   841.80 kB │ gzip: 320.91 kB
✓ built in 572ms

npx vite build --config lanes/G-story/vite.gift.mts
dist/assets/index-CxHWJ2ft.js                   841.80 kB │ gzip: 320.91 kB
✓ built in 579ms
node deploy/stamp-sw.mjs
sw 5b18b47b91bc1525b54c: index.html + 275 resources

$env:NODE_PATH="$PWD\assets-src\G-story\r6-deps\node_modules;$env:NODE_PATH"
node lanes/G-story/proof9.cjs
optional desktop ["/characters/vrm/her.vrm:404","/characters/vrm/him.vrm:404"]
Proof OK

node --test
ℹ tests 266
ℹ suites 0
ℹ pass 266
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10708.1713
~~~

JS dồn gzip 319,50 → 320,91 kB, CSS 43,17 → 43,87 kB, tổng +2,11 kB. Bản VPS HTML 0,85 → 11,29 kB gzip, có hai ảnh nhúng. Không thêm mesh/material, 0 draw call, 0 tam giác mới ở tier 0/1/2 theo cấu trúc DOM/CSS.

## Not verified / risks

- Không kiểm iPhone, WebView thật, thiết bị tiết kiệm pin thật, máy chủ VPS hay xác thực hai máy. Mô phỏng socket trả mã đóng, không giả định đã vào phòng thật. Không tăng quyền khi khóa sai. Sau khi tải lại bằng cache vẫn phải khởi tạo cảnh.
- FCP là mốc vẽ nội dung đầu tiên, không đo thời gian bấm được. Hai lượt thử đầu vượt 2 giây (3.628 ms và 10.208 ms, lượt sau riêng TTFB 9.769 ms). Sau khi cho compositor khởi động trên trang trắng và trỏ localhost thẳng tới 127.0.0.1, hai lượt 1.860 và 1.836 ms, vẫn dùng context mới không cache, kiểm từ navigation. Không cam kết 2 giây trên mọi kết nối.
- `node --test` không có NODE_PATH lỗi thiếu sharp tại `tools/vrm/codec.mjs`. Dùng thư mục đã có từ vòng 6, không sửa node_modules. Khắc phục lỗi chuỗi TypeScript và bỏ phụ thuộc sharp khỏi cấu hình build riêng trước khi chạy lại. Hai VRM tùy chọn vẫn 404 online / 503 offline, giống G8, cảnh dùng nhân vật dự phòng. Không có pageerror ở lượt cuối. Impeccable detect trả 2 với một cảnh báo dark-glow trên thiệp, chủ ý giữ quầng sáng theo ART-DIRECTION.

## Requests to coordinator

Dùng `npx vite build --config lanes/G-story/vite.gift.mts` sau typecheck rồi đóng dấu và nén theo quy trình VPS, hoặc ghép plugin `story-postcard` vào Vite chung. `deploy/release.sh` hiện gọi build mặc định nên sẽ ghi đè bản có thiệp nhúng. **Build mặc định có sửa giao diện sau JS, chưa có lợi ích FCP trước JS.** Kiểm lại trên VPS và thiết bị thật trước phát hành. Không cần tải tài nguyên mới.
