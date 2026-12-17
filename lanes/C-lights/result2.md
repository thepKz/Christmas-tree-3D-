# Lane C-lights, vòng 2

## Done

Đã mở bốn ảnh review (wide, closeup, mobile, intro). Ở wide và mobile, tuyết và rừng gần nhau về độ sáng, đèn thiếu quầng. Closeup cần giữ lõi đèn tách khỏi quầng. Không sửa giao diện intro.

- `src/lights/motion.ts:15`, `src/lights/bulbs.ts:25`: chiếu điểm chạm từ thế giới vào hệ của dây, tìm bóng chính gần nhất. Sóng hai chiều đi theo chênh lệch chiều dài cung chuẩn hóa cộng 0,12 lần khoảng cách 3D chia chiều cao cây. Tăng sáng vàng khoảng 2 lần ở strength 1, kể cả với bóng đỏ nhờ chuẩn hóa theo độ chói. Dành 45 ms đầu để lên sáng ngay tại tâm, kết thúc ở 1,2 giây. Không bật bóng chưa đến lượt reveal.
- `src/lights/motion.ts:37`: thêm 7,8% ở đỉnh phách, quét nhẹ bốn phách một lần mỗi bốn ô nhịp. Không dùng đồng hồ riêng. Không kích hoạt hai hiệu ứng tương tác khi người dùng chọn giảm chuyển động. Gỡ listener khi dispose.
- `src/lights/index.ts:84`, `src/lights/bulbs.ts:15`: giữ profile và số cạnh của `618491e`, chỉ lọc hai tam giác diện tích 0 ở hai cực mỗi múi. Tăng số đèn nhỏ. Kính có viền đổi màu, lóe sáng, dây tóc nhìn thấy lúc tắt, cổ đồng khía và vải bện. Gộp quầng của cả hai loại bóng trong một lượt vẽ, giảm cường độ khi đến gần.
- `src/lights/silk.ts:40`: hai dải trên tier 0/1, ba trên tier 2, mỏng, chuyển vàng hồng, dao động theo gió và nhịp; giảm sáng gần khung ảnh. `src/lights/silk.ts:6`: hắt sáng lên tuyết bằng vành có độ nâng theo địa hình, không lấp bóng tiếp xúc ở tâm, không thêm PointLight.
- `src/render/post.ts:16` và `src/render/post.ts:54`: tái dùng phần tách sáng và mipmap của bloom trong lượt ghép HDR. Lõi sáng, sương rộng, viền hồng, ngưỡng 0,68. Tia ngang ở tier 1, thêm tia dọc và kéo dài tia ngang ở tier 2. Sau AgX, tăng tương phản, bóng xanh tím, điểm sáng vàng hồng, tối góc mềm. `?look=0` chỉ trả hậu kỳ về vòng 1 để so trên cùng hình học, không tắt đèn mới.

## Evidence

Nhánh `lane/c-lights`, gốc `54cd93c`. Lệnh cuối, cả hai exit 0:

```text
> npm run typecheck

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

```text
> npx vite build
vite v8.4.4 building client environment for production...
transforming...
✓ 59 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index-D8Mt_NAk.js   1,218.15 kB │ gzip: 366.13 kB

✓ built in 352ms
```

Cảnh báo Vite `Some chunks are larger than 900 kB after minification` có trước và sau. Build đối chứng trước sửa `index-rL2LL4Rn.js` 1.209.340 byte, gzip 363,13 kB. Bản mới 1.218.150 byte: **+8.810 byte JS, khoảng +3,00 kB gzip**. Không thêm dependency.

### Texture

`node tools/gen-image.mjs assets-src/C-lights/dapple.png "<mặt nạ sáng xuyên tán thông trên nền đen>" opaque 1024x1024` (rút gọn prompt). Một lần qua astra-local. Đã mở PNG gốc và kiểm tra bản WebP sau khi chuyển thang xám, Lanczos 512 px, chất lượng 82. WebP dùng như dữ liệu cường độ, không chuyển sRGB. Đối chiếu SHA-256 bằng `Get-FileHash` cho cả bốn tệp giữa public và dist:

```text
saved assets-src/C-lights/dapple.png 1365090 bytes
braid.webp 20632 equal True
dapple.webp 11492 equal True
glass.webp 25270 equal True
glint.webp 402 equal True
texture total 57796
```

### Hình học và sự kiện

`node --no-warnings --input-type=module -`, Node 24.18.0, kiểm qua stdin với `createLights`, cấu hình gift thật, EventTarget và CustomEvent. Thay trình nạp ảnh DOM bằng texture sau khi kiểm tra tệp. Đếm trước culling, mỗi mesh một vật liệu, dải hai mặt dùng forceSinglePass. Tam giác = số chỉ mục / 3 nhân số instance. Thứ tự: dây, quầng, lụa, vùng hắt, bóng chính, micro. Không tính lượt hậu kỳ trong giới hạn 6 của mô-đun đèn.

```text
0 draws=6 lights=288+512 points=3 4592+1600+576+384+20736+8192=36080 clear=0.3543
1 draws=6 lights=448+1352 points=4 8940+3600+960+576+86016+21632=121724 clear=0.3502
2 draws=6 lights=576+3424 points=8 16100+8000+2160+768+110592+54784=192404 clear=0.3506
forced mobile + missing maps draws=6 lights=576+3424 points=4 16100+8000+2160+768+110592+54784=192404 clear=0.3506
```

`clear` là khoảng cách ngắn nhất từ micro đến khung (m), lớn hơn 0,32 m. Đã kiểm tín hiệu, màu và tọa độ khớp giữa quầng và bóng; bật dần từ 0 đến 1 và trở về 0; trường hợp thiếu toàn bộ texture; không còn listener sau dispose.

Đặt nhóm lệch gốc và xoay, chạm bóng giữa dây. Lấy mẫu 10 ms từ 0 đến 1,2 giây, dùng uniform thật để tính bao sóng theo công thức shader tại 0%, 33%, 44%, 50%, 56%, 67%, 100%. Lần thử đầu tâm chỉ đạt 0,791 và một số điểm xa sáng trước điểm gần. Đã sửa thời gian lên sáng và trọng số 3D. Cả ba tier sau sửa đạt đỉnh tối thiểu 0,9964 và về 0 đúng hạn. Tier 2:

```text
minPeak 0.9964
peaks=0.98,0.42,0.24,0.05,0.24,0.37,1.06 bars=4,8
reduced motion ok
```

Phát 9 ô nhịp 4/4, 120 BPM, kiểm đỉnh 0,078 tại 80 ms và vị trí dải quét không khởi động lại theo từng phách. Thử riêng giảm chuyển động. Đây là sự kiện tổng hợp qua bus, không phải nghe bản nhạc tích hợp.

### Hậu kỳ và GPU

Gọi `createPost` với renderer ghi đích vẽ, resize từ 511x999. So với `git show 54cd93c:src/render/post.ts`: `look=0` khớp kích thước, uniforms và GLSL cả ba tier sau khi bỏ khác biệt khoảng trắng; mặc định khác bản cũ. Số lượt hậu kỳ không tăng. Tổng pixel qua các lượt lần lượt 779.904, 1.304.120, 11.749.710.

Đo độc lập không trình duyệt: lấy GLSL qua Three WebGLProgram rồi dùng `python -X utf8 -` với ctypes, ANGLE GLES 3.0, framebuffer half-float. Dựng lại các lượt shader hậu kỳ trên mẫu đèn riêng, không tính RenderPass, vẽ đèn, sao chép depth hay giao diện. Dùng EXT_disjoint_timer_query, bỏ 8 lần đầu, 30 mẫu hợp lệ mỗi cấu hình. **Tất cả số đo dưới đây đều trên RTX 3060**, không phải điện thoại hoặc overlay toàn cảnh.

```text
linked 16 / 16
tier 0 540x1024 7 calls n=30 p50=0.0532 ms p95=0.0557 ms
tier 1 720x1280 9 calls n=30 p50=0.0932 ms p95=0.0948 ms
tier 2 1920x1080 16 calls n=30 p50=0.9528 ms p95=1.2984 ms
grade old #000000 #3f5978 #838d9c #adadad #cbcac9 #f1e0c7
grade new #0a081a #1a2e49 #697789 #b1b0b0 #eae7e6 #fbefdd
```

Hai hàng màu là trung bình ô 20x20 px tại tâm sáu dải thử HDR cố định ở tier 2. Đã xem bóng tắt/bật cận cảnh và trường đèn riêng trên nền trơn, hạ quầng đặc sau khi thấy lóa. Ảnh thử cục bộ trong `assets-src/C-lights/`: `bulb.png`, `tier0.png`, `tier1.png`, `view0.png` (màu mới), `view1.png` (cũ), không đưa vào commit.

Ước tính có điều kiện như vòng 1: 0,50 triệu pixel/ms và 0,08 ms/lượt cho chuỗi hiện tại cho ra 2,12 ms tier 0 và 3,33 ms tier 1. Để giữ trần 3/4 ms cần ít nhất 0,320/0,398 triệu pixel/ms tương ứng. Số lần lấy mẫu trên mỗi pixel tăng nên không xem đây là xác nhận trên máy thật.

## Not verified / risks

Không chạy trình duyệt hay dev server theo quy ước. Chưa xác nhận 60 fps, tổng ngân sách sau ghép lane, độ sáng da trên ảnh, vùng hắt cộng với băng phản chiếu lane D, che khuất bởi cành hoặc nhịp thực tế từ lane âm thanh. Ảnh mẫu không chứa cây, khung, tuyết, dây bện hay những thành phần của lane khác.

## Requests to coordinator

Không cần đổi contract. Đối chiếu `?tier=1&debug=perf` và `?tier=1&debug=perf&look=0` tại cùng camera và trạng thái reveal, lặp cho tier 0/2. Đo trên thiết bị thật khi chạm khung và ngắm ảnh gần. Kiểm vùng dưới gốc với lớp băng mới, nhất là mép các hộp quà.
