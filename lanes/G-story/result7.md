# G-story vòng 7: sáu ngôi sao trong đêm

Nhánh lane/g-story, nền 37e1c84. [Kịch bản](proof7.cjs) và [nhật ký cuối](proof7/trace.txt). Kết quả: đủ 6/6 chặng khi chơi cùng bạn đồng hành cục bộ, kể cả tải lại giữa đường.

## Done

- src/story/guide.ts:18 và guide.css: thẻ sao của menu, lựa chọn ẩn và mở lại, nút hành trình trên màn rộng. Mỗi lần chọn chỉ thực hiện một thao tác hoặc nhắc hướng đi. Không ép di chuyển, không phát thay sự kiện hoàn thành từ lane khác. Escape đóng thẻ trước khi rời làng.
- src/story/journey.ts:7, src/story/visit.ts:52: mốc riêng theo pathname và phòng r. Đề xuất chặng chưa xong đầu tiên, giữ cả việc đã làm sớm, không cộng trùng. Không có ảnh thì chỉ cần ghé gác. Trạng thái ẩn không cản chơi. Thư chỉ tính khi hiện đủ chữ và chữ ký, kể cả bấm xem trọn thư. Giữ lối ước ngay sau thư.
- src/story/footprints.ts:7, path.ts:11: lấy vị trí ông già Noel từ collider hiện hành, tìm cửa nhà 06 từ layout của M, dùng lưới 0,75 m cho hai đích đó. Vệt ngắn hướng cây khi đọc thư hoặc khiêu vũ. Chiếu từng đế trái/phải theo mặt đất và máy quay. Ẩn trong nhà, menu, hộp thoại và khi không cần đi. Dấu giày bông tuyết tạo bằng astra-local qua tools/gen-image.mjs, đã xem bản gốc và bản WebP tách nền.
- src/story/index.ts:287, src/story/index.ts:357, src/story/camera.ts:129, src/story/story.css:655: đọc xong có thể trở về làng. Kết hành trình dùng story:phase finale và finale:heart sẵn có. Nâng điểm ngắm để thấy trăng; lời kết từ config sau khi xe đi qua, không kéo dài chờ khi giảm chuyển động. Kết sớm từ thư giữ bố cục cũ.

## Evidence

Đã mở 68 ảnh lanes/review/ theo bảng ảnh. Đã soi riêng r14-hud-667.jpg, r14-menu-667.jpg, r14-santa-talk-667.jpg, r12-welcome-back-667.jpg, r8-wardrobe-667.jpg và r9-q7-wheel-667.jpg. Ảnh r14-menu cho thấy vòng ở bên trái, nhãn nhân vật phía trên và prompt sát đáy; G đặt thẻ bên phải. Khi xem bản chạy thử đã sửa vệt lên chân, thẻ đè thông báo túi quà, xác nhận đổi áo và Escape trên desktop.

### Chạy thật trên dist

Node 24.18.0, một Chrome headless 159.0.8154.107, Playwright sẵn có, static localhost cổng tự cấp, tier=1, mô phỏng touch DPR 2. Chụp theo pixel CSS. Không chạy Vite dev. Di chuyển chân bằng __ctx ở vài mốc, không tiêm sự kiện, chỉnh tiến độ, giả phản hồi hay ghép ảnh. Đã mở cả 23 ảnh kết quả. Số giây ở đoạn kết lấy từ uTime tính từ finale:heart.

| Chặng | Ảnh và điều đã thấy trên 667×375 |
| --- | --- |
| 1 | [Cây](proof7/01-tree.jpg), [thẻ](proof7/02-map.jpg), [ẩn](proof7/03-hidden.jpg), [thư](proof7/04-letter.jpg). 4 dấu hiện trước, 0 sau khi ẩn; bật lại và bấm đọc, hiện đồng thời Về làng và Ước cùng Anh. |
| 2 | [Đường](proof7/05-tracks.jpg), [gặp ông](proof7/06-santa.jpg), [túi quà](proof7/07-outfit-map.jpg). Chỉ sau inventory:add với santa-moonlight mới sáng sao thứ hai. |
| 3 | [Mặc áo](proof7/08-outfit.jpg), [tải lại](proof7/09-resume.jpg). Kiểm outfit snow trong dữ liệu X và ba sao sau reload, vẫn ở x=-3,87 và z=5,63. |
| 4 | [Đến gác](proof7/10-tracks.jpg), [đàn trong phòng](proof7/11-attic.jpg), [ảnh đầu](proof7/12-memory.jpg). 7 dấu ngoài sân, 0 trong nhà. world:enter house_06 chưa đủ, memory:open index 0 mới sáng sao thứ tư. |
| 5 | [Lời mời](proof7/13-dance-map.jpg), [hai người khiêu vũ](proof7/14-dance.jpg). Chọn Cùng nhau rồi Khiêu vũ, kiểm nút Dừng và sao thứ năm, x=0, z=6,15. |
| 6 | [Bắt đầu](proof7/15-finale-map.jpg), [tim hạt 3,47 s](proof7/16-heart.jpg), [pháo hoa 6,95 s](proof7/17-fireworks.jpg), [chòm tim 10,42 s](proof7/18-stars.jpg), [xe cắt ngang trăng 13,64 s](proof7/19-sleigh.jpg), [lời kết 17,02 s](proof7/20-closing.jpg). Đối chiếu nội dung với config.finale. |

Sau Xem lại từ đầu, [1366×768 giảm chuyển động](proof7/21-desktop.jpg), [375×812 yêu cầu xoay của R](proof7/22-portrait.jpg), [về 667×375 đủ 6 sao](proof7/23-complete.jpg). Đã kiểm Escape vẫn ở walk cả hai giao diện. Màn dọc là kiểm tra lời nhắc xoay, không phải chơi dọc.

### PowerShell, phần cuối stdout

Dùng thư mục phụ thuộc kiểm thử riêng từ G6 cho codec VRM, không cài lên node_modules của dự án. Không đổi package hoặc lockfile. Playwright chưa là dependency của dự án.

~~~text
node --test src/story/*.test.mjs
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 301.542
story 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck 0

npm run check:dau
check-dau: 0 hits
dau 0

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CENPlTkD.js                   762.38 kB │ gzip: 292.78 kB

✓ built in 469ms
build 0

$env:NODE_PATH="$PWD\assets-src\G-story\r6-deps\node_modules;$env:NODE_PATH"
node --test
ℹ tests 162
ℹ suites 0
ℹ pass 162
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7751.3981
tests 0

node lanes/G-story/proof7.cjs
23-complete {"size":[667,375],"next":"complete","stars":6,"prints":0,"time":19.89,"feet":[0,0,7]}
page errors []
http errors ["/characters/vrm/him.vrm","/characters/vrm/her.vrm"]
proof 0
~~~

- Tổng gzipSync từng .js và .css trong dist/assets: 617472 lên 622401 byte, tăng 4929 byte. public/textures/story/sole.webp 41.024 byte; toàn thư mục 1.074.132 byte.
- G không thêm mesh, material hay pass: Group trả về không con, 0 draw call, 0 tam giác trên cả tier 0/1/2. DOM dùng tối đa 5/7/9 dấu trên từng tier. Đây là đếm hình học của G, không đo FPS GPU hoặc chi phí ghép DOM.

## Not verified / risks

- Không lỗi JavaScript trong lần cuối. Hai VRM tùy chọn her.vrm và him.vrm trả 404 như ở G6; ảnh dùng nhân vật dự phòng. Chưa kiểm phòng hai máy, thiết bị thật hoặc toàn bộ đường đi bộ liên tục. Dấu chân là phép chiếu DOM, không có depth buffer, nên có thể đè đồ vật ở góc máy hẹp. Dấu hiệu Q dựa vào DOM có thể đổi ở vòng sau.
- Lần thử đầu bắt lỗi suy luận kiểu ở itinerary. Bản thử dùng microtask xóa cờ Mặc ngay quá sớm và thử eventPhase khác nhau giữa Node và trình duyệt. Đã chuyển sang giới hạn trong lần bấm và chạy lại. Bộ xem ảnh từng khóa JPEG; đã nhả cache. Kịch bản từng thử bấm xuyên hộp xoay màn hình; lần cuối chờ xoay lại thật trong viewport. Không bỏ qua lỗi bằng bấm cưỡng bức.

## Requests to coordinator

[Xem requests.md](requests.md). Nền này chưa có API đăng ký mục menu của U, sự kiện bắt đầu dance của Q và xác nhận riêng của X. Đã có đường dự phòng kiểm chứng được trên nền này. Cần kiểm tra lại khi ghép các lane.
