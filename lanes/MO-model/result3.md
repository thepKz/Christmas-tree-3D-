# MO-model | Vòng 3

## Done

**Đã sửa 11 cạnh không đa tạp ở LOD2. Không có lỗ ở nguồn S12 hay mặt T7.** Cả hai nhân vật còn 4.848 tam giác ở mức xa, dưới trần 5.000. [Đối chiếu trực tiếp trên lưới](renders/lod2.webp).

- Trên `lane/mo-model`: `main` tại `c21307c` đã có sẵn. Gộp `lane/t-char-face` tại `80807c7` (T7 `9ed352e`) rồi `lane/s-char-body` tại `8139e25` thành `222f043`. Đồng bộ tiếp `main` tại `c489c01` thành `25bb144`. Mốc kiểm toàn bộ: **415/415**. Không sửa GLB, nguồn Blender S/T/X hay runtime sau khi gộp.
- `pack.mjs:58`, `topology.mjs:1`: kiểm lưới đã nối các bản sao UV theo vị trí. Mỗi đỉnh phải có đúng một vòng mặt có hướng khép kín. Giữ hình dáng qua trọng số pháp tuyến, ưu tiên dải tóc, nhất là lọn ngắn của Anh. Nếu rút gọn tạo cạnh chồng hoặc đỉnh thắt, khóa đỉnh lỗi, vòng kề trên **lưới gốc** và mọi bản sao UV của chúng rồi rút lại từ LOD1. Không vá bằng cách xóa vùng lỗi. Dừng nếu không tiến triển, quá 8 lượt hoặc vượt trần.
- `package.json:9`, `refit.mjs:5`, `../CHARACTER-LOOK.md:56`: chạy `npm run models:refit` sau mỗi lần xuất GLB. Dùng `BLENDER_PATH` trỏ thẳng tới tệp thực thi, nếu không thì dùng Blender 5.1 ở Program Files hoặc `blender` trong PATH. Blender phải thoát thành công trước khi đóng gói và làm lại atlas.
- `pack.mjs:111`, `model.test.mjs:122`, `distance.mjs:31`: kiểm SHA-256 của 18 GLB gồm 4 thân, 4 mặt và 10 trang phục. Bắt cả thay đổi ngoài tọa độ như trọng số và mặt nạ. Giữ thêm kiểm fingerprint vị trí, chỉ mục và thứ tự xương khi áp fit. Cả hai báo `run npm run models:refit` khi lệch.
- `textile.mjs:29`, `model.test.mjs:135`: bỏ bước loại alpha vốn làm đặc các lọn S12. Chỉ trộn vân trên RGB ô vải. Dùng lại cashmere và sợi lụa astra-local đã có, không sinh ảnh thay thế. Đã mở hai atlas trước/sau và so alpha từng pixel với cả hai LOD GLB: trùng SHA-256, 68.005 pixel dưới ngưỡng 0,44 trên mỗi atlas.

## Evidence

### Truy nguồn lỗi

Trước refit, `node --test lanes/MO-model/model.test.mjs` chỉ đạt 1/5, hai thân báo `Stale model fitting`. Sau `audit.py` và `pack.mjs` cũ, test báo `herBody 3522: open or non-manifold edges: 6` và `himBody 3502: open or non-manifold edges: 5`. Đếm lại từng hướng trên mỗi cạnh sau `generatePositionRemap`:

| Bước | Công Túa: tam giác thân / cạnh lỗi | Anh: tam giác thân / cạnh lỗi |
|---|---:|---:|
| GLB LOD1 gốc | 9.532 / 0 | 9.896 / 0 |
| LOD1 sau hiệu chỉnh | 9.532 / 0 | 9.896 / 0 |
| Sau `simplify` cũ, trước bỏ mặt trùng | 3.628 / 40 | 3.624 / 47 |
| Sau bỏ cặp mặt trùng, LOD2 cũ | 3.522 / 6 | 3.502 / 5 |
| LOD2 mới, đọc lại từ `.bin` | **3.616 / 0** | **3.614 / 0** |

Cả 11 cạnh có **hai** lượt mỗi hướng thay vì một. Sáu cạnh ở mái và tóc mai nữ, ba trên đỉnh đầu nam, hai ở quai kéo sau cổ giày nam. Đối chiếu thành phần liên thông của LOD1: cả tám mảnh có lỗi vẫn có tam giác trong LOD2 mới. Bốn mảnh nữ lần lượt 20, 64, 66, 66 tam giác; hai quai nam 10 mỗi bên, hai mảnh tóc nam 20 và 22. Test độc lập vẫn đếm cạnh hai chiều; bổ sung mẫu hở, đảo mặt và hai vỏ chung đúng một đỉnh ở `model.test.mjs:27`.

### Hình đã xem

- Xem 112 ảnh trong `lanes/review/` theo bảng thu nhỏ. Mở riêng [S12 trong làng](../review/r36-s12-game.jpg), [tóc và khăn khi di chuyển](../review/r36-s12-her.jpg), [so sánh T6/T7](../review/r36-t7-compare.jpg), [T7 Công Túa](../review/r36-t7-her.jpg), [T7 Anh](../review/r36-t7-him.jpg). Đây là ảnh đầu vào, không phải ảnh chụp sau refit.
- [Bảng lưới trước/sau](renders/lod2.webp): chiếu trực giao từ chỉ mục và vị trí đã hiệu chỉnh. Cột giữa chạy lại thuật toán `222f043` trên cùng đầu vào, cột phải dùng dữ liệu đã đóng gói. Đỏ đánh dấu xuyên lớp các cạnh chung bốn mặt. Đã mở lại bảng sau khi sửa khoảng cách chú thích. Quan sát được các lọn đỉnh tách nhau và cả hai quai không còn thắt ở đầu.
- Blender EEVEE từ nguồn đã fit: [Công Túa](renders/look/her.webp) và [Anh](renders/look/him.webp) ở 0°, 30°, 60°, 90°. So đường mái, kẹp hồng, sống mũi, môi và khoảng hở cổ khăn. [Lễ phục nữ](renders/her-formal.webp) và [nam](renders/him-formal.webp): đã xem chi tiết đèn, tua, viền và lưng áo choàng, cùng 30 tư thế. Xem bảng tổng hợp [góc xoay nữ](renders/her-turntable.webp), [nam](renders/him-turntable.webp), [tư thế nữ](renders/her-poses.webp), [nam](renders/him-poses.webp), [chiều cao](renders/height.webp) và mở riêng [studio 667×375](renders/studio-667x375.webp).

### Kết quả chạy tại gốc worktree

Node 24.18.0, Blender 5.1.2. Lệnh kiểm và build cuối đều exit 0. [Trước](before.csv) và [sau](after.csv): 65 phần có mặt không phải quad ở vùng uốn trước chỉnh, 0 sau. Các cột `holes`, `bad_edges`, `bad_verts`, `doubles`, `zero_area`, `bad_weights`, `unapplied` đều 0 cả hai lượt. [Va chạm](contacts.csv): 120 mẫu và 7.380 cặp kiểm mỗi lượt, số giao polygon 9.489 → 0. Không tính một giao polygon là một lỗi độc lập.

```text
npm run models:refit
before 577 objects, 65 failed, 9489 contacts
after 577 objects, 0 failed, 0 contacts
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)

Blender quit
her lod1:herBody pass 1 9532 -> 3594 tris, error 0.00563 broken fans 2
her lod1:herBody pass 2 9532 -> 3616 tris, error 0.00551 broken fans 0
her lod1:eye_over pass 1 632 -> 392 tris, error 0.00191 broken fans 0
her lod1:Face pass 1 1316 -> 840 tris, error 0.00322 broken fans 0
her 83852 bytes
him lod1:himBody pass 1 9896 -> 3614 tris, error 0.00662 broken fans 0
him lod1:eye_over pass 1 604 -> 394 tris, error 0.00171 broken fans 0
him lod1:Face pass 1 1316 -> 840 tris, error 0.00292 broken fans 0
him 66936 bytes
her 1024 1024 327290 bytes
him 1024 1024 318624 bytes

$B='C:\Program Files\Blender Foundation\Blender 5.1\blender.exe'
& $B -b --factory-startup --python-exit-code 1 -P lanes/MO-model/studio.py
Rest height her 1.7 m; sole 0.0
Rest height him 1.8 m; sole 0.0
python -X utf8 lanes/MO-model/sheets.py
& $B -b --factory-startup --python-exit-code 1 -P lanes/MO-model/studio.py -- formal
python -X utf8 lanes/MO-model/sheets.py formal

node --test lanes/MO-model/model.test.mjs
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1170.8719

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 415
ℹ suites 0
ℹ pass 415
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10929.9467

npx vite build
dist/assets/index-BEeG8fol.js                   972.90 kB │ gzip: 370.98 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 495ms
```

Hai lần `npm run models:refit` với đường dẫn mặc định và `$env:BLENDER_PATH=$B`: `Get-FileHash lanes/MO-model/*.csv,lanes/MO-model/geometry/*.bin,public/textures/MO-model/*.webp` trùng cả 8 tệp. Tiền tố SHA-256: before `E69C51034419`, after `01CB9AE73F45`, contacts `48DC85F08B34`, her.bin `46297EC5D3E3`, him.bin `B009ACEC78CF`, cashmere `DC98309F7939`, her.webp `28CB886D2DAD`, him.webp `6C2356347110`.

Kiểm âm: đặt `BLENDER_PATH` sai trả exit 1 trước pack, không đổi 8 tệp. Trên bản sao tách biệt, `node --test --test-name-pattern="her: refit matches"` với đường dẫn tuyệt đối tới `model.test.mjs` đạt 1/1; chỉ thay một byte `asset.generator` trong GLB mặt LOD1, JSON vẫn đọc được, trả exit 1: `Stale model fitting: her; run npm run models:refit (public/characters/her/face_lod1.glb)`. Không đổi GLB thật. Một lượt ghi WebP ban đầu bị khóa bởi cache xem ảnh; đã giải phóng cache và chạy lại thành công.

### Ngân sách

Đếm `index.count/3` sau áp fit, chưa gồm bóng và viền. Mỗi mức có 3 mesh, 3 lượt vẽ và 3 vật liệu mỗi người. Tối đa hai trọng số/đỉnh, bảng xương 51 nữ, 60 nam. Chi tiết trong [hồ sơ nữ](her/Technical_Notes.md) và [nam](him/Technical_Notes.md).

| Tier | Mức | Công Túa | Anh | Trần |
|---|---|---:|---:|---:|
| 2 nếu nạp cặp gần | LOD0 | 29.238 | 25.800 | 45.000 |
| 0, 1, 2 | LOD1 | 11.480 | 11.816 | 15.000 |
| 0, 1, 2 khi xa | LOD2 | 4.848 | 4.848 | 5.000 |

Áo thay thế tính riêng một lượt vẽ sau cắt áo gốc ở LOD1. Số tam giác nữ/nam: winter 6.472/6.804, wool 8.448/9.096, lantern 10.040/10.780, star 10.176/11.366, snow 9.212/10.096.

So với `25bb144`, hai fit ngoài bundle 161.320 → 150.788 byte. Ba WebP phát hành 559.612 → 712.456 byte (+152.844), hash `dist` trùng nguồn. Không thêm mã JS runtime. Vite `build({logLevel:'silent',build:{write:false}})` trả 26 chunk JS, 2.134.561 byte, không có module từ `lanes/MO-model/`.

## Not verified / risks

Không chạy browser hay dev server theo quy tắc lane. Ảnh mới là studio và lưới, không phải nghiệm thu runtime, shader, FPS hay gió liên tục. BVH kiểm hai LOD nguồn ở năm tư thế, không bảo đảm mọi frame, tự giao trong một phần, hai người ôm nhau hay mọi phụ kiện. LOD2 giảm chi tiết nhỏ, không dùng chụp cận. Vite vẫn cảnh báo chunk vượt 900 kB.

## Requests to coordinator

Gộp hai tệp fit cùng GLB T7/S12 và atlas MO. Khi tích hợp, kiểm lại đổi LOD, alpha tóc, đỉnh tóc Anh, hai quai giày và khăn trong game 667×375. Lane xuất GLB tiếp theo chạy lại `npm run models:refit` và commit kết quả theo `lanes/CHARACTER-LOOK.md`.
