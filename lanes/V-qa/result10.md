# V-qa | Nghiệm thu round 48

## Vòng 10

**Không có p1 trong phạm vi kiểm.** 40/40 mốc trực tuyến, 6/6 sao, chơi chung qua hai lần tải lại, vào lại offline và đi liên tục 15 phút. V23 và V24 đóng ở các góc đã kiểm. Còn [V25 p3](ISSUES.md#vòng-10): [tim che thoáng qua môi Em](shots/r10/heart.webp). Hồ sơ mạng chậm mất 38,529 s đến phong bì. Chưa chứng minh 60 fps trên điện thoại thật.

### Phạm vi và đối chứng

- Nhánh `lane/v-qa`. Kiểm `fa4552f` với brief `54dc8f8`, không ghép bản khác. Dùng `dist/` đã nén, HTTPS localhost, `server/room.mjs` và phòng tạm thật. Các lượt đôi dùng hai tiến trình Chromium riêng, cảm ứng ngang 667×375, DPR 2. Không đặt tọa độ, thay model hay phát sự kiện mạng giả. Đây là giả lập trên PC, không phải hai điện thoại vật lý hoặc VPS.
- Đã mở 123 ảnh trong `lanes/review/` theo ba bảng thu nhỏ. Xem lớn [T8 Em](../review/r38-t8-her.jpg), [T8 Anh](../review/r38-t8-him.jpg), [S13](../review/r39-s13-game.jpg), [S14](../review/r41-s14-game.jpg), [AN5 ôm](../review/r42-an5-hug.jpg), [AN5 hôn](../review/r42-an5-cheek.jpg). Đối chiếu [V23](shots/r9/detail.webp) và [V24](shots/r9/obstruction.webp). Mái lệch che một mắt Em là chủ ý của mẫu. Phân biệt mái che với mắt hoặc mi vẽ xuyên tóc.
- Theo `BRIEF.md:1` chỉ thay bộ kiểm và bằng chứng V. Không sinh texture với astra-local vì ảnh nghiệm thu phải cho thấy đúng sản phẩm. Chênh lệch do QA trên tier 0/1/2: 0 draw call, 0 tam giác, 0 byte bundle. Không phải phép đo cả ba tier.

### Chạy bền 667×375

[Trace từng phút](r10/walk.json) | [Ảnh phút 0, 5, 10, 15](shots/r10/soak.webp). Một Chromium, RTX 3060, tier 1 khi vào làng. Không chạy cùng các lượt đôi. Giữ phím A/D bằng bài đo cũ, đổi hướng theo tọa độ X. Từ cây ra phía nhà thờ, có lúc ca đoàn ở tiền cảnh. Không phải cảnh đứng yên hay thử cảm ứng liên tục.

- 905.394 ms, 80.451 khoảng giữa hai callback rAF, đi 796,60 m. Cả 15 phút đều có chuyển động, không ghi nhận mất context, ẩn trang hay rời chế độ đi bộ. Median mỗi phút 9,8–10,0 ms, p95 14,5–20,7 ms. Phút 1 → 15: p95 20,7 → 14,6 ms, **scale giảm từ 1 xuống 0,9** ở mẫu phút 10. Không dùng tốc độ callback làm FPS điện thoại.
- **Có khựng:** 573/80.451 khoảng vượt 50 ms (0,71%). Phút 7 p99 116,1 ms, đỉnh 1.909,1 ms. Có lấy mẫu qua CDP và thu gom cưỡng bức mỗi 5 phút. Không đủ dữ liệu để gán đỉnh này cho GPU hay game. Đề nghị PF đo thêm trên điện thoại thật trước khi cam kết 60 fps.
- JS heap sau GC (MiB) 18,66 → 20,52 → 20,71 → 20,75; từ phút 5 tới 15 tăng 0,23 MiB. Không thấy tăng nhanh kéo dài, không loại trừ rò rỉ chậm. Ước tính texture và mảng hình học 257,65 → 260,07 → 260,07 → 259,60 MiB, không phải tổng VRAM. Số liệu nvidia-smi tính cả card. Mẫu cuối phút 1–15: 51–55 draw call và 209.307–220.837 tam giác.


### Hành trình và lần tải đầu

[Hành trình 40 mốc](r10/journey.json), Chromium 158.0.8127.18, PID Công Túa 55788 và Anh 24696. Cả 40 mốc trực tuyến đều kết nối hai người. 2 socket, không đóng trước lúc chủ động thử offline. Gửi/nhận 2.462/3.396 và 3.380/2.475 khung, 41 yêu cầu quà và 85 phản hồi Brotli. Máy Công Túa tier 1, báo sẵn sàng sau 3.755 ms trên localhost không bóp mạng. Ảnh đôi chụp song song, trái Công Túa, phải Anh, không khóa khung.

| Ảnh | Kết quả |
| --- | --- |
| [Phong bì, thư, làng](shots/r10/welcome.webp), [cùng về gốc](shots/r10/spawn.webp), [Noel](shots/r10/santa.webp) | Mở thư được sao 1. Không cho Anh đi tránh trước. Công Túa thoát trái, nói chuyện và nhận quà, sao 2. |
| [Xe](shots/r10/sleigh.webp), [cánh](shots/r10/wings.webp) | Anh nhận lời mời. Có cả `start` và `exit`, cùng bay ở giây 8, 31 và 58. Chuyến 76,0853 s. Không lật người sau khi đáp. Đổi áo và cánh, sao 3, Công Túa bay lên 4,43 m. |
| [Gác và phim](shots/r10/attic.webp), [chợ và cây](shots/r10/prints.webp) | Vào cửa 06, chạm (458,106) mở `m6.jpg`, sao 4. Máy chiếu (591,188) phát `v1.mp4` 720×720, khung 10 → 36, 0,193 → 1,056 s. Tường chợ (415,149) mở `m3.jpg`, cây (411,254) mở `m1.jpg`. |
| [Cặp đôi](shots/r10/couple.webp), [kết](shots/r10/finale.webp), [Ở lại làng](shots/r10/return.webp), [đi tiếp](shots/r10/movement.webp) | Nắm tay, ôm và khiêu vũ thắp sao 5. Công Túa xem phim, Anh ở làng. Đạt sao 6, quay lại và đi được khi Anh đứng yên. |
| [Mất mạng](shots/r10/offline.webp), [bình minh](shots/r10/dawn.webp) | Đóng tab Công Túa, ngắt mạng context và mở lại đúng link. `/sw.js`, 304 mục cache, 149 đường dẫn được phục vụ qua worker, `online=false`, probe ngoài cache 0. Đủ 6 ảnh/phim và 6 sao, đi thêm 1,691 m, không có lỗi trang. Không khẳng định phát được mọi video offline. |

[Hồ sơ tải đầu](r10/load.json) | [Phong bì và đi bộ](shots/r10/cold.webp). Lượt riêng PID 66808, tier 0. Context mới; CDP giới hạn 4 Mbit/s xuống, 1 Mbit/s lên, 150 ms, CPU chậm 4 lần. Không giả lập GPU điện thoại. Đồng hồ `performance.now()` tính từ navigation: scene-ready **38,418 s**, phong bì hiện và bật **38,529 s**, chạm mở 45,085 s, chạm Dạo làng 50,127 s, có người chơi hoạt động và HUD đi bộ **50,368 s**. Số cuối gồm 6,556 s giữa hiện và chạm phong bì (có chụp ảnh), không phải 50 s tải tài nguyên. Từ chạm mở tới đi được 5,283 s; chọn Dạo làng trực tiếp, không đọc thư trong lượt đo. 156 resource entries, tổng transferSize 14.229.470 byte ở mốc đi bộ. Đây là một mẫu, không phải p95.


### T8, S13/S14 và diễn xuất hai người

[Trace](r10/focus.json), PID 19488/43688. Hai socket liên tục. 19 cảnh, 60 cặp ảnh, 3.991 mẫu theo đồng hồ cảnh. Đã mở 40 bảng WebP của Vòng 10 và soi ảnh nguồn các góc cận. Không cộng số mẫu hai máy thành FPS.

- [Tầm chơi](shots/r10/play.webp) 59,48°/59,50°, [chụm mở hai ngón để xem gần](shots/r10/close.webp) 43°/43°. Bộ đệm 1067×600 và 667×375. Thấy bờ mũ đỏ, kẹp hồng, lọn mai, cổ khăn và dải sáng trên tóc Anh khi đổi góc. Mái có thể khuất cả đường mắt ở góc nghiêng hoặc cúi đầu; ở góc mở vẫn thấy nét mi và mắt. Không thấy mặt trống, mắt nổi trên mái hay lọn tóc xuyên mũ/cổ áo ở các góc đã xem. Không kiểm từng pixel mọi khung hình.
- Mỗi máy theo 10 xương tóc Em và 8 của Anh. Góc đổi lớn nhất giữa hai mẫu theo quaternion cục bộ 2,977° và 1,985°. Không có góc không hữu hạn hoặc hai bước liên tiếp trên khoảng 5° rồi bật về trong khoảng 1° so với mẫu trước đó. Không thấy giật tóc; phép đo này không loại trừ rung nhỏ. Các bộ đếm thiếu texture mặt, thiếu mắt, nhân vật ẩn, tư thế sai và camera trong collider bằng 0 ở các cảnh đo.
- [Ôm](shots/r10/hug.webp): 311/156 mẫu; camera dịch lớn nhất 0,083/0,076 m, không đảo phía. Khuỷu gập 83,1–109,9° ở mẫu 2 và 3 (đếm từ 0); nhìn rõ mắt nhắm, mũi và nụ cười khi tay hạ. Kiểm hình học AN trên từng vai, có/tắt gió, đủ bốn mốc ở 133/133 khung. [V25](shots/r10/heart.webp) là hiệu ứng vẽ sau, không phải tay áo như [V23](shots/r9/detail.webp).
- [Hôn má](shots/r10/kiss.webp): 330/167 mẫu, hai bên khép mắt lúc tiếp xúc, không cắt camera trên 2 m. Chênh vị trí đầu và bàn tay giữa hai máy ở hai mẫu tiếp xúc không quá 3,2 mm khi ôm và 3,0 mm khi hôn theo tọa độ đã làm tròn.
- [Quay](shots/r10/turn.webp) và [chéo](shots/r10/diagonal.webp): `turn180` rồi `start` trên máy điều khiển, Z tới 9,317/9,099 m. Góc thẳng máy Anh chủ yếu thấy chính Anh, góc chéo thấy cả hai. `turnSmile` là cảnh riêng, đạt bài khớp `lanes/AN-anim/kinematics.test.mjs:356` nhưng không có trong menu hay `server/social-rules.ts:1`; không quy thành đã diễn qua mạng. [Thoát điểm chung](shots/r10/shared.webp), [nhảy](shots/r10/jump.webp), [tường](shots/r10/wall.webp) và đi/chạy hai bên trên cả hai vai đều đạt.

### Châu chung O5/M11

[21 mốc](r10/market.json), PID 41644/48640, 4 socket cho 2 lượt đầu và 2 lượt vào lại. Cả hai đi bằng cần, nhặt bằng chạm. [Châu 1 và 5 do Em nhặt, 2–4 do Anh](shots/r10/pickups.webp). [V24](shots/r10/west.webp): ở X/Z (−5,28; −7,28) thấy cả quả xanh và người. [Treo lần lượt Anh, Em, Anh, Em, Anh](shots/r10/mounts.webp). Có 29 khung châu đếm ở hai đầu. Bit treo của cả hai cây lần lượt 1, 3, 7, 15, 31, kiểm trên `mounts` chứ không chỉ nhãn.

[Tải lại](shots/r10/rejoin.webp): Anh giữa ván nhận gói đầu kết nối thứ hai `picked=31, hung=3`, hai máy hiện 2/5. Công Túa sau thắng nhận `31,31`. Kiểm bằng số kết nối và gói nhận, không suy từ callback đóng socket khi reload. [Mừng thắng và trao quà](shots/r10/reward.webp): mỗi bản làng nhận đúng một `market-starlight`, giữ một sao từ thư, không tự thắp sao Noel. Sau tải lại Công Túa chọn Trao quà, Anh nhận lời, hộp quà hiện trên cả hai máy.

### Kiểm lại và giới hạn

- Hành trình đầu dừng vì hai lần kéo cố định không đưa tường ảnh vào khung. `tests/e2e/round7.mjs` nay đo lại hướng sau từng kéo, không bỏ điều kiện chạm đúng ảnh. Chạy lại từ đầu, không ghép dữ liệu hai lượt.
- [Đối chứng góc xoay ban đầu](r10/orbit.json) trích nguyên cảnh `play` của lượt PID 61964/60360. Khi đứng sát và cả hai kéo cùng chiều ba lần 194 px, máy Anh còn nhìn từ sau và có bước camera 2,98 m trong 11 ms; không xảy ra trong cảnh ôm. Đề nghị CT kiểm giới hạn tránh bạn cùng chơi tại `src/character/camera.ts:109`. Bài chân dung cuối kéo ra ngoài mỗi bên, kiểm vị trí máy ảnh trước mặt, không chỉ FOV. Không kết luận đã sửa chuyển góc sát bạn.
- Lượt chợ đầu nghe sự kiện từ scene-ready nên không đủ để kết luận quà sau tải lại. Lượt cuối nghe từ boot-progress, đếm gói theo kết nối thay vì chờ close, đứng tránh vùng nhắc xem kỷ niệm và trao quà thật sau tải lại. Không có `pageerror` trong năm lượt chốt. Console có cảnh báo THREE.Clock, glGetProgramiv, shader X4000 (`f_porcelain`), một HEAD bị hủy ở lượt tải lạnh.
- `tests/e2e/harness.mjs` tách thư mục hai chữ số, `round8.mjs` ghi góc tóc, `round10.mjs` chụp chân dung, chơi chung và đo tải lạnh, `soak.mjs` chạy production. `check-r7.mjs`, `check-r8.mjs`, `check-r10.mjs` chấm trace và ghép ảnh. Đã chấm lại `--r9` trên dữ liệu cũ. Không thay gói: build đầu thiếu `sharp` tại worktree, dùng phiên bản 0.35.6 có sẵn của checkout chính qua hook Node, không sửa node_modules. Vite cảnh báo chunk index 979,87 kB vượt 900 kB. Release sau build lại vẫn `22a47d32b1f40a230b7f`.

~~~powershell
$env:NODE_PATH=(Resolve-Path '../../christmas-tree/node_modules').Path
$hook='import {registerHooks} from "node:module";import {pathToFileURL} from "node:url";registerHooks({resolve(id,ctx,next){return next(id,id==="sharp"||id.startsWith("@gltf-transform/")?{...ctx,parentURL:pathToFileURL(process.env.NODE_PATH+"/../package.json").href}:ctx)}})'
$loader='data:text/javascript,'+[uri]::EscapeDataString($hook)
$env:NODE_OPTIONS="--import=$loader"
$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
$env:QA_OPENSSL='C:/Program Files/Git/usr/bin/openssl.exe'
npm run build
node deploy/prepare.mjs
node tests/e2e/soak.mjs r10-walk
node tests/e2e/round7.mjs r10-journey
node tests/e2e/round7.mjs r10-focus
node tests/e2e/round7.mjs r10-market
node tests/e2e/round7.mjs r10-load
node tests/e2e/check-r7.mjs --r10 --pack
node tests/e2e/check-r7.mjs --r10
Get-ChildItem tests/e2e/*.mjs | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }
npm run typecheck
npm run check:dau
$files=git ls-files '*.test.mjs'
node --test $files
npx vite build
node deploy/prepare.mjs
$env:VERIFY_DIST='1'
node deploy/local.mjs
~~~

Đầu ra thực tế rút gọn, mã thoát 0 cho các bước chốt:

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
check-dau: 0 hits
ℹ tests 441
ℹ suites 0
ℹ pass 441
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13081.2611
✓ built in 2.22s
r10-walk RECORDED 15 min tier 1, active motion each minute console groups: 3
r10-journey RECORDED flight, journey 6/6, stayed, offline console groups: 6
r10-focus RECORDED play and pinch portraits, couple, controls console groups: 5
r10-market RECORDED shared baubles, two rejoins and gift exchange console groups: 5
r10-load RECORDED cold envelope and walk console groups: 3
40 online checkpoints, 2 browsers, 6 stars, offline OK
Sleigh invitation delivered
V20: upright on both screens at 13 checkpoints
V21: both roles, left/right, walk/sprint OK
V22: hug cuts >2m 0/0
3991 scene samples, 2 peers, contact bones and face assets OK
D8: night until reload, offline dawn at start and after 32s
O5/M11: 5 shared pickups, 5 alternating mounts, 2 rejoins, both rewarded
Cold: envelope 38529 ms, walk 50368 ms
Soak: 15 active minutes, 905394 ms
✓ built in 1.26s
sw 22a47d32b1f40a230b7f: index.html + 303 resources
MB (original): assets=2.902 characters=5.906 gift=1.385 icons=0.690 .=0.033 models=10.606 sound=0.940 textures=12.435 ui=1.228 wardrobe=4.691
312 files, 38 pairs | bytes: original=40814739 gzip=923945 br=858893 disk=42597577
OK / /index.html /sw.js 200 no-cache, release 22a47d32b1f40a230b7f
OK /assets/invitation-foKwQLe5.js immutable, br = gzip = identity (6121 bytes)
OK /gift/config.json private, no-cache: anonymous 403, invited 200 JSON
OK /models/cabin.glb glTF 2 (362824 bytes), WebP SHA-256, max-age=604800
OK missing GLB/WebP and internal URLs 404, /noel HTML 200 JSON 404
~~~

Có thể phát hành
