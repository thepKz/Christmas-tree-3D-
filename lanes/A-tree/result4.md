# Lane A-tree, vòng 4

## Done

- `src/tree/profile.ts:6`: tán cao tới 8,4 m, bán kính 3,2 m, thân trống 0,8 m. Tâm sao 8,76 m, đỉnh 9,316 m. `src/tree/index.ts:70`, `src/tree/growth.ts:71`, `src/tree/foliage.ts:10`, `src/tree/shading.ts:28`: dựng cành, hốc ảnh và ánh hắt trong hệ cục bộ, chỉ nhân tỷ lệ cây một lần. Giữ mật độ, độ rủ, seed và nhịp gió. Thảm thu vào bên trong đường ray.
- `src/ornaments/hanging.ts:6`, `src/ornaments/index.ts:38`, `src/ornaments/crown.ts:68`, `src/ornaments/finishes.ts:123`: đồ treo và đích chạm ×1,6, sao và ruy băng ×2. Chừa chỗ theo số ảnh cấu hình, không cố định sáu. `src/memories/index.ts:24`, `src/memories/sparkle.ts:71`: khung ×1,6 gồm móc, mặt ảnh, vùng chạm và điểm lóe.
- `src/lights/index.ts:26`, `src/lights/bulbs.ts:59`, `src/lights/silk.ts:6`: dây, bóng, tầm sáng, quầng và vệt lụa theo tỷ lệ cây. Đổi cả ngưỡng phân biệt bóng nhỏ trong shader. `src/particles/sparks.ts:37`, `snow.ts:25`, `powder.ts:28`, `finale.ts:39` cùng thư mục: mốc sáng đom đóm, ánh ấm trong tuyết, đường hạt bay lên và tâm kết màn.
- `src/props/railway.ts:141`: ray tròn bán kính 2,4 m. Tách khổ ray và toa GLB khỏi bán kính vòng để toa cao nhất không quệt lá. Khớp hơi nước, đèn đầu tàu, bóng đổ và khoảng cách toa. `src/props/path.ts:132`: đưa người tuyết, biển thư, cột đèn và hang đá ra khỏi tán. Quà đã tự nhận profile ở `src/environment/index.ts:86`, không nhân đôi lần nữa. Không đổi vòng sân hay tệp làng.
- `src/story/camera.ts:31`, `src/story/camera.ts:65`: điểm đặt máy mở màn, quỹ đạo, tâm nhìn, giới hạn zoom, khoảng cách soi ảnh và kết màn. Lệch máy sang trái để trăng không chồng lên sao. Không đổi thời lượng hay điều khiển Đi bộ.
- `src/tree/index.ts:43`: mở rộng collider thân có sẵn thành 3,34 m để chắn cả tán thấp. Khi thiếu làng, tự đăng ký. Khi tháo cây, trả bán kính cũ hoặc gỡ đúng collider đã thêm. `src/tree/scale.test.mjs:16` kiểm cả hai đường, đi, nhảy, lách qua và dọn dẹp ở ba tier.

## Evidence

### Ảnh đã mở và xem

Đã mở bảng ghép đủ 12 tệp trong `lanes/review/`, nhất là `r1-closeup-1024x768.jpg`, `r2-wide.jpg`, `r2a-wide.jpg`, `r3-village.jpg`, `r3-walk-back.jpg`, `r3-walk-front.jpg`. Ở bản cũ sao lẫn mái nhà; khi thử góc mới lần đầu sao lại lẫn trăng. Đã so sáu góc máy, bốn hướng phố, lưới 16 vị trí phía đông, cận sáu ảnh, đỉnh sao, người tuyết, biển và tàu. Đã mở lại bản ghép cuối sau khi sửa phông tiêu đề thiếu dấu Việt.

- [Trước và sau](round4-compare.jpg): cùng seed, thời điểm và FOV trong mỗi cặp. Hàng 1 là camera riêng của từng bản. Hàng 2 khóa cùng máy `(-1.044,4.35,16.8068)` nhìn `(0,4.2,0)`, FOV 40°. Hàng 3 đặt chân `(0,0,7)`, mắt `(0,1.65,7)` nhìn `(0,3.54,0)`, FOV 70° để thấy cả cây. Hàng 4 từ phố đông `(24,1.65,-1)` nhìn `(0,3.75,0)`, FOV 40°. Hàng 5 là 844×390.
- [Bốn hướng và đường bay](round4-field.jpg): bắc, đông, nam, tây, thêm điểm đúng trục `(25,1.65,0)` có đèn chắn, cận đoàn tàu và các mốc camera. Đã xem thêm ảnh dọc 375×812, hai mép tán bị cắt như dự kiến khi giữ chiều cao.
- [Camera Đi bộ và chi tiết](round4-details.jpg): chạy `follow` thật với người ở `(0,0,7)`, FOV 43°, máy `(0,1.7626,10.7603)` nhìn về vai. Ở góc mặc định này, chỉ thấy phần dưới cây, không phải góc rộng hàng 3. Các ô còn lại là cận khung, ảnh giấy, sao và biển thư.

Đây là ảnh đọc từ framebuffer Three.js, không phải ảnh tạo sinh hay ảnh trình duyệt. Node 24.18, ANGLE GLES 3.0 trên RTX 3060, vẽ environment, village, sky, tree, props, ornaments, lights, memories, particles và `createPost` thật với GLB, texture, shader của dự án. Dùng adapter cục bộ cho canvas, sự kiện, đọc tệp và bỏ UI lightbox. Mã nền lấy bằng `git show a2ae935:<path>`. Không mở browser hay dev server. Dùng lại texture astra-local có sẵn: cận cảnh cho thấy lá, thêu nhung, viền kim loại và gỗ đã đủ chi tiết; không phát sinh ảnh nguồn, chi phí hay texture tải thêm.

Các lệnh chụp chính (trong từng phiên PowerShell riêng, công cụ phụ thuộc máy ở `assets-src/A-tree/r4/` được gitignore, chỉ đưa ba bảng ảnh vào commit):

```powershell
$env:PROOF='1'; $env:BASE='1'; node assets-src/A-tree/r4/shot.mjs old 2
$env:PROOF='1'; $env:CHECK='1'; node assets-src/A-tree/r4/shot.mjs new 2
$env:PAIR='1'; $env:BASE='1'; node assets-src/A-tree/r4/shot.mjs old 2
$env:PAIR='1'; node assets-src/A-tree/r4/shot.mjs new 2
$env:CHECK='1'; $env:CLOSE='1'; node assets-src/A-tree/r4/shot.mjs close 2
python -X utf8 assets-src/A-tree/r4/sheets.py
$env:FAST='1'; $env:CHECK='1'; $env:PERF='1'; foreach($tier in 0,1,2){node assets-src/A-tree/r4/shot.mjs ('perf'+$tier) $tier}
```

Đo phép chiếu tại 0 đến 4,6 giây, bước 1/60 giây và điểm dừng 4,61 giây. Chiều cao từ gốc đến đỉnh sao 75,72–76,44%, lúc dừng 76,03%. Tính từ mép trước thảm đến sao 80,89–84,25%, lúc dừng 80,89%. Không tính bloom. FOV dọc giữ nguyên khi đổi 1024×768 sang 844×390. Soi ảnh số 1 rồi quay lại, sai số vị trí máy 0. Không có đỉnh hình học cây nhô ra trước hình chữ nhật sáu khung ở tư thế tĩnh trên cả ba tier.

Ở lần thử đầu, toa cuối cao 0,902 m trong khi lá thấp nhất trên vành quét ở khoảng 0,813 m. Sau chỉnh, T1/T2 cao nhất 0,748 m, đỉnh hình học lá thấp nhất trên vành quét 0,815 m (làm tròn), chênh khoảng 6,6 cm. Ray từ 2,203 đến 2,598 m, quà tới 1,857 m, thảm tới 2,032 m. T0 dùng tàu thủ tục cao 0,548 m, lá từ 0,825 m. Đây là đo đỉnh tĩnh trong không gian thế giới, không phải phép thử giao cắt mọi tam giác khi chạm.

### Ngân sách

Số lượt vẽ / tam giác theo hình học, tính các instance và nhóm vật liệu, không tính proxy chạm có material ẩn. Cấu hình sáu kỷ niệm. Particles ghi riêng số điểm cấp phát, gồm cả lớp chưa bật. Tinh thể tuyết là InstancedBufferGeometry với 12 tam giác mỗi bản, không phải chỉ 12 tam giác cho toàn bộ lớp.

| Mô-đun | T0 | T1 | T2 |
| --- | ---: | ---: | ---: |
| Cây | 7 / 44.612 | 7 / 89.294 | 7 / 216.346 |
| Đồ treo | 14 / 38.536 | 14 / 79.821 | 14 / 169.852 |
| Đèn | 6 / 36.080 | 6 / 121.724 | 6 / 192.404 |
| Kỷ niệm | 15 / 12.597 | 15 / 20.205 | 15 / 29.093 |
| Đạo cụ lúc chụp | 13 / 25.792 | 15 / 53.632 | 17 / 72.934 |
| Hạt | 6 / 768 + 5.520 điểm | 6 / 1.728 + 11.988 điểm | 6 / 3.360 + 25.792 điểm |

`createTree` gồm nạp tệp cục bộ mất 61,89 / 67,43 / 97,80 ms. Tổng **cảnh thử** ở Khám phá theo `renderer.info` có hậu kỳ, 1024×768, 30 lần vẽ sau làm nóng. Đo thời gian tường `post.render(0)` đến `gl.finish()`, gồm chi phí cầu nối JS/native, không phải GPU timer hay FPS của ứng dụng.

```text
T0 109 calls   285779 triangles   9368 points   median30/p95 ms 6.7327 11.9197
T1 113 calls   581250 triangles  18687 points   median30/p95 ms 7.8095 17.3929
T2 125 calls  1178800 triangles  35162 points   median30/p95 ms 22.5417 43.4863
```

### Kiểm tra dự án

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit=0

npm run check:dau
> node scripts/check-dau.mjs
check-dau: 0 hits
dau exit=0

npx vite build
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-C0Jn9maH.js                 618.34 kB │ gzip: 238.68 kB
✓ built in 504ms
vite exit=0

node deploy/stamp-sw.mjs
sw de164116c570418a4123: index.html + 87 resources

$env:VERIFY_DIST='1'; node --test server/room.test.mjs server/sw.test.mjs src/net/net.test.mjs src/character/physics.test.mjs src/tree/scale.test.mjs
ℹ offline 88/88, de164116c570418a4123
ℹ tests 31
ℹ suites 0
ℹ pass 31
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1063.4525
tests exit=0

node src/sound/selftest.mjs
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP
selftest exit=0
```

Lần đầu bật VERIFY_DIST trước khi stamp: 30/31, `server/sw.test.mjs:94` đọc `paths` của release null. Chạy bước stamp chuẩn cho `dist` và kiểm lại đủ 31/31. Không sửa SW hay server. Entry trước `index-DojWOJjQ.js` 616.807 byte, gzip 238,15 kB. Sau 618.349 byte, tăng 1.542 byte hoặc khoảng 0,53 kB gzip. `git diff --check` sạch.

## Not verified / risks

- Không có nhân vật, giao diện DOM hoặc thao tác tay trong ảnh. Chưa xác minh FPS điện thoại; T2 ngoài màn hình có trung vị trên 16,67 ms. ANGLE có cảnh báo X4000 chỉ số vector động cả trước lẫn sau, các lần chụp cuối `gl.getError()` bằng 0.
- Mái hiên nhà hai tầng là 5,34 m theo `tools/blender/village/houses.py:147`. Đỉnh sao bằng 1,74 lần, không tròn 2 lần; nhà ba tầng có mái hiên 8,01 m. Giữ đúng chiều cao bắt buộc thay vì sửa nhà. Có điểm nhìn rõ ở cả bốn phố nhưng không phải mọi vị trí: đèn treo giữa đường và thông rừng che một phần tại trục đông, cabin cũ chắn trục bắc ở z = -25.

## Requests to coordinator

Khi ghép, kiểm máy thật ở góc Đi bộ mặc định, đường phố đông và bắc, cùng tốc độ khung hình. Nếu cần mở trọn trục nhìn, điều phối vị trí thông rừng, cabin và dây đèn đường ở lane môi trường/làng; không cần đổi vòng sân.
