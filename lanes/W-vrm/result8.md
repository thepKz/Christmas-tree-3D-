# W-vrm vòng 8 | Tư thế nền VRoid

## Done

- Trước sửa, clip idle ghi đè vai ở khoảng 18 đến 21° dưới ngang trên xương điều khiển. Vừa tải thì cánh tay nằm ngang. Cảnh kết và xe trượt tự đặt khớp nhưng không nhất thiết gọi rig.update: chỉ chép pose khi có pending bỏ sót các lần đặt khớp này.
- `src/character/vrm/body.ts:90` nối các ngón có thật thay cho marker rỗng, vẫn chấp nhận VRM thiếu ngón. `:107` và `:134` đặt vai, khuỷu, cổ tay và ngón ngay khi nạp. `:151` chép pose khi khớp đổi ngay cả khi không chạy locomotion, dùng dt bằng 0 cho lần đồng bộ đó. Trên xương da lúc nạp đo 71,69° cho Công Túa, 72,49° cho Anh.
- `src/character/animation.ts:79` đặt nền trước bước của nhân vật, không xóa pose do đạo diễn đang điều khiển. `src/character/vrm/pose.ts:11` và `src/character/perform.ts:162` quy đổi vai từ độ lệch so với idle của reel, gập khuỷu theo trục VRM, bù nghiêng lúc bay và chúi lúc đáp trước IK. Không ép hạ tay sau khi đã giải tiếp xúc.
- `src/social/duet.ts:169` áp dụng cùng phép đổi trục cho tay của cảnh hôn. `:221` đặt tay lên vai theo độ nâng thay vì giơ ngang khi vừa tiến lại. `:295` giới hạn chỉnh ôm trong pha tiếp xúc, không để chỉnh ôm kéo hai tay ra khỏi gối hay nâng lên che mắt lúc xoay.
- `src/character/vrm/partners.ts:20` đặt tay theo từng gối, có khoảng chừa vạt áo, hai người ngồi cạnh nhau và nghiêng đầu vào nhau. `src/character/vrm/studio.ts:46` nới vải ở đầu gối của bộ VRoid nữ khi gập. `src/character/vrm/partners.ts:37` dùng hai cặp bàn tay đối nhau, đổi trọng tâm, bước luân phiên, vào và nhả tay theo thời lượng dance. `src/social/motion.ts:271` và `:448` chỉ thay phần đặt dáng và khoảng cách diễn của VRM, không sửa AI đồng hành, điều khiển hay camera. Rig khác giữ nhánh cũ.
- Ghi API cho G tại [NOTE-W8-G.md](../NOTE-W8-G.md). Không sửa ánh sáng của K, không đổi model, dependency hay texture: lỗi nằm ở khớp, thứ tự ghi pose và fit vải, không cần tạo ảnh astra-local.

## Evidence

### Ảnh đã mở và đối chiếu

- Trước: [điện thoại khi kết](../review/r58/phone-closing-tpose.jpg), [toàn cảnh](../review/r58/phone-overview-pixelated.jpg), [video-problems](../review/r58/video-problems.jpg), bốn bảng video từ 00 đến 48 giây trong r58, [lỗi ôm W6](../review/r53-w6-hug-issue.jpg), [W7 Công Túa](r7/contact-her.webp), [W7 Anh](r7/contact-him.webp). W7 lộ tay ngang ở đầu, cuối và góc chéo; cả ba ảnh ngồi cùng bắt một dáng vì harness dùng still.
- Sau: [Công Túa dẫn](r8/contact-her.webp) và [Anh dẫn](r8/contact-him.webp). Đã xem cả hai bảng cuối: 9 động tác × 3 mốc × 2 góc × 2 vai dẫn = 108 ô. Góc nhỏ nhất ở các ô đầu và cuối là 50,2° và 51,8° theo vai dẫn. Các cảnh không phụ thuộc vai dẫn vẫn dùng đúng phân vai của đạo diễn. Mốc ôm, quay cười, xoay và ôm sau: 0 / 2,5 / 5 s; hôn: 0 / 3 / 6 s; dance: 0 / 12,33 / 24 s. Nắm tay và ngồi không tự kết thúc: ô cuối là lúc còn giữ ở 5 và 4 s, test kiểm riêng sau release.
- [Cận ngồi và dance](r8/contact-detail.webp): đã xem hai góc dẫn. Ghế lấy từ layout và craft, không phải phông trống. Tay không còn chìa trước ngực khi ngồi. Ở dance hai cặp tay chạm ở hai cao độ; test kiểm khoảng cách hai khớp Middle1 đối nhau dưới 6,5 cm trong pha giữ và chênh cao chân khi bước vượt 3,5 cm.
- [Di chuyển và cảnh riêng](r8/scenes.webp): idle, walk, run, jump, glide có cánh, thử VRM, portrait, hai turntable, kỷ niệm, Santa, xe trượt, chụp ảnh, toàn và cận cảnh kết. Ở khung kết 19 s, góc bốn tay là 70,0° / 80,3° / 81,2° / 72,0°. [Kịch bản khác](r8/scripts.webp): ngồi trên tuyết, ngắm sao, quà, đèn, cõng, ném, đắp tuyết và viết. Đã xem cả hai bảng.
- Kiểm thêm PNG cận cục bộ: `sit-detail.png`, `dance-detail.png`, `hands-detail.png`, `ground-side.png` và `liftSpin-him-a1-peak.png`. Lần đầu phát hiện chỉnh ôm nâng tay Công Túa khi ngồi và che mặt Anh khi nâng; đã sửa và chụp lại.

### Cách đo

- Dùng EGL/ANGLE trên NVIDIA GeForce RTX 3060, không chạy browser hay dev server. Harness cục bộ W7 được điều chỉnh tại `assets-src/W-vrm/w8/` (gitignored). Đọc hai tệp VRM phát hành, đợi animate.ready, chạy motion và performers thật, cập nhật ma trận mỗi bước 1/30 s, vẫn chạy động tác giữa hai ảnh. Lệnh tại worktree này:

```powershell
python assets-src/W-vrm/w8/capture.py batch probe
python assets-src/W-vrm/w8/capture.py batch her
python assets-src/W-vrm/w8/capture.py batch him
python assets-src/W-vrm/w8/capture.py batch scenes
python assets-src/W-vrm/w8/sheets.py scenes
```

- `tools/vrm/pose.test.mjs:44` là kiểm thử nằm trong Git. Góc lấy từ vai đến khuỷu trên J_Bip thật trong hệ của từng người, không lấy Euler hay đo hình chiếu. Ngưỡng lớn hơn 25°. Khi nằm ngắm sao, mặt ngang được tính theo thân. Chỉ miễn tay cần nâng: tay nữ trong pha ôm và khi được cõng, tay ném, tay giơ chụp ảnh hoặc thả đèn. Các tay còn lại vẫn đo. Không miễn liftSpin. Cảnh trao quà được xem ảnh, không đưa vào ngưỡng vì cả hai tay cùng đưa ra nhận/trao.
- Log: `25352 arm checks`. Các cực tiểu (độ): idle 68,4; walk 58,3; run 44,0; sprint 38,8; jump 34,6; air 39,1; hard 28,4; lượn trái/phải 42,9 / 34,0; closing 69,6; sleigh 67,0. Hug 37,7; cheek 34,8; forehead 44,0; backHug 37,2; hands 50,0; dance 35,7; sit 51,6; ground 47,7; turnSmile 49,2; liftSpin 31,0; release 61,1. Lần thử ở biên nghiêng và pha chuyển nâng từng xuống dưới ngưỡng; đã sửa bù nghiêng và mục tiêu vai thay đổi theo độ nâng rồi chạy lại.

### Gates

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
exit 0

node --test tools/vrm/pose.test.mjs tools/vrm/vrm.test.mjs
ℹ tests 16
ℹ pass 16
ℹ fail 0
ℹ duration_ms 13066.7941

$files = @(git ls-files '*.test.mjs'); node --test @files
test_files=68
ℹ tests 491
ℹ suites 0
ℹ pass 491
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 21171.2376

npx vite build
✓ 265 modules transformed.
dist/assets/vrm-CgUbbeTK.js      36.67 kB │ gzip:  14.85 kB
dist/assets/perform-b_QQ9jSX.js  58.15 kB │ gzip:  19.93 kB
dist/assets/index-9oJzGOFZ.js   983.68 kB │ gzip: 374.94 kB
✓ built in 834ms
exit 0
```

- Tổng JS + CSS trong dist/assets: 2.364.293 byte ở baseline 5b63e65, 2.367.709 byte sau sửa, tăng 3.416 byte. Cảnh báo chunk trên 900 kB đã có trước sửa.
- Cả ba tier trên hai model phát hành: Công Túa 3 calls / 20.961 tam giác, tối đa 24.746 khi thay đồ; Anh 3 / 18.100, tối đa 22.472. Mỗi tier thử 72 phối đồ mỗi người. Fixture VRM: tier 0 là 4 / 11.478, tier 1 và 2 là 5 / 21.010. Harness đôi có 6 / 39.061 riêng nhân vật, renderer.info tính cả sàn là 7 / 39.125 và có thêm ghế là 8 / 39.233.

## Not verified / risks

Đây là render cô lập, không phải ảnh điện thoại, không đo FPS thiết bị. Cảnh kết dùng sky/couple; xe dùng passenger và mesh xe; Santa dùng model và clip gốc; kỷ niệm dùng khung của memories và ảnh cặp đôi từ harness, không chạy album riêng tư. Turntable dùng renderer thật với cầu nối canvas ngoài DOM. Bảng kịch bản tập trung vào dáng, không có toàn bộ hiệu ứng, quà hay UI. Kiểm khoảng cách khớp không chứng minh mọi tam giác không xuyên nhau: góc cận vẫn thấy vài điểm da nhỏ ở mép ống tay và nếp quần, nhất là khi ngồi. Hai fixture VRM 0.x tùy chọn vượt budget vẫn fallback theo test cũ.

## Requests to coordinator

Khi tích hợp với G, kiểm đoạn vào cảnh kết và Bỏ qua trên điện thoại theo r58, cả lúc mới tải lẫn sau một cảnh đôi. Không lấy `lanes/W-vrm/NOTE-T-face.md` cũ vào commit W8.
