# Lane A-tree, vòng 6: cận cảnh cây 8,4 m

## Done

- `src/tree/growth.ts:125`, `src/tree/foliage.ts:46`: cành phụ có sống gỗ thuôn, lá xếp theo các nhánh so le, dùng seed riêng. `src/tree/shading.ts:57`, `src/tree/index.ts:117`: mảng tuyết theo hướng mặt lá, cùng gió, chạm và rũ tuyết. Lá gần mờ dần bằng dither từ 4,35 đến 6,5 m rồi bỏ lượt vẽ ở xa. Dùng lại atlas cũ nếu rime không tải được.
- `src/ornaments/hanging.ts:8`: ưu tiên bánh, châu đỏ, lính gỗ, nơ ở tầm mắt giữa các vòng sáng, loại vị trí vướng ảnh và ruy băng trước khi phân bố phần còn lại. Giữ 60/110/180 đồ treo và vùng tương tác. `src/ornaments/charms.ts:65`: dây mũ, tua vai, má, cúc, mắt, đường kem ở chân. `src/ornaments/finishes.ts:52`: phản chiếu dây đèn mô phỏng theo hướng nhìn trên nền PBR, không render thêm cubemap. `src/ornaments/index.ts:141`: sao xoay chậm qua lại ±0,52 radian để không quay cạnh về phía chính diện, giữ lõi sáng và tăng tương phản các mặt. Giảm chuyển động thì đứng yên.
- `src/lights/index.ts:165`: thu gọn danh sách instance gần camera, chỉ cập nhật sau mỗi 12 cm di chuyển, chừa biên 12 cm. Quầng sáng giữ đủ 800/1.800/4.000 điểm. `src/lights/motion.ts:37`, `src/lights/bulbs.ts:46`, `src/lights/silk.ts`: nhịp chuyển giữa các nhóm bóng, giảm tác động lên nền, giữ sóng chạm và reveal.
- `src/ornaments/charms.ts:243`, `src/ornaments/index.ts:29`: tám hộp quà trên thảm ở hai bên và sau gốc, gộp vào lượt vẽ đồ trang trí qua một ma trận tĩnh. Giữ quà GLB phía trước, đường ray, collider, profile và camera chung. Không đổi phụ thuộc.

## Evidence

### Ảnh đã mở và quan sát

Xem 77 ảnh trong `lanes/review/` bằng hai bảng thu nhỏ, rồi mở riêng `r1-closeup-1024x768.jpg`, `r4-tree-scale-667.jpg`, `r6-explore-667.jpg`, `r17-k8-closeups.jpg` và `r19-perf-667.jpg`. Ảnh cuối có HUD 84 calls/466k T1 là cảnh tích hợp cũ, không dùng làm mốc so sánh trực tiếp.

**Trái trước, phải sau. Hàng trên 2 m, hàng dưới 4 m.** Mỗi ô giữ số pixel gốc. Camera ở (0, 1.75, radiusAt(1.75) + d), nhìn ngang về mặt tán theo trục -Z, FOV dọc 40°, không đo từ tâm thân. Giữ 6 ảnh, cùng thời điểm 7,30 s, reveal 1, gió 0,35, seed cảnh 123. Mốc trước là `701cc79`.

- [T0, 667×375](round6-t0.jpg): hai cành dưới và cụm đồ treo hiện rõ thay cho khoảng tối quanh bông tuyết.
- [T1, 667×375](round6-t1.jpg): không còn ba quả châu liền nhau, thấy đủ mặt bánh, vân châu, lính và tuyết trên nhánh bên phải.
- [T2, 1366×768](round6-t2.jpg): thấy lớp lá chồng, hàng đèn cong trên kính, mép bánh, móc treo và nơ ở góc 4 m.
- [Chi tiết T2](round6-details.jpg): theo hàng là sao trước/sau, bánh/lính dưới 1 m, quà bên hông/mặt sau, toàn cảnh/đỉnh nhịp. Xem thêm 12 góc T1 quanh thân và ảnh khi thiếu gifts.glb trong lúc chỉnh.

Dùng adapter ANGLE cục bộ của vòng 4, Node 24.18.0, RTX 3060 D3D11. Đọc framebuffer Three.js thật sau `createPost`; không dùng browser/dev server. Thông số toàn lượt lấy từ `renderer.info.render` sau post, tách nhóm theo chênh lệch mỗi `renderBufferDirect`. Tệp chụp cục bộ dưới assets-src bị gitignore, cần adapter ở worktree này. Lệnh chụp:

~~~powershell
foreach ($tier in 0,1,2) {
  node assets-src/A-tree/r6/shot.mjs ('base'+$tier) $tier
  node assets-src/A-tree/r6/shot.mjs ('verify'+$tier) $tier sweep
}
~~~

### Ngân sách

Đơn vị: lượt vẽ / tam giác. Cột tổng gồm Environment, Village, Sky, Tree, Props, Ornaments, Lights, Memories, Particles và post. Ba cột cuối là phần đóng góp sau sửa tại góc đó, không cộng số điểm vào tam giác.

| Tier | Góc | Tổng trước | Tổng sau | Cây | Đồ treo và quà | Đèn |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| T0 | 2 m | 61 / 257.479 | 62 / 248.117 | 8 / 43.418 | 4 / 35.416 | 6 / 8.746 |
| T0 | 4 m | 65 / 236.105 | 66 / 251.207 | 8 / 43.418 | 4 / 35.416 | 4 / 4.282 |
| T0 | Xa | 77 / 232.695 | 75 / 235.113 | 6 / 36.494 | 6 / 31.498 | 4 / 4.282 |
| T1 | 2 m | 67 / 480.207 | 68 / 417.327 | 8 / 85.293 | 4 / 69.243 | 6 / 24.746 |
| T1 | 4 m | 66 / 365.823 | 67 / 393.663 | 8 / 85.293 | 4 / 69.243 | 4 / 7.818 |
| T1 | Xa | 76 / 362.088 | 74 / 355.589 | 6 / 63.054 | 6 / 59.465 | 4 / 7.818 |
| T2 | 2 m | 75 / 818.248 | 76 / 716.608 | 8 / 215.778 | 4 / 149.290 | 6 / 43.636 |
| T2 | 4 m | 75 / 651.562 | 76 / 689.490 | 8 / 215.778 | 4 / 149.290 | 4 / 17.828 |
| T2 | Xa | 87 / 663.565 | 85 / 586.033 | 6 / 130.558 | 6 / 123.652 | 4 / 17.828 |

Ở 2 m T1 giảm 62.880 tam giác, thêm một lượt vẽ so với mốc. Ở 4 m đèn vốn đã dùng quầng, nên chi tiết mới tăng 27.840 tam giác. Theo trần PF vòng 2/3, đỉnh trong **23 khung mỗi tier** (12 phương vị cách 30° ở 2 m, 4 m chính diện, xa, sao, quà và các góc kiểm chi tiết):

| Tier | Đỉnh tổng | Trần đối chiếu | Cây tối đa 6–12 ảnh | Đồ treo tối đa 6–12 ảnh | Đèn tối đa đo trong 23 khung |
| --- | ---: | ---: | ---: | ---: | ---: |
| T0 | 78 / 275.571 | 80 / 450.000 theo T1 | 8 / 43.454 | 7 / 37.258 | 6 / 11.242 |
| T1 | 77 / 436.166 | 80 / 450.000 | 8 / 85.533 | 7 / 71.565 | 6 / 33.946 |
| T2 | 88 / 742.485 | 95 / 900.000 | 8 / 215.962 | 7 / 153.892 | 6 / 57.988 |

Thời gian tạo cây gồm đọc texture cục bộ và cập nhật matrix lần đầu: T0 59,69 ms, T1 47,32 ms, T2 78,52 ms ở lần chụp cuối. Không gồm biên dịch GPU. Cả 69 khung gl.getError() = 0. Sau khi bỏ đọc vec4 bằng chỉ mục động trong shader rũ tuyết, 69/69 JPEG gốc giống từng byte với lượt trước đó, số đo không đổi. Lệnh sound:beat giả lập ở 7,23 s, beat 3, bar 1, 120 BPM: so hai JPEG T1 tại 7,30 s cùng camera, độ sáng L trung bình 94,47 → 99,45/255. Đây không phải kiểm âm thanh bằng tai.

### Texture và bundle

Một yêu cầu astra-local; đã xem PNG trước khi chuyển WebP 768×768 có alpha, q86, 219.874 byte. Tổng `public/textures/tree` 1.845.904 byte. Lệnh:

~~~powershell
node tools/gen-image.mjs assets-src/A-tree/r6/snow.png "An orthographic top view high resolution game foliage texture cutout. One single isolated real Nordmann Christmas fir sprig on a fully transparent background. Vertical central cinnamon twig running straight up from bottom center to a tapered green tip at the top, flat broad symmetrical fan of 8 little alternating forks with thick three-dimensional forest green needles and silvery tips. Fresh patches of powder snow resting along the upper faces and shoulders of the little branchlets, fluffy white crystals on about 25% of its area. The rest must be rich deep emerald. Branch texture visible. Straight upright, centered, fills the entire square nearly edge to edge, no cropping. Flat even lighting, no shadow, no decorations, no text, no cones, no ground, transparent outside of foliage silhouette." transparent 1024x1024
~~~

Build mốc: `node node_modules/vite/bin/vite.js build --outDir assets-src/A-tree/r6/before-build --logLevel warn`. Entry 800.133 → 805.806 byte (+5.673). Nén cả hai bằng cùng `node:zlib.gzipSync`: 305.249 → 307.315 byte (+2.066); Vite dùng cách tính riêng bên dưới.

### Kiểm tra (exit 0)

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

npm run check:dau
> node scripts/check-dau.mjs
check-dau: 0 hits

node --test src/tree/scale.test.mjs src/tree/closeup.test.mjs
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0

node --test 'src/**/*.test.mjs' 'server/*.test.mjs' 'lanes/PF-perf/*.test.mjs'
ℹ tests 200
ℹ suites 0
ℹ pass 200
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7367.6811

node src/sound/selftest.mjs
35 samples, 939501 bytes, 67s mono
dry medley tier 0: 144s, 1406 notes, max 15 voices, -16.8 LUFS, -0.1 dBTP
dry medley tier 1: 144s, 1544 notes, max 18 voices, -16.6 LUFS, -0.9 dBTP
dry medley tier 2: 144s, 1608 notes, max 18 voices, -16.6 LUFS, -0.2 dBTP
dry letter tier 1: 16s, 112 notes, max 17 voices, -22.7 LUFS, -9.3 dBTP

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index--9TwV5rM.js                   805.80 kB │ gzip: 309.26 kB
✓ built in 702ms
~~~

Đã sửa lỗi kiểu mảng bóng TS7034/TS7005 và dời nơ khỏi vùng ảnh khi có 11–12 ảnh theo test. Lần chạy rộng đầu thiếu ffmpeg và ffprobe trong PATH rút gọn. Chạy lại với PowerShell có C:\ffmpeg\bin đạt như trên, không đổi mã âm thanh. `git diff --check` sạch.

## Not verified / risks

- Không chứng nhận 60 fps trên điện thoại hay tổng PF của ứng dụng tích hợp. Chưa chạy HUD, nhân vật K8, Santa, mạng, tương tác người dùng hoặc finale đầy đủ trong trình duyệt. Cảnh đo có mẫu ảnh cấu hình và hiệu ứng nhưng không có UI lightbox.
- ANGLE còn cảnh báo X4000 dyn_index_vec3_int đã có ở mốc trước. Không ghi nhận lỗi compile/link. Phản chiếu châu là xấp xỉ, không phản chiếu từng bóng theo vị trí thực.

## Requests to coordinator

Chạy lại ma trận PF trên bản ghép có nhân vật và finale, ưu tiên T1 đi bộ 667×375 và góc 120° ở 2 m. Không cần đổi hợp đồng.
