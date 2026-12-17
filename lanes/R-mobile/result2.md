# R-mobile 2: màn hình ngang và phiên chơi trên điện thoại

## Phân loại trước khi sửa

Đọc [16](../../research/lane-16-mobile-fullscreen-landscape.md), [17](../../research/lane-17-mobile-webgl-perf-controls.md), [quy tắc HUD](../MOBILE.md#coordinator-rules-after-user-review-2026-12-17-issue-image-lanesreviewissue-hud-v1png-fix-lanesreviewhud-v2-667x375jpg) và ảnh review. Mốc so sánh `c598fa9`. Cột “doing” là phạm vi nhận sửa, kết quả ở các phần sau.

| Ưu tiên | Mục | Trạng thái trước vòng 2 |
| --- | --- | --- |
| P0 | iOS Home Screen, manifest, Apple meta, icons Astra | already done: id/scope tương đối, không chứa khóa, hướng dẫn một lần. doing: có thể mở lại, chỉ dẫn Mở dưới dạng ứng dụng web, ẩn thanh công cụ. |
| P0 | minimal-ui, cuộn giả, ép xoay CSS, giả video, bỏ chặn ngang | not applicable: 16 §6, §14 và quy tắc bắt buộc chơi ngang của điều phối. |
| P0 | Chrome Android, fullscreen, orientation, gọi lại | already done: thao tác trực tiếp trên html, Wake Lock. doing: phân biệt standalone và fullscreen, xử lý từ chối, thoát, xoay sau thao tác và tránh khóa lặp. |
| P0 | Trình duyệt nhúng | already done: hướng dẫn, intent và sao chép. doing: WebView, lối ra khi khóa dọc, không hứa toàn màn hình trên iPhone. |
| P0 | Safe area, dvh, bàn phím | already done: viewport-fit, resizes-visual, chiều cao. doing: hai mép ngang, offset khi cuộn, sửa vùng bấm và ưu tiên nhập liệu. |
| P0 | Pointer, 3 ngón | already done: K giữ pointerId riêng, chạy theo biên, chạm nhảy. doing: bỏ chặn touchstart toàn trang, huỷ chạm khi gián đoạn, thử đồng thời. |
| P1 | Pin, nhiệt, độ phân giải | already done: GpuTimer, hysteresis, hạ trần 600 s, dừng khi ẩn. doing: nhịp 30/60, sàn và ngân sách pixel theo tier, kiểm không timer. |
| P1 | WebGL | already done: ngắt loop, bỏ cache GL cũ, resize khi restore. doing: trạng thái chờ, thử lại nhẹ bằng tay, thử mất/phục hồi. |
| P1 | Texture và lần tải đầu | doing: đo trên build, so với 17 §20, ước tính KTX2. not applicable: thay loader/asset, bloom, shader, rig và scene do lane khác quản lý. |
| P1 | Cache | already done: đăng ký từ net/boot, stamp, Range. doing: đối chiếu nginx, kiểm lại dữ liệu thay đổi, icon và manifest, giảm fetch thừa. |
| P2 | Hình thức, tiếng Việt, chuyển động | already done: men lam, khung tuyết, reduced motion. doing: tinh chỉnh hộp thoại, trạng thái bấm và kiểm kích thước nhỏ. |
| Khác | Mic, WebSocket, ghép Q vào main, đổi physics/joystick, haptic, chế độ chụp, deploy | not applicable: không thuộc quyền R2. |

## Done

- `src/mobile/index.ts:11`, `src/mobile/view.ts:16`: không chặn mở quà khi cầm dọc. Sau reveal, ưu tiên thao tác toàn màn hình cho Android, chờ xoay 650 ms, rồi mới yêu cầu xoay nếu vẫn dọc. Không có đường bỏ qua hướng dẫn xoay khi chơi. Không ngắt ô đang gõ. iPhone không API: chỉ dẫn cài một lần, mở lại từ nút góc trái. Trình duyệt nhúng có lối ra cả lúc kẹt dọc. `public/manifest.webmanifest:4` bổ sung mô tả, giữ nguyên start_url không chứa khóa.
- `src/mobile/session.ts:12`: chỉ gọi lock khi có phần tử toàn màn hình hoặc display-mode fullscreen. Không ép vào lại khi Back. Tách thoát, chuyển nền, Wake Lock và mất WebGL. Khi mất context hiện thông báo che canvas hỏng, nếu vẫn mất sau 8 giây có nút tải lại tier 0, giữ URL, không tự reload.
- `src/mobile/viewport.ts:5`, `:38`, `src/mobile/mobile.css:10`: giữ capture gốc của K, theo dõi thụ động và hủy khi đổi hướng, vào hộp thoại, mất focus, rời trang. Không chặn toàn cục touchstart/move. Đo cả bốn chiều visualViewport, không co buffer chỉ vì mở chat. Chừa mép joystick, căn đáy với Q để nút vẫy không chạm nút nhảy múa. Đường dẫn ảnh bong bóng dùng URL do Vite xử lý để tránh 404 từ `/assets/textures/`.
- `src/mobile/pacing.ts:5`, `:11`, `:23`: 30 mặc định tier 0, 60 trên tier 1, đổi tại **Màn hình và pin** và lưu cục bộ. Khi gõ, xem hướng dẫn xoay hoặc chuyển trình duyệt: tối đa 15. Khi ẩn hoặc mất GL: 0. Dùng timestamp của chính loop, không thêm rAF vẽ. Giữ `AdaptiveScale` của core, chặn thay đổi do giới hạn chủ động qua accessor của chính đối tượng quality trong phiên, không sửa prototype. Sàn scale 0,80 / 0,75 / 0,80, ưu tiên trần 450k / 800k / 1.150k pixel khi màn lớn. Chỉ áp dụng khi `isMobile`. Tiết kiệm pin dùng sàn, thoát trả lại mức tự động.
- `src/mobile/textures.ts:4`: trước khi nạp nhân vật, tính mức dùng texture màu sRGB tĩnh của cảnh, mục tiêu mềm 32 / 56 MiB cho tập này. Thu nhỏ lần lượt bằng ImageBitmap, giữ cạnh ngắn tối thiểu 512 cho ảnh được thu nhỏ. Bỏ qua canvas ảnh kỷ niệm, video, data/normal, render target và tier 2. Không thay file gốc. Nếu không hỗ trợ, giữ ảnh cũ. Không phải trần VRAM toàn cảnh.
- `index.html:17`: stylesheet Google Fonts không chặn hiển thị. `public/sw.js:16`, `:36`, `:87`: không đợi ghi bản sao cache mới trả response, dùng HTTP cache mặc định cho `/assets/` có hash, revalidate tệp khác khi warm, bỏ warm hàng loạt khi Save-Data. Cache thêm UI/icon/manifest khi có request qua SW. Không lưu phản hồi tài nguyên no-store hoặc HTML fallback. Giữ network-first cho trang và gift, hỗ trợ Range, không can thiệp WebSocket.
- `src/mobile/mobile.css:77`: chuông đôi và nơ nhung trên khung men lam có sẵn. `node tools/gen-image.mjs assets-src/R-mobile/chimes.png "…two tiny antique golden bells…garnet red velvet ribbon bow…snowy emerald fir…" transparent 1536x1024` (prompt rút gọn). Astra trả `saved assets-src/R-mobile/chimes.png 2441079 bytes`. Đã mở kiểm ảnh, PNG thực 1774×887 RGBA, Lanczos WebP 320×160 q88 **27.476 byte** trong `src/mobile/chimes.webp` để Vite tạo hash. Không thêm texture GPU cho phần giao diện.

## Evidence

### Build cuối và kiểm tra tự động

`npm run typecheck` (exit 0):

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` (exit 0), các dòng chính và đuôi:

```text
dist/assets/index-Bk1OdLw7.css                   52.61 kB │ gzip:  13.77 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js    147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DJB_Mf5g.js                   630.74 kB │ gzip: 244.50 kB

✓ built in 521ms
```

Gốc trước sửa: CSS 50,20 / 13,21 gzip; JS chính 623,92 / 242,25 gzip (kB). Chênh CSS +2,41 / +0,56 gzip, JS +6,82 / +2,25 gzip. Tổng hai tệp +2,81 kB gzip, ngoài WebP. Không thêm phụ thuộc.

`node deploy/stamp-sw.mjs` rồi `$env:VERIFY_DIST='1'; node --test src/mobile/pacing.test.mjs server/sw.test.mjs` (exit 0):

```text
sw 27e415c0a05a0b909940: index.html + 117 resources
ℹ offline 118/118, 27e415c0a05a0b909940
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 765.2905
```

Test nhịp phát hiện hai frame sát nhau sau khựng dài, đã đặt lại deadline và kiểm lại 60/90/120/144 Hz. Một thử nghiệm Node VM riêng (cache giả) trả `PASS SW Save-Data, immutable/default, unhashed/revalidate, ui + manifest + icon offline, no-store excluded`. Bộ 118 chỉ tính danh sách của `deploy/stamp-sw.mjs`, không tính UI, icon, manifest. Chưa chạy nginx thật. `git diff --check` sạch.

### Một Chromium headless, mỗi lần một trang

`node assets-src/R-mobile/r2.cjs` (exit 0, phiên bản 158.0.8127.18, ANGLE D3D11, `isMobile`, `hasTouch`, DPR máy 3, `?debug=perf&tier=0|1`). Route đọc tệp từ `dist`, trả CSS rỗng cho Google Fonts, không dùng dev server. Đã xem ảnh. Script và log thô cục bộ trong `assets-src` không commit. Ảnh và số dưới đây từ cùng lượt đủ 5 ca, ngay trước tách selector cho nút vào lại và tiếp tục. Mỗi mẫu JSON sau 245 lần `uTime` thay đổi kể từ bước đo; HUD tính FPS trên tối đa 120 khung, p95 trên 220; GPU là mẫu cuối chứ không phải trung bình. Các ảnh chụp sau JSON nên có thể lệch khung.

| Ảnh / chế độ | Tier | FPS / p95 ms | GPU ms | DPR | Calls / triangles toàn khung |
| --- | ---: | ---: | ---: | ---: | ---: |
| [667×375, Android](proof2/667x375.jpg), 30 | 0 | 28,8 / 43,5 | 6,70 | 1,00 | 107 / 298.113 |
| [844×390, iPhone giả lập](proof2/844x390.jpg), 30 | 1 | 30,0 / 42,5 | tắt extension | 1,20 | 115 / 640.789 |
| 844×390, cùng phiên, 60 | 1 | 60,0 / 33,6 | tắt extension | 1,44 | 115 / 640.789 |
| [915×412, Android](proof2/915x412.jpg), 60 | 1 | 58,1 / 25,9 | 4,66 | 1,457 | 115 / 640.793 |

R không thêm đối tượng vẽ: `Group` trống, **+0 calls, +0 tam giác** mọi tier. Chi phí toàn cảnh sau ghép nhân vật và làng vượt trần chung tier 1 (80 / 450k). Không suy từ trung bình ra 60 FPS ổn định.

- Chromium CDP `Input.dispatchTouchEvent` giữ joystick, kéo camera, thêm ngón thứ ba đúng nút nhảy, rồi `touchCancel`. Theo thứ tự 667 / 844 / 915: dịch chuyển 1,15 / 1,35 / 1,55 đơn vị; camera 30,0° / 30,0° / 30,1°; vận tốc dọc 3,73 / 3,33 / 3,36; cả ba `running:true, released:true`. Hộp giới hạn nút K giao nhau 0. Đã mở thư, đóng và xoay lại ở 667.
- [Từ chối fullscreen khi đang dọc](proof2/portrait.jpg): qua mở quà, có khoảng chờ, Escape không bỏ qua, xoay ngang tự đóng. Android 915 vào, thoát rồi vào lại: `locks:[["landscape",true],["landscape",true]]`, mỗi lần gọi sau xác nhận fullscreen. Giả lập iPhone tắt cả fullscreen và timer; không có lệnh lock.
- [Mất WebGL, phục hồi và ghép Q](proof2/recovery.jpg): ép `WEBGL_lose_context`, thời gian đứng 250 ms, có lại sau restore, 1215×561, `getError()=0`, vẫn đi bộ. Mô phỏng `document.hidden` đứng 320 ms, hiện lại chạy. Không kiểm được jetsam.
- Bản riêng `npx vite build --config src/social/vite.social.mjs --outDir assets-src/R-mobile/social-dist` dùng plugin Q, không sửa main. Đã phát hiện và sửa chồng nút và 404 giấy. Đổi kích thước cùng trang: `HUD 667 []`, `HUD 915 []`, `HUD 844 []`. Focus chat khi đang chạy làm joystick nhả. Nhập “Giáng sinh của hai ta 🎄”, Enter. Mô phỏng visualViewport cao 130, lệch trên 60 / trái 19: đáy input, gửi và đóng cùng y=174, cách bàn phím y=190 là 16 px. `speech url("http://127.0.0.1:47931/textures/social/paper.webp")`.
- Sau chỉnh cuối để selector `data-act=skip`/`enter` ở lời mời là duy nhất, chạy `$env:ONLY='915|social'; node assets-src/R-mobile/r2.cjs` (exit 0). Vào lại, 3 ngón, 3 cỡ HUD và chat vẫn đạt; 915 lần này chỉ **47,8 FPS**, p95 36,4 ms, GPU 5,50 ms, 115 / 640.789. Không lấy lượt cao nhất làm chuẩn.

### Tải đầu và bộ nhớ

Đếm URL nội bộ duy nhất đã yêu cầu đến `data-ready` + 650 ms ở lượt đủ 5 ca. Tier 0: 89 URL, 17.631.503 byte; tier 1: 94 URL, 18.763.809 byte. Mô phỏng gzip HTML, CSS, JS, JSON theo loại file còn khoảng **16,55 / 17,68 MB**. Đây là dung lượng yêu cầu, không phải byte qua mạng thực hay toàn bộ đường găng. Không tính Google Fonts, SW warm hoặc lượt tải lại. Lớn nhất: mô hình, texture và hai avatar. Vẫn cao hơn mục tiêu tải quan trọng 5–8 MB trong 17 §20.3.

Theo dõi `texStorage2D(TEXTURE_2D)` RGBA8/SRGB8_ALPHA8, trừ `deleteTexture`, bỏ bản ghi cũ khi mất GL, cộng từng mip ở 4 byte/pixel. Không coi số object là byte. So với build gốc `c598fa9` ở cùng số texture đã cấp phát: 667 tier 0 (74) **193,79 → 146,41 MiB**, 844 tier 1 (80) **219,09 → 176,50 MiB**. Chưa tính cube, half float, buffer, CPU, giải mã hoặc driver. Đây là ước lượng nhóm cấp phát, không phải VRAM tối đa. Tải nhân vật không đồng bộ nên số texture ở thời điểm ready có thể khác nhau.

Tổng vẫn lớn so với mốc vật liệu 64/96 MiB. Theo 17 §6, nén GPU 8 bit/pixel thay cho 32 có thể tiết kiệm 75% **phần phù hợp**: nếu chuyển được nửa số byte vừa đo thì còn khoảng 91,5 / 110,3 MiB. Đáng thử KTX2 ở pipeline gốc (ETC1S cho atlas nhà, UASTC cho map dữ liệu, so cận mặt trước khi đổi). Chưa thay GLB, không tính canvas và render target là có thể nén, không cam kết mức này khi loader fallback.

## Not verified / risks

- Đây là Chromium trên Windows, không phải Safari, PWA đã cài, máy Android thật hay phiên hai người. Chưa kiểm hệ điều hành, tai thỏ thật, IME gõ từng dấu, Wake Lock thực, Zalo mở ứng dụng khác, mic, HTTPS hay nhiệt/pin 20 phút. QA đầu bị lỗi mock chạy trước documentElement, đã chuyển sang prototype trong harness và chạy lại. Chưa xác nhận phông mạng.
- Có lượt khởi động báo `GL_INVALID_VALUE: glGetProgramiv: Program object expected.` với `getError()=1281`. Tái hiện trên **gốc** qua `node assets-src/R-mobile/base.mjs` (Vite đọc nguồn R và head từ `git show c598fa9`, JS gốc `index-CymT9wL0.js`) rồi `$env:BASE='1'; $env:BOOT='1'; $env:ONLY='667android|iphone'; $env:RUNS='3'; node assets-src/R-mobile/r2.cjs`: 1/6 ca có 12 cảnh báo. Không thấy lại ở lượt đủ 5 ca và lượt cuối, không nhận là đã sửa. Không có lỗi GL khi khôi phục trong ca đã đo.

## Requests to coordinator

1. Kiểm tra thứ tự `src/main.ts:108` compileAsync và thay rig bất đồng bộ `src/character/index.ts:38` khi điều tra lỗi GL đầu phiên. Đây là giả thuyết, chưa kết luận nguyên nhân. Khi ghép Q, dùng URL tuyệt đối theo base cho giấy tại `src/social/hud.ts:151` cả desktop. R chỉ sửa CSS điện thoại.
2. Giảm geometry toàn cảnh tier 1 và tải sau các mô hình ở xa, phối hợp KTX2 trước khi xác nhận hiệu năng máy thật. Giữ thứ tự đăng ký `setAnimationLoop` sau mobile, tốt nhất đưa bộ lọc nhịp và sàn vào main/core khi có quyền. Loop hiện tại cập nhật và vẽ chung nên giảm FPS cũng giảm tần suất update, không tách mạng hay simulation.
3. Kiểm bằng HTTPS trên hai điện thoại thật với phòng riêng, cả hai chiều ngang, bàn phím, đi bộ 20 phút, chuyển nền và mở từ Home Screen. Đưa `/ui`, icons và manifest vào stamp nếu cần offline ngay sau lần đầu chưa có SW điều khiển.
