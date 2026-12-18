# PF13: VRoid trên mạng chậm và khôi phục WebGL

Ngày 18/12/2026. Nhánh `lane/pf-perf`, nền `33a8472`, bản thử cuối `03b9dc916be259f67edd` (mã release SW). V26: từ **không có xương VRM sau 124,039 s** thành **đủ hai nhân vật ở 96,163 s**, tải lại đủ hai ở **3,062 s**. Khôi phục desktop: từ 15 lần xóa sai ngữ cảnh xuống 0. Đây là các lượt riêng lẻ trên Chromium, không phải cam kết thời gian cho mọi thiết bị.

## Thay đổi

1. [Tải VRM](../../src/character/delivery.ts#L17): tách thời hạn GLB khỏi VRM, hủy một lần tải khi không có dữ liệu mới trong 30 s, không giới hạn tổng thời gian khi còn tiến triển. Sau lỗi kết nối, HTTP, dữ liệu hoặc giải mã, thử lại sau 1, 2, 4, 8, 16 rồi 30 s; có mạng lại thì đánh thức sớm. Thử lại bỏ qua cache lỗi. Hủy module thì dừng cả bộ đếm và yêu cầu, giải phóng kết quả đến trễ. Dùng `parseVrm` với giới hạn 5 lượt vẽ, 24.998 tam giác như loader của W. Giữ đường GLB cũ nếu không có tệp trong manifest. Không sửa `src/character/vrm/`.
2. [Chuyển mẫu](../../src/character/index.ts#L54): giữ nguyên `PoseGroup`, đầu vào, vị trí, hướng và đối tượng đồng bộ mạng. Chờ `scene-ready` nếu tệp tới ngay lúc khởi động để không hủy vật liệu trong `compileAsync`. [Chép pha bước, đáp đất, biểu cảm và độ trễ chuyển động](../../src/character/animation.ts#L232). [Hòa hai hình bằng mặt nạ điểm ảnh bù nhau](../../src/character/dissolve.ts#L3) trong 0,42 s khi đang thấy nhân vật; bỏ qua khi giảm chuyển động. Mẫu cũ không phát tiếng bước lần hai. Chỉ có group mới được tủ đồ nhận diện, giữ thiết lập cục bộ và từ bạn chơi.
3. [Thứ tự](../../src/character/index.ts#L154): tải vai ban đầu trước (mặc định Em), rồi bạn chơi; chọn vai kia sớm sẽ kích hoạt ngay, không tạo yêu cầu trùng. [Nâng cấp quảng trường](../../src/render/plaza.ts#L66), [xe Noel](../../src/santa/index.ts#L22) và [làm ấm cache](../../src/net/boot.ts#L15) đợi lượt thử đầu của cặp, không đợi vô hạn qua các lần lỗi. Không chặn người chơi chủ động vào nhà. Không trì hoãn màn mở thư hay lệnh đi bộ để chờ người mẫu.
4. [Service Worker](../../public/sw.js#L46): khi cài lần đầu từ trang, chỉ đợi phần vỏ trước khi nhận quyền điều khiển; trang yêu cầu làm ấm sau cặp nhân vật. Giữ cách cập nhật bản offline đã có. Tệp được yêu cầu trước khi SW kiểm soát trang được chuyển cho worker sau khi giải mã thành công, không tải lần hai; kiểm tra vai, header và độ dài, không chuyển phản hồi `no-store` hay redirect. Yêu cầu đã có SW dùng cache theo release. [Nâng cấp texture](../../src/render/plaza.ts#L132) giải phóng vùng GPU của ảnh nhỏ trước khi nạp ảnh lớn, hết `Offset overflows texture dimensions` từng gặp trong lượt thử.
5. [Post-processing](../../src/render/post.ts#L146) giải phóng buffer, thu nhỏ các pass ngay khi mất WebGL, ngừng render và resize khi mất context, dùng luồng resize hiện tại để dựng lại. [Lấy nét](../../src/character/focus.ts#L12) giải phóng `FramebufferTexture` ngay khi mất context, tháo listener khi dispose. Không sửa Three.js, `main.ts`, `core`, API hay thêm dependency.

## Bằng chứng

### Lần mở đầu và tải lại

[Harness PF13](round13.mjs) dùng cùng `production.mjs` HTTPS localhost + Brotli và hành trình V11: 844×390 DPR 2, touch tiếng Việt, link riêng mới, Chromium 158.0.8127.18, CDP 400 ms, 50.000 B/s cả hai chiều, bỏ HTTP cache, không gỡ giới hạn khi reload. Lấy mốc bằng `performance.now()` từ điều hướng, phong bì là rAF đầu thấy nút bật, ready là sự kiện, walk là rAF đầu player active. Gắn mẫu tính theo `J_Bip_C_Head` trong **từng** actor, không theo HTTP 200. Nhấn mở sau mốc 5 giây như V11, chọn Để sau và Dạo làng.

| Lượt, giây | Phong bì | Ready | Đi bộ | Em | Anh |
|---|---:|---:|---:|---:|---:|
| [Nền](shots/r13/before-slow.json) | 3,914 | 28,035 | 31,204 | chưa có ở 124,039 | chưa có ở 124,039 |
| [Sau, tải lạnh](shots/r13/ready-slow.json) | 4,120 | 28,854 | 32,156 | 94,541 | 96,163 |
| [Reload cùng context](shots/r13/ready-slow.json) | 0,711 | 1,703 | 2,109 | 2,667 | 3,062 |
| [Đối chứng sau, chặn SW](shots/r13/ready-direct.json) | 3,916 | 27,167 | 30,351 | 102,868 | 130,363 |

- Nền chạy thêm `node tests/e2e/slow11.mjs r11-slow`: ready 28.307 ms, lấy mẫu làng 36.610 ms, vẫn `vrm:false` lúc 125.242 ms, cả hai GET `net::ERR_ABORTED`. Trace PF13: hai yêu cầu bắt đầu 27.642/27.643 ms, kết thúc 116.795/116.813 ms, 0 byte đã giải mã. Mốc lấy mẫu làng V11 có thêm chờ 3,5 s, không phải lúc player bắt đầu hoạt động.
- Bản sửa: cả hai yêu cầu ưu tiên `High`; Em 27.343→94.312 ms, Anh 94.538→96.041 ms, xe 96.474 ms. Cache trước reload đã chứa 1.605.852 và 1.307.524 byte; reload cả hai phản hồi qua SW, `transferSize=0`, thời gian nhận lần lượt 637 và 279 ms. Không coi 0 byte truyền là 0 ms giải mã.
- **Giới hạn CDP:** yêu cầu thứ hai ở lượt lạnh đã qua worker, chỉ mất 1,50 s cho 1,31 MB, không thể xem là 50 kB/s thật. Vì vậy đo cả khi chặn worker, cả hai tệp truyền trực tiếp đủ byte, vẫn thay được cả hai sau mốc timeout cũ. Không lấy kết quả từ worker làm bằng chứng tốc độ đường truyền thật. Lần đo lạnh có SW vào đi bộ chậm hơn nền 0,952 s.
- [Lỗi có chủ ý](shots/r13/ready-retry.json): hủy GET đầu của Em, trả 503 lượt kế, lần ba thành công lúc đang giữ phím `d`. Anh đã gắn ở 3.715 ms. Em đổi mẫu ở 9.129 ms, `walk`, x từ 0,229 tới 0,283 m, z giữ 7 m, `WinterKnit` và màu áo `7cf6ed` đúng. Hai lỗi console là hai phản hồi tiêm; không có lỗi khác. Test đơn vị còn kiểm luồng tiến triển 110 s, treo, dữ liệu hỏng, hủy sớm và khôi phục shader.

- [Đồng bộ hai vai](shots/r13/journey.json): `node tests/e2e/round7.mjs r11-journey` trả `r11-journey RECORDED messages received by both peers, flight, journey 6/6, stayed, offline console groups: 2`. Hai context chung Chromium thấy cả hai VRM và `WinterKnit`, nhận tin hai chiều, bay, đạt 6 sao, ở lại rồi mở offline. Cache 308 mục, 152 phản hồi từ SW. Chỉ hai cảnh báo `THREE.Clock`. JSON trích các trường kiểm chứng, không chép lời nhắn hay link phòng. Đây là lượt kiểm đồng bộ riêng, không giả lập hai thiết bị thật cùng mất mạng.

### WebGL 1366×768

[Trước](shots/r13/before-restore.json) và [sau](shots/r13/ready-restore.json): mở lại vào làng, `WEBGL_lose_context`, khôi phục sau 10.500 ms. Probe chỉ trong trình duyệt thử, gắn thế hệ và GL sở hữu lúc tạo tài nguyên rồi **vẫn gọi delete gốc**. Trước: 7 framebuffer + 8 texture, `gl.getError()=1282`. Stack `setSize` dẫn tới các mức bloom (4 xuống, 3 lên). Bản thử chỉ thu nhỏ pass mà vẫn render cho 10 + 11; ngừng render khi mất còn đúng 1 texture. Stack còn lại đi qua `onBeforeRender` của Portrait focus. Đã xử lý cả hai nguồn. Còn từng gặp `glGetProgramiv` lúc gắn sớm; sau khi chờ `scene-ready`, lượt cuối có `errors: []` kể cả khởi động.

```text
{ events: [ 'lost', 'restored' ], stale: {}, traces: {}, error: 0 }
```

`uTime` từ 3,595 tới 20,455, vẫn đủ hai đầu VRM. Mẫu `renderer.info.render` theo khung, không phải cực đại: tier 0 sau tải 41 calls / 146.064 tam giác, reload 68 / 224.666; tier 1 khi thử áo và lỗi 77 / 456.958 (cao hơn mốc cũ 450k khoảng 1,55%, không tuyên bố đạt mọi ngân sách); tier 2 trước mất 88 / 772.091, sau 63 / 372.028 ở góc cận khác. Không giảm hình học. Chunk index chính 977,50 → 981,29 kB, gzip 372,49 → 373,99 kB.

### Ảnh đã xem

- Mở contact sheet 174 ảnh `lanes/review`, phóng riêng [R50](../review/r50-vroid-ingame.jpg), [R53 Em](../review/r53-w6-her.jpg), [R53 Anh](../review/r53-w6-him.jpg) cùng [V26](../V-qa/shots/r11/slow.webp) và [V27](../V-qa/shots/r11/recovery.webp). Đối chiếu tóc, mũ, kẹp, khăn và sắc áo. Lỗi là tải và vòng đời GPU, không phải thiếu họa tiết, nên không sinh thêm texture bằng astra-local.
- [Mở đầu](shots/r13/opening.webp): trái nền, phải sau. Phong bì chụp ở hai trạng thái tải khác nhau, khi bắt đầu đi cả hai còn mẫu tạm. [Đổi mẫu](shots/r13/delivery.webp): hàng 1 cận mặt nền và sau, thấy rõ mũ đỏ cùng kẹp hồng thay vòng lá; hàng 2 cận và reload, hàng 3 khi chặn SW, hàng 4 trước/sau thử lại với áo lam. Xem thêm ảnh trung gian ở bản thử, có hạt trong khoảng hòa hình, hết sau khi chuyển xong.
- [Khôi phục](shots/r13/restore.webp): trước mất, bảng phục hồi, cận mặt sau khi có lại WebGL. Cây, nhà, nhân vật, khăn đan và HUD đều trở lại. Ảnh không thay thế phép đo lỗi bằng log.

### Chạy lại và đuôi log

Node v24.18.0, chạy tuần tự một Chromium. Đối chứng dùng build `33a8472` với harness PF13; `before` thay `ready` cho `slow` và `restore`. Không chạy `npm ci`.

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
$env:QA_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
npm run typecheck
npm run check:dau
node --test
npx vite build
node deploy/prepare.mjs
$env:VERIFY_DIST='1'; node --test server/sw.test.mjs; $env:VERIFY_DIST=$null
foreach ($mode in 'restore','retry','slow','direct') { node lanes/PF-perf/round13.mjs ready $mode }
node tests/e2e/round7.mjs r11-journey
```

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
check-dau: 0 hits
ℹ tests 485
ℹ suites 0
ℹ pass 485
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 16922.9532
dist/assets/index-Cl1qDQXo.js                   981.29 kB │ gzip: 373.99 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 683ms
ℹ offline 308/308, 03b9dc916be259f67edd
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
```

Các lệnh trên cho phép tái tạo log và JPEG gốc dưới `assets-src/PF-perf/r13`. Một lần cắt ngắn đầu ra `prepare.mjs` bằng `Select-Object -First 1` làm thiếu `index.html.br` nên không chạy được harness. Chạy trọn `prepare.mjs` rồi chạy lại đủ bốn lượt, tất cả exit 0. Cảnh báo chunk đã có ở nền. `THREE.Clock` deprecated vẫn có, không phải lỗi WebGL.

## Giới hạn và đề nghị điều phối

Chưa thử điện thoại thật, mạng di động thật hay Safari. Phải có phản hồi hợp lệ mới thay được mẫu; khi máy chủ hỏng vĩnh viễn, vẫn điều khiển mẫu tạm và tiếp tục thử lại. Một số chi tiết nền và xe xuất hiện muộn hơn có chủ ý. Cache tùy quyền lưu, dung lượng và release. Không yêu cầu thay hợp đồng; khi tích hợp nhớ chạy `node deploy/prepare.mjs` và giữ cùng build cho JS, SW, VRM.
