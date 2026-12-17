# Lane R-mobile result

## Done (what, where: file:line)

- `src/mobile/index.ts:10`, `src/mobile/view.ts:15`: thay stub, bám `story:phase` sau mở phong bì, hướng dẫn dọc, đề nghị toàn màn hình, cài iOS một lần, mở trình duyệt ngoài và sao chép liên kết. Không thêm bước cho desktop. Không sửa `main.ts` vì đã nối trước story.
- `src/mobile/session.ts:7`: thao tác trên `<html>` rồi khóa ngang nếu được, nút quay lại, Wake Lock, vòng đời trang và WebGL. Cổng chặn khung hình chỉ gắn vào lần đăng ký `setAnimationLoop` tiếp theo trên renderer của phiên điện thoại, trả ngay phương thức gốc. Không sửa prototype.
- `src/mobile/viewport.ts:4`, `src/mobile/mobile.css:1`, `src/styles/base.css:8`: vùng an toàn, vùng nhìn thực, bàn phím, thao tác mép, chọn văn bản và chuyển động giảm. [Quy tắc và việc cần ghép](../MOBILE.md).
- `index.html:5`, `public/manifest.webmanifest:1`, `public/icons/`: biểu tượng gốc Astra, 180/192/512 và 512 maskable, `display: fullscreen`, `orientation: landscape`, viewport và Apple meta. Không thêm phụ thuộc.
- `src/core/quality.ts:7`, `:31`, `:85`: tách thời gian GPU khỏi chu kỳ hiển thị. Không hạ nét chỉ vì màn 60 Hz mất 16,7 ms mỗi khung. Điện thoại không timer: p75 trên 22 ms trong 3 cửa sổ 60 khung để giảm, dưới 17,6 ms trong 6 cửa sổ để tăng. Sau 600 giây hoạt động hạ trần 0,1, sàn 0,7. Khoảng ngắt trên 60 giây đặt lại trần. Bỏ truy vấn sai khi disjoint và lấy lại extension khi phục hồi.

## Evidence

Nhánh `lane/r-mobile`, gốc `a78252a`. `npm run typecheck` (exit 0):

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` (exit 0):

```text
✓ 82 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     1.29 kB │ gzip:   0.62 kB
dist/assets/index-CBXXrbfb.css     28.00 kB │ gzip:   8.15 kB
dist/assets/index-CH2ZaCWd.js   1,311.26 kB │ gzip: 401.99 kB
```

```text
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 300ms
```

Build gốc cùng lệnh trước sửa: HTML 0,79 / CSS 23,08 / JS 1.301,67 kB; gzip 0,47 / 6,93 / 398,14 kB. Chênh lệch 0,50 / 4,92 / 9,59 kB; tổng gzip tăng 5,22 kB. Cảnh báo chunk trên 900 kB đã có từ gốc.

Astra qua công cụ của dự án, đã mở ảnh gốc kiểm trước khi cắt và thu nhỏ Lanczos bằng Pillow. `assets-src` được bỏ qua theo quy ước. Bốn PNG RGB đã đối chiếu với kích thước khai báo trong `dist`, tổng 690.221 byte, không tính ảnh QA ngoài `public`.

```text
node tools/gen-image.mjs assets-src/R-mobile/tree.png "Square full bleed 1024x1024 art, luxury mobile game icon master. A single majestic enchanted Christmas fir, front-on, centred perfectly in a deep midnight ink blue winter night. Keep the entire tree including brilliant eight-point champagne gold star topper and snowy base within the CENTRAL 70 percent of the square, wide unbroken navy blue padding all round, no border, no frame, unrounded corners. Cinematic photoreal miniature, crisp irregular layered frosted emerald needles, beautiful curving spiral garland of molten golden fairy lights with warm soft bloom and white hot cores, tiny crimson and rose gold glass baubles reflecting pinpricks, just a few sparkling snow crystals and faint turquoise silk aurora behind, snowdrift at foot. Singular iconic silhouette readable even very small, contrast like fine Christmas jewellery. No text, no letters, no logos, no UI, no buildings or people." opaque 1024x1024
saved assets-src/R-mobile/tree.png 1983773 bytes
```

Chromium 158.0.8127.18 headless, Playwright trên máy, mỗi lần một trang. Ưu tiên yêu cầu ảnh bắt buộc của brief R: route đọc trực tiếp `dist`, không mở dev server hoặc trình duyệt người dùng. `hasTouch: true`, `isMobile: true`, DPR máy giả lập 3. Các script QA cục bộ nằm trong `assets-src/R-mobile`, không phải bộ test đã commit. Các bảng ảnh là bằng chứng trong Git.

`node assets-src/R-mobile/check.cjs` (exit 0) chạm phong bì, đợi `explore`, chạm nút toàn màn hình, mở và đóng thư, thử bố cục mẫu K và Q. Ảnh dọc bấm tiếp tục sau khi chụp hướng dẫn xoay.

| Kích thước | Tier | Đáy ô chat / đỉnh bàn phím giả lập | Kết quả |
| --- | ---: | ---: | --- |
| [844×390](proof/844x390.jpg) | 1 | 186 / 194 px | fullscreen true |
| [915×412](proof/915x412.jpg) | 1 | 208 / 216 px | fullscreen true |
| [667×375](proof/667x375.jpg) | 0 | 171 / 179 px | fullscreen true |
| [390×844](proof/390x844.jpg) | 1 | 516 / 524 px | fullscreen true |

Đo `?debug=perf&tier=0` và `?debug=perf&tier=1`: cùng 844×390, đọc JSON của HUD sau hơn 250 rAF kể từ khi bấm vào toàn màn hình, ANGLE D3D11 NVIDIA GeForce RTX 3060. GPU là mẫu gần nhất, không phải trung bình. Ảnh HUD chụp sau khi lấy JSON nên có thể lệch vài khung.

```text
390x844 all states captured
perf {"fps":89.6,"p50":10,"p95":25.9,"worst":436.2,"hitches50ms":10,"calls":84,"triangles":210257,"textures":53,"geometries":84,"tier":0,"scale":1,"dpr":1.25,"gpuMs":6.82}
perf {"fps":84.6,"p50":9.9,"p95":22.6,"worst":372.4,"hitches50ms":7,"calls":88,"triangles":446354,"textures":61,"geometries":82,"tier":1,"scale":1,"dpr":1.6,"gpuMs":4.08}
```

Riêng R ở cả tier 0/1/2: 0 draw call, 0 tam giác. `src/mobile/index.ts:11` trả `Group` rỗng, không gắn mesh; giao diện DOM/SVG không nằm trong bộ đếm Three. Số trên là tổng toàn cảnh. `npm run check:dau` trả `check-dau: 0 hits`.

`node --experimental-transform-types assets-src/R-mobile/check-quality.mjs` (exit 0, thời gian mô phỏng):

```text
OK tier 0/1/2 and DPR caps
OK no timer: steady 60; 180 slow frames down; cooldown + 360 fast frames up; floor .7
OK GPU: 120 slow frames down, recovery, hidden ignored, 600s simulated cap .9, cooldown after 65s background
OK query ns to ms, discard disjoint queue and reacquire on restore
```

`$env:OFFLINE='1'; node assets-src/R-mobile/edges.cjs` (exit 0, không dùng phông từ mạng, [ảnh](proof/recovery.jpg)). Ép mất bằng `WEBGL_lose_context`; lần đầu bắt được GL 1282 do hậu kỳ xóa framebuffer cũ, đã xóa cache thuộc tính renderer lúc mất context và kiểm lại. Mô phỏng `visibilitychange`, wake và orientation: tạm dừng/tiếp tục đúng, xin hai lần, nhả một lần, khóa hai lần, mở khóa một lần. Các trích đoạn:

```text
WEBGL_lose_context { frozen: true, running: true, calls: 87, error: 0, phase: 'explore' }
PASS retry, WebGL loss, portrait animated, landscape, selectable letter
PASS iPhone no fullscreen: install once after intro; not on reload
PASS Zalo opens Chrome intent link with fragment; clipboard stub + denial; denied fullscreen playable
PASS portrait desktop: no guide and tier 2
```

## Not verified / risks

- Đã đọc `lanes/coord.md`, `lanes/R-mobile/BRIEF.md`, `lanes/ROUND3.md`, `lanes/ART-DIRECTION.md` và `lanes/TYPE.md` ở repo chính khi xuất hiện. Theo dõi `C:/Users/Admin/Desktop/JOB/christmas-tree/research/` từ 15:51 đến sau 16:18 ngày 17/12/2026. Không có `lane-16-mobile-fullscreen-landscape.md` hoặc `lane-17-mobile-webgl-perf-controls.md` trong cửa sổ 25 phút. `run3.log`: `lane 16 attempt 1 FAIL: This operation was aborted`, `lane 17 attempt 1 FAIL: This operation was aborted`. Không nhận là đã đọc hoặc trích kết luận của hai tệp đó. Nguồn thay thế ở `lanes/MOBILE.md`.
- Không phải kết quả trên điện thoại thật. Chưa kiểm nhiệt pin 10 phút thực, tai thỏ, vuốt hệ điều hành, Safari/PWA thực, Chrome intent mở app ngoài hay IME. Đã thử không có API fullscreen, từ chối và luồng cài một lần bằng giả lập. Lượt lặp edges trực tuyến cuối gặp timeout chờ DOMContentLoaded 20 giây; lượt ngoại tuyến không dùng Google Fonts đạt. Không kết luận nguyên nhân mạng từ đó.
- Nhánh này K còn stub và Q chưa ghép. Bàn phím là thay đổi `visualViewport.height` giả lập với ô nhập thật và bàn phím mẫu. Không có bằng chứng gameplay, kết nối phòng hoặc chat thực. FPS trung bình không đảm bảo 60 fps ổn định: p95 vượt 16,7 ms ở cả hai tier.

## Requests to coordinator

1. Giữ các bổ sung `head` và touch khi ghép P; nạp phông nội bộ theo `lanes/TYPE.md`. Kiểm lại với bundle đầy đủ sau K/Q, đặc biệt HUD đi bộ, chat và quyền giữ màn hình sáng trên HTTPS.
2. Đối chiếu báo cáo 16 và 17 nếu sinh muộn. Xác nhận phòng riêng khi mở từ shortcut với O, không đưa khóa vào manifest. Nếu thay cách đăng ký animation loop, chuyển điều kiện visibility/context vào callback của `main.ts` và bỏ cổng đăng ký một lần của R.
