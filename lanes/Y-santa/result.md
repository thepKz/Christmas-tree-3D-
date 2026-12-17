# Lane Y-santa result

## Done

- Chọn A, dựng mới bằng Blender 5.1.2. Không dùng model tải ngoài. `tools/blender/santa/tailor.py:5` dựng mắt nhiều lớp, kính tròn, má hồng, râu theo lọn, mũ rủ, áo nhung, bốt và túi. `tools/blender/santa/team.py:32` dựng sừng phân nhánh, mõm, móng chẻ, dây đai và chuông. `tools/blender/santa/carriage.py:34` dựng ván cong, ray cuộn, phù điêu sao, đèn và chín hộp thắt nơ.
- `tools/blender/santa/motion.py:7`, `tools/blender/santa/build.py:14`: rig Santa 21 xương với Idle, Wave, Laugh, Give_Gift, Walk và Ride; tuần lộc 16 xương với Idle, Graze, Head_Shake, Trot và Fly. GLB theo mét, +Y lên, +Z trước. Các mesh dùng chung `public/models/santa/noel.webp` qua shader chứ không nhúng ảnh nhiều lần vào GLB.
- `src/santa/index.ts:45` xuất `createSanta(ctx)`. Xe gần lối vào chợ tại X = -15.85, Z = 9.94; Santa ở khoảng X = -14.59, Z = 9.13. Lại gần dưới 2,75 m để Santa quay về phía người chơi, vẫy tay, cười ba nhịp và đưa quà. Quà đi từ găng Santa sang tay trái người chơi, có dự phòng theo vị trí và hướng nếu không tìm thấy xương. Tia sáng và sự kiện âm thanh phát tại đoạn trao. Lùi khỏi 3,8 m để có thể gặp lại.
- `src/santa/formation.ts:30` dùng một InstancedMesh, mỗi con một hàng ma trận xương, dây kéo bám theo đai. `src/santa/finish.ts:4` dùng màu tuyến tính, atlas sRGB, ánh viền và điểm sáng HDR, chỉ một mũi đỏ. Dùng `ctx.uniforms` cho thời gian, reveal và gió.
- `src/santa/route.ts:9` lấy hướng và bán kính trăng từ sky. `story:phase` vào finale tự kích hoạt; lane N có thể gọi `santaFly()` từ `src/santa/index.ts:11`. Khi đang bay, gọi thêm không khởi động lại. Xe rời chợ, vòng cây, qua tâm trăng ở giây 13,7 rồi trở về vị trí cũ sau 18 giây. Tháo collider khi bay và khôi phục khi đỗ.

## Evidence

`python tools/blender/santa/sources.py` gọi `node tools/gen-image.mjs` cho ba ảnh astra-local với `opaque 1024x1024`. Đã xem đủ ba ảnh trên `assets-src/Y-santa/review.png` trước khi ghép bằng `python tools/blender/santa/atlas.py`. WebP 1024 x 1024, 353.442 byte; PNG nguồn nằm trong thư mục gitignored. Log thật:

```text
saved assets-src\Y-santa\fleece.png 3035570 bytes
saved assets-src\Y-santa\inlay.png 3360524 bytes
saved assets-src\Y-santa\velvet.png 3387313 bytes
```

```powershell
$bl='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
& $bl -b -t 5 --factory-startup --python-exit-code 1 -P tools/blender/santa/build.py
& $bl -b -t 5 --factory-startup --python-exit-code 1 -P tools/blender/santa/studio.py
```

```text
FORM santa 9920 verts 19340 triangles
FORM santa_lod1 5228 verts 10000 triangles
FORM deer 3773 verts 7142 triangles
FORM deer_lod1 2377 verts 4350 triangles
FORM sleigh 4860 verts 9156 triangles
FORM sleigh_lod1 3466 verts 6368 triangles
FORM present 164 verts 300 triangles
```

Đã xem bản nháp, sửa ván xe đen do mặt bịt không đồng phẳng, chỉnh nụ cười, mắt và ánh sáng, rồi render lại GLB trong Cycles: [trước](renders/front.jpg), [3/4](renders/three-quarter.jpg), [cận mặt](renders/close.jpg), [nghiêng](renders/side.jpg), [sau](renders/back.jpg), [tuần lộc](renders/deer.jpg), [xe](renders/coach.jpg), [vẫy](renders/wave.jpg), [trao](renders/give.jpg).

Kiểm tra ngoài trình duyệt trên RTX 3060 bằng ANGLE OpenGL ES 3.0: `node assets-src/Y-santa/capture.mjs` và `python -X utf8 assets-src/Y-santa/angle.py` là hai helper kiểm tra cục bộ, gitignored. Đọc lưới, ma trận, animation, thuộc tính và uniforms từ module Three.js đang chạy trong Node, biên dịch shader với khai báo GLES tương ứng rồi vẽ vào pbuffer. Đã phát hiện, sửa đai và đốm lông bị kéo theo móng khi bay, tách đội hình cho rõ bốn con và kiểm lại. [Sáu khung](renders/angle-frames.jpg), [cả đoàn](renders/angle-team2.jpg), [chào](renders/angle-welcome.jpg), [quà](renders/angle-handoff.jpg), [ngang trăng](renders/angle-crossing.jpg). Đây là ảnh module riêng, nền trơn và đĩa trăng tham chiếu, không phải ảnh cả game trong trình duyệt.

`node --test src/santa/santa.test.mjs` (exit 0): parse GLB thật, thay phần tải file và ảnh bằng đọc đĩa/texture giả. Kiểm clip có biến đổi, trọng số, vị trí móng, va chạm với layout chợ, chuyển quà theo tay, chống phát lặp, tâm trăng, quay về và dispose. Ban đầu test giới hạn móng 10 cm bỏ sót viền lông lên tới 13 cm; đo lại tám chân trên hai LOD và sửa mốc kiểm. Kết quả cuối:

```text
✔ tier 0: village, handoff, moon and teardown (155.8511ms)
✔ tier 1: village, handoff, moon and teardown (98.17ms)
✔ tier 2: village, handoff, moon and teardown (91.3261ms)
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 715.5269
```

Đếm hình học thực trong `src/santa/santa.test.mjs:17`, gồm bốn bản tuần lộc, quà khi hiện và bóng chân. Mỗi ô trạng thái là **draw calls / tam giác** nếu tất cả trong khung, không tính postprocessing. Dây và hạt có lượt vẽ riêng, không có tam giác.

| Tier | Santa | Mỗi tuần lộc | Xe | Đỗ | Trao quà | Bay | Byte tải gồm atlas |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 10000 | 4350 | 6368 | 5 / 33780 | 7 / 34080 | 5 / 33768 | 1689198 |
| 1 | 19340 | 4350 | 6368 | 5 / 43120 | 7 / 43420 | 5 / 43108 | 2103270 |
| 2 | 19340 | 7142 | 9156 | 5 / 57076 | 7 / 57376 | 5 / 57064 | 2371066 |

`npm run typecheck` (exit 0, sau xử lý kiểu nullable của `boneMatrices`):

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` (exit 0):

```text
dist/assets/GLTFLoader-LuQok_bL.js             50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js  147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-D1V4gWZ7.js                 619.56 kB │ gzip: 240.81 kB

✓ built in 445ms
```

Build mặc định chưa gọi factory nên JS không đổi. Tổng file public thêm 3.682.802 byte cho mọi LOD. Để đo khi tích hợp, chạy hai lần Vite `build({build:{write:false,copyPublicDir:false}})` qua `node --input-type=module`; lần hai dùng plugin `transform` trong bộ nhớ import `createSanta` và chèn vào mảng factories sau `createCharacter` (không ghi main). Cộng `Buffer.byteLength` và `gzipSync` từng chunk JS, kiểm tra output có `src/santa/index.ts`:

```text
all js [bytes,gzip] baseline [ 1613797, 494614 ] with santa [ 1626542, 498897 ] delta [ 12745, 4283 ]
```

## Not verified / risks

- Quy tắc 9 không cho lane mở trình duyệt/dev server. Chưa xác nhận toàn cảnh, cắt khung trăng dưới camera thật, tư thế hai avatar thật, âm thanh nghe được, bloom hoặc 60 fps trên điện thoại. Ảnh ANGLE không chạy WebGLRenderer/postprocessing của toàn trang.
- `Laugh` diễn bằng chuyển động vai, hàm, mắt và râu, không kèm giọng thu. Rig NPC gọn, không có toàn bộ ngón tay, shape key, outline và bản đồ SDF mặt của cặp nhân vật chính. Blender báo cảnh báo deprecation `use_nodes` cho phiên bản 6.0, không chặn bản 5.1.2.

## Requests to coordinator

1. Thêm `import { createSanta } from './santa'` vào `src/main.ts` và đăng ký sau `createCharacter`. Lane Y không sửa main hoặc core. Chụp màn hình tích hợp tại chợ và finale trên desktop/portrait; thử đi đến, ra xa, chuyển nhân vật, replay.
2. `src/sound/performance.ts:61` chưa có nhánh `santa`. Module gửi `sound:sfx` tên `santa` đúng hợp đồng và thêm `sparkle` để dùng tiếng chuông có sẵn. Khi có bell riêng, thống nhất bỏ tiếng dự phòng để tránh chồng âm.
3. Đối chiếu `src/props/midnight.ts:83` với lane N để tránh hai đoàn xe cùng lúc; `santaFly()` không cần gọi lại nếu đã vào finale.
