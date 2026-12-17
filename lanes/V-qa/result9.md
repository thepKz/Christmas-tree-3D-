# Lane V-qa

## Vòng 9

**Không còn p1 trong các ca đã kiểm trên round 40.** V21 và V22 đóng. V23 còn một phần: tay đã gập nhưng khi ôm vẫn che nửa dưới mặt Em. Phát hiện V24 ở quả châu phía tây. [Bước tái hiện và đề nghị xử lý](ISSUES.md#vòng-9).

### Đã làm

Kiểm `c23aa8f` với brief `c489c01` trên `lane/v-qa`, không ghép thay đổi mới hơn. Dùng `dist/` qua HTTPS localhost, máy chủ phòng thật, không phải dev server. Chromium 158.0.8127.18, hai tiến trình riêng mỗi lượt, mô phỏng cảm ứng ngang 667×375, DPR 2. Công Túa ở tier 1 khi sẵn sàng trong cả ba lượt. Không đặt lại tọa độ bằng mã, không tự phát sự kiện trong game. Ảnh đôi chụp song song, không khóa cùng khung hình.

| Lượt và dữ liệu | PID Công Túa / Anh | Bằng chứng |
| --- | --- | --- |
| [Điều khiển và diễn xuất](r9/focus.json) | 32632 / 21944 | 17 cảnh, 4.016 mẫu theo thời gian cảnh, 50 cặp ảnh. Không dùng số mẫu làm FPS. |
| [Hành trình](r9/journey.json) | 42988 / 45976 | 40/40 mốc trực tuyến kết nối cả hai, gửi/nhận 2.462/3.334 và 3.319/2.480 khung. 38 yêu cầu quà, 73 phản hồi Brotli. |
| [Trò chơi chợ](r9/market.json) | 66568 / 33992 | 17 mốc, một người thao tác, người kia đứng ở gốc cây. |

Mỗi lượt có hai socket, không đóng trước khi chốt số liệu trực tuyến. Đã xem 112 ảnh `lanes/review/` theo bảng, mở lớn [CT](../review/r32-ct-orbit-667.jpg), [ôm sau](../review/r33-an-backHug.jpg), [ôm cũ](../review/r33-an-cam-hug.jpg), [hôn cũ](../review/r33-an-cam-cheek.jpg), [quay cười](../review/r33-an-cam-turnSmile.jpg), [ôm AN3](../review/r35-an3-hug.jpg), [hôn AN3](../review/r35-an3-cheek.jpg) và [K12](../review/r35-k12-close.jpg). Đã xem lại 34 bảng WebP của vòng này; ảnh đôi bên trái là Công Túa, phải là Anh, trừ các bảng trình tự.

### Ưu tiên V21, V22, V23

- **V21:** [Giữ trái 62 px](shots/r9/shared.webp) từ gốc cây khi Anh đứng yên. Cần hoạt động 131/135 mẫu. `turn90` chuyển sang `start`, tốc độ đỉnh 4,35 m/s, x từ 0 tới −9,588 m trong 3,419 s. [Kéo lùi](shots/r9/reverse.webp) tới z = 16,142 m. Không dùng đường vòng cho Anh đi trước của vòng 8.
- **8/8 lần thử tách khỏi gốc:** bảng ghi độ dịch chuyển X tính từ vị trí thật của từng vai. Kéo 22 px khi đi (đỉnh 1,257 m/s), bật Chạy nước rút và kéo 62 px khi chạy (5,6 m/s). Máy kia giữ nguyên vị trí.

| Vai | Đi trái | Đi phải | Chạy trái | Chạy phải |
| --- | ---: | ---: | ---: | ---: |
| Công Túa | [−1,001 m](shots/r9/her-walk-left.webp) | [+1,388 m](shots/r9/her-walk-right.webp) | [−5,085 m](shots/r9/her-sprint-left.webp) | [+5,459 m](shots/r9/her-sprint-right.webp) |
| Anh | [−1,299 m](shots/r9/him-walk-left.webp) | [+1,301 m](shots/r9/him-walk-right.webp) | [−5,926 m](shots/r9/him-sprint-left.webp) | [+6,011 m](shots/r9/him-sprint-right.webp) |

- **V22:** [Ôm](shots/r9/hug.webp), không chạm cho tới khi tự nhả. Camera giữ phía cây, bước lớn nhất 0,085/0,076 m, không lần nào vượt 2 m trong 169/180 mẫu. [Hôn má](shots/r9/kiss.webp) cũng 0/0 lần. Trình chấm vẫn bắt được 7/7 lần đổi phía và tốc độ 0 của [dữ liệu cũ](r8/focus.json) khi chạy `--r8` (mã thoát 1 như dự kiến).
- **V23 p2:** [Ảnh khoanh vùng](shots/r9/detail.webp). Góc giữa hai đoạn vai → khuỷu và khuỷu → cổ tay, 0° là duỗi thẳng. Ở hai mẫu tiếp xúc của mỗi cảnh trên cả hai máy, lúc ôm bốn khuỷu gập 80,7–99,5°, lúc hôn tay phải Anh gập 88,5–91,0°. Chênh lệch vị trí đầu hoặc bàn tay giữa hai máy tối đa khoảng 2,5 mm khi ôm và 3,4 mm khi hôn theo tọa độ đã làm tròn. Hai tư thế cùng đọc được, nhưng mũ và tay áo che miệng Em lúc ôm. Mắt nhắm và nụ cười Em hiện rõ lúc hôn. Không thấy mặt trống, đầu lộn hay chân chìm ở các mẫu kiểm.
- **Quay:** [Nhìn thẳng](shots/r9/turn.webp) và [nhìn chéo](shots/r9/diagonal.webp) có `turn180` rồi `start`, z tới 9,856/10,14 m. Máy Anh nhìn thẳng bị khuôn mặt của chính Anh chiếm tiền cảnh, nhìn chéo thấy cả hai. Đã kiểm thêm [chạy khi tách](shots/r9/sprint.webp), [nhảy](shots/r9/jump.webp) và [sát cửa 06](shots/r9/wall.webp). Bước camera 27,202 m ở bài tường đi cùng lệnh Về gốc cây, không tính vào V22.
- `turnSmile` là cảnh khác. Bài `lanes/AN-anim/kinematics.test.mjs:243` đạt: đầu/vai/hông Em bắt đầu ở khung 35/40/46, Anh 81/86/92; cuối cảnh khoảng cách 0,72 m. Không có `turnSmile` trong `focus.json` mục `activities` hay `server/social-rules.ts:1`. Không xác nhận cảnh này qua mạng chỉ từ bài kiểm xương.

### M10 và D8

- **M10 đạt ở chế độ chơi đơn.** [Nhặt từng quả](shots/r9/collect.webp), hướng dẫn tăng 1/5 đến 5/5. [Treo và nhận quà](shots/r9/baubles.webp) tại (−12,58; 15,00) theo X/Z. Số châu gắn thật tăng tới 5. Cây sáng, có hộp quà, `won=1`, một `inventory:add` cho `market-starlight`, thông báo tự ẩn. Máy kia vẫn 0 châu, 0 quà. Không coi đây là chơi chung. **V24 p3:** [quả thứ tư trước/sau nhặt](shots/r9/obstruction.webp), khối phủ tuyết chắn nhân vật nhưng nút Nhặt châu vẫn dùng được.
- **D8 đạt.** [Đối chiếu đêm và bình minh](shots/r9/dawn.webp). Lần đầu và khi bấm Ở lại làng vẫn là đêm, `uDawn=0`, sương `#1b3762`. Đóng tab Công Túa, ngắt mạng context, mở lại cùng link: lúc 10,083 và 33,029 giây `uDawn=1`, sương `#7586a9`. Hàng trên cùng vị trí camera: trời chuyển hồng lam, mất cực quang, đèn cây dịu hơn. Hàng dưới bên phải camera tự quay cận mặt, không phải so sánh cùng góc. [Mở lại ngoại tuyến](shots/r9/offline.webp): 300 mục cache, 153 đường dẫn qua worker, `online=false`, truy vấn ngoài cache trả 0. Giữ sáu kỷ niệm, sáu sao, đi được 1,657 m.

### Hành trình không tách người trước

| Ảnh | Quan sát |
| --- | --- |
| [Mở quà, thư và làng](shots/r9/welcome.webp), [điểm xuất phát](shots/r9/spawn.webp), [Noel](shots/r9/santa.webp) | Thư thắp sao 1. Công Túa đi đến (−3,75; 6,30), Anh vẫn ở (0,88; 7). Qua ba lượt thoại, nhận quà và sao 2. |
| [Lời mời và chuyến xe](shots/r9/sleigh.webp), [cánh](shots/r9/wings.webp) | V19, V20 vẫn đóng. Nhận đủ `start` và `exit`, hai máy cùng bay ở giây 8, 31, 58. Chuyến 75,9872 s. Đứng đúng chiều ở 13 mốc. Thử cánh, bay lên 4,25 m, hạ cánh, sao 3. |
| [Gác và máy chiếu](shots/r9/attic.webp), [ảnh chợ, ảnh cây](shots/r9/prints.webp) | Cửa 06, chạm (454,108) mở `m6.jpg`, sao 4. (589,188) mở `v1.mp4` 720×720, khung 8 → 35. Chợ (635,190) mở `m6.jpg`, cây (411,254) mở `m1.jpg`. |
| [Động tác đôi](shots/r9/couple.webp), [đoạn kết](shots/r9/finale.webp), [Ở lại làng](shots/r9/return.webp), [đi tiếp](shots/r9/movement.webp) | Nắm tay, ôm, khiêu vũ thắp sao 5. Công Túa xem phim và thắp sao 6, Anh vẫn ở làng. Sau khi cùng về gốc, cả hai máy báo tọa độ người chơi (0,88; 7), ảnh vẫn thấy hai người đứng tách. Giữ Anh yên, Công Túa đi sang phải tới x = 2,34 m. |

### Mã và cách kiểm lại

`tests/e2e/harness.mjs:6` tách đầu ra. `tests/e2e/round7.mjs:97` dùng chung quy trình hai máy, `:429` lấy ánh sáng. `tests/e2e/round8.mjs:4` đo khuỷu và `:81` chạy cặp. `tests/e2e/round9.mjs:4` đi nhặt bằng cần và chạm, `:75` kiểm thưởng. `tests/e2e/check-r7.mjs:5` và `tests/e2e/check-r8.mjs:6` chấm trace và đóng gói. Chỉ thêm QA, không thay mã sản phẩm hoặc tạo texture bằng astra-local: ảnh phải phản ánh đúng bản chạy. Mức tăng của lane ở tier 0/1/2: 0 draw call, 0 tam giác, 0 byte bundle sản phẩm, không phải tổng cảnh.

Lệnh PowerShell. `--r9` đọc dữ liệu đã commit; để kiểm bản khác phải chạy lại cả ba ca trước `--pack`. Worktree thiếu `sharp` và `@gltf-transform/core`. Lượt đầu hai tệp MO và VRM không nạp được, thêm riêng `sharp` vẫn thiếu core. Dùng lại `sharp` 0.35.6 và hai gói glTF 4.5.1 ở checkout chính đúng lock, không cài thêm hay sửa `node_modules`. Hook chỉ phân giải đường dẫn import ESM của `sharp`.

~~~powershell
npm run typecheck
npm run check:dau
Get-ChildItem tests/e2e/*.mjs | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }
$env:NODE_PATH=(Resolve-Path '../../christmas-tree/node_modules').Path
$hook='import {registerHooks} from "node:module";import {pathToFileURL} from "node:url";registerHooks({resolve(id,ctx,next){return next(id,id==="sharp"?{...ctx,parentURL:pathToFileURL(process.env.NODE_PATH+"/../package.json").href}:ctx)}})'
$loader='data:text/javascript,'+[uri]::EscapeDataString($hook)
$files=git ls-files '*.test.mjs'
node --import $loader --test $files
npm run build
node deploy/prepare.mjs
$env:VERIFY_DIST='1'
node deploy/local.mjs
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
$env:QA_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
node tests/e2e/round7.mjs r9-focus
node tests/e2e/round7.mjs r9-market
node tests/e2e/round7.mjs r9-journey
node tests/e2e/check-r7.mjs --r9 --pack
node tests/e2e/check-r7.mjs --r9
npx vite build
node deploy/prepare.mjs
node deploy/local.mjs
~~~

Trích đầu ra thật của các lệnh trên, 54 tệp test, 23 tệp E2E kiểm cú pháp. Hai lần build giữ cùng release. Các lệnh kiểm cuối trả 0.

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
check-dau: 0 hits
syntax OK 23
ℹ tests 406
ℹ suites 0
ℹ pass 406
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13819.7351
✓ built in 673ms
r9-focus RECORDED couple, controls console groups: 12
r9-market RECORDED 5 baubles console groups: 9
r9-journey RECORDED flight, journey 6/6, stayed, offline console groups: 11
40 online checkpoints, 2 browsers, 6 stars, offline OK
Sleigh invitation delivered
V20: upright on both screens at 13 checkpoints
V21: both roles, left/right, walk/sprint OK
V22: hug cuts >2m 0/0
4016 scene samples, 2 peers, contact bones and face assets OK
D8: night until reload, offline dawn at start and after 32s
M10: 5 pickups, 5 mounts, one local reward, peer rewards: 0
(!) Some chunks are larger than 900 kB after minification. Consider:
✓ built in 3.44s
[PLUGIN_TIMINGS] JavaScript callbacks ran for 3.3s of the 3.4s build (95%).
sw eb8421cf5a803339bc2c: index.html + 299 resources
308 files, 34 pairs | bytes: original=40311214 gzip=767706 br=704860 disk=41783780
OK / /index.html /sw.js 200 no-cache, release eb8421cf5a803339bc2c
OK /assets/index-BJu61nJ7.js immutable, br = gzip = identity (970018 bytes)
OK /gift/config.json private, no-cache: anonymous 403, invited 200 JSON
OK /models/cabin.glb glTF 2 (362824 bytes), WebP SHA-256, max-age=604800
OK missing GLB/WebP and internal URLs 404, /noel HTML 200 JSON 404
~~~

### Giới hạn và yêu cầu điều phối

- Các lượt chưa đạt không ghép vào số liệu: lần đầu chưa nạp lệnh mới; sau đó chạy nhanh quá cửa 06, góc tường ảnh vướng cây chợ và hướng nam gặp tường thấp. Đã tắt chạy trước đường cửa, tiếp cận theo camera, đổi góc ảnh, đi qua cổng nam và chạy lại. Lượt hành trình thứ hai có một lần đóng rồi mở lại socket trước phong bì (PID 67108), bị loại dù đủ sáu sao. Chưa xác định nguyên nhân. Dùng ba lượt hoàn tất `f3`, `m2`, `j3`.
- Không có `pageerror` ở các lượt đạt. Console có 404 hai VRM tùy chọn, cảnh báo `THREE.Clock`, `glGetProgramiv` và yêu cầu HEAD bị hủy. Nhân vật dự phòng vẫn có mặt. Chưa kiểm điện thoại vật lý, VPS, mọi góc máy hoặc toàn bộ video khi ngoại tuyến.
- Đề nghị AN/K xem V23, M/CT xem V24 và Q xác nhận có cần đưa `turnSmile` vào menu. Không coi mọi ảnh cận đã đạt chỉ vì bài kiểm tự động xanh. Kết luận dưới đây theo tiêu chí không còn p1 của brief.

Có thể phát hành
