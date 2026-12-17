# Lane MO-model | Vòng 2

## Done

**Đã khớp lại cả hai nhân vật với lễ phục S11 và mặt T6.** 380/380 test đạt trên `lane/mo-model` có `main` tại `956f65d`. Đây là dữ liệu và công cụ bàn giao, chưa phải thay đổi runtime.

- `12f3dc3` đã chứa `main` tại `1498ca0`. Chạy `node --test lanes/MO-model/model.test.mjs` trước khi dựng: 4/5 đạt, `Error: Stale model fitting: lantern` tại `distance.mjs:31`. Sau khi đồng bộ `bb58ca1` có thêm bốn GLB mặt T6, fit cũ cũng bị từ chối với `lod1:eye_over`. `956f65d` chỉ thêm brief PF. Không sửa GLB hay bộ dựng của S/T/X.
- `tools/blender/audit.py:75` bổ sung kiểm vạt áo với chân, áo choàng và đèn với các chi, thân đèn với áo. `:162` giữ tà Đêm Sao sau giày, mở biên áo choàng nữ ở khuỷu tay, cho vạt trước theo đùi và đuôi váy Tuyết Tinh rủ khi ngồi. Đèn và tua dùng chung tỷ lệ đùi/cẳng chân 80/20, giữ đầu dây trên đai. Điều chỉnh trọng số trước khi chia nắp thành quad. `:276` dựng lại 14 nguồn cho hai lượt kiểm.
- `pack.mjs:63` đọc lại 18 GLB gồm 4 thân, 4 mặt và 10 bộ đồ, xuất 22 mục gồm cả `eye_over`. Giữ nguyên `pack.mjs` và `distance.mjs`, không bỏ fingerprint. `model.test.mjs:139` dịch một đỉnh 1 mm trên mỗi bộ đồ, kiểm lỗi đúng tên rồi trả đỉnh về vị trí cũ và áp fit thật. Các test chạy GLTFLoader, MeshoptDecoder, giải mã ảnh bằng sharp và kiểm ba mức hình học, bảng xương, morph, thay đồ và ngưỡng chuyển LOD.
- `studio.py:37`, `sheets.py:50`: 6 cận cảnh và 30 ảnh tư thế trong [bảng nam](renders/him-formal.webp) và [bảng nữ](renders/her-formal.webp). Dùng bộ dựng áo thật của X với mẫu đã hiệu chỉnh trong bộ nhớ; chuyển đường dẫn xuất tạm về `assets-src/MO-model/`. Cập nhật cả góc xoay, bảng áo gốc, chiều cao và chân dung trong [hồ sơ Anh](him/Technical_Notes.md) và [hồ sơ Công Túa](her/Technical_Notes.md). Đã mở các ảnh R1, tủ đồ, S11, cảnh đi bộ, ôm và T6 rồi đối chiếu ảnh Blender sau sửa. Giữ gấm, chỉ kim loại, họa tiết trăng sao và atlas cashmere astra-local vòng trước. Không cần sinh texture để sửa skin.

## Evidence

Từ gốc worktree, Node 24.18.0, Blender 5.1.2. Các lệnh cuối dưới đây đều exit 0. `git diff --exit-code 956f65d -- public/characters public/wardrobe tools/blender/characters tools/blender/wardrobe` không có khác biệt.

```text
$B='C:\Program Files\Blender Foundation\Blender 5.1\blender.exe'
& $B -b --factory-startup --python-exit-code 1 -P tools/blender/audit.py
before 577 objects, 65 failed, 9494 contacts
after 577 objects, 0 failed, 0 contacts
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)

Blender quit

node lanes/MO-model/pack.mjs
her lod1:herBody 9532 -> 3666 tris, error 0.00427
her lod1:eye_over 632 -> 396 tris, error 0.00179
her lod1:Face 1338 -> 840 tris, error 0.00246
her 95720 bytes
him lod1:himBody 9896 -> 3548 tris, error 0.00486
him lod1:eye_over 604 -> 392 tris, error 0.00160
him lod1:Face 1344 -> 838 tris, error 0.00253
him 65600 bytes

& $B -b --factory-startup --python-exit-code 1 -P lanes/MO-model/studio.py
Rest height her 1.7 m; sole 0.0
Rest height him 1.8 m; sole 0.0
python -X utf8 lanes/MO-model/sheets.py
& $B -b --factory-startup --python-exit-code 1 -P lanes/MO-model/studio.py -- formal
ITEM him-lantern 10780 tris
ITEM him-snow 10096 tris
ITEM him-star 11366 tris
python -X utf8 lanes/MO-model/sheets.py formal

node --test lanes/MO-model/model.test.mjs lanes/S-char-body/fit11.test.mjs
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1213.6747

node --test
ℹ tests 380
ℹ suites 0
ℹ pass 380
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11847.0306

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npx vite build
dist/assets/index-UkLtVZCL.js                   941.47 kB │ gzip: 359.69 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 574ms
```

### Đối chiếu

[Trước](before.csv) và [sau](after.csv) là BMesh nguồn trước tách UV, gồm các phần áo mới. [Va chạm](contacts.csv): mỗi lượt 2 người × 2 LOD × (áo gốc + 5 bộ) × 5 tư thế = 120 mẫu. Kiểm 7.380 cặp bề mặt mỗi lượt. Số giao polygon không phải số lỗi độc lập; nhóm đo rộng hơn vòng 1. Trước hiệu chỉnh, riêng nam: Đèn Lồng 721, Tuyết Tinh 151, Đêm Sao 975. Sau hiệu chỉnh: 0 ở cả 120 mẫu. `Import-Csv lanes/MO-model/contacts.csv | Group-Object stage | ForEach-Object { $_.Group | Measure-Object pairs,contacts -Sum }`.

Lặp lại audit và pack, so SHA-256 bằng `Get-FileHash lanes/MO-model/*.csv,lanes/MO-model/geometry/*.bin`: trùng cả 5 tệp. Tiền tố `before` 5B05452685EB, `after` 6B7C06D2C8C6, `contacts` 06A32DE2BA25, `her.bin` F27C354F18EC, `him.bin` 022F7ECD29F6.

| GLB nam S11 | SHA-256 đầu | Fingerprint cũ | Fingerprint mới | Đỉnh sửa sau tách UV |
|---|---|---:|---:|---:|
| him-lantern | 8A5157FAE24C | 414043506 | 3072419875 | 866 |
| him-snow | 8BBA6EA88351 | 2948669436 | 1958979588 | 426 |
| him-star | 35F0F5099ECB | 1147279571 | 2133831913 | 1.278 |

### Ngân sách

Đếm `index.count/3` và mesh thân, mắt, mặt đã áp fit trong Node, không tính viền hay bóng. Ba vật liệu, tối đa hai trọng số/đỉnh. Bảng skin dùng chung 51 xương nữ, 60 nam.

| Tier | LOD | Draw/người | Công Túa | Anh | Trần tam giác |
|---|---|---:|---:|---:|---:|
| 2, khi có đủ cặp gần | 0 | 3 | 29.116 | 25.804 | 45.000 |
| 0, 1, 2 | 1 | 3 | 11.502 | 11.844 | 15.000 |
| 0, 1, 2 khi xa | 2 | 3 | 4.902 | 4.778 | 5.000 |

Áo thay thế đo riêng, một draw sau khi cắt áo gốc ở LOD1. Không cộng đúp cả thân cũ.

| Áo | Công Túa | Anh | Xương có ảnh hưởng mỗi áo |
|---|---:|---:|---:|
| winter | 6.472 | 6.804 | 18 |
| wool | 8.448 | 9.096 | 16 |
| lantern | 10.040 | 10.780 | 18 |
| snow | 9.212 | 10.096 | 16 |
| star | 10.176 | 11.366 | 16 |

Hai tệp fit 105.728 → 161.320 byte (+55.592), nằm ngoài bundle. Thay đổi JS và texture phát hành của vòng này so với `fca00f4`: **0 byte**. Không đổi `src`, `public` hay cấu hình. `vite.build({logLevel:'silent',build:{write:false}})` có 26 chunk JS, 2.099.928 byte, không có module dưới `/lanes/MO-model/`. Ba ảnh MO trong `dist/textures/MO-model/` vẫn là 559.612 byte. Vite còn cảnh báo entry vượt 900 kB.

## Not verified / risks

- Đây là kiểm tra ngoại tuyến. Blender kiểm tư thế từ nguồn sau skin và corrective, Node đọc GLB và kiểm dữ liệu đóng gói. Không chạy browser hay server theo quy tắc lane. [667×375](renders/studio-667x375.webp) là studio, không phải game.
- Không suy kết quả năm tư thế thành bảo đảm cho mọi frame, chuyển động gió, tự giao trong một phần, hai người chạm nhau, mọi phụ kiện hay LOD2. `Kiss` là tư thế mẫu. Chưa đo FPS hoặc tổng cảnh. Sau lần xuất WebP lỗi ghi, đã giải phóng cache xem ảnh, chạy lại `sheets.py formal` thành công và mở lại cả hai tệp.

## Requests to coordinator

K/X dùng cả hai file fit mới cùng GLB S11/T6. Giữ thứ tự [gắn rig và thay áo](result.md#requests-to-coordinator), đặc biệt áp `fitting(style,mesh).edit()` trước khi đổi chỉ mục xương. Kiểm lại chuyển động ngồi và đứng dậy, đèn trên đai và tà áo sau giày trong game 667×375. Nếu nguồn hình học đổi nữa, chạy lại audit, pack và test, không bỏ fingerprint.
