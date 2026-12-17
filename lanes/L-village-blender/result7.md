# L-village-blender, vòng 7, ngày 17/12/2026

## Done

Từ b395c6b trên lane/l-village-blender: 10.343.988 → 4.647.244 byte tài nguyên, giảm 55,07%. Cả thư mục public/models/village, gồm README, là 4.654.057 byte. Phòng nặng nhất khi chưa có cache là 08, 717.230 byte. Không đổi thư viện, không thay giao diện hay mã nguồn của lane khác.

- tools/blender/village/instances.py:18, :70 ghi lại dải tam giác theo vật liệu và ma trận khi chạy lại bố cục Blender. rooms.py:560 tách tủ riêng của từng nhà khỏi đồ dùng bếp. Không bake lại hình học nguồn.
- tools/blender/village/pack_village.mjs:58, :88, :161, :226, :270, :294 đóng gói từ GLB gốc. Meshopt, vị trí signed short bước 1 mm trong nhà, 2,5 mm ngoài trời, normal octahedral cho mặt cong, UV2 và màu đỉnh. Mặt phẳng nội thất có thể dùng pháp tuyến mặt của Three. Giữ cửa, collider, ảnh, điểm lửa. Mỗi phòng tham chiếu đúng phần cần dùng trong một buffer Meshopt tương đối heirlooms.bin (221.372 byte): cây, sách, cốc ở bàn cacao và bếp, vòng lá, tất và dây trang trí trên lò. Đây là chia sẻ trên đường truyền, không khẳng định dùng chung VRAM giữa nhiều GLTFLoader.parse. Tám ghế dài 08 dùng EXT_mesh_gpu_instancing. M gộp các cửa sổ, trụ và đèn ngoài trời theo ma trận con.
- tools/blender/village/web_textures.py:7 dùng lại tranh gốc astra-local đã duyệt của L3–L6, không sinh lại ảnh khác làm lệch so sánh. Lightmap Cycles từ 2048 xuống WebP 1024, giữ atlas vải 1024. Tách ô kính 06/08 ra 288/304. 02 có atlas gáy sách riêng. Các WebP dùng chung ngoài GLB: alpine 82.004, alpine_normal 12.720, response 176, light 28.582, textiles 104.706 byte.
- **Giới hạn quyền:** M sở hữu src/village, O sở hữu public/sw.js và server. [MO-prefetch.patch](MO-prefetch.patch) là phần tích hợp đã chạy trên bản sao riêng, chưa áp vào cây nguồn. Theo coord.md, không sửa trực tiếp các tệp này. Bản build mặc định vẫn tải model theo phím E và worker vẫn có thể làm nóng toàn thư mục. Cần ghép patch trước khi coi tải theo khoảng cách đã phát hành.

## Evidence

### Byte thực và tam giác

GLB cũ độc lập. Cột lạnh tính cả file ngoài; không cộng cột này vì các URI lặp. Số tam giác và draw của GLB hiển thị, không tính collider ẩn hoặc phần tử runtime. Phòng dùng cùng một bộ ở tier 0/1/2; ngoài trời là số trước khi gộp, không phải số draw khi chơi.

| Tệp | Trước | Sau | Lạnh | Tam giác | Draw |
|---|---:|---:|---:|---:|---:|
| church.glb | 613448 | 193508 | 316990 | 24128 | 52 |
| houses.glb | 1475652 | 889068 | 1012550 | 66870 | 348 |
| interior_01.glb | 793412 | 225500 | 551578 | 40134 | 29 |
| interior_02.glb | 821576 | 406832 | 628204 | 41520 | 20 |
| interior_03.glb | 715364 | 245776 | 571854 | 34750 | 22 |
| interior_04.glb | 934568 | 343784 | 669862 | 50536 | 28 |
| interior_05.glb | 837208 | 291264 | 617342 | 42373 | 22 |
| interior_06.glb | 700440 | 268332 | 594410 | 36346 | 24 |
| interior_07.glb | 818336 | 242740 | 568818 | 42604 | 29 |
| interior_08.glb | 921200 | 391152 | 717230 | 47012 | 20 |
| market.glb | 698640 | 325708 | 449190 | 28704 | 23 |
| plaza.glb | 1014144 | 374020 | 468920 | 16476 | 2 |

Bài kiểm src/village/doors.test.mjs đo trên 4.904 tư thế mỗi tier sau khi gộp ngoài trời:

~~~text
GLB tier=0 poses=4904 calls=28 triangles=113999 colliders=331
GLB tier=1 poses=4904 calls=35 triangles=197749 colliders=338
GLB tier=2 poses=4904 calls=39 triangles=313759 colliders=338
~~~

### Đã mở và đối chiếu

Xem contact sheet 93 ảnh ở lanes/review. Mở riêng [L6](../review/r28-l6-u6-d7.jpg), [L5](../review/r11-l5-rooms.jpg), [M8](../review/r26-m8-village.jpg) và [chạm cửa](../review/r16-door-chip-667.jpg). Đối chiếu ánh đèn lò, gờ kệ, độ rõ gáy sách, kính nhà thờ và vị trí cửa.

Ảnh mới là **Cycles từ GLB giải nén**, không phải screenshot game. Mỗi cặp 667 × 375, trái trước, phải sau, giữ máy, sáng, số mẫu và góc. Mở cả 8 bảng rồi sửa lỗi tủ bếp 05 chuyển từ xanh sang đỏ do dùng chung màu của 01, giữ cầu thang theo nhà, xem lại 8 bảng và [ngoại thất](renders/r7/exteriors.webp). Từng bảng phòng có toàn cảnh và góc cận. Chênh lệch RGB tuyệt đối trung bình từ 3,27 đến 7,25 trên 255 theo từng cặp PNG trước khi ghép. Không phải ảnh trùng pixel: thay đổi nhỏ ở phản xạ, màu AO, các nhánh cây và lửa do dùng chung mẫu. Chưa thấy mất chi tiết chính ở kích thước này.

| Bảng | Điểm đã soi |
|---|---|
| [01](renders/r7/01.webp) | Phòng khách và đèn lục giác, hai hộp quà, tất trên lò |
| [02](renders/r7/02.webp) | Hiệu sách và ria mèo trên chăn Fair Isle |
| [03](renders/r7/03.webp) | Xưởng ngựa gỗ và mũi khâu ở chân gấu |
| [04](renders/r7/04.webp) | Tiệm bánh và vòi ấm ngọc, tách gắn sao |
| [05](renders/r7/05.webp) | Bếp bánh và sách, tất dưới cửa sổ tuyết |
| [06](renders/r7/06.webp) | Gác mái và hộp nhạc, chìa lên dây |
| [07](renders/r7/07.webp) | Phòng đôi và hai chú chim cạnh nến |
| [08](renders/r7/08.webp) | Gian chính, kính hoa hồng và nốt nhạc trên sách mở |

### Đo 3G có giới hạn tốc độ

[entry7.mjs](entry7.mjs) nạp modules cửa thật, phím E, GLTFLoader và Meshopt thật từ tệp public. Node ReadableStream chia sẻ hàng đợi 200.000 byte/s giữa các GET, trễ 150 ms mỗi yêu cầu, cache trống, tier 1. Mỗi trường hợp một tiến trình riêng, đo đồng hồ đến world:enter, kiểm spawn_in và không rơi về handmade. Đường direct chạy cây nguồn. Đường idle chạy bản sao có patch, đặt tại 14,99 m, vận tốc hướng tới cửa, gọi callback rảnh rồi chờ 3,2 giây trước E ở 1,35 m. DOM, GPU và createImageBitmap mô phỏng, không tính ảnh kỷ niệm, không phải phép đo modem hay Chrome DevTools. Không chạy trình duyệt/dev server theo coord.md.

~~~text
house_01 direct [ 'interior_01.glb', 'heirlooms.bin', 'textiles.webp' ] 551578 bytes 3397 ms E->enter 3397 ms total
house_01 idle [ 'interior_01.glb', 'heirlooms.bin', 'textiles.webp' ] 551578 bytes 713 ms E->enter 3945 ms total
house_08 direct [ 'interior_08.glb', 'heirlooms.bin', 'textiles.webp' ] 717230 bytes 4315 ms E->enter 4316 ms total
house_08 idle [ 'interior_08.glb', 'heirlooms.bin', 'textiles.webp' ] 717230 bytes 1047 ms E->enter 4276 ms total
~~~

Lúc đầu chọn theo khoảng cách đơn thuần, 02 gần hơn 01, 07 gần hơn 08 nên tải thừa. Bản vá ưu tiên hướng vận tốc trong vùng chồng, hủy lịch chưa chạy, tái dùng tác vụ chờ, thải model không nhận, không gắn cửa hay ảnh trước khi bấm. Worker bỏ qua phòng và phụ thuộc phòng khi warm đại trà, vẫn giữ cache sau yêu cầu thực. Lượt thử cùng lúc với Blender bị timeout, đo lại tuần tự khi đã dừng render. Hạn 4.800 ms từ khi bấm và phương án dự phòng vẫn giữ; mạng chậm hơn có thể vượt hạn.

### Kiểm tra và tái lập

[README](../../public/models/village/README.md) có lệnh dựng và giải mã. Đã chạy Blender 5.1.2 headless, glTF Transform CLI 4.5.1 copy và validate bản giải nén từ public: 12/12 không lỗi, 8 phòng không warning. Bốn ngoại thất có 45 cảnh báo MESH_PRIMITIVE_GENERATED_TANGENT_SPACE do normal map. verify.py -- --measure đạt cả bốn. Đã so 18/18 tài nguyên giữa staging, public và dist trùng byte. Vite vẫn cảnh báo JS > 900 kB, không sửa chunk của lane khác. Delta tài nguyên là -5.696.744 byte, không cộng ảnh minh chứng ngoài public. Không có so sánh build JS nền.

~~~powershell
node --test tools/blender/village/rooms.test.mjs
$env:NODE_PATH="$env:LOCALAPPDATA/npm-cache/_npx/425967af1abfabd4/node_modules"
node --test --test-concurrency=3
npm run typecheck
npx vite build
git apply --check lanes/L-village-blender/MO-prefetch.patch
~~~

NODE_PATH chỉ cho phiên kiểm để tools/vrm dùng sharp và glTF Transform trong cache hiện có. Không sửa manifest hay node_modules. Đuôi log lần cuối, exit 0:

~~~text
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1496.6706
ℹ tests 314
ℹ suites 0
ℹ pass 314
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 15834.7757

> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
dist/assets/index-HJ4wa5Kg.js                   912.99 kB │ gzip: 347.72 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 673ms
~~~

Bản sao riêng lấy từ git archive b395c6b, thêm lanes/T-char-face/acting.ts và lanes/PF-perf/updates.ts mà hai import hiện có cần. Lệnh tái lập từ gốc sau khi thay $copy bằng thư mục mới rỗng bên dưới assets-src. Đã kiểm git apply --check trên nguồn và git apply --reverse --check trên bản sao sau sửa, TypeScript bản sao exit 0. Các tệp test tạm của bản sao đã đổi hậu tố để không chạy lẫn trong bộ chính.

~~~powershell
git archive --format=tar -o "$copy/source.tar" b395c6b src server tsconfig.json package.json vite.config.ts index.html public/sw.js lanes/T-char-face/acting.ts lanes/PF-perf/updates.ts
tar -xf "$copy/source.tar" -C $copy
git apply --directory="$copy" lanes/L-village-blender/MO-prefetch.patch
node node_modules/typescript/bin/tsc --noEmit -p $copy
node --test "$copy/src/village/doors.test.mjs" "$copy/server/sw.test.mjs"
foreach ($room in '01','08') {
  node lanes/L-village-blender/entry7.mjs . $room direct
  node lanes/L-village-blender/entry7.mjs $copy $room idle
}
~~~

~~~text
✔ GLB: spawn, exit, UV2, fireplace and mounted prints (110.5478ms)
✔ nearest door only: schedule at 15 m, cancel on leaving, consume warmed GLB (13.2137ms)
ℹ tests 25
ℹ suites 0
ℹ pass 25
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5249.2556
~~~

## Not verified / risks

Chưa đo GPU, FPS, ảnh sau bloom, cache HTTP, chuyển rất nhanh giữa các cửa, hay thiết bị thật. Chia mesh tăng lượt vẽ gốc trong nhà (20–29 thay vì 6–7). GLB phòng 03 có 34.750 tam giác theo index Three; khi import, Blender đếm 34.726, không dùng số Blender để hạ ngân sách. Phải triển khai cả các sidecar tương đối và làm mới cache phiên bản đồng bộ.

## Requests to coordinator

Ghép bản vá M/O và kiểm lần đầu trên điện thoại. Từ gốc repo: `git apply --check lanes/L-village-blender/MO-prefetch.patch` rồi `git apply lanes/L-village-blender/MO-prefetch.patch`. Nếu đầu nhánh M/O đã thay đổi, đối chiếu năm hunk theo tệp. Sau ghép cần kiểm build đã stamp SW và xác nhận tab Network không lấy interior trước vùng 15 m.
