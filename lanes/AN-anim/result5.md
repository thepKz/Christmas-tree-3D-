# AN-anim 5 | V23 với tóc S13

**Kết quả:** từ 0/133 lên **133/133** khung giữ thấy đồng thời hai mí, mũi và môi Em, trên cả hai vai. Đạt cả khi không chạy vật lý và khi chạy `winterMotion`. Ngưỡng 90% không đổi.

[Ôm](sheets5/cam-hug.webp) | [Hôn má](sheets5/cam-cheek.webp) | [Quay lại cười](sheets5/cam-turnSmile.webp) | [Đối chứng Em](sheets5/raw-cam-hug.webp) | [Đối chứng Anh](sheets5/raw-cam-hug-him.webp)

## Done

- Nền `b6019d5` trên `lane/an-anim` đã chứa main vòng 45, gồm S13 và brief `a6ee2ed`. Theo cập nhật điều phối, đã nhập cả vòng 46 và 47 sau khi hoàn tất đối chứng vòng 45.
- `src/social/duet.ts:122` và `src/social/duet.ts:281`: chỉnh góc đầu Em từ (−1,015; −0,64) sang (−1,14; −0,52) rad theo nhịp chạm. Giữ cổ, độ nghiêng thân, mốc bàn tay và camera vòng 4. Thử chỉ ngẩng đầu làm tóc xuyên capsule áo nên không dùng.
- `src/character/perform.ts:84` và `src/character/perform.ts:172`: dùng hai xương tóc mai có sẵn. Bên phải hé mái ở mí bị che, bên trái nép vào trong vòng tay thay vì đâm qua tay áo. Chỉ xoay khi ôm, trả về lúc nhả hoặc ngắt. Không ghi vào vị trí hạt, thay collider, sửa trọng số, GLB, shader hay clip khác. Không thêm xương hoặc tìm xương mỗi khung.
- `lanes/AN-anim/studio.mjs:24` thêm lựa chọn bật vật lý mùa đông. `lanes/AN-anim/kinematics.test.mjs:236` giữ bài V23 gốc, thêm hai lượt có gió và khóa đủ 133 mẫu. Tại :292 kiểm cả hai chuỗi tóc với collider và ngắt ôm. `lanes/AN-anim/capture.mjs:11` và `lanes/AN-anim/sheets.py:10` xuất ảnh có vật lý, đối chứng không nâng mái và ghép đúng số khung từng vai.
- Giữ nền astra-local `public/textures/AN-anim/moon.webp`, atlas và ánh sáng chung để đối chiếu. Không sinh texture mới vì lỗi là tam giác tóc chắn tia, không phải chất liệu.

## Evidence

### Xác nhận vòng 47 sau khi nhập main

Theo ghi chú điều phối lúc 02:40, đã nhập main `af8dfba` thành `845ce28`. Đã mở [so sánh tóc S14](../review/r41-s14-compare.jpg) và [hai góc nhân vật S14 trong làng](../review/r41-s14-game.jpg): tóc Anh đen hơn, ánh tím trên đỉnh. S14 có chỉnh shader rẽ mái góc nghiêng, không thay GLB hay bộ giải tóc. Phát lại sáu lượt camera sau khi nhập, SHA-256 dữ liệu đỉnh .xyz trùng vòng 45 ở cả sáu lượt (tiền tố theo thứ tự ôm, hôn, quay, mỗi cặp Em rồi Anh: 530b6468af7c, ab983e01f6e9, 5bcadd0a5a7f, 5a1cc3737ab6, 27d929eff8f2, 03a013a37b67). Các bảng Blender chứng minh hình học, không xác nhận màu tóc hoặc kết quả shader WebGL S14.

Chạy lại từ gốc nhánh, tất cả thoát 0. Các số chênh kích thước AN5 riêng ở phần sau đo trên cùng nền vòng 45, không quy thay đổi của M11 và S14 cho AN.

~~~text
node --test lanes/AN-anim/kinematics.test.mjs
V23 her wind off L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.31 86.64
V23 her wind 0.35 L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.31 86.64
V23 him wind off L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.22 86.40
V23 him wind 0.35 L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.22 86.40
S13 hug probes 63000 minimum ratio 1.000019 peak mm 92.21
ℹ tests 21
ℹ suites 0
ℹ pass 21
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5598.5896

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
✔ optional coordinator VRM 0.x: vulpek (3837.9009ms)
ℹ tests 441
ℹ suites 0
ℹ pass 441
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 15306.1327

npx vite build
dist/assets/perform-DyCopcxY.js                  57.98 kB │ gzip:  19.87 kB
dist/assets/three-vrm.module.min-3Mw15jS-.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module--x0NlJy7.js            364.58 kB │ gzip:  88.59 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-D-VGmaAX.js                   979.87 kB │ gzip: 373.57 kB

✓ built in 889ms
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
~~~

### Đã xem ảnh nào

Mở bảng thu nhỏ 119 ảnh trong `lanes/review/`. Xem riêng [ôm AN4](../review/r40-an4-hug.jpg), [S13 trong làng](../review/r39-s13-game.jpg) và [S12 so với S13](../review/r39-s13-compare.jpg): mái mới thành mảng kín đổ qua mắt phải. Xem thêm [ôm AN3](../review/r35-an3-hug.jpg), [hôn AN3](../review/r35-an3-cheek.jpg), [quay lại cũ](../review/r33-an-cam-turnSmile.jpg), [Em T8](../review/r38-t8-her-667.jpg), [Anh T8](../review/r38-t8-him.jpg), [ref-her](../review/ref-her.jpg), [ref-him](../review/ref-him.jpg).

Đã mở lại cả năm bảng WebP, 2692×1548, mỗi nửa tám ô 667×375. Ba bảng diễn có Em bên trái và Anh bên phải, 48 mẫu từ sáu lượt riêng; hai bảng raw có trước bên trái, sau bên phải. Kiểm mỗi nửa có tám ảnh khác nhau sau khi bỏ nhãn số khung.

- **Ôm:** phóng Em 116 và Anh 203. Bản raw cũ mái đè lên mí phải và sát sống mũi. Ở bản mới đường mi vừa ló dưới mép tóc, chưa lộ nguyên mí. Với mức rẽ mái của cảnh, thấy hai mi khép, mũi và nụ cười. Sau khi thấy ngọn tóc ló giữa tay áo, đã chỉnh lại lọn bên kẹp hồng và xem cả 96, 160, 228. Tay áo nằm dưới cằm.
- **Hôn má:** phóng 156 từ cả hai vai dẫn. Góc Anh thấy nghiêng hơn, má khuất một phần bên môi Anh. Em khép mắt, tay Anh cong ở eo. 302 găng đỏ chạm má khi lùi. Đổi vai dẫn đổi góc quay chứ không đảo người hôn.
- **Quay lại:** 81 và 92 thấy Em quay trước khi Anh xoay thân. 130 hai người bắt đầu nhìn nhau. 292 thấy hai nét cười. Hai vai dùng chung trục ở cuối cảnh; cột Anh lấy thêm các mốc đầu, vai và hông. Không đổi chuyển động hôn hay quay.

### Đo che khuất

Tier 1, 60 Hz, camera 667×375, từ frame 96 tới 228 (1,60 tới 3,80 s) tính cả hai đầu. Theo thiết lập V23: Em và Anh khởi động ở hai đầu 0 và 0,88 m, tâm (0,44; 0; 7), yaw π, đồng hồ lúc vào lần lượt 53,032 và 52,734 s. Mỗi tia đi từ camera qua mốc đã chiếu, xét sáu lưới đã morph và skin của cả hai người. Phải ở trong khung và trúng đúng eye_over hoặc Face của Em trước tiên, trong 12 mm. Mí theo blink. Không bỏ qua tóc, không dùng nâng mái của shader. Tại frame 160 trước sửa, tia mí phải chạm tóc ở z≈141 mm trước mí z≈98 mm trong hệ đầu Em.

| Mã | Vai | Vật lý | Mí trái | Mí phải | Mũi | Môi | Cả bốn |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| AN4 + S13 | Em | Tắt | 133 | 0 | 133 | 133 | 0/133 |
| AN4 + S13 | Anh | Tắt | 133 | 0 | 133 | 133 | 0/133 |
| AN4 + S13 | Em | Gió 0,35 | 133 | 0 | 133 | 133 | 0/133 |
| AN4 + S13 | Anh | Gió 0,35 | 133 | 0 | 133 | 133 | 0/133 |
| AN5 + S13 | Em | Tắt | 133 | 133 | 133 | 133 | 133/133 |
| AN5 + S13 | Anh | Tắt | 133 | 133 | 133 | 133 | 133/133 |
| AN5 + S13 | Em | Gió 0,35 | 133 | 133 | 133 | 133 | 133/133 |
| AN5 + S13 | Anh | Gió 0,35 | 133 | 133 | 133 | 133 | 133/133 |

Trước sửa, `node --test --test-name-pattern=V23 lanes/AN-anim/kinematics.test.mjs` trượt đúng hai bài tại :279. Nạp lại nguyên test và studio của `b6019d5` trong bộ nhớ với runtime AN5, không dùng thay đổi đo trong nhánh: 18/18 đạt. Chiều ngược lại, chạy bộ đo mới trên runtime cũ, cả bốn lượt V23 đều trượt, kiểm tra lọn tóc có xoay cũng trượt như dự kiến.

~~~text
V23 her L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.31 86.64
V23 him L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.22 86.40
hug mm: head 189.14, chest 27.06, min 8.52 leftLocks/coat@157, gap 0.00
hug mm: crown/neck min 73.48 beret/neck@153 chin above crown 80.30 cheek to left shoulder axis max 126.16
Post-camera gap (mm) 2.2592900294942764e-13
V23 her wind off L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.31 86.64
V23 her chin above beret mm 11.83 wrist below shoulder mm 38.05
V23 her wind 0.35 L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.31 86.64
V23 her chin above beret mm 11.83 wrist below shoulder mm 38.05
V23 him wind off L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.22 86.40
V23 him chin above beret mm 11.21 wrist below shoulder mm 37.64
V23 him wind 0.35 L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.22 86.40
V23 him chin above beret mm 11.21 wrist below shoulder mm 37.64
S13 hug probes 63000 minimum ratio 1.000019 peak mm 92.21
cheek elbow deg 78.61 98.79 wrist to waist mm 31.37 mitten to cheek mm 8.10
} m 0.72 min front 0.573 min partner 0.807
~~~

Phép thử collider dùng gió 0,35, phát 301 khung, bỏ frame 0 khi chuyển vào cảnh làm reset. Đo 21 đầu dò tóc của hai người với 10 collider cơ thể tương ứng, 300 bước. Không có tỷ lệ nào dưới 0,9999. Biên dịch chuyển tăng từ 80,02 lên 92,21 mm, còn dưới mốc 95 mm của bài drape. Đo thêm khi thử tư thế bằng 84 đỉnh tóc mai trái có trọng số trên 0,08 với capsule bắp tay trái Anh, khoảng hở nhỏ nhất 23,8 mm khi bật vật lý. Khoảng cách má tới trục vai không phải khoảng hở da.

### Đối chứng vòng 45 tại gốc repo

Node v24.18.0. Lệnh sau đều thoát 0. Đếm draw và tam giác từ geometry cộng bóng, không tính làng hay phụ kiện. Không tăng draw, tam giác hoặc dữ liệu clip.

~~~text
node --test lanes/AN-anim/kinematics.test.mjs
Animation bank: 36129 bytes
tier 0 her: 55/59 bones, 4 draws, 11534 tri incl shadow
tier 0 him: 58/60 bones, 4 draws, 11870 tri incl shadow
tier 1 her: 55/59 bones, 6 draws, 22578 tri incl shadow
tier 1 him: 58/60 bones, 6 draws, 23278 tri incl shadow
tier 2 her: 55/59 bones, 6 draws, 22578 tri incl shadow
tier 2 him: 58/60 bones, 6 draws, 23278 tri incl shadow
ℹ tests 21
ℹ suites 0
ℹ pass 21
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5773.4325

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

node --test
✔ optional coordinator VRM 0.x: vulpek (2869.6792ms)
ℹ tests 436
ℹ suites 0
ℹ pass 436
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 16686.8733

npx vite build
dist/assets/perform-DyCopcxY.js                  57.98 kB │ gzip:  19.87 kB
dist/assets/three-vrm.module.min-3Mw15jS-.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module--x0NlJy7.js            364.58 kB │ gzip:  88.59 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CW1bW1Pa.js                   977.82 kB │ gzip: 372.78 kB

✓ built in 807ms
[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
~~~

Trước sửa: perform 57,73 kB (gzip 19,78), index 977,81 kB (gzip 372,77). Sau sửa: perform +0,25 kB (gzip +0,09), index +0,01 kB (gzip +0,01). Bảng ảnh nằm ngoài bundle. Cảnh báo chunk trên 900 kB có cả trước và sau. Hai VRM tùy chọn báo vượt ngân sách và dùng dự phòng, không phải hai GLB đang đo.

### Dựng lại bằng chứng

PowerShell ở gốc nhánh. Dùng hook Node chỉ để đối chiếu mã cũ, không checkout hay ghi đè mã dự án. Thứ tự các cặp là Em rồi Anh.

~~~powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$clips = 'cam-hug','cam-hug-him'
$original = @'
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
registerHooks({load(url,ctx,next){
  const result=next(url,ctx);
  for (const file of ['src/character/perform.ts','src/social/duet.ts'])
    if(url.endsWith('/'+file)) result.source=execFileSync('git',['show','b6019d5:'+file],{encoding:'utf8',windowsHide:true});
  return result;
}});
'@
($original + "await import('./lanes/AN-anim/capture.mjs');") | node --input-type=module - --winter --raw @clips
& $blender -b --factory-startup -t 6 --python-exit-code 1 -P lanes/AN-anim/playblast.py
python lanes/AN-anim/sheets.py --round5 --raw --baseline
node lanes/AN-anim/capture.mjs --winter --raw @clips
& $blender -b --factory-startup -t 6 --python-exit-code 1 -P lanes/AN-anim/playblast.py
python lanes/AN-anim/sheets.py --round5 --raw
node lanes/AN-anim/capture.mjs --winter @clips cam-cheek cam-cheek-him cam-turnSmile cam-turnSmile-him
& $blender -b --factory-startup -t 6 --python-exit-code 1 -P lanes/AN-anim/playblast.py
python lanes/AN-anim/sheets.py --round5
~~~

~~~text
baseline 2 x 8
sheets 2 x 8 pairs
6 takes x 8 poses, meshes: herherBody,hereye_over,herFace,himhimBody,himeye_over,himFace
Plate cam-hug
Plate cam-hug-him
Plate cam-cheek
Plate cam-cheek-him
Plate cam-turnSmile
Plate cam-turnSmile-him
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)
Blender quit
sheets 3 x 8 pairs
~~~

## Not verified / risks

Theo coord, không mở browser/dev server. Camera, xương, morph và vật lý lấy từ mã game; Blender Cycles dựng ảnh theo đỉnh đã chiếu, không phải ảnh WebGL trên máy thật. Bảng diễn mô phỏng mức rẽ mái parting, bảng raw thì không. V23 đo điểm chứ không đo toàn bộ đường mi. Không suy ra FPS, mọi mức gió, giao cắt từng tam giác, đồ thay thêm, tim VFX, hậu kỳ hoặc mạng. Blender cảnh báo Material.use_nodes sẽ bỏ ở 6.0.

## Requests to coordinator

Không cần đổi hợp đồng. Khi duyệt WebGL hai máy với tim VFX, so lại khoảng 1,93 s trên Em và 3,38 s trên Anh với bảng ôm.
