# Y-santa vòng 4: Ngồi xe tuần lộc nhé?

## Done

- src/santa/visit.ts:265 và encounter.ts:79: sau khi hộp vào túi, ông mời lên xe. Đồng ý bằng Lên xe. Từ chối bằng nút đóng hoặc Escape thì giữ tuyến chia tay Y3. Không có hai avatar thì ông tự đi như trước. Không thay tuyến finale.
- src/santa/ride.ts:13: xe và bốn tuần lộc đi theo spline 76 giây. Đỉnh cây, tháp chuông, hồ, lên trên dải cực quang, một vòng trong hệ trục của trăng thật rồi đáp lại phố chợ. Đổi góc ở giây 17, 36 và 61. Cực quang xa thuộc nền trời, lớp gần có cao độ thật trong silk.ts:4. Trăng là đĩa trên bầu trời, không phải một vật thể có quỹ đạo vật lý.
- src/santa/passengers.ts:39: hai ghế seat/her và seat/him trên đệm xe. Clip Sit giữ hông theo ghế, tay theo góc nghỉ của rig, đầu nghiêng về nhau. Chỉ áp tư thế lúc vẽ, trả lại sau đó. Không sao chép nhân vật hay dùng vị trí trên không làm tọa độ đi bộ. Ông Noel vẫy từ chỗ đỗ. Lúc bay tạm ẩn hiệu ứng chân dung và xe nền trùng. Tại hồ dùng lại chuyển động, bảng xương và bóng trên băng của M, không tạo thêm người.
- src/santa/visit.ts:111: net:send và net:event cho sleigh. Có thể bỏ qua lời mời, từ chối, vào giữa chuyến, xuống bằng nút 46 px hoặc Escape. Lúc trở về, khôi phục camera, avatar, 12 collider, không nhân đôi quà. Không thay server hoặc mã lane O. Xem [hợp đồng](O-request.md).

## Evidence

### Ảnh đã xem

Đã mở 77 ảnh trong lanes/review theo bảng. Xem lớn nhóm issue-santa-spot-pine, issue-santa-spot-terrain, r5-x-y, r7-santa-667, r7-y-k, r14-santa-talk-667, r19-k9-santa và r19-m7-villagers. Các lượt thử đầu cho thấy mái chắn hồ ở giây 30–33, nội suy góc máy trượt mất xe ở giây 26, thành xe che mặt ở giây 36, cánh tay giao nhau và chat đè lên ông. Đã sửa đường máy, độ ngẩng, tư thế, cách thu HUD rồi chạy lại. Không dùng ảnh thử lỗi làm bằng chứng đạt.

- [Lời mời](renders/r4/invite.jpg), [dải 16 khung 667×375](renders/r4/strip.jpg), [kết thúc về Đi bộ](renders/r4/landing.jpg), [vào giữa chuyến qua bus thử](renders/r4/peer.jpg). Đã mở lại cả bốn bản cuối, soi thêm ảnh gốc f128 (đôi trượt băng vẫy tay), f154 (hai mặt trên xe). Ảnh landing là góc tự động của Đi bộ; xem khung cuối dải để thấy chỗ đỗ.
- [Bản tua nhanh](renders/r4/ride.mp4): ảnh thật của bản build, 304 khung chụp theo mốc 0,25 giây của uTime, phát lại 16 hình/giây trong 19 giây, không tiếng. Thêm một pixel cạnh phải và dưới để mã hoá H.264. Không phải bản đo tốc độ khung hình. Không khẳng định đã soi riêng từng khung.
- Các ô của dải, từ trái sang phải: 0, 2, 8, 14, 22, 26, 32, 37, 43, 48, 52, 56, 62, 68, 73, 75 giây. Lấy mẫu qua Playwright nên thời gian chụp thực có thể trễ so với mốc đích.

### Chạy lại

PowerShell, Node 24.18.0. Dùng lại thư mục devDependencies tạm có sẵn của Y3 để cấp sharp và glTF Transform cho bộ test VRM. Không cài vào node_modules chung. Dùng một Chromium headless cho từng lượt, preview từ dist trên loopback, không chạy dev server. Luồng chính dùng W+A và thao tác chạm, không dịch chuyển nhân vật bằng mã. Phần sau khi hạ cánh mới bơm sự kiện thử vào bus.

~~~powershell
$env:NODE_PATH=(Join-Path $env:TEMP 'ct-y3-verify/node_modules')+';'+$env:NODE_PATH
node --test src/santa/santa.test.mjs src/santa/ride.test.mjs
npm run typecheck
node --test
npx vite build
node --check lanes/Y-santa/ride.mjs
node lanes/Y-santa/ride.mjs --film
~~~

Tất cả exit 0. Đuôi đầu ra:

~~~text
node --test src/santa/santa.test.mjs src/santa/ride.test.mjs
ℹ tests 6
ℹ suites 0
ℹ pass 6
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1252.3855

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
✔ optional coordinator VRM 0.x: vulpek (2830.2896ms)
ℹ tests 215
ℹ suites 0
ℹ pass 215
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10607.7661

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BO6PPfF9.js                   791.52 kB │ gzip: 303.27 kB

✓ built in 670ms

node lanes/Y-santa/ride.mjs --film
errors [] warnings [
  'THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.'
]
~~~

Test Node: 2.281 mốc mỗi tier tại 30 Hz, góc cuộn tuyệt đối dưới 0,001°, cao nhất 40,03 m, cách sao gần nhất 6,53 m. Không có tâm camera lọt khối bao nhà hoặc nhà thờ. Đo hông và mặt bằng rig tối giản, kiểm xương thật của M; test Y3 tải GLB thật với ảnh thay thế. Kiểm nhân vật và vật liệu thật riêng trong trình duyệt.

Chromium 667×375 tier 1: cả 304 mẫu có nút xuống, 0 collider Y khi bay, giữ một quà. Có 28 mẫu với hai instance phản chiếu ở hồ. Hạ tại (-7,05; 0; 4,54), 12 collider và một quà. Nhận sự kiện có elapsed=37 qua bus thử, đo xe tại (40,15; 17,40; -12,23) rồi chạm xuống ngay, trở về đúng chỗ đỗ với 12 collider và không tự cấp quà. Thử thêm Escape, tự gửi, hết hạn, trùng id, rút lời mời và không phát ngược. Lượt đầu từng chặn lời mời tiếp theo sau khi xuống; đã tách trạng thái đã nhận quà khỏi chuyến đi nhờ và kiểm lại.

### Chi phí

Đếm traverseVisible nhóm Y, một lượt cho mỗi mesh, đường hoặc điểm, nhân tam giác theo số instance. Không phải tổng cả làng hay hậu kỳ. Đỉnh Y4 là Y3 khi bay cộng đúng một dải cực quang forceSinglePass. Tier 1 đối chiếu trực tiếp trong Chromium, 0 và 2 tính theo lưới GLB và lưới dải đã đo trong Node.

| Tier | Y3 bay: calls / tris | Đỉnh Y4: calls / tris | GLB và atlas |
| --- | ---: | ---: | ---: |
| 0 | 5 / 33768 | 6 / 34008 | 1700382 B |
| 1 | 5 / 33768 | 6 / 34168 | 1700382 B |
| 2 | 5 / 57064 | 6 / 57664 | 2382250 B |

Giữ sáu request Y (visit, bốn GLB, noel.webp), không phát sinh tải khi lên xe. Tái sử dụng atlas astra-local của Y thay vì sinh thêm ảnh. Hai lần Vite build write:false (đối chứng nạp mã Santa từ git show 701cc79), tổng Buffer.byteLength JS và gzipSync từng chunk: 1864283 / 595621 → 1874568 / 599891 B, tăng 10285 / 4270 B. Vẫn 18 chunk JS, chunk dùng chung prompts được gộp cùng villagerMotion. Ảnh và phim kiểm chứng chỉ nằm ở lanes, không phân phối trong game.

## Not verified / risks

Chưa đo FPS máy thật, chưa thử Safari hoặc kết nối hai máy. Một số lượt trước có cảnh báo glGetProgramiv không liên tục, lượt ghi cuối chỉ còn cảnh báo Clock chung. Tầm xa phụ thuộc LOD của làng, tóc sau khi đã về camera Đi bộ do K điều khiển. Không sửa các lane khác.

## Requests to coordinator

O cần chuyển tiếp sleigh đúng [O-request.md](O-request.md) rồi kiểm hai trình duyệt cùng phòng. Hiện Y đã kiểm hai chiều tại ranh giới bus, không có bằng chứng server đã truyền sự kiện. Không có O thì vẫn đi trọn chuyến với bạn đồng hành cục bộ.
