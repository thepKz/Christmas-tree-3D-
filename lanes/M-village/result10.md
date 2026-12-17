# M-village, vòng 10: Treo châu

**Solo chơi đủ năm lượt.** Cùng một giỏ trên hai bus đã qua test. Chưa thể chơi qua WebSocket hoặc dùng quà chợ thay quà Santa trong Q9 trên nền `75a5271`. Cần hai điểm nối mô tả ở [O-request.md](O-request.md). Không chạm file O, Q, core hay cấu hình chung.

## Done

- `src/village/baubles.ts:21` và `src/village/baubles.css:1`: đến gần trong 1,65 m, nhấn E hoặc chạm Nhặt châu. Không cần đi chợ trước. Cũng có thể bắt đầu từ Tìm châu ở cây. Hướng dựa trên máy quay và khoảng cách thẳng đến mục tiêu. Đến cách cây tối đa 2,45 m, nhấn Treo châu một lần cho mỗi quả. Dùng prompt chung, ưu tiên sau ảnh, cửa và Santa; ẩn trong phòng và ngoài chế độ đi bộ.
- `src/village/baubles.ts:37`: bit theo vị trí, hợp hai tập bằng OR, bỏ gói sai và echo, gửi lại khi gặp bạn. Mỗi lần tạo làng chỉ phát một `inventory:add` cho người chơi tại máy này. Dùng `market-starlight`, không giả mạo `santa-moonlight` hay đánh dấu đã gặp Santa.
- `src/village/layout.ts:116`, `src/village/index.ts:34`: cây ở X/Z (-13,30; 13,30), cách tâm 18,81 m, trước hai dãy sạp. Collider riêng, hoàn trả cùng làng. `src/village/marketArt.ts:26`, `src/village/marketLights.ts:8`: cành phủ tuyết, chậu đai đồng, ngôi sao hai mặt, châu men hoa dệt, móc, năm dây võng, hai gói buộc nơ. Dùng một mesh, cắt tầm nhìn, chọn khoảng chỉ mục cho số hộp, trừ chi phí trước khi chọn LOD nhà. `src/village/landscape.ts` thêm bóng sát nền và ánh vàng khi đủ châu.
- `src/village/people.ts:146`, `src/village/villagerMotion.ts:143`: bốn người bán nâng cốc và vẫy tay ba giây, theo đồng hồ có sẵn. Một hộp khi solo, hai hộp khi đã có bạn cùng phòng. Đồng hồ vật liệu tôn trọng giảm chuyển động.

## Evidence

### Ảnh đã mở

Đối chiếu [sạp và dân làng](../review/r19-m7-villagers.jpg), [ánh sáng và lời chào](../review/r26-m8-village.jpg), [trục chợ](../review/r9-m-village-667.webp), [HUD](../review/r32-ct-orbit-667.jpg) và [Trao quà](../review/r22-x4-q9.jpg). Giữ lối nhìn dọc chợ, không dựng nút mới đè cụm điều khiển.

Đã mở 26 WebP mới, từng ảnh **667×375**. Tier 1 trừ khi ghi khác:

- [Kính và khóa châu](shots/round10/glass.webp), [đỏ](shots/round10/pickup.webp), [ngọc](shots/round10/pickup1.webp), [cam](shots/round10/pickup2.webp), [tím](shots/round10/pickup3.webp), [hồng](shots/round10/pickup4.webp).
- Cùng máy nhìn cổng chợ: [0/5](shots/round10/tree0.webp), [1/5](shots/round10/tree1.webp), [2/5](shots/round10/tree2.webp), [3/5](shots/round10/tree3.webp), [4/5](shots/round10/tree4.webp), [5/5](shots/round10/tree5.webp). Quả đỏ bật dây thấp, quả hồng bật dây cao và làm xuất hiện hộp đầu tiên. Thứ tự dây theo ID, không bắt buộc nhặt theo thứ tự này.
- [Một hộp](shots/round10/solo.webp), [bạn vào muộn](shots/round10/pair.webp), [toàn cảnh](shots/round10/cheer.webp), [dây và cành](shots/round10/detail.webp), [nâng cốc](shots/round10/toast.webp), [mặt sau](shots/round10/rear.webp). Mặt sau thấy dây sáng, năm quả tập trung về phía quảng trường.
- Tier 0: [kính](shots/round10/tier0-glass.webp), [cây](shots/round10/tier0-tree5.webp), [quà](shots/round10/tier0-pair.webp), [quầy](shots/round10/tier0-toast.webp). Tier 2: [kính](shots/round10/tier2-glass.webp), [cây](shots/round10/tier2-tree5.webp), [quà](shots/round10/tier2-pair.webp), [quầy](shots/round10/tier2-toast.webp).

Bộ chụp cục bộ kế thừa M9, không commit `assets-src`. Lệnh `python -X utf8 assets-src/village/m10gl.py 1` (chạy thêm 0 và 2). Three WebGLRenderer, ANGLE EGL GLES3, RTX 3060, MSAA 4×, AgX 1,25. Nạp `createVillage` và GLB thật, đặt chân lần lượt cách từng điểm 1,22 m, đến trước cây 1,65 m. Nhấn prompt qua sự kiện click DOM giả, sau đó phát `net:partner` để kiểm hộp thứ hai. Tất cả lượt cuối `client: 0`. Tier 1: `frame tree0 21 118603`, `frame tree5 21 118951`, `frame pair 19 108308`. Log có `guide Về chợ  5/5   9 m 37deg` và đúng một `gift { id: 'market-starlight', name: 'Ánh sao chợ Noel' }`.

Ảnh thử ban đầu lộ nhiễu do nội suy mã bề mặt, lõi thông lộ và các mảng đen quanh đèn. Đã dùng `flat varying`, dời gốc từng nhánh ra ngoài, thêm tuyết và bóng tiếp xúc. Mảng đen do bộ chụp cũ thiếu GL.ONE; sửa hằng số và bitmap tạm của bộ chụp, không sửa đèn chung. Lượt chụp gộp tier 0 và 2 hết giờ của REPL; chạy lại từng lượt riêng đều exit 0.

### Tài nguyên và ngân sách

Astra-local qua `node tools/gen-image.mjs assets-src/village/m10-fir.png "Single isolated flat spray of real balsam fir evergreen ... stem at bottom centre ... dusting of fresh white snow ..." transparent 1024x1024` (rút gọn prompt). Mở PNG 1.254×1.254, giảm viền xanh qua alpha, thu bằng Lanczos thành [sprig.webp](../../public/textures/village/sprig.webp) 224×224 q82, kiểm lại. 27.202 byte, SHA-256 `d0bcac48a841a91765e9ee1ac44e2fb47447bcf6c613194106034a290ee22357`. Tổng texture WebP 2.081.370 byte dưới 2,5 MB. Nếu cộng cả mô hình `villagers.glb` 445.280 byte có sẵn thì thư mục là 2.526.650 byte.

Lệnh `node --test --test-name-pattern=M10 src/village/doors.test.mjs`: 3 đạt. `src/village/doors.test.mjs:633` đi thật bằng `locomotion.advance` từ spawn qua năm điểm và lối ra đến cây trong fixture tường dự phòng, test click, E, giữ phím, trong phòng, ngoài walk, từng móc và số hộp. Dòng 705 thử hai EventTarget, trùng, đảo thứ tự, nhận muộn, lỗi kiểu/bit và ngắt listener. Dòng 767 kiểm ma trận cốc của cả bốn người bán và số tam giác. Bốn cột tam giác lần lượt là chỉ châu, cây, một hộp, hai hộp.

```text
M10 tier=0 calls=1 tris=1220/3932/4184/4436
M10 tier=1 calls=1 tris=2750/6442/6790/7138
M10 tier=2 calls=1 tris=5400/11044/11520/11996
```

Cực đại độc lập cả làng, 4.904 góc mỗi cấu hình, tính bảo thủ toàn bộ chỉ mục của mesh khi hiện. Ngoài bài mặc định `player:null`, chạy lại `node --input-type=module --test-name-pattern='village budgets' -` với registerHooks chỉ thay trong RAM bằng `player:{active:true,position:new THREE.Vector3(0,0,7)}`. Không đổi giới hạn hay assertions. Kết quả đang đi, 2/2 đạt:

```text
GLB tier=0 poses=4904 calls=29 triangles=113999 colliders=332
GLB tier=1 poses=4904 calls=36 triangles=197789 colliders=339
GLB tier=2 poses=4904 calls=40 triangles=322299 colliders=339
fallback tier=0 poses=4904 calls=24 triangles=81942 colliders=318
fallback tier=1 poses=4904 calls=31 triangles=106018 colliders=325
fallback tier=2 poses=4904 calls=33 triangles=139744 colliders=325
```

### Kiểm tra cuối

Lần đầu test âm thanh không nhận biểu thức điều kiện trong `name`. Đã tách hai nhánh tên tĩnh ở M, không đổi test âm thanh. `node --test src/sound/sound.test.mjs` đạt 25/25. Lệnh tổng:

```text
npm.cmd run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit=0

node --test
ℹ tests 390
ℹ suites 0
ℹ pass 390
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 14884.3435
node --test exit=0

npx.cmd vite build
dist/assets/three.module--x0NlJy7.js            364.58 kB │ gzip:  88.59 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CY6XRwvV.js                   958.99 kB │ gzip: 366.10 kB
✓ built in 854ms
build exit=0
```

Nền trước sửa `npx.cmd vite build --outDir assets-src/village/m10-base`. Tổng 26 tệp JS 2.108.037 → 2.120.417 byte (+12.380), gzip từng tệp bằng node:zlib +4.488. Ba CSS +937, gzip +177. Vite báo chunk trên 900 kB ở cả hai bản. Không thêm phụ thuộc.

## Not verified / risks

- Theo coord không mở browser/dev server. Ảnh là khung 3D lane M, không phải ảnh HUD, avatar, cây lớn, Santa, toàn bộ VFX hoặc hậu kỳ của ứng dụng. Cầu GL không cung cấp EXT_color_buffer_float và không vẽ chữ Canvas2D. Chưa đo FPS máy thật. Trạng thái theo vòng đời làng, không lưu khi tải lại trang.
- Hai bus giả không phải hai socket. `src/net/sync.ts:65` chỉ cho qua danh sách action hiện tại. `src/social/index.ts:31` chỉ nhận ID của Santa. Vì vậy hiện chưa thể mở Trao quà chỉ bằng quà chợ.

## Requests to coordinator

O chuyển gói `baubles` và Q nhận `market-starlight` theo [hợp đồng](O-request.md). Sau tích hợp, kiểm hai máy trong cùng phòng tại 667×375: chia nhau nhặt, nhấn cùng lúc, mất mạng rồi vào lại, treo quả cuối, mỗi máy nhận một quà và mở Trao quà không cần gặp Santa. Kiểm bố cục chỉ đường với HUD thật và bóng chân tại cả ba tier.
