# V-qa | Vòng 6 | 17/12/2026

## Vòng 6

**Không còn p1 tái hiện trong phạm vi kiểm.** [Đối chứng trên round 23](shots/r6/before.webp), [trace ban đầu](r6/before.json), [18 lượt](r6/flows.json), [hiệu năng](r6/perf.json), [console](r6/console.log). Các nhóm chạy trên các SHA khác nhau, không phải một lượt toàn bộ trên bản triển khai. Đã mở các bảng ảnh được liên kết trong báo cáo.

| Mức | Kiểm trực tiếp | Kết quả |
|---|---|---|
| V17 p1 | [Máy chiếu trong phòng 06](shots/r6/attic.webp) | Trước: chạm 667 mở ở 38.882 ms rồi đóng ở 38.906 ms. Sau F4: 10/10 lần chạm và 5/5 lần nhấp chuột mở ngay, không dùng click dự phòng. Video 720×720 tăng thời gian và số khung ở mọi lượt. |
| V15 p2 | [Tâm năm ảnh treo](shots/r6/attic.webp) | 50/50 chạm và 25/25 nhấp đúng ảnh đã giải mã. Trước chỉ 2/5 ở 667. Ba tâm trái vẫn có thể chạm vào `walk-zone`, nhưng bây giờ mở đúng ảnh, không cần dịch lên. |
| V13 p3 | [Lời chào](shots/r6/fonts.webp) | 3/3 tải lại offline từ worker, tắt cache HTTP, GET đối chứng lỗi như dự kiến. Great Vibes nạp được và bề ngang tên giống online ở từng cỡ: 204,125 / 212,297 / 412,531 px. |
| V14 p3 | [02 và 04](shots/r6/labels.webp) | 6/6 góc sau khi bóng thoại biến mất không có nhãn Anh. Hiệu sách không có nhãn nổi, tiệm bánh vẫn có Công Túa đúng trên người. Phân biệt với trạng thái chờ của phòng. |
| V16 p3 | [Thoại trên main](shots/r6/labels.webp) và [đối chiếu U5](shots/r6/u5.webp) | 0/9 khung thoại chồng nhãn ở mỗi bản. Cả hai nhận đủ quà và ra khỏi hội thoại. |

**Nguồn.** Kiểm riêng F4 (`78c3e4e`) trên `7157cc6a`, G8 (`e395552`) trên `7b2b53cd`. Khi U5 (`f4e01d2`) đã vào main, xác nhận cả ba là tổ tiên của `bbaa591776fc033c5ace04174e39a01eb1d9180f` và chạy lại chín lượt của V13 đến V17 trên chính SHA này, gồm cả thay đổi F5. Bảng ảnh và JSON của chín lượt dùng bản tích hợp. Riêng [ảnh đối chiếu U5](shots/r6/u5.webp) được chụp sớm hơn trên bản sao `7b2b53cd` với đúng năm tệp trong `src/ui` của U5, không dùng thay cho kết quả main. Không ghép nhánh, không thay đổi sản phẩm ở worktree V hoặc worktree khác.

**Cách kiểm.** Các lượt dùng Vite preview trên loopback, `?debug=perf`, phòng mời tạm, nhấn Về gốc cây và đi bằng Shift/WASD, vào bằng tâm nút thật. Không đặt lại tọa độ qua JS. `tests/e2e/round5.mjs` dùng phép chiếu camera cho từng tâm và log pointer, click, mở, đóng. Năm lượt liên tiếp mỗi cỡ, kiểm ảnh bằng `decode()`, kiểm video bằng thời gian và bộ đếm khung. `tests/e2e/check-r6.mjs` loại lượt phải thử lại hoặc bấm lệch. Không tính ảnh test của lane khác là kết quả tự chạy.

## Phần đo trên round 23

Nhánh `lane/v-qa`, nền `4f2b13d24f4f9425e1ce7ccbe90bf2bb22320358`. Theo `BRIEF.md:1`, V sửa kiểm thử và hồ sơ QA, không sửa mã ứng dụng. Không thêm gói, texture, mesh hay shader. Chi phí sản phẩm của V: 0 byte, 0 draw call, 0 tam giác. Không dùng astra-local vì bằng chứng phải lấy từ cảnh thật. Chromium 158.0.8127.18, Playwright, WebGL2 ANGLE D3D11, RTX 3060. Điện thoại là viewport cảm ứng DPR 2, desktop DPR 1. Không phải phần cứng điện thoại.

### Cây thông A6

Đã xem 80 ảnh trong `lanes/review/` qua ba bảng, mở riêng `r21-a6-tree.jpg` ở kích thước gốc. Đối chiếu [toàn cây, tầm mắt và sao](shots/r6/tree.webp), [bánh, lính, quà, tàu](shots/r6/detail.webp) của lần chạy mới. Mỗi cột có một ảnh Ngắm cây mặc định và sáu ảnh dùng camera kiểm tra. `tests/e2e/round6.mjs:4` chỉ đổi camera trong trình duyệt thử nghiệm sau mẫu mặc định, không thay vật liệu hoặc giấu HUD. Góc phố ở cao 1,75 m cách mặt tán 2 m, FOV dọc 40°. Góc tàu đợi đầu tàu thật đi qua. Không coi sáu góc này là thao tác zoom của người chơi.

| Khung mặc định | Calls | Tam giác | FPS mẫu |
|---|---:|---:|---:|
| Tier 0, 667×375 | 64 | 230.725 | 30,0 |
| Tier 1, 667×375 | 62 | 348.441 | 60,0 |
| Tier 2, 1366×768 | 72 | 578.885 | 98,8 |

Đọc từ JSON `?debug=perf`. Cả ba tier đều thấy năm cánh sao, ba nút bánh, tua vai và ria lính, lá có tuyết, nơ cuộn và thẻ quà. T0 ít bóng đèn và bánh xe đơn giản hơn. T1 và T2 thấy nan hoa, thanh truyền và hoa văn trên thành toa. Tâm sao cháy sáng nhưng đường viền còn rõ. Không thấy mảng trống thay mô hình ở 21 góc đã kiểm. Không suy rộng thành mọi góc trong làng.

### Hai Chromium, năm ca O4

[Ảnh hai phía](shots/r6/room.webp). `tests/e2e/peers.mjs:75` mở hai tiến trình PID 3828 và 61152, kiểm bằng CDP, cùng máy. Phòng mời thật trên loopback, máy chủ O, bản build đã đóng dấu, hồ sơ đã mở quà và chọn vai từ trước. Không đặt tọa độ. Đo hai chiều từ `net:partner`, kiểm vai, độ hiện 1, vị trí sai dưới 5 cm và trạng thái ghép cặp. Đổi áo qua tủ đồ và kiểm ở phía đối diện.

| Ca | Bằng chứng |
|---|---|
| Công Túa vào trước | Hiện Anh đang trên đường tới, đi được trước khi ghép cặp. |
| Anh vào trước | Đảo thứ tự với phòng mới, chờ đúng người rồi thấy nhau hai chiều. |
| Cùng vào | Hai người đi hai hướng, mặc wool. Công Túa nhận đúng một tin của Anh. |
| Tải lại giữa chuyến đi | Đúng vai và áo, lệch 0 m, đúng một bản tin, đúng tên người gửi. |
| Mất mạng 10.015 ms | Đặt offline và cắt socket, cả hai đi hơn 0,7 m, chọn snow lúc offline. Sau khi nối lại 96 ms đã khớp cả hai vị trí và trang phục. Không nhân đôi tin. |

### Đi bộ 15 phút, tier 0

[Bốn mốc](shots/r6/walk.webp). `tests/e2e/soak.mjs:42` phát A/D qua luồng nhập bình thường, đổi hướng ở x = ±3 m. Từ 21:16:54 đến 21:31:59 ngày 17/12/2026 giờ Bangkok. 667×375, hệ số 0,8. **904,369 giây, 77.014 khung, 1.523,99 m**, không phút nào đứng yên, không ẩn trang hoặc mất WebGL. 78 đến 80 calls và 279.783 đến 297.817 tam giác ở các mốc phút.

- CDP `Runtime.getHeapUsage` trước dọn rác: 18,09 đến 24,43 MiB. Chủ động GC tại phút 0, 5, 10, 15: **16,67 / 17,88 / 18,02 / 18,05 MiB**. Tăng khoảng 0,17 MiB từ phút 5, chưa đủ kết luận không rò rỉ.
- `renderer.info` 115 texture, geometry từ 87 lên 92 và chương trình từ 161 lên 164 ở phút đầu. Ước tính phần cảnh **202,42 MiB** tại cả 16 mốc: 83 texture có handle riêng tính RGBA8, nhân 4/3 khi tạo mipmap, cộng byte các mảng hình học khác nhau. Không phải VRAM đo trực tiếp: bỏ qua framebuffer, đích hậu kỳ, dữ liệu ngoài scene và overhead driver; mảng hình học có thể chưa upload.
- Trung bình các p50 mỗi phút ở ba phút đầu và ba phút cuối: 10,00 → 9,90 ms. Trung bình các p95: **20,57 → 27,30 ms** (+6,73 ms). Toàn lượt có 854 khung trên 50 ms, tệ nhất 1.827,3 ms. Đo khoảng cách callback rAF, không phải thời gian GPU riêng lẻ. Cả GPU có tải đồng thời, gồm các Chromium kiểm thử khác; có GC và chụp ảnh. `nvidia-smi` 47 đến 62 °C, cuối 51 °C, VRAM toàn card 5.245 đến 7.432 MiB. Chưa thể quy độ trôi cho nhiệt hay cam kết 60 fps ổn định.

### Xoay máy và loa

[16 khung xoay](shots/r6/rotate.webp) và [loa trước và sau tải lại](shots/r6/sound.webp). 320×568, 375×667 chọn Để sau. 390×844, 412×915 chọn toàn màn hình. `tests/e2e/round6.mjs:93` đổi viewport dọc sang ngang khi ngắm cây, rồi dọc và ngang khi đi bộ. **8/8 lần** lớp hướng dẫn biến mất, camera đúng tỷ lệ, vào lại đúng chế độ; chạm nhảy có vận tốc dọc dương trên 4/4. Ở 320 px, nút toàn màn hình xuống hai dòng, không cắt chữ.

`tests/e2e/round6.mjs:57` mắc AnalyserNode song song tại đầu ra WaveShaperNode của mixer, lấy 20 mẫu mỗi lần, kiểm clock chạy, `aria-pressed`, title và trạng thái lưu. Trên cả bốn cỡ: bật, tắt, nhảy khi tắt, tải lại khi tắt, bật lại ở lời chào, tải lại khi bật. **12/12** cửa sổ im lặng có peak 0; **12/12** cửa sổ bật có peak 0,494 đến 0,707. Đo tín hiệu mixer, không đo loa vật lý, đường âm thanh video hoặc cuộc gọi.

## Chạy lại và bằng chứng

Dùng Node 24.18.0, Chromium và thư mục mô-đun có sẵn. Không chạy npm ci. Chạy tại gốc V với bộ kiểm thử của commit này. Dùng `4f2b13d` cho cây, điện thoại, đo bền và O4. Lấy đối chứng 667 ở đây trước các bản sửa. Dùng `bbaa5917` cho gác mái, nhãn và phông sau tích hợp. Để kiểm một RC mới, chạy đủ nhóm trên đúng bản đó, không dùng lại dữ liệu cũ.

~~~powershell
$env:NODE_PATH=(Resolve-Path '../W-vrm/tools/vrm/node_modules').Path
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
Get-ChildItem tests/e2e/*.mjs | ForEach-Object {node --check $_.FullName}
npm run typecheck
npm run check:dau
npx vite build
node deploy/stamp-sw.mjs
$env:VERIFY_DIST='1'
$suite=@(git ls-files '*.test.mjs')
node --test $suite
# Nếu chưa mở Vite, chạy ở terminal riêng: npm run dev -- --port 5190 --strictPort
node tests/e2e/soak.mjs r6-walk
node tests/e2e/network.mjs r6-peers
node tests/e2e/round6.mjs r6-tree-0 r6-tree-1 r6-tree-2
node tests/e2e/round6.mjs r6-phone-568 r6-phone-667 r6-phone-844 r6-phone-915
$env:QA_PREVIEW_PORT='5294'
node tests/e2e/network.mjs r6-attic-667 r6-attic-844 r6-attic-1366
$env:QA_PREVIEW_PORT='5295'
node tests/e2e/network.mjs r6-font-667 r6-font-844 r6-font-1366
$env:QA_PREVIEW_PORT='5293'
node tests/e2e/network.mjs r6-labels-667 r6-labels-844 r6-labels-1366
node tests/e2e/evidence.mjs --r6
node tests/e2e/check-r6.mjs --gate
~~~

Để không ảnh hưởng các nhánh đang làm, đã dùng `git archive` vào thư mục riêng trong `assets-src/V-qa/r6/`: lấy `src public index.html vite.config.ts tsconfig.json package.json package-lock.json tests/e2e server deploy scripts lanes/T-char-face/acting.ts`, dùng bộ kiểm V hiện tại và Vite từ gốc worktree. Đóng dấu SW sau mỗi build. Chuyển JSON và JPG đúng nhóm từ bản trích về thư mục thô V. Bản so U5 dùng cổng 5297, gác mái bổ sung 5298. Hai lệnh cuối của khối trên lần lượt tổng hợp từ dữ liệu thô và kiểm dữ liệu đã commit. Không cần chạy lại trình duyệt để chạy riêng `check-r6.mjs --gate`.

Đuôi đầu ra thật trên lane V, 30 tệp test được Git quản lý, 17 script E2E kiểm cú pháp. Bản dựng đối chiếu không thay thế kiểm tra trên nhánh V.

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit


> giang-sinh-cua-hai-ta@2.0.0 check:dau
> node scripts/check-dau.mjs

check-dau: 0 hits
dist/assets/index-B8jDW0-a.js                   812.57 kB │ gzip: 311.86 kB

✓ built in 709ms
sw ba28b137e9816fa19c5c: index.html + 248 resources
ℹ offline 249/249, ba28b137e9816fa19c5c
ℹ tests 232
ℹ suites 0
ℹ pass 232
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12150.1158
18 runs, 3 reports, 22 unique console/network messages
Evidence OK: 18 runs. Inspect the screenshots for occlusion and visual quality.
~~~

### Kiểm bổ sung tại bbaa5917

Bản tích hợp gồm F4, G8, U5, F5 và I4. Dựng từ archive riêng, chạy `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/vite/bin/vite.js build` (đường dẫn binary thực lấy từ gốc V), đóng dấu rồi chạy `node --test` với 12 tệp `*.test.mjs` ở server, memories, mobile, net, sound và story. Đặt `VERIFY_DIST=1`. Kết quả:

~~~text
tsc --noEmit: 0
dist/assets/index-Bcdv-SVk.js                   853.25 kB │ gzip: 325.21 kB
✓ built in 2.11s
sw 16959669668217591302: index.html + 276 resources
ℹ offline 277/277, 16959669668217591302
ℹ tests 99
ℹ suites 0
ℹ pass 99
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5830.7205
~~~

[Hai ảnh quá hạn](shots/r6/timing.webp). Khi chạy ba nhóm E2E đồng thời, nhóm gác mái thoát 1: chờ rèm 06 ẩn ở 667 và chờ nút Dạo làng ổn định ở 1366 vượt 6 giây. Cả hai xảy ra trước phép thử chạm ảnh. Chạy lại hai ca riêng bằng `r6-attic-667` (5299) và `r6-attic-1366` (5292), không nới timeout, không sửa ứng dụng. Chỉ lấy JSON của lượt hoàn tất. Nên chạy tuần tự khi tái hiện; hai lần quá hạn vẫn là rủi ro dưới tải.

## Chưa kiểm và rủi ro

- Không có pageerror trong 18 lượt đã lấy. Không coi console là sạch: có cảnh báo THREE.Clock, glGetProgramiv, một số yêu cầu bị hủy và lỗi mạng có chủ đích. Khi offline, Google Fonts và GET đối chứng thất bại, hai đường dẫn VRM trả 503 ở cả ba cỡ. Tên vẫn đúng phông và đi được. Không chứng nhận VRM ngoại tuyến.
- Loại lần thử thiếu cảm biến, chạy lại đủ 15 phút bằng PowerShell. Lỗi khởi tạo localStorage trên about:blank nằm trong test hai máy, đã giới hạn vào trang HTTP. Bản trích F4 ban đầu thiếu import acting, đã bổ sung đúng tệp từ cùng SHA. Lần thử Santa đầu đợi xe rời 18 giây nhưng bản Y4 đang mời “Lên xe”. Test mới chọn “Để sau” và xác nhận collider được gỡ. Không kiểm hành trình bay trong vòng này.
- Đây là kiểm thử local. Chưa kiểm Safari, máy Android/iOS thật, loa vật lý, VPS, mạng di động hay tải nhiệt điện thoại. Không triển khai, không push.

## Đề nghị điều phối

- **V18 p3**: [bạn đồng hành che giữa khung khi sát cửa 06](shots/r6/exit.webp). M và K kiểm camera khi ra khỏi gác mái; xem [bước tái hiện](ISSUES.md#vòng-6). Nút Ra quảng trường vẫn dùng được 3/3, không chặn phát hành.
- Đã chạy lại cả hai ca quá hạn riêng, đều đạt. Trong 15 lần chiếu cuối, số khung tăng từ 17 lên 45 ở lượt đầu 667 và từ 19 lên 46 ở lượt cuối 1366. Không còn p1 tái hiện trong phạm vi V6. Đề nghị R đo lại trên điện thoại thật trước khi cam kết tốc độ khung hình.

Có thể phát hành
