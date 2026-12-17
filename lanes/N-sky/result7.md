# N-sky vòng 7: Điều ước cuối đêm

Nhánh `lane/n-sky`, nền `701cc79`. Phim dài **54 giây**, cho bỏ qua từ giây 3. Không sửa G, K, I, Y, D, cấu hình quà, kiểu sự kiện hoặc dependency.

## Done

- `src/sky/index.ts:46`, `src/sky/finale.ts:12`: nhận `story:phase` của G7, dùng `uTime` cho lịch chung. Mỗi lần phát gửi một `sound:cue` với `{name: 'finale'}` trên bus. Nhạc I hiện nghe `story:phase` và `finale:heart`. N không tạo audio context riêng.
- `src/sky/stage.ts:8`: làm dịu ánh sáng làng, giữ nguyên độ sáng cây; dùng lại cú máy mở đầu G rồi tiếp quản sau 5,75 s. Ngừng hiệu ứng chữ hạt cũ để không tranh với xe và chòm sao. Trả camera, tư thế và tham chiếu uniform khi kết thúc hoặc đổi pha.
- `src/sky/stars.ts:108`: tim bám đỉnh cây, 16/22/28 sao sáng nối tiếp. `src/sky/couple.ts:8`: dựng hai người trên nền tuyết, dùng `framing('hands')` của K, giữ đúng rig, hé tóc, chuyển ánh mắt, nụ cười và chớp mắt. Không bật đi bộ để đóng cảnh.
- `src/sky/fireworks.ts:207`, `src/sky/flight.ts:153`, `src/sky/lanterns.ts:99`: một pháo mở, ba pháo tim, tiếng nổ trễ theo khoảng cách. Xe đi qua hướng trăng thật, đèn lùi sáng khi viết.
- `src/sky/closing.ts:8`, `src/sky/closing.css:1`: vệt vàng từ xe tới nét chữ. Hiển thị `config.finale` bằng văn bản thuần NFC, đo từng dòng DOM để giữ dấu và chữ viết tay. Thiệp ghi “Giáng sinh an lành, Công Túa” theo `herName` hiện tại. Giữ nút tiếng thật. “Xem lại” chạy lại phim; “Ở lại làng” quay về đi bộ qua điều khiển sẵn có của G. Hành trình đã hoàn tất có “Ngắm lại trời sao”.
- `src/sky/petals.ts:4`: 34/66/104 cánh hoa và quầng sao theo `STAR_Y`, chung một lượt vẽ instanced. Bản giảm chuyển động dài 14 s: chòm sao, hai người, lời chúc tĩnh, thiệp. Không chạy pháo, zoom, quét chữ hay cánh hoa.

## Evidence

### Ảnh đã mở

Đã mở 77 ảnh trong `lanes/review/` bằng bảng Pillow. Xem riêng [G7](../review/r18-g7-journey.jpg), [cảnh đôi K9](../review/r19-k9-hug.jpg), [menu nhỏ](../review/r14-menu-667.jpg), [trời và làng](../review/r5-n-w.jpg). Bản thử lộ tay giao nhau và tóc che mắt, tuyết lấn lời chúc, khung giảm chuyển động trúng lúc chớp mắt. Đã chỉnh theo góc nghỉ xương, tách tóc, giảm tuyết và đổi mốc tĩnh. Đã mở lại các dải sau khi ghép:

- [Tier 1, 12 khung 667×375](shots7/strip-667x375.webp), ảnh 2001×1500.
- [Tier 2, 12 khung 1366×768](shots7/strip-1366x768.webp), ảnh 4098×3072.
- [Tier 0 giảm chuyển động ở 2/6/10/14 s](shots7/reduced-667x375.webp). [Mục mở, mục xem lại, đầu phim và chuyển thiệp](shots7/journey-667x375.webp).

Hai dải 3 cột × 4 hàng, đọc từ trái sang phải, từ trên xuống. Ảnh trang Chromium thật gồm WebGL và DOM, WebP q88, không vẽ bổ sung.

| Hàng | Trái | Giữa | Phải |
| --- | --- | --- | --- |
| 1 | 3 s, đèn dịu và hiện Bỏ qua | 9,9 s, đang nối sao | 13,4 s, tim khép |
| 2 | 18,9 s, hai người nhìn nhau | 27,9 s, pháo tim | 34,1 s, xe qua trăng |
| 3 | 35,2 s, nối đuôi xe | 37,8 s, đang viết | 40,2 s, đủ lời chúc |
| 4 | 45,6 s, cánh hoa | 49,8 s, sao nở | 54 s, hoàn thành thiệp |

### Phép thử

`node assets-src/N-sky/verify7.cjs 1 2 0` (probe cục bộ, gitignored, dùng Playwright có sẵn trên `NODE_PATH`). Một Chromium headless 158.0.8127.18, DPR 1, route tới `dist/` không chạy dev server, bật font của trang, tắt service worker. Cấp trạng thái lần trở lại đã xong năm chặng trong localStorage riêng để nhấn mục thứ sáu thật. Không giả lập camera, không sửa file quà. Điều khiển `uTime` của `?debug&tier=N` theo bước 1/15 s và chèn mốc chụp. Đây không phải số FPS.

- 3/3 tier: chưa hiện bỏ qua ở 2,999 s, có ở 3 s, thiệp hoạt động ở 54 s. Xem lại, Escape trước mốc không bỏ qua, nhấn Bỏ qua ở 3 s, trở lại làng: player active, không còn dialog N, hành trình complete. Mở lại từ menu với reduced motion. Tier 1 còn chạy đường thư, ước, Escape sau mốc, trở về làng.
- Kiểm `uReveal` của làng dưới 0,1 mà của cây vẫn là 1 ở 13,4 s, tuyết `uAtmosphere` về 0 ở 49,8 s, khôi phục ở 54 s. Mỗi lượt đầu có một cue finale và bốn SFX tại 24,27 / 25,50 / 26,77 / 28,03 s tính từ khi mở phim. Dữ liệu thô `hearing` ở [metrics.json](shots7/metrics.json) dùng đồng hồ scene bắt đầu phim tại 1 s.

```text
left { active: true, dialogs: 0, next: 'complete', cues: [ 'finale', 'finale' ], fireworks: 4 }
letter to wish, Escape and walk OK
missing [ '/characters/vrm/her.vrm', '/characters/vrm/him.vrm' ] errors []
probe exit 0
```

### Chi phí

ANGLE D3D11 RTX 3060. Chỉ group N trên target HDR, `renderer.info.render` sau reset. GPU `EXT_disjoint_timer_query_webgl2`, 14 lần làm nóng, 30 mẫu hợp lệ × 10 lượt vẽ mỗi mốc. Mỗi ô là draw / tam giác / điểm / p95 ms. `glError=0` cả chín mốc, chi tiết p50 và mẫu ở [metrics.json](shots7/metrics.json).

| Tier, kích thước render | 27,9 s | 34,1 s | 49,8 s |
| --- | --- | --- | --- |
| 0, 533×300 | 6 / 2742 / 1800 / 0,0083 | 7 / 4790 / 100 / 0,0105 | 6 / 2812 / 0 / 0,0132 |
| 1, 667×375 | 7 / 5490 / 6028 / 0,0176 | 8 / 7610 / 308 / 0,0154 | 7 / 5624 / 88 / 0,0167 |
| 2, 1366×768 | 7 / 9954 / 15504 / 0,1208 | 8 / 17572 / 524 / 0,1848 | 7 / 10164 / 144 / 0,1778 |

Tổng JS các chunk 1.864.318 → 1.878.416 B (+14.098 B, gzip +6.876 B), CSS 124.119 → 126.858 B (+2.739 B, gzip +1.165 B). So hai lần Vite API `build({build:{write:false}})`; lần nền đọc mã `src/sky` qua `git show 701cc79`. Tổng lượt cuối trùng file JS/CSS trong dist. Một lần astra-local qua `node tools/gen-image.mjs assets-src/N-sky/noel7.png <prompt> opaque 1536x1024`. Đã xem tranh gốc và [WebP](../../public/textures/sky/noel.webp) 1024×683 q90, 111.744 B. Toàn bộ texture sky 312.264 B. SHA-256 nguồn và dist giống nhau: `E1632292331EEBDCFB9EB50B9FEDFF72157400FD5117BEEF6C96F511B5E3C66A`.

### Đuôi log thật

```text
node --test src/sky/sky.test.mjs
ℹ tests 13
ℹ suites 0
ℹ pass 13
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 294.8334

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

$env:NODE_PATH=(Resolve-Path 'assets-src/N-sky/verify-deps6/node_modules').Path
node --test
ℹ tests 216
ℹ suites 0
ℹ pass 216
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10585.3483
suite exit 0

npx vite build
dist/assets/index-BgKP5wjG.js                   800.01 kB │ gzip: 306.68 kB
✓ built in 610ms
build exit 0
```

## Not verified / risks

- Lượt suite đầu lỗi import `character/camera` trong test sound vì N nhập tĩnh phần dựng hình trình duyệt. Đã tách phần trình duyệt, 23/23 test sky + sound lúc sửa lỗi và suite cuối xanh. Lỗi khác có sẵn: thiếu `sharp` ở `tools/vrm/codec.mjs:8`; đã dùng `sharp` và `@gltf-transform` đúng bộ devDependency cách ly vòng 6, không sửa node_modules chung. Không có bộ này thì lệnh trần ở worktree vẫn thiếu dependency. Một lần probe bị timeout REPL; đã chạy lại hết ba tier bằng PowerShell.
- Hai VRM tùy chọn trả 404, ảnh dùng rig tích hợp của K, không chứng minh rig VRM thay thế. Chưa kiểm trên điện thoại thật, hai máy đồng thời hoặc nghe bằng loa. Probe tắt tiếng, đếm sự kiện; test offline của I kiểm nhạc theo pha. Không suy từ GPU desktop ra 60 FPS điện thoại.

## Requests to coordinator

Không cần đổi hợp đồng để ghép. Khi nghiệm thu, nghe trên thiết bị thật, thử xem lại với tiếng bật. Nếu G đổi cấu trúc, giữ điểm vào hành trình cùng điều khiển `.gs-close`, `.gs-walk`, `.gs-sound` hoặc cấp sự kiện quay lại làng tương đương.
