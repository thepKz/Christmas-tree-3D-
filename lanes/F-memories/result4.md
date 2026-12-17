# Lane F-memories | Vòng 4

Nền `1d51a18`, nhánh `lane/f-memories`. Hai lỗi V17 và V15 không còn tái hiện trong replay Node. Chưa nghiệm thu Chromium cảm ứng: điều 9 của [coord](../coord.md) dành trình duyệt cho điều phối.

## Done

1. **V17.** [Dữ liệu V5](../V-qa/r5/flows.json) ghi bốn lần mở rồi đóng sau 20–42 ms. `pointerup` ở canvas mở dialog để phát video ngay trong cử chỉ người dùng, sau đó thiết bị gửi `click` vào lớp mới. Nền cũ đóng vô điều kiện. `src/memories/lightbox.ts:261` và `:328` chỉ công nhận chạm nền bắt đầu và kết thúc trên nền đang mở, cùng con trỏ, dịch dưới 8 px. Lọc click lạc ở pha capture cho cả nút đóng, âm thanh và hai nút duyệt. Không dùng thời gian chờ, không chặn kích hoạt bàn phím. Hủy chạm, kéo rồi quay lại hoặc sai ID không đóng. Giữ Esc, Dừng chiếu, hết phim, lỗi, ẩn tab và rời phòng.
2. **V15.** `src/character/input.ts:108` bắt con trỏ và gọi move ngay cả khi chưa kéo. Gần mép trên, gốc cần bị đẩy vào trong để vừa vòng tròn nên một lần đặt tay cũng sinh vận tốc. F trước đây chỉ nghe canvas. Tại 844×390, m3 còn có đích sự kiện thật khác kết quả `elementFromPoint`. Không có bộ phân quyền hit 3D dùng chung; bộ chặn ở `src/ui/prompts.ts:22` là nội bộ. `src/memories/index.ts:91` lắp [bộ phân luồng](../../src/memories/input.ts) riêng cho 06, tháo khi rời phòng. Ưu tiên bảng đang mở. Chỉ giữ lần nhấn trên vùng cần nếu raycast hoặc vùng đệm chạm tìm thấy mục. Nhả trên cùng mục mới mở. Đến 8 px thì trả điểm bắt đầu, cùng pointerId, cho chính cần K trước bước di chuyển. Vùng trống vẫn nhận ngay, camera không đổi. Không sửa CSS hay lane khác. [Yêu cầu U/K](U-request.md).

## Evidence

### So sánh cùng bài thử

`src/memories/attic.test.mjs:143` và `:211`. Nạp lại hai tệp gốc bằng `git show HEAD:src/memories/index.ts` và `git show HEAD:src/memories/lightbox.ts` qua `registerHooks` trong bộ nhớ khi HEAD còn là `1d51a18`. Cùng bài thử có 4 đạt, 3 lỗi: máy chiếu nhận `-1 !== 1` sau click và cả hai cỡ báo `tap moved player at slot 0, pass 0`. Lúc dựng fixture lần đầu, camera thử đặt sai phía của z=0; chỉnh riêng camera thử về (0, 1.15, 1.02) và truyền envMap null trước khi so sánh.

| Cỡ CSS | Tâm ảnh theo thứ tự m1, m2, m3, m5, m6 | Màn chiếu | Kết quả mã mới |
|---|---|---|---|
| 667×375 | (149,107) (207,107) (304,111) (363,111) (458,107) | (596,188) | 25/25 ảnh, 5/5 phim |
| 844×390 | (229,111) (292,113) (392,117) (453,115) (550,111) | (695,195) | 25/25 ảnh, 5/5 phim |

Mỗi lượt lấy tọa độ J5 làm tròn và đích thực từ `prints[].events`, `screen.events`. Ba ảnh trái vào `.walk-zone`, còn lại vào canvas. Mỗi lần chỉ có một cặp mở/đóng đúng index, đúng tệp, vận tốc bằng 0 lúc chạm. Có thử kéo từ ảnh, kéo camera, nhấn vùng trống, hủy, mất capture, ngón thứ hai, UI mở trước/giữa thao tác và ra vào lại. Dùng mã Three.js, raycast, điều khiển K và F thật với DOM, video và đường truyền sự kiện mô phỏng. Đây **không phải** kết quả phát phim của trình duyệt.

### Hình ảnh đã mở

- Đã xem 80 ảnh trong `lanes/review/` trên bốn bảng, mở riêng [gác mái F3](../review/r15-f3-attic.jpg), [HUD](../review/r14-hud-667.jpg) và [nút cửa](../review/r16-door-chip-667.jpg). Ảnh V5 trước sửa: [phát rồi tự đóng](../V-qa/shots/r5/projector.webp), [ba tâm đỏ, hai tâm xanh](../V-qa/shots/r5/attic.webp), [đối chứng chạm cao hơn 14 px](../V-qa/shots/r5/upper.webp). Hai khung phim đang chạy trong ảnh V5 cảm ứng là đối chứng chuột.
- Đã mở 12 khung EGL mới và xem lại [bảng F4](egl/attic4.webp). Hàng trên: phòng ở 667×375 và 844×390. Trái dưới: kẹp nơ và màn khi dừng. Phải dưới: giây 1 và 4 của phim vuông, giữ tỷ lệ khi thay poster ngang. Dựng ngoại tuyến từ GLB thật, ánh sáng giản lược, không có hậu kỳ, nhân vật hoặc HUD. Kiểm chi tiết giấy, kẹp, hoa văn ép nhũ và dây kéo, không dùng ảnh này để chứng minh hit test.
- Công cụ cục bộ không vào commit: `node assets-src/F-memories/f4/inspect4.mjs` và `python -X utf8 assets-src/F-memories/f4/capture4.py`, cả hai exit 0. ANGLE D3D11 RTX 3060. `ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames public/gift/v1.mp4`: H.264, 720×720, 6 giây, 180 khung, không có track tiếng.

### Chi phí

Cộng mesh có material hiển thị qua traverseVisible và tổng index/3 trên `attic-keepsakes` với 5 ảnh và 1 phim. Không tính nội thất L. Giống F3, không phát sinh hình học hay thay texture. Giữ bộ atlas và dải hoa văn Astra-local sẵn có (467.968 byte tổng thư mục), không sinh ảnh mới cho lỗi input.

~~~text
tier 0 photos 5 video true {"draws":6,"tris":11474}
tier 1 photos 5 video true {"draws":6,"tris":14706}
tier 2 photos 5 video true {"draws":6,"tris":26258}
~~~

Hai lần `npx vite build` trong cùng worktree, đo entry bằng số byte tệp và `node:zlib.gzipSync`: JS 812.577 → 814.410 (+1.833), gzip 309.893 → 310.559 (+666). CSS 122.343, gzip 42.178, không đổi. Không thêm gói.

### Kiểm tra cuối | Node 24.18.0

~~~text
$ node --test src/memories/attic.test.mjs
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 602.6636

$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck=0

$ node --test
ℹ tests 234
ℹ suites 0
ℹ pass 234
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10668.0908
test=0

$ npm run check:dau
check-dau: 0 hits

$ npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-MCETrf0H.js                   814.41 kB │ gzip: 312.54 kB

✓ built in 453ms
build=0
~~~

## Not verified / risks

Không chạy trình duyệt hay máy chủ trong lane. Chưa xác minh touch targeting, pointer capture gốc, giải mã tăng thời gian và số khung sau từng chạm trên Chromium hay điện thoại thật. Bài Node không thay thế các kiểm tra này.

## Requests to coordinator

[Kiểm thử chạm F4](touch4.mjs) đã qua `node --check lanes/F-memories/touch4.mjs`. Trong lượt Chromium của điều phối, cấu hình Playwright như [V5](../V-qa/result5.md), trỏ `QA_PORT` vào ứng dụng F4 trên 127.0.0.1 (mặc định 5190), chạy `node lanes/F-memories/touch4.mjs`. Harness V đi đường 06 và ghi `assets-src/V-qa/r4/f4-*.json` cùng ảnh. Mỗi cỡ chạy 5 vòng, không có nhấp chuột thay thế. Kiểm giải mã đúng ảnh, không trượt, chỉ một cặp sự kiện, cả currentTime và totalVideoFrames tăng mỗi lần. Bốn lần dừng bằng nút, lần cuối chạm lại nền. Cần kết quả này trước khi đóng V17 và V15 trên điện thoại.
