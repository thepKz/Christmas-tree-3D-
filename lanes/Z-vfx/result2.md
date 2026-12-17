# Lane Z-vfx: vòng 2

## Done

**Đã kiểm chứng các hiệu ứng Z trong game.** Mỗi lúc chỉ vẽ tối đa một batch VFX. **Toàn cảnh đi bộ chưa đạt trần tier 1**, cả ở mốc gốc 613e748 lẫn bản này.

- **Cửa trước:** `src/vfx/index.ts:30` dùng lại `thresholds` và `layout` của M, phân biệt nhà GLB và nhà dựng dự phòng. `src/vfx/effects.ts:174` thắp sao từ bậc lên đỉnh vòm khi còn cách 2,65 m, rời xa 3,5 m mới cho phát lại. Bus của M chỉ gửi mã nhà khi đã dịch chuyển, nên tín hiệu đến gần được tính từ vị trí, không chờ màn che.
- **Hai chiều:** `src/vfx/index.ts:79` theo `world:enter` để tìm `exit_door` trong đúng phòng. M ẩn lớp ngoài trời khi ở trong nhà. Mặt trong dùng chung geometry, material và buffer, chỉ sáng lúc quay về cửa, gỡ khi hạt tắt. `world:exit` khôi phục vòm đúng nhà sau 320 ms. Không sửa M, không áp bản vá cũ.
- **Di chuyển:** `src/vfx/effects.ts:39` dấu đế có vân, tuyết bung từ gót; dòng 58 vòng đáp hai viền và hạt sáng theo lực; dòng 86 kim tuyến vàng, hồng, xanh theo quãng đường; dòng 115 dải sáng theo hai đầu cánh X. `src/vfx/shaders.ts:96` tăng tương phản trên nền băng, giữ chi tiết pha lê.
- **Tương tác:** `src/vfx/effects.ts:145` tim mọc so le hai bên cặp đôi, tránh mặt. `src/vfx/index.ts:114` bắt `sound:sfx` tên `santa` từ Y, chờ 0,76 giây cho hết đường chuyền rồi lấy tọa độ thế giới của `Quà Noel` nếu còn hiện. Dòng 197 của `effects.ts` bung hoa tuyết và sao. Không kích hoạt khi chỉ mở quà chung.
- **Tải:** `src/vfx/batch.ts:34` ghi thẳng vào bộ đệm cố định, không tạo options mỗi hạt. Tái sử dụng vector, bỏ mảng tier và iterator trong vòng lặp. Khi đầy, hiệu ứng quan trọng có thể thay dấu chân hoặc đốm sáng cũ. Giữ cơ chế giảm chuyển động và đồng hồ chung. Không thêm dependency.

## Evidence

### Ảnh game 667×375

Một Chromium headless 158.0.8127.18, ANGLE D3D11, RTX 3060, cảm ứng mô phỏng, DPR 1, tier 1. Theo yêu cầu riêng Z2, dùng Playwright với route tĩnh đọc bản build, từng trang nối tiếp, không chạy dev server. Vào thẳng làng, chọn Để sau, tắt overlay bằng Ctrl+Shift+D cho chuỗi ảnh. Dùng `window.__ctx.player` đặt điểm xuất phát, sau đó dùng điều khiển thật, không tự phát hiệu ứng, không thay shader hoặc ghép hạt lên ảnh. Đã đóng Chromium.

Mỗi tấm gồm 3 cột × 2 hàng, đọc từ trái sang phải. Kiểm tra kích thước, sáu hash khác nhau mỗi chuỗi, ghép WebP 2001×750 không thu nhỏ. Thời gian tương đối từ uTime và số instance toàn batch đọc ngay trước mỗi yêu cầu chụp CDP, có thể lệch khung hình; bao gồm hạt đã xếp hàng có độ trễ.

| Sáu khung mỗi chuỗi | Mốc (ms) | Instance |
| --- | --- | --- |
| [Ngưỡng cửa ngoài](proof2/door.webp) | 0, 209, 363, 536, 709, 879 | 17, 20, 18, 21, 19, 18 |
| [Từ phòng nhìn ra](proof2/inside.webp) | 0, 265, 357, 536, 716, 888 | 14, 14, 14, 14, 14, 11 |
| [Bước, dấu giày và bụi tuyết](proof2/walk.webp) | 0, 189, 321, 488, 649, 799 | 4, 7, 7, 5, 8, 6 |
| [Chạy](proof2/run.webp) | 0, 87, 204, 336, 439, 545 | 12, 17, 18, 21, 22, 19 |
| [Vòng đáp](proof2/land.webp) | 0, 99, 199, 299, 399, 500 | 13, 12, 12, 15, 15, 12 |
| [Cánh Băng ngọc](proof2/glide.webp) | 0, 114, 228, 355, 468, 580 | 29, 37, 43, 51, 39, 28 |
| [Ôm nhau](proof2/hug.webp) | 0, 198, 408, 629, 850, 1065 | 5, 5, 5, 5, 5, 5 |
| [Nhận quà Noel](proof2/santa.webp) | 0, 149, 279, 429, 582, 729 | 12, 12, 12, 12, 12, 12 |

- Nhà 07: đi W tới cửa, E vào, xoay nhìn lại, S rồi E ra. Bus ghi `world:enter house_07` lúc 49,311 s và `world:exit house_07` lúc 55,195 s. Đã xác nhận mesh trong phòng được tháo sau xung sáng.
- Đi và chạy từ (x=2,8; z=10 hoặc 10,5) theo W hoặc Shift+W. Space khi di chuyển để nhảy. Lượt cánh dùng hồ sơ her, `wings: ice`; hai mesh `wardrobe:ice`. Mở lúc 11,089 s, đóng lúc 11,903 s, số đoạn SILK lần lượt 4, 10, 14, 20, 18, 16.
- Chọn Cùng nhau rồi Ôm nhau ở (0; 7), nhận `vfx:cue hug` lúc 108,891 s. Đến (-3,56; 4,6), Santa phát tín hiệu lúc 119,458 s, mẫu đầu có 4 tinh thể và 8 sao lúc 120,249 s.

### Hiệu năng trước và sau

[Ảnh overlay](proof2/perf.webp): cột trái là 613e748, cột phải là bản cuối, trên đứng, dưới chạy. Build gốc bằng `npx vite build --outDir assets-src/vfx/r2-base` trước khi sửa. Cùng `?debug=perf&tier=1`, scale 1, đứng (0; 13) trong 3,5 s rồi Shift+W đến z khoảng 7,1.

| Khung | FPS | GPU ms | p95 ms | Hitch | Calls | Tam giác |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Trước, đứng | 60 | 7,61 | 20,1 | 0 | 131 | 649k |
| Sau, đứng | 49,4 | 6,43 | 39 | 12 | 131 | 649k |
| Trước, chạy | 60 | 2,71 | 20,2 | 0 | 131 | 651k |
| Sau, chạy | 52,9 | 2,29 | 37 | 13 | 132 | 651k |

FPS và p95 xấu hơn ở lượt sau, kể cả khi đứng không vẽ VFX. Đây là ảnh tức thời, không phải benchmark cô lập. Vì overlay cập nhật theo chu kỳ, số trên ảnh có thể khác bộ đếm trực tiếp. Tại z=7,057 và 7,067, đọc renderer.info lần lượt 131 calls / 651415 tris / 16 instance và 131 calls / 651425 tris / 21 instance. Chênh 10 tam giác, đúng 5 quad.

**Riêng Z:** đo delta renderer.info bằng onBeforeRender và onAfterRender trên mesh, sau khi chụp overlay. 1.849 mẫu ngoài trời (đỉnh 46 tam giác), 77 mẫu trong phòng (28) và 193 mẫu lượt cánh (102); min=max=1 call mỗi lần vẽ, không mẫu nào lệch 2 × số instance. Không cộng hai mặt cửa vì chúng không hiển thị đồng thời. Trần brief 6 calls. Không hạt thì 0 calls. Kiểm thử ép đầy cố định:

| Tier | Đỉnh lượn mô phỏng (instance) | Trần instance | Trần tam giác | Draw hoạt động |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 35 | 48 | 96 | 1 |
| 1 | 60 | 112 | 224 | 1 |
| 2 | 73 | 176 | 352 | 1 |

### Kiểm thử và build

Các lệnh từ gốc worktree (Node v24.18.0), phần cuối đầu ra:

~~~text
node --test src/vfx/movement.test.mjs
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 334.5369
focused exit=0

node --test src/character/physics.test.mjs src/wardrobe/wardrobe.test.mjs src/social/scene.test.mjs src/santa/santa.test.mjs
ℹ tests 27
ℹ suites 0
ℹ pass 27
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1279.9611
adjacent exit=0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit=0
npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-C1yXNVkb.js                   720.61 kB │ gzip: 278.23 kB

✓ built in 455ms
vite exit=0
~~~

Các kiểm thử mới tại `src/vfx/movement.test.mjs:107`, dòng 151 và 162 kiểm vòng đời cửa, bộ đệm đầy và gói quà tải muộn, bị hủy. Đo tổng byte JS và gzipSync từng tệp ở assets của hai bản bằng Node:

~~~text
assets-src/vfx/r2-base { bytes: 1757262, gzip: 551286, atlas: 109338 }
dist { bytes: 1760298, gzip: 552464, atlas: 134158 }
~~~

JS tăng 3.036 byte, gzip tăng 1.178 byte, atlas tăng 24.820 byte. Ảnh chứng minh nằm ngoài public. Tạo mới một ảnh qua astra-local:

~~~text
node tools/gen-image.mjs assets-src/vfx/stella.png "A single perfectly symmetric six armed Austrian Christmas snow crystal ornament. Orthographic frontal atlas sprite isolated on a fully transparent background. Brilliant cut opal arms in pale aquamarine ice, broad tapered geometric facets with delicate champagne gold beveled edges, tiny burgundy garnet rosette in its center. Elegant fir twig shaped forks, chunky stylized legible silhouette, crisp sharp luminous ivory highlights. Star is flat facing viewer, centered, fills 89 percent of square with clear margins. No hanging loop or string, no surrounding specks, no other objects, no shadow, no glow, no text." transparent 1024x1024
saved assets-src/vfx/stella.png 1602781 bytes
~~~

Đã xem ảnh nguồn. Pillow cắt biên alpha, giữ ô 256 px cho đế giày, bụi và tim; chia đôi ô sao cho sao và hoa tuyết, shader khôi phục tỷ lệ. WebP 512×512, quality 94. `Get-FileHash public/textures/vfx/frost.webp,dist/textures/vfx/frost.webp` trùng SHA-256 `6E661739715C4810434C20EE74ED00A7FD1C8BE658593E024D3084F8833AA845`.

## Not verified / risks

- Không xác nhận 60 FPS trên điện thoại, heap của toàn bộ game, VRM thật hay cặp đôi qua mạng. Có 404 cho hai VRM tùy chọn; dùng nhân vật dự phòng của game. Chặn service worker và tài nguyên ngoài bản build. Các cảnh báo timeout GLB xuất hiện ở cả hai bản; timer trong `src/core/gltf.ts` vẫn có thể báo sau khi tải xong. Đã thấy các mesh nhà GLB, Santa và cánh thật.
- Từng thấy bạn đồng hành che camera khi ra cửa quay lưng; không lặp lại ở chuỗi cuối khi xoay về hướng cửa. Chưa xác định nguyên nhân. Không đổi camera hoặc nhân vật lane khác.

## Requests to coordinator

- Kiểm tra ngân sách toàn cảnh đi bộ: ngay bản gốc đứng đã 131 calls / 649k, cao hơn 80 / 450k. Đo lại trên máy đích với cùng tuyến, tách chi phí làng, nhân vật và hậu kỳ. Không cần áp hooks.patch của vòng 1.
- Nếu đổi thời gian trao quà, tên mesh hoặc marker phòng, cập nhật liên kết ở Z. Kiểm tra thêm góc quay sau khi ra nhà cùng K, M và Q.
