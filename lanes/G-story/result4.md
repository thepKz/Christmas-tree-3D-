# Lane G-story result4

Nhánh `lane/g-story`, nền `a2ae935`. Ảnh R3 không có lối vào làng. R4 đã đi từ phong bì đến cả hai đoạn kết trên bản build, gồm đi thật bằng W và joystick, xem ảnh/video, đọc thư, trở về cây và mở lại quà.

## Done

- `src/story/view.ts:46`, `src/story/story.css:384`: Dạo làng có đèn lồng riêng, Về ngắm cây, Xem kỷ niệm và Thư gửi Em. Dùng phông và màu sẵn có. Chừa vùng an toàn, góc âm thanh, dấu phòng và chỗ cho cần điều khiển. Không xoay biểu tượng đi bộ khi rê chuột. Giữ cuộn riêng của giấy và nút ước cố định.
- `src/story/index.ts:75`, `src/story/index.ts:159`: chờ scene-ready, chỉ hiện lối vào nếu K có HUD. Ngắt orbit trước khi phát mode:change walk; chỉ cập nhật camera của G bên ngoài walk. K khôi phục camera đồng bộ khi nhận story. Không đổi số máy của A. Không rời walk khi chỉ xem ảnh hoặc thư; nếu ước từ làng thì trả camera về story trước finale:heart. Replay về intro, uReveal = 0.
- `src/story/index.ts:145`, `src/story/index.ts:242`: tạm ẩn điều khiển khi đọc, nhả phím di chuyển và cần chạm. E/Enter tương tác, Esc đóng lớp đang mở trước khi rời làng. Chừa nhập liệu, IME, dialog, phím Enter cho nút đang focus và bảng tương tác của Q.
- `src/story/walk.ts:4`: kiểm tra ở 10 Hz khi đi và kiểm tra lại ngay khi bấm. Chọn khung trong bán kính ngang 2,25 m, hướng về máy, trong màn hình, không bị vật tương tác khác chắn tâm. F phát memory:open chứ không nhận yêu cầu mở. G chuyển thao tác đến đúng điểm trên canvas bằng cặp pointerdown/up khi HUD K đã tạm ẩn. F giữ quyền mở dialog, xử lý video, âm thanh, vuốt và phát đúng một cặp memory:open/close. Không tạo thêm hộp ảnh hay phát lại sự kiện.
- `src/story/walk.ts:48`: phân biệt kết nối phòng với hiện diện của người kia. Chỉ hiện “Đang dạo cùng nhau” khi có net:partner hữu hình. Không tự suy ra người thứ hai từ chấm xanh. Khi bạn rời đi, nhãn trở lại “Đã vào phòng riêng”.

## Evidence

### Ảnh đã xem

Đã mở đủ 12 ảnh gốc trong `lanes/review/`: issue-typo-intro.png; bốn ảnh r1 (intro, wide, closeup, mobile); r2-wide, r2a-wide; r3-intro, r3-village-blender, r3-village, r3-walk-back và r3-walk-front. Hai ảnh walk R3 có cụm của K phía dưới. “Về gốc cây” ở đó chỉ hồi vị trí, không phải rời walk. Ở lượt kiểm đầu, dấu phòng cấn góc nút về; lượt cuối đã tách chúng.

Đã xem **31 khung** bản cuối: 15 khung desktop qua bảng ghép, 16 khung ngang ở kích thước chụp. Bốn bảng dưới ghép ảnh gốc không thu nhỏ, 2 cột, đọc trái sang phải từng hàng. Ảnh kiểm thử không nằm trong dist.

| Kích thước mỗi ô | Từ phong bì đến walk và video | Thư, ảnh ở story, cả hai đoạn kết và replay |
| --- | --- | --- |
| 1366×768 | [Desktop, 8 ô](proof4/1366x768-walk.webp) | [Desktop, 7 ô](proof4/1366x768-letter.webp) |
| 844×390 | [Cảm ứng, 8 ô](proof4/844x390-walk.webp) | [Cảm ứng, 8 ô](proof4/844x390-letter.webp) |

- Bảng walk: intro, mở phong bì, đèn đang sáng dần, explore, walk, về ngắm cây, đến gần khung, xem video 04/06. Ở ảnh cảm ứng, người bên trái là sprite O với gói pose mô phỏng; nhân vật bên phải là bạn đồng hành mặc định của K.
- Bảng letter: thư lúc đi, chữ ký sau cuộn (chỉ ngang), ảnh 01/06 ở story, tim từ walk, nút xem lại, thư ở story, tim từ story với giảm chuyển động, quay lại phong bì. Ô cuối desktop để trống.

### Thực thi

Theo yêu cầu ảnh riêng R4, dùng một Chrome headless 159.0.8154.107 với Playwright có sẵn, hai context tuần tự. Không chạy dev server: route nội bộ đọc tệp từ dist, dùng index.html làm SPA fallback cho hai VRM không có, K dùng nhân vật dựng sẵn. Script và log kiểm riêng trong assets-src/G-story (gitignored). Desktop tier 2 dùng chuột và W; ngang tier 1 có touch, joystick và CDP Emulation.setSafeAreaInsetsOverride trái/phải 44, dưới 21 px. Phòng trên di động dùng WebSocket fixture challenge/joined/pose/away qua module O thật, không phải hai người thật. Ba phông theo TYPE.md đều nạp. Lần đầu gọi sai tên lệnh CDP nên không dùng số đo inset của lượt đó. Số liệu dưới lấy từ lượt cuối, exit 0.

~~~text
node assets-src/G-story/flow4.cjs proof
1366x768 max pose delta 0
1366x768 photo 3
position Δ 0.000002147865810542271
1366x768 console+page errors 0
PASS 1366x768
844x390 max pose delta 0
844x390 photo 3
position Δ 0.0000014645225783205262
844x390 console+page errors 0
PASS 844x390
~~~

Pose là sai số tuyệt đối lớn nhất theo từng thành phần position, quaternion, zoom, FOV trước khi đi và sau khi về. Δ là chênh lệch tọa độ z giữa lúc tới gần và sau đóng thư; không phải trở về điểm sinh z=7. Hai lần mở khung 3 bằng E/chạm rồi Enter đều trả đúng 04/06 và đóng bằng Esc hoặc nút đóng. Mỗi khổ ghi hai finale:heart cho Em, một từ walk và một từ story. uReveal ở ảnh bay là 0,41 và 0,50, khi khám phá bằng 1, sau replay bằng 0.

| Nút | 1366×768, rộng × cao | 844×390, x/y và rộng × cao |
| --- | --- | --- |
| Dạo làng | 186×50 | 58/323, 162×46 |
| Về ngắm cây | 188×50 | 84/14, 160×46 |
| Thư gửi Em khi đi | 171×50 | 587/14, 143×46 |
| Xem kỷ niệm | 213×52 | 630/211, 156×46 |

### Kiểm tự động và ngân sách

Các lệnh chạy tại gốc worktree, trích đuôi, bỏ mã màu. Mỗi lệnh trả 0.

~~~text
node --test src/story/walk.test.mjs src/character/physics.test.mjs src/net/net.test.mjs server/room.test.mjs server/sw.test.mjs
ℹ tests 30
ℹ suites 0
ℹ pass 30
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3744.1535

node src/sound/selftest.mjs
dry medley tier 2: 144s, 1608 notes, max 18 voices, -16.6 LUFS, -0.2 dBTP
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npm run check:dau
check-dau: 0 hits

impeccable.cmd detect --json src/story/story.css src/story/index.ts src/story/walk.ts src/story/view.ts
[]

npx vite build
✓ 114 modules transformed.
dist/assets/lantern-Dhq4CM_D.webp              31.44 kB
dist/assets/index-CifP4cOT.css                 31.43 kB │ gzip:   8.89 kB
dist/assets/avatar-9KS57RcK.js                  1.49 kB │ gzip:   0.88 kB
dist/assets/preload-helper-B9rnM49S.js         53.37 kB │ gzip:  15.63 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js  147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-CvGD07gs.js                 621.91 kB │ gzip: 239.88 kB
✓ built in 427ms
~~~

- `src/story/walk.test.mjs:1` thêm 3 test chọn đúng khung, vắng người/ảnh, vật cản, mặt sau và ngoài tầm nhìn. `git diff --check` sạch.
- Tổng gzip từng tệp JS + CSS bằng node:zlib.gzipSync, trước 484.253 B, sau 486.566 B, **+2.313 B**. Không thêm dependency. G trả Group rỗng (`src/story/index.ts:285`), không thêm mesh; đếm theo hình học riêng của G: tier 0/1/2 đều **0 draw call, 0 tam giác**. Không phải benchmark GPU.
- Astra-local qua `node tools/gen-image.mjs assets-src/G-story/lantern-r4.png "<đèn lồng men đỏ, viền đồng, sao sáng, tuyết và quả mọng, nền trong>" transparent 1024x1024` (rút gọn mô tả). Kết quả `saved assets-src/G-story/lantern-r4.png 1588595 bytes`. Đã soi ảnh gốc RGBA 1312×1199, tách viền alpha, kiểm lại trên nền tối ở cả cỡ lớn và nhỏ. `src/story/lantern.webp` 205×280, 31.446 B. Tổng texture story gồm tài nguyên G cũ và mới: 1.064.554 B.

## Not verified / risks

Chưa thử điện thoại vật lý, FPS dài hạn, phòng VPS hai thiết bị hoặc tổ hợp A/K/Q/R sau ghép. Cảnh kiểm là cây 4,2 m của nền a2ae935. O chỉ cung cấp net:partner khi đang đi, không có dữ liệu để xác nhận người kia chỉ đang xem cây. Không sửa K/O để loại bạn đồng hành thứ ba trong ảnh thử phòng đôi.

## Requests to coordinator

- Khi ghép A, thử đi từ (0,0,7) tới tán cây 8,4 m và tiếp cận khung ở các góc. Giữ userData.memoryIndex và đường mở ảnh của F; nếu F cho gọi mở theo index trực tiếp sau này, thay cầu nối pointer trong walk.ts.
- Khi ghép Q/R, kiểm chạm hai ngón, chat và fullscreen. Đối chiếu vị trí nút của Q với nút vào lại toàn màn hình của R. Kiểm không nhân đôi bạn đồng hành khi hai người vào phòng thật.
