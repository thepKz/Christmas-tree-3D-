# Lane X-wardrobe, vòng 2

## Done

- Nhánh `lane/x-wardrobe`. Khi bắt đầu, `4ef1430` đã chứa main `6ca865c`. Trong lúc làm, đã ghép tiếp main `5fe3f0c` bằng `94be08e` để lấy skin U và VFX Z. Giữ cả hai ở entrypoint. Đã đọc các brief X, đối chiếu ảnh review và xem lại ảnh sau ghép.
- Tái hiện 7/11 qua, 4 lỗi “Mẫu nhân vật chưa hỗ trợ thay áo.” trên Anh/Em, LOD0/1. Tên herBody/himBody và xương vẫn đúng; số chỉ số dùng cắt áo cũ đã đổi. Em: 72.366 → 75.162 và 25.422 → 29.538. Anh: 60.600 → 74.826 và 24.972 → 29.376. Không bỏ điều kiện bảo vệ, không sửa file S/K. Xuất lại 8 GLB, 8 ảnh thẻ và [bảng ảnh Blender](renders/outfits.jpg). Test đối chiếu cả tên xương, inverse bind matrices, hoạt ảnh và khôi phục hình học.
- `tools/blender/wardrobe/couture.py:18` sinh khoảng cắt theo rập S, bỏ riêng mũ khi đội miện/bịt tai, giữ tóc và kẹp sao. Dòng 145 thêm chỉ kim loại, hạt cườm và nếp sáng ở cổ áo. `pack.mjs:54` từ chối metadata cũ. `src/wardrobe/rig.ts:36` chọn khoảng cắt phù hợp; dòng 185 thu cánh còn 56% khi gập để lộ hoa văn lưng.
- `src/main.ts:89` nạp Character → Wardrobe → VFX → Net. Đã áp nội dung `integration.patch` vào mã thật; không áp lại patch vòng 1. `src/net/index.ts:46`, `src/net/sync.ts:164` và `server/room.mjs:173` chuyển sự kiện đã kiểm các lựa chọn tới người kia, không echo, giới hạn riêng để không ăn lượt tương tác khác. `src/wardrobe/index.ts:33` dùng nhân vật 3D còn lại cho đồ khách, tránh vẽ trùng sprite 2D và nhường chuyển động cho Q nếu có. Không lưu đồ của người kia vào hồ sơ máy này.
- `src/wardrobe/panel.ts:25` dùng ui-panel, ui-tab và ui-card của U, huy hiệu móc áo trong cụm góc phải và thẻ chọn màu nhung đỏ. `turntable.ts:54` tải phông Astra khi mở. Đã xử lý biểu tượng bị tô vuông, cánh che áo choàng và nút Ôm đè phím tắt trên desktop sau lần xem đầu.

## Evidence

### Kiểm thử thực tế

Một Chromium headless (Chrome 159.0.8154.107), hai browser context độc lập, Vite cục bộ và WebSocket thật từ `server/room.mjs`, không mô phỏng gói tin trong bài này. Hai trang vào từ màn mở quà, nhấn Dạo làng, kéo, dùng phím trái/phải, thử và hủy, chọn thẻ, Mặc ngay, quay người bằng Q. Desktop nhảy bằng Space, mobile chạm nút nhảy. Đã chạy hàm `run(browser)` trong `lanes/X-wardrobe/proof.mjs:170`, dùng lại một browser qua các lượt. Lệnh chạy độc lập tương đương từ gốc (Playwright có sẵn trên máy):

~~~powershell
$env:X_CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe'
node lanes/X-wardrobe/proof.mjs
~~~

34 ảnh JPEG trong game đã xem và giải mã, 17 ảnh mỗi kích thước. Ở hàng trang phục, cột còn lại là **góc nhìn người nhận** cùng phòng, không phải ảnh thu nhỏ. Mỗi lần nhận kiểm gói self=false, đủ 5 trường, mesh đang hiện, không còn sprite kép, không ghi đè hồ sơ của khách. 14/14 lần truyền hai chiều; 6/6 nhảy có đúng một cặp mở/đóng, đang rơi, vệt hạt dự phòng X tắt khi có Z. Đã tải lại desktop thật và thấy cánh đã lưu. Lượt thử đầu dùng điều hướng cùng URL chỉ đổi fragment; đã thay bằng page.reload().

| Nội dung | 1366×768, tier 2 | 844×390, tier 1 cảm ứng |
|---|---|---|
| Tủ đồ | [panel](shots/panel-1366.jpg) | [panel](shots/panel-844.jpg) |
| Xoay | [turn](shots/turn-1366.jpg) | [turn](shots/turn-844.jpg) |
| Cánh | [wings](shots/wings-1366.jpg) | [wings](shots/wings-844.jpg) |
| Phụ kiện | [head](shots/head-1366.jpg) | [head](shots/head-844.jpg) |
| Màu | [dye](shots/dye-1366.jpg) | [dye](shots/dye-844.jpg) |
| Gập cánh | [folded](shots/folded-1366.jpg) | [folded](shots/folded-844.jpg) |
| Băng ngọc | [glide-ice](shots/glide-ice-1366.jpg) | [glide-ice](shots/glide-ice-844.jpg) |
| Lông vũ | [glide-gold](shots/glide-gold-1366.jpg) | [glide-gold](shots/glide-gold-844.jpg) |
| Dải sáng | [glide-silk](shots/glide-silk-1366.jpg) | [glide-silk](shots/glide-silk-844.jpg) |
| Em: Đông ấm | [her-winter](shots/her-winter-1366.jpg) | [partner-her-winter](shots/partner-her-winter-844.jpg) |
| Em: Tuyết Tinh | [her-snow](shots/her-snow-1366.jpg) | [partner-her-snow](shots/partner-her-snow-844.jpg) |
| Em: Đêm Sao | [her-star](shots/her-star-1366.jpg) | [partner-her-star](shots/partner-her-star-844.jpg) |
| Em: Đèn Lồng | [her-lantern](shots/her-lantern-1366.jpg) | [partner-her](shots/partner-her-844.jpg) |
| Anh: Đông ấm | [partner-him-winter](shots/partner-him-winter-1366.jpg) | [him-winter](shots/him-winter-844.jpg) |
| Anh: Tuyết Tinh | [partner-him-snow](shots/partner-him-snow-1366.jpg) | [him-snow](shots/him-snow-844.jpg) |
| Anh: Đêm Sao | [partner-him-star](shots/partner-him-star-1366.jpg) | [him-star](shots/him-star-844.jpg) |
| Anh: Đèn Lồng | [partner-him](shots/partner-him-1366.jpg) | [him-lantern](shots/him-lantern-844.jpg) |

Log lượt cuối:

~~~text
entered 1366 2
entered 844 1
panel her HUD clear, drag, arrows, cancel OK
peer received her winter/none/none/none/original
peer received her snow/none/none/none/original
peer received her star/none/none/none/original
peer received her lantern/none/none/none/original
peer received her snow/ice/halo/none/original
jump her ice {
  anim: 'air',
  dy: -0.6643000000000001,
  span: 0.9950532404167425,
  trail: false
} paired
peer received her star/gold/crown/none/original
jump her gold {
  anim: 'air',
  dy: -0.45069999999999877,
  span: 0.9941353309452918,
  trail: false
} paired
peer received her lantern/silk/muffs/none/original
jump her silk {
  anim: 'air',
  dy: -0.3047400000132625,
  span: 0.9935128210793134,
  trail: false
} paired
panel him HUD clear, drag, arrows, cancel OK
peer received him winter/none/none/none/original
peer received him snow/none/none/none/original
peer received him star/none/none/none/original
peer received him lantern/none/none/none/original
peer received him snow/ice/halo/none/original
jump him ice {
  anim: 'air',
  dy: -0.34745999998673827,
  span: 0.9936366805372474,
  trail: false
} paired
peer received him star/gold/crown/none/original
jump him gold {
  anim: 'air',
  dy: -0.9099399999469517,
  span: 0.9957720654641842,
  trail: false
} paired
peer received him lantern/silk/muffs/none/original
jump him silk {
  anim: 'air',
  dy: -0.2513400000132601,
  span: 0.9933474140300655,
  trail: false
} paired
reload OK, browser errors: 0
~~~

### Tài nguyên

Một lần gọi Astra-local mới, phông cửa vòm tuyết, nơ nhung, đèn và sân băng; đã mở PNG trước khi nén. WebP 683×1024, 132.450 byte. Giữ 5 bề mặt vải/lông vũ Astra vòng trước. Tổng WebP, kể cả thẻ: 1.937.252 byte, dưới 2,5 MB. PNG/JSON nguồn ở assets-src, không commit.

~~~text
node tools/gen-image.mjs assets-src/X-wardrobe/solstice.png "<mô tả cửa vòm nêu trên>" opaque 1024x1536
saved assets-src/X-wardrobe/solstice.png 2283679 bytes
~~~

Blender 5.1.2, kiểm từng chi tiết kín và không trùng đỉnh. Có cảnh báo use_nodes sẽ đổi trong Blender 6. Đóng gói với các nguồn JSON vòng trước của cánh và phụ kiện:

~~~powershell
& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup --threads 4 --python-exit-code 1 -P tools/blender/wardrobe/atelier.py -- render her-winter her-snow her-star her-lantern him-winter him-snow him-star him-lantern
node tools/blender/wardrobe/pack.mjs
python tools/blender/wardrobe/textures.py proof
~~~

Tam giác Em / Anh: Đông ấm 4.444 / 4.048, Tuyết Tinh 6.252 / 6.916, Đêm Sao 7.224 / 7.888, Đèn Lồng 6.404 / 7.068. Cặp cánh: băng 2.808, vàng 3.760, lụa 3.720. Dưới 12k mỗi bộ và 4k mỗi cặp. Đếm hình học đang gắn bằng traverseVisible, không tính cả cảnh hay cộng lặp lượt preview:

| Tier | Em (áo + đôi cánh + đầu + khăn) | Anh (cùng cấu hình) |
|---|---|---|
| 0 | 5 calls, tối đa 13.796 tris | 5 calls, tối đa 14.460 tris |
| 1 | 5 calls, tối đa 13.796 tris | 5 calls, tối đa 14.460 tris |
| 2 | 5 calls, tối đa 13.796 tris | 5 calls, tối đa 14.460 tris |

Cùng tài nguyên trang phục ở ba tier, đã đo trên cả hai LOD của S. Khi không có Z, dự phòng thêm một lượt Points lúc bay với 6/12/20 hạt. Mô phỏng vật lý 60 bước/giây: 36 → 50 bước trên không, cùng đỉnh 0,7895 m. Đây không phải đo FPS.

### Lệnh và kết quả cuối

Node v24.18.0. Lần chạy toàn bộ ban đầu thiếu sharp tại tools/vrm/codec.mjs. Dùng đúng sharp 0.35.6 đã cài ở worktree chính, trùng package-lock. Không cài thêm, không sửa dependency, không bỏ test.

~~~powershell
$base=(git worktree list --porcelain | Select-Object -First 1).Substring(9)
$env:NODE_PATH="$env:NODE_PATH;$base/node_modules"
~~~

~~~text
$ npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$ npm run check:dau
> giang-sinh-cua-hai-ta@2.0.0 check:dau
> node scripts/check-dau.mjs

check-dau: 0 hits

$ npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-B3Q6RNX9.js                   667.49 kB │ gzip: 258.90 kB

✓ built in 530ms

$ node --test src/wardrobe/wardrobe.test.mjs
ℹ tests 11
ℹ suites 0
ℹ pass 11
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3169.7669

$ node --test
ℹ tests 110
ℹ suites 0
ℹ pass 110
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8804.8428

$ node lanes/X-wardrobe/check-integration.mjs
Two mocked transport endpoints: 1 wardrobe packet, 1 peer delivery, no self echo
JS+CSS {
  base: { total: 1710750, gzip: 523370 },
  integrated: { total: 1737051, gzip: 532485 },
  delta: 26301,
  gzipDelta: 9115
}
~~~

Tất cả exit 0. So gói JS + CSS với entry/net từ 5fe3f0c, không tính GLB/WebP tải riêng. Ảnh bằng chứng nằm ngoài public.

## Not verified / risks

- 844×390 là giả lập trình duyệt, chưa đo FPS trên điện thoại thật, Safari, khôi phục mất WebGL hoặc máy chủ sản xuất. Không suy hiệu năng cả cảnh từ số tam giác trang phục.
- Đã kiểm VRM mẫu trong Node, không có VRM riêng của người dùng. Mỗi bên có một avatar điều khiển và một avatar bạn đồng hành. Hai trang thử chọn hai vai khác nhau. Nếu cùng vai, máy giữ vai cục bộ và mặc đồ người kia cho bạn đồng hành.
- Q chưa có trong danh sách factory của bản ghép này. Cần kiểm lại vị trí HUD, avatar khi Q bật. 5fe3f0c mới giao brief tóc S vòng 6, chưa có GLB vòng 6; nếu topology lại đổi, dựng lại X theo rập S rồi chạy lại test.

## Requests to coordinator

Ghép nhánh, không áp lại patch cũ. Giữ createWardrobe sau createCharacter; kiểm lại proof sau khi nhận GLB S hoặc ghép điều khiển Q mới.
