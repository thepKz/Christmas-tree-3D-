# Lane B-ornaments result

## Done

- `src/ornaments/index.ts:16` thay stub bằng 10 nhóm đồ treo, một nhóm phụ kiện dùng chung, satin, khung sao và lõi sao. `src/ornaments/index.ts:97` dùng thời gian và gió từ `ctx.uniforms` để xoay cả thân, móc và vùng chạm quanh cùng điểm treo. Không có đồng hồ hay vòng render riêng.
- `src/ornaments/surface.ts:15` ghép mặt lưới, mặt tiện, dây uốn và mặt cắt trong cùng buffer có chỉ số. `src/ornaments/pendants.ts:5` dựng nắp kim loại dập, móc, dây và khoen. `src/ornaments/pendants.ts:29` dựng bốn dáng thủy tinh tráng bạc, băng xoắn, chuông có quả lắc, kẹo sọc xoắn, quả thông xếp vảy, tim nỉ có đường khâu và nơ nhung hai vòng với đuôi xẻ chữ V.
- `src/ornaments/crown.ts:6` dựng sao nổi hai mặt, cạnh vát, dây vàng uốn, đinh trang trí, lõi hổ phách và chân cắm. `src/ornaments/crown.ts:59` dựng hai dải satin ở tier 0, ba dải ở tier 1 và 2.
- `src/ornaments/finishes.ts:6` dùng mặt nạ lá vàng và nhũ, độ nhám biến thiên theo lớp bạc cùng hạt lấp lánh HDR phụ thuộc góc nhìn. `src/ornaments/finishes.ts:63` cho lõi sao sáng ở cuối lượt reveal. `src/ornaments/finishes.ts:68` lấy `ctx.envMap` lúc tạo vật liệu, có phương án dự phòng nếu tải texture lỗi. Không bật transmission.
- `src/ornaments/hanging.ts:6` lọc `ornamentSlots` theo `memorySlots(6)` và tránh dải lụa trước khi chọn điểm cách đều. `src/ornaments/hanging.ts:40` đăng ký vùng chạm riêng, bỏ thao tác kéo, hủy hoặc đa chạm. `ornament:tap` mang object ở tâm vật và pitch theo Hz: 523.25, 587.33, 659.26, 783.99, 880.

## Evidence

Đo ở nhánh `lane/b-ornaments` so với stub tại `e896962`, Node v24.18.0. Không mở trình duyệt hoặc chạy dev server.

`npm run typecheck` (exit 0):

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` (exit 0, bỏ mã màu terminal):

```text
✓ 26 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.79 kB │ gzip:   0.47 kB
dist/assets/index-6Kxp8DJy.css    0.87 kB │ gzip:   0.51 kB
dist/assets/index-B9aRmxF8.js   975.51 kB │ gzip: 281.65 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 188ms
```

Đã chạy `npx vite build` trước khi sửa: `index-diBP1lfx.js` 958.39 kB, gzip 274.61 kB; `✓ built in 691ms`. So sánh `Get-ChildItem dist/assets/*.js | Select-Object Name,Length`: 958393 → 975510 byte, **+17117 byte JS**, khoảng **+7.04 kB gzip**. Cảnh báo 900 kB có cả ở bản gốc.

Tạo bốn ảnh qua `node tools/gen-image.mjs` với astra-local, `opaque 1024x1024`, tối đa ba yêu cầu đồng thời. Đã mở ảnh ghép của cả bốn nguồn trước khi đóng gói.

```text
saved assets-src/ornaments/guilloche.png 1930792 bytes
saved assets-src/ornaments/glitter.png 1479218 bytes
saved assets-src/ornaments/silver.png 3472230 bytes
saved assets-src/ornaments/velvet.png 4056647 bytes
```

PIL và NumPy xử lý đường nối, đóng ba kênh dữ liệu tuyến tính R hoa văn, G nhũ, B bạc vào `public/textures/ornaments/gilt.webp` (1024×512, lossless, 750046 byte). Giải mã và so từng pixel với ảnh ghép: trùng khớp, sai lệch hai cột mép bằng 0. `public/textures/ornaments/pile.webp` (512×512, q80, 61104 byte) cấp độ nhám và bump cho vải. Tổng **811150 byte** dưới 2.5 MB, hai file có trong `dist/textures/ornaments/`.

Đo bằng `node --input-type=module -` với Three.js thực và `TextureLoader` giả lập, dùng `traverseVisible` cộng `geometry.index.count / 3 * (mesh.count ?? 1)` cho từng mesh. Mỗi mesh một material opaque, không chia groups. Số draw là toàn bộ lane nếu nhìn thấy hết, một lượt vẽ chính, không tính postprocessing. Không tính vùng chạm ẩn. Sau khi phát hiện tier 2 vượt 824 tam giác, giảm từ chín còn tám nếp dập mỗi nắp và chạy lại cả ba tier:

```text
tier=0 count=60 draws=14 triangles=36648 minSlot/center/ribbon=0.3451/0.3897/0.3760 taps=60 pitches=5 angle=0.267524 dispose=OK
tier=1 count=110 draws=14 triangles=76672 minSlot/center/ribbon=0.3246/0.3931/0.3760 taps=110 pitches=5 angle=0.267524 dispose=OK
tier=2 count=180 draws=14 triangles=158304 minSlot/center/ribbon=0.3208/0.3929/0.3760 taps=180 pitches=5 angle=0.267524 dispose=OK
```

- Giới hạn 14 draw và 40000 / 80000 / 160000 tam giác. Khoảng cách nhỏ nhất tính bằng mét từ slot gốc, tâm đích và đỉnh lưới satin ở tư thế nghỉ đến 6 tâm ảnh, đều lớn hơn 0.32 m. Kiểm tra các thuộc tính hữu hạn và độ dài normal trên 0.99.
- Đặt camera cách từng đích 0.5 m theo pháp tuyến rồi phát `pointerdown` và `pointerup` giả lập vào EventTarget. 350/350 lần trúng đúng object và pitch. Kéo 9 px rồi trả về, hủy và đa chạm đều không phát tap. Khi tắt gió, góc đo ở 0.15 s khớp `0.43 * exp(-3*t) * sin(9*t)` với sai số dưới 1e-6 rad, pivot không đổi, sau 4 s về vị trí ban đầu. Kiểm cả gió bật, `envMap` null, lỗi tải cả hai texture và dispose không xóa đích của lane khác.
- Kiểm shader ngoại tuyến bằng `python src/ornaments/.proof.py` (bộ đo tạm đã gỡ). Lấy source qua `WebGLPrograms` và `WebGLProgram` của Three.js r187, biên dịch và liên kết trong EGL pbuffer. Đã xem ảnh ghép 10 kiểu đồ treo và sao với texture WebP thật, ánh sáng studio giả lập; đã chỉnh nếp nơ, đường khâu, vảy thông và hoa văn chuông. Ảnh cục bộ: `assets-src/ornaments/contact.png` (gitignored cùng các bản gốc).

```text
OpenGL ES 3.0.0 (ANGLE 2.1.25519 git hash: df15136b959f)
Compiled and linked: 14 mesh pairs
```

## Not verified / risks

Chưa đo FPS điện thoại hoặc xác nhận hình ảnh toàn cảnh, độ chói qua bloom, vùng che của cành và khung ảnh, âm thanh hay thao tác cảm ứng thật. Ảnh ngoại tuyến không phải ảnh chụp ứng dụng tích hợp. Vùng chạm dùng hình bao và loại mặt khuất theo pháp tuyến, không raycast từng lá kim.

## Requests to coordinator

Không cần đổi hợp đồng. Khi ghép lane, kiểm góc chính diện và góc nghiêng ở ba tier, độ sáng sao cuối reveal, ưu tiên khung ảnh nếu chồng vùng chạm, tiếng chuông từ lane G và FPS trên thiết bị mục tiêu.
