# PF-perf vòng 3: ngân sách sau M7, S8 và Z3

## Done

**26/26 mẫu nằm trong trần lượt vẽ và tam giác.** 12 mẫu ngắm/dạo, 12 mẫu Santa/phòng 06 và 2 góc lùi theo ảnh r19. Đỉnh tier 1 là **78 lượt, 436.979 tam giác**. Chưa thể xác nhận độ mượt trên điện thoại thật. Đo thời gian khung bên dưới, không dùng số lượt vẽ để suy ra FPS.

Mốc đầu [5c7e06b](baseline3.md) cho thấy riêng Santa đã tới 498.413 tam giác. Sau `ac00271`, ghép `main` tại `701cc79` vào nhánh PF bằng `76f2ff7` theo yêu cầu r20. Đo lại trọn bộ trên nội dung có 16 cư dân, tóc mới, camera K9 và VFX cửa. Bản sản phẩm so sánh cuối là `1bdc78c`.

- `src/render/ranges.ts:5`, `src/render/post.ts:139`: lưu chỉ mục gốc theo cụm, xét khung nhìn trong hệ tọa độ của lưới, chỉ cập nhật vùng chỉ mục khi tập cụm nhìn thấy đổi. Áp dụng cho đường tuyết, tường thấp, dây sao và giới hạn vùng phản chiếu theo hồ. `src/tree/index.ts:96` chừa biên 15 cm cho hai lưới cây. [Test đổi góc, thu phóng và khôi phục](ranges.test.mjs).
- `src/ornaments/index.ts:51`, `src/ornaments/finishes.ts:232`: gộp móc vàng với đồ treo, giữ thông số kim loại và độ nhám, dùng cùng ma trận đu đưa. Vùng bao quanh điểm treo tính cả bán kính lẫn độ lệch tâm. Giữ nguyên số đồ treo và đối tượng nhận chạm. `src/props/path.ts:196` bỏ lượt đèn đường khi cả hàng ở ngoài khung.
- `src/environment/sky.ts:135` gộp rừng xa và núi, giữ hai bản đồ và hai ngưỡng alpha. `src/sky/lanterns.ts:116` gộp giấy đèn và quầng bằng alpha nhân trước. `src/sky/flight.ts:156` không gửi đàn cú khi hết thời gian hiện hình.
- `src/render/post.ts:122`: tier 0/1 mặc định dùng mipmap của phần sáng, phối hai bán kính ngay trong lượt ghép màu. Hậu kỳ từ 5 xuống 2 lượt; vẫn có quầng, tia ở tier 1, hạt phim và AGX. Giữ đường desktop và `look=0`. Không hạ DPR hoặc thay bộ đếm. Sau culling nhưng trước bước này, góc quảng trường vẫn trượt ở 81/430220.
- `src/village/architecture.ts:145`: chỉ đổi mốc LOD nhà GLB tier 1 từ 44,6 xuống 40 m. Góc đường vành đai từng còn 452.948 tam giác. Thử 34 m làm mất viền cửa và lan can ở khung mở đầu nên không dùng. Mốc 40 m giữ cảnh gần, không đổi giới hạn cư dân hay vật cản.
- [Bản vá phối hợp](patches/render-round3.patch) là phần thay đổi ngoài `src/render` trên `701cc79`, đã có trên nhánh, không áp dụng hai lần. Không thêm dependency, ảnh hay yêu cầu astra-local: dùng lại texture hiện có, kể cả sprite thông từ PF1.

## Evidence

### Mẫu đo và ảnh đã xem

Chromium 158.0.8127.18 headless, ANGLE D3D11 RTX 3060, Vite preview production, `?debug=perf&tier=N`. Một trình duyệt mỗi lần, mỗi mẫu kích thước/tier dùng context mới, chặn service worker. [JSON trước/sau](matrix3.json). Mỗi ô lấy max độc lập của overlay và 60 khung dựng kế tiếp. Theo từng khung, tổng chênh lệch `renderBufferDirect` phải khớp `renderer.info.render`, kể cả hậu kỳ. Không cộng các đỉnh khác thời điểm.

Ảnh bên trái là main, bên phải là PF. Từ trên xuống: ngắm, dạo, nói chuyện với Santa, gác mái. Lượt vẽ/tam giác trước → sau:

| Tier và ảnh | Ngắm | Dạo | Santa | Phòng 06 |
|---|---:|---:|---:|---:|
| [0 667×375](shots/r3/t0-667.webp) | 68/229167 → 61/213620 | 80/284025 → 71/264576 | 59/218898 → 54/159513 | 22/50745 → 19/50742 |
| [0 1366×768](shots/r3/t0-1366.webp) | 66/228307 → 61/212718 | 78/282189 → 73/264672 | 60/218908 → 53/161273 | 22/50745 → 19/50742 |
| [1 667×375](shots/r3/t1-667.webp) | 65/354942 → 59/329061 | 82/437086 → 75/407393 | 67/345232 → 60/231424 | 23/59825 → 20/59822 |
| [1 1366×768](shots/r3/t1-1366.webp) | 64/354940 → 58/329067 | 81/435276 → 76/407521 | 64/343926 → 62/257864 | 23/59825 → 18/48126 |
| [2 667×375](shots/r3/t2-667.webp) | 75/656423 → 72/608837 | 93/757723 → 90/704083 | 76/653459 → 71/394765 | 30/71384 → 30/71384 |
| [2 1366×768](shots/r3/t2-1366.webp) | 74/656417 → 72/608865 | 94/764959 → 90/711071 | 75/642528 → 72/404407 | 30/71384 → 30/71384 |

[Ảnh điều phối r19](../review/r19-perf-667.jpg) ghi 84/466k ở xa cây hơn điểm xuất phát của harness. [Hai góc bổ sung](shots/r3/plaza-ring.webp) ở tier 1, 667×375: lùi bằng S tới z ≈ 13,92 m **87/448960 → 78/420469**; đặt nhân vật tại x=2, z=16,5 m, để camera tự theo **85/470763 → 78/436979**. Đây là góc tương tự chứ không phải cùng khung hình. Một lần thử khác ở quảng trường đạt đúng 80 lượt khi có thêm hiệu ứng trời.

Ở vành đai, riêng kiến trúc và nền làng giảm 153.260 → 119.619 tam giác; cư dân vẫn 3/9804. Cây 7/68373, đồ treo 7/60645 → 6/60645, đạo cụ 6/51578, hai nhân vật 12/28476 cộng áo 2/9776. Chân trời tiết kiệm một lượt, trời 8 → 6 và hậu kỳ 5 → 2. Ở góc Santa, làng còn 59.197, cây 46.875, đạo cụ 38.822, Santa 33.780 tam giác.

Đã mở các ảnh so sánh trên và [crop 1:1 tier 2](shots/r3/detail.webp): còn nơ, quả châu, viền kính, sợi lông mũ Santa và kẹp ảnh trên đàn. Đối chiếu [K9](../review/r19-k9-santa.jpg), [M7](../review/r19-m7-villagers.jpg), [S8](../review/r19-s8-him.jpg) và [hành trình](../review/r18-g7-journey.jpg). Tuyết, đèn và tư thế không đồng bộ từng pixel. Đi đến Santa bằng A+W, chạm nút thật. Với cửa 06 đặt nhân vật tại (6,2; 0; -18), chạm “Vào phòng áp mái”, đợi `attic-cinema` và hết màn chuyển. Chưa kiểm đường đi bộ liên tục tới cửa 06.

### Thời gian khung tier 0, 667×375

`src/mobile/pacing.ts:22` mặc định tiết kiệm pin 30 fps. DPR thực 1, scale 0,8, chờ thêm 222 khung dựng cho cửa sổ 220 khung của overlay trước mỗi phép đo. GPU là mẫu tại thời điểm xuất JSON, không phải p95.

| Cảnh | p95 main (ms) | p95 PF (ms) | fps PF | GPU PF (ms) | p95 PF chạy riêng (ms) |
|---|---:|---:|---:|---:|---:|
| Ngắm | 41,6 | 53,8 | 27,9 | 0,40 | 40,7 |
| Dạo | 40,4 | 50,1 | 29,8 | 2,00 | 41,0 |
| Santa | 41,9 | 43,5 | 29,3 | 4,67 | 81,4 |
| Phòng 06 | 40,4 | 48,7 | 29,3 | 9,14 | 49,9 |

P95 lần đo toàn bộ **cao hơn main** dù giảm lượt vẽ. Chạy riêng `PF_RUN=pacingPF3 node lanes/PF-perf/round3.mjs t0-667` cho 30,1 / 30,0 / 27,3 / 30,0 fps. Không kết luận cải thiện thời gian khung từ máy chạy chung hoặc coi trung bình gần 30 là đạt 60 fps. Cần đo máy thật, đặc biệt đoạn mở thoại Santa.

### Tải nguội tới Dạo làng

[Resource Timing tier 1 667×375](cold3.json), từ navigation tới sau lần đo dạo đầu tiên, trước khi đi Santa/vào phòng. 130 bản ghi cùng origin, **21.565.088 byte transferSize** (main 21.681.190 byte, 132 bản ghi). Tổng `encodedBodySize` 21.578.171 byte, gồm cả bản ghi icon và config chỉ có 300 byte transfer mỗi tệp khi dùng lại nội dung. Không phải số byte trên dây ở VPS. Khác biệt số yêu cầu không chứng minh giảm dung lượng tài sản. Top 10 theo body, tổng 8.136.325 byte:

| Tệp | Byte | Khuyến nghị |
|---|---:|---|
| `models/village/houses.glb` | 1475652 | Đã meshopt, quantization, WebP. Tách atlas dùng chung trước khi đổi định dạng. |
| `models/village/plaza.glb` | 1014144 | Cùng bộ nén. Thử KTX2 UASTC trên ảnh 357612 byte, soi đá lát và viền tường. |
| `sound/winter.mp3` | 939501 | Không dùng nén ảnh/mesh. So Opus với MP3, giữ phương án tương thích và nhịp nhạc. |
| `characters/her/her_lod1.glb` | 852816 | Đã meshopt, WebP 267468 byte. Giữ nét tóc, thử KTX2 nếu thiếu bộ nhớ GPU. |
| `characters/him/him_lod1.glb` | 830140 | Đã meshopt, WebP 248670 byte. So mắt và viền tóc ở camera gần trước khi nén lại. |
| `models/village/market.glb` | 698640 | Đã meshopt và WebP. Tham chiếu atlas nhà thay vì nhúng lại. |
| `models/santa/santa_lod1.glb` | 643888 | Chưa có EXT_meshopt_compression. Ưu tiên thử meshopt, kiểm râu, kính, khớp và diễn hoạt. |
| `models/village/church.glb` | 613448 | Đã meshopt và WebP. Dùng chung atlas, giữ kính sáng. |
| `textures/character/expressions.webp` | 554344 | Giữ WebP hoặc thử lossless, không giảm kích thước trước khi so cận mắt/miệng. |
| `textures/tree/balsam.webp` | 513752 | Thử KTX2 UASTC giữ alpha ở mip xa, so đường viền lá trên nền trời. |

Đọc GLB và SHA-256 từng buffer ảnh: 20002, 115956 và 170 byte lặp ở cả bốn GLB làng; 41126 byte giống nhau ở nhà, chợ, nhà thờ. Dùng chung một lần có thể bỏ tối đa **490636 byte** nhúng trùng, chưa trừ chi phí tham chiếu. Không thay loader hoặc asset trong đợt này.

### Guard, lệnh và kết quả

`lanes/PF-perf/round3.mjs:29` đo từng module. `lanes/PF-perf/budget.mjs:5` kiểm phần riêng, tổng làng gồm dân và tổng mỗi cảnh. Trần T0 dùng T1 80/450000, T2 95/900000. Đỉnh lượt/thị phần cho phép: môi trường 8/25, làng 11/40 chưa cộng dân 5/8, trời 6/10, cây 7/10, đạo cụ 10/18, đồ treo 6/14, đèn 4/5, kỷ niệm 6/18, hạt 3/6, hai nhân vật 12/12, áo 2/2, Santa 6/6, VFX 1/6, nội thất 9/16, hậu kỳ mobile 2/2 và desktop 12/12. Guard từ chối module không khai báo, thiếu mẫu, vượt một lượt ngay cả khi còn dư toàn cảnh và vượt tam giác ở đỉnh. `node --test` dùng ảnh chụp số liệu; **phải chạy PF_LIVE sau build** để bắt thay đổi mới.

```text
npm run typecheck   (exit 0)
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-Cus-8G2w.js                   803.41 kB │ gzip: 308.40 kB
✓ built in 547ms

$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$env:PF_ROOT='assets-src/PF-perf/701cc79'; $env:PF_RUN='baseline20'; $env:PF_BASELINE='1'
node lanes/PF-perf/round3.mjs
t2-1366 RECORDED  console groups: 1

Remove-Item Env:PF_ROOT,Env:PF_BASELINE
$env:PF_RUN='final20'; $env:PF_LIVE='1'; node --test lanes/PF-perf/budget.test.mjs
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 294729.8989

Remove-Item Env:PF_LIVE
node --test lanes/PF-perf/*.test.mjs src/sky/sky.test.mjs src/tree/scale.test.mjs src/village/doors.test.mjs
ℹ tests 40
ℹ suites 0
ℹ pass 40
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3757.9148

node --test
ℹ tests 222
ℹ suites 0
ℹ pass 222
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10013.404
```

`PF_ROOT` trỏ tới bản `git archive` của `701cc79` đã build riêng, không phải thư mục cần commit. Không đặt `PF_ROOT` khi đo nhánh hiện tại. 18 chunk JS, cộng kích thước từng tệp rồi gzip từng chunk bằng `node:zlib`: 1.864.283 → 1.867.561 byte (+3278), gzip 595.620 → 596.837 (+1217).

## Not verified / risks

- Không kiểm GPU điện thoại, trình duyệt thiếu `WEBGL_multi_draw`, mọi pha ngẫu nhiên, VRM thay ngoài, hay các vòng nội dung sau `701cc79`. Đo theo thứ tự module hiện tại, cần đối chiếu nếu đổi boot. `THREE.Clock` deprecated và đôi khi `GL_INVALID_VALUE: glGetProgramiv: Program object expected` xuất hiện cả trước và sau. Không có lỗi JS chưa bắt trong 26 mẫu.
- [Ảnh E2E](shots/r3/gift.webp): hàng trên main và PF, dưới là Home và finale sau khi mở menu. `node lanes/PF-perf/round3.mjs 667x375` gọi `tests/e2e/gift.mjs` gốc: **lỗi trên cả hai** tại `tests/e2e/harness.mjs:142`, `locator.tap: Timeout 6000ms exceeded`, nút Home đã ẩn trong menu. Trước đó chạm khung ảnh, phát video, đi, chạy, nhảy, kéo và pinch đã qua. Chạy lại chỉ thêm chạm `.winter-menu` trong bộ nhớ trước Home: `667x375 RECORDED ... touch back unavailable: Escape workaround, back, letter, wish, finale, replay`. Không sửa harness chung. Đây không phải xác nhận nút thoát cảm ứng hoạt động.

## Requests to coordinator

1. Khi ghép A6, D5, N7, kiểm xung đột ở các file cây, đồ treo, chân trời và đèn. Chạy build rồi guard live, không chỉ đọc fixture; các cảnh lùi sát trần. Giữ hợp đồng móc treo và quầng khi phối hợp.
2. V cập nhật thao tác mở menu trước Home và thử nút thoát cảm ứng thực. R đo lại p95 trên điện thoại ở 30/60 fps; ưu tiên trace đoạn Santa. L/Y xem atlas chung và meshopt Santa trước khi cân nhắc thêm loader KTX2.
