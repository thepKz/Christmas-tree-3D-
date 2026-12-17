# G-story vòng 10: thiệp trong bản build mặc định

Nhánh `lane/g-story`, nền `ab92eb7`. Chỉ cần `npm run build`. Bản phát hành cục bộ đã có phong bì trước khi mã dựng cảnh chạy.

## Done

- `vite.config.ts:9` nhận `story-postcard` từ cấu hình riêng đã bỏ. Plugin chỉ chạy sau khi Vite tạo HTML cho build, nhúng hai WebP và hàm `visitKey`, bỏ liên kết Google Fonts và cho CSS chính tải mà không chặn thiệp. Không sửa `index.html` nguồn. Kiểm bằng `resolveConfig`: `serve` có 0 plugin thiệp, `build` có 1, địa chỉ dev vẫn là `127.0.0.1:5174`.
- `src/story/postcard.html:1`, `src/story/dusk.webp` và `src/story/parcel.webp`: mẫu và ảnh khớp từng byte với G9. Giữ ảnh giấy, sáp và nền đã tối ưu (5.464 + 2.802 byte) thay vì tạo ảnh mới bằng astra-local. Không thêm tải ngoài, gói phụ thuộc hay mã dựng hình. Tier 0/1/2 đều thêm 0 draw call, 0 tam giác vì chỉ đổi HTML.
- `deploy/release.sh:5`, `deploy/README.md:15`, `README.md:13`: cùng một lệnh build cho bản thường và VPS. `src/story/postcard.test.mjs:6` dựng trong bộ nhớ khi chạy test thường; với `VERIFY_DIST=1` đọc thẳng `dist/index.html` trước khi đóng dấu, không dựng lại. Kiểm đúng một thiệp, đúng hai ảnh nguồn, CSS nạp sau, không còn biến mẫu hoặc tên miền phông Google.

## Evidence

Trước sửa, `npx vite build` tạo HTML 2.282 byte, 0 thiệp, 2 tham chiếu `fonts.googleapis`. Chạy test mới với `VERIFY_DIST=1` trên bản này báo `expected one opening card`, `0 !== 1`. Sau sửa, HTML 16.938 byte, 1 thiệp, 0 tên miền phông Google. Gzip Vite 0,85 lên 11,29 kB (+10,44 kB). JS chính `index-CJ-SJ7Y6.js` 331,48 kB gzip và CSS chính `index-BOUYN1Do.css` 45,76 kB gzip không đổi.

### Ảnh đã xem

Đã mở bảng 90 ảnh `lanes/review/`. Xem riêng [lỗi chữ](../review/issue-typo-intro.png), [lượt đầu](../review/r12-first-visit-667.jpg), [quay lại](../review/r12-welcome-back-667.jpg) và ba ảnh 3G của G9 để đối chiếu. Dưới đây là lần chụp mới trên `dist/` của `bash deploy/release.sh build`, đã xem cả ba và phóng vùng phong bì 2 lần để kiểm nếp giấy, cây thông, dấu sáp và dấu tiếng Việt.

![Màn đầu 667×375 khi tải 3G](proof10/667-3g-first.jpg)

Lượt ghi [nhật ký](proof10/trace.txt): FCP 1.840 ms từ navigation, lúc đó chưa có tài nguyên phụ nào hoàn tất, chưa có `.gift-story`. Thiệp ở 1/15, [sau đó 2/15](proof10/667-3g-progress.jpg). [Khi bàn giao](proof10/667-3g-handoff.jpg), phong bì giữ vị trí, nền tuyết rõ hơn và vòng tải chuyển sang 961 kB. Ảnh bàn giao chụp **sau khi bỏ giới hạn mạng**, không tính vào phép đo 3G.

Chrome headless 159, 667×375 CSS px, DPR 2, ngữ cảnh mới, chặn service worker, HTML gzip qua loopback, 1.500 ms trễ và 50.000 byte/s mỗi chiều. `lanes/G-story/proof9.cjs:9` nhận thư mục đầu ra riêng để giữ bằng chứng vòng cũ. Cả hai lần cùng mã và cấu hình:

```powershell
$env:STORY_PROOF_DIR='lanes/G-story/proof10'
node lanes/G-story/proof9.cjs slow
```

| Lượt | Byte đầu | Xong HTML | FCP | Kiểm ≤ 2.000 ms |
| --- | ---: | ---: | ---: | --- |
| 1 | 2.339 ms | 2.584 ms | 4.516 ms | Không đạt, riêng byte đầu đã quá ngưỡng |
| 2 | 1.502 ms | 1.728 ms | 1.840 ms | Đạt, `Proof OK` |

### Lệnh và đuôi kết quả thực

```text
npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
typecheck exit 0

$env:NODE_PATH="$PWD\assets-src\G-story\r6-deps\node_modules;$env:NODE_PATH"
node --test
ℹ tests 292
ℹ suites 0
ℹ pass 292
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13257.8019

npx vite build
dist/assets/three.module-t0MyPJHQ.js            364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js              382.79 kB │ gzip: 101.39 kB
dist/assets/index-CJ-SJ7Y6.js                   869.40 kB │ gzip: 331.48 kB

✓ built in 762ms

$env:VERIFY_DIST='1'
node --test src/story/postcard.test.mjs
✔ built index.html embeds one self-contained postcard without Google Fonts (7.1239ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0

node deploy/prepare.mjs
sw 83f190d4c84891597631: index.html + 278 resources
node --test server/sw.test.mjs
ℹ offline 279/279, 83f190d4c84891597631
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0

bash deploy/release.sh build
OK / /index.html /sw.js 200 no-cache, release 83f190d4c84891597631
OK /assets/index-CJ-SJ7Y6.js immutable, br = gzip = identity (869404 bytes)
OK /gift/config.json private, no-cache: anonymous 403, invited 200 JSON
OK /models/cabin.glb glTF 2 (362824 bytes), WebP SHA-256, max-age=604800
OK missing GLB/WebP and internal URLs 404, /noel HTML 200 JSON 404
```

Hai lệnh `npx vite build` và `bash deploy/release.sh build` sau sửa cho cùng SHA-256 HTML `66b6b1d0ef7646279024db562d85a8abea703cd57670ed20b1a0a551bb29455c`. Giải nén `index.html.gz` (11.296 byte) và `.br` (10.766 byte) đều khớp bản gốc. Đã thêm đuôi `.ts` vào import `visitKey` để xử lý cảnh báo config loader của Vite, rồi kiểm lại không còn cảnh báo.

## Not verified / risks

FCP chỉ là mốc hiện nội dung, không phải lúc bấm mở được. Chưa thể bảo đảm dưới 2 giây trên mọi kết nối. Chưa thử điện thoại thật, TLS hay VPS. Không chạy `publish`. Bộ test đầy đủ dùng `sharp` có sẵn từ vòng 6 qua `NODE_PATH` vì thư mục phụ thuộc gốc thiếu gói này. Bản release cục bộ chạy không cần đường dẫn bổ sung đó.

## Requests to coordinator

Không cần ghép cấu hình hoặc đổi lệnh build. Trước phát hành nên đo lại lượt đầu trên điện thoại và đường truyền tới VPS thật.
