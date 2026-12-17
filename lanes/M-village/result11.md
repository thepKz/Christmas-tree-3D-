# M-village vòng 11 | V24 và giỏ châu chung

[Trước](shots/round11/before.webp) / [Sau](shots/round11/after.webp) ở 667×375. Điểm cũ đặt châu vào hang đá. Ở điểm mới, từ cả hai hướng đều nhìn được người và châu. **Đổi mốc thứ tư của bài E2E khi tích hợp** (cuối báo cáo).

## Done

- `src/village/baubles.ts:7`: chuyển điểm thứ tư từ X/Z (−8,70; −3,40) sang (−5,35; −7,25). Giữ bit 3, bán kính nhặt 1,65 m và bốn điểm còn lại. Không di chuyển hang đá, đèn hoặc camera.
- `src/village/marketLights.ts:116` và `:140`: khi đi thẳng, chỉ dời điểm vẫn để lưng người che châu. Cho châu chưa nhặt dịch êm sang bên vuông góc với hướng nhìn tới người. Giữ bên cũ sát trục, giảm dần độ dịch từ 2,2 đến 3,5 m. Dùng uTime chung. Tâm tương tác, chỉ đường, gói mạng và vị trí trên cây không đổi.
- `src/village/baubles.ts:52`: nối tiếp hợp đồng net:send, net:event và net:partner đã có từ M10. Cập nhật prompt ngay khi nhận snapshot O5 hợp lệ, kể cả khi đối phương vừa lấy đúng quả đang đứng cạnh hoặc treo quả cuối. Không gửi ngược, không phát thưởng lần hai. Không sửa net, social, server hay thêm phụ thuộc.

## Evidence

### Ảnh đã mở

- Đã mở [lỗi V24](../V-qa/shots/r9/obstruction.webp), [lượt nhặt](../V-qa/shots/r9/collect.webp), [lượt treo](../V-qa/shots/r9/baubles.webp) và đối chiếu [trace](../V-qa/r9/market.json). Ảnh gốc có nút Nhặt châu nhưng tuyết và đèn che phần lớn người. Xem 116 ảnh review theo ba bảng thu nhỏ; mở riêng [trục làng](../review/r9-m-village-667.webp), [dân làng](../review/r19-m7-villagers.jpg), [quảng trường](../review/r26-m8-village.jpg), [nhân vật](../review/r37-k13-plaza.jpg).
- Sáu ảnh WebP bàn giao đã mở lại, mỗi ô nguyên 667×375. [Trước](shots/round11/before.webp) và [sau](shots/round11/after.webp): đi về nam, chân lần lượt ở (−8,68; −3,52) và (−5,33; −7,37), cùng lệch tâm (+0,02; −0,12) và yaw −1,33 rad ước theo ảnh QA. [Chiều ngược](shots/round11/reverse.webp) trái cũ, phải mới. Mép đá không còn trùm lên áo; châu xanh tách khỏi tay.
- [Nhìn thẳng từ sau lưng](shots/round11/follow.webp): trái cũ, phải mới, trên đi nam, dưới đi bắc. Trước sửa mất hẳn quả ở cả hai chiều. [Đến gần](shots/round11/approach.webp): trên cách 2,16 m, dưới nhìn ngang cách 1,22 m. [Chạm nhặt](shots/round11/touch.webp): trái trước, phải sau click, các hàng lần lượt tier 1 đi nam, tier 2 đi bắc, tier 0 đi nam.

Bộ chụp tạm kế thừa M10 trong `assets-src/village` (gitignored). Three WebGLRenderer qua ANGLE EGL GLES3, RTX 3060, MSAA 4×. Dùng createVillage, path của props, GLB her ở idle, follow của K và prompt DOM mô phỏng. Bản trước đọc baubles.ts và marketLights.ts tại `9ad501a` bằng git show trong RAM. Bốn lượt riêng đều `client: 0` sau khi chạy gộp vượt giờ REPL.

```text
python -X utf8 assets-src/village/m11gl.py 1 before
python -X utf8 assets-src/village/m11gl.py 1 final
python -X utf8 assets-src/village/m11gl.py 0 low
python -X utf8 assets-src/village/m11gl.py 2 high north
final-south-trace [ -5.33, 0, -7.37 ] [ '-1.89', '1.51', '-8.21' ] Nhặt châu 1
final-north-trace [ -5.33, 0, -7.13 ] [ '-1.89', '1.51', '-7.97' ] Nhặt châu 1
sent { action: 'baubles', picked: 15, hung: 0 }
final-tap [ -5.35, 0, -8.47 ] [ '-5.35', '1.51', '-11.98' ] hidden 0
client: 0
```

### Hồi quy và mạng

- `src/village/doors.test.mjs:636`: 5 điểm × 2 chiều × 4 hướng máy × 4 khoảng cách × 3 tier = 480 tư thế sau khi camera ổn định. 1.440 tia tới đầu, thân, châu qua hình học path. Trong tầm nhặt kiểm camera đủ 3,55 m; ngoài tầm cho phép follow tự thu khi vướng đèn. Hang đá GLB 13.114 tam giác chỉ được dùng ở tier 2, dưới đó kiểm bản dựng dự phòng. Tách tâm châu với trục người theo ngang >42 px, không phải khoảng cách giữa hai đường viền. Đo thêm bằng registerHooks trong RAM: `poses: 480, minGap: 46.30800005709682, maxShift: 0.8143999999999996` (px và m).
- Đối chứng: điểm cũ cho `spot 4 zOffset=-2.16 yaw=0 blocked by Hang đá`, còn chỉ đổi tọa độ cho `behind player: spot 1 zOffset=-2.16 yaw=0 gap=0.12351733405637333`. Test `:692` cũng bắt nút cũ chưa ẩn trước frame sau. Lệnh `node --test --test-name-pattern="M1[01]" src/village/doors.test.mjs` đạt 5/5, gồm năm lượt nhặt và treo, một phần thưởng, gói trùng và đảo thứ tự.
- Chạy hai client Node qua WebSocket loopback thật, không dùng browser/dev server. Dùng registerHooks nạp chỉ đọc `src/net/index.ts`, `src/net/sync.ts`, `server/room.mjs` từ O5 `0274ba4` (đã có trên integrate, không merge vào lane). DOM và boot trình duyệt mô phỏng. Hai bên nhặt đồng thời, treo một quả, một bên kết nối lại, nhận đúng 3/1 theo bitmask, chia nhau nhặt ba quả còn lại và luân phiên treo. Kiểm đúng một `market-starlight` mỗi máy.

```text
node assets-src/village/m11-room.mjs
both picked=3 hung=1 paired=true
rejoin picked=3 hung=1
both picked=31 hung=31; gifts 1 1 received 12 snapshots
room exit=0
```

### Ngân sách và bản dựng

Không thêm mesh, shader, texture hay lượt vẽ. Không cần astra-local vì lỗi là che khuất hình học. Test ngân sách chạy lại khi đi bộ: `node --input-type=module --test-name-pattern='village budgets' -` với registerHooks đổi riêng player:null trong fixture ngân sách thành active tại (0,0,7), giữ nguyên giới hạn và phép đếm. 2/2 đạt. Dưới đây là cực đại độc lập; test M10 tính riêng châu / cây / một hộp / hai hộp.

```text
M10 tier=0 calls=1 tris=1220/3932/4184/4436
M10 tier=1 calls=1 tris=2750/6442/6790/7138
M10 tier=2 calls=1 tris=5400/11044/11520/11996
GLB tier=0 poses=4904 calls=29 triangles=113999 colliders=332
GLB tier=1 poses=4904 calls=36 triangles=197789 colliders=339
GLB tier=2 poses=4904 calls=40 triangles=322299 colliders=339
fallback tier=0 poses=4904 calls=24 triangles=81942 colliders=318
fallback tier=1 poses=4904 calls=31 triangles=106018 colliders=325
fallback tier=2 poses=4904 calls=33 triangles=139744 colliders=325
```

Nền `npx.cmd vite build --outDir assets-src/village/m11-base`. Tổng 29 JS: 2.142.839 → 2.143.335 byte (+496); gzip từng tệp bằng node:zlib 700.829 → 701.050 (+221). Ba CSS không đổi. Cảnh báo chunk >900 kB ở cả hai bản. Test dùng stripTypeScriptTypes có cảnh báo experimental của Node. `git diff --check` sạch.

```text
npm.cmd run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit=0

node --test
ℹ tests 426
ℹ suites 0
ℹ pass 426
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12734.1416
node --test exit=0

npx.cmd vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BsxiFvJh.js                   976.00 kB │ gzip: 371.95 kB
✓ built in 727ms
build exit=0
```

## Not verified / risks

Đây là ảnh khung 3D cục bộ, không phải ảnh ứng dụng đầy đủ. Không có HUD thật, avatar thứ hai, cây lớn, Santa, trời và hậu kỳ chung; cầu GL không hỗ trợ EXT_color_buffer_float. Chưa kiểm chuyển động liên tục ở mọi góc, thiết bị thật, FPS hoặc Trao quà Q9 qua trình duyệt. Các script tạm chụp và kiểm socket không nằm trong bản phát hành.

## Requests to coordinator

`tests/e2e/round9.mjs:32` ngoài quyền M vẫn đi tới hang đá cũ, cách mục tiêu mới hơn 5 m, nên sẽ chờ nhầm prompt. Sau điểm 3, đổi tuyến điểm 4 thành `west -5.35, south -7.25`; điểm 5 đi `east -3.45, south 8.6, west -4.9` để tránh người tuyết. Đã thử các mốc này với locomotion trong fixture M10 qua registerHooks, nhặt và treo đủ. Đề nghị V/CT chạy lại bài E2E trên bản tích hợp tại 667×375 cùng `node lanes/O-net/room5.mjs`; không thay đường đi hoặc ngưỡng của QA trong nhánh M.
