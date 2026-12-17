# R-mobile 4: giữ đúng tier khi vào làng

**Kết quả trên build production:** CPU 1× giữ tier 1 suốt 23,003 s. CPU chậm 6× vào làng ở tier 1, chuyển đúng một lần xuống 0 ở giây 14,631 và giữ tới giây 23,113. Không ép `?tier` hay thay đồng hồ. Đây là hai lượt giả lập, không phải số đo trên Pixel thật.

## Done

- `src/mobile/session.ts:93` và `src/mobile/pacing.ts:110`: chỉ lấy mẫu ở `explore`, bỏ cả thời gian trong phong bì, chuyển cảnh, đọc thư và kết. Đặt lại khi đổi giữa ngắm cây và đi bộ, trở lại từ nền hoặc rời chế độ 15/30 FPS. Không đổi trần FPS, bộ chọn tier ban đầu hay `AdaptiveScale` của core.
- `src/mobile/pacing.ts:23`: từ khung vẽ đầu tiên, chờ 8.000 ms; khựng tải xóa cả chuỗi cũ và bắt đầu lại 8.000 ms. Khoảng khung vắt qua biên chờ cũng không tính. `?debug=perf` ghi `[mobile:tier]` kèm mốc rAF, lý do, hạn chờ, hoặc quyết định `hold/down/up` cùng số liệu.
- `src/mobile/pacing.ts:37`: dùng khoảng khung thực đã qua bộ giới hạn FPS. Nhận diện khựng khi cách ≥100 ms, hoặc >50 ms kèm tăng tổng số program và geometry của renderer. Từ lần thứ ba trong 4 s coi là chậm lặp, không gia hạn mãi; khoảng >2 s luôn chờ lại. Khi đo trung bình, mỗi khung đóng góp tối đa 100 ms để một lần đứng hình không lấn át các khung khác.
- `src/mobile/pacing.ts:62`: mỗi cửa sổ đủ 1 s có trung bình >22 ms mới tích lũy áp lực. Cần 10 s liên tục, cửa sổ ≤30 FPS tính gấp đôi (nhanh nhất 5 s). Phục hồi cần 30 s liên tục dưới 18,5 ms, tối đa tier ban đầu. Mỗi lần chỉ đi một bậc rồi xóa chuỗi. `:132` cập nhật giới hạn trước `resize`, tránh áp sàn tier cũ cho buffer mới.
- `src/mobile/pacing.test.mjs:46`: kiểm tra thời gian chờ, tải nối tiếp, intro chậm, đổi cảnh, chậm ngắt quãng, điều kiện ghi log, quá tải dai dẳng, 2 → 1 → 0 → 1 → 2, thứ tự resize và sàn DPR. Không thêm dependency, texture hay đối tượng vào cảnh.

## Evidence

### Bản production, không chạy dev server

[Bài đo](proof4/bench.cjs) dùng một Chromium 158.0.8127.18 headless, lần lượt hai context Pixel 8 ngang 915×412, cảm ứng, DPR 2,625, ANGLE D3D11 / RTX 3060. Playwright phục vụ trực tiếp file trong `dist`, chặn SW và mạng ngoài, không tải Google Fonts. `?debug=perf`, CDP `Emulation.setCPUThrottlingRate` sau `data-ready`, giữ intro 11 s, chạm mở quà, bỏ qua mở đầu, chọn Để sau, Dạo làng. Mốc 0 là sự kiện `mode:change` sang `walk`. Ghi tier ở mỗi rAF trong ít nhất 23 s rồi mới chụp để ảnh không làm sai thời điểm hạ.

| Lượt | Mốc 0 / 8 / 12 / 15 / 18 / 20 / 23 s | Đổi tier | Scale / DPR render cuối | Calls / triangles cuối |
| --- | --- | --- | --- | --- |
| [Ảnh 1×](proof4/cpu-1x.jpg), [trace](proof4/cpu-1x.json) | 1 / 1 / 1 / 1 / 1 / 1 / 1 | Không | 0,91047 / 1,45675 | 58 / 281.601 |
| [Ảnh 6×](proof4/cpu-6x.jpg), [trace](proof4/cpu-6x.json) | 1 / 1 / 1 / 0 / 0 / 0 / 0 | 1 → 0 sau 14.631 ms | 0,80 / 1,00 | 58 / 281.609 |

Mỗi mốc lấy mẫu đầu tiên từ mốc đó trở đi. Các dòng `trace` là `[ms từ walk, tier, renderer frame, timestamp rAF, programs, geometries]`; dòng 0 ghi ngay khi nhận sự kiện. `steps` chỉ giữ thay đổi. Hai lượt có 2.085 và 461 mẫu, `errors: 0` theo bộ lọc của bài đo. Calls và triangles là toàn cảnh từ `renderer.info.render`, phần R tăng **0 calls và 0 triangles** ở mọi tier. Gốc `45c527f` (`index-CDAHdnGo.js`) 893,39 kB / gzip 340,22 kB; chênh lệch JS chính +0,81 kB / gzip +0,40 kB.

**Đã mở ảnh:** xem 92 ảnh trong `lanes/review/` qua hai bảng ảnh, mở riêng `r5-tier1-houses-667.jpg`, `r19-perf-667.jpg`, `r22-ingame-667.jpg`, `r24-ingame-667.jpg`. Ba HUD sau đều ở tier 1 nhưng lần lượt 60, 33,2 và 34,6 FPS: ảnh đơn không chứng minh được thời gian tụt tier. Đã mở cả hai JPG mới và so vùng mặt ở kích thước gốc. Mũ đỏ, kẹp tóc, khăn và viền sáng đèn vẫn hiện; ở tier 0 biên tóc và cằm răng cưa hơn. HUD trên ảnh 1× ghi 60 FPS, p95 20,1 ms, tier 1, scale 0,91; ảnh 6× ghi 16,6 FPS, p95 159,1 ms, tier 0, scale 0,80. Ảnh được chụp sau lúc đọc JSON nên mẫu HUD tức thời có thể khác. Không tạo ảnh mới bằng astra-local vì vòng này sửa quyết định chất lượng, không sửa tài sản đồ họa.

### Lệnh và đầu ra thực

Checkout R thiếu `sharp` và `@gltf-transform` nên lần đầu `node --test` không nạp được `tools/vrm/codec.mjs`. Đã xác nhận `sharp` 0.35.6 và `@gltf-transform/core`, `extensions` 4.5.1 đúng lockfile ở checkout chính và dùng `NODE_PATH` chỉ trong shell kiểm thử. Playwright có sẵn trên máy. Không cài lại `node_modules`.

~~~text
node --test src/mobile/*.test.mjs
ℹ tests 14
ℹ suites 0
ℹ pass 14
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 142.3561

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

$env:NODE_PATH="$(Resolve-Path ..\..\christmas-tree\node_modules);$env:NODE_PATH"
node --test
ℹ tests 309
ℹ suites 0
ℹ pass 309
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13246.5842

npm run check:dau
check-dau: 0 hits

npx vite build
✓ 223 modules transformed.
dist/assets/index-Bo4xrvMn.js                   894.20 kB │ gzip: 340.62 kB
✓ built in 516ms

$env:CHROME_PATH="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
node lanes/R-mobile/proof4/bench.cjs
~~~

Các lệnh cuối exit 0. Trích console của hai lượt, thời gian tuyệt đối theo timestamp rAF (khác đồng hồ `performance.now()` tính từ sự kiện trong `trace`):

~~~text
1 [mobile:tier] 30253 load tier=1 gap=120ms until=38253
1 [mobile:tier] 39293 hold 1->1 mean=16.7ms pressure=0 recovery=0ms
1 [mobile:tier] 42323 hold 1->1 mean=16.7ms pressure=0 recovery=0ms
6 [mobile:tier] 15969 scene/resume tier=1 gap=0ms until=23969
6 [mobile:tier] 16978 load tier=1 gap=1010ms until=24978
6 [mobile:tier] 17108 load tier=1 gap=80ms until=25108
6 [mobile:tier] 26219 hold 1->1 mean=44.8ms pressure=2180 recovery=0ms
6 [mobile:tier] 29359 hold 1->1 mean=65.3ms pressure=8460 recovery=0ms
6 [mobile:tier] 30399 down 1->0 mean=46.3ms pressure=10540 recovery=0ms
6 [mobile:tier] 38779 hold 0->0 mean=46.5ms pressure=0 recovery=0ms
~~~

### Đối chứng và lỗi đã phát hiện

`npx vite build --outDir assets-src/R-mobile/round4-base` trước sửa, sau đó `node lanes/R-mobile/proof4/bench.cjs assets-src/R-mobile/round4-base 6`. Hai lượt 6× gốc đều trượt nhưng khác nguyên nhân: một lượt không hạ sau 23 s vì nhiều khoảng >500 ms xóa chuỗi, một lượt đã xuống 0 ngay tại mốc 0 sau khi chờ ở intro. Lượt gốc `1` và một lượt `6` còn ghi cảnh báo `GL_INVALID_VALUE: glGetProgramiv: Program object expected.` từng gặp ở [vòng 3](result3.md). Không ghi nhận cảnh báo này ở hai lượt cuối, không kết luận đã sửa vòng đời shader.

Bản thử đầu nhận nhầm cả các đợt khựng dày đặc là tải, 6× không hạ. Đã phân biệt khựng lặp với khựng rời. Lượt kế tiếp hạ ở 15.802 ms nhưng DPR thực tế là 0,9375 thay vì 1,00. Tái hiện bằng test listener đăng ký trước mobile, sửa thứ tự cập nhật giới hạn và thêm assertion DPR cho cả hai lượt cuối.

## Not verified / risks

- Khựng tải là suy luận từ thời gian khung và tài nguyên, không phải bộ đếm giải mã GLB hay cảm biến nhiệt. Nếu nhiều lần tải xen lẫn quá tải liên tục, có thể phân loại nhầm. Nếu tải rời thật sự diễn ra muộn thì 8 s bảo vệ tính lại từ lần đó, không ép hạ bằng đồng hồ 20 s.
- Chưa đo trên Safari/Android vật lý hoặc chạy nóng kéo dài. Hạ tier không bảo đảm 30/60 FPS ở CPU 6×. Hai ảnh không kiểm định toàn bộ tài sản của các lane khác.

## Requests to coordinator

Không cần đổi contract. Khi tích hợp, thử lại trên máy thật với `?debug=perf`, lọc `[mobile:tier]`, để intro mở hơn 10 s rồi Dạo làng. Nếu còn cảnh báo `glGetProgramiv` ở boot, kiểm riêng vòng đời program và lúc thay rig như ghi chú R3.
