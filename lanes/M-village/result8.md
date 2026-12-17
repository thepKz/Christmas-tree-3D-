# M-village, vòng 8: làng đêm

[So sánh sáu cảnh](shots/round8/compare.webp). Trái: 5ad5ae8. Phải: vòng 8. Đã mở và kiểm 22 ảnh riêng ở 667×375. So cùng 14.712 góc GLB, không góc nào trong mẫu tăng quá 3 lượt vẽ. Tier 0 không tăng lượt vẽ.

## Done

- `src/village/festival.ts:11`: khói bếp nhiều lớp neo ở ống khói, trôi theo uWind trong không gian làng thay vì cong theo chiều ngang màn hình. Lửa dùng chung batch hơi khói, đèn dùng batch glint. `src/village/materials.ts:126`: thêm bóng người đi ngang sau nếp rèm, lệch pha theo tầng và hướng kính. Giữ cặp bóng của M7.
- `src/village/nightProps.ts:19`: mèo vằn có ria, mắt chớp, vòng cổ, chuông và đuôi cong trên bậu cửa phải nhà 01. Đo bằng raycast: mặt bậu cục bộ y=0,826. `src/village/nightProps.ts:72`: năm chim ức đỏ trên sống mái nhà thờ, x=-1,45, cao khoảng 11 m. `src/village/night.ts:13` nhận chuyển động air/land của ctx.player và net:partner, bay lệch nhịp rồi trở lại. Không khởi động chỉ vì bay ngang.
- `src/village/layout.ts:22`, `src/village/doorView.ts:14`, `src/village/villagerMotion.ts:44`: dốc đông nam, tránh cây trên đường trượt, hai bé cùng ngồi trên xe gỗ. Một bé giữ tay kéo, bé sau giơ tay. `src/village/nightProps.ts:95` và :119: thanh trượt cong, nẹp đồng, ván, đinh, dây; đèn võng giữa hai cột ven hồ, vòng đá và củi. Hai người sưởi ở (30; -18,15), ánh ấm lên bàn tay và áo. Giữ đôi trượt M7, thêm phản sáng trong `src/village/landscape.ts:115`.
- `src/village/landscape.ts:140`: hai vệt tĩnh mờ khi vào Dạo làng. 64 chỗ xoay vòng cho dấu chân người đồng hành và người tại máy nếu thiếu batch vfx, không đè lên dấu chân cục bộ của VFX. Dấu mới mờ từ giây 3 đến 10, bám mặt tam giác hiển thị; không in trên băng, trên không hoặc qua bước dịch chuyển xa.
- `src/village/greeting.ts:7`, `src/village/people.ts:92`: giữ vẫy tay, một bóng thoại 2,6 giây trên người gần nhất hiện trong khung. Vào dưới 3,05 m, rời quá 4,5 m để chào lại, ít nhất 5 giây giữa hai lần. Đọc khóa tùy chọn `villageGreetings` từ ctx.config, lấy 2 đến 8 dòng khác nhau tối đa 26 ký tự, chuẩn NFC. Mặc định bốn câu. Atlas chữ dựng một lần với --sans, dùng chung draw bóng chân.
- `src/village/night.ts:42`, `src/village/index.ts:21`: dùng chung thuộc tính đỉnh, chọn sẵn bộ chỉ mục theo bốn nhóm trong tầm nhìn, một mesh. Khấu trừ số tam giác thật trước chọn LOD nhà. Tái dùng ma trận, uniform, buffer, danh sách ứng viên và thứ tự LOD, không tạo mesh, atlas hay mảng mới trong vòng cập nhật M8. Tier 0 không tạo mesh đêm, dân bổ sung, atlas chào, texture lửa hay dấu chân động M8. Giữ chung địa hình để không lệch vị trí giữa hai người.

## Evidence

### Ảnh đã xem

Đã mở 84 ảnh trong `lanes/review/` trên hai bảng thu nhỏ; xem riêng `r19-m7-villagers.jpg` (so dáng và ánh sáng M7), `r9-m-village-667.webp` (hồ, cửa và đường), `r22-x4-q9.jpg` (hướng tới mái), `r22-ingame-667.jpg` (mật độ cảnh và HUD). Trong ảnh thử đã thấy đuôi mèo rời đốt, băng có sọc màu vuông, bệ bếp quá cao và xe thiếu bóng. Đã đổi sang đuôi liền, pha màu liên tục, hạ bệ bếp, thêm bóng bám xe rồi chụp và xem lại tất cả WebP dưới đây.

Từng ô ngân sách là lượt vẽ/tam giác của riêng M, cùng góc máy, mốc thời gian và tier. Tier 1 nếu không ghi khác. Cộng geometry × instance count của mesh visible trước khi renderer có thể cắt thêm, không phải toàn ứng dụng hay FPS.

| Ảnh 667×375 | uTime (s) | Trước | Sau | Δ lượt |
| --- | ---: | ---: | ---: | ---: |
| [smoke](shots/round8/smoke-667.webp) | 1.27 | 19/141170 | 19/141934 | 0 |
| [smoke-wind](shots/round8/smoke-wind-667.webp) | 3.8 | 19/141170 | 19/141934 | 0 |
| [cat](shots/round8/cat-667.webp) | 6.32 | 13/95854 | 14/99518 | +1 |
| [curtains](shots/round8/curtains-667.webp) | 17.92 | 16/116386 | 17/125094 | +1 |
| [curtains-2](shots/round8/curtains-2-667.webp) | 10.6 | 14/114576 | 15/118240 | +1 |
| [roof](shots/round8/roof-667.webp) | 0.27 | 13/108040 | 14/113244 | +1 |
| [roof-fly](shots/round8/roof-fly-667.webp) | 0.88 | 16/121925 | 17/130921 | +1 |
| [sled](shots/round8/sled-667.webp) | 4.5 | 13/97027 | 16/109739 | +3 |
| [sled-side](shots/round8/sled-side-667.webp) | 4.5 | 19/133241 | 22/145953 | +3 |
| [skate](shots/round8/skate-667.webp) | 1.89 | 23/139498 | 23/140262 | 0 |
| [rink](shots/round8/rink-667.webp) | 6.44 | 19/137967 | 21/150583 | +2 |
| [hearth](shots/round8/hearth-667.webp) | 7.1 | 15/110144 | 18/129664 | +3 |
| [fire](shots/round8/fire-667.webp) | 4.93 | 14/109951 | 17/129471 | +3 |
| [hello](shots/round8/hello-667.webp) | 28.25 | 16/150936 | 16/151702 | 0 |
| [tracks](shots/round8/tracks-667.webp) | 21 | 12/87840 | 12/88620 | 0 |
| [fading](shots/round8/fading-667.webp) | 27.5 | 12/87840 | 12/88620 | 0 |
| [melted](shots/round8/melted-667.webp) | 32 | 12/87840 | 12/88620 | 0 |
| [fireside](shots/round8/fireside-667.webp) | 8.24 | 21/149332 | 23/168868 | +2 |
| [sled-start](shots/round8/sled-start-667.webp) | 2.48 | 12/88007 | 15/100735 | +3 |
| [sled-end](shots/round8/sled-end-667.webp) | 6.28 | 14/105245 | 17/117973 | +3 |
| [hearth T2](shots/round8/hearth-667-high.webp) | 7.1 | 15/138736 | 18/153816 | +3 |
| [hearth T0](shots/round8/hearth-667-low.webp) | 7.1 | 13/87276 | 13/87276 | 0 |

Bộ đo cục bộ kế thừa M7 (trong assets-src, gitignored). Không mở browser hoặc dev server theo coord.md. Node nạp createVillage và GLB, texture cục bộ, giả lập DOM, xuất shader, uniform, ma trận, chỉ mục và instance. Bản trước dùng git show 5ad5ae8 qua hook trong bộ nhớ. Python chụp pbuffer EGL ANGLE GLES3, RTX 3060 D3D11, 4× MSAA, AgX 1,25 và sRGB. 14 chương trình trước, 19 sau biên dịch và liên kết được, kiểm GL sau draw và đọc pixel trả 0. Chữ trong ảnh dùng Segoe UI semibold qua Pillow thay canvas DOM. Không phải ảnh trình duyệt hay HUD. Ảnh mái bay dùng air (0,29 s), land (0,38 s), điểm (-1,46;10,95;-34,28); gió 0,2 và 0,91. Ảnh dấu chân dùng đường dự phòng khi không có VFX. Camera 43°, vị trí → đích:

~~~text
node assets-src/village/m8.mjs before
python assets-src/village/m8.py
node assets-src/village/m8.mjs
python assets-src/village/m8.py
smoke        11.8,9.67,21.31      → 9.46,9.57,23.35
smoke-wind   11.8,9.67,21.31      → 9.46,9.57,23.35
cat          4.47,1.13,18.98      → 4.97,1.06,20.01
curtains     4.11,1.54,17.95      → 4.78,1.43,20.17
curtains-2   4.11,1.54,17.95      → 4.78,1.43,20.17
roof         -4.65,11.48,-33.04   → -1.45,11.1,-34.25
roof-fly     -5.72,11.62,-33.43   → -1.45,11.87,-34.25
sled         30.31,2.37,25.64     → 28.28,1.85,28.27
sled-side    30.68,1.47,27.11     → 28.39,1.66,28.3
skate        35.46,1.37,-12.46    → 32.43,1,-8.05
rink         29.9,1.67,-6.92      → 30,1.1,-17.98
hearth       30.15,1.35,-14.49    → 30,0.98,-18.31
fire         30.14,0.65,-16.26    → 30,0.54,-18.12
hello        -1.23,1.56,-26.17    → -1.57,1.38,-30.62
tracks       0.25,2.47,23.65      → 0,0,26.02
fading       0.25,2.47,23.65      → 0,0,26.02
melted       0.25,2.47,23.65      → 0,0,26.02
fireside     31.56,1.52,-16.63    → 29.68,1.09,-18.86
sled-start   29.72,3.34,30.68     → 27.82,3.08,34.49
sled-end     29.1,1.46,20.84      → 27.23,0.97,23.75
~~~

### Kiểm thử và chi phí

`node --test src/village/doors.test.mjs`: 17/17. Bốn test ở :393, :434, :462 và :499 kiểm hạ cánh tại máy và qua sự kiện từ xa, trở về mái, tier 0, ghế và tư thế tay, bộ đệm dấu chân, chặn trùng VFX, câu chào và khoảng lặp. Quét cùng 613 điểm × 8 hướng/tier, FOV 60°, tỷ lệ 844/390, bước thời gian 0,016 s. Bản đầu vượt +3 ở ba góc tier 1. Sau khi đồng bộ LOD xe và chỉ vẽ nhóm cần thiết, chạy lại `node assets-src/village/m8scan.mjs before` và `node assets-src/village/m8scan.mjs`. Đối chiếu từng cặp theo chỉ số. Các cực đại trong bảng độc lập.

| Tier | GLB trước | GLB sau | Δ lớn nhất cùng góc | Số góc có Δ = +3 | Sau nếu thiếu GLB |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 | 28/113999 | 28/113999 | 0 | 0 | 23/77506 |
| 1 | 34/197927 | 35/197829 | +3 | 313 | 30/98880 |
| 2 | 38/309541 | 39/313761 | +3 | 224 | 32/130270 |

- astra-local: `node tools/gen-image.mjs assets-src/village/m8-flame.png "Game texture, single small Christmas campfire flame against entirely pure flat black background ..." opaque 1024x1024` (prompt rút gọn). Đã mở PNG nhận được 1254×1254 và WebP sau cắt. Sharp 224×304 q84, `public/textures/village/flame.webp` 9.182 byte. SHA-256 d1c1c12727b09762f469e6db9cf724390d7f1a7dc9eed474883c1530588e1922. Cả thư mục kể cả villagers.glb: 2.499.448 byte.
- Tổng JS `dist/assets/*.js`: 1.921.122 → 1.941.041 byte (+19.919). Không thêm phụ thuộc, không đổi contracts. Đã sửa lỗi TS2698 của nhánh shader tier 0 trong khi làm. Kiểm cuối, cả ba lệnh trả 0:

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
ℹ tests 257
ℹ suites 0
ℹ pass 257
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12624.8974

npx vite build
dist/assets/GLTFLoader-BYS_08L1.js               50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bujx-irF.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-Dpx6vnTp.js                   842.53 kB │ gzip: 322.16 kB

✓ built in 590ms
~~~

## Not verified / risks

Chưa đo GPU, heap hoặc FPS trên điện thoại thật, chưa nghiệm thu hậu kỳ và HUD ghép đủ lane, mạng hai máy hay font trong trình duyệt. Test hạ cánh dùng đúng các trạng thái của X4 nhưng không thay thế một chuyến bay tay thật. Giới hạn +3 là kết quả quét, không phải chứng minh cho mọi góc và mọi thời điểm. Các mốc bậu và mái theo GLB hiện hành; thiếu GLB nhà hoặc nhà thờ thì ẩn mèo hoặc chim. Xe và NPC cần villagers.glb. Không thêm collider cứng quanh NPC.

## Requests to coordinator

Kiểm lại chuyến bay tới sống mái, chữ trên HUD khi có tên hai người và ánh lửa sau bloom trên thiết bị đích. Không cần đổi API để chạy; nếu muốn tùy chỉnh câu chào có thể khai báo khóa tùy chọn villageGreetings trong GiftConfig.
