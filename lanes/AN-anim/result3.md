# AN-anim vòng 3: ôm, hôn má và quay lại mỉm cười

Nhánh `lane/an-anim`, nền `1498ca0`. [Ôm](sheets3/cam-hug.webp) | [Hôn má](sheets3/cam-cheek.webp) | [Quay lại](sheets3/cam-turnSmile.webp) | [Nắm tay](sheets3/cam-hands.webp). Mỗi bảng đặt bản cũ bên trái và bản mới bên phải, mỗi bên tám khung theo thứ tự đọc. Số trên ô là chỉ số frame của cùng lượt lấy mẫu, không phải số giây.

## Done

Đã mở [ảnh ôm](../review/r33-an-cam-hug.jpg), [hôn](../review/r33-an-cam-cheek.jpg), [xoay](../review/r33-an-cam-turnSmile.jpg), [ôm sau](../review/r33-an-backHug.jpg), [mẫu Em](../review/ref-her.jpg) và [mẫu Anh](../review/ref-him.jpg). Đã xem các bảng so sánh, phóng riêng khung 667×375, rồi sửa lần nữa vì tay ôm còn duỗi trong lúc vào thế, góc hôn cắt khuỷu, ô nắm tay cắt găng và vài bảng đơn cắt đầu ngón khi vung mạnh.

| Cảnh | Nhận xét và sửa theo hình |
| --- | --- |
| [Ôm](sheets3/hug.webp) | Khung thứ ba cũ nhập tóc với mũ. Em hạ gối, tựa má vào vai trái Anh, nghiêng đầu ra ngoài; Anh nghiêng về phía đối diện và cúi nhìn, cằm trên đỉnh mũ. Bẻ lọn tóc khỏi áo, hai khuỷu khác cao độ, bàn trái khép vào lưng. Máy giữ cùng phía, không đổi trục khi mất dấu mắt. Khi ôm sát chủ ý chỉ thấy một phần mặt Em. |
| [Hôn má](sheets3/cheek.webp) | Thay thanh ngang trước hai mặt bằng tay phải cong ở eo, vai thấp, tay trái lơi. Lấy đà 0,2 s, dịch ngang theo cung, giữ mốc môi, hạ gót rồi Em chạm lại má phải, cúi mắt cười. Khung 58, 107, 156 thấy khuỷu; 302 thấy găng trên má. |
| [Quay lại](sheets3/turnSmile.webp) | Không mượn shot ôm. Máy theo trục nối hai người, không quay theo lưng Em. Em quay trước, Anh đáp muộn 0,78 s, mỗi người dẫn bằng đầu, vai và hông lần lượt trễ 0,1 s. Hai thân hướng vào nhau; đầu hé về máy, mắt nhìn ngược về bạn diễn. Khung 292 đọc được hai nụ cười. |
| [Hôn trán](sheets3/forehead.webp) | Đặt tay đỡ thấp thay cho vòng tay ngang mặt, khuỷu theo cung, giữ nhịp cúi đầu riêng. Không lặp động tác chạm má. |
| [Ôm sau](sheets3/backHug.webp) | Xoay mặt Em về phía mở, Anh nghiêng ngược lại. Hạ hai găng về trước bụng, so le cao độ từng cổ tay. Ở góc này mũ che một phần mắt Anh lúc sát nhất. |
| [Nâng xoay](sheets3/liftSpin.webp) | Đầu nghiêng khi lên cao, hai gối co khác nhau. Hạ điểm ôm qua vai và khuỷu theo độ nâng; tóc và khăn trễ theo vòng quay. Cẳng tay vẫn đi qua đường nhìn ở một số góc. |
| [Nắm tay](sheets3/hands.webp) | Găng cuộn quanh chỗ nắm, giữ pha đi chung. Hạ tâm máy 9,5 cm, mở thêm biên dưới cho găng; điểm kiểm ở đầu găng từ y NDC −1,272 thành −0,851. |

`src/social/duet.ts:69` chia nhịp quay; `:87` dáng người; `:156` tay hôn; `:183` tay ôm; `:231` đồng bộ, chân và mốc môi. `src/character/moments.ts:74` nhận đúng clip từ hai performer; `:127` đặt máy. `src/social/motion.ts:113` nới góc hôn cho rig AN, không đổi máy dự phòng. `src/character/animation.ts:53` nhận tín hiệu CT theo nhân vật và hủy listener khi dispose; CT đã có trong nền, không merge.

`src/character/perform.ts:39` chuyển dần phần chóp găng Em từ một xương bàn tay sang các đốt gốc có sẵn, theo chiều dài và bề ngang trong bind pose. Không sửa GLB. `:57` gập từng ngón khác nhau; `:171` tính độ trễ từ tốc độ đổi hướng và độ vung tay. Không tạo đồng hồ mới. Chuyển cả `kinematics.ts` và `reel.ts` theo performer, cập nhật tác giả, capture và test. Không còn import AN từ lanes trong src.

### 18 bảng đơn

Giữ khóa Blender và bộ giải chân. Các khác biệt dưới đây đến từ lớp cộng thêm trên tư thế gốc, không phải 18 clip mới. Khung đơn mở theo biên lớn nhất của tám mẫu khi cần để tay không lọt sang ô bên cạnh.

| Clip | Điểm xem so với bản cũ |
| --- | --- |
| [idle](sheets3/idle.webp) | Hông chuyển sang chân trụ, ngực bù ngược, đầu theo sau nhịp thở. |
| [cold](sheets3/cold.webp) | Vai co và găng gập lệch, đầu không giữ cứng khi tay rơi xuống. |
| [walk](sheets3/walk.webp) | Cổ tay lệch góc khi đánh tay, tua khăn đáp trễ. |
| [jog](sheets3/jog.webp) | Mở nhẹ cánh tay trái theo độ vung, khuỷu phải gập thêm. |
| [run](sheets3/run.webp) | Khăn nhấc theo biên tay, găng nắm hơn ở pha đẩy. |
| [sprint](sheets3/sprint.webp) | Cổ tay và tóc đảo sau khi đổi chân, mở biên cho bàn tay xa nhất. |
| [stairs](sheets3/stairs.webp) | Tóc theo sau nhịp thân đổ khi nâng gối, giữ đế chân trụ. |
| [slope](sheets3/slope.webp) | Đuôi khăn đáp theo độ nghiêng thân, không khóa theo lưng. |
| [start](sheets3/start.webp) | Găng siết khi tay tách khỏi thân, vai bù lệch. |
| [stop](sheets3/stop.webp) | Khăn tiếp tục chuyển động khi hai chân dừng. |
| [turn90](sheets3/turn90.webp) | Lọn hai bên đổi hướng khác nhịp sau đầu. |
| [turn180](sheets3/turn180.webp) | Đầu khăn và đuôi khăn đuổi theo thân ở hai tốc độ. |
| [pivot](sheets3/pivot.webp) | Phối độ chúi và độ xoay thân vào khăn, cổ tay bù ở pha đổi trụ. |
| [jump](sheets3/jump.webp) | Tay đẩy không song song hoàn toàn, giữ trọn găng khi bật. |
| [air](sheets3/air.webp) | Cổ tay thả không đều, tóc trễ, chừa biên khi dang tay. |
| [soft](sheets3/soft.webp) | Tua khăn và ngón tay nhả theo thân lúc đứng lên. |
| [hard](sheets3/hard.webp) | Khăn đổi độ rủ sau nhịp gập sâu, không cắt tay quét sau. |
| [wave](sheets3/wave.webp) | Nới ngón tay vẫy, ngón út cong hơn ngón trỏ; khung đủ rộng lúc duỗi. |

## Evidence

`lanes/AN-anim/kinematics.test.mjs` lấy mẫu 60 Hz từ đầu đến cuối trên GLB đôi, 301 khung hoặc 361 cho hai cảnh hôn. Khoảng hở là khoảng cách nhỏ nhất giữa các trục đoạn trừ hai bán kính, tính bằng mm. Cột cuối là sai lệch mốc chủ đích, không phải khoảng cách hai bề mặt lưới. Đo môi ở 36–52% clip; đo tay sau 0,3 s, bỏ riêng cặp cẳng tay nắm nhau trong phép quét chung.

| Clip | Đầu | Áo | Nhỏ nhất và cặp giới hạn | Mốc |
| --- | ---: | ---: | --- | --- |
| hands | 688,31 | 579,81 | 88,78 tay áo trái / cẳng tay phải @46 | lòng tay ≤0,50 |
| hug | 194,43 | 31,58 | 4,10 đầu / tay áo trái @183 | má tới trục vai trái ≤115,04 |
| cheek | 4,98 | 16,91 | 4,98 đầu / đầu @144 | môi <0,01 |
| forehead | 0,30 | 42,90 | 0,30 đầu / đầu @166 | môi <0,01 |
| turnSmile | 462,82 | 421,91 | 133,58 áo / cẳng tay trái @112 | hai gốc cách 720 |
| backHug | 116,29 | 114,71 | 8,10 đuôi tóc trái / cẳng tay trái @140 | không khóa điểm đơn |
| liftSpin | 70,24 | 61,59 | 8,80 cẳng tay phải / tay áo trái @217 | không khóa điểm đơn |

- Hồi quy ôm sau camera: thêm kiểm tra độc lập mọi cặp cổ, đầu, mũ và tóc, ngưỡng xuyên 5 mm ở bất kỳ khung nào. Bán kính cổ 52, đầu 100, mũ 155, tóc 132 mm. Cũ: phép đo chỉ đầu 92 mm báo hở 15,13 nhưng test mới **đỏ** tại mũ/tóc −104,77 mm @182. Mới: tối thiểu +124,34 mm @140. Trong pha tựa (104–222), cằm cao hơn mốc đỉnh mũ tối thiểu 18,36 mm.
- Hôn má: khuỷu phải 78,61–98,79° liên tục từ frame 58 tới 197, khuỷu trái <35°. Cổ tay cách mốc eo tối đa 31,37 mm, mốc trên găng cách má tối đa 8,10 mm lúc chạm lại. Sau camera, T5 và kiểm mắt nhắm, sai lệch môi lớn nhất 2,26e−13 mm trong khoảng 125–180.
- Quay: ngưỡng hướng z >0,1 tại đầu, ngực trên và hông của Em là frame 35/40/46; Anh 81/86/92. Từ frame 200, tích vô hướng đầu với hướng về máy ≥0,573 và với hướng về bạn diễn ≥0,807, bốn mắt nằm trong khung. Test đọc morph smile ở 153 và cuối cảnh.
- Trượt chân lớn nhất 1,067e−11 mm, sai số tính toán. Đo đỉnh đế đã skin tại 300 mẫu mỗi tốc độ, 14/17/19/20/14/13 pha trụ mỗi người khi đi, jog, chạy, sprint, dốc 18%, bậc 12 cm. Không suy ra kết quả cho mọi góc rẽ.

| Tier | Em: xương dùng / palette, draw, tri | Anh: xương dùng / palette, draw, tri |
| --- | --- | --- |
| 0 | 55/59, 4, 11.504 | 58/60, 4, 11.846 |
| 1 | 55/59, 6, 22.374 | 58/60, 6, 23.086 |
| 2 | 55/59, 6, 22.374 | 58/60, 6, 23.086 |

Đếm mesh và index/3 gồm viền và bóng, bốn ảnh hưởng/đỉnh. Bank 36.129 byte. Tổng 26 JS theo số Vite in: 2.098,27 → 2.103,77 kB, gzip 688,64 → 690,96 kB (+5,50 / +2,32). Entry trước 939,91 kB, gzip 359,13. Không thêm phụ thuộc, texture hoặc draw. Giữ atlas nhân vật và nền astra-local `moon.webp` của AN để so cùng ánh sáng; thay texture không sửa được lỗi pose.

### Lệnh tại thư mục gốc, Node v24.18.0

~~~powershell
node lanes/AN-anim/capture.mjs
& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup -t 6 --python-exit-code 1 -P lanes/AN-anim/playblast.py
python lanes/AN-anim/sheets.py
~~~

~~~text
29 takes x 8 poses, meshes: herherBody,hereye_over,herFace,himhimBody,himeye_over,himFace
Plate cam-hands
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)
Blender quit
sheets 29 x 8
~~~

PIL: 29 bảng, 232 cặp khung cũ/mới, mỗi bảng 8 ô mới khác nhau, 8.836.500 byte ngoài bundle. Cột cũ lấy nguyên bảng trong `sheets/` trước khi ghép. Dùng `sheets3/` cho vòng này.

~~~text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck: 0

node --test lanes/AN-anim/kinematics.test.mjs
ℹ tests 16
ℹ suites 0
ℹ pass 16
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1351.3701

node --test
ℹ tests 373
ℹ suites 0
ℹ pass 373
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9571.4193

npx vite build
vite: 0
dist/assets/perform-_zGSAiLl.js                  57.73 kB │ gzip:  19.78 kB
dist/assets/three-vrm.module.min-3Mw15jS-.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module--x0NlJy7.js            364.58 kB │ gzip:  88.59 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DCTD_sqv.js                   942.78 kB │ gzip: 360.32 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 489ms
~~~

## Not verified / risks

- Không mở browser/dev server theo coord. Bảng cam dùng phép chiếu camera game sau onBeforeRender, rồi Blender Cycles raster đỉnh đã skin. Không phải ảnh WebGL hay số FPS trên điện thoại. Bảng đơn lấy tám mẫu chuẩn hóa, không dùng để kết luận tốc độ phát. Test đo capsule và mốc, không chứng minh từng tam giác, sợi tóc hoặc đồ thay thêm không giao nhau. Mốc trán có biên nhỏ nhất, nên xem lại khi đổi model.
- Cảnh báo chunk >900 kB có trước. Blender báo Material.use_nodes sẽ bỏ ở 6.0. Test VRM tùy chọn có cảnh báo vượt ngân sách và dùng dự phòng, không phải hai GLB AN.

## Requests to coordinator

- AN không còn import vào lanes. Hai import ngoài phạm vi vẫn ở `src/main.ts:7` (PF-perf) và `src/character/moments.ts:3` (T-char-face). Theo coord không sửa main hoặc mã của lane khác. Đề nghị PF/T và điều phối di chuyển hai module đó nếu áp điều kiện trên toàn repo.
- Duyệt WebGL thật với đồ thay thêm và địa hình. Giữ nguyên hợp đồng social: ôm, hôn má và nắm tay qua update; bốn cảnh còn lại qua direct/release, không thêm nút hoặc giao thức mới.
