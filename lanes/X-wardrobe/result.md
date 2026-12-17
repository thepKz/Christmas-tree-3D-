# Lane X-wardrobe result

## Done (what, where: file:line)

- Nhánh `lane/x-wardrobe` trên `a77bd21`. Chỉ đổi `src/wardrobe/`, `public/wardrobe/`, `tools/blender/wardrobe/` và `lanes/X-wardrobe/`. Không thêm dependency, không sửa main, K, W, Z, O hoặc server. Chưa bật tủ đồ trong entrypoint chung.
- `tools/blender/wardrobe/couture.py:94`: Đông ấm, Tuyết Tinh, Đêm Sao, Đèn Lồng theo hai dáng. Dùng rập mùa đông và xương chung của S, thêm rập mới có nếp ly, tay chuông, khóa đá, xích thắt lưng, tua vai, đèn lồng, áo choàng. `regalia.py:6` và `regalia.py:58`: cánh băng, lông vũ, dải sáng, hào quang, vương miện, bịt tai và hai khăn.
- `tools/blender/wardrobe/atelier.py:93` dùng Blender headless, kiểm mesh kín và đỉnh trùng theo từng phần qua assemble của S. Xuất dữ liệu AO, UV, trọng số, morph vai; `pack.mjs:1` nén meshopt theo skeleton.json (Em 71, Anh 66 joint). 16 GLB; mỗi kiểu cánh dùng một nửa đối xứng hai lần. Texture ngoài GLB nạp theo nhu cầu.
- `src/wardrobe/index.ts:14`: `createWardrobe(ctx)`; `index.ts:38` chống kết quả tải cũ ghi đè khi thử nhanh. `rig.ts:14` và `rig.ts:141`: nhận GLB, fallback K hoặc VRM. Cắt phần áo cũ theo khoảng chỉ số sinh từ thứ tự rập S, giữ mặt, tóc, giày, găng. Khăn thay thế bỏ phần khăn mùa đông. VRM chỉ gắn phụ kiện và nhuộm vật liệu trang phục, không thay thân. `assets.ts:43`: shader vải, ánh viền, kim loại và HDR có giới hạn trên phần không phát sáng.
- `src/wardrobe/panel.ts:11`, `wardrobe.css:1` và `turntable.ts:4`: nút móc áo góc phải trong Đi bộ, dialog tiếng Việt, thử trực tiếp, hủy hoặc Mặc ngay, kéo và phím trái/phải, giảm chuyển động, cùng renderer và vòng cập nhật với game. Ảnh thẻ là ảnh Cycles. `style.ts:36`: sự kiện phòng, chỉ lưu lựa chọn cục bộ theo Anh/Em; không ghi đè bằng đồ khách.
- `src/wardrobe/flight.ts:7`: tự bung khi nhảy nếu đã trang bị, hãm tốc rơi qua velocity của K, không nâng đỉnh; gập khi chạm đất. Phát `wings:open` / `wings:close`, tránh nhân đôi trail khi thấy mesh `vfx` của Z; nếu chưa có Z, dùng hạt sao dự phòng. Tất cả theo thời gian chung.

## Evidence

Ảnh Blender đã xem, sau khi sửa ve áo trùng đỉnh, độ cong dải lụa vượt ngân sách, trục vòng miện, độ phân biệt áo nam và mặt cắt pha lê: [8 trang phục](renders/outfits.jpg) và [3 cánh, 5 phụ kiện](renders/regalia.jpg). Đây là ảnh sản phẩm, không phải ảnh trong game. Đã đọc CHARACTER-SPEC, ART-DIRECTION, MOBILE; rà các phần liên quan trong nghiên cứu 18 và 19 khi chúng xuất hiện ở worktree chính. Vải có chi tiết thật, ánh sáng theo hướng Mộng ảo.

Astra-local: 5 lần `node tools/gen-image.mjs`, tối đa 3 đồng thời, `opaque 1024x1024`. Đã mở xem đủ 5 đầu ra trước khi dùng. Raw, JSON và ảnh Cycles riêng lẻ ở `assets-src/X-wardrobe/` được gitignore. Tóm tắt stdout:

~~~text
saved assets-src/X-wardrobe/snow.png 4082673 bytes
saved assets-src/X-wardrobe/star.png 3393061 bytes
saved assets-src/X-wardrobe/lantern.png 4032979 bytes
saved assets-src/X-wardrobe/winter.png 3122501 bytes
saved assets-src/X-wardrobe/plume.png 3481743 bytes
~~~

Lệnh dựng từ 5 nguồn trên, tại thư mục gốc (PowerShell):

~~~powershell
python tools/blender/wardrobe/textures.py
& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup --threads 4 --python-exit-code 1 -P tools/blender/wardrobe/atelier.py -- render
node tools/blender/wardrobe/pack.mjs
python tools/blender/wardrobe/textures.py proof
~~~

Blender 5.1.2. Có cảnh báo deprecation Material.use_nodes cho Blender 6.0, không cản render. Đã chạy lại có chọn lọc sau lượt render đầy đủ; lần cuối cập nhật khoảng chỉ số khăn của hai bộ winter. 16 GLB 1.178.428 byte; 5 vải 1024 vuông và 16 thẻ 288 vuông WebP tổng 1.803.634 byte, dưới giới hạn 2,5 MB. Tổng file public thêm 2.982.062 byte, không phải tải toàn bộ lúc khởi động.

| Trang phục / 1 draw | Em | Anh |
| --- | ---: | ---: |
| Đông ấm | 4.164 | 3.744 |
| Tuyết Tinh | 5.296 | 5.960 |
| Đêm Sao | 6.268 | 6.932 |
| Đèn Lồng | 5.448 | 6.112 |

Đếm chỉ số GLB/3, nhân hai cho cánh. Băng 2.808, lông vũ 3.760, lụa 3.720 mỗi đôi / 2 draw. Hào quang 1.924, vương miện 1.866, bịt tai 1.188, khăn 888 / 1 draw mỗi món. Định mức 12k áp dụng mỗi bộ, 4k mỗi đôi. Trường hợp nặng nhất là Đêm Sao + lông vũ + hào quang + khăn, chỉ tính mesh X cho một người, chưa trừ áo cũ:

| Tier | Draw mặc đủ | Tam giác Em / Anh | Trail nếu thiếu Z | Preview khi mở |
| --- | ---: | ---: | --- | --- |
| 0 | 5 | 12.840 / 13.504 | +1 draw 6 điểm | trần 320 px, 16 Hz |
| 1 | 5 | 12.840 / 13.504 | +1 draw 12 điểm | trần 480 px, 24 Hz |
| 2 | 5 | 12.840 / 13.504 | +1 draw 20 điểm | trần 720 px, 30 Hz |

Một bộ không phụ kiện chỉ 1 draw. Hai nhân vật đầy đủ 10 draw, 26.344 tam giác X. Preview thêm một lần vẽ nhân vật đang thử khi đến nhịp, tối đa thêm 5 draw mesh X; không tính thân K, VRM, Z hoặc post. Anisotropy 1/2/4, tier 0 bỏ highlight vải phụ. Đây là số cộng hình học chứ không phải FPS.

~~~text
$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npm typecheck exit=0

$ npx vite build
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-BFYtTO4n.js                 619.26 kB │ gzip: 240.78 kB

✓ built in 319ms
vite exit=0

$ node --test src/wardrobe/wardrobe.test.mjs
60Hz { apex: 0.7894999999999996, frames: 36 } { apex: 0.7894999999999996, frames: 50 }
✔ VRM fixture vulpek retains hair, face and outfit geometry (55.5648ms)
✔ glide through actual K physics: slower descent, no lift, paired events (2.2198ms)
✔ two local profiles, blocked storage, invalid input, partner event and disposal (0.6625ms)
ℹ tests 11
ℹ suites 0
ℹ pass 11
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 733.6884

$ git apply --check --ignore-space-change lanes/X-wardrobe/integration.patch
exit 0
$ node lanes/X-wardrobe/check-integration.mjs
TypeScript + in-memory patch: 0 diagnostics
Two mocked transport endpoints: 1 wardrobe packet, 1 peer delivery, no self echo
JS+CSS {
  base: { total: 1654428, gzip: 505677 },
  integrated: { total: 1679150, gzip: 514035 },
  delta: 24722,
  gzipDelta: 8358
}
~~~

Build mặc định chưa nhập module X, nên JS/CSS không đổi. Check riêng dựng hai bản Vite write:false với patch ghép trong bộ nhớ, chênh +24.722 byte JS/CSS, +8.358 byte gzip. Test dùng GLTFLoader thật, cả hai LOD S, 3 mốc Run_Forward, K fallback 3 tier, vendor VRM với fleur và vulpek. createImageBitmap được giả lập trong Node; có giải mã ảnh bằng Pillow và Blender ở bước tạo tài nguyên. Test vật lý chạy 60 bước/giây, không phải đo FPS.

## Not verified / risks

- Quy tắc 9 cấm lane mở browser/dev server. Không có ảnh trong game 844×390 và 1366×768. Chưa nghiệm thu WebGL, shader/link GPU, giao diện cảm ứng, chồng HUD, clipping khi ôm/ngồi, FPS hoặc VRM riêng của người dùng. Không dùng ảnh Blender thay cho nghiệm thu này.
- Entry chung và allowlist room thuộc lane khác. Patch chỉ được kiểm trên base X và hai đầu truyền giả lập, chưa áp vào repo hoặc chạy server thật. Nếu hai người chọn cùng một nhân vật thì ưu tiên đồ cục bộ; cần hai avatar phân biệt để thấy đồ của cả hai. Nếu storage bị khóa thì chỉ giữ trong phiên.
- Nếu S thay thứ tự rập hoặc thay topology, dựng lại asset X để cập nhật khoảng chỉ số giữ tóc, găng và giày. Khi không nhận đúng số chỉ số thân GLB, không cắt bừa. Preview VRM tùy tên vật liệu CLOTH, Tops, v.v.; đồ có tên không nhận diện được sẽ giữ màu.

## Requests to coordinator

1. Xem `lanes/X-wardrobe/integration.patch` trước khi ghép, chuyển các hunk sang bản mới nhất nếu có xung đột. Trên base `a77bd21` dùng `git apply --check --ignore-space-change lanes/X-wardrobe/integration.patch` do main.ts là CRLF. Đăng ký createWardrobe sau createCharacter, trước createNet. Phần room chuyển `net:send` → `{type:'event',action:'wardrobe',character,look}` → `net:event`, server chỉ chuyển các lựa chọn hợp lệ tới người kia, không echo.
2. K/W: mặc định dò group her/him trong character. Với rig riêng phát `wardrobe:rig` trên ctx.bus có detail `{character, root, bones}`, bones gồm head, neck, upperChest/chest/spine đã chuẩn hóa. Phát root:null để gỡ. Z nhận wings:open và wings:close. U có thể skin `.wardrobe-trigger` và đổi `--wardrobe-offset`.
3. Chụp và kiểm hai kích thước trong game sau ghép: Đi bộ, mở nút móc áo, kéo xoay, đổi đồ nhanh, hủy, lưu, tải lại, đổi Anh/Em, thử hai trình duyệt, nhảy và đáp, xác nhận không lặp vệt sáng. Kiểm cả lỗi nạp texture và khôi phục WebGL.
