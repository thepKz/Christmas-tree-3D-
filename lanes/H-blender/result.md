# Lane H-blender result

## Done (what, where: file:line)

- [Quà dưới gốc](preview-gifts.png): `tools/blender/gifts.py:31`, `:88`, `:143`, `:191`, `:222`. Năm hộp có nắp rời, một hộp tròn, tết viền, dây satin dày 1,24 mm, bốn vòng nơ uốn xoắn, hai đuôi cắt chữ V, thẻ xỏ dây và dấu sáp. Bake AO cả cụm lên hai atlas màu giấy bằng Cycles, 12 mẫu.
- [Nhà gỗ](preview-cabin.png): `tools/blender/cabin.py:90`, `:198`, `:230`. Các lớp gỗ tròn lộ vân đầu, hiên, đèn, kính có rèm, vòng nguyệt quế, bậc thang, củi, mái phủ tuyết, băng rủ và ống khói. `window_emissive` dùng chung nguồn sáng 5.8 cho cửa và đèn.
- [Thông nền](preview-pine.png): `tools/blender/pine.py:10`, `:51`. 12 tầng nhánh phân đôi lệch góc, thẻ lá gấp có tuyết và không tuyết, MASK hai mặt ngưỡng 0.39, tuyết nổi và thân thuôn. Đã thay phiên bản thử thưa, tuyết quá góc cạnh và có thẻ chạm đất trước thân.
- `tools/blender/sources.py:46` gọi công cụ astra-local của repo; `tools/blender/textures.py:20` ghép bản đồ từ bảy ảnh đã mở kiểm tra. `tools/blender/model.py:44` gom hình học theo vật liệu, `tools/blender/build.py:14` đưa về gốc giữa đáy và xuất. `tools/blender/verify.py:33` đo lại, `:82` render. [Thông số tích hợp](../../public/models/README.md) kèm tọa độ ống khói.

## Evidence

### Ảnh và dựng hình

Chạy từ gốc worktree với Blender 5.1.2, Pillow 12.3.0, NumPy 2.5.4, Node v24.18.0, glTF Transform 4.5.1. Ảnh gốc và trung gian ở `assets-src/H-blender` (gitignored). Lần đầu sinh sáu ảnh, sau đó gọi riêng `node tools/gen-image.mjs assets-src/H-blender/snowy.png "<PROMPTS['snowy']>" transparent 1024x1024` để cải thiện tuyết. Lệnh dưới đã gộp cả bảy prompt, tối đa ba request đồng thời, bỏ qua tệp đã có. Sinh lại ảnh mới không đảm bảo trùng từng pixel.

```powershell
python tools/blender/sources.py
python tools/blender/textures.py
$blender = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/build.py -- cabin pine gifts
```

```text
saved assets-src\H-blender\foil.png 3416453 bytes
saved assets-src\H-blender\wine.png 2272227 bytes
saved assets-src\H-blender\tartan.png 3488594 bytes
saved assets-src\H-blender\cedar.png 2902974 bytes
saved assets-src\H-blender\kraft.png 3219872 bytes
saved assets-src\H-blender\spray.png 2505639 bytes
saved assets-src/H-blender/snowy.png 2338356 bytes
SOURCE cabin 13364 triangles, offset (0.006795, -0.680101, -0.004)
SOURCE pine 3752 triangles, offset (-0.074364, -0.036493, 0.0)
AO letterpress samples 12 mean 0.4639
AO gilt_fans samples 12 mean 0.2681
SOURCE gifts 20918 triangles, offset (0.030021, -0.058756, 8e-05)
```

### GLB và nhập lại

```powershell
$base='assets-src/H-blender'
foreach($name in 'gifts','cabin','pine'){
  npx --yes @gltf-transform/cli@4 optimize "$base/$name.glb" "public/models/$name.glb" --compress meshopt --texture-compress webp --texture-size 1024
  npx --yes @gltf-transform/cli@4 copy "public/models/$name.glb" "$base/$name-decoded.glb"
  npx --yes @gltf-transform/cli@4 validate "$base/$name-decoded.glb"
}
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/verify.py -- gifts cabin pine
```

Blender không mở trực tiếp Meshopt: `Error: Extension EXT_meshopt_compression is not available on this addon version`. Lệnh `copy` giải nén **chính GLB trong public**, không dùng bản nguồn trước tối ưu. Đã so node, vật liệu và số phần tử từng thuộc tính thay vì so ID accessor do CLI đánh lại chỉ số. Nhập có WebP, kiểm số tam giác và min/max theo tọa độ thế giới. Cả ba bản giải nén trả `info: No errors found.` và `info: No warnings found.`. Đã mở cả ba ảnh Eevee cuối. Trích log (exit 0):

```text
info: gifts.glb (3.38 MB) → gifts.glb (427.96 KB)
info: cabin.glb (2.54 MB) → cabin.glb (362.82 KB)
info: pine.glb (948.66 KB) → pine.glb (220.55 KB)
GLB gifts 427964 bytes 174942 image bytes 4 draws ['letterpress', 'gilt_fans', 'satin', 'seals_and_braid']
IMPORTED gifts 20647 tris, Y-up min [-0.5902, 0.0, -0.37851] max [0.5902, 0.41734, 0.37851]
MAPS [('gilt_fans-baked', (1024, 1024)), ('letterpress-baked', (1024, 1024)), ('silk', (256, 128))]
GLB cabin 362824 bytes 215148 image bytes 2 draws ['winter_cedar', 'window_emissive']
IMPORTED cabin 13328 tris, Y-up min [-3.76503, -0.00015, -3.68505] max [3.76503, 6.17865, 3.68505]
MAPS [('hearth', (512, 512)), ('timber', (1024, 1024))]
GLB pine 220552 bytes 158928 image bytes 3 draws ['pine_needles', 'pine_bark', 'pine_snow']
IMPORTED pine 3752 tris, Y-up min [-2.02227, 0.0, -2.10018] max [2.02227, 6.79, 2.10018]
MAPS [('needles', (512, 1024))]
TOTAL image bytes: 549018
```

Ngân sách một lượt vẽ màu, không tính bóng hoặc hậu kỳ. GLB tĩnh không thay đổi theo tier. Đếm từ primitive và số chỉ mục / 3, không phải số đo GPU. Chính xác **37727 tam giác, 9 draw** nếu mỗi mẫu xuất hiện một lần. Các ví dụ dưới giả định một cụm quà, một nhà và ba nhóm instance thông, không phải cấu hình đã cài ở lane D.

| Tier | Quà draw/tri | Nhà draw/tri | Mỗi cây draw/tri | Ví dụ số cây | Tổng draw/tri |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 | 4/20647 | 2/13328 | 3/3752 | 6 | 9/56487 |
| 1 | 4/20647 | 2/13328 | 3/3752 | 20 | 9/109015 |
| 2 | 4/20647 | 2/13328 | 3/3752 | 60 | 9/259095 |

### TypeScript và Vite

```text
> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit 0

> npx vite build
transforming...
✓ 21 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.79 kB │ gzip:   0.47 kB
dist/assets/index-6Kxp8DJy.css    0.87 kB │ gzip:   0.51 kB
dist/assets/index-diBP1lfx.js   958.39 kB │ gzip: 274.61 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 319ms
vite exit 0
```

`(Get-ChildItem dist -Recurse -File | Measure-Object Length -Sum).Sum`: 2345120 trước, 3358398 sau. +1013278 byte gồm 1011340 byte GLB và 1938 byte README. JS/CSS không đổi tên hash hay dung lượng (+0 byte), cảnh báo chunk 900 kB không do mô hình. `Get-FileHash` SHA-256 khớp giữa `public/models` và `dist/models` cho cả bốn tệp.

Kiểm thêm ngay trên GLB của bản build bằng `node --input-type=module -e` với đoạn sau, không mở trình duyệt:

```js
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {readFileSync} from 'node:fs';
await MeshoptDecoder.ready;
for (const name of ['gifts','cabin','pine']) {
  const file = readFileSync('dist/models/'+name+'.glb');
  const end = 20 + file.readUInt32LE(12);
  const glb = JSON.parse(file.subarray(20,end));
  let views = 0;
  for (const view of glb.bufferViews) {
    const ext = view.extensions?.EXT_meshopt_compression;
    if (!ext) continue;
    const offset = end+8+(ext.byteOffset||0);
    const buffer = new Uint8Array(ext.count * ext.byteStride);
    MeshoptDecoder.decodeGltfBuffer(buffer,ext.count,ext.byteStride,file.subarray(offset,offset+ext.byteLength),ext.mode,ext.filter);
    if (buffer.length !== view.byteLength) throw Error(name);
    views++;
  }
  if (!views) throw Error(name);
  console.log(name,views,'Meshopt bufferViews decoded');
}
```

```text
gifts 16 Meshopt bufferViews decoded
cabin 9 Meshopt bufferViews decoded
pine 11 Meshopt bufferViews decoded
```

## Not verified / risks

- Chưa kiểm web, FPS, bóng, bloom hoặc tải mạng trên máy thật. Theo quy ước không chạy trình duyệt hay dev server. Ánh sáng và nền preview chỉ trong Eevee. Thông là mẫu nền, thấy cạnh thẻ nếu soi sát.
- Blender cảnh báo sampler khi cùng một ảnh được dùng cho màu và alpha. GLB cuối có đúng một texture lá, MASK hai mặt, đã xem sau khi nạp lại. UV lặp dọc satin vượt 0..1 nên CLI giữ UV đó ở độ chính xác float. Không ảnh hưởng giới hạn byte.

## Requests to coordinator

- Không cần đổi hợp đồng. Khi tích hợp, giữ ma trận con do lượng tử hóa, offset cụm quà về phía trước thân và kiểm lại ngưỡng sáng theo `uReveal`. Với tier 0, 20 cây đầy đủ cộng quà và nhà đã là 109015 tam giác trước cả nền, vượt 60000 của lane D. Dùng ít cây gần và nền xa thay thế. Đo lại `renderer.info` và tốc độ trên điện thoại.
