# Lane G-story result2

## Done

Nhánh `lane/g-story`, nền `54cd93c`. Đã mở cả bốn ảnh `lanes/review/r1-*.jpg` (intro, toàn cảnh, cận cảnh và dọc). Dùng mục tiêu 75–85% theo phụ lục mỹ thuật thay cho mốc 70% ban đầu.

- P1 âm thanh: bỏ `src/story/audio.ts`, synth, nhạc tệp, xử lý duck và chuông riêng. `src/story/index.ts:73` chuyển nút tắt tiếng sang `sound:mute` (kể cả khi nằm trong dialog), gửi `sound:sfx` cho tick, seal, paper, page, sparkle. Phát `story:phase` reveal ngay trong lượt submit hợp lệ để I có thể mở AudioContext, không chờ chuyển động. `src/story/view.ts:92` báo từng đoạn có chữ, không dồn tiếng khi bấm Đọc hết hoặc giảm chuyển động.
- P1 camera: `src/story/camera.ts:62` tính khoảng cách theo chiều cao tới chóp sao và FOV dọc, không lùi máy theo bề ngang điện thoại. Điểm cuối chuyến bay chính là góc bàn giao cho orbit. `src/story/story.css:368` đưa gợi ý và Thư cho em về hai đầu một hàng dưới, có vùng an toàn, không xếp chồng lên quà.
- P2 mở quà: `src/story/view.ts:32`, `src/story/story.css:253`, `src/story/index.ts:99`. Năm mảnh sáp theo năm đường nứt khớp nhau, chớp ánh mật ong. Nắp lật từ 0,22 s, đổi mặt lót đỏ nhũ khi qua cạnh, thiệp Gửi Em (tên từ cấu hình) trượt từ trong túi lúc 0,64 s. Đợi 1,65 s theo `uTime` rồi mới bay 4,6 s, vẫn bật đèn trong 2,4 s. Đọc ngay nếu giảm chuyển động.
- P2 thư và ánh sáng: `src/story/story.css:404` và `src/story/story.css:445` giữ ánh nến trên giấy khi cuộn, kẹp hoa ép và quả đỏ bằng băng giấy, chữ chảy quanh hoa. `src/story/story.css:120` thêm 2/5/8 đốm sao theo tier, quầng ấm và tan mờ; tắt chuyển động ở `src/story/story.css:531`.

## Evidence

Chạy tại gốc worktree, gỡ màu terminal. Kết quả sau chỉnh sửa cuối:

```text
> npm run typecheck

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0
```

```text
> npx vite build
vite v8.4.4 building client environment for production...
transforming...
✓ 56 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index-DtTmHDsR.css     21.52 kB │ gzip:   6.55 kB
dist/assets/index-BZh37UQI.js   1,207.93 kB │ gzip: 362.37 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 332ms
build exit 0
```

- Trước sửa, cùng lệnh: CSS `index--DnOMgem.css` 5,03 kB gzip, JS `index-rL2LL4Rn.js` 363,13 kB gzip. Sau sửa, tổng CSS + JS 368,92 thay vì 368,16 kB gzip (**+0,76 kB** theo Vite). Đo độc lập bằng tổng `node:zlib.gzipSync` từng tệp: 366114 → 366867 byte (+753). Không thêm dependency. Cảnh báo chunk đã có ở baseline.
- `git diff --check` không lỗi. `impeccable.cmd detect --json src/story/story.css src/story/view.ts src/story/index.ts src/story/camera.ts` trả `[]`, exit 0.
- Hai lần chạy `node tools/gen-image.mjs` với astra-local (hoa ép transparent, giấy lót opaque, yêu cầu 1024x1024). Đã mở cả hai ảnh gốc và kiểm cận WebP sau chuyển đổi với Pillow. Raw không commit:

```text
saved assets-src/G-story/winter-flower.png 1559273 bytes
saved assets-src/G-story/starlight.png 2274713 bytes
```

- `public/textures/story/winter-flower.webp`: 384×420 RGBA, 52.512 B. `public/textures/story/starlight.webp`: 800×800 RGB, 63.034 B. Kiểm bằng `python -X utf8 -`: giải mã từng WebP, đối chiếu URL trong CSS đã build, so từng byte với dist, giới hạn 1024 px (HD tier 2 tối đa 2048 px). Kết quả: `9 urls, 1033108 bytes total`, dưới 2,5 MB. Năm polygon trong CSS đã nén có diện tích 2209 + 1906 + 2182,5 + 1656 + 2046,5 = 10000 trên mặt 100×100, các cạnh trong ghép đôi ngược chiều. Kiểm theo --dx vì Vite đổi :nth-child(1) thành :first-child.

### Kiểm tra hành vi và hình học

`node --input-type=module -` với script tạm trong bộ nhớ, jsdom 23.0.1 từ cache, TypeScript transpileModule, Three r187, camera-controls và GSAP thật. Gọi createStory, đưa uTime đi qua từng mốc, ghi sự kiện bus và duyệt story.object: **tier 0/1/2 đều thêm 0 draw call, 0 triangle WebGL**. Đã thử khóa trước scene-ready, mã sai và mã 0123, cả hai cách mở, uReveal 0/0,5/1, giữ góc trước khi bay, idle, thu phóng wheel, focus kỷ niệm rồi ngắt giữa đường để quay về, nút tiếng trong dialog, 3 đoạn có chữ và 1 đoạn trống, Đọc hết, Escape, finale:heart, replay và dispose.

Chiếu trục (0,0,0) tới (0,4.658,0) bằng camera thực cuối chuyến bay ở FOV 40°. R1 dùng công thức cũ ở 54cd93c. Giải mã 21.254 đỉnh của `public/models/gifts.glb` bằng GLTFLoader + Meshopt, bỏ vật liệu, áp transform như `src/environment/index.ts:11`. Lấy mép dưới lớn nhất của quà ở 91 góc cách nhau 4° với cao độ và zoom mặc định. Gap là ước lượng bảo thủ theo chiều dọc: (1 − maxGift) × chiều cao màn hình trừ đệm đáy và nút 46/48 px. Giả lập inset dưới 34 px ở 375/390, 0 px ở các khổ còn lại. Đây không phải số đo pixel từ ảnh chụp trình duyệt.

```text
320x480 R1=74.51% R2=76.03% top=7.19% maxGift=88.93% gap=3.1px radius=8.420
wheel [ '3.000', '14.000' ]
PASS tier=0 reduced=false calls=0 tris=0 return=4.44e-16 pages=3 seal/flight/mute/letter/skip/Escape/finale/replay/dispose
320x568 R1=72.59% R2=76.03% top=7.19% maxGift=88.93% gap=6.9px radius=8.420
wheel [ '3.000', '14.000' ]
PASS tier=0 reduced=false calls=0 tris=0 return=4.44e-16 pages=3 seal/flight/mute/letter/skip/Escape/finale/replay/dispose
375x812 R1=59.47% R2=76.03% top=7.19% maxGift=88.93% gap=9.9px radius=8.420
wheel [ '3.000', '14.000' ]
PASS tier=1 reduced=false calls=0 tris=0 return=4.44e-16 pages=3 seal/flight/mute/letter/skip/Escape/finale/replay/dispose
390x844 R1=59.51% R2=76.03% top=7.19% maxGift=88.93% gap=13.4px radius=8.420
wheel [ '3.000', '14.000' ]
PASS tier=1 reduced=true calls=0 tris=0 return=4.44e-16 pages=0 seal/flight/mute/letter/skip/Escape/finale/replay/dispose
1024x768 R1=74.51% R2=76.03% top=7.19% maxGift=88.93% gap=21.6px radius=8.420
wheel [ '3.000', '14.000' ]
PASS tier=2 reduced=false calls=0 tris=0 return=4.44e-16 pages=3 seal/flight/mute/letter/skip/Escape/finale/replay/dispose
1440x900 R1=74.51% R2=76.03% top=7.19% maxGift=88.93% gap=33.6px radius=8.420
wheel [ '3.000', '14.000' ]
PASS tier=2 reduced=true calls=0 tris=0 return=4.44e-16 pages=0 seal/flight/mute/letter/skip/Escape/finale/replay/dispose
```

## Not verified / risks

- Theo quy định lane, không mở browser hoặc dev server. jsdom không render CSS; chưa xác nhận chuyển động ghép WebGL, chạm thật, notch, FPS hay âm thanh phát ra. `src/sound/index.ts` ở nhánh này vẫn là stub của I. Đã kiểm thông điệp, không khẳng định chất âm hoặc duck video. Các con số hình học không bao gồm cành ngoài rìa, bloom hoặc props thay thế sau ghép.
- Trên màn hẹp, phần tán rộng nhất có thể tràn hai mép ngang để ưu tiên chiều cao. Giới hạn thu phóng 3–14 m vẫn cho phép lùi để xem toàn bộ. Khoảng hở chỉ tính cho khung mặc định, không phải lúc người dùng zoom sát.

## Requests to coordinator

Không cần đổi contract. Sau ghép I và các lane cảnh, kiểm 375×812 và 1024×768, nhất là khoảng 0,22–1,65 s sau bấm mở, góc sao với notch, quà khi xoay, thư dài, tắt tiếng từ intro, chuyển ảnh sang video và replay. Kiểm các mốc âm thanh với uReveal vì camera đợi thiệp nhưng phase reveal vẫn phát ngay.
