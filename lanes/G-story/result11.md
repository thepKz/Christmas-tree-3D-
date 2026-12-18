# G-story 11 / r58: pose VRoid trong cảnh kết

Nhánh `lane/g-story`, nền `49497b5`. P1-A. [Ảnh iPhone gốc](../review/r58/phone-closing-tpose.jpg) và [cảnh sau sửa](proof11/after/glance.jpg).

## Done

- Tái hiện được **hai đường vào lỗi**: đọc thư ngay khi mở quà cho ra T-pose và mắt đen; đi bộ trước khi đọc thì giữ nguyên dáng cuối lúc đi bộ. `src/sky/closing.ts` chỉ tạo giao diện. `src/sky/couple.ts` cũ xoay xương điều khiển nhưng chỉ tìm biểu cảm qua uniform của mẫu cũ. Khi không đi bộ, gameplay không đẩy các thay đổi đó sang xương thật, biểu cảm, tóc và ánh sáng VRM. Tier 0 còn có thể giữ nguyên bảng xương từ khung trước.
- `src/character/vrm/index.ts:241` và `src/character/vrm/rigs.ts:4` là hook tối thiểu: WeakMap tra rig đã nạp theo root. Không thêm model, sửa da, shader, biểu cảm gốc hay tạo texture. Không dùng astra-local vì lỗi nằm ở cập nhật pose và ánh sáng, không phải ảnh mắt.
- `src/sky/couple.ts:68` dùng hàm `animate` của gameplay cho idle, không đăng ký thay performer đang có. Lớp phim mượn xương, không sở hữu model. `src/sky/couple.ts:137` ghép hai tay bằng IK `chain`, khum ngón, đỡ tay, đổi hướng nhìn và chớp lệch nhịp. Đặt ống kính trước khi gọi `rig.update(dt)` một lần để chạy expression, K18 ink và queuePose. Không dùng góc nghỉ Blender cho VRM.
- `src/sky/stage.ts:53` nhận lại nhân vật khi VRM thay mẫu tạm giữa cảnh. Thoát trả pose, hướng Euler, vị trí, biểu cảm, cờ giữ khung và camera. Không sửa thời lượng phim, nút hay luồng mở thư.
- **Cùng lỗi trên xe**: `src/santa/passengers.ts:51` đồng bộ pose sau mixer của ghế và khi trả người về vị trí cũ, không tăng đồng hồ lần nữa. Trước sửa, lúc render ghế, đầu gối thật thấp hơn hông 38,89 / 39,02 cm trong khi điều khiển đã ngồi. Sau sửa độ chênh dọc khớp điều khiển: −1,0 / −1,5 cm. Đo trước khi `onAfterRender` phục hồi tư thế đi bộ.
- Không thấy cùng lỗi khi gặp ông già Noel hay chụp ảnh cùng nhau. Trong luồng kiểm tra, thư và kỷ niệm không hiển thị avatar 3D. Không sửa các màn này.

## Evidence

Đã mở ảnh lỗi r58 ở kích thước gốc, xem overview và năm bảng video r58, đối chiếu với r22-n7-finale, r53-w6-hug-issue, r54-k18-ink và r56-k19-t12. Đã xem các cặp ảnh dưới đây. [Script](proof11.cjs), [log thực của bốn lượt](proof11/trace.txt). Chrome headless 159.0.8154.107, Playwright có sẵn, một phiên mỗi lượt, trả tệp build qua route nội bộ, không mở dev server. Cảm ứng 844×390, DPR 2, buffer tier 0 là 844×390. Hai luồng dùng nút thật. Kịch bản đặt vị trí gần Santa và tua đồng hồ để lấy khung; không thay pose hoặc vật liệu trong bản đo.

| Cảnh đã xem | Nền | G11 |
| --- | --- | --- |
| Ngước nhìn, 15,85 s | [Trước](proof11/before/sky.jpg) | [Sau](proof11/after/sky.jpg) |
| Anh chớp mắt, 16,99 s | [Trước](proof11/before/his-blink.jpg) | [Sau](proof11/after/his-blink.jpg) |
| Em chớp mắt, 17,47 s | [Trước](proof11/before/blink.jpg) | [Sau](proof11/after/blink.jpg) |
| Nhìn nhau, 18,90 s | [Trước](proof11/before/glance.jpg) | [Sau](proof11/after/glance.jpg) |
| Cuối cận cảnh, 21,70 s | [Trước](proof11/before/close.jpg) | [Sau](proof11/after/close.jpg) |
| Toàn cảnh, 12 s | [Trước](proof11/before/wide.jpg) | [Sau](proof11/after/wide.jpg) |
| Sau dạo làng, 18,90 s | [Trước](proof11/before/walk-glance.jpg) | [Sau](proof11/after/walk-glance.jpg) |
| Sau dạo làng, 17,47 s | [Trước](proof11/before/walk-blink.jpg) | [Sau](proof11/after/walk-blink.jpg) |
| Xem lại với giảm chuyển động, 6 s | [Trước](proof11/before/reduced.jpg) | [Sau](proof11/after/reduced.jpg) |
| Ở lại làng | [Trước](proof11/before/return.jpg) | [Sau](proof11/after/return.jpg) |
| Xe tuần lộc, khoảng 37 s | [Trước](proof11/before/sleigh.jpg) | [Sau](proof11/after/sleigh.jpg) |
| Gặp ông già Noel | [Trước](proof11/before/santa.jpg) | [Sau](proof11/after/santa.jpg) |
| Thư | [Trước](proof11/before/letter.jpg) | [Sau](proof11/after/letter.jpg) |
| Chụp ảnh cùng nhau | [Trước](proof11/before/photo.jpg) | [Sau](proof11/after/photo.jpg) |
| Kỷ niệm 01 / 06 | [Trước](proof11/before/memory.jpg) | [Sau](proof11/after/memory.jpg) |

Ở 18,90 s, khoảng cách giữa hai điểm giữa cổ tay và đốt gốc ngón giữa giảm từ 54,64 cm xuống 4,20 cm khi chưa đi bộ, từ 15,79 cm xuống 4,22 cm sau khi đi bộ. Đây là khoảng cách giữa tâm bàn tay, không phải khe hở bề mặt. Morph blink (Anh, Em) lần lượt (1,0), (0,1), (0,0) tại 16,99 / 17,47 / 18,90 s. Đã kiểm Bỏ qua, phát lại giảm chuyển động, kết thúc tự nhiên bản rút gọn và vào lại làng.

`src/sky/couple.test.mjs:14` tải hai VRM thật, đo 225 khung ở 30 Hz trên từng tier. Cả 675 khung đều có bốn cánh tay trên chúc xuống trên 25° so với ngang. Tâm hai lòng bàn tay cách nhau 3,76 đến 4,20 cm. Có kiểm model đến muộn, held, blink, K18, ghế và phục hồi. Tổng riêng hai rig đang thấy, không tính bóng dưới chân và cảnh nền, đo bằng `totals`:

| Tier | Toàn cảnh, calls / tam giác | Cận cảnh, calls / tam giác |
| --- | ---: | ---: |
| 0 | 6 / 39.061 | 10 / 76.105 |
| 1 | 10 / 76.105 | 10 / 76.105 |
| 2 | 10 / 76.105 | 10 / 76.105 |

Không thêm mesh. Cận cảnh tier 0 dùng lại 4 pass viền gameplay. Tổng JS trong assets (gzip từng file bằng Node): 721.094 → 722.513 byte, tăng 1.419 byte. Chưa đo FPS điện thoại.

### Lệnh và đuôi kết quả

Build gốc thiếu `sharp` đã khai báo trong lockfile. Khôi phục 8 gói từ cache vào node_modules riêng bằng `npm install --offline --no-save --ignore-scripts --no-audit --no-fund`. Không đổi package hay lock. Đã sửa lỗi narrowing khi thử typecheck và hiệu chỉnh đồng hồ chụp trước lượt cuối.

~~~text
# Trên nền 49497b5 trước sửa
npx vite build --outDir assets-src/G-story/r11/baseline
✓ built in 3.19s

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
exit 0

node --test
ℹ tests 492
ℹ suites 0
ℹ pass 492
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 24578.8915

npm run check:dau
check-dau: 0 hits

npx vite build
dist/assets/index-CPexbBMv.js                   980.08 kB │ gzip: 373.53 kB
✓ built in 802ms

node lanes/G-story/proof11.cjs before 0 direct
OK before direct 0
node lanes/G-story/proof11.cjs before 0 full
OK before full 0
node lanes/G-story/proof11.cjs after 0 direct
OK after direct 0
node lanes/G-story/proof11.cjs after 0 full
OK after full 0
~~~

## Not verified / risks

Không chạy trên iPhone thật, không kiểm tunnel, không xác nhận vấn đề độ phân giải P1-B. Cảnh báo chunk chính trên 900 kB có cả trước và sau. Các khung 844×390 là bản G11 độc lập, không phải ảnh sau ghép các lane.

## Requests to coordinator

Đã đọc NOTE-coordinator-tpose và NOTE-W8-G của W. Khi ghép, `animate.update` của W8 gọi `relaxArms()` trước cử chỉ cầm tay. Không thêm một lớp hạ tay VRM nữa. Đã thử ba test cận cảnh qua hook Node đọc tạm bốn tệp animation, perform, vrm/body và vrm/pose từ bản W8 đang làm, đạt 3/3. Đây không thay thế kiểm bản ghép. Sau ghép chạy lại `node --test src/sky/couple.test.mjs src/santa/ride.test.mjs` và hai luồng after trên build mới, sau đó đối chiếu máy thật.
