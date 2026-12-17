# M-village, vòng 7: đêm hội trong làng

[Trước và sau ở năm địa điểm](shots/round7/compare.webp) (trái: 37e1c84, phải: vòng 7). Đã dựng 16 người, giới hạn theo góc máy. Cao nhất trong mẫu: 5 lượt vẽ riêng cho dân làng, kể cả bóng chân, người tuyết và phản chiếu. Tier 0 tối đa 6 người.

## Done

- `tools/blender/villagers.py:112` tạo hai mức chi tiết người lớn (chiều cao tới đỉnh đầu 1,72 m, đầu 0,23 m, chưa tính mũ), trẻ em điều chỉnh tỉ lệ đầu và thân. Tóc mái, khóa áo, cổ tay, bìa sách, lưỡi trượt, cốc có quai, kẹo và quế, đèn, người tuyết có chụp tai. Đọc chỉ mục GLB: Festive 5.260 tam giác, Distant 1.808, Snowfriend 2.562.
- `src/village/villagerMotion.ts:18` đặt ba ca viên ở cửa nhà thờ, một em đắp tuyết và hai em ném bắt, hai người trượt băng nắm tay, bốn người bán ca cao và bốn người cầm đèn trên bốn phố. Vòng chuyển động dùng `uTime` chung. Người đến gần vẫy tay, người ngoài quầy né người chơi, không thêm collider hoặc đẩy người chơi. Người bán đứng trong collider có sẵn của quầy.
- `src/village/villagerMotion.ts:100` và `src/village/villagerToon.ts:9`: mỗi hàng texture chứa 20 biến đổi khớp và đạo cụ. Mesh cùng LOD dùng chung một InstancedMesh. Shader riêng cho instancing, dùng lại công thức chia sáng toon, viền trăng, ánh ấm và Fresnel của `src/character/toon.ts`, không sửa K hay nạp rig chính. Mắt chớp, miệng hát, tay bám sách và cốc. `src/village/materials.ts:65` thêm cổ áo, tóc, nhịp chuyển động và rèm vào UV kính, không thêm lượt vẽ.
- `src/village/people.ts:43` lọc frustum và khoảng cách 24/36/49 m, xếp gần trước, chọn mức chi tiết. Âm thanh: vào dưới 8 m phát một `sound:sfx` với `{name:'carol',position: Vector3(-1.58,1.45,-30.64)}`, đi quá 11 m mới cho phát lại. `src/village/index.ts:20` trừ chi phí thực mỗi khung trước khi phân bổ nhà. `src/village/architecture.ts:153` làm mới LOD nếu ngân sách thay đổi dù máy đứng yên.

## Evidence

### Ảnh đã mở

Đã xem 68 ảnh trong `lanes/review/` trên hai bảng thu nhỏ. Mở riêng `r9-m-village-667.webp` (phố và nhà thờ trống, người trượt không có mặt), `r13-s7-her-667.jpg` và `r14-hud-667.jpg` để so dáng người, áo và cảnh đêm. Trong lượt soi mới, đã sửa tóc thưa và cổ dài, người bán quầy quà bị nơ che, ống quần xuyên cổ ủng khi nhấc chân. Chụp và xem lại sau khi sửa.

| Cảnh | Tier 1, 667×375 | Tier 2, 1366×768 |
| --- | --- | --- |
| Ca đoàn | [Cửa nhà thờ](shots/round7/choir-667.webp) | [Ba ca viên](shots/round7/choir-1366.webp) |
| Đến gần | [Vẫy tay](shots/round7/wave-667.webp) | [Tóc, mi mắt, mũ, khăn](shots/round7/portrait-1366.webp) |
| Rìa sân | [Ném tuyết](shots/round7/plaza-667.webp) | [Đường bóng](shots/round7/plaza-1366.webp) |
| Hồ | [Trượt đôi](shots/round7/skate-667.webp) | [Lưỡi trượt và phản chiếu](shots/round7/skate-1366.webp) |
| Chợ | [Ca cao](shots/round7/cocoa-667.webp) | [Quầy bánh](shots/round7/cocoa-1366.webp) |
| Đường | [Đèn xách tay](shots/round7/walk-667.webp) | [Bước chân](shots/round7/walk-1366.webp) |

Thêm [tier 0](shots/round7/choir-667-low.webp), [bốn quầy](shots/round7/market.webp), [bóng rèm ở hai mốc và động tác đắp tuyết](shots/round7/detail.webp). Mỗi ô trong ảnh ghép 667×375. 16 WebP nghiệm thu trong lane, không đưa vào public.

Theo coord.md không mở browser hay dev server. Đây là ảnh chụp framebuffer riêng của module làng, không phải ảnh HUD hay Blender. Bộ đo tạm cục bộ (gitignore): `node assets-src/village/m7.mjs before`, `python assets-src/village/m7.py before-choir-667 before-plaza-667 before-skate-667 before-cocoa-667 before-walk-667`, sau đó `node assets-src/village/m7.mjs` và `python assets-src/village/m7.py`. Bản trước đọc bốn tệp nguồn từ Git bằng hook trong bộ nhớ. Node tạo createVillage với GLB và ảnh cục bộ, DOM giả, xuất hình học, shader, texture, uniform và ma trận. Python dùng EGL ANGLE 1223 GLES3 trên RTX 3060, pbuffer MSAA 4×, AgX 1,25, sRGB, đọc pixel. 14 chương trình shader biên dịch/liên kết được, kiểm tra GL sau draw và đọc ảnh trả 0. Không khởi động trình duyệt. Nền trời trơn, không ghép các lane khác. Không dùng số liệu này để suy ra FPS.

### Ngân sách

Cùng FOV 43°, vị trí, mục tiêu, giờ và độ phân giải. Đơn vị mỗi ô: lượt vẽ/tam giác, tính từ mesh visible và count trước bước loại thêm của renderer. Cột làng đã gồm dân, không phải toàn ứng dụng. Cặp trượt cũ vẽ hai batch cả khi ngoài khung. Tên ảnh số 667 là tier 1 trừ low, 1366 là tier 2.

| Góc | Dân trước | Dân sau | Làng trước | Làng sau |
| --- | ---: | ---: | ---: | ---: |
| choir-667 | 2/9664 | 2/15786 | 16/144814 | 16/150936 |
| plaza-667 | 2/9664 | 4/20160 | 23/137836 | 25/148332 |
| cocoa-667 | 2/9664 | 3/7072 | 22/151067 | 23/148475 |
| walk-667 | 2/9664 | 3/8882 | 23/147614 | 24/146832 |
| skate-667 | 2/9664 | 5/23944 | 20/125218 | 23/139498 |
| choir-1366 | 2/12080 | 2/15786 | 16/175822 | 16/179528 |
| plaza-1366 | 2/12080 | 4/25590 | 24/180524 | 26/194034 |
| cocoa-1366 | 2/12080 | 3/7072 | 21/183387 | 22/178379 |
| walk-1366 | 2/12080 | 3/10692 | 25/195244 | 26/193856 |
| skate-1366 | 2/12080 | 5/29206 | 26/186231 | 29/203357 |
| choir-667-low | 2/7248 | 2/15786 | 16/109609 | 16/112734 |

Các góc chính, tọa độ camera → đích, thời gian giây:

~~~text
choir  (-1.44,1.37,-27.06) → (-1.58,1.02,-30.6)  1.51
plaza  (9.68,1.24,8.39)    → (8.52,.91,4.52)      1.81
skate  (35.45,1.4,-12.38)  → (32.43,1,-8.05)      1.89
cocoa  (-15.85,1.77,15.27) → (-18.11,1.39,13.01)   .34
walk   (-.61,1.35,20.39)   → (-1.44,.96,17.45)    1.37
~~~

`node --test src/village/doors.test.mjs`: 13/13. Test :317 kiểm cue, vẫy tay, gắn đạo cụ, bóng bay và bắt, né, không đổi collider, culling. Quét 4.904 góc/tier (613 điểm × 8 hướng, FOV 60°, 844/390), cả GLB và 404. Cực đại độc lập. Nền 37e1c84 giữ thời gian cố định, vòng 7 tăng 0,016 giây mỗi mẫu. Để so cùng mốc dùng bảng ảnh phía trên.

~~~text
GLB trước  tier 0   28/114000   tier 1   33/197992   tier 2   36/290601
GLB tier=0 poses=4904 calls=28 triangles=113999 colliders=331
{ tier: 0, maxCrowd: 4, maxFigures: 6 }
GLB tier=1 poses=4904 calls=34 triangles=197927 colliders=338
{ tier: 1, maxCrowd: 5, maxFigures: 8 }
GLB tier=2 poses=4904 calls=38 triangles=309541 colliders=338
{ tier: 2, maxCrowd: 5, maxFigures: 13 }
fallback tier=0 poses=4904 calls=23 triangles=77506 colliders=317
{ tier: 0, maxCrowd: 0, maxFigures: 0 }
fallback tier=1 poses=4904 calls=30 triangles=98170 colliders=324
{ tier: 1, maxCrowd: 0, maxFigures: 0 }
fallback tier=2 poses=4904 calls=32 triangles=127038 colliders=324
{ tier: 2, maxCrowd: 0, maxFigures: 0 }
~~~

### Asset và build

- Blender 5.1.2: `blender -b -t 2 --factory-startup --python-exit-code 1 --python tools/blender/villagers.py`. `public/textures/village/villagers.glb` 445.280 byte. SHA-256 5f7d0512d9ed4fd0cb7c7002925425315eeda352f8a8a0c530597401dfd27b7e.
- astra-local: `node tools/gen-image.mjs assets-src/village/winter-knit.png "Seamless tileable texture ... ivory Fair Isle jacquard ... Nordic winter snowflakes and reindeer ..." opaque 1024x1024` (rút gọn prompt). Đã mở PNG gốc 1.254×1.254, 4.401.283 byte và các WebP. Cắt phần tư trên trái, grayscale, Lanczos 384×384, q84. `knit.webp` 67.612 byte. Tổng WebP 2.044.986 byte, kể cả GLB là 2.490.266 byte.
- `(Get-ChildItem dist/assets/*.js | Measure-Object Length -Sum).Sum`: 1.812.578 → 1.823.831 byte (+11.253). Không đổi manifest hoặc lockfile. Lần đầu suite thiếu sharp trong tools/vrm. Xác nhận node_modules riêng, dry-run chỉ thêm 8 gói đã khóa. `npm install --prefer-offline --ignore-scripts --no-save --no-audit --no-fund`, chạy riêng VRM 10/10, chạy lại toàn bộ.

`npm run typecheck`, `node --test`, `npx vite build` đều trả 0:

~~~text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

ℹ tests 159
ℹ suites 0
ℹ pass 159
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8001.6776

dist/assets/GLTFLoader-BYS_08L1.js               50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bujx-irF.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-C5vzcmbE.js                   763.55 kB │ gzip: 292.95 kB

✓ built in 601ms
~~~

## Not verified / risks

Chưa kiểm GPU điện thoại thật, bố cục HUD, hậu kỳ phối các lane, hội thoại hai người hay tiếng hát đầu ra. Né theo ctx.player cục bộ, không mô phỏng va chạm mạng. Mức xa đơn giản hóa hình học. Nếu GLB dân làng lỗi hoặc quá hạn 8 giây thì làng và cửa vẫn chạy nhưng không có NPC; nếu thiếu WebP dùng màu thay thế. Ảnh tĩnh chỉ chứng minh các tư thế đã lấy mẫu, không bảo đảm mọi góc không xuyên.

## Requests to coordinator

Lane I nhận `sound:sfx` tên `carol` có position. Đề nghị kiểm cue tại nhà thờ trong bản tích hợp; lane M chỉ phát sự kiện. Kiểm lại cùng nhân vật, HUD và bloom trên thiết bị đích. Không cần đổi API để chạy M.
