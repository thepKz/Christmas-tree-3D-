# G-story R5: từ mở quà tới Dạo làng

Nhánh `lane/g-story`, so với `c598fa9`. Nút nhận chạm ở **4,489 s** trên 667×375, **4,431 s** trên 1366×768. Thử làm nghẽn luồng chính 2,8 s lúc kéo thiệp trên tier 1: **8,869 s → 4,551 s**. Khi không cắt hoạt ảnh, dock hiện trọn sau **4,747 s** và **4,721 s**. Không tính boot hay thời gian người dùng suy nghĩ trước hộp thoại của R.

## Done

- `src/story/opening.ts:7` và `src/story/camera.ts:65`: thiệp và camera dùng chung mốc `uTime` khi mở. Cũ: chờ 1,65 s rồi bắt đầu lại bộ đếm cho cả 4,6 s bay, kể cả sau một khung rất trễ. Mới: bắt đầu bay ở 1,6 s, tính luôn phần thời gian đã trôi trong 2,8 s bay. Đèn bật dần từ dưới lên trong 2,4 s. Giữ Catmull-Rom, pha chuyển động đều vào power3 để hai đầu không đứng yên. Cùng một điểm đáp và quyền camera khi xem hết, chạm bỏ qua, giảm chuyển động hoặc hết hạn. Bộ hẹn 4,8 s dùng khi vòng vẽ không chạy, không phải đồng hồ hoạt ảnh thứ hai. Hủy khi xong hoặc dispose.
- `src/story/index.ts:110`, `src/story/view.ts:41`, `src/story/story.css:239`: chạm nền từ lúc nứt sáp hoặc bấm Escape để tới cây. Nút “Chạm để bỏ qua” hiện sau 2 s, hiện sớm khi focus bàn phím. Tắt tiếng không bỏ qua. Đang lên dock, nhấn/chạm để đặt nút ở trạng thái cuối, không chặn hành động đó. Khi đã đến cây, chỉ ghi `gift:opened=1`, không ghi tên hay mật mã. Lượt sau có “Vào thẳng làng” bên cạnh “Mở quà” nếu có HUD. Cùng một form kiểm mật mã rồi mới phát reveal, explore và chuyển walk. Chặn localStorage vẫn mở bình thường.
- `src/story/story.css:278`: nền nhung tiến nhẹ, giấy tiếp tục nhấc trong lúc ánh nhũ lướt qua, giữ sao bay khi intro inert. Bố trí thiệp ngay từ intro để nạp giấy, không đợi click. Dùng skin U `gs-secondary` và `gs-round`. Đã xem cận sáp, lót sao, nền giấy và đèn lồng. Dùng lại các texture đã có, gồm ảnh astra-local của G, không tạo thêm ảnh hay tăng chi phí tải cho lỗi thời gian.
- `src/story/opening.ts:41`, `src/story/index.ts:333`: boot đã biên dịch cảnh trước scene-ready. Vẫn thấy hai chương trình **srgb-linear** mới: Points lúc đèn bắt đầu sáng và sprite memory-glint khi đến cây. Ở lượt cập nhật đầu tiên, sau khi các lane đã đặt visibility, chạy `renderer.compileAsync` cho bản sao nông của các Points và Sprite ẩn với đích tuyến tính 1×1. Trả đích cũ đồng bộ trong finally, không await trên đường mở quà, không reparent hoặc vẽ vào cảnh. Sự cố làm nóng không cản mở.
- `src/story/view.ts:49`, `src/story/story.css:442`: lúc thử lối tắt, bấm nút về thất bại ở cả hai khổ vì `src/character/walk.css:19` ẩn cả dock G khi đi. Nút cây của K chỉ đưa người về điểm sinh. Đã tách riêng nút “Về ngắm cây” khỏi dock, dùng mũi tên trái của U, tránh nút toàn màn hình. Chạm thật về thành công cả hai đường vào; không sửa K/R/Q, không bật lại dock khi đi.

## Evidence

### Pha mở (ms cộng dồn từ pointerdown của Mở quà)

Dữ liệu: [marks.json](proof5/marks.json). Cùng bộ quan sát `performance.mark('qa:…')` ở bản cũ và mới: animationstart của gs-break và gs-slip, animationend của gs-slip, MutationObserver lúc bỏ data-opening và chuyển explore, kiểm tra nút mỗi requestAnimationFrame. Thời điểm nứt là khi trình duyệt báo bắt đầu CSS, khác với lúc ra lệnh mở. Đo riêng không chụp ảnh trong lượt đo.

| Mốc | 667 trước | 667 sau | 1366 trước | 1366 sau | 667 nghẽn trước | 667 nghẽn sau |
|---|---:|---:|---:|---:|---:|---:|
| Chạm | 0 | 0 | 0 | 0 | 0 | 0 |
| Sáp bắt đầu nứt | 43 | 43 | 30 | 27 | 59 | 35 |
| Thiệp trượt lên | 682 | 663 | 658 | 668 | 695 | 665 |
| Thiệp lên hết | 1382 | 1373 | 1357 | 1367 | 3981 | 3964 |
| Bắt đầu bay | 1646 | 1595 | 1653 | 1589 | 3970 | 3960 |
| Mở dock (explore) | 6266 | 4407 | 6272 | 4396 | 8599 | 4412 |
| Dạo làng nhận chạm | 6552 | **4489** | 6326 | **4431** | 8869 | **4551** |
| Dock hiện trọn trong lượt trên | 6798 | 4489 | 6831 | 4721 | 9137 | 4551 |

- **Không chạm cắt dock:** đo riêng trên 667, `qa:end=4744`, `qa:settled=4747`, rồi mới chọn “Để sau”. 1366 tự chạy đến 4721 ms. Nút Dạo làng đạt trước hạn 8 s, cảnh kết thúc trước hạn 14 s. Hiệu ứng đèn lồng trang trí tiếp tục sau khi có quyền điều khiển.
- 667 là viewport cảm ứng DPR 2, tier 1, ngang; 1366 là chuột DPR 1, tier 2. Đợi scene-ready, font và 1,8 s ổn định; không throttle ở lượt thường. Chỉ lượt nghẽn chặn JS 2800 ms từ khoảng 1150 ms sau submit. Sự kiện CSS cuối thiệp được giao muộn hơn lúc bắt đầu bay vài ms trong cả hai lượt nghẽn. Không suy ra thời gian âm cho thiệp. `dt` bị chặn ở 50 ms nhưng `uTime` của main là elapsedTime, không phải tổng dt bị chặn.
- Nút nhận chạm khi không inert/disabled, tích opacity nút và dock > 0,01 và elementFromPoint ở tâm nằm trong nút. Trên mobile, R bật hộp thoại toàn màn hình theo `lanes/MOBILE.md`. Lượt đo chọn “Để sau” bằng tap ngay khi có thể, không ẩn dialog bằng script. Sau kiểm tra tâm còn chạm nút và xác nhận `ctx.player.active` thật. Hit-test không chỉ dựa vào story:phase. Bản mới chạm “Để sau” cũng kết thúc phần lên dock.
- Để đo trong app, mở console sau một lượt và chạy `performance.getEntriesByType('mark').filter(entry => entry.name.startsWith('story:')).map(({name, startTime}) => [name, Math.round(startTime)])`. Lượt thường 667 tính từ pointerdown: story:seal 2, rise 663, card 1373, fly 1593, dock 4395, ready 4476. Đây là mốc G, không thay thế hit-test. Bỏ qua không giả mốc cho pha không chạy.
- Số chương trình WebGL trong lượt 667: 149 → 151 trước; **156 không tăng** sau. Desktop: 152 → 154 trước, **159 không tăng** sau. Đổi lại làm nóng thêm 7 chương trình trước khi mở. Resource Timing sau chạm chỉ thấy tree-192.png. Khoảng cách khung lớn nhất của hai lượt thường cuối là 23/81 ms; 282/254 tọa độ x camera phân biệt. Không đồng nghĩa không bao giờ giật.

### Ảnh đã xem

Đã mở [ảnh lỗi gốc](../review/issue-reveal-slow-667.jpg) ở 1334×750: cây đã sáng nhưng chưa có dock, không phải ảnh đang giữ sáp. Đã duyệt 33 ảnh review qua bảng thu nhỏ, gồm r3-intro, r3-village, start-after-passcode-error-667x375, hud-v2-667x375, r5-walk-667, r5b-walk-667, r5-walk-844-desktop và wip-u-assets.

- [667×375, DPR 2](proof5/667x375.webp) và [1366×768, DPR 1](proof5/1366x768.webp): đã xem cả hai bảng, mỗi ô giữ nguyên số pixel. Đọc trái sang phải theo hàng: mở lần đầu / sáp nứt; trượt lên / thiệp; đang bay / dock; tải lại / vào thẳng làng. Ở ảnh bay, uReveal sau chụp là 0,400 và 0,404; ảnh dock là 1. Gợi ý bỏ qua ở mép phải, không che cây. Mũi tên về nằm dưới toàn màn hình trên mobile, bên trái chọn người trên desktop.
- [667×375, sai mật mã lần hai](proof5/667x375-code.webp): đã soi ảnh gốc. Để trống và nhập sai đều ở intro, đúng mới đi thẳng. Kích thước nút CSS mobile/desktop: bỏ qua 144×46 / 152×46, Dạo làng 162×46 / 186×50, vào thẳng 140×48 / 156×66. Nút về 46×46: cả mép trên, tâm và mép dưới đều nhận hit-test. Sai số lớn nhất theo thành phần vị trí camera khi quay lại: 0 ở cả hai khổ.

### Lệnh và kết quả

Một Chrome headless 159.0.8154.107 dùng Playwright có sẵn, context tuần tự, route nội bộ đọc dist, SW tắt, không chạy dev server. Script thử cục bộ gitignored `assets-src/G-story/r5/trace.cjs` chạy xuyên lần build, stage 1 và 7 đo trước/sau, 8 chụp, 9 kiểm biên, 10 xem hết. Bản cũ không instrument trong source. Khởi động bằng `node assets-src/G-story/r5/trace.cjs`. Lượt cuối không có page hoặc console error. Trích log:

~~~text
single browser 159.0.8154.107
PASS visual 667
PASS visual 1366
PASS skips, replay, reduced 0
PASS passcode, direct, back 0
PASS storage denied + keyboard 0
closed
~~~

6 lần bỏ qua: chạm nền lúc sáp, trượt, thiệp, bay (tắt tiếng không cắt), Esc, bấm gợi ý. Mỗi lần đúng một reveal và một explore, đèn = 1. Đọc thư, ước rồi replay về đèn = 0; kiểm Enter với giảm chuyển động. Tier 0 từ chối storage vẫn vào làng bằng bàn phím và nút. Reload lần hai kiểm chuỗi reveal → explore → walk, quay về rồi đọc thư. Thử ban đầu timeout do nút về ẩn như nói trên, đã chạy lại sau sửa.

~~~text
node --test src/story/*.test.mjs
ℹ tests 8
ℹ pass 8
ℹ fail 0

$tests=@(git ls-files '*.test.mjs')+@('src/story/opening.test.mjs')
node --test $tests
ℹ tests 77
ℹ suites 0
ℹ pass 77
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1411.3786
tests exit: 0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
types exit: 0

npm run check:dau
check-dau: 0 hits
impeccable.cmd detect --json src/story/story.css src/story/index.ts src/story/view.ts src/story/opening.ts src/story/camera.ts
[]

npx vite build
✓ 125 modules transformed.
dist/assets/index-Cda8d_19.css                   51.59 kB │ gzip:  13.48 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CuNzE-Qk.js                   626.10 kB │ gzip: 242.98 kB
✓ built in 421ms
build exit: 0
~~~

Sau commit chỉ cần `node --test (git ls-files '*.test.mjs')` trong PowerShell. `src/story/opening.test.mjs:1` thêm 5 test, gồm deadline không có tick, hủy khi dispose và phục hồi render target khi compile lỗi. G trả Group trống, nhóm làm nóng không gắn vào scene và không gọi render. Theo hình học riêng của G: tier 0/1/2 đều **0 draw call, 0 tam giác**. Tổng gzip theo từng tệp JS + CSS trong dist/assets bằng node:zlib.gzipSync: 511.329 → 512.339 byte (**+1.010 byte**), không thêm dependency. Ảnh bằng chứng ở lanes không đưa vào bundle.

## Not verified / risks

Chưa tái hiện mức 35–40 s của máy điều phối. Đây là các mẫu kiểm tra trên máy bàn, không phải p95, không đo FPS điện thoại, Safari, mạng VPS, hai người hoặc chất âm. Một lượt kiểm sơ bộ desktop vẫn có khoảng khung 523 ms khi máy bận. Không thể vẽ hoặc nhận sự kiện trong lúc main thread bị khóa; mốc hẹn chỉ chạy khi trình duyệt cho phép. Không thay luồng toàn màn hình của R.

## Requests to coordinator

Không cần đổi contract. Sau ghép, đo lại trên thiết bị từng chờ 35–40 s, tách thời gian trước scene-ready, thời gian chuyển cảnh và thời gian chờ quyết định toàn màn hình. Kiểm góc trái nút về với phòng đôi và bảng Q thật.
