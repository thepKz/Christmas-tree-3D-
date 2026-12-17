# Lane A-tree result

## Done (what, where: file:line)

- `src/tree/index.ts:7`: giữ nguyên `createTree(ctx)`. Nạp song song ba texture từ `ctx.base`, dùng `ctx.envMap`, dựng năm mesh một lần và giải phóng tài nguyên riêng tại dòng 34.
- `src/tree/growth.ts:19`: thân hơi nghiêng, gốc loe có múi và vỏ nổi, cành thuôn theo đường cong, tuyết đọng không đều. Dòng 75 ép tán theo `radiusAt` và lùi cành theo pháp tuyến của `memorySlots(ctx.config.memories.length)`. Dòng 130 và 160 tạo nhánh cấp hai, ba và 17 tầng cành bằng seed cố định.
- `src/tree/foliage.ts:45`: hai mẫu cành gấp theo sống lá, dùng atlas alpha, không xoay theo camera. Dòng 70 và 104 tạo lá kim thuôn bằng hình học thật, biến thiên màu, che khuất gần lõi và gom cụm bằng `InstancedMesh`.
- `src/tree/shading.ts:4`: gió theo `uTime` và `uWind`, đầu cành rung mạnh hơn gốc. Dòng 24, 41 và 60 thêm tuyết theo hướng bề mặt, tán xạ ngược từ trăng và dây đèn theo `uReveal`, alpha test có dither trên `MeshStandardMaterial`. Không thêm đèn hay đồng hồ riêng.

## Evidence

### TypeScript và Vite

`npm run typecheck` (exit 0):

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` (exit 0):

```text
✓ 24 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.79 kB │ gzip:   0.47 kB
dist/assets/index-6Kxp8DJy.css    0.87 kB │ gzip:   0.51 kB
dist/assets/index-DNQmsY4M.js   969.66 kB │ gzip: 279.32 kB

✓ built in 195ms
```

Cùng lệnh trên nền `e896962` trước khi thay stub: `dist/assets/index-diBP1lfx.js   958.39 kB │ gzip: 274.61 kB`. Chênh lệch JS **+11,27 kB**, gzip **+4,71 kB**. Cả hai lần đều có cảnh báo chunk lớn hơn 900 kB. Không thêm dependency. Lỗi `TS18048` ở lượt chỉnh shader đã được sửa bằng cách sao chép các define hiện có khi thêm cờ vật liệu.

### Hình học

Đo trên Node v24.18.0 bằng `performance.now()` bao quanh `await createTree(ctx)`, thay `TextureLoader.loadAsync` bằng texture rỗng sau khi kiểm tra đường dẫn. Tính cả dựng geometry, instance, vật liệu và group, không tính tải ảnh, compile hay upload GPU. Đếm `index.count / 3 * instanceCount`, một draw mỗi mesh trong một lượt vẽ cây. Các script kiểm cục bộ và ảnh xem thử nằm trong `assets-src/A-tree/` của worktree, không đóng gói.

| Tier | Draw | Gỗ | Tuyết | Lá kim thật | Cành rộng | Chồi | Tổng / giới hạn | Lâu nhất trong 8 lượt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 5 | 18462 | 1240 | 4923 | 12764 | 5628 | 43017 / 45000 | 21,9 ms |
| 1 | 5 | 34404 | 2604 | 13510 | 25528 | 9180 | 85226 / 90000 | 24,1 ms |
| 2 | 5 | 66020 | 5022 | 70860 | 38292 | 18360 | 198554 / 220000 | 67,6 ms |

`node assets-src/A-tree/verify.mjs` (exit 0), số ảnh lần lượt 12, 6, 7, 8, 9, 10, 11, 12. Hai lần 12 ảnh cho cùng SHA-256 buffer trong mỗi tier. Đã kiểm giá trị hữu hạn, chỉ số đỉnh, tham chiếu uniform, envMap và dispose. Đỉnh ngoài cùng của card kể cả góc trong suốt vượt `radiusAt` tối đa 5,73 cm ở tier 0 và 4,28 cm ở tier 1, 2 khi đứng yên.

```text
T2: 66020+5022+70860+38292+18360=198554 calls=5 ms=67.6,50.6,45.6,40.3,27.0,36.9,34.6,49.5 hash12=c9e8fe84d1e3bd29
T1: 34404+2604+13510+25528+9180=85226 calls=5 ms=24.1,21.8,21.5,21.7,20.0,18.4,17.9,18.8 hash12=4bfb3b0c0d032faf
T0: 18462+1240+4923+12764+5628=43017 calls=5 ms=17.3,15.5,13.1,16.8,20.1,12.9,13.4,21.9 hash12=6c5a11d69ab5d859
```

`node assets-src/A-tree/frames.mjs` (exit 0): kiểm tam giác với hộp 0,34 x 0,34 m theo hướng từng khung, sâu từ +0,02 đến +0,08 m theo pháp tuyến slot, gồm cả góc card trong suốt. Không có giao cắt tĩnh với 63 khung mỗi tier qua các cấu hình 6 đến 12 ảnh. Đây là hốc có lá phía sau, không khoét rỗng cả quả cầu bán kính 0,32 m.

```text
{ tier: 0, frames: 63, tests: 1649929, collisions: 0 }
{ tier: 1, frames: 63, tests: 3289914, collisions: 0 }
{ tier: 2, frames: 63, tests: 7714009, collisions: 0 }
```

### Texture và kiểm hình

Dùng `node tools/gen-image.mjs` qua cấu hình astra-local: vỏ cây tileable `opaque 1024x1024`, cành Nordmann và chồi vân sam `transparent 1024x1536`. Đã mở kiểm tra cả ba ảnh trên nền tối trước khi xử lý.

```text
saved assets-src/A-tree/bark.png 4170077 bytes
saved assets-src/A-tree/spray.png 2356054 bytes
saved assets-src/A-tree/shoot.png 2011644 bytes
```

Ghép mép vỏ cây, tính normal từ gradient độ sáng, chỉnh sắc lá và mở rộng màu dưới mép alpha bằng Python. `public/textures/tree/`: `bark.webp` 197652 byte và `bark-n.webp` 174574 byte (768²), `fir.webp` 407936 byte (1024² RGBA). Tổng **780162 byte**. Đã đối chiếu SHA-256 từng ảnh với bản Vite chép sang `dist/textures/tree/`.

```powershell
foreach ($tier in 0,1,2) {
  node assets-src/A-tree/export.mjs $tier (12 - 3*$tier)
  python assets-src/A-tree/check.py "qa$tier"
}
```

```text
exported 5 draws
b'OpenGL ES 3.0 (ANGLE 2.1.26637 git hash: 0154e198225d)' b'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.15.6094)'
linked 5 GLES3 programs
offscreen qa2 ok
```

Đã trích shader từ Three r187 sau `onBeforeCompile`, compile/link và vẽ năm mesh thật qua EGL/ANGLE ngoài màn hình ở cả ba tier. Đã xem mặt trước, mặt sau chưa bật đèn, cận gốc và cành. Ảnh sau sửa kiểu `defines` trùng SHA-256 với ảnh đã xem. Ảnh tổng hợp cục bộ: `assets-src/A-tree/review.jpg`.

## Not verified / risks

- Không chạy trình duyệt hay dev server theo `lanes/coord.md`. Render độc lập dùng ánh sáng thử, môi trường màu hằng và AgX, không phải ảnh cuối có hậu kỳ, ảnh kỷ niệm, đèn thật và đồ trang trí của các lane khác. Chưa đo 60 fps hay nhiệt độ điện thoại thật.
- Ánh sáng hắt xấp xỉ điểm gần nhất theo vòng `garlandPoint`; ánh trăng lấy hướng directional light đầu tiên nếu có. Kích thước khung trên dựa vào stub, chưa kiểm khung hoàn thiện đang chuyển động.

## Requests to coordinator

Không cần thay hợp đồng. Khi tích hợp, kiểm tra góc nhìn sát khung với gió, độ sáng tán khi bật dây đèn, độ ổn định mép lá trên màn hình điện thoại và FPS toàn cảnh.
