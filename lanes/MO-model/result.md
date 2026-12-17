# Lane MO-model result

## Done (what, where: file:line)

**Đạt kiểm tra mô hình ngoại tuyến. Chưa nghiệm thu trong game.** Mốc nguồn `2decead` trên `lane/mo-model`. MO xử lý trực tiếp các phần do bộ dựng S/T/X sinh ra trong bộ nhớ và xuất dữ liệu hiệu chỉnh riêng. Không ghi đè GLB, mã nguồn hay runtime của lane khác.

- `tools/blender/audit.py:29` dựng lại thân, tóc, hai phần mặt ở hai LOD và tất cả 10 GLB trang phục. `:110` ghép nêm quanh miệng thành quad, chia nắp chẵn, gắn cứng nắp lẻ của tay áo để không uốn nắp. `:142` chỉnh da găng, tóc mai, tóc gáy và trọng số. `:168` kiểm transform của node mesh GLB chứa từng phần. `:189` kiểm BMesh nguồn trước khi tách UV, không tính đường may là đỉnh trùng.
- [Trước](before.csv) và [sau](after.csv): 566 lượt kiểm từng phần. 62 phần có mặt không phải quad tại vùng nhiều xương trước chỉnh, 0 sau chỉnh. Không phát hiện lỗ, cạnh sai, đỉnh không manifold, đỉnh trùng trong ngưỡng 0,1 micromét hay mặt diện tích bằng 0 ở nguồn. Kiểm hình học gốc theo polygon, không suy quad từ GLB tam giác. Các nắp cứng ngoài vùng biến dạng vẫn có thể là đa giác.
- `tools/blender/audit.py:63` và [bảng va chạm](contacts.csv): kiểm BVH sau skin và corrective ở tư thế giơ tay, ngồi xổm, ngồi, ôm và nghiêng hôn. 2 người × 2 LOD × (áo gốc + 5 bộ) × 5 tư thế = 120 mẫu mỗi lượt, 6.840 cặp. 6.011 giao polygon trước và 0 sau trong nhóm đo. Tư thế nghiêng hôn là mẫu riêng, không phải clip mới trong GLB.
- `lanes/MO-model/pack.mjs:11` dùng chính độ lượng tử của S/X để đối chiếu đỉnh, loại mặt chồng sau rút gọn. `distance.mjs:20` kiểm dấu vân tay vị trí, chỉ mục, thứ tự khớp trước khi áp dữ liệu. Sửa tổng 256/255 của trọng số áo UNORM8. `:69` mở tay tối đa 7° khi hạ tay cạnh áo xòe. `:81` bảng xương dùng chung và chuyển khoảng cách có ngưỡng trễ. Dữ liệu nhị phân không chứa texture hoặc mã chạy.
- `textile.mjs:19` trộn vân cashmere astra-local vào ô vải. `studio.py:37` render Blender EEVEE từ nguồn đã hiệu chỉnh; `sheets.py:48` ghép bảng. Đã xem mẫu dệt và các bảng, sửa phông tiếng Việt, kiểm lại. [Công Túa](her/Technical_Notes.md) và [Anh](him/Technical_Notes.md) có thông số, các góc 0°, 30°, 90°, 180°, bảng pose và đối chiếu ảnh mẫu. [Chiều cao](renders/height.webp) đo không mũ, cùng thước.

## Evidence (exact commands + output tail; draw calls / triangles per tier; bundle size delta)

Chạy từ gốc worktree, Node 24.18.0, Blender 5.1.2. Mẫu PNG chỉ ở `assets-src/MO-model/`. Có thể bỏ lệnh sinh ảnh khi dựng lại với WebP đã commit.

```text
node tools/gen-image.mjs assets-src/MO-model/cashmere.png "Seamless tileable texture, top-down, flat even lighting, no shadows, no text. Macro scan of fine ivory cashmere wool fabric used in expensive double-faced winter tailoring. Subtle close herringbone twill weave, dozens of tight tiny diagonal ribs, softly felted stray down fibers catching light, fine organic slubs. Low contrast monochrome warm off-white. Edge to edge straight flat material, no folds no swatches no objects. Photorealistic physically based albedo." opaque 1024x1024
saved assets-src/MO-model/cashmere.png 2838548 bytes

node lanes/MO-model/textile.mjs
her 1024 1024 252476 bytes
him 1024 1024 240594 bytes

$B='C:\Program Files\Blender Foundation\Blender 5.1\blender.exe'
& $B -b --factory-startup --python-exit-code 1 -P tools/blender/audit.py
before 566 objects, 62 failed, 6011 contacts
after 566 objects, 0 failed, 0 contacts
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)

Blender quit

node lanes/MO-model/pack.mjs
her lod1:herBody 9532 -> 3666 tris, error 0.00427
her lod1:eye_over 632 -> 394 tris, error 0.00175
her lod1:Face 1338 -> 840 tris, error 0.00246
her 71032 bytes
him lod1:himBody 9896 -> 3548 tris, error 0.00486
him lod1:eye_over 604 -> 392 tris, error 0.00157
him lod1:Face 1344 -> 838 tris, error 0.00276
him 34696 bytes

& $B -b --factory-startup --python-exit-code 1 -P lanes/MO-model/studio.py
Rest height her 1.7 m; sole 0.0
Rest height him 1.8 m; sole 0.0
python -X utf8 lanes/MO-model/sheets.py

node --test lanes/MO-model/model.test.mjs
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1136.861

node --test
ℹ tests 346
ℹ suites 0
ℹ pass 346
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12172.9357

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/index-DHG3i8p9.js                   926.61 kB │ gzip: 354.01 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 597ms
```

Typecheck, hai lệnh test và Vite đều exit 0. Cảnh báo chunk 900 kB đã có ở bản so sánh. Typecheck chỉ bao gồm `src`; bộ chuyển `.mjs` kiểm bằng Node, GLTFLoader, MeshoptDecoder và sharp giải mã ảnh thay `createImageBitmap`. Đếm theo `geometry.index.count/3`, một draw cho mỗi mesh nhìn thấy, không gồm viền hay bóng. Ba mesh thân, mặt, mắt dùng 3 vật liệu, tối đa 2 trọng số/đỉnh. Kiểm từng cạnh có đúng một lượt mỗi hướng sau khi nối UV theo vị trí. Đã sửa trường hợp LOD2 nam dư hai cạnh bằng thay mục tiêu rút gọn và kiểm lại.

| Tier có thể dùng | Mức | Draw/người | Công Túa | Anh | Trần |
|---|---|---:|---:|---:|---:|
| 2 khi nạp đủ cặp gần | LOD0 | 3 | 29.116 | 25.804 | 45.000 |
| 0, 1, 2 | LOD1 | 3 | 11.502 | 11.844 | 15.000 |
| 0, 1, 2 khi xa | LOD2 | 3 | 4.900 | 4.778 | 5.000 |

| Trang phục thay thế | Công Túa | Anh | Xương có ảnh hưởng | Draw áo |
|---|---:|---:|---:|---:|
| winter | 6.472 | 6.804 | 18 | 1 |
| wool | 8.448 | 9.096 | 16 | 1 |
| lantern | 10.040 | 11.016 | 16 | 1 |
| star | 10.176 | 11.206 | 16 | 1 |
| snow | 9.212 | 10.424 | 16 | 1 |

Đo trang phục riêng, không cộng nguyên áo cũ. Dữ liệu MO 105.728 byte ở `geometry/` chưa đi vào bundle chính. `public/textures/MO-model/` thêm 559.612 byte, byte nguồn trùng `dist` cả ba ảnh (SHA-256 rút gọn: cashmere `dc98309f7939`, her `850ddd1e74da`, him `8d1965bd577c`). Hai lần Vite `build({build:{write:false}})` so glob `src/net/boot.ts:35` có và không có `!/public/textures/MO-model/**` qua plugin `enforce:'pre'` trong bộ nhớ: JS 2.025.654 → 2.025.776 byte (+122); entry gzip Node 351.634 → 351.660 (+26). Chỉ là danh sách làm ấm cache, chưa tính chi phí khi nhúng bộ chuyển.

## Not verified / risks

- Không mở browser hoặc dev server theo `coord.md:9` (quy tắc 9). [667×375](renders/studio-667x375.webp) là bản studio, **không phải ảnh trong game**. Chưa đo FPS, GPU, ánh sáng cảnh, spring sau mixer hoặc chuyển LOD trên máy thật. Chất liệu có vân chụp cận, nhân vật vẫn theo phong cách anime của `CHARACTER-LOOK.md`.
- BVH kiểm bàn tay, cổ tay, phần dưới tay áo với nhóm thân, chân, đầu, khăn, tóc và các cặp tóc với áo/khăn có mặt; không gồm mọi chi tiết đính, mối may chủ đích, tự giao trong một phần, hai người chạm nhau, mọi frame hay LOD2. Chưa xác nhận tất cả tổ hợp áo nằm trong trần thân khi tính cả phụ kiện. LOD2 tiết kiệm tam giác, không giảm dung lượng buffer đỉnh đang giữ.
- Các nguồn S/T/X vẫn nguyên trên đĩa. Sửa quad nằm ở bước dựng Blender của MO, không đổi topology của GLB tam giác cũ. Dữ liệu hiệu chỉnh và atlas không tự áp vào code game. Nếu T/K đổi thứ tự, bind hoặc lưới, cần dựng và kiểm lại trước khi dùng. Mặt ở đây là mốc nguồn lane, không phải bản T6 đang làm song song.

## Requests to coordinator

1. K giữ `align` và bảng tên đầy đủ tại `src/character/blender.ts:110`. Sau khi tạo viền, dùng `loadFitting(character, signal)` và `distanceRig({who:character, tier:ctx.quality.tier, fitting, medium:[body,...parts], close})` từ `distance.mjs`. `close` là mảng cùng tên từ cặp LOD0 đã parse riêng, không mount thêm rig. Chỉ bật khi cho phép ngân sách gần: ngưỡng 25.000 hiện tại ở `src/character/blender.ts:123` thấp hơn cả hai LOD0. Khi không có cặp gần, truyền `[]`. Nếu dấu vân tay không khớp, giữ nguyên cặp K và dựng lại dữ liệu MO.
2. Gọi `update(khoảng_cách_mét)` trước vẽ. Tier 2 vào gần dưới 2,9 m và ra ở 3,3 m; tier 0 vào xa trên 6 m, ra ở 5 m; tier khác 9/8 m. Gọi `dispose()` trước khi giải phóng các geometry gốc. Thay albedo thân bằng atlas cùng tên MO ở lần đóng gói kế tiếp, không nhân đôi AO.
3. X gọi `update(distance,true)` trước thay đồ và suốt lúc mặc áo thay thế để giữ bảng cắt LOD1. Gọi `fitting(style,mesh).edit()` một lần trên mesh áo trước khi ánh xạ tên xương. Với áo xòe, dùng hàm từ `sleeveClearance()` trên quaternion mới của `UpperArm` mỗi bên sau mixer, không tích lũy offset. Kiểm ảnh gameplay 667×375 và ngân sách sau khi tích hợp. Chưa thay đổi code của K, S, T, X.
