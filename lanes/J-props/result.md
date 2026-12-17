# Lane J-props result

## Done (what, where: file:line)

- `src/props/index.ts:9` thay stub bằng `createProps(ctx)`. Tải song song, ưu tiên GLB theo ngân sách, dọn tài nguyên và gỡ tương tác khi dispose. Không đổi hợp đồng chung.
- `src/props/craft.ts:44` dùng atlas có viền 16 px, normal map từ độ sáng, vật liệu riêng theo đỉnh, ánh viền và các uniform chung. `src/props/craft.ts:160` giới hạn chi phí trước khi nhận GLB. `src/props/craft.ts:175` giải lượng tử hóa sang float trước khi đổi hệ tọa độ, giữ UV, màu đỉnh, texture và nhóm vật liệu của H.
- `src/props/railway.ts:41` dựng đầu máy men đỏ, nẹp đồng, cửa cabin, đèn pha, hai toa quà, bánh nan hoa và thanh truyền. `src/props/railway.ts:103` phân biệt chạm và kéo. `src/props/railway.ts:139` chạy vòng 24 giây, nhả hơi theo quãng đường, giảm tốc rồi hồi tốc và phát `sound:sfx` với `{name:'train'}`. Bán kính ray **1,8 m**: sau khi đặt theo môi trường, đỉnh xa nhất của `gifts.glb` cách tâm 1,2191 m, vượt bán kính gốc 1,15 m. Đồng bộ tỉ lệ ray và tàu H.
- `src/props/welcome.ts:47` người tuyết, khăn dệt có tua bay và ánh hồng nhẹ, mũ nghiêng, lá nhựa ruồi, cành cây và nút than. `src/props/welcome.ts:112` vẽ tên từ config, mặc định “Gửi Em”, trên biển gỗ có trái tim.
- `src/props/path.ts:10` đèn ông sao giấy, nan tre và tua rủ. `src/props/path.ts:57` hang đá có nền dát vàng, nến, tuyết và sao dẫn đường. `src/props/path.ts:126` đặt 3/4/6 đèn theo địa hình và hướng cửa nhà. `src/props/gleams.ts:8` một lượt vẽ dùng chung cho quầng sáng, bóng tiếp xúc, hơi tàu, ánh lấp lánh và vệt sao.
- `src/props/midnight.ts:39` lấy hướng và bán kính trăng từ sky nếu có. Sau khi reveal đạt 0,999, xe trượt tuyết bắt đầu ở giây 21, bay 6 giây, lặp 90 giây với bụi vàng. Sao băng đầu ở giây 48, tiếp theo cách 45 đến 70 giây.

## Evidence

Tại `lane/j-props` từ `54cd93c`, Node v24.18.0. Đầu ra cuối, bỏ mã màu:

```text
> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit = 0

> npx vite build
vite v8.4.4 building client environment for production...
transforming...
✓ 63 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index--yQcA_TT.js   1,236.88 kB │ gzip: 374.25 kB

✓ built in 484ms
vite build exit = 0
```

Đã chạy cùng hai lệnh trước khi thay stub: `57 modules`, `dist/assets/index-rL2LL4Rn.js   1,209.34 kB │ gzip: 363.13 kB`, `✓ built in 346ms`. JS tăng **27,54 kB**, gzip tăng **11,12 kB**. Cả hai lần đều có cảnh báo chunk lớn hơn 900 kB. Không thêm dependency.

**Đo riêng module, không phải FPS.** Hai lượt chạy Node dùng Three.js và GLTFLoader/Meshopt thật; giả lập canvas, ảnh, HEAD và GET cục bộ, không mở browser hoặc dev server. Công cụ đo tạm ở `assets-src/props/meter.mjs` trong worktree này, không đóng gói vào sản phẩm. Tính tổng số phần tử index hoặc position chia 3 nhân số instance, kể cả sleigh ẩn và toàn bộ sức chứa FX. Đếm group vật liệu và các lượt vẽ hai mặt trong suốt. Không cắt theo camera.

| Tier | Dự phòng: calls / tris | Có GLB H: calls / tris | GLB sử dụng trong lượt H |
| --- | ---: | ---: | --- |
| 0 | 13 / 25.882 | 13 / 25.882 | Dự phòng nhẹ, không tải GLB hay normal map |
| 1 | 13 / 33.826 | 15 / 53.780 | Tàu, người tuyết, đèn. Hang đá và xe trượt dùng bản nhẹ |
| 2 | 13 / 52.192 | 17 / 73.134 | Đủ năm GLB |

```text
> node --experimental-transform-types assets-src/props/meter.mjs
tier=2 calls=13 maxTriangles=52192 {"Người tuyết":11036,"Biển thư":1416,"Biển thưextra":2,"Hang đá":9258,"Đường đèn ông sao":6780,"Đường ray":9072,"Đầu tàu":2844,"Đầu tàuextra":216,"Toa quà 1":936,"Toa quà 2":936,"wheels":6496,"Chuyến xe qua trăng":2944,"Hơi tuyết và ánh nến":256}
tier=2 tap/drag/brake/recovery, meteor, moon alignment, 90s repeat, disposal OK; peak=72/128

> node --experimental-transform-types assets-src/props/meter.mjs ../H-blender/public/models
tier=2 calls=17 maxTriangles=73134 {"Người tuyết":11540,"Biển thư":1416,"Biển thưextra":2,"Hang đá":13114,"Đường đèn ông sao":16944,"Đường ray":6528,"Đầu tàu":7944,"Toa quà 1":3424,"Toa quà 2":4348,"Chuyến xe qua trăng":7618,"Hơi tuyết và ánh nến":256}
tier=2 tap/drag/brake/recovery, meteor, moon alignment, 90s repeat, disposal OK; peak=72/128
```

Đã kiểm tra cả ba tier trong 115,5 giây mô phỏng mỗi lượt: chặn click trước reveal, kéo không phát còi, raycast chạm đầu tàu, payload, giảm và hồi tốc, căn trăng theo hướng mặc định, chu kỳ 90 giây, vệt sao, tên tiếng Việt, số hữu hạn, tiêm shader và dispose. `--experimental-transform-types` có cảnh báo thử nghiệm từ Node. Đọc GLB ngoài nhánh chỉ để đo; so `Get-FileHash -LiteralPath $files` trước và sau lần chạy cuối. Tiền tố SHA256 không đổi: train `8AE57DB6C550`, snowman `0D6B4C3C4301`, lantern_star `FE8DA6D1BE01`, grotto `6C718A2E6B49`, sleigh `B2FBDEC042AE`.

**Texture:** `node tools/gen-image.mjs` với astra-local, `opaque 1024x1024`, tối đa ba yêu cầu đồng thời. Đã mở và xem cả bốn ảnh gốc trên bảng ghép trước khi xử lý bằng Pillow và NumPy. Đầu ra:

```text
saved assets-src/props/cedar.png 2784628 bytes
saved assets-src/props/scarf.png 3741586 bytes
saved assets-src/props/silk.png 3056852 bytes
saved assets-src/props/bethlehem.png 3841167 bytes
```

`public/textures/props/atelier.webp` 1024², 412.896 byte. `public/textures/props/relief.webp` 512², 37.522 byte. Tổng **450.418 byte**, dưới giới hạn 2,5 MB. Ảnh gốc, bảng ghép và bản chiếu hình học CPU của đạo cụ dự phòng ở `assets-src/props/`, gitignored. Không commit dữ liệu cấu hình.

## Not verified / risks

- Không chạy trình duyệt theo quy tắc lane. Bản chiếu CPU chỉ kiểm hình khối và atlas, không phải ảnh WebGL. Chưa xác nhận biên dịch GLSL trên GPU, chữ và bloom trong cảnh cuối, va chạm với bố cục mới sau khi ghép, FPS điện thoại hay âm thanh nghe được.
- Số đo chỉ áp dụng cho snapshot H nêu trên. Nhánh J không mang theo GLB của H. Bản GLB dùng chi tiết bánh xe tĩnh của H; bản dự phòng có bánh và thanh truyền chuyển động riêng.

## Requests to coordinator

- Ghép năm GLB từ H và xác nhận lane I xử lý `sound:sfx` tên `train`. Kiểm góc mặc định trên màn dọc và desktop, đèn so với lối đi, bảng tên, vị trí tàu khi chạm, xe trượt ở giây 24 và sao băng khoảng 48,35 giây sau reveal.
- Đo lại `renderer.info` toàn cảnh sau khi ghép các lane. Không cần thay hợp đồng `Ctx`.
