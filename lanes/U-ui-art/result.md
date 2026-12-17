# Lane U-ui-art result

## Done (what, where: file:line)

- Skin CSS nạp một lần qua `src/mobile/mobile.css:1`. `src/character/walk.css:110` bỏ nền và viền cưỡng bức cũ của nút nhảy. Không đổi JS, HTML, vùng HUD, điều khiển, phông hoặc dependency.
- `src/ui/winter.css:1`: hai mật độ WebP, từ 1,5 dppx dùng @2x. Dòng 25: huy hiệu men xanh, viền lá dương xỉ và sao vàng, các trạng thái âm thanh và mic. Dòng 53: chân dung, dấu chọn, vòng và núm joystick. Dòng 86: nút 9 lát, thông báo, khung hội thoại. Dòng 143: thư và khung kỷ niệm. Dòng 151: ánh xạ mask, giữ nguyên aria-label và SVG gốc. Dòng 195: thanh tải, focus, hover, active, disabled. Dòng 239: giảm chuyển động. Dòng 248: làm ấm cache bằng CSS.
- [Bảng mẫu WebP](sheet.jpg) dựng bằng Pillow từ ảnh xuất bản để kiểm tra khung, mask và chân dung. Đây là bảng mẫu, không phải ảnh chụp web. Xem ảnh cũ [HUD 667](../review/hud-v2-667x375.jpg), [mở quà 667](../review/start-after-667x375.png) và [màn hình ngang 844](../R-mobile/proof/844x390.jpg) để đối chiếu.

## Evidence

### Tạo và chọn ảnh

- astra-local qua `node tools/gen-image.mjs assets-src/U-ui-art/<tên>.png "<prompt>" transparent 1024x1024`, tối đa 3 lệnh đồng thời. 27 PNG thành công, đã mở xem 27 bảng. Model trả kích thước khác nhau, cắt theo alpha thực tế. 12 bảng 16 mẫu và 15 bảng 25 icon, tổng cộng 567 ô thiết kế, không phải 567 yêu cầu. Chọn 38 ô từ 15 bảng, không sử dụng 12 bảng còn lại. Giữ bản gốc, toàn bộ prompt (`assets-src/U-ui-art/prompts.json`) và công cụ xử lý trong thư mục bị gitignore, không đưa vào gói web.
- Prompt khung: “Original enchanted Christmas romance RPG HUD asset sprite sheet. Exquisite miniature jewelry product photo meets hand-painted fantasy animation. Midnight sapphire-blue enamel, fine champagne-gold bevels catching ivory light from upper left, winter frost, one icy opal four-point star per item, tiny engraved fern filigree.” Thay hình dáng, số cột và độ rộng lõi trống theo loại. Chạy lại thanh tải thành 16 rãnh mảnh thay vì 16 nút, chân dung cận cảnh, 15 cách xử lý nét cho bảng 5×5.
- Chỉ số ô từ 1, trái sang phải, trên xuống dưới. `crests`: small 2, medal 8, pressed 7, medal 11, pair2 1 và 2, ring 7, knob 10. `rime` và `garnet`: bar 1 và 10. `notice`: toast 2. `frost`: panel 1. `rail`: rail 1. `signs`: theo thứ tự 25 ô, số bảng glyph là 6,5,6,1,4 / 4,4,4,6,6 / 6,4,3,4,3 / 4,4,4,6,4 / 6,4,4,4,4. Tách thành phần alpha, căn giữa, đối xứng hai đầu, chuẩn hóa màu và xuất WebP 1x, 2x.

### Lệnh chạy trên nhánh lane/u-ui-art

~~~text
node --test src/story/walk.test.mjs src/social/hud.test.mjs
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 347.8318

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0

npx vite build
dist/assets/avatar-hxdeLihi.js                  1.49 kB │ gzip:   0.88 kB
dist/assets/preload-helper-H8nXrarY.js         53.40 kB │ gzip:  15.66 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js  147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-zpDh8Wsb.js                 644.50 kB │ gzip: 248.29 kB

✓ built in 424ms
build exit 0

node src/social/bundle-check.mjs
base { js: 1593774, jsGzip: 486107, css: 48885, cssGzip: 12840 }
integrated { js: 1624832, jsGzip: 499525, css: 55371, cssGzip: 14330 }
delta { js: 31058, jsGzip: 13418, css: 6486, cssGzip: 1490 }

python -X utf8 assets-src/U-ui-art/audit.py
WebP paths, bytes, sizes, alpha: OK; 33 atlas cells per density: OK
Total: 354500 bytes; 1x: 95892 bytes
rime 15.23
notice 15.6
garnet 10.44
frost 15.23
~~~

- `npx vite build` trước/sau, tổng byte các file trong `dist/assets` tính theo đuôi: CSS 39.605 (52b1fe4) lên 48.885 (+9.280), JS 1.593.774 không đổi. 14 WebP rời ở `public/ui` nặng 354.500 byte trên hạn mức 1.500.000, trong đó 95.892 byte 1x hoặc 258.608 byte @2x. Tổng tăng CSS + cả hai mật độ là 363.780 byte. Delta của bundle-check là chi phí ghép Q trong bộ nhớ, không phải chi phí skin.
- Tier 0, 1, 2: mỗi tier thêm **0 draw call / 0 triangle WebGL** theo kiểm kê mã. Chỉ CSS và ảnh DOM, không tạo mesh, material, render pass hay vòng render. Không phải phép đo FPS.
- Kiểm tra cục bộ sau build bằng Pillow: URL tương đối trong CSS, đối chiếu byte với `dist/ui`, tỷ lệ kích thước 2:1, alpha và rìa từng ô atlas ở cả hai mật độ. Số cuối là độ tương phản nhỏ nhất của màu ngà trên 1/3 giữa theo chiều ngang và 1/2 giữa theo chiều dọc từng khung 2x, không phải kiểm thử chữ đã hiển thị. Kiểm lại dung lượng bằng `(Get-ChildItem dist/ui -File | Measure-Object Length -Sum).Sum`.

## Not verified / risks

- Quy tắc 9 của `lanes/coord.md` cấm lane mở trình duyệt và dev server. Chưa có bộ ảnh trước/sau trên web, kiểm tra chồng lấn, cảm ứng, VoiceOver, thiết bị thật hoặc FPS. Không coi bảng mẫu hay test Node là bằng chứng hình ảnh trên máy.
- Cache CSS dùng nền ngoài vùng nhìn sau 350 ms. Ảnh cần ngay có thể được tải trước đó. CSS không đặt được fetchpriority hay xác nhận mốc first paint. Chưa kiểm chứng thứ tự tải bằng Network. Danh sách warm trong `src/net/boot.ts:15` chưa liệt kê ui.
- Nhánh gốc chưa gọi createSocial tại `src/main.ts:87`. Đã kiểm tra test HUD và build tích hợp Q tạm trong bộ nhớ, không sửa entry. Các mask hành động phụ thuộc thứ tự hiện tại của danh sách ở `src/social/hud.ts:7`.

## Requests to coordinator

1. Trên phiên trình duyệt duy nhất, chụp 52b1fe4 và nhánh ghép ở 844×390, 667×375 và 1366×768: intro, dock, đi bộ (idle, giữ, đổi người), thư, kỷ niệm, chat Q và hộp thoại mobile. Kiểm tra mask Safari, viền khi chữ dài, focus, giảm chuyển động, chế độ ngang và bàn phím. Giữ nguyên các vùng HUD, kể cả nút 38/44 px đã có theo hợp đồng.
2. Xác minh tải tài nguyên qua Network. Nếu cần ưu tiên thấp tường minh, gắn preload ảnh theo DPR sau hai requestAnimationFrame với fetchPriority=low trong entry do coordinator sở hữu. Bổ sung ui khi ghép danh sách offline nếu cần.
