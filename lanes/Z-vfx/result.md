# Lane Z-vfx result

## Done

Đã triển khai `createVfx(ctx)` trên `lane/z-vfx` từ `e2064ae`. Module chờ coordinator gắn vào danh sách factory. Không sửa `main.ts`, hợp đồng chung hay mã lane khác. Đã đối chiếu `research/lane-19-magic-movement-vfx.md` ở worktree main khi tệp xuất hiện, đặc biệt mục 5, 8, 9, 10, 14.7, 17.4 và 18.

- `src/vfx/index.ts:14`: nghe sự kiện từ K, X, net, memories và village. Đồng bộ theo `ctx.uniforms.uTime`; xóa lịch sử khi dịch chuyển xa, vào nhà hoặc đổi chế độ. Hủy listener và tài nguyên khi dispose.
- `src/vfx/effects.ts:36`: dấu trái/phải theo hướng và độ dốc, mờ sau 5/9/12 giây. Bụi phun ngược bước, tránh mặt hồ và sàn nhô cao. `src/vfx/effects.ts:54`: bật nhảy, tuyết + vòng sáng khi đáp theo vận tốc rơi trước va chạm. `src/vfx/effects.ts:80`: hạt vàng, hồng và xanh ngọc theo quãng đường chạy.
- `src/vfx/effects.ts:91`: lấy hai đầu cánh từ mesh wardrobe khi có, dự phòng theo vai và hướng nhân vật. `wings:open` được nhận bằng `preventDefault()` để X không vẽ thêm vệt. Hai dải thuôn ngắn dần sau `wings:close`.
- `src/vfx/effects.ts:135`: vẫy tay rơi sao vàng, ôm bật tim pha lê; xung sáng căn theo pháp tuyến khung ảnh và cửa. `src/vfx/cue.ts:4` và [hooks.patch](hooks.patch) là giao diện và **bản vá để duyệt**, chưa áp dụng.
- `src/vfx/camera.ts:21`: mở FOV tối đa 3 độ, trễ góc ngang có giảm chấn, rung góc tối đa 0,005 rad trong 240 ms khi đáp mạnh. Không dịch vị trí camera hoặc đổi va chạm của K. Tắt cả ba khi giảm chuyển động.
- `src/vfx/batch.ts:10`, `src/vfx/shaders.ts:9`, `src/vfx/shaders.ts:72`: một bộ đệm instanced cố định, GPU tính tuổi, chuyển động, độ sáng và độ mờ. Dùng alpha nhân sẵn để trộn tuyết che nền với ánh sáng cộng trong một lượt. Dùng cùng atlas `public/textures/vfx/frost.webp` cho ba tier.

## Evidence

Chạy tại gốc worktree, Node v24.18.0. Kết quả cuối sau khi sửa ngữ cảnh hunk `social` và kiểm lại toàn bộ patch:

```text
git apply --check --verbose lanes/Z-vfx/hooks.patch
Checking patch src/character/animation.ts...
Checking patch src/village/doors.ts...
Checking patch src/social/index.ts...
git apply check exit=0

node --test src/vfx/movement.test.mjs
tier 0: contacts=8, glidePeak=29, calls=1, max=48, tris=96
tier 1: contacts=8, glidePeak=50, calls=1, max=112, tris=224
tier 2: contacts=8, glidePeak=64, calls=1, max=176, tris=352
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 384.0197
test exit=0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit=0

npx vite build
dist/assets/rooms-CMcPyMgr.js                    13.73 kB │ gzip:   6.35 kB
dist/assets/meshopt_decoder.module-DJFPZKxS.js   26.46 kB │ gzip:   7.28 kB
dist/assets/GLTFLoader-LuQok_bL.js               50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js    147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-gbEUI8rj.js                   623.96 kB │ gzip: 242.26 kB

✓ built in 554ms
vite exit=0
```

**Ngân sách riêng VFX.** Test chạy `locomotion` và `animate` của K ở 60 bước mô phỏng/giây, chạy nhanh 2 giây, nhảy, mở/đóng cánh, đáp, rồi cố tình phát 100 xung cửa để đo trần. Một mesh, một material, `forceSinglePass`, 6 index mỗi instance. Đếm bằng `instanceCount * geometry.index.count / 3`, không phải FPS. Khi hết hạt: 0 draw và 0 tam giác.

| Tier | Draw khi hoạt động | Đỉnh lúc lượn (instance / tam giác) | Trần toàn bộ (instance / tam giác) |
| --- | ---: | ---: | ---: |
| 0 | 1 | 29 / 58 | 48 / 96 |
| 1 | 1 | 50 / 100 | 112 / 224 |
| 2 | 1 | 64 / 128 | 176 / 352 |

**Dung lượng.** `npx vite build` bình thường chưa nhập factory nên JS không đổi. Đã chạy thêm `node --input-type=module -` với TypeScript compiler host và `vite.build({build:{write:false}})` hai lượt. Lượt sau thay nội dung trong bộ nhớ: import factory sau `createNet` và áp các hunk trong `hooks.patch`. Tổng JS minify +13.570 byte, gzip theo từng chunk +5.674 byte. `src/social` chưa được entry hiện tại nhập nên chỉ typecheck phần đó.

```text
in-memory mounted + hooks: TS diagnostics 0
JS base { bytes: 1622799, gzip: 498232, modules: 0 } JS with VFX and review hooks { bytes: 1636369, gzip: 503906, modules: 6 } delta bytes 13570 gzip delta 5674
integration exit=0
```

**Texture.** Bốn lần `node tools/gen-image.mjs assets-src/vfx/<name>.png "<prompt riêng cho từng vật thể>" transparent 1024x1024` qua astra-local, tối đa ba đồng thời. Đã xem cả bốn ảnh, cắt theo alpha, chừa biên 11 px mỗi ô, ghép 2×2 bằng Pillow, WebP RGBA 512×512 chất lượng 92. Chỉ 109.338 byte tải thêm, dưới 2,5 MB. `Get-FileHash` của atlas nguồn web và `dist` trùng SHA-256 `9D7A8F141A2807FE6D26E74E151A5C46727C428736C80948728596C6212811CD`.

```text
saved assets-src/vfx/print.png 2383909 bytes
saved assets-src/vfx/powder.png 897590 bytes
saved assets-src/vfx/heart.png 1456091 bytes
saved assets-src/vfx/star.png 1057431 bytes
```

**Ảnh thử GPU.** [8 khung, mỗi khung 844×390](proof.webp), đọc từ trái sang phải: bước chân, chạy, bật nhảy, lượn, đáp, vẫy tay, tim ôm và xung cửa. Đây là phép thử **ngoại tuyến** tier 1: xuất pose skinned fallback K và dữ liệu instanced, nạp đúng shader VFX và atlas vào ANGLE GLES 3, vẽ bằng `glDrawElementsInstanced` trên RGBA16F. Nền, ánh sáng nhân vật, camera và bloom là của cảnh thử; không vẽ mesh cánh, cửa hay người thứ hai. Chữ góc ảnh đếm riêng VFX. Hai script tạm `node lanes/Z-vfx/capture.mjs` và `python -X utf8 lanes/Z-vfx/render.py` đã được dọn sau khi xem ảnh. Kết quả lượt cuối:

```text
ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.15.6094) OpenGL ES 3.0.0 (ANGLE 2.1.25519 git hash: df15136b959f)
VFX compiled + linked, RGBA16F
walk 7 instances, 14 tris, peak 1.21
sprint 21 instances, 42 tris, peak 8.89
launch 29 instances, 58 tris, peak 6.91
wings 43 instances, 86 tris, peak 7.9
land 29 instances, 58 tris, peak 8.05
wave 15 instances, 30 tris, peak 2.9
hug 15 instances, 30 tris, peak 3.43
pulse 13 instances, 26 tris, peak 8.38
```

## Not verified / risks

- Quy tắc 9 `lanes/coord.md` cấm mở browser/dev server. Không có số `?debug=perf` của trang thật, chưa xác nhận 60 FPS trên điện thoại, che khuất ở làng hoặc hậu kỳ khi mở lightbox. Không dùng số ở ảnh thử để kết luận FPS.
- Đã test bắt đầu cánh với fixture `wardrobe:` và `uniforms.magic`, không phải bộ cánh GLB cuối của X. Khi không tìm thấy mesh sẽ dùng vị trí ước lượng. Khi đầy bộ đệm, hạt mới bị bỏ qua cho tới khi có chỗ.

## Requests to coordinator

1. Trong `src/main.ts` nhập `import { createVfx } from './vfx';` và thêm `createVfx` sau `createCharacter`, wardrobe, net và social nếu có, trước `createSound`. Không cần đổi `types.ts`.
2. Duyệt `git apply --check lanes/Z-vfx/hooks.patch` rồi áp các hunk phù hợp. K/W có thể gửi `cueVfx(ctx, { kind:'step', left, point })` với điểm tiếp đất world tùy chọn. Không có hook thì vẫn nhận `step-snow` và luân phiên chân. M cần hunk báo cửa khi mới vào tầm. Social cần hunk ôm cục bộ nếu không phát `net:emote` hoặc không đổi `player.emote`.
3. Chụp `?debug=perf` ở 844×390 khi chạy, nhảy, lượn, đáp, ôm, tới cửa và mở ảnh; so khi tắt/bật VFX, kiểm tra hai rig, đổi story/walk và giảm chuyển động trên điện thoại thật.
