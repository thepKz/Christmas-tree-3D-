# O-net vòng 5: Treo châu cho hai người

**Hai hồ sơ Chromium 667×375 đã nhặt ở hai vị trí, thay nhau treo đủ năm quả và trao quà qua phòng thật.** Máy Anh tải lại giữa ván vẫn thấy “Treo châu 1/5”. Máy Em tải lại khi đã thắng vẫn nhận được quà. Không ghi mốc gặp ông già Noel.

## Đã làm

- `server/room.mjs:210` kiểm cả hai số nguyên trong 0..31 và tập con trước khi gộp OR. Chỉ giữ `type`, `action`, `picked`, `hung`, `self: false`. Gói không tăng trạng thái không tạo thêm lượt chuyển tiếp. Không echo cho người gửi. `server/room.mjs:129` trả bản gộp khi vào phòng hoặc `sync`, không cần bạn đã đi bộ. Giỏ ở ngay trên Map thành viên, không ghi đĩa, mất khi phòng trống.
- `src/net/index.ts:60` và `:89`, `src/net/sync.ts:117`, `:137`, `:194`, `:243` nối `net:send` với `net:event` của M10, kiểm hai chiều. Khi chưa gửi được chỉ giữ một bản gộp chờ trong phiên. Không dùng lệnh `gift` của story, không phát thông báo bầu trời. M10 vẫn là nơi duy nhất phát phần thưởng chợ.
- `src/social/index.ts:31` và `:109` mở Trao quà Q9 cho `market-starlight` hoặc quà Santa, nhắc cả hai cách nhận. `src/story/journey.ts:22` giữ nguyên, chỉ `santa-moonlight` ghi mốc `santa`.
- `src/social/index.ts:67` đặt hướng khung trao quà từ phía ngoài nhìn về cây chợ khi tâm hai người ở gần cây (2,45 m tầm treo cộng 0,75 m nửa tầm tương tác). Dùng tâm và collider chung thay vì hướng người mời đang quay vào tán. `src/net/net.css:123` tách nhãn chờ, tên nhân vật, gợi ý nhảy và thông báo chợ.

## Bằng chứng

Đã xem 113 ảnh trong `lanes/review/` theo ba bảng ảnh, mở riêng `r22-x4-q9.jpg` (bảng Cùng nhau, Trao quà) và `r26-m8-village.jpg` (nhà, sân và dân làng). Đây là ảnh tham chiếu, không dùng thay bằng chứng mạng.

### Ảnh O5 đã mở trực tiếp

| Ảnh tại `lanes/O-net/proof5/` | Quan sát |
| --- | --- |
| [Trước khi thắng](proof5/locked.jpg) | Trao quà chưa mở. Dòng nhắc hiện đủ dấu, không chồng nhãn tên. |
| [Em](proof5/pick-her.jpg), [Anh](proof5/pick-him.jpg) | Nút “Nhặt châu” bên quả đỏ và quả xanh ở hai điểm khác nhau. |
| [Trước tải lại](proof5/before-reload.jpg), [vào lại](proof5/rejoined.jpg) | Cùng máy Anh, vẫn một tầng đèn sáng và “Treo châu 1/5”. |
| [Giỏ](proof5/basket.jpg) | Máy Anh hiện “Về chợ 5/5 7 m” sau khi máy Em nhặt quả cuối. |
| [Lỗi](proof5/issue-last.jpg), [sau sửa](proof5/last.jpg) | “Chạm để nhảy” xuống hai dòng riêng, không đè viền “Treo châu 4/5”. |
| [Lỗi](proof5/issue-won-him.jpg), [Anh](proof5/won-him.jpg), [Em](proof5/won-her.jpg) | Nhãn Anh từng che chữ. Nay cả hai đọc trọn “Hoan hô! Quà đã vào túi.”, sao trên cây sáng và hộp quà hiện ở gốc. |
| [Lỗi](proof5/issue-gift.jpg), [sau sửa](proof5/gift.jpg) | Lúc đầu tán cây phủ kín góc Q9. Cùng vị trí sau sửa nhìn rõ cả hai gương mặt, nơ, hộp mở và ngôi sao. |

`issue-*.jpg` chụp ở lượt O5 đã nối mạng nhưng chưa sửa bố cục. Các ảnh còn lại và [results.json](proof5/results.json) từ lượt đạt cuối. Trong 29 khung WebSocket châu quan sát ở hai đầu, Anh gửi `2/0`, Em gửi `1/0`, phòng hợp thành `3/0`. Khi treo, hai cảnh đều xác nhận bitmask `1, 3, 7, 15, 31` từ năm vị trí shader. Máy Anh gửi quả cuối, máy Em nhận `31/31`. Từng hồ sơ chỉ có một `inventory:add` với `market-starlight`, “Ánh sao chợ Noel”, `santa: false`. Mỗi lần tải lại tạo làng mới, không cộng dồn phần thưởng trong một làng.

### Lệnh và kết quả

Windows, Node v24.18.0. Chạy từ gốc `lane/o-net` trên nền `27173c5`. Playwright có sẵn; bản Chromium mặc định 1255 không có trên máy nên dùng `QA_CHROME` trỏ bản 1254 đã cài. Không cài thêm gói.

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
types=0

node --test server/room.test.mjs src/net/net.test.mjs src/village/doors.test.mjs src/story/journey.test.mjs
ℹ tests 73
ℹ suites 0
ℹ pass 73
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4563.4385

node --test
ℹ tests 419
ℹ suites 0
ℹ pass 419
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10883.1434

npx vite build
dist/assets/index-BAm1s399.js                   975.92 kB │ gzip: 372.01 kB
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 729ms
build=0

$env:QA_CHROME="$env:LOCALAPPDATA/ms-playwright/chromium-1254/chrome-win64/chrome.exe"
node lanes/O-net/room5.mjs
Chromium 158.0.8127.18 { width: 667, height: 375 }
Trao quà locked before win
both rendered hang masks 1
him replay before walk { action: 'baubles', picked: 3, hung: 1, self: false }
both rendered hang masks 1
both rendered hang masks 3
both rendered hang masks 7
both rendered hang masks 15
both rendered hang masks 31
her replay before walk { action: 'baubles', picked: 31, hung: 31, self: false }
both rendered hang masks 31
PASS: both earned one market gift, Q9 accepted, no Santa milestone, no page errors; 29 bauble frames
```

`server/room.test.mjs:64` và `:87` kiểm socket thật: giá trị biên, gói sai, trường thừa, trùng, cũ, tập con của từng gói, vào lại, đồng bộ khi thiếu pose, phòng khác và phòng đã trống. `src/net/net.test.mjs:166` và `:185` kiểm đầu gửi/nhận, mất mạng và hàng đợi đầy. Trong quá trình thử đã sửa hai kỳ vọng sai của test mới: gộp `1/1` với `4/0` là `5/1`, và máy treo quả cuối gửi chứ không nhận echo.

Kiểm riêng tại worktree `../../christmas-tree` trên `main` ở `9ad501a` (chưa ghép O5), không sửa mã trên main:

```text
node --test
ℹ tests 424
ℹ suites 0
ℹ pass 424
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11226.2491
main-tests=0
```

`git diff --binary -- server src | git -C ../../christmas-tree apply --check -` trả 0. Không merge. Vite `build({write:false})` so sánh cùng cấu hình và `node:zlib.gzipSync`: JS chính 975.156 → 975.925 byte (+769, gzip +373), CSS 157.249 → 157.633 (+384, gzip +64). Cảnh báo 900 kB đã có ở nền. Tier 0/1/2 thêm 0 draw call, 0 tam giác: không thêm mesh, shader hoặc lượt render; tái dùng cây và hộp có sẵn. Không tạo texture bằng astra-local vì các lỗi thực tế nằm ở góc máy, nhãn và giao thức.

## Giới hạn

`room5.mjs:54` dùng hai context độc lập trong một Chromium, Vite preview trên loopback nối `/ws` tới `createRoomServer`. Đặt nhân vật tại các điểm bằng `__ctx` của chế độ debug; chạm nút thật, không bơm sự kiện nhặt, treo hay nhận quà. Không kiểm đường đi bộ giữa các điểm, thiết bị vật lý, VPS, TLS hay SW. Ảnh tại 667×375 với giảm chuyển động, không khẳng định mọi góc đều không bị che. Bản dự phòng lời đề tặng Q9 vẫn dùng câu về ánh trăng, không phải định danh quà hay mốc Santa.

## Gửi điều phối

Sau khi ghép, chạy lại `node --test`, `npm run typecheck`, `npx vite build` và `node lanes/O-net/room5.mjs` trên bản tích hợp. Script lấy vị trí từng châu từ `mounts`, không cố định vị trí quả thứ tư đang thuộc phạm vi M11. Không cần đổi schema, manifest hay cấu hình máy chủ.
