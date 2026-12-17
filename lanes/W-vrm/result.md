# Lane W-vrm result

## Done (what, where: file:line)

- Bản kiểm tra ngày 17/12/2026 trên `lane/w-vrm`, nền `75cd91e`. K6 `1e7741c` và T2 `52f7aab` đã ở trong lịch sử nhánh. Đã kiểm `git merge-base --is-ancestor` cho từng SHA, cả hai exit 0. Không cần merge riêng T, không áp lại `lanes/W-vrm/k-hook.patch` của vòng trước. Không sửa tệp K, T, cấu hình triển khai hay manifest chung.
- `src/character/index.ts:40` của K ưu tiên VRM cá nhân, sau đó gọi loader Blender của K, giữ đường VRM cũ của K và nhân vật dự phòng. `src/character/index.ts:73` mở `?vrm`, `:80` gắn liên kết khi bật debug. `src/character/vrm/preview.ts:21` xử lý chọn/thả tệp cục bộ, đi, chạy, nhảy, biểu cảm, chớp mắt, xoay, cận mặt, PNG. `public/characters/vrm/README.md:3` hướng dẫn thử và xuất, `:24` hướng dẫn nén.
- `src/character/vrm/index.ts:120` và `:185`: kiểm HTTP, loại phản hồi dạng văn bản, magic glTF, phiên bản, chiều dài GLB và chunk JSON trước khi gọi parser. Lỗi thông thường trả `null`, ghi một dòng info cho mỗi lần thất bại, không ghi nội dung phản hồi. Hủy chủ động giữ AbortError theo hợp đồng, hook của K bắt lỗi. `tools/vrm/vrm.test.mjs:97` kiểm cả HTML gắn sai MIME, tệp cụt, 206, 404, offline, parser từ chối và tải thành công trở lại. Tám phản hồi hỏng không gọi `parseAsync` lần nào. Không tái hiện được lỗi uncaught ban đầu trên bản gốc bằng các ca test sẵn có.
- `src/character/vrm/stage.ts:36` dùng cùng `tuneMToon` với chế độ chơi thay vì sao chép shader. Mặt shift/toony 0,28/0,86, tóc 0,03/0,92. `src/character/vrm/index.ts:28` và `:44` giữ màu mắt và bản đồ bóng riêng, chỉnh ánh viền theo `uReveal`, vật liệu, khoảng cách, FOV và tier. Không giả định VRM có SDF. Xương chuẩn, biểu cảm, look-at và spring vẫn do three-vrm và lớp chuyển động K cập nhật.
- `tools/vrm/fixture.mjs:13` tạo VRM 1.0 bằng GLTFExporter trên rig S, nhận `Face` cùng `eye_over` hoặc `FaceBrows`. Điều phối đã lấy thay đổi tên của K vào `9c672ac`. W kiểm chớp mắt trên lớp thứ hai và giữ màu đỉnh riêng của bộ Winter bằng cờ `useVertexTint`. Lần dựng đầu cho tóc xám và bốt trắng. Khi bật màu, MToon 3.6.1 nhân RGB với vec4 của Three r187 làm lỗi biên dịch. Đã giới hạn sửa `.rgb` ở material chủ động bật cờ, không sửa thư viện. Bốn ảnh bên dưới là lần dựng lại sau sửa.
- `tools/vrm/optimize.mjs:58` và `:150`: bảo toàn bản đồ bóng mặt và mặt nạ MToon, nhận nguồn WebP có sẵn, giữ gộp material trùng an toàn, WebP, Meshopt, đối chiếu accessor bằng glTF-Transform và nạp lại. `tools/vrm/vrm.test.mjs:58` kiểm mặt 2048 và dữ liệu mask từng pixel. Không giảm đa giác hoặc gộp các primitive khác nhau.
- `src/character/vrm/noel.webp` và `src/character/vrm/preview.css:47`: thay dải lặp bằng toàn cảnh làng tuyết thêu trên nhung đỏ, chỉ tải trong phòng thử. Đúng phạm vi W, không ghi sang public/textures. Đã xem ảnh gốc, ảnh nén và ảnh GPU.

## Evidence

Node v24.18.0. Dùng sẵn CLI cục bộ `tools/vrm/node_modules` với `@gltf-transform/core` và `@gltf-transform/extensions` 4.5.1, `sharp` 0.35.6. Không chạy npm ci, không cài thư viện vào dự án. Các đường dẫn `assets-src/W-vrm/w2` là đầu ra hoặc dụng cụ đo cục bộ, không đóng gói.

```text
node --test tools/vrm/vrm.test.mjs
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5404.6969

node --test tools/vrm/vrm.test.mjs src/character/*.test.mjs
ℹ tests 28
ℹ suites 0
ℹ pass 28
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8119.4245

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/three-vrm.module.min-Bujx-irF.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BMdUK1go.js                   651.76 kB │ gzip: 251.09 kB
✓ built in 506ms
```

Cả bốn lệnh exit 0. `git diff --check 75cd91e` sạch. `Get-ChildItem dist -Filter *.vrm -Recurse` không có tệp. Hai mẫu CC0 chỉ được đọc để kiểm, không chép vào public. Kiểm tĩnh `deploy/nginx.conf:44` có `try_files $uri =404;` cho `/characters/` và `/models/`, `:50` cũng có cho `/gift/`. Đã so regex với cả hai đường dẫn VRM và hai GLB, cả bốn đều khớp. Không đổi nginx.

### Fixture, nén và nạp lại

```text
node tools/vrm/fixture.mjs assets-src/W-vrm/w2/final.vrm
VRM 1, 55 bones, 9 spring joints, 4 expressions, 1461664 bytes
node tools/vrm/optimize.mjs assets-src/W-vrm/w2/final.vrm assets-src/W-vrm/w2/final-min.vrm
before { bytes: 1461664, triangles: 11842, calls: 3 } after { bytes: 425724, triangles: 11842, calls: 3 }
Reload OK: VRM 1, 55 bones, 4 expressions, 9 spring joints, 4 MToon passes
node tools/vrm/optimize.mjs tools/vrm/fixtures/fleur.vrm assets-src/W-vrm/w2/fleur-min.vrm
before { bytes: 12262060, triangles: 13405, calls: 16 } after { bytes: 1980100, triangles: 13405, calls: 16 }
Reload OK: VRM 0, 55 bones, 17 expressions, 24 spring joints, 21 MToon passes
node tools/vrm/optimize.mjs tools/vrm/fixtures/vulpek.vrm assets-src/W-vrm/w2/vulpek-min.vrm
before { bytes: 10749628, triangles: 12061, calls: 21 } after { bytes: 1955164, triangles: 12061, calls: 21 }
Reload OK: VRM 0, 54 bones, 18 expressions, 47 spring joints, 27 MToon passes
```

Số liệu CLI là primitive gốc. Bảng dưới là tổng mesh và group hiển thị bằng `tools/vrm/runtime.mjs` sau `stage.update`, tính cả bóng dưới chân và viền. Mỗi ô là lượt vẽ / tam giác cho một nhân vật. Với bản cũ, trích `public/characters/her/face_lod1.glb` từ `d803328` vào bản sao cô lập của `75cd91e` có mã W mới. `node --test assets-src/W-vrm/w2/legacy-check/tools/vrm/vrm.test.mjs` với `NODE_PATH` trỏ tới `tools/vrm/node_modules`: 10 pass, 0 fail, 0 skip.

| Mặt | Tier 0 | Tier 1 | Tier 2 |
| --- | ---: | ---: | ---: |
| T2 eye_over | 4 / 11.844 | 5 / 21.690 | 5 / 21.690 |
| FaceBrows | 4 / 11.864 | 5 / 21.710 | 5 / 21.710 |

### Ảnh GPU 667 × 375, tier 1

[Phòng thử](fitting-667.webp) | [Cận mặt](close-667.webp) | [Xoay khi chạy](turn-667.webp) | [Đi bộ](walk-667.webp)

`python assets-src/W-vrm/w2/capture.py flow` exit 0. Đo với WebGLRenderer r187, cầu nối cục bộ tới EGL/ANGLE OpenGL ES 3.0 trên RTX 3060, không mở trình duyệt. `flow.mjs` đóng gói `src/character/index.ts` qua Rolldown, thay DOM và fetch, chạy `createCharacter` thật với `?vrm`, tệp lỗi, thả fixture, biểu cảm, xoay và dispose, rồi gọi lại với `mode:change` walk, phím S. Đầu vào `winter-min.vrm` trùng `final-min.vrm` theo `git hash-object` (`485f68c8edfee87a7559d2face580c554cd55951`). Khung hình thật qua glReadPixels, nền trơn để soi từng nhân vật, không ghép HUD. Dùng ánh trăng và fill theo sky.ts. Ẩn người thứ hai khi chụp walk để đo riêng W. Camera cận cắt bóng khỏi khung. Dòng cảnh báo float do cầu nối không cung cấp extension, phép đo dùng framebuffer thường.

```text
THREE.WebGLRenderer: EXT_color_buffer_float extension not supported.
fitting { frame: 1, calls: 5, triangles: 21690, points: 0, lines: 0 }
close { frame: 2, calls: 4, triangles: 21688, points: 0, lines: 0 }
turn { frame: 3, calls: 5, triangles: 21690, points: 0, lines: 0 }
preview status: VRM 1 / 21.688 tam giác / 4 lượt vẽ
[VRM] him.vrm: phản hồi không phải tệp nhị phân. Dùng nhân vật dự phòng.
requests: [
  '/gift/characters/vrm/her.vrm',
  '/gift/characters/vrm/him.vrm',
  '/gift/characters/him/skeleton.json',
  '/gift/characters/him/him_lod1.glb',
  '/gift/characters/him/face_lod1.glb'
] her { calls: 5, triangles: 21690 } him { calls: 6, triangles: 22918 }
walk { frame: 4, calls: 5, triangles: 21690, points: 0, lines: 0 }
bad file -> drop -> pose -> dispose -> VRM first + SPA fallback to Blender: OK
```

### Texture và bundle

```text
node tools/gen-image.mjs assets-src/W-vrm/w2/village.png "Extreme macro photoreal couture Christmas wool tapestry, full bleed deep cranberry burgundy felt. One tiny richly embroidered winter panorama runs horizontally across the entire CENTER of fabric like the decorative hem on a handmade vintage velvet dress. All imagery inside the central horizontal third, very wide low skyline, clean dark burgundy negative space above and below. A pair of snow-dusted miniature Alpine chalets with warm honey-lit windows, a single evergreen Christmas tree with a gold star, winding ivory thread snowdrifts, clusters of fine champagne-gold metallic thread firs and a dusting of tiny cross-stitch stars toward both sides. Exactly straight-on, sharp raised silk stitches, fine hair and velvet nap, cinematic warm highlights, detailed tactile embroidery on deep red. No people, no text, no frame, no logos, no mockup, no watermark." opaque 1536x1024
saved assets-src/W-vrm/w2/village.png 3043607 bytes
```

Astra-local trả ảnh 2172 × 724. Sharp cắt dọc từ 17%, giữ 58% chiều cao, resize ngang 960 px, WebP q84: 960 × 186, 58.722 byte, giảm 1.332 byte. Kiểm CSS `impeccable.cmd detect --json src/character/vrm/preview.css` trả `[]`.

Đo riêng thay đổi W bằng cách dùng cùng thư mục nguồn trước và sau, không so hai lần build khác đường dẫn. Không tính README, ảnh kiểm tra hoặc cache. JS +1.069, CSS +36, WebP -1.332, tổng **-227 byte** chưa gzip.

```powershell
$folder='assets-src/W-vrm/w2/reference'
git archive --format tar -o assets-src/W-vrm/w2/reference.tar 75cd91e src server public/textures index.html package.json tsconfig.json vite.config.ts
tar -xf assets-src/W-vrm/w2/reference.tar -C $folder
Push-Location $folder
npx --offline vite build
Pop-Location
Copy-Item src/character/vrm/* $folder/src/character/vrm/
Push-Location $folder
npx --offline vite build --outDir after
foreach($out in @('dist','after')) { foreach($suffix in @('js','css','webp')){echo "$out $suffix $((ls $out/assets/*.$suffix | measure Length -Sum).Sum)"}}
Pop-Location
```

```text
dist js 1688421
dist css 68151
dist webp 377950
after js 1689490
after css 68187
after webp 376618
```

## Not verified / risks

- Quy tắc điều phối số 9 cấm browser/dev server. Ảnh EGL không phải screenshot trình duyệt. Chưa xác nhận cảnh làng đầy đủ, postprocessing, HUD, tải PNG từ nút, thao tác cảm ứng, HTTP thật hay 60 FPS trên điện thoại. Chưa có hai tệp VRoid cá nhân. Không phát hành hai mẫu CC0, chúng vượt giới hạn lượt vẽ.
- Máy dùng lại thư viện CLI đã có. Nếu chưa có, từ cache: `npm install --prefix tools/vrm --offline --no-save --no-audit --no-fund --no-package-lock @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 sharp@0.35.6`. Không áp dụng cho node_modules chung. Tệp CLI đích phải chưa tồn tại.

## Requests to coordinator

- Không cần áp lại các patch hook/fixture/preview. Sau ghép W, kiểm `?debug=perf` và `?vrm` ngang 667 × 375 trên trang đầy đủ. Dùng fixture nén kiểm chọn/thả, cận, xoay, chớp mắt, PNG và đi bộ. Xác minh HTTP 404 cho tệp thiếu trên máy chủ thật. Chỉ đưa bản VRoid cá nhân được duyệt vào `public/characters/vrm/`.
