# Lane M-village, vòng 4

## Done

- `src/village/index.ts:19` và `src/village/doors.ts:11`: chỉ ba cửa trên vành quảng trường, không mở các bản sao cùng mẫu ở phố xa. Mặt vòm theo trục +Z của GLB, cửa chữ nhật cho nhà dự phòng. Một lượt vẽ chung. Điểm thử X/Z cách mặt cửa 1,35 m: 01 (6,14; 17,83), 04 (18,07; -6,22), 07 (-5,90; -17,12).
- `src/village/doors.ts:67`, `src/village/doors.css:1`: E hoặc chạm nút khi cách cửa tối đa 1,5 m. Không chiếm E ở xa (K dùng để xoay). Mờ 0,4 s mỗi chiều, vòng chờ khi tải, giảm chuyển động khi có yêu cầu. Chỉ tải chunk phòng và GLB khi mở cửa. Cache theo nhà. Thay nội dung mảng va chạm tại chỗ vì K giữ tham chiếu World, rồi trả lại các collider và hàm địa hình ban đầu. Trở về trước đúng nhà khi ra cửa, vượt biên, mất tọa độ hoặc không mở được phòng. Hủy khi về story; tải xong muộn không tự vào nhà.
- `src/village/rooms.ts:30`: đọc spawn_in, exit_door, các hộp col_* ở tọa độ thế giới, ẩn mesh va chạm. Xoay phòng theo góc vuông gần nhất để giữ đúng hộp trục X/Z. Giữ room_gi.emissiveMap ở TEXCOORD_1, không cộng bake hai lần. Hạn 4,8 s tính cả HEAD; thiếu GLB, hết hạn hoặc không có mốc hợp lệ dùng `src/village/cottage.ts:25`. Mốc an toàn 7 giây trong vòng cập nhật nếu chunk chưa sẵn sàng.
- `src/village/roomLight.ts:5`: ảnh từ memories hoặc poster video, cắt giữa đúng tỉ lệ khung, mỗi nhà một cặp khác nhau khi đủ ảnh. Chụp cảnh cây một lần mỗi lượt vào, chiếu sau cửa sổ thay vì vẽ cả làng mỗi khung. Bóng chân đồ đạc, lửa và tàn lửa theo uTime, đèn ấm, phát `sound:sfx` với `{name:'fire'}`.
- `src/village/doors.test.mjs:1`: kiểm 3 tier, chuyển qua lại, cache, key repeat, click, lối thoát bằng locomotion, tọa độ lỗi, hủy, lỗi chụp, HEAD treo, GLB và UV2.

## Evidence

**Đã mở ảnh review:** 12 ảnh trong `lanes/review/`, gồm cả issue-typo-intro, bốn ảnh r1, hai ảnh r2, r3-intro, r3-village, r3-village-blender, r3-walk-back và r3-walk-front. Đối chiếu vòm cửa, khoảng cách người chơi, đồ gỗ và màu hổ phách. Trong lượt kiểm đầu, 07 bị chọn trúng bản sao ở phố nam; đã giới hạn chọn trên vành quảng trường, đo lại và chụp lại.

**Ảnh đã xem và lưu** (1280 × 800, từ bộ đệm Three.js, không vẽ đè HUD):

| Nhà | Trước cửa | Bên trong | Sau khi thoát |
| --- | --- | --- | --- |
| 01 | [Hiên](renders/porch01.jpg) | [Phòng khách](renders/inside01.jpg) | [Quảng trường](renders/out01.jpg) |
| 04 | [Hiên](renders/porch04.jpg) | [Tiệm bánh](renders/inside04.jpg) | [Quảng trường](renders/out04.jpg) |
| 07 | [Hiên](renders/porch07.jpg) | [Nhà mình](renders/inside07.jpg) | [Quảng trường](renders/out07.jpg) |

Cận cảnh [cây qua kính](renders/glass07.jpg), [ảnh trong khung](renders/photo01.jpg). Ép trả 404: [nhà 01](renders/fallback-inside01.jpg), [quầy bánh 04](renders/pastry.jpg), [nhà 07](renders/fallback-inside07.jpg). Đã xem thêm cửa sổ và khung ảnh cả ba nhà; ảnh 04 có đèn bàn che một góc từ góc máy sát tường.

**Cách đo:** tuân thủ coord.md, không mở browser hay dev server. Dùng Node 24.18, Three.js WebGLRenderer thật với cầu nối GLES3 ANGLE cục bộ tạm trong RAM (Koffi, EGL pbuffer trên RTX 3060), GLTFLoader + Meshopt, Pillow giải mã ảnh, mô phỏng DOM và fetch từ đĩa. Đi theo chuỗi createVillage → click → cập nhật fade → vào → dịch đến gần exit_door → click → ra; thay camera để soi, AgX, cây và dây đèn từ module gốc. Đọc pixel RGBA, đảo trục Y và nén JPEG. Các ảnh dự phòng chỉ tải module làng. Không dùng ảnh Blender thay ảnh runtime. Không thêm phụ thuộc dự án.

Đọc ba tệp từ `../L-village-blender/public/models/village` của L tại `be0bb63bea768bbbf87b38d40326bb7c0b1a8bcf`, không chép GLB vào M. SHA-256:

```text
01 4393f37163f61c452eb34471bbedf01d114518dd4198228f3459f9ac6bd7a521
04 93832b88fc1e0b5b7d80b11915fbed36cc564a099d626bd378af0f9e4b0802f7
07 c834d5294965c5ea19ee82c6979c2d8bab7f7496ac53d628506a5e7745c8a1ec
```

**Chi phí phòng** theo renderer.info.render, tier 2, tại góc ảnh bên trong; sau 8 khung làm nóng đo tổng 60 lần update + render giữa hai gl.finish(), chia 60. Không phải GPU timer riêng hay FPS của cả ứng dụng.

```text
inside01 { frame: 3, calls: 10, triangles: 34624, points: 0, lines: 0 } 0
60frames 01 0.362 0
inside04 { frame: 78, calls: 8, triangles: 44702, points: 0, lines: 0 } 0
60frames 04 0.726 0
inside07 { frame: 153, calls: 11, triangles: 35428, points: 0, lines: 0 } 0
60frames 07 0.503 0
```

Đơn vị 60frames là ms/khung. Số cuối là gl.getError() = 0. 13 / 14 / 13 collider, 2 ảnh mỗi nhà. Tổng trước frustum culling bằng traverseVisible: mỗi mesh một lượt, (index.count hoặc position.count) / 3, nhân count với InstancedMesh. Cảnh ngoài là hai cực đại riêng, quét 3.854 vị trí/tier bằng bài đo của `result.md` với hook CSS và DOM giả. Phòng đã tính cả tranh, bóng, lửa và lớp xa. Không cộng hai thế giới trong khung hình ổn định.

| Tier | Ngoài làng | GLB 01 | GLB 04 | GLB 07 | Dự phòng lớn nhất |
| --- | --- | --- | --- | --- | --- |
| 0 | 33/113996 | 11/34584 | 11/44736 | 11/35386 | 13/33580 |
| 1 | 39/197994 | 11/34602 | 11/44754 | 11/35404 | 13/38998 |
| 2 | 38/380158 | 11/34626 | 11/44778 | 11/35428 | 13/43702 |

**Texture:** astra-local qua `node tools/gen-image.mjs assets-src/village/hearth-<rug|brick>.png "<prompt>" opaque 1024x1024`. Đã mở cả hai ảnh thô và kiểm trên phòng dự phòng. Thảm len hoa tuyết và tuần lộc đỏ sẫm WebP 1024, gạch lò terracotta WebP 768. Tổng texture M: 1.795.310 byte, tăng 730.056 byte. Tổng JS từ `(ls dist/assets/*.js | measure Length -Sum).Sum`: 1.566.042 → 1.584.963 byte (+18.921); chunk rooms tải theo yêu cầu.

```text
saved assets-src/village/hearth-rug.png 4447656 bytes
saved assets-src/village/hearth-brick.png 3773336 bytes
```

**Lệnh và đuôi log** (PowerShell, tất cả exit 0; sau khi tích hợp L có thể bỏ L_MODELS):

```text
$env:L_MODELS='../L-village-blender/public/models/village'
node --test src/village/doors.test.mjs
ℹ tests 6
ℹ suites 0
ℹ pass 6
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 775.9719

node --test
ℹ tests 33
ℹ suites 0
ℹ pass 33
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2085.4065

node src/sound/selftest.mjs
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npm run check:dau
check-dau: 0 hits

npx vite build
✓ 118 modules transformed.
dist/assets/rooms-BuGSDARI.js                  13.73 kB │ gzip:   6.35 kB
dist/assets/batch-DeB4Brcl.js                  31.16 kB │ gzip:   9.53 kB
dist/assets/GLTFLoader-LuQok_bL.js             50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js  147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-DHn-Es2j.js                 590.77 kB │ gzip: 230.57 kB
✓ built in 260ms
```

## Not verified / risks

- Ảnh là kiểm tra 3D ngoại tuyến, không chứng minh vị trí HUD, cảm ứng thật, camera sau lưng nhân vật lúc nhảy, đồng bộ hai người, postprocessing đầy đủ hay 60 fps điện thoại. Chưa nghe tiếng lửa. Selftest âm thanh không kiểm cue này.
- Đã sửa resolver của test nối nhầm .ts sau .js; sửa bộ chuyển framebuffer ngoại tuyến và nạp lại texture sau khi L xuất lại. ANGLE báo X4000 dyn_index_vec4_float4_int khi chạy kèm cây/đèn; các lần đọc pixel và đo cuối đều không có lỗi GL. Timer trong `src/core/gltf.ts` có thể vẫn in cảnh báo timeout sau khi GLB đã trả về thành công.

## Requests to coordinator

- Thêm `'world:enter'` và `'world:exit'` với cùng detail `{ house: 'house_01' | 'house_04' | 'house_07' }` vào BusEvents. M đang dispatch CustomEvent trực tiếp trên ctx.bus. Tích hợp cùng commit L nêu trên.
- M phát `sound:sfx` với `{name:'fire'}` một lần mỗi lượt vào. Nhờ lane âm thanh nối cue fire ở `src/sound/performance.ts:61` với mẫu fire đã có trong mixer và dừng theo world:exit. Hiện switch chưa xử lý tên này. Không tạo kênh khác vượt nút tắt tiếng chung.
- Kiểm lại trên browser sau ghép: đến từng tọa độ trên, E/chạm, quay về ô kính, thử nhảy sát tường, ra cửa và chuyển story khi đang tải.
