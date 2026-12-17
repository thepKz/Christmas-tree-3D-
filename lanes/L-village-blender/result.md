# Lane L-village-blender result

## Done (what, where: file:line)

- [Nhà](preview-houses.png): `tools/blender/village/houses.py:142` dựng 8 mẫu hai hoặc ba tầng với bộ khung gỗ, đá chân tường, cửa chớp, áp mái, ban công, ống khói và các biến thể tháp, mái đôi, mái ngang. `tools/blender/village/architecture.py:16` dựng vòng lá và nơ, `:111` dựng lớp tuyết, băng rủ và điểm treo đèn.
- [Nhà thờ](preview-church.png): `tools/blender/village/church.py:8` kính hoa hồng 12 cánh, `:59` chuông đồng rỗng, quả lắc và đòn treo ở tháp vòm mở, `:106` thân nhà thờ.
- [Chợ](preview-market.png) và [vật dụng](preview-street.png): `tools/blender/village/market.py:257` tạo bốn quầy, đèn, ghế, hàng rào, cột chỉ đường và giếng. `:84` tạo nồi rượu nóng và `steam_03`.
- [Quảng trường](preview-plaza.png): `tools/blender/village/plaza.py:11` đĩa r = 14 m, vân đá xếp quạt, vòng chân cây, hoa gió, 8 đoạn tường có lối đi và tuyết đọng.
- `tools/blender/village/sources.py:38` dùng astra-local, `tools/blender/village/textures.py:23` tạo atlas màu, normal và phản xạ. `tools/blender/village/craft.py:235` bake AO bằng BVH 16 tia cosine mỗi góc mặt vào `COLOR_0`, thêm ánh hắt gần kính và đèn. Không cần AO động. `tools/blender/village/build.py:13` xuất GLB, `tools/blender/village/package.py:12` nén, `tools/blender/village/verify.py:38` kiểm nhập, `:173` dựng Eevee.
- `public/models/village/README.md:1` liệt kê kích thước, collider gợi ý, lượt vẽ, số tam giác từng mẫu, vật liệu, tên điểm neo và cách dựng lại. Không sửa mã runtime, không thêm dependency của ứng dụng.

## Evidence (exact commands + output tail; draw calls / triangles per tier; bundle size delta)

Chạy ở nhánh `lane/l-village-blender`, Blender 5.1.2 headless, glTF Transform CLI 4.5.1. Lệnh từ gốc repo, lượt cuối dùng cache npm đã có. Đã mở bảng ảnh nguồn trước khi ghép atlas.

```powershell
python -X utf8 -B tools/blender/village/sources.py
```

```text
saved C:\Users\Admin\Desktop\JOB\ct-lanes\L-village-blender\assets-src\L-village-blender\ashlar.png 4341267 bytes
saved C:\Users\Admin\Desktop\JOB\ct-lanes\L-village-blender\assets-src\L-village-blender\setts.png 4164106 bytes
saved C:\Users\Admin\Desktop\JOB\ct-lanes\L-village-blender\assets-src\L-village-blender\oak.png 3225930 bytes
saved C:\Users\Admin\Desktop\JOB\ct-lanes\L-village-blender\assets-src\L-village-blender\gesso.png 3398222 bytes
saved C:\Users\Admin\Desktop\JOB\ct-lanes\L-village-blender\assets-src\L-village-blender\hearth.png 3292332 bytes
```

```powershell
$exe='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$env:npm_config_offline='true'
python -B tools/blender/village/textures.py
& $exe -b --factory-startup --python-exit-code 1 -P tools/blender/village/build.py --
python -X utf8 -B tools/blender/village/package.py
& $exe -b --factory-startup --python-exit-code 1 -P tools/blender/village/verify.py --
python -B tools/blender/village/sheets.py
```

Trích nhật ký bake, kiểm định và nhập lại:

```text
AO house_01_body 16 rays/corner, min/mean 0.153 0.564
AO church_body 16 rays/corner, min/mean 0.127 0.56
AO stall_03_body 16 rays/corner, min/mean 0.124 0.606
AO plaza_body 16 rays/corner, min/mean 0.124 0.493
PACKED houses 1475652
info: No errors found.
PACKED church 613448
info: No errors found.
PACKED market 698640
info: No errors found.
PACKED plaza 1014144
info: No errors found.
VERIFIED houses 1475652 bytes 177254 texture bytes 66870 triangles 16 draws [('alpine', 768), ('alpine_normal', 512), ('light', 512), ('response', 64)]
VERIFIED church 613448 bytes 177254 texture bytes 24128 triangles 2 draws [('alpine', 768), ('alpine_normal', 512), ('light', 512), ('response', 64)]
VERIFIED market 698640 bytes 177254 texture bytes 28704 triangles 15 draws [('alpine', 768), ('alpine_normal', 512), ('light', 512), ('response', 64)]
VERIFIED plaza 1014144 bytes 679054 texture bytes 16476 triangles 2 draws [('alpine', 768), ('alpine_normal', 512), ('paving', 1024), ('paving_normal', 1024), ('response', 64)]
TEXTURES 1210816 bytes
```

Blender nhập bản `copy` đã giải nén Meshopt từ từng GLB public. So sánh node, vật liệu và topology với GLB nén, kiểm tên gốc, điểm neo, WebP, bbox, giới hạn và số tam giác nhập lại. Kiểm độc lập trong Node bằng `MeshoptDecoder.decodeGltfBuffer` đi kèm Three.js trên bốn tệp nén, kiểm chỉ số đỉnh và tọa độ hữu hạn: `{ draws: 35, tris: 136178, size: 3801884, groups: 19, views: 141 }`.

| Tier | Cách đếm hình học tĩnh trước culling, không tính pass bóng | Lượt vẽ | Tam giác |
|---|---|---:|---:|
| 0 | Ví dụ vòng trong: nhà 01 đến 04, plaza, một lamp_post và một bench | 13 | 52408 |
| 1 | Một bản mỗi mẫu, 19 gốc | 35 | 136178 |
| 2 | Một bản mỗi mẫu, 19 gốc | 35 | 136178 |

Đây là phép cộng primitive từ GLB, không phải đo toàn cảnh lane M. Cùng tệp cho mọi tier. Nhà cao nhất về số tam giác là `house_03` với 8988/18000, chợ là `stall_04` với 6838/8000. Trọng lượng WebP tính cả bản lặp 1210816/2500000 byte. Tổng bốn GLB +3801884 byte, README +5307 byte, ảnh preview không nằm trong public. Kiểm `Get-FileHash` cho cả năm tệp public trùng bản trong `dist/models/village`. SHA-256 JS và CSS trùng build trước khi thêm GLB, chênh lệch 0 byte.

Các lỗi đã xử lý: bản nhà ban đầu vượt 1,5 MB nên bỏ mặt khuất của nẹp, giảm UV dư và nén riêng Meshopt. Chỗ lá trùng mặt làm Blender loại tam giác khi nhập lại đã sửa ở hình học nguồn. Kiểm kích thước ảnh trước `has_data` để Blender thực sự nạp ảnh. Đã xem lại 5 ảnh cuối sau khi chỉnh cửa nhà thờ bị viền tuyết chắn, kính màu, hướng bánh gừng, bờ tuyết và khung hình.

`npm run typecheck` (exit 0):

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` (exit 0):

```text
vite v8.4.4 building client environment for production...
transforming...
✓ 61 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index-D0UBxksf.js   1,210.54 kB │ gzip: 363.81 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 302ms
```

## Not verified / risks

- Không chạy trình duyệt, dev server hay đo FPS điện thoại theo quy tắc lane. Eevee có đèn bổ trợ, mặt tuyết và glow để duyệt mẫu, không phải hình từ shader web. Chưa kiểm tích hợp collider, độ sáng khi bật bloom, khói hoặc LOD trong cảnh chính.
- `validate` trên bốn GLB đã giải nén không có lỗi, có 20 cảnh báo `MESH_PRIMITIVE_GENERATED_TANGENT_SPACE` do normal map dùng tiếp tuyến tính lúc render và 4 thông tin `IMAGE_NPOT_DIMENSIONS` cho atlas 768. Kiểm normal map dưới WebGL2 sau tích hợp. Blender cũng báo dùng chung sampler cho các kênh metallic/roughness và cảnh báo API `use_nodes` sẽ đổi ở Blender 6. Vite cảnh báo chunk JS 900 kB, không tăng so với trước lane.
- Ảnh nguồn giữ cục bộ, không commit. Sinh lại bằng mô hình có thể làm thay đổi kích thước ảnh và byte GLB. Chạy lại kiểm tra giới hạn nếu thay texture.

## Requests to coordinator

Không cần đổi contract. Lane M lấy đúng node gốc, giữ `*_body` transform và `COLOR_0`, gom/instance theo vật liệu, dùng `lights_*`, `steam_03`, `smoke_*` và `wall_*`. Kiểm lối vào quảng trường và mặt lát cao 0,032 m, tránh để bề mặt tuyết của địa hình che mất đá lát. Đo lại khi nhân số nhà và thêm hiệu ứng.
