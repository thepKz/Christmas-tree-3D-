# M-village, vòng 9: lối ra và vị trí âm thanh

**V18:** [Trước khi sửa](shots/round9/before-06-cross-667.webp) | [Cùng khung sau khi sửa](shots/round9/exit-06-cross-667.webp) | [Xoay máy, thấy cả hai](shots/round9/exit-06-turn-667.webp). Nền đối chứng: `292c48d`. Đã vào và ra 8/8 phòng trong phép đo cục bộ.

## Done

- `src/character/index.ts:170` xét khoảng cách từ chân, rồi `src/social/motion.ts:340` đặt lại người đi cùng và xét hiển thị trước khi camera rút vào sát mắt. Sau bước này, khoảng cách đến chân không còn đại diện cho khoảng trống trước ống kính. Không cần đổi K hay Q.
- `src/village/doors.ts:130` truyền vị trí `exit_door` của phòng hiện tại. `src/village/doorView.ts:109` và `:136` xét vai trong hệ camera cuối cùng khi cách lối ra dưới 1,9 m. Chỉ bỏ vẽ người che gần trong lượt vẽ camera chính, có biên trễ 14 cm để giảm nhấp nháy. Phục hồi đúng những người đã tạm ẩn khi vẽ xong hoặc rời phòng. Không di chuyển người, thay collider, thay nút hay can thiệp đồng bộ mạng.
- `src/village/doors.test.mjs:173` thử tám cửa, đổi vai theo phòng, kiểm góc lệch, sau lưng, ngoài vùng cửa, camera xa, người đã ẩn sẵn, tọa độ không đổi và thao tác E. Test V18 ban đầu đỏ ở house_01 (true !== false). Bản cuối chạy với GLB. `src/village/doors.test.mjs:452` kiểm ba tier, cách ly scene, vị trí di động ở 0 / 5,5 / 13,6 giây và dọn khi dispose.

### Bàn giao lane I

Nhập `villageSoundAnchors` từ `../village`, gọi `villageSoundAnchors(ctx.scene)`. Hàm tại `src/village/index.ts:19` trả danh sách chỉ đọc `{name, position: {x,y,z}}` theo mét thế giới, không tạo mảng từng frame. Danh sách trống nếu chưa có làng hoặc sau dispose. Dùng tên, không phụ thuộc thứ tự hay sao chép tọa độ một lần. Đây là nguồn ngoài trời, lane I tự xử lý trạng thái ở trong nhà.

| name | Vị trí được tái sử dụng | Tier có tài nguyên |
| --- | --- | --- |
| bonfire | Lõi lửa trên bờ hồ, `festival.ts:313` | 1, 2 |
| carolers | Vị trí cue carol cũ, `people.ts:173` | 0, 1, 2 |
| rink | Chân người trượt thứ nhất, theo chuyển động và né người, `people.ts:173` | 0, 1, 2 |
| cat | Cổ mèo trên bậu nhà 01, `night.ts:159` | 1, 2 |
| sledge | Tâm xe khi chạy và né người, `night.ts:159` | 1, 2 |
| chimney | Miệng ống khói nhà 01 đầu tiên, cùng điểm phát khói, `festival.ts:306` | 0, 1, 2 |

Thiếu mô hình mèo hoặc dân làng thì bỏ các điểm tương ứng. Không phát thêm sự kiện, không tạo âm thanh. Không phát sinh vật liệu mới nên không gọi astra-local, không thêm texture, mesh hoặc dependency.

## Evidence

Đã mở 91 ảnh trong `lanes/review/` trên hai bảng thu nhỏ. Xem lớn [đường và hiên](../review/r9-m-village-667.webp), [nội thất](../review/r11-l5-rooms.jpg), [nút cửa](../review/r16-door-chip-667.jpg), [mèo, xe, lửa và ca đoàn](../review/r26-m8-village.jpg). Ở [ảnh QA V18](../V-qa/shots/r6/exit.webp) khăn che tâm, đầu bị cắt, nút vẫn còn. Hàng cuối [bảng QA](../V-qa/shots/r6/attic.webp) cùng hiện tượng ở ba cỡ. Bản ghi `lanes/V-qa/r6/flows.json` cho thấy phòng 06 dùng S, camera cách chân 1,49 m.

Đã mở lại cả **11 WebP 667×375** sau nén (519.154 byte ngoài bản phát hành). Tám ảnh chụp từ trong phòng ngay khi logic hiện “Ra quảng trường”, không xoay camera để tạo dáng. Trục đi ra không nhất thiết trùng hướng nhìn. Lượt vẽ và tam giác lấy từ renderer ở chính khung đó, gồm cả nhân vật nếu thấy được.

| Cửa | Phím tương đương | Lượt vẽ / tam giác | Quan sát |
| --- | --- | ---: | --- |
| [01 Nhà](shots/round9/exit-01-667.webp) | W | 19 / 80.008 | Đồng hành ở rìa phải, phía trước là vòng lá. |
| [02 Hiệu sách](shots/round9/exit-02-667.webp) | A | 11 / 56.290 | Góc sát mắt, thấy đèn và ghế đỏ. |
| [03 Xưởng đồ chơi](shots/round9/exit-03-667.webp) | A | 18 / 73.366 | Cửa bên trái, đồng hành ở sau, không che sát máy. |
| [04 Tiệm bánh](shots/round9/exit-04-667.webp) | A | 20 / 90.196 | Thấy cả hai và quầy bánh bên phải. |
| [05 Bếp bánh](shots/round9/exit-05-667.webp) | S | 11 / 35.291 | Thấy rõ ngôi nhà bánh và hai ảnh tường. |
| [06 Gác mái](shots/round9/exit-06-667.webp) | S | 15 / 43.508 | Rõ phím đàn, năm ảnh và màn chiếu. |
| [07 Nhà mình](shots/round9/exit-07-667.webp) | S | 13 / 55.184 | Lò sưởi, ghế và thang không bị chặn. |
| [08 Nhà thờ](shots/round9/exit-08-667.webp) | S | 12 / 36.746 | Lối giữa hai dãy ghế thông tới kính màu. |

Khung đầu có nút là bước 7 (đếm từ 0) ở 60 Hz, chân cách mốc 1,47 m. Đến bước 14 ở 06, mẫu vai cao 1,40 m lệch ngang 0,01 m, trước máy 0,72 m. So PNG chưa nén cùng thời điểm: vùng thay đổi x=[105,509), bao trùm tâm. Từ 20 lượt vẽ / 66.592 tam giác còn 15 / 43.508, nhìn thấy đàn thay vì khăn. Bước 98 sau xoay, hai người cùng hiện, 29 / 88.972 và pixel giống bản gốc. Ở bước 7, các ảnh 01, 02, 03, 04 và 07 không đổi pixel; 05, 06, 08 chỉ thay dải trái rộng 164 đến 166 px.

### Phép đo

Theo quy định `lanes/coord.md` không mở trình duyệt hay dev server. Bộ đo cục bộ trong `assets-src/village/` (gitignored, không cần để chạy test):

~~~text
python -X utf8 assets-src/village/m9gl.py before with-album
python -X utf8 assets-src/village/m9gl.py with-album
~~~

Node nạp `doors`, GLB nội thất, avatar Blender, `locomotion`, `follow`, `social.motion`, `makePrints` và `hangMemories` cho 06. Thử tier 1, đứng cách cửa ngoài 1,35 m, vào qua prompt, ổn định 90 bước, đi theo trục từ spawn đến exit với 1,88 m/s và nhả khi hiện nút. Gác mái dùng góc vào π − 0,01 để lấy chiều quay cắt qua ống kính. Nhấn nút bằng sự kiện click trên DOM giả và kiểm tra phòng đã tháo. Đối chứng nạp `doorView.ts` và `doors.ts` bằng git show từ bản nền. Three WebGLRenderer gửi shader và lệnh vẽ qua cầu nối cục bộ sang ANGLE EGL GLES3 trên RTX 3060, 4× MSAA, AgX 1,25. Hai lượt kết thúc client: 0, kiểm GL sau mỗi lệnh. Không ghép HUD vào ảnh.

### Kiểm tra mã

~~~text
node --test --test-name-pattern='V18|M9' src/village/doors.test.mjs
ℹ tests 2
ℹ suites 0
ℹ pass 2
ℹ fail 0

npm.cmd run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit=0

node --test
ℹ tests 298
ℹ suites 0
ℹ pass 298
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12535.7157

npx.cmd vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-ChtBIixp.js                   889.33 kB │ gzip: 339.06 kB
✓ built in 915ms
vite exit=0
~~~

Ngân sách ngoài trời từ `node --test`, cực đại độc lập trên 4.904 góc mỗi tier:

~~~text
GLB tier=0 poses=4904 calls=28 triangles=113999 colliders=331
GLB tier=1 poses=4904 calls=35 triangles=197751 colliders=338
GLB tier=2 poses=4904 calls=39 triangles=313761 colliders=338
fallback tier=0 poses=4904 calls=23 triangles=77506 colliders=317
fallback tier=1 poses=4904 calls=30 triangles=98880 colliders=324
fallback tier=2 poses=4904 calls=32 triangles=130270 colliders=324
~~~

Lệnh nền qua npx.ps1 gặp lỗi LASTEXITCODE, không lấy kết quả đó. Đã đo lại trước sửa bằng `node node_modules/vite/bin/vite.js build --outDir assets-src/village/m9-base`. Tổng 24 JS: 1.986.648 → 1.987.845 byte (+1.197), gzip từng tệp qua node:zlib: 642.941 → 643.441 byte (+500). Typecheck và build cuối dùng wrapper .cmd.

## Not verified / risks

Ảnh kiểm che khuất, không chứng minh bố cục HUD hoặc tốc độ trên điện thoại. Bộ chụp không dựng toàn bộ ngoại cảnh qua cửa sổ, chữ Canvas2D, nút phát video hay hậu kỳ tổng hợp. Cầu nối không cung cấp EXT_color_buffer_float hoặc envMap, có cảnh báo ở phép chụp. Không chạy năm lượt mở album/phát video bằng trình duyệt, không kiểm mạng hai người hay nghe âm thanh. Giới hạn tầm nhìn theo vai có thể cần đo lại nếu K đổi tỷ lệ người.

## Requests to coordinator

Lane V kiểm lại V18 trong bản tích hợp bằng `node tests/e2e/network.mjs r6-attic-667 r6-attic-844 r6-attic-1366` với bộ chạy QA. Lane I dùng danh sách trên, tránh phát chồng với sự kiện carol hiện có.
