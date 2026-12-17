# Lane G-story, vòng 6

## Done

- Nền `b44fc23`, nhánh `lane/g-story`. `src/story/visit.ts:6`, `src/story/index.ts:89` và `src/story/view.ts:131`: lượt đầu giữ phong bì và chuyến bay. Chỉ ghi đã mở sau khi đến cây. Lần sau nhận diện bằng origin của localStorage, pathname và tham số phòng r, không ghi khóa k, mật mã hay cả URL. Không nhận cờ cũ dùng chung mọi phòng. Hai lựa chọn có cùng bước kiểm tra mật mã nếu có. Vào làng là mặc định, bỏ lời mời toàn màn hình tùy chọn cho lượt quay lại. Đọc lại thư mở thẳng giấy thư. Xem lại cuối câu chuyện vẫn về phong bì.
- `src/story/visit.ts:29`, `src/story/index.ts:221`: nhớ nhân vật, tắt tiếng và tọa độ khi ẩn trang, rời trang hoặc rời chế độ đi bộ. Khi vào lại, lấy độ cao mặt sàn hiện tại thay vì phục hồi giữa cú nhảy. Ưu tiên điểm gốc cây của K nếu quá một giờ, ngoài biên, cản đường hoặc dữ liệu hỏng. X vẫn là nơi lưu trang phục theo nhân vật, không tạo bản sao.
- `public/gift/config.json:2` thêm hisName mặc định Anh, giữ herName Công Túa. `src/story/names.ts:14` và `src/story/names.ts:47` đồng bộ tên ở thư, lời ước, tủ đồ, hai huy hiệu, người nói và lịch sử. Chuẩn hóa NFC, không đưa tên vào HTML. Nhãn bám điểm đầu sau cập nhật camera, mờ dần từ 5 đến 13 m, nhường chỗ cho thoại và ẩn khi chụp ảnh. Ở màn thấp chỉ để câu mới nhất mỗi bên trên cảnh, lịch sử giữ đủ. Đã rà chuỗi Anh, Em, Công Túa: giữ nguyên nội dung thư, chữ ký fromName, câu kết do người tặng viết và nội dung câu chat soạn sẵn của Q (không thay lời nhắn gửi đi).
- `src/story/load.ts:14`, `src/story/story.css:304`: giữa vòng là byte tài nguyên ảnh và mô hình đã hoàn tất theo Resource Timing, gồm cache. Cung ngoài theo boot-progress, chừa bước cuối cho scene-ready. Không giả định tổng byte, không phải phần trăm tải mạng, không thêm fetch. Nút mở chỉ bật khi cảnh sẵn sàng, giữ đường đọc nhanh của O. Dùng lại đèn, nhung và khung U hiện có thay vì tạo texture gần trùng. Không sửa core, SW hoặc mã K/Q/X/O.

## Evidence

Chạy `node lanes/G-story/proof6.cjs` sau build, exit 0. Một Chrome headless 159.0.8154.107, Playwright sẵn có, localhost cổng tự cấp phục vụ dist tĩnh, không dev server. Viewport 667×375, DPR 2, tier 1, cảm ứng. Cùng context, SW thật; hai lần cuối dùng context.setOffline(true), không chặn route hay tiêm dữ liệu khôi phục. [Trích log](proof6/trace.txt) từ lượt cuối. Đơn vị ms; cột sẵn sàng tính từ điều hướng, cột sau tính riêng từ pointerdown. Hai rAF là mốc lấy mẫu, không phải phép đo GPU.

| Lượt | scene-ready | Từ chạm tới đổi trạng thái | Tới hai rAF sau vào làng | Byte khi sẵn sàng |
| --- | ---: | ---: | ---: | ---: |
| Đầu | 5588,7 | Mở quà tới explore 4433,6; Dạo làng tới walk 13,2 | 769,6 | 17.206.932 |
| Tải lại | 1671,6 | Vào làng tới walk 51,5 | 217,6 | 14.549.028 |
| Tải lại offline | 1352,6 | Vào làng tới walk 37,1 | 157,3 | 10.343.536 |
| Đọc lại offline | 1163,5 | Đọc lại thư tới letter 40,1 | Không đi bộ | 8.718.032 |

- Đã mở bảng ảnh lanes/review và xem riêng r6-intro-667.jpg, r8-social-arc-667.jpg, r8-wardrobe-667.jpg. Đã xem đủ 12 ảnh chụp cuối dưới đây. Phát hiện hai câu xếp chồng che nhân vật và tên chạm nút về trong lượt thử, đã sửa và chụp lại.
- [Đang tải 12,3 MB](proof6/loading.jpg), [phong bì](proof6/first.jpg), [sau khi chọn Để sau](proof6/dock.jpg), [hai nhãn trên đầu](proof6/walk-first.jpg), [tủ đồ](proof6/wardrobe.jpg), [hai người nói](proof6/chat.jpg).
- [Quay lại](proof6/return.jpg), [đi bộ online](proof6/walk-return.jpg), [tải lại offline](proof6/offline.jpg), [đi bộ offline](proof6/walk-offline.jpg), [trước đọc lại](proof6/reread.jpg), [thư offline](proof6/letter.jpg). Hai lần vào thẳng đều một tap và không còn dialog. Trước reload: him, tắt tiếng, x = -1,483255, z = 7; sau hai lần reload: him, tắt tiếng, x = -1,483262, z = 7. Đã mặc Tuyết Tinh, đổi người, tải lại online và kiểm lại thẻ snow được chọn trong tủ đồ. So ảnh offline cho thấy áo thực bị thay bằng mẫu dự phòng.

### Kiểm tra trên PowerShell

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck 0

node --test src/story/*.test.mjs
ℹ tests 13
ℹ suites 0
ℹ pass 13
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 360.4956

npm run check:dau
check-dau: 0 hits

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-DxBmpyQZ.js                   717.63 kB │ gzip: 276.98 kB
✓ built in 560ms
build 0
```

Lần chạy toàn bộ đầu tiên 119 đạt, 1 lỗi nạp tools/vrm/codec.mjs do thiếu sharp. Dùng đúng phiên bản lockfile từ npm cache trong thư mục gitignored riêng, không sửa node_modules của dự án, package hoặc lockfile. Lệnh chạy lại và phần cuối stdout:

```text
$dep = Join-Path $PWD 'assets-src/G-story/r6-deps'
npm install --offline --prefix $dep --no-save --package-lock=false --ignore-scripts --no-audit --no-fund sharp@0.35.6 '@gltf-transform/core@4.5.1' '@gltf-transform/extensions@4.5.1'
$env:NODE_PATH="$dep\node_modules;$env:NODE_PATH"
node --test (git ls-files '*.test.mjs')
ℹ tests 129
ℹ suites 0
ℹ pass 129
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8536.9132
fullTests 0
```

Tổng gzipSync từng JS và CSS trong dist/assets: 569.034 lên 572.366 byte (+3.332). Riêng G thêm 0 draw call và 0 tam giác ở cả 3 tier: nhãn DOM và SVG, chỉ đọc ma trận từ rig. Không thêm dependency phân phối.

## Not verified / risks

- Không có pageerror. Có lỗi tài nguyên: hai VRM tùy chọn không có trong dist (404 online, 503 offline), 11 HEAD GLB lỗi mỗi lượt offline, hai GET trang phục và một font WOFF2 không có mạng. Trang do SW trả, 101 response thành công từ SW đến lúc đo lượt offline, nhưng không phải toàn cảnh từ cache. Không dùng kết quả vào được làng để suy ra tài sản ngoại tuyến đầy đủ.
- Một máy và một kích thước mô phỏng, không suy ra FPS hoặc thời gian máy thật. Đã test biên phòng, thời hạn và storage bằng unit test, chưa chạy phòng mạng hai máy, sai mật mã trên card hoặc mọi góc máy. Nhãn dựa trên selector của K, Q, X và tên khớp head; cần kiểm khi cập nhật rig hoặc ghép lane.

## Requests to coordinator

- [Phiếu O](O-request.md) có đường dẫn, cách tái hiện và ảnh: HEAD GLB, cache wardrobe và font. Ưu tiên trước khi nghiệm thu offline đầy đủ.
- Khi ghép O, giữ nhãn cấu hình, không nối tên hai lần. Bổ sung hisName tùy chọn vào GiftConfig khi điều phối viên cập nhật types.ts. X hiện lưu theo nhân vật toàn origin, chưa chia theo từng phòng như trạng thái của G.
