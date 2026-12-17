# V-qa | Vòng 5 | 17/12/2026

**Chưa nên phát hành trên điện thoại.** V11 đã hết: tâm nút cửa nhận đúng thao tác ở cả ba cỡ. Tuy nhiên, **4/4 lần chạm máy chiếu tự đóng sau 20 đến 42 ms**. Trong gác mái, 3/5 tâm ảnh treo không mở trên mỗi cỡ cảm ứng. [Lỗi, bước tái hiện và chủ xử lý](ISSUES.md#vòng-5) | [Dữ liệu sáu lượt](r5/flows.json) | [Hiệu năng](r5/perf.json) | [Console](r5/console.log).

## Đã làm

- `lane/v-qa`, nền `e1a891819c23cc2eff9e88d000bf90cd5cb5c725`, trùng main khi bắt đầu. Không có chênh lệch `src`, `public`, HTML, server hay deploy so với round 18 `31c0a59`. `BRIEF.md:1` giao kiểm, chứng minh, báo cáo, không sửa mã sản phẩm. Chỉ sửa bộ kiểm thử và hồ sơ V. Không thêm phụ thuộc, không thay texture, không dùng ảnh sinh để chứng minh. Chi phí thêm cho bundle: **0 byte**.
- Sửa lỗi chạy thật `SyntaxError: The requested module './doors.mjs' does not provide an export named 'visitRooms'` tại `tests/e2e/network.mjs:9`. `tests/e2e/doors.mjs:4` và `:105` khôi phục đủ tám tuyến, không tự chạy khi import, dùng nút chung U4. `tests/e2e/door-control.mjs:5` bỏ đối chứng dịch CSS 72 px của vòng cũ. `tests/e2e/harness.mjs:77` phân biệt chạm với chuột, mở menu thu gọn khi cần.
- `tests/e2e/network.mjs:431` dùng preview Vite và máy chủ phòng O. `tests/e2e/round5.mjs:189` kiểm liền mạch từ hồ sơ sạch tới chat; `:57` chiếu tâm ảnh và màn chiếu ra tọa độ CSS, ghi đích sự kiện thực, ảnh giải mã và khung video. `:210` tách tải lại khi mất mạng. `tests/e2e/evidence.mjs:4` chỉ thu ca hoàn tất; `tests/e2e/check-r5.mjs:1` tách kiểm đủ bằng chứng khỏi điều kiện phát hành.

## Vòng 5

### Kết quả theo ưu tiên

| ID | Kết quả trên bản kiểm | Bằng chứng |
|---|---|---|
| V17 p1 mới | Máy chiếu đóng ngay sau khi chạm trên cả hai cỡ. Chuột trên chính trang đó phát được. | [Tâm phát và hai mốc video](shots/r5/projector.webp) |
| V11 p1 | Đã sửa. 27 vào, 27 ra đúng tâm, gồm ba lượt quay lại 06. Không E, không sửa CSS. | [667](shots/r5/doors-667.webp), [844](shots/r5/doors-844.webp), [1366](shots/r5/doors-1366.webp) |
| V15 p2 mới | Tâm m1, m2, m3 nhận sự kiện tại `walk-zone` thay vì canvas. Mỗi cỡ cảm ứng mở 2/5; desktop 5/5. | [Năm tâm và lightbox](shots/r5/attic.webp), [chạm cao hơn 14 px mở được m1 và m2](shots/r5/upper.webp) |
| V13 p3 | Great Vibes có ở 3/3 lần online, mất cả 3 khi tắt cache HTTP và chỉ dùng worker. Vẫn vào làng được. | [Cùng tên, cùng cỡ](shots/r5/welcome.webp) |
| V14 p3 | Tên Anh lơ lửng ở 02 cả ba cỡ, 04 tại 667 và 1366. Khung 04 tại 844 có thoại nên không tính. | [Vị trí đã khoanh](shots/r5/names.webp) |
| V16 p3 mới | Camera cận Santa: chat đè tên Công Túa tới 46×26 px ở 667. 844 không giao, desktop chỉ chạm mép 2 đến 3 px. | [Trước và trong hội thoại](shots/r5/santa.webp) |

### Hành trình và số đo

[Lần đầu, ngắm cây và đi bộ](shots/r5/first.webp). Chromium 158.0.8127.18, Playwright 1.65.2, ANGLE D3D11 trên RTX 3060. Hai cỡ ngang dùng cảm ứng mô phỏng DPR 2, desktop không cảm ứng DPR 1. `readyMs` tính đến `scene-ready`. Mỗi ô hiệu năng là calls / triangles / fps từ JSON `?debug=perf`.

| Khung | Tier | Sẵn sàng (ms) | Ngắm cây | Dạo làng |
|---|---:|---:|---:|---:|
| 667×375 | 1 | 3.486 | 63 / 358.416 / 50,4 | 80 / 439.282 / 58,0 |
| 844×390 | 1 | 2.697 | 63 / 365.236 / 54,8 | 80 / 441.430 / 51,7 |
| 1366×768 | 2 | 4.308 | 73 / 655.073 / 79,5 | 90 / 753.449 / 81,8 |

6/6 mẫu đạt trần calls và triangles của V02. Tier 1 chạm trần 80 calls khi đi bộ. Không kết luận giữ được 60 fps. Không đo tier 0 trong đợt này.

1. Đi giữa cửa bằng Về gốc cây, Shift và WASD. Chạm 36 lần hoặc nhấp 18 lần ở tâm nút. Mỗi lượt có đúng mã phòng, GLB HTTP 200, mốc `spawn_in`, cặp sự kiện vào và ra. Không đặt tọa độ nhân vật. Mỗi cỡ kiểm lại áp mái **sau** Santa. Trình kiểm chờ xe rời đi vì 12 collider `santa` được gỡ hợp lệ từ 350 còn 338 (`src/santa/visit.ts:126`).
2. Ba câu thoại khác nhau, nhận được `inventory:add` cả ba cỡ. Tại 06, từng ảnh kiểm đúng `src` sau `decode()`. Với video, xem `screen`, `retry`, `mouse` và `movie` trong `flows.json`. Trên cảm ứng, chuỗi `pointerup → memory:open → click trên dialog → memory:close` lặp lại. Sau hai chạm thất bại mới dùng chuột để kiểm riêng bộ giải mã. Video 720×720 tăng từ 14 lên 41 khung ở 667, 9 lên 36 ở 844, 20 lên 49 ở desktop. Các số này **không chứng minh mở bằng chạm**.
3. [Tủ đồ và hai phía chat](shots/r5/chat.webp). Chọn Tuyết Tinh, Mặc ngay, mở lại kiểm thẻ đang chọn. Cùng phòng mời, hai ngữ cảnh Chromium độc lập, đổi người thứ hai sang Anh, xác nhận từng câu ở lịch sử bên nhận. Đủ sáu lần nhận của ba cặp, không tính lời thoại tự động.
4. Ngoại tuyến: xác nhận `navigator.onLine=false`, tài liệu từ worker và GET đối chứng ngoài cache thất bại. Chỉ thử lời chào và vào làng trực tiếp khi offline. Tám cửa, máy chiếu và chat ở vòng này đo trên bản có mạng.

### Ảnh thật đã xem

Đã mở 71 ảnh trong `lanes/review/` qua ba bảng đối chiếu; xem riêng `r16-door-chip-667.jpg`, `r14-santa-talk-667.jpg`, `r15-f3-attic.jpg` và phóng bảng `r17-k8-closeups.jpg`. So với ảnh chạy thật, nút cửa nằm giữa như mẫu, ảnh treo và nơ vẫn tách rõ trên piano, nhưng khi camera kéo gần Santa, tên ở góc phải bị chat che tại 667. Đã mở 11 bảng WebP vòng này liên kết ở trên, gồm 8 bộ ba ngoài cửa, trong nhà, lối ra cho mỗi cỡ. Vòng màu và chú thích chỉ ở bảng QA. Không thay đổi cảnh để có ảnh đẹp hơn.

## Lệnh và bằng chứng

Tại gốc worktree, Node 24.18.0. Dùng Chromium có sẵn. `npm ls --depth 0` báo thiếu `sharp` và hai gói `@gltf-transform` tại thư mục này. Dùng đường dẫn module có sẵn của công cụ VRM khi chạy suite như vòng 4, không cài vào thư mục dùng chung. Cổng preview `localhost:5191`, WebSocket qua `/ws` tới máy chủ tạm chỉ nghe trên loopback. Các ca được gọi theo nhóm và chạy lại riêng. Có thể chạy tuần tự như sau:

~~~powershell
$env:NODE_PATH=(Resolve-Path '../W-vrm/tools/vrm/node_modules').Path
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
Get-ChildItem tests/e2e/*.mjs | ForEach-Object { node --check $_.FullName }
npm run typecheck
$suite=@(git ls-tree -r --name-only HEAD | Where-Object { $_ -match '\.test\.mjs$' })
node --test $suite
npx vite build
node deploy/stamp-sw.mjs
node tests/e2e/network.mjs r5-font-667 r5-font-844 r5-font-1366
node tests/e2e/network.mjs r5-667 r5-844 r5-1366
node tests/e2e/evidence.mjs --r5
node tests/e2e/check-r5.mjs
node tests/e2e/check-r5.mjs --gate
~~~

Hai lệnh cuối đọc được dữ liệu đã commit, không cần browser. Chỉ chạy `evidence` khi đã có đủ sáu JSON thô trong `assets-src/V-qa/r5/`. Đuôi và trích đoạn đầu ra thực:

~~~text
13/13 node --check
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck: 0
suite: 0 (27 files)
ℹ tests 172
ℹ suites 0
ℹ pass 172
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8925.5748
build: 0
dist/assets/index-BxON-70-.js                   765.99 kB │ gzip: 294.17 kB
✓ built in 488ms
sw fb8b703f19d851de2c14: index.html + 235 resources
6 runs, 6 reports, 10 unique console/network messages
Evidence OK: 6 runs, 6 perf samples, 27 room visits. V14 requires visual review.
V17 667 projector did not stay open on first tap
V15 667 missed print centers: m1.jpg, m2.jpg, m3.jpg
V16 667 chat overlaps name during Santa dialogue
V13 667 Great Vibes missing offline
V17 844 projector did not stay open on first tap
V15 844 missed print centers: m1.jpg, m2.jpg, m3.jpg
V13 844 Great Vibes missing offline
V16 1366 chat overlaps name during Santa dialogue
V13 1366 Great Vibes missing offline
gate: 1
~~~

**Kiểm đủ dữ liệu trả 0, kiểm phát hành trả 1.** V14 chấm riêng bằng ảnh. `node tests/e2e/check.mjs` đọc hồ sơ cũ r4, không dùng kết quả đó để chấm r5. Build trước và sau cho cùng tệp JS và mã worker.

## Chưa kiểm và rủi ro

- Trong lúc hoàn thiện bài thử, có lần dừng sớm ở 05 và trượt đường đến 06. Bỏ kéo camera không cần thiết, sửa mốc 05 và cho phép đi lại một lần **trước** khi chạm nếu chưa thấy cửa. 667 chạy lại sau chỉnh mốc; 844 và 1366 đã hoàn tất với mốc trước. Không lượt lưu nào dùng `approachRetry`. Không thay thao tác hỏng bằng phím để tính đạt.
- Không có `pageerror`. Còn cảnh báo THREE.Clock, `glGetProgramiv`, hủy request icon, hai VRM tùy chọn trả 503 khi offline và lỗi mạng dự kiến. Proxy Vite ghi `write ECONNABORTED` cuối lượt 667, sau khi kiểm nhận tin cả hai phía. Chưa kết luận nguyên nhân ngắt, không dùng lượt này để chứng minh độ bền kết nối.
- Không kiểm điện thoại vật lý, mạng VPS, âm thanh nghe được hay mọi góc của mọi vật thể. Main đã tiến tới `701cc79` lúc kiểm cuối, không gán kết luận này cho các lượt ghép sau round 18.

## Requests to coordinator

1. Ưu tiên F xử lý V17, sau đó K và F xử lý V15. Nghiệm thu bằng chạm thật: năm ảnh đúng, chạy video qua mốc một giây, chạm mới đóng được, vẫn dùng được cần điều khiển.
2. P và O kiểm gói phông V13 cùng worker. G, M, K và U kiểm V14, V16 ở góc 02, 04 và cận thoại. Giữ bài kiểm tâm nút V11. Chạy lại bộ r5 trên bản ghép và đối chiếu ảnh, không chỉ xem mã thoát của suite.
