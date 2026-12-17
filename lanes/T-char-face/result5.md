# T-char-face, vòng 5: diễn xuất cận mặt

**Cần điều phối áp `lanes/T-char-face/integration.patch` sau khi nhập T5.** Theo `lanes/coord.md` mục 3, T không ghi vào thư mục K/Q. Chỉ nhập commit T sẽ có mã, test và ảnh, chưa bật diễn xuất. Đã áp và chạy patch thực trong hai bản sao cách ly: K8 (`0ee4fff`) và K9 + S8 + làng M7 (`94347bc`). Bốn bảng dưới đây là từ bản thứ hai có patch.

## Done

- `acting.ts:26` điều khiển hai diễn viên theo thời gian của `ctx.uniforms.uTime`. Ôm: dịu mí, mỉm cười và ửng má. Nắm tay, nhảy và ngồi có nhịp liếc riêng, hai người lệch pha. Noel chỉ tác động tới khách, từ ngạc nhiên sang cười. Chân dung chỉ khi đứng yên ở cự ly dưới 1,52 m, chớp chậm và nghiêng đầu nhẹ.
- `acting.ts:74` nhận lại mesh sau khi rig tải, dùng dictionary riêng của `Face` và `eye_over`. `:150` ngắm từ tâm hai mắt trong hệ trục đầu, dùng cùng một rotation cho cả hai, giới hạn ngang 0,139 và dọc 0,066 rad. `:176` khép cả hai mí và tắt đốm sáng cùng lúc. `:204` nghe chữ vừa hiện của người đang nói, không đọc mic hay đổi giao thức mạng. Quy về A/I/U/E/O bằng NFD, y về I. Chuyển âm êm rồi nhả về nét mặt nền. Không chạy thêm clock hoặc vòng render.
- `integration.patch:1` gắn ngay sau `present()` để K/Q không ghi đè biểu cảm trong cùng khung; đi theo điều kiện giảm chuyển động của K, reset và hủy listener cùng director. `:26` và `:43` truyền màu má mờ theo vị trí da dưới mí thay vì đẩy key ngại tới mức lộ ba vạch đỏ. `:67` lấy chữ mới của dòng mới nhất ngay khi HUD cập nhật `ink`, không phát lại lịch sử.
- Giữ nguyên màu da và hai SDF T4. Đã kiểm đầu mũi, má, bóng dưới tóc và hàm của Em, bóng cổ lạnh của Anh trên ảnh chân dung và bằng `verify.mjs`. Vân màu gốc astra-local đã có trong GLB, không sinh lại hoặc tăng số texture. Không sửa vật liệu tóc, hình thể, camera hay điều khiển người chơi.

## Evidence

Đã mở bảng thu nhỏ của 72 ảnh trong `lanes/review/` và mở riêng [cận K8](../review/r17-k8-closeups.jpg), [mẫu Em](../review/ref-her.jpg), [mẫu Anh](../review/ref-him.jpg). Ở góc ôm K8 vai Anh sát miệng Em, tóc phủ mắt khi máy chưa quay đến trước mặt. Đã so hai bảng đôi K8/K9 và chuyển ảnh nghiệm thu sang K9, không nhận thay đổi góc máy của K là thay đổi T. Lượt thử chân dung frame 68 chỉ thấy mái, nên kiểm khi máy đã đi qua bên mặt; đã tách hai nhịp chớp và kiểm lại.

Đã mở trực tiếp cả bốn WebP dưới đây. Mỗi ô là framebuffer 667×375, 60 bước mô phỏng/giây, tier 1. Không phóng, không vẽ thêm nét mặt. `proof5.py:8` chỉ ghép những frame có trong `data.json`, kiểm kích thước, tia tới mắt ở cảnh đôi và so byte RGB sau lưu lossless.

| Bảng đã xem | Thứ tự và quan sát |
|---|---|
| [Ôm, nắm tay, nhảy, ngồi](renders/round5/pair.webp) | Từ trên xuống: 41/94/237, 39/120/203, 41/115/179, 42/164/266. Giữa hàng ôm, Em nhắm mắt, Anh vẫn hé, màu má hồng sát dưới mắt. Hàng nhảy Em cười rõ hơn ở 115; yaw mắt −0,011 → −0,135 → −0,011 rad. |
| [Gặp ông Noel](renders/round5/santa.webp) | Em trên, Anh dưới, mỗi hàng 39/79/135. Miệng tròn nhỏ chuyển sang cười. `surprised` Em 0,627 → 0,366 → 0; `smile` 0,077 → 0,134 → 0,476. 18 khung đôi tính cả bốn hàng đầu, không tia nào trong 72 tia bị chặn bởi đối phương hay môi trường trong phép đo K. |
| [Chân dung](renders/round5/portrait.webp) | Em 85/109/167, Anh 92/312/353. Khép kín rồi mở lại, không để lại chấm sáng trên mi. Mái che một mắt Em theo mẫu; ảnh không thể tự chứng minh chuyển động mắt khuất. |
| [Thoại](renders/round5/chat.webp) | Gọi `hud.say` với “Á... Í... Ứ... Ê... Ô!” ở 137, cập nhật bằng vị trí đầu của Q. Các ô 139/149/158/167/177/195: A 0,438; I 0,570; U 0,487; E 0,386; O 0,479; cả năm về 0. Thấy rõ môi mở, bè, thu, mở lại và nghỉ. Đây là ảnh mặt, không ghép DOM lên ảnh. |

### Kiểm tra trên nhánh T

```text
git apply --check lanes/T-char-face/integration.patch
exit=0
node --test lanes/T-char-face/acting.test.mjs
ℹ tests 8
ℹ pass 8
ℹ fail 0
node lanes/T-char-face/verify.mjs
him_lod1 height 1.800000 chin 1.560000 heads 7.500
him_lod1: 235992 B, 2 draws, 1948 + 9896 = 11844 tris, 70 joints, 15 keys, 17 clips
OK: 1534338 public bytes including 249582 texture bytes
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit=0
node --test
ℹ tests 193
ℹ suites 0
ℹ pass 193
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 18696.8835
tests exit=0
npx vite build
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-BM8WHjhB.js                   782.52 kB │ gzip: 300.51 kB
✓ built in 533ms
build exit=0
```

### Kiểm tra đã gắn hook

Trong `assets-src/T-char-face/t5/` (gitignored) dùng bản sao `src`, `server`, `public`, cấu hình, hai fixture VRM và `lanes/T-char-face/acting*`. Tại root chạy `git apply --directory=assets-src/T-char-face/t5 lanes/T-char-face/integration.patch`. Ở từng bản sao đã chạy `npm run typecheck`, `node --test`, `npx vite build`. Đây là các suite trong bản sao, không cộng vào 193 test tại root. SHA-256 mã điều khiển trong bản sao và nhánh giống nhau, bắt đầu `dd4c083acb09`.

```text
K8 + T5: tsc --noEmit exit=0
ℹ tests 170
ℹ pass 170
ℹ fail 0
dist/assets/index-CZFsjdtb.js                   787.62 kB │ gzip: 302.64 kB
✓ built in 536ms
94347bc + T5: tsc --noEmit exit=0
ℹ tests 196
ℹ pass 196
ℹ fail 0
dist/assets/index-D4uIazcL.js                   805.22 kB │ gzip: 309.34 kB
✓ built in 667ms
```

Lượt đầu test Santa bắt đuôi nội suy gần 0, đã cắt chính xác về 0 dưới 0,0001 và chạy lại. Lượt đầu bản sao thiếu `fleur.vrm`, `vulpek.vrm`; đã sao hai fixture từ repo. Khi đổi bản sao từ K9 về K8 còn `framing.ts` riêng K9 gây TS2554, đã tách đúng phiên bản. Đã cất các bản sao `.test.mjs` thành `.test.mjs.source` sau kiểm để root không đếm lặp. Không bỏ qua test gốc.

So cùng nền K8: `index` tăng 5,10 kB, gzip 2,13 kB; `blender` tăng 0,02 kB, gzip 0,01 kB. Không đổi public hoặc thêm dependency. Đếm mesh, index, viền và mặt phẳng bóng theo bộ chụp K, mỗi người Em/Anh: tier 0 là 4 draw với 11.504/11.846 tam giác; tier 1 và 2 là 6 draw với 22.374/23.086. Riêng mặt LOD1 trước viền là 2 draw với 1.970/1.948. T5 không thêm draw hay tam giác.

### Dựng bằng chứng

Chạy từ bản sao trên với bộ kiểm GPU cục bộ của K9 (`assets-src/character/r9`), điều chỉnh bộ nạp đường dẫn, lấy thêm uniform `blush`, phát thoại bằng HUD thật với DOM giả và chọn frame theo bảng. Dùng rig, shader, camera, Q, làng, cây, người làng và xe tuần lộc của game; 350 collider. Đây không phải bộ công cụ có sẵn khi chỉ clone Git.

```text
node assets-src/character/r9/capture.mjs 0 hug
node assets-src/character/r9/capture.mjs 2 hug
node assets-src/character/r9/capture.mjs 1 hug hands dance sit santa santa-him portrait portrait-him chat
CPU_K+hook 1555 0.1813999999999396 0.4194999999999709
python -B assets-src/character/r9/render.py
NVIDIA GeForce RTX 3060/PCIe/SSE2
rendered 667 375
```

Từ root: `python -B lanes/T-char-face/proof5.py assets-src/T-char-face/t5/assets-src/character/r9` tạo 12 + 6 + 6 + 6 ô. CPU là trung vị và p95 tính bằng ms của phần K và hook ở máy thử, không phải FPS điện thoại hay chi phí riêng T5.

## Not verified / risks

Theo `coord.md` mục 9 không mở browser hoặc dev server. ModernGL ngoại tuyến không chạy compositor đầy đủ, HUD trên màn hình hoặc WebGL di động. Log bộ thử có cảnh báo `envMap` undefined và không có VRM tùy chọn; đã xác nhận vào GLB có `Face` + `eye_over`, không phải avatar thủ tục. Không cam kết viseme cho VRM ngoài. Phép đo tia không bao gồm tóc của chính nhân vật. Không thử cuộc trò chuyện hai máy thật.

## Requests to coordinator

Áp patch một lần trên bản tích hợp đã có T5, không cần cài gì thêm. Kiểm cận khi đổi vai, gõ liên tiếp và rời cảnh giữa chừng trong trình duyệt. Không đưa thư mục ảnh chứng minh vào `public`.

```sh
git apply --check lanes/T-char-face/integration.patch
git apply lanes/T-char-face/integration.patch
npm run typecheck
node --test
npx vite build
```
