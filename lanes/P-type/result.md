# Lane P-type result

## Done

- `index.html:10`, `src/styles/base.css:4`, `lanes/TYPE.md:1`: giữ `lang="vi"`, preconnect và CSS2 `display=swap`. Năm kiểu chữ thực dùng, không khóa `text=`. Có stack dự phòng, màu mực, kerning, ligature và khoảng dòng dùng chung.
- `src/story/story.css:160`, `src/story/story.css:195`, `src/story/story.css:444`, `src/story/story.css:496`: tiêu đề màu ngà và vàng champagne, chữ đề tặng, dấu sáp, thư, chữ ký và lời chúc. Giấy cotton có vân hoa tuyết và hạt nhũ từ astra-local được dùng cho cả tấm thiệp lẫn giấy viết thư.
- `src/story/view.ts:20`, `src/story/view.ts:104`, `src/story/index.ts:91`, `src/memories/lightbox.ts:74`, `src/memories/memories.css:31`, `src/memories/memories.css:113`, `public/gift/config.json:7`: thống nhất Anh/Em, sửa lời thư, sáu chú thích, lời chúc, nút, nhãn trợ năng và thông báo lỗi. Giữ hai tiếng cuối trên cùng dòng khi hiện thư, không sửa nội dung cho trình đọc màn hình. Không đổi người gửi/nhận, mã khóa, thời gian, địa điểm hay đường dẫn và thứ tự ảnh/video.
- `tools/type-specimen.html:1` là trang mẫu độc lập. `tools/fetch-fonts.mjs:4` mặc định chỉ đọc CSS; có chế độ riêng để điều phối viên lấy WOFF2, giấy phép và CSS nội bộ khi được duyệt. Không thêm dependency.

## Evidence

### Chọn phông

[So 16 họ phông](comparison.png) | [Mẫu chữ tiếng Việt trên nhung và giấy](specimen.webp) | [Bản in tĩnh trước và sau](print/)

Đối chiếu `ofl/<family>/METADATA.pb` của Google Fonts và bảng `cmap` của các kiểu nạp từ CSS2 trong bộ nhớ trình kết xuất. Cả 16 họ ghi OFL. Bodoni Moda không khai báo `vietnamese` và chỉ có 42/134 chữ Việt ngoài ASCII trong bài thử nên loại. Ba họ đã chọn đều có 134/134 ở từng kiểu dùng. Câu thử trong trang mẫu phủ 29 chữ cái tiếng Việt sau khi bỏ dấu thanh, giữ dấu mũ, trăng và râu.

- **Cormorant Garamond 600 đứng và nghiêng**: ở cùng 62 px, nét cong và đuôi chữ g thoáng hơn Playfair Display, lòng chữ và chữ nghiêng ít chiếm ngang hơn Noto Serif Display. Bỏ tracking âm mạnh của bản cũ. Trên 375 px, hai vế tiêu đề có cỡ 52,5 px, dòng 1,26.
- **Great Vibes 400**: nét G kéo dài ôm dưới chữ ử, chữ E mở. Pinyon Script và Updock mảnh, khó đọc hơn ở cỡ thân thư. Giữ nét nối tự nhiên, không thêm khoảng chữ. Thử ở 22 px rồi nâng thân thư lên 24 đến 28 px, dòng 1,52. Cỡ đề tặng khoảng 34,4 px trên điện thoại và 60,3 px trên laptop.
- **Be Vietnam Pro 400 và 500**: giữ ngôn ngữ nút sẵn có, dấu rõ ở cỡ nhỏ và số ngày tháng dễ đọc. Bỏ 300. Độ cao hợp của các đường bao chữ Việt trong bài thử lần lượt là 1,193 em cho serif đứng, 1,183 em cho serif nghiêng, 1,490 em cho script và tối đa 1,441 em cho sans. Các mức dòng tương ứng là 1,26 / 1,52 / 1,5. Đây là đo hình chữ, không phải khẳng định mọi trình duyệt đều xếp dòng y hệt.

### Kiểm tra và dung lượng

Chạy trên nhánh `lane/p-type`, mốc trước khi sửa `a98af8d`. Đuôi đầu ra thực tế (bỏ mã màu):

```text
> node tools/fetch-fonts.mjs --check
CSS2: 5 faces, 10 WOFF2 rules (latin + vietnamese)
Check only. No font files downloaded or written.

> npm run check:dau
> giang-sinh-cua-hai-ta@2.0.0 check:dau
> node scripts/check-dau.mjs

check-dau: 0 hits
check-dau exit: 0

> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

tsc exit: 0

> npx vite build
✓ 77 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.78 kB │ gzip:   0.46 kB
dist/assets/index-DVjCfAmx.css     23.85 kB │ gzip:   7.13 kB
dist/assets/index-blw1UVb0.js   1,301.69 kB │ gzip: 398.19 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 299ms
build exit: 0
```

`git diff --check` không báo lỗi. `node --check tools/fetch-fonts.mjs` trả 0. Thử thêm bằng Node với DOM tối thiểu, so JSON với mốc gốc, chạy nhánh tự lưu trong bộ nhớ với WOFF2 giả, HEAD thật cho giấy phép và chặn ghi đĩa:

```text
writeLetter: 3 fixtures passed (original SR copy, grapheme and final pair, multiline)
config: NFC, identity / dates / lock / sources / posters / places / media order unchanged
simulation passed: 10 local URLs, 10 unicode ranges, 3 OFL sources reachable; zero files written
```

Đo hai bản `npx vite build` bằng `(Get-ChildItem dist -Recurse -File | Measure-Object Length -Sum).Sum` và kích thước tệp:

| Byte | Trước | Sau | Chênh lệch |
| --- | ---: | ---: | ---: |
| HTML | 799 | 789 | -10 |
| CSS | 23085 | 23859 | +774 |
| JS | 1301619 | 1301693 | +74 |
| Toàn bộ dist, gồm public | 15293357 | 15356636 | +63279 |

Không tính phông ngoài CDN vào dist. Cảnh báo chunk > 900 kB đã có từ bản gốc. Bằng chứng trong `lanes/` không được phát hành vào dist.

| Chi phí WebGL tăng thêm của P-type | Tier 0 | Tier 1 | Tier 2 |
| --- | ---: | ---: | ---: |
| Draw calls | 0 | 0 | 0 |
| Tam giác | 0 | 0 | 0 |

Đếm theo hình học: không có mesh, buffer hay đường vẽ mới, tất cả là chữ DOM và ảnh nền CSS. `@(git diff --unified=0 -- '*.ts' | Select-String '^\+[^+].*(Mesh|Geometry|renderer\.|material\.|scene\.add|BufferAttribute|WebGL)').Count` trả `0` trước khi stage. Không phải số đo FPS hoặc số draw calls tổng của ứng dụng.

### Ảnh và tương phản

```text
node tools/gen-image.mjs assets-src/P-type/noel.png "Seamless tileable texture, top-down, flat even lighting, no shadows, no text. Superb photorealistic macro scan of unprinted warm ivory French cotton rag letterpress paper for a private Christmas love letter. Full bleed, gentle pressed irregular fibers and tiny flecks of champagne gold leaf suspended sparsely among the fibers, extremely subtle pearlescent highlights, faint organic snow-crystal shapes embossed into the pulp like an understated watermark. Luxurious warm cream parchment, low contrast, luminous and clean with abundant quiet space to write on. No stains, no objects, no borders, no lettering, no folds, no vignetting, no strong pattern." opaque 1024x1024
saved assets-src/P-type/noel.png 2653772 bytes
```

Đã mở ảnh gốc, kiểm vân và chuyển từ 1254 × 1254 thực nhận sang `public/textures/P-type/noel.webp` 896 × 896 bằng Pillow LANCZOS, WebP q82, method 6. Một ảnh 62554 byte cho cả ba tier, không lặp ô.

Đo tỷ lệ tương phản sRGB bằng độ chói tuyến tính. Với mực thư và chữ ký, lấy mức thấp nhất trên toàn ảnh giấy. Với phong bì, dùng miền đề tặng gốc x=320..703, y=60..249. Điểm giấy sậm nhất làm mực cũ chỉ đạt 2,93:1, đã đổi màu chữ riêng trên nắp thư. Với lớp phủ lấy nền trắng phía dưới ở độ đục thấp nhất; không tính chuyển cảnh.

```text
Letter 7.30
Signature 5.33
Envelope 4.67
Memory gld 5.00
Memory iv 6.34
hint 8.07
CTA 8.65
```

## Not verified / risks

⚠️ DEVIATION DETECTED: Mục 9 của `lanes/coord.md` cấm lane mở browser và dev server. Vì vậy **không có screenshot ứng dụng đang chạy**. Thay bằng bằng chứng in tĩnh để kiểm kiểu chữ, không dùng thay nghiệm thu giao diện thật. Không thay đổi quyền điều phối.

- `specimen.webp` kết xuất HTML của trang mẫu bằng PyMuPDF, ánh xạ biến CSS và ghép nền bằng Pillow. `print/{intro,letter,memory,finale}-{1366x768,375x812}-{before,after}.webp` gồm 16 bản so chữ dựng tĩnh từ nội dung trước/sau, cỡ chữ theo CSS, ảnh sản phẩm và nền tham chiếu r1/r2. Đây là bản dàn lại, không chạy JS, không mô phỏng chính xác dòng CSS, phông dự phòng, biểu tượng, hiệu ứng, vùng cuộn hay vị trí 3D. Các lệnh dựng cục bộ `python -X utf8 assets-src/P-type/press.py`, `python -X utf8 assets-src/P-type/qa.py` và `python -X utf8 assets-src/P-type/proofs.py` dùng tệp tạm không đưa vào Git.
- Chưa kiểm trình duyệt thật, thiết bị 375 px, tốc độ thay phông, tên rất dài, phản hồi cảm ứng, điều hướng bàn phím hoặc chuyển động. Chưa tải phông về VPS, chưa chạy ghi WOFF2 thật. Chỉ dùng dữ liệu phông trực tuyến trong bộ nhớ để in mẫu và kiểm glyph.

## Requests to coordinator

1. Chụp intro, thư sau khi hiện hết, ảnh đầu và finale ở 1366 × 768 và 375 × 812 trên bản trước/sau, đợi `document.fonts.ready`. Kiểm dấu ở nắp thư khi xoay, vị trí chữ ký khi cuộn, ngắt câu ở lời chúc, âm thanh, focus, nút điều hướng và mạng chậm. Không cần đổi hợp đồng module.
2. `src/particles/finale.ts:127` đang đặt cứng Source Serif 4, `src/props/welcome.ts:118` dùng Georgia. Nhờ chủ các lane áp dụng `lanes/TYPE.md` cho chữ canvas để tránh tự rơi về phông hệ thống. Không chỉnh hai tệp này tại P-type.
3. Chỉ sau khi được duyệt tải phông, chạy `node tools/fetch-fonts.mjs --download` và đổi link như `lanes/TYPE.md`. Bản hiện tại vẫn dùng Google Fonts.
