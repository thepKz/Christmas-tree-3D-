# Lane F-memories result 2

## Done

Nhánh `lane/f-memories`, mốc ban đầu `54cd93c`, Node v24.18.0. Đã mở cả bốn ảnh review vòng 1 (wide, mobile, closeup, intro). Không đổi dependency, mã điều phối, cấu hình quà hay lane khác.

- P1: `src/memories/index.ts:67` chọn hit gần nhất trong danh sách tương tác chung. `src/memories/lightbox.ts:292` lưu vị trí trước khi camera chạy, phát một `tree:touch` với world position và strength 1 rồi mới phát `memory:open`. Duyệt ảnh không chạm lại cây, đóng trả index gốc.
- P1: `src/memories/frame.ts:111` và `src/memories/prints.ts:90` thêm biển đồng vát, chốt hai bên, chữ khắc cả màu và độ nổi từ ngày, thiếu ngày dùng nơi chụp hoặc chữ viết tắt. Tách huy hiệu video khỏi chữ. `src/memories/frame.ts:152` dựng kẹp gỗ, lò xo và dây thép, nơ nhung đỏ nhỏ có đường kim vàng, khuy sao tám cánh và hạt đỏ. Chi tiết nhập vào lưới cũ.
- P1: `src/memories/prints.ts:121` tạo mép vàng HDR gắn với uReveal, ảnh sáng dịu, vệt kính phụ thuộc góc nhìn và tốc độ camera. `src/memories/sparkle.ts:29` dùng một sao chung chạy theo viền khung phía trước, ưu tiên khung gần tâm màn hình hoặc đang trỏ chuột. Giảm chuyển động tắt quỹ đạo, ánh quét, nhịp sáng và hiệu ứng mở.
- P2: `src/memories/lightbox.ts:30` chiếu bốn góc, FLIP riêng theo hai trục, điều chỉnh khi video khác tỉ lệ poster. `src/memories/memories.css:31` nền mờ theo tier, viền sáng dần, 4/8/12 hạt bay, cân lại ảnh và chú thích Source Serif 4 nghiêng. `src/memories/lightbox.ts:237` kéo theo ngón, xét hướng, quãng đường và vận tốc, trả ảnh về khi hủy, tránh thanh điều khiển video. `sound:sfx` gửi `paper` khi mở và `tick` khi đổi mục tại dòng 296 và 221.

## Evidence

### Các lệnh cuối (PowerShell, đã bỏ màu ANSI)

~~~text
$ npm run check:dau
> giang-sinh-cua-hai-ta@2.0.0 check:dau
> node scripts/check-dau.mjs

check-dau: 0 hits
check-dau=0

$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck=0

$ npx vite build
vite v8.4.4 building client environment for production...
transforming...
✓ 58 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index-DJDxnr1g.css     17.47 kB │ gzip:   5.42 kB
dist/assets/index-CbgAdVHq.js   1,218.32 kB │ gzip: 366.58 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 366ms
vite=0

$ git diff --check
diff=0
~~~

Build mốc gốc cùng máy: JS 1.209,34 kB (gzip 363,13), CSS 15,91 kB (gzip 5,03). Chênh lệch sau làm tròn: JS +8,98 kB (+3,45 gzip), CSS +1,56 kB (+0,39 gzip). Cảnh báo 900 kB đã có trước khi sửa. Kiểm thiết kế gợi ý bỏ nảy khi hủy vuốt, đã chỉnh về giảm tốc không vượt đích. Một lần gọi npm qua shell con không khởi chạy được npx.cmd; các số trên là lần chạy lại trực tiếp bằng PowerShell sau chỉnh sửa cuối.

### Lưới và tương tác

Node dùng Three.js thật, config 6 mục, camera perspective và nhóm đã xoay, tịnh tiến. DOM, nạp ảnh, phát phim và Web Animations mô phỏng. Đếm hình học các vật liệu có thể vẽ, không tính plane chọn vô hình; đây không phải số đo FPS. Kiểm tra vị trí FLIP trước một listener di chuyển camera, event, cản chạm, tương tác, từ chối autoplay rồi phát lại và dispose.

~~~text
tier=0 calls=15 triangles=12597 textures=11 max=1024 motes=4
tier=1 calls=15 triangles=20205 textures=11 max=1024 motes=8
tier=2 calls=15 triangles=29093 textures=11 max=1024 motes=12
OK: real nearest hit, raycast/world point/order, 4-corner FLIP before camera move, drag, pinch, cancel, slow + flick, vertical, scrub, paper/tick, arrows/Esc, reduced motion, orbit, labels, fallback, cleanup; peak playing=1
~~~

Kiểm đếm độc lập theo loại (tier, loại, draw, tam giác):

~~~powershell
node --input-type=module -e "import {frameSize,metalwork,printSurface,ivoryCard} from './src/memories/frame.ts';for(const tier of [0,1,2])for(const kind of ['gold','paper','video']){const size=frameSize(1024/683,kind==='paper');const parts=[metalwork(size,tier,kind==='video'),printSurface(size,tier)];if(size.paper)parts.push(ivoryCard(size,tier));console.log(tier,kind,parts.length,parts.reduce((sum,part)=>sum+part.index.count/3,0))}"
~~~

~~~text
0 gold 2 2232
0 paper 3 1716
0 video 2 2467
1 gold 2 3544
1 paper 3 2828
1 video 2 3915
2 gold 2 5032
2 paper 3 4212
2 video 2 5571
~~~

Ba khung đồng, hai Polaroid và một video = 14 lượt vẽ. Cộng một sprite dùng chung 2 tam giác = 15 lượt, dưới trần 18. So với vòng 1: +1 lượt, +1.578 / +1.738 / +1.962 tam giác lần lượt theo tier. Không thêm render pass.

### Texture và cận cảnh

~~~text
$ node tools/gen-image.mjs assets-src/F-memories/maple.png "Seamless tileable texture, top-down, flat even lighting, no shadows, no text. Entire image filled with a close-up macro scan of one continuous plane of fine honey maple wood, smooth waxed finish, warm caramel gold with rich darker reddish cinnamon vertical flowing grain running TOP to BOTTOM like miniature hand-carved wooden Christmas clothespins. Narrow flowing distinct hairlines visible at thumbnail scale, natural delicate curl figure, tiny pores and subtle patina. Pure wood albedo, no plank seams, no knots, no objects, no borders, no lighting gradient." opaque 1024x1024
saved assets-src/F-memories/maple.png 2800512 bytes
$ (Get-ChildItem public/textures/memories/* | Measure-Object -Property Length -Sum).Sum
396124
~~~

Đã mở ảnh astra-local (PIL đọc 1254×1254) và cả hai atlas sau khi ghép. Vân gỗ chiếm vùng 256×384, độ nổi và độ nhám lấy từ độ sáng, không kim loại. Hai atlas 1024²: atelier.webp 252.764 byte, relief.webp 54.258 byte. Cộng ivory.webp 89.102 byte, giảm 9.060 byte so với vòng 1.

Đã lấy GLSL sau onBeforeCompile và xử lý include/define của Three r187, biên dịch và liên kết trong EGL pbuffer bằng Python ctypes, ANGLE OpenGL ES 3.0 trên RTX 3060:

~~~text
brass compile + link OK
paper compile + link OK
photo compile + link OK
movie compile + link OK
sparkle compile + link OK
~~~

Đã xem bản dựng GPU cục bộ từ position/index/normal/UV/color/gilt thật ở `assets-src/F-memories/r2-angles.jpg` và `assets-src/F-memories/r2-details.jpg` (gitignored). Đã chỉnh mối nối kẹp, đường viền nơ và cạnh biển đồng theo ảnh rồi dựng lại. Bộ thử dùng font Georgia từ đường dẫn tuyệt đối và texture RGBA sau khi gặp lỗi tìm font và mipmap RGB. Không thay cơ chế tải ảnh trong ứng dụng.

## Not verified / risks

Không mở trình duyệt hoặc dev server theo coord. Ảnh GPU kiểm riêng khung, ánh sáng thử cố định, chữ vẽ thay bằng PIL, chưa có PMREM hay bloom toàn cảnh. Chưa đo GPU time/FPS toàn cây, chưa xác nhận bố cục CSS, phát âm thanh, Safari, chạm thật hay khả năng nhìn thấy qua tán cây sau ghép.

## Requests to coordinator

Không cần đổi hợp đồng. Khi ghép, kiểm 375×812, ngang và desktop: chạm một khung đang nghiêng để kiểm hiệu ứng cành, tuyết, đèn và tiếng giấy; chuyển video vuông, vuốt ngắn/dài, thao tác thanh phim, quay lại và đóng. Kiểm ánh phản chiếu không lấn gương mặt, mỗi đổi mục chỉ phát một tick và camera trở về đúng vị trí.
