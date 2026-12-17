# Lane U, vòng 7: Cài đặt

## Done

Bản U có bảng Cài đặt hoạt động, lưu trạng thái và phát sự kiện. **Khi tích hợp cần ghép thêm [settings-hooks.patch](settings-hooks.patch)** để mixer I nhận mức âm lượng và R tắt cả rung lúc nhảy/đáp/ôm. Đã thử riêng bản có patch, không sửa tệp lane khác trên nhánh U.

- `src/ui/index.ts:49`, `src/ui/settings.ts:38`: từ menu mở một dialog tiếng Việt bên cạnh Chụp ảnh. Dùng điều khiển gốc có nhãn, công tắc, nhóm radio, focus, Esc và Android Back. Xem lại hướng dẫn dùng lại firstSteps. Về phong bì đi qua nút rời làng rồi nút phát lại của G, không xóa tiến trình.
- `src/ui/settings.ts:30` và `:58`: Xem lại màn kết ẩn trước khi người chơi từng xem. Đọc mốc finale của đúng lượt ghé từ G và cập nhật qua finale:heart. Nếu đã xong hành trình, dùng đường phát lại của bản đồ; nếu từng xem sớm từ thư, đi qua đúng đường thư/điều ước của G.
- `src/ui/preferences.ts:15`, `src/ui/settings.ts:75`: Nhạc và Hiệu ứng lưu số nguyên 0..100, gửi hai tỷ lệ 0..1 qua sound:volume, không thay mute. Đẹp chọn tier 2, Mượt giới hạn 0, Tự động trả tier lúc khởi tạo. Dùng cùng ctx.quality.tier + resize như mobilePacing của R để cập nhật DPR và giới hạn pixel. Không đổi chế độ pin, hành vi hạ tier bảo vệ máy hay URL. Lưu sáu trường riêng tại winter:settings:1, bỏ qua dữ liệu hỏng. Khi bị chặn lưu, vẫn dùng được trong phiên.
- `src/ui/settings.css:1`, `src/ui/feedback.ts:9`: giảm chuyển động giao diện, ẩn tên trên đầu và nhãn huy hiệu, tắt rung nút, giữ tên truy cập. Khung men chín lát, rãnh mạ vàng, công tắc có dấu kiểm và núm đá. Từ 1 ảnh astra-local (clock.png, đã mở kiểm alpha) giữ 1, tách `public/ui/clockwork.webp` 112 px và `public/ui/cabochon.webp` 80 px, thêm 15.858 byte, cả public/ui 1.227.530 byte / 48 tệp. Không đổi dependency.

## Evidence

Đã mở 93 ảnh của lanes/review/ qua hai bảng thu nhỏ; soi bản gốc [menu](../review/r14-menu-667.jpg), [HUD](../review/r14-hud-667.jpg), [tên nhân vật](../review/r24-ingame-667.jpg) và [U6](../review/r28-l6-u6-d7.jpg). Giữ vùng nút và kiểu viền của HUD, chuyển đường xem lại hướng dẫn vào Cài đặt thay vì thêm nút thường trực.

Ảnh dưới đây từ bản dist **chưa áp patch I/R**, đã mở xem. Chromium 159.0.8154.107, cảm ứng Android giả lập, DPR 2, route tệp cục bộ không dev server, một trang mỗi lần. Dùng hồ sơ đã mở phong bì, tên mẫu, không mật mã. 667 bắt đầu không có mốc kết; 844 nạp hồ sơ đã có mốc letter và finale. Không ghi đè cấu hình dự án.

| Kích thước | Bằng chứng theo hàng, từ trái sang phải | Kết quả đo |
| --- | --- | --- |
| [667×375](shots7/667x375.webp) | Menu, trước khi xem kết; đã chỉnh, sau khi xem kết thật; hướng dẫn, phong bì. [Cận cảnh](shots7/667-detail.webp) | 627×333,14 px; 11 rồi 12 vùng chạm |
| [844×390](shots7/844x390.webp) | Menu, đã mở khóa; đã chỉnh, phim kết. [Cận cảnh](shots7/844-detail.webp) | 688×339 px; 12 vùng chạm |

Mỗi lần đo: cả hai chiều tràn 0 px, điểm giữa nhận chạm, cả chiều rộng lẫn cao ≥46 px. Lần đầu ở 667 tràn 2 px, ảnh còn lộ cả dải sprite. Đã chỉnh khoảng cách, cắt đúng ô họa tiết, bỏ nền xanh mặc định khi chạm; kiểm lại cả hai cỡ. Test ban đầu nhầm nút thư ẩn với nút trên bản đồ, và đợi tiêu đề G thay vì phim của N. Đã sửa selector, xác nhận phim thật, bỏ qua và trở lại làng. Ảnh phong bì đợi hai lớp chuyển cảnh hoàn tất.

~~~powershell
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test src/ui/preferences.test.mjs
ℹ tests 4
ℹ pass 4
ℹ fail 0

$env:NODE_PATH="$(Resolve-Path assets-src/U-ui-art/r6/deps/node_modules);$env:NODE_PATH"
node --test
ℹ tests 317
ℹ suites 0
ℹ pass 317
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 16109.2306

npx vite build
dist/assets/index-BAv7pQ83.css                  154.78 kB │ gzip:  49.42 kB
dist/assets/index-C0_JAjtl.js                   917.79 kB │ gzip: 349.33 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 659ms

$env:QA_CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe'
node lanes/U-ui-art/capture7.mjs
667 {"width":627,"height":333.140625,"overflow":[0,0],"count":11,"problems":[]}
667 {"music":33,"effects":100,"graphics":"smooth","reduced":true,"haptics":false,"names":false}
667 {"width":627,"height":333.140625,"overflow":[0,0],"count":12,"problems":[]}
667 unlocked
667 envelope
667 ok
844 menu
844 sheet
844 {"width":688,"height":339,"overflow":[0,0],"count":12,"problems":[]}
844 {"music":30,"effects":100,"graphics":"smooth","reduced":true,"haptics":false,"names":false}
844 choices
844 guide
844 finale
844 ok
~~~

Các lệnh trên thoát 0. NODE_PATH dùng lại devDependency VRM từ R6 (xem result6.md), không cài vào junction. Detector Impeccable trên các tệp UI thay đổi trả []. So với build gốc b395c6b (CSS 147,49 / 47,72 gzip, JS 912,74 / 347,67 gzip), tăng CSS 7,29 / 1,70 kB gzip, JS 5,05 / 1,66 kB gzip. Cảnh báo chunk 900 kB đã có trước. Bảng là DOM/CSS, không thêm mesh, pass hoặc vòng lặp: +0 draw call, +0 tam giác ở tier 0/1/2 theo kiểm kê phần U, không phải phép đo hiệu năng toàn cảnh.

## Not verified / risks

Chưa thử máy thật, Safari, rung vật lý, nghe bằng tai hoặc đo FPS bền. Giảm chuyển động tác động CSS giao diện, không giả mạo matchMedia để đổi camera, hạt hay phim 3D của lane khác. Chuyển tier khi đang chơi không tải lại các mesh đã dựng. Tự động lấy tier ban đầu của máy; Đẹp vẫn cho phép bảo vệ nhiệt. Cần kiểm lại trên bản tích hợp.

## Requests to coordinator

Áp dụng `git apply lanes/U-ui-art/settings-hooks.patch` khi ghép I/R. Trong nhánh U chưa ghép, sliders cập nhật số, lưu và gửi sự kiện nhưng mixer chỉ nhận mute. Rung nút đã theo lựa chọn, rung nhảy/đáp/ôm của R thì chưa. Không chỉnh prototype của trình duyệt trong sản phẩm. Patch tách bus nhạc khỏi hiệu ứng trước reverb, giữ mute, nhận cả khi audio chưa sẵn sàng và thêm điều kiện vào pulse của R. `git apply --check` thoát 0 trên b395c6b và trên bốn tệp trích từ 6764ebd (I5, R4); chỉ chạy thực bản sao b395c6b + U7 + patch.

Tái hiện bản sao bằng thư mục trống, từ gốc nhánh U sau commit. Ba import ngoài src cần có trong archive. Kiểm tra bổ sung ở chế độ --hooks đo các lệnh AudioParam và navigator.vibrate bằng spy trong trang thử, không suy ra tiếng nghe thực tế. Giữ Nhạc 33% hoặc 30%, chuyển Hiệu ứng về 0 rồi 100%. Không nhận rung nhảy khi tắt, nhận 12 ms khi bật.

~~~powershell
$dir='assets-src/U-ui-art/r7/candidate'
New-Item -ItemType Directory -Path $dir -Force | Out-Null
git archive --format=tar --output="$dir/source.tar" HEAD src tsconfig.json index.html lanes/PF-perf/updates.ts lanes/T-char-face/acting.ts server/social-rules.ts
tar -xf "$dir/source.tar" -C $dir --exclude='*.mjs' --exclude='*.test.*'
git apply --directory=$dir lanes/U-ui-art/settings-hooks.patch
node node_modules/typescript/bin/tsc --noEmit -p $dir
node --input-type=module -e "import {build} from 'vite'; import path from 'node:path'; await build({root:'$dir',configFile:path.resolve('vite.config.ts'),publicDir:path.resolve('public'),build:{copyPublicDir:false}})"
✓ built in 482ms
node lanes/U-ui-art/capture7.mjs --hooks
667 AudioParam 0.33,0,0,0,0.33,1,1,1
667 ok
844 AudioParam 0.3,0,0,0,0.3,1,1,1
844 ok
~~~
