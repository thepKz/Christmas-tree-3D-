# Lane W-vrm result

## Done (what, where: file:line)

- `src/character/vrm/index.ts:100` đọc VRM 0.x/1.0 đóng gói trong GLB bằng three-vrm có sẵn và MeshoptDecoder, dùng xương chuẩn cho K, đặt chân và tỉ lệ, cập nhật spring, mắt, biểu cảm và MToon. `src/character/vrm/index.ts:158` thử `characters/vrm/{her,him}.vrm` theo base URL, trả `null` để K chọn tiếp nếu không dùng được.
- `src/character/vrm/preview.ts:21` phòng thử cục bộ, kéo thả hoặc chọn tệp, thay mẫu, chuyển động, biểu cảm, xoay, cận mặt, PNG. `src/character/vrm/stage.ts:8` dùng `follow`, `locomotion`, `animate` của K và vòng dựng hình có sẵn. `src/character/vrm/debug.ts:1` thêm lối vào từ bảng hiệu năng.
- `lanes/W-vrm/k-hook.patch:1` thêm 10 dòng, thay 1 dòng trong `src/character/index.ts` của **K round 5**. Không sửa trực tiếp bất kỳ tệp K nào trong W hay worktree khác. K thay đổi trong lúc làm: blob W `dbd1496`, blob K và main sau ghép `bb2db33`. `git diff main --stat -- src/character/index.ts` tại W báo 5 dòng thêm, 10 dòng bớt. Theo điều kiện trong brief, chỉ áp dụng vào bản sao cô lập của K và main, không ghi đè K. **Cần áp dụng patch sau ghép để bật tính năng.**
- `tools/vrm/fixture.mjs:13` tạo fixture 1.0 từ skeleton S, thân và mặt LOD1 S/T, GLTFExporter, MToon, mắt, 4 biểu cảm, 6 chuỗi động. Không dùng mẫu CC0 làm nhân vật. `tools/vrm/optimize.mjs:143` dùng glTF-Transform NodeIO đọc và đối chiếu từng accessor sau nén, giữ chỉ mục VRM, WebP, meshopt, nạp lại với three-vrm và so các liên kết. Chỉ hợp nhất vật liệu 1.0 trùng hoàn toàn nếu an toàn, không đánh lại số vật liệu gắn biểu cảm hoặc bảng VRM 0.x. Tệp đích phải chưa tồn tại.
- `public/characters/vrm/README.md:1` hướng dẫn xuất, thử, đặt tệp. Không commit tệp .vrm, .env hoặc thư viện. `src/character/vrm/noel.webp` là dải len thêu cho hộp chọn tệp, Vite chỉ tải cùng phòng thử. Chọn đường dẫn này thay cho `public/textures/` vì brief W không cấp quyền ghi ở đó.

## Evidence

Node v24.18.0. Không cài vào node_modules chung. Các gói riêng của CLI được lấy từ cache có sẵn:

```text
npm install --prefix tools/vrm --offline --no-save --no-audit --no-fund --no-package-lock @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 sharp@0.35.6
added 9 packages in 2s
node tools/vrm/fixture.mjs assets-src/W-vrm/couple.vrm
VRM 1, 55 bones, 9 spring joints, 4 expressions, 1332620 bytes
node tools/vrm/optimize.mjs assets-src/W-vrm/couple.vrm assets-src/W-vrm/couple-small.vrm
before { bytes: 1332620, triangles: 10490, calls: 3 } after { bytes: 382404, triangles: 10490, calls: 3 }
Reload OK: VRM 1, 55 bones, 4 expressions, 9 spring joints, 3 MToon passes
node tools/vrm/optimize.mjs tools/vrm/fixtures/fleur.vrm assets-src/W-vrm/fleur-small.vrm
before { bytes: 12262060, triangles: 13405, calls: 16 } after { bytes: 1980100, triangles: 13405, calls: 16 }
Reload OK: VRM 0, 55 bones, 17 expressions, 24 spring joints, 21 MToon passes
node tools/vrm/optimize.mjs tools/vrm/fixtures/vulpek.vrm assets-src/W-vrm/vulpek-small.vrm
before { bytes: 10749628, triangles: 12061, calls: 21 } after { bytes: 1955164, triangles: 12061, calls: 21 }
Reload OK: VRM 0, 54 bones, 18 expressions, 47 spring joints, 27 MToon passes
```

Tham số cuối của CLI là độ phân giải mặt, `1024` (mặc định) hoặc `2048`. Số lượt vẽ CLI đếm primitive cơ sở, chưa cộng viền và bóng. Cả hai tệp của điều phối viên chỉ dùng để test, vẫn vượt giới hạn lượt vẽ. Không đưa vào `public` hoặc bản build. Không lấy số MB giảm để suy ra tăng FPS.

```text
node tools/gen-image.mjs assets-src/W-vrm/noel.png "Seamless tileable texture, top-down flat even lighting, no shadows, no text. Photoreal macro textile scan of deep wine burgundy merino wool with dense fine hand knit V stitches, embroidered Nordic eight-pointed champagne golden snowflake stars repeated in alternating offset rows, a few tiny ivory pearl-thread diamonds, mini intricate copper stitches. Luxury winter couture miniature, fine tactile fibers, beautiful delicate sparkle in the yarn, restrained, rich dark red negative space, no border, no garment shape, no folds, no perspective, fills the image edge to edge." opaque 1024x1024
saved assets-src/W-vrm/noel.png 3596792 bytes
python -c "from PIL import Image;img=Image.open('assets-src/W-vrm/noel.png');img.resize((672,672),Image.Resampling.LANCZOS).crop((0,226,672,446)).save('src/character/vrm/noel.webp',quality=85,method=6)"
```

Đã mở kiểm tra ảnh gốc và dải WebP 672x220, 60.054 byte.

Kết quả tại W, tất cả exit 0:

```text
node --test tools/vrm/vrm.test.mjs
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6452.07

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/three-vrm.module.min-Bbgv6ZIo.js  147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-UYXXMyYk.js                 619.30 kB │ gzip: 240.78 kB
✓ built in 433ms
```

Đo fixture ở `tools/vrm/runtime.mjs:25` bằng tổng geometry và group hiện hữu sau khi chạy `stage.update`, tính cả bóng dưới chân. Không phải đo GPU của toàn cảnh.

| Tier | Lượt vẽ | Tam giác | Viền |
| --- | ---: | ---: | --- |
| 0 | 4 | 10.492 | Tắt |
| 1 | 5 | 18.966 | Có |
| 2 | 5 | 18.966 | Có |

Đối chiếu tích hợp: bản W cũ chưa gọi hook nên không dùng riêng build W để chứng minh. Bản thử K đầu tiên thiếu `server/social-rules` trong thư mục trích xuất, gây lỗi tsc của social. Trích xuất lại đủ `server` và texture CSS rồi kiểm lại đạt, không đổi mã social. Lần đo sau dùng cùng snapshot main `e2064ae` trước và sau patch:

```powershell
$scratch='assets-src/W-vrm/round5'
New-Item -ItemType Directory -Path $scratch
git archive --format=tar -o assets-src/W-vrm/round5.tar e2064ae src server public/textures/P-type public/textures/story public/characters/her public/characters/him index.html package.json tsconfig.json vite.config.ts
tar -xf assets-src/W-vrm/round5.tar -C $scratch
git apply --check --directory=$scratch lanes/W-vrm/k-hook.patch
Push-Location $scratch
npx --offline vite build
ls dist/assets/*.js | measure -Sum Length
ls dist/assets/*.css | measure -Sum Length
Pop-Location
Copy-Item -Recurse src/character/vrm "$scratch/src/character/vrm"
git apply --directory=$scratch lanes/W-vrm/k-hook.patch
New-Item -ItemType Directory -Path "$scratch/tools/vrm"
Copy-Item tools/vrm/*.mjs "$scratch/tools/vrm"
Copy-Item -Recurse tools/vrm/fixtures "$scratch/tools/vrm/fixtures"
$env:NODE_PATH=(Resolve-Path tools/vrm/node_modules).Path
Push-Location $scratch
npm run typecheck
npx --offline vite build
ls dist/assets/*.js | measure -Sum Length
ls dist/assets/*.css | measure -Sum Length
node --test tools/vrm/vrm.test.mjs
Pop-Location
Remove-Item Env:NODE_PATH
```

```text
baseline: ✓ built in 1.21s
> tsc --noEmit
main types=0
dist/assets/index-Ch056pdg.js                   613.73 kB │ gzip: 238.20 kB
✓ built in 289ms
main build=0
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5586.0413
main tests=0
```

Tổng toàn bộ chunk JS 1.619.993 lên 1.635.991 byte (+15.998), CSS 50.180 lên 52.591 (+2.411), WebP +60.054. Tổng tăng 78.463 byte chưa gzip, không tính README. `git -C ../../christmas-tree apply --check "$((Get-Location).Path)/lanes/W-vrm/k-hook.patch"` exit 0, chỉ đọc.

## Not verified / risks

- Không mở trình duyệt hoặc dev server theo `lanes/coord.md`. `idle.webp`, `run.webp`, `portrait.webp` là ảnh đối chiếu CPU đã xem, không phải screenshot trình duyệt. `node assets-src/W-vrm/poses.mjs` (script tạm cục bộ) lấy vertex đã skin/morph và camera từ stage, cắt giữa khung hình, tô texture với ánh sáng xấp xỉ. Không chứng minh shader MToon WebGL, giao diện, ghép làng, lưu PNG, thao tác điện thoại hoặc 60 FPS.
- Mẫu CC0 quá nhiều vật liệu nên chỉ xem được trong phòng thử. Số lượt vẽ và tam giác không giảm khi nén các mẫu này. Trên bản chơi, nếu quá 5 lượt hoặc 24.998 tam giác sau khi bỏ viền, loader trả `null` và K dùng dự phòng. Chưa có hai tệp cá nhân. Giữ nguyên nhánh dự phòng cũ của K, kể cả đường dẫn `.vrm` cũ nếu tồn tại sau khi Blender thất bại.
- CLI dành cho bản xuất VRoid gốc đóng gói một buffer. Không nén lại meshopt, Draco, KTX2 hay tệp tham chiếu ngoài. Thư viện CLI và mẫu 0.x không nằm trong commit W. Nếu thiếu mẫu CC0, hai test tương ứng tự skip.

## Requests to coordinator

1. Sau khi ghép W vào main có K round 5, chạy `git apply --check lanes/W-vrm/k-hook.patch` rồi `git apply lanes/W-vrm/k-hook.patch`. Patch chỉ chạm `src/character/index.ts`. Kiểm tra lại typecheck và build tại nhánh ghép.
2. Dùng bản thử `assets-src/W-vrm/couple-small.vrm` trong worktree W hoặc tạo lại bằng CLI. Xem `?vrm` và bảng debug trên desktop và điện thoại ngang, thử đổi tệp, chuyển động, biểu cảm, xoay, cận mặt, lưu PNG, chụp màn hình thật. Kiểm tra riêng thứ tự VRM cá nhân hợp lệ, GLB, nhân vật dự phòng khi tệp vắng hoặc hỏng. Không đưa hai mẫu CC0 lên trang.
