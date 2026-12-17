# S11: Lễ phục của Anh

## Done

Nhánh `lane/s-char-body`, nền `22f2b25`. Chỉ thay ba GLB của Anh và ba thumbnail tương ứng trong `public/wardrobe`. Không đổi thân, rig, animation, mã chạy trên web hoặc tài nguyên của Em. Đã đóng gói lại cả mười bộ để đối chiếu: bảy GLB ngoài phạm vi không khác Git. Giữ nguyên các atlas `snow.webp`, `lantern.webp`, `star.webp` dùng chung với Em, gồm dải nhung và lông astra-local từ S9. Không sinh lại vải vì yêu cầu giữ họa tiết đôi.

1. `tools/blender/wardrobe/couture.py:42`, `:431`, `:514`: vai phẳng có cầu vai và dây bện thay mũ vai phồng. Tay áo thu về cổ tay, bỏ ống loe. Tách rập nam khỏi `gown`. Dựng thân liền, đai ngang eo tự nhiên, tà có khe mở trước và sau, lớp lót, nẹp và viền chạy theo mép xẻ. Cho vùng giữa nẹp nhận ảnh hưởng của hai đùi để chỉ không bung khi đứng dang chân.
2. Tuyết Tinh: cổ lông gọn, ve xanh, khuy đôi, túi chéo, khóa hoa tuyết ở lưng. Đèn Lồng: cổ đứng, nẹp lệch, bốn hàng khuy dây, hai đèn treo trên đai, chụp đèn có nan, tua lụa se chỉ vàng (`:577`). Miệng xẻ là hình học thật, không dùng alpha.
3. Đêm Sao: ve nhọn, thân ôm, vạt trước khoét ngắn trên quần, hai đuôi dài tách ở sau. Cape riêng trải từ vai, viền hai tầng, giữ cụm sao, dây hạt, chốt cánh và trọng số xương đuôi (`:98`).

## Evidence

### Ảnh đã mở và kiểm trực tiếp

- Đã xem bảng thu nhỏ 94 ảnh `lanes/review/`, mở riêng `r29-s10-him.jpg`, `r25-s9-her.jpg`, `r25-s9-game-her.jpg`, `r24-ingame-667.jpg` và `renders/round10/game-him.jpg`. Trước sửa, ba bộ cùng gấu lượn, eo thắt và vai phồng như áo Em.
- [Blender / Cycles](renders/round11/blender.jpg): 18 hình, Em trái và Anh phải trong từng cặp. Hàng chính diện, 45° và sau lưng. Đã xem thêm các PNG gốc cận cảnh trong `assets-src/S-char-body/r11/`. Sau lượt đầu đã chỉnh mép cổ bị thân áo che, nối khuy giữa, tách túi khỏi sao, làm lại tua và hạ đường khoét phía trước Đêm Sao để không lộ mảng nối trên đùi. Blender tự căn từng bộ theo hộp bao, không dùng ảnh này để so chiều cao.
- [Trong làng](renders/round11/game.jpg): chín khung đôi 667 × 375, cùng tỉ lệ. Thấy rõ quần, đai, vai, gấu xẻ trước/sau của hai áo dài, còn Đêm Sao có phần đuôi nằm bên trong cape. [Cận cảnh, tủ đồ và HUD](renders/round11/detail.jpg): chín khung 667 × 375. Đã kiểm cả ba lựa chọn trong tủ khớp với người mặc, các nút áo, nẹp, dây đèn và huy hiệu. Đã bỏ các lượt thử có khung trước chồng lên khung sau, ảnh tủ chụp quá sớm và bản tự hạ tier. Ảnh cuối ép và kiểm tier 1.
- `game9.mjs:10`, `pairs11.mjs:5`: một Chromium headless, route nội bộ chỉ đọc `dist`, không bật server. Chuyển vai, chọn và mặc qua UI. Sáu ảnh tủ đồ/HUD chụp trang thật, không dàn cảnh. Chín ảnh đôi và ba cận cảnh dùng scene, renderer, shader và tư thế đang chạy; camera QA, tạm đặt hai root cùng hướng cách nhau 1,22 m, khôi phục sau khi chụp, không qua toàn bộ hậu kỳ. Cử chỉ tay và tuyết có thể khác giữa các lần chạy. `sheets11.py:12` ghép bảng, kiểm kích thước đầu vào game.

### Số đo và ngân sách

`fit11.test.mjs:12` đo GLB đã giải mã, ở bind pose. Mốc hông 974 mm, gối 517 mm, giữa đùi 745,5 mm. Cầu vai cao hơn khớp vai 49 mm, nửa bề ngang đai 187 mm tại cao độ 1.104 mm. Đơn vị cột gấu và đỉnh xẻ là mm từ mặt đất, làm tròn. Không tính cape trong số đo đuôi.

| Anh | Gấu thấp nhất | Đỉnh xẻ trước / sau | Tam giác | GLB byte | WebP thumb byte |
|---|---:|---:|---:|---:|---:|
| Tuyết Tinh | 730 | 853 / 852 | 10.096 | 208.760 | 17.600 |
| Đèn Lồng | 741 | 853 / 863 | 10.780 | 219.056 | 20.172 |
| Đêm Sao | 657 | 864 / 834 | 11.366 | 221.124 | 24.250 |

- Tier 0, 1, 2 cùng GLB, mỗi bộ một primitive, một draw, dưới 12.000 tam giác. Với cặp cánh vàng, rose và khăn rời, `wardrobe.test.mjs` đếm tối đa 18.878 tam giác Anh, 17.688 Em, 5 draw, cả hai LOD, chưa tính thân/mặt. Kiểm chốt cánh, lò xo, tháo áo và khôi phục hình học bằng bộ test hiện có.
- Sáu tệp public: 742.994 xuống 710.962 byte (giảm 32.032). Đối chiếu `Get-FileHash` SHA-256 với `dist`: 6/6 khớp. Tổng WebP tủ đồ kể cả thumbnail 2.479.086 / 2.500.000 byte. Tổng JS `dist/assets` trước và sau 2.018.086 byte, không tăng. Không thêm thư viện.

### Lệnh và đuôi log

~~~powershell
$blender='C:\Program Files\Blender Foundation\Blender 5.1\blender.exe'
& $blender -b --factory-startup --threads 6 --python-exit-code 1 -P lanes/S-char-body/plates9.py -- r11 him-snow him-lantern him-star her-snow her-lantern her-star
& $blender -b --factory-startup --threads 6 --python-exit-code 1 -P lanes/S-char-body/plates9.py -- r11 him-snow him-lantern him-star
node tools/blender/wardrobe/pack.mjs --outfits
python -X utf8 lanes/S-char-body/sheets11.py blender
node --test src/wardrobe/wardrobe.test.mjs src/wardrobe/flight.test.mjs lanes/S-char-body/motion10.test.mjs lanes/S-char-body/fit11.test.mjs
npm run typecheck
$env:NODE_PATH="$(Resolve-Path ../../christmas-tree/node_modules);$env:NODE_PATH"
node --test tools/vrm/vrm.test.mjs
node --test
npx vite build
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
node lanes/S-char-body/game9.mjs r11
python -X utf8 lanes/S-char-body/sheets11.py game
git diff --check
~~~

`pack.mjs --outfits` đọc cả 10 JSON. Worktree đã có bốn JSON không đổi của Đông ấm và Dạ đêm. Nếu dựng sạch, chạy thêm `atelier.py` với `-- him-winter him-wool her-winter her-wool` trước khi pack.

~~~text
GEOMETRY him True 45 parts, closed and unique per part, 10096 tris
GEOMETRY him True 46 parts, closed and unique per part, 11366 tris
GEOMETRY him True 48 parts, closed and unique per part, 10780 tris
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)
Blender quit

test focus exit=0
ℹ tests 33
ℹ suites 0
ℹ pass 33
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1160.152

npm run typecheck exit=0
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test exit=0
ℹ tests 331
ℹ suites 0
ℹ pass 331
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11200.3258

npx vite build exit=0
dist/assets/index-mhOF4wMi.js                   918.93 kB │ gzip: 350.23 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 516ms

158.0.8127.18 [ 667, 375, 1 ]
snow both equipped; HUD, UI, 0, 45, 180, detail
lantern both equipped; HUD, UI, 0, 45, 180, detail
star both equipped; HUD, UI, 0, 45, 180, detail
Page errors: 0
~~~

## Not verified / risks

- Lượt `node --test` đầu không có `NODE_PATH`: 320 đạt, một lỗi tải `sharp` tại `tools/vrm/codec.mjs:8`. Sau khi trỏ tới thư viện sẵn có của checkout chính, VRM đạt 11/11 và toàn bộ đạt 331/331. Không sửa test VRM hay cài gói. Cảnh báo chunk trên 900 kB có cả ở bản nền, cùng tên và kích thước entry.
- Chưa kiểm điện thoại vật lý, hai phiên mạng hoặc mọi tổ hợp động tác và phụ kiện. Ảnh kiểm trang phục trên rig Blender, không phải VRM.

## Requests to coordinator

Tích hợp đồng thời ba GLB và ba thumbnail. Không cần đổi hợp đồng rig, mạng hay shader.
