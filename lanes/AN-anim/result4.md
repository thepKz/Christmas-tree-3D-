# AN-anim 4 | V23: nhìn rõ nét mặt khi ôm

**Kết quả:** 133/133 khung giữ trên từng vai đều thấy cùng lúc hai mí, mũi và môi Em. Cùng phép thử với mã gốc `9ad501a`: 0/133 mỗi vai. Ngưỡng yêu cầu 90%. Đây là phép đo hình học qua camera game trên hai phiên mô phỏng, không phải lượt chơi WebGL mới trên điện thoại.

[Ôm, máy Công Túa](sheets4/cam-hug.webp) | [Ôm, máy Anh](sheets4/cam-hug-him.webp) | [Hôn má](sheets4/cam-cheek.webp) | [Quay lại cười](sheets4/cam-turnSmile.webp)

## Done

- `src/social/duet.ts:113`: Em khuỵu gối, tựa má về vai trái Anh, mở mặt về phía máy. Cổ và đầu bù độ nghiêng thân, tóc né áo, mí khép theo nhịp chạm và nụ cười dịu hơn. Anh hạ vai bên máy, giữ cằm trên mũ. `src/social/duet.ts:185`: hạ đích cổ tay trái Anh xuống dưới bả vai, đưa khuỷu vòng ngoài, thu khuỷu phải Em để hai tay áo không cắt nhau khi vào và nhả.
- `src/character/moments.ts:221`: như cảnh hôn và quay lại, để clip ôm AN điều khiển nét mặt thay vì để lớp diễn chung mở mí trở lại giữa pha giữ. Chỉ áp dụng khi performer đang chạy hug bên ngoài. Giữ nguyên camera tiếp xúc, đường lui và nhánh không có performer. Không sửa shader, rig, GLB, mạng hoặc dữ liệu clip. Không cần sinh texture: lỗi do góc đầu, đường tay và lớp biểu cảm. Giữ nguyên vật liệu T8, S12 và nền AN sẵn có.
- `lanes/AN-anim/studio.mjs:54`: hai phiên riêng, role her/him, mine true/false, có partner. Dùng vị trí (0,0,7) và (0.88,0,7), yaw π, hai mốc đầu 53,032 và 52,734 s theo [trace V9](../V-qa/r9/focus.json), scenes.hug.samples. Máy ở (1.050,1.562,9.043) khi giữ, khớp trace đến mm. Chạy motion.update, moments và onBeforeRender; khi hai performer tiếp xúc thì `moments.ts` chọn trực tiếp góc ôm, không gọi bộ chọn góc dự phòng trong `framing.ts`.

## Evidence

Đã mở 116 ảnh trong `lanes/review/` theo bảng thu nhỏ. Xem riêng nhóm [ôm AN3](../review/r35-an3-hug.jpg), [hôn AN3](../review/r35-an3-cheek.jpg), [ôm cũ](../review/r33-an-cam-hug.jpg), [quay lại](../review/r33-an-cam-turnSmile.jpg), [Em T8](../review/r38-t8-her-667.jpg), [Anh T8](../review/r38-t8-him.jpg) và mẫu ref-her/ref-him. Ở [V23 khoanh đỏ](../V-qa/shots/r9/detail.webp) và [chuỗi ôm](../V-qa/shots/r9/hug.webp), tay áo xanh che ngang mũi và miệng ở cả hai cột. [Chuỗi hôn](../V-qa/shots/r9/kiss.webp) là đối chứng.

Đã xem cả bốn bảng mới, mỗi bên tám ô theo thứ tự đọc, trái là trước, phải là sau. Phóng lớn ôm 116 của Em và 203 của Anh: thấy hai đường mi, khoảng sáng dưới cằm Anh, đầu mũi, môi cười và đường viền tay áo dưới hàm. So thêm 196 của Em và 115 của Anh. Hôn má 156 vẫn thấy Em nhắm mắt, tay Anh cong ở eo. Khung 292 khi quay lại thấy hai nét cười, thân hướng vào nhau. Hai clip đối chứng không đổi động tác.

### Che khuất trên lưới T8 sau camera

`lanes/AN-anim/kinematics.test.mjs:211`: lấy vị trí từng đỉnh sau morph và skin ở 60 Hz, tier 1, 667×375. Khung 96 đến 228 tính cả hai đầu (1,60 đến 3,80 s), toàn bộ pha touch = 1. Từ toạ độ chiếu của từng mốc bắn tia ngược vào cả sáu mesh thân, mặt, mắt của hai người. Đếm khi trong khung, tam giác đầu tiên thuộc đúng eye_over của Em cho mí hoặc Face của Em cho mũi và môi, cách mốc không quá 12 mm. Mí đi theo blink. Không bỏ qua tóc, mũ hoặc áo, không dùng cờ mắt, không dùng nâng mái của shader để qua test.

| Mã | Vai | Mí trái | Mí phải | Mũi | Môi | Cả bốn | Cằm trên mũ, min | Cổ tay dưới vai, min |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Gốc | Em | 84 | 0 | 0 | 0 | 0/133 | −64,54 mm | −140,13 mm |
| Gốc | Anh | 84 | 0 | 0 | 0 | 0/133 | −65,32 mm | −140,52 mm |
| AN4 | Em | 133 | 133 | 133 | 133 | 133/133 | +10,93 mm | +38,05 mm |
| AN4 | Anh | 133 | 133 | 133 | 133 | 133/133 | +11,02 mm | +37,64 mm |

Cằm lấy mốc T8 (0,−13,88) mm trong hệ đầu Anh so với Y cao nhất của herBody gồm mũ, không lấy điểm tâm đỉnh mũ cũ. Cổ tay trái Anh so với khớp vai phải Em. Mốc má tới trục vai trái tối đa 129,48 mm; phép đo này không phải khoảng hở da. Hở capsule nhỏ nhất trong bài ôm 301 khung là 4,42 mm giữa tóc và áo.

~~~text
V23 her L R nose mouth 84 0 0 0 joint 0/133 lids 0.079 smile 0.328 elbows 80.36 87.67
V23 him L R nose mouth 84 0 0 0 joint 0/133 lids 0.079 smile 0.328 elbows 79.85 87.27
Gốc: 16/18, đúng hai test V23 thất bại.

node --test lanes/AN-anim/kinematics.test.mjs
hug mm: head 186.72, chest 27.06, min 4.42 leftLocks/coat@142, gap 0.00
Post-camera gap (mm) 2.2592900294942764e-13
V23 her L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.31 86.64
V23 her chin above beret mm 10.93 wrist below shoulder mm 38.05
V23 him L R nose mouth 133 133 133 133 joint 133/133 lids 1.000 smile 0.373 elbows 80.22 86.40
V23 him chin above beret mm 11.02 wrist below shoulder mm 37.64
cheek elbow deg 78.61 98.79 wrist to waist mm 31.37 mitten to cheek mm 8.10
turnSmile frames {
  herhead: 35,
  herupperChest: 40,
  herhips: 46,
  himhead: 81,
  himupperChest: 86,
  himhips: 92
} m 0.72 min front 0.573 min partner 0.807
ℹ tests 18
ℹ suites 0
ℹ pass 18
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6036.6779

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

node --test
ℹ tests 426
ℹ suites 0
ℹ pass 426
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13345.3486

npx vite build
dist/assets/perform-_zGSAiLl.js                  57.73 kB │ gzip:  19.78 kB
dist/assets/three-vrm.module.min-3Mw15jS-.js    151.45 kB │ gzip:  35.56 kB
dist/assets/three.module--x0NlJy7.js            364.58 kB │ gzip:  88.59 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CrP6ReBC.js                   975.70 kB │ gzip: 371.82 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 900ms
vite exit 0
~~~

Entry gốc `index-M2raBHO_.js` 975,50 kB / gzip 371,74 kB, tăng 0,20 / 0,08 kB. Không thêm draw, tam giác, xương hay tải texture. Tính theo geometry, gồm cả bóng:

~~~text
Animation bank: 36129 bytes
tier 0 her: 55/59 bones, 4 draws, 11534 tri incl shadow
tier 0 him: 58/60 bones, 4 draws, 11870 tri incl shadow
tier 1 her: 55/59 bones, 6 draws, 22578 tri incl shadow
tier 1 him: 58/60 bones, 6 draws, 23278 tri incl shadow
tier 2 her: 55/59 bones, 6 draws, 22578 tri incl shadow
tier 2 him: 58/60 bones, 6 draws, 23278 tri incl shadow
~~~

### Dựng lại bằng chứng

Node v24.18.0, Blender 5.1.2, Pillow. Dùng cùng GLB T8 và bộ đo mới cho cả hai phía. Nạp mã gốc trong bộ nhớ, không checkout. Chạy từ gốc repo bằng PowerShell:

~~~powershell
$clips = 'cam-hug','cam-hug-him','cam-cheek','cam-turnSmile'
$blender = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'
$original = @'
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
registerHooks({load(url,context,next){
  const result=next(url,context);
  for(const path of ['src/social/duet.ts','src/character/moments.ts'])
    if(url.endsWith('/'+path))result.source=execFileSync('git',['show','9ad501a:'+path],{encoding:'utf8',windowsHide:true});
  return result;
}});
'@
($original + "await import('./lanes/AN-anim/kinematics.test.mjs');") | node --input-type=module -
($original + "await import('./lanes/AN-anim/capture.mjs');") | node --input-type=module - @clips
& $blender -b --factory-startup -t 6 --python-exit-code 1 -P lanes/AN-anim/playblast.py
python lanes/AN-anim/sheets.py --baseline
node lanes/AN-anim/capture.mjs @clips
& $blender -b --factory-startup -t 6 --python-exit-code 1 -P lanes/AN-anim/playblast.py
python lanes/AN-anim/sheets.py --round4
~~~

~~~text
4 takes x 8 poses, meshes: herherBody,hereye_over,herFace,himhimBody,himeye_over,himFace
Plate cam-hug
Plate cam-hug-him
Plate cam-cheek
Plate cam-turnSmile
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)
Blender quit
sheets 4 x 8
~~~

## Not verified / risks

- Tuân thủ coord: không browser, không dev server. Đây là phát lại bằng camera game và Blender Cycles, không phải ảnh WebGL có hậu kỳ. `capture.mjs:15` mô phỏng riêng mức nâng mái parting của `toon.ts:53` ở cả hai bản, khác phép đo trực tiếp không nâng mái. Không mô phỏng tim VFX, HUD, độ trễ mạng hay đồ thay thêm. Không suy ra FPS thiết bị hoặc bảo đảm mọi góc tuỳ chỉnh.
- Lần gọi npm qua PowerShell con gặp lỗi biến LASTEXITCODE của npm.ps1. Đã chạy lại trực tiếp và thấy tsc cùng mã thoát 0. Vite có cảnh báo kích thước như bản gốc. Cảnh báo ngân sách VRM tuỳ chọn dùng dự phòng không thuộc hai GLB này. Blender báo Material.use_nodes sẽ bỏ ở 6.0.

## Requests to coordinator

Không cần sửa hợp đồng. Khi duyệt WebGL hai máy, so lại các mốc V23 khoảng 1,93 và 3,26 s với tim VFX bật, nhất là nếu đổi trang phục hoặc rig.
