# Lane C-lights result

## Done

- `src/lights/index.ts:10`: dây bện theo `garlandPoint`, đi sau khung ảnh. Bóng chính cách đều theo chiều dài cung; nhánh micro lệch nửa vòng, rải có seed gần đầu cành.
- `src/lights/index.ts:44`: các PointLight không bóng đổ bám trọng tâm có trọng số của phần dây đã sáng theo từng vùng. Giới hạn 4 khi ép tier 2 trên mobile.
- `src/lights/index.ts:82`: tải texture theo `ctx.base`, tạo hai bộ InstancedMesh và TubeGeometry. Tier 2 thêm hai bộ quầng dùng chung ma trận, màu và tín hiệu bật sáng với từng bóng. Có dọn tài nguyên và đường lui nếu ảnh lỗi.
- `src/lights/bulbs.ts:12`: thân kính và đui tiện theo tiết diện, cổ đồng, vải bện, phản xạ rừng đêm, chân tiếp điện và dây tóc xoắn mô phỏng trong shader. Hạ quầng và độ sáng thân khi máy quay tới gần để giữ chi tiết.
- `src/lights/bulbs.ts:18`: `d = 0.94 * distance`, `smoothstep(d, d + 0.06, uReveal)` để bóng cuối đạt đủ sáng tại 1. Mốc 2,4 giây do story điều khiển. Nhịp riêng theo `uTime`; biên độ nguồn HDR từ 4,6 tới 10,7 trước dao động tối đa 11%.
- `src/render/post.ts:16`: AgX, tông lạnh vùng tối, ấm vùng sáng, vignette, hạt mịn theo đồng hồ chung. Chỉ tier 2 có SMAA và sắc sai hướng tâm (tách đỏ/xanh tối đa 0,481 px ở góc). Giữ nguyên `Post`.
- `src/render/post.ts:44`: bloom cộng HDR, ngưỡng 1,0. Thu nhỏ cả lượt tách sáng và mipmap trên điện thoại, cập nhật lại kích thước sau resize. Không thêm dependency.

## Evidence

Trên nhánh `lane/c-lights`, bản gốc `e896962`. Hai lệnh sau chạy sau lần chỉnh shader cuối, cùng exit 0.

```text
> npm run typecheck

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

```text
> npx vite build
vite v8.4.4 building client environment for production...
transforming...
✓ 22 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.79 kB │ gzip:   0.47 kB
dist/assets/index-6Kxp8DJy.css    0.87 kB │ gzip:   0.51 kB
dist/assets/index-14q9W1_x.js   965.80 kB │ gzip: 277.54 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 519ms
```

Build trước sửa: `index-diBP1lfx.js` 958.393 byte, gzip 274,61 kB. Sau sửa: 965.807 byte, **+7.414 byte JS**, khoảng +2,93 kB gzip. Cảnh báo chunk trên 900 kB đã có từ bản gốc.

### Texture

Chạy `node tools/gen-image.mjs` với ba prompt riêng, `opaque 1024x1024`, qua cấu hình astra-local sẵn có. Đã mở cả ba ảnh gốc và ba WebP. Pillow cắt tâm kính và quầng, ghép mép vải, nén WebP. SHA-256 của từng ảnh trong `dist` khớp bản tương ứng ở `public/textures/lights/`.

```text
saved assets-src/C-lights/glint.png 496366 bytes
saved assets-src/C-lights/braid.png 3833452 bytes
saved assets-src/C-lights/glass.png 1546046 bytes
braid.webp 20632 bytes, matches dist=True
glass.webp 25270 bytes, matches dist=True
glint.webp 402 bytes, matches dist=True
```

Kính 512 px, vải 256 px, quầng 128 px. Tổng 45.902 byte tier 0/1, 46.304 byte tier 2. PNG và `.env` không nằm trong commit.

### Hình học và hành vi

Đo bằng Node 24 (`node --no-warnings --input-type=module` qua stdin), gọi `createLights` với config hiện tại, thay trình tải ảnh DOM bằng texture trống sau khi xác nhận tệp tồn tại. Đếm mỗi Mesh một vật liệu là một lượt vẽ, cộng `geometry.index.count / 3 * số instance`, tính cả dây và quầng, trước culling. Không phải `renderer.info` của toàn cảnh.

| Tier | Dây chính + micro | Draw calls | Tam giác | PointLight | Quầng |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 | 288 + 312 = 600 | 3 | 46.256 | 3 | 0 |
| 1 | 448 + 952 = 1.400 | 3 | 155.436 | 4 | 0 |
| 2 | 576 + 2.424 = 3.000 | 5 | 405.428 | 8 | 3.000 |

Kiểm ma trận hữu hạn, lặp lại đúng seed, chân bóng nằm trên dây trong sai số dưới 0,01 mm, khoảng cách bật tăng từ 0 tới 1, không có tâm micro trong vùng trống ảnh của config hiện tại. Log `palette` theo thứ tự champagne/vàng/đỏ; `spill` là tổng cường độ khi `uReveal` lần lượt bằng 0, 0,25, 0,5, 0,75, 1 và về 0.

```text
tier 0 288+312 lights=3 draws=3 4592+24192+17472=46256 palette=507/79/14 spill=0/0.731/1.57/2.398/3.15/0 cord=34.500m
tier 1 448+952 lights=4 draws=3 8940+93184+53312=155436 palette=1180/183/37 spill=0/0.913/1.937/2.831/3.44/0 cord=34.500m
tier 2 576+2424 lights=8 draws=5 16100+179712+1152+203616+4848=405428 palette=2558/359/83 spill=0/0.95/2.02/3.158/4.32/0 cord=34.500m
forced mobile cap + missing map recovery OK
```

### Hậu kỳ

Theo dõi `createPost` và composer thật bằng renderer ghi lại đích vẽ, resize từ 511x999 sang kích thước dưới đây. Không tính RenderPass của cảnh, clear hay sao chép depth. Diện tích cộng tất cả các lượt vẽ, không phải số lần lấy mẫu texture.

| Tier | Buffer | Tách sáng | Mip đầu | Số mức | Lượt vẽ | Tổng pixel |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 0 | 540x1024 | 270x512 | 135x256 | 3 | 7 | 779.904 |
| 1 | 720x1280 | 360x640 | 180x320 | 4 | 9 | 1.304.120 |
| 2 | 1920x1080 | 1920x1080 | 960x540 | 6 | 16 | 11.749.710 |

Ước lượng có điều kiện cho mobile: giả sử thông lượng hiệu dụng 0,5 triệu pixel/ms của chuỗi shader này, chi phí cố định 0,08 ms/lượt, ta có **2,12 ms tier 0** và **3,33 ms tier 1**. Để đạt trần 3/4 ms với cùng chi phí cố định cần tương ứng ít nhất 0,320/0,398 triệu pixel/ms. Đây là mô hình ngân sách, không phải phép đo điện thoại.

Thử độc lập không trình duyệt: lấy GLSL do Three `WebGLProgram` tạo, biên dịch và liên kết qua Python `ctypes` với ANGLE GLES 3.0 trên RTX 3060. Xem mẫu bóng tắt/bật cận cảnh và dải đèn đang sáng dần trên nền trơn. Mẫu dùng geometry và WebP thật, không thay cho ảnh toàn cảnh. Đo riêng chuỗi hậu kỳ mobile dựng lại trên framebuffer half-float bằng `EXT_disjoint_timer_query`, bỏ 5 lượt đầu, 30 mẫu hợp lệ mỗi cấu hình. Kết quả chỉ áp dụng GPU desktop này.

```text
linked 17 / 17
540x1024, 7 calls, n=30, p50=0.1285 ms, p95=0.5519 ms
720x1280, 9 calls, n=30, p50=0.1574 ms, p95=0.3348 ms
```

## Not verified / risks

- Không chạy trình duyệt/dev server theo quy ước lane. Chưa xác nhận 60 fps, chi phí hậu kỳ trên điện thoại thật, độ che của cành, độ sáng da trong ảnh, hoặc nhịp kết thúc với sao sau tích hợp.
- Chưa bật DOF: chưa có phép đo phần chi phí tăng thêm không quá 2 ms ở camera và kích thước đích thực. Phản chiếu trên bóng dùng matcap, không phải truyền sáng vật lý.

## Requests to coordinator

Không cần thay contract. Khi ghép cảnh, kiểm từ góc mở đầu và khi zoom ảnh ở `?tier=0`, `?tier=1`, `?tier=2`. Đo GPU trên máy thật với toàn cảnh, nhất là lúc bật đèn và khi frame video chạy.
