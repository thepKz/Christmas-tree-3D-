# Lane M-village result

## Done

Bản nền `d803328` đã có làng, các nhà Blender trên điện thoại và ba nội thất. Vòng này giữ nguyên `createVillage(ctx)` và kiểm tra lại trên bản đã hợp nhất. Xem [tám góc làng](shots/village-667.webp), [trước và sau](shots/comparison-667.webp), [chín góc hiên](shots/approaches-667.webp) và [hành trình qua ba cửa](shots/doors-667.webp). Mỗi ô là 667×375. Các báo cáo nội thất trước ở [vòng 4](result4.md) và [vòng 5](result5.md).

- `src/village/index.ts:11`, `architecture.ts:11`: nhận diện cabin của cảnh nền, đặt cùng khói bếp ở cuối đường tây, khớp collider (-58, 0), không tải thêm bản thứ hai. Trước đây cabin chắn đường bắc ở z = -21. Vẫn dùng GLB riêng hoặc nhà thủ công nếu thiếu cảnh nền. Trả vị trí và hướng cũ khi dispose.
- `src/village/doorView.ts:6`: giữ mảng phản chiếu và bóng quà ở tâm. Giới hạn mặt tuyết cũ theo các vòng đỉnh để không che đá lát, dấu giày, chợ và hồ băng của `landscape.ts:44`. Căn các phần của thông theo chân thân và địa hình, chuyển cây chắn hiên, đường hoặc hồ ra ngoài vùng đi bộ. Lưu và phục hồi các ma trận, độ cao và drawRange. `layout.ts:12` vẫn sở hữu độ cao nền và `layout.ts:112` đăng ký va chạm.
- `src/village/festival.ts:78`, `:127`, `:148`: thay thanh xanh bằng dải lá võng nhiều mặt, cắt alpha, giảm lớp ở mái xa trên tier 0. Đèn sao có hai mặt giấy lụa in hoa, sườn, nẹp, hạt và tua đỏ nối với khung. Dây, tán thông và đèn sao gộp vào một mesh. Ánh sáng dùng `uTime` và `uReveal` chung. Giữ khói, hơi quầy rượu, cặp đi bộ và hai người trượt băng phản chiếu dưới hồ.
- `src/village/materials.ts:4`, `:112`, `architecture.ts:99`: bóng người và sương viền bám UV kính thay vì lặp theo tọa độ thế giới lên cả đèn. Giữ thanh dài, khung kính và gờ mái khi lọc tam giác nhỏ ở LOD xa, vẫn dùng shader giản lược ngoài 45 m và giữ ngân sách cứng.
- `src/village/doorView.ts:88`: chặn cả nhóm hiệu ứng đang ẩn lúc vào phòng nếu nó tự bật lại sau cập nhật; khôi phục đúng trạng thái khi ra. Giữ hành vi chuyển góc nhìn thứ nhất khi sát tường và nút cửa góc phải dưới đã có trên bản nền.
- `src/village/doors.test.mjs:158`, `:198`, `:231`, `:312`: kiểm tra ẩn và phục hồi lớp ngoài trời, đường, hồ, cabin, collider, hai trạng thái có và thiếu GLB và ngân sách theo góc máy.

## Evidence

### Ảnh và dung lượng

Hai lệnh `node tools/gen-image.mjs` dùng astra-local, chạy song song với hai yêu cầu. Đã mở cả hai ảnh gốc, kiểm tra alpha trên nền tối và xem trong WebGL. Cắt dải thông theo kênh alpha, giảm kích thước Lanczos rồi mã hóa WebP chất lượng 84. Không đưa PNG, thông tin cấu hình hay dữ liệu đăng nhập vào Git.

```text
saved assets-src/village/fir-rope.png 1441151 bytes
saved assets-src/village/lantern-silk.png 2989523 bytes
```

| Tệp trong public/textures/village | Kích thước | Byte | SHA-256 |
| --- | ---: | ---: | --- |
| fir-rope.webp | 1024×136 RGBA | 88,162 | 889b52f75e90045d045feb9a76eccd0c5748023d81590f03f2ab52a157052bf0 |
| lantern-silk.webp | 384×384 RGB | 56,738 | ac8a8dd693b4bc9874564bb8846ab7b4c9e3435964017fe91145dc4c5babd896 |

`(Get-ChildItem public/textures/village/*.webp | Measure-Object Length -Sum).Sum`: 1,832,474 lên **1,977,374 byte** (+144,900), dưới 2.5 MB. GLB của L không tính vào texture M. Ảnh nghiệm thu không nằm trong `public`.

`(Get-ChildItem dist/assets/*.js | Measure-Object Length -Sum).Sum`: 1,647,423 lên **1,651,899 byte** (+4,476) trên cùng nền `d803328`. Chunk chính gzip 251.09 lên 252.40 kB. Không thêm gói.

### Ngân sách riêng của làng

`node --test src/village/doors.test.mjs` trả 0. Mỗi cấu hình có 613 điểm trong bán kính 70 m cách nhau 5 m, mỗi điểm 8 hướng, FOV 60°, tỷ lệ 844/390. Cộng mesh đang hiện nhân số instance, trước frustum culling bổ sung của renderer. Hai cực đại độc lập. Đọc GLB Meshopt thật từ đĩa, giả lập DOM, giải mã ảnh và HTTP, thử thêm toàn bộ GLB trả 404. Không dùng số toàn ứng dụng làm số làng.

```text
GLB tier=0 poses=4904 calls=28 triangles=113999 colliders=331
GLB tier=1 poses=4904 calls=33 triangles=197999 colliders=338
GLB tier=2 poses=4904 calls=36 triangles=290591 colliders=338
fallback tier=0 poses=4904 calls=25 triangles=84744 colliders=317
fallback tier=1 poses=4904 calls=32 triangles=107824 colliders=324
fallback tier=2 poses=4904 calls=34 triangles=139108 colliders=324
```

```text
ℹ tests 12
ℹ suites 0
ℹ pass 12
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3160.5831
```

### TypeScript và bundle

`npm run typecheck` trả 0:

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

`npx vite build` trả 0:

```text
dist/assets/GLTFLoader-LuQok_bL.js               50.65 kB │ gzip:  14.52 kB
dist/assets/three-vrm.module.min-Bbgv6ZIo.js    147.01 kB │ gzip:  34.64 kB
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CH6ffr53.js                   651.51 kB │ gzip: 252.40 kB

✓ built in 581ms
```

### QA 667×375

Theo `ROUND6.md` dùng một Chromium headless mỗi lượt, không chạy dev server. Playwright phục vụ tệp từ `dist` bằng route cục bộ, chặn service worker và yêu cầu ngoài. Hai script đo cục bộ dưới `assets-src/village/` được gitignore. `round-m.mjs` dùng hook trong bộ nhớ cho `tests/e2e/doors.mjs`, không đổi tệp của QA: thư mục xuất đổi về M, đọc `aria-label` của nút chỉ có biểu tượng thay `innerText`, tính hướng từ `camera.getWorldDirection` vì máy trùng tọa độ ngang của nhân vật khi sát tường. Lần đầu chỉ đổi nhãn, script chọn phím A sai và hết hạn 2,5 s tại cửa 01. Chạy lại cùng bản thích ứng trước và sau thay đổi. Đây không phải tuyên bố bộ e2e nguyên bản đã qua.

```powershell
$env:QA_CHROME="$env:LOCALAPPDATA\ms-playwright\chromium-1254\chrome-win64\chrome.exe"
$env:STAGE='before' # chạy trên bản nền; sau build cuối dùng 'after'
node --import ./assets-src/village/round-m.mjs tests/e2e/doors.mjs
$env:STAGE='angles'
node --import ./assets-src/village/round-m.mjs assets-src/village/inspect-m.mjs
```

```text
doors RECORDED switch him and her, interior_01 in and out (tap), interior_04 in and out (E), interior_07 in and out (tap), story restored after doors console groups: 17
```

- [V06 cũ](../V-qa/shots/V06-lod.webp): ở góc mặc định tier 1, 4 tâm nhà chiếu trong khung là `/glb` cách 36.05-39.71 m và 2 `/glb-lod` cách 51.75-52.18 m. Không có nhà hộp trong mẫu. Tại đây riêng M có 23 lượt và 132,493 tam giác. Toàn ứng dụng cùng tuyến trước 115/602,945, sau 111/575,541. Bản nền đã có nhà Blender; cột trái [so sánh](shots/comparison-667.webp) là nền hợp nhất, không phải lỗi cũ của QA.
- [V07 cũ](../V-qa/shots/V07-pine.webp): tuyến QA đi bằng Shift + WASD. Kiểm riêng bằng cách đặt nhân vật ở từng hiên và kéo máy lệch -36°, 0°, +36°. [9/9 góc](shots/approaches-667.webp) thấy nhân vật và cửa, không có cành chắn. Khi đứng quay lưng vào tường, máy có thể chuyển sang góc nhìn thứ nhất như thiết kế.
- [V08 cũ](../V-qa/shots/V08-snow.webp): [ba phòng](shots/doors-667.webp) đều trả GLB 200, đúng cặp sự kiện vào và ra, phục hồi collider và ngắm cây. Lúc chụp trong phòng và sát cửa ra, gốc cảnh chỉ hiện `character` và `interior_01`, `interior_04` hoặc `interior_07`. Lò sưởi còn hoạt động, không có tuyết phủ đồ đạc. Tuyết trở lại khi ra ngoài.
- [V09 cũ](../V-qa/shots/V09-eyes.webp): nút ở x=585, y=223, rộng và cao 50 CSS px cho cả 6 lượt. Không giao joystick hoặc che mặt ở ảnh đã kiểm, nhà 07 sát cửa dùng góc thứ nhất. Không sửa CSS đã đạt trên bản nền.
- RTX 3060, ANGLE D3D11, DPR thiết bị 2, DPR dựng 1.6, tier 1. Đọc kết quả truy vấn GPU của ứng dụng ở góc quảng trường trong 100 khung hình: lần chụp 101 kết quả, trung vị 3.987 ms, p95 10.754 ms; lần kiểm góc 100 kết quả, trung vị 1.979 ms, p95 2.915 ms. Đây là thời gian GPU toàn khung, không phải chi phí riêng M. [Ảnh ngoại cảnh](shots/village-667.webp) dùng camera kiểm tra đặt tại các điểm, không phải tuyến đi bộ tự động.

## Not verified / risks

- Chưa đo máy Android/iOS thật, Safari hoặc tốc độ mạng. Không kết luận 60 FPS trên điện thoại từ Chromium giả lập. Không kiểm tra đồng bộ hai người.
- Khi mở cảnh có lúc gặp `GL_INVALID_VALUE: glGetProgramiv` (1281) trên cả bản gốc và bản sau. Các mẫu sau lúc khởi tạo trả 0, không ghi nhận lỗi biên dịch shader hay module bị bỏ. Có cảnh báo `THREE.Clock`, font ngoài bị chặn trong thử nghiệm và `[gltf] timeout` kể cả với GLB đã nhận và đã vẽ. `src/core/gltf.ts` không hủy timer khi tải thành công; không sửa core.
- Bắt cặp với môi trường qua tên vật liệu, mesh thông, vị trí cabin và các vòng đỉnh từ tâm của `Windblown powder`. Nếu D thay đổi cấu trúc cần kiểm lại. Không đổi tệp D, L, K, E, core hay QA. LOD xa vẫn bỏ chi tiết nhỏ. Số cực đại là số đo lấy mẫu, không phải mọi góc liên tục.

## Requests to coordinator

- Giữ một nguồn cabin và một mặt đường. Kiểm lại mẫu phối cảnh sau khi ghép thay đổi D hoặc PF, đặc biệt các vòng đỉnh nền tuyết. Theo dõi lỗi GL khởi động và timer GLB chung.
- Nhờ QA cập nhật hai giả định nhãn nút và hướng camera trong `tests/e2e/doors.mjs`. Không cần đổi hợp đồng `Ctx`.
