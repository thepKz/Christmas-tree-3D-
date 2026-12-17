# Lane T-char-face result

## Done

Hai gương mặt anime gốc theo `CHARACTER-SPEC.md`, rig của S tại `1816dd6`. Không thay runtime. Xem [Công Túa](her-expressions.jpg), [anh](him-expressions.jpg), [các lượt sửa](iterations.jpg) và [54 ảnh 1024 px](renders/).

- `tools/blender/characters/face_sources.py:25` gọi `tools/gen-image.mjs` với ba prompt riêng, không dùng ảnh nhân vật có sẵn. Đã mở cả ba ảnh Astra trước khi bake. `face_paint.py:29` tạo viền mống mắt, đồng tử, bóng mi. `face_paint.py:42` chiếu má hồng, thêm đốm sáng, AO, ramp và tạo trường ngưỡng ánh sáng 1024 px.
- `tools/blender/characters/face_form.py:68` tạo hình theo mốc mắt, cằm và cổ. Vòng quad quanh hốc mắt, môi và hàm (`:102`, `:168`), khoang miệng, răng, lưỡi (`:203`), lòng trắng tách UV khỏi mống mắt có relief, hai miếng bắt sáng mỗi mắt (`:239`), mi trên/dưới, nếp mí, mày và nét đỏ khi ngại (`:287`), tai nhiều lớp (`:339`). Không dùng ảnh mặt phẳng thay mô hình.
- `tools/blender/characters/face_build.py:27` đọc skeleton, giữ gốc khớp và chiều dài, dựng trục nghỉ thẳng để GLB không mang rotation cục bộ khác S. `:45` kiểm lưới kín, đỉnh trùng, ghi normals mượt, skin và morph. `:132` xuất GLB trước khi ghép trang phục. `:142`, `:208`, `:224`, `:242` dùng Eevee xem SDF, viền, mày trên tóc và thử cùng tóc/quần áo của S.
- `public/characters/{her,him}/face.glb` và `face_lod1.glb` chứa `Face` và `FaceBrows`, atlas WebP sRGB đóng gói. `face_sdf.webp` cùng thư mục là dữ liệu tuyến tính. Không lặp thân/tóc/clip trong GLB mặt. Nguồn, atlas, .blend và log cục bộ ở `assets-src/T-char-face/` (gitignored).

### So ảnh

1. Lần đầu chưa có tóc: đuôi mày bị ngắt, mũi nhọn, đường hàm gãy, thiếu viền. Lần hai nâng mày khỏi bề mặt, hạ sống mũi, bo hàm, thêm viền ngược, tăng đường kính iris và điểm sáng má. Mắt đọc rõ hơn khi ghép tóc nhưng tóc che gần hết hai đuôi mày, nụ cười quá rộng.
2. Lần ba: thu nụ cười, giảm độ xếch đuôi mắt khi cười, chuyển catchlight vào trong, thêm bóng mái và lớp mày mờ trên tóc. Cột phải của `iterations.jpg` cho thấy mày rõ hơn cột giữa. Tóc và mũ cũng thay đổi theo bản S khi ghép thử.
3. Góc nghiêng khi cười: lượt thử đẩy răng vào trong nhưng rãnh môi đậm như vết gấp. Giảm độ lõm ở khóe từ 3,8 xuống 0,85 mm, giữ răng phía trong. Đã xem lại cả ba crop, nếp bớt gắt, vẫn có nét mảnh ở 90 độ.
4. `her-expressions.jpg`, `him-expressions.jpg`: hàng 0°, 40°, 90°; cột nghỉ, cười, nhắm mắt, bất ngờ, ngại. [Điều khiển nữ](her-controls.jpg), [điều khiển nam](him-controls.jpg): A/I/U/E, O/giận/buồn/nháy mắt, ba góc chiếu sáng và mặt sau. Đã xem các bảng và soi ảnh gốc chọn lọc. Riêng góc 90° ẩn vài lọn tóc và dây trang sức để thấy mắt, tai và môi; dải ánh sáng không ghép trang phục.

## Evidence

Chạy từ root trên Windows với Blender 5.1.2, Python có Pillow và NumPy. Để tái tạo ảnh ghép cần mã và `assets-src/characters/<who>/paint.png` của S trong cùng checkout hoặc thư mục `../S-char-body`. Tạo mới nguồn bằng Astra có thể cho ảnh khác.

```text
python -B tools/blender/characters/face_sources.py
saved assets-src\T-char-face\rouge.png 1097202 bytes
saved assets-src\T-char-face\honey.png 2160650 bytes
saved assets-src\T-char-face\fjord.png 2297295 bytes

python -B tools/blender/characters/face_paint.py
her threshold left/center/right [200 135  68]
him threshold left/center/right [200 135  68]

& 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe' -b --factory-startup --python-exit-code 1 -P tools/blender/characters/face_build.py -- final
16:46:49 | INFO: Finished glTF 2.0 export in 0.18610525131225586 s

GLB C:\Users\Admin\Desktop\JOB\ct-lanes\T-char-face\public\characters\him\face_lod1.glb 232188
Blender 5.1.2 (hash ec6e62d40fa9 built 2026-05-19 01:37:34)

Blender quit

python -B tools/blender/characters/face_sheets.py
1024px frames: 54

node lanes/T-char-face/verify.mjs
her: 439244 B, 2 draws, 4864 + 24122 = 28986 tris, 71 joints, 13 keys, 17 clips
her_lod1: 231936 B, 2 draws, 2016 + 8474 = 10490 tris, 71 joints, 13 keys, 17 clips
him: 425652 B, 2 draws, 4728 + 20200 = 24928 tris, 66 joints, 13 keys, 17 clips
him_lod1: 232188 B, 2 draws, 2016 + 8324 = 10340 tris, 66 joints, 13 keys, 17 clips
OK: 1390374 public bytes including 245986 texture bytes
verify exit=0

npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

typecheck exit=0

npx vite build
dist/assets/three.module-t0MyPJHQ.js          364.56 kB │ gzip:  88.55 kB
dist/assets/three.core-DbXhRA8X.js            382.79 kB │ gzip: 101.39 kB
dist/assets/index-COY-e69L.js                 617.04 kB │ gzip: 238.19 kB

✓ built in 338ms
build exit=0
dist matches 6 files, 1390374 bytes
```

`verify.mjs:23` nạp chính các GLB bằng Three GLTFLoader và MeshoptDecoder, dùng Pillow giải mã WebP thay ImageBitmap của trình duyệt. Đối chiếu mọi bind và inverse bind, gắn lại theo tên xương, kiểm mọi đỉnh lúc nghỉ, trọng số, biến dạng từng key, xoay từng mắt và kiểm khoảng cách đỉnh tới head tại 43% mỗi clip S. Lần đầu kiểm tra đã bắt lỗi 13 key cùng bật: đã đặt weight ban đầu bằng 0, thêm assertion, xuất và kiểm lại cả 4 GLB.

Số đo từ index geometry, không gồm pass phụ. Tier 0/1 đề xuất LOD1: 2 draw/mặt, 2.016 tris mỗi mặt. Tier 2: 2 draw/mặt, 4.864 nữ và 4.728 nam. Thêm 1 draw nếu K vẽ lại `Face` làm viền (tắt ở tier 0). Tổng base mesh S + T dưới 12k/30k theo spec nhân vật. Không đổi nguồn JS/CSS. Sáu tệp public tăng 1.390.374 B gồm cả hai LOD; đối chiếu SHA-256 bằng `Get-FileHash` từng bản trong `dist/characters` với `public/characters` đều trùng. Không tải đồng thời hai LOD.

## Not verified / risks

Không mở browser/dev server theo quy ước. Chưa đo FPS, GPU, ánh sáng cảnh thật, khả năng nhìn qua mái ở mọi góc hay thử toàn bộ tổ hợp morph. Ảnh là Eevee bản đầy đủ, không phải ảnh gameplay hay ảnh LOD1. Kiểm tra clip không thay thế kiểm va chạm liên tục. Không khẳng định phong cách người thật: khuôn mặt theo yêu cầu anime của brief T.

## Requests to coordinator

- K nạp cặp cùng LOD. Đổi `mesh.skeleton.bones` sang xương thân theo **tên**, không theo thứ tự, giữ inverse binds của T như `verify.mjs:38`. Không chạy mixer riêng cho mặt. Dùng `head`, `neck`, `jaw`, `leftEye`, `rightEye`.
- Đặt morph theo dictionary riêng mỗi mesh: `blinkLeft`, `blinkRight`, `smile`, `A`, `I`, `U`, `E`, `O`, `surprised`, `shy`, `angry`, `sad`, `wink`. Mày chỉ có 8 key liên quan. Blink hai mắt bằng hai key độc lập, không cộng chồng biểu cảm mạnh. Hai catchlight đi theo mắt, không phải billboard quay theo camera.
- `Face.userData.lightMap` trỏ tới `face_sdf.webp`. Nạp `NoColorSpace`, `flipY=false`. R ngưỡng góc: đảo U nếu `lightHead.x > 0` tại vùng da mặt trên atlas (`uv.y < .63`), so với `atan(abs(lightHead.x),lightHead.z)/pi` qua smoothstep ±.016. G là AO (albedo đã có wash nhẹ); B là ID/255: da 32, mắt 96, nét 128, mày 160, miệng 192. Ramp màu nằm hàng y=1006 từ x=416..1023 của atlas. `_OUTLINE` sang Three là `_outline`, hướng glTF nhân độ dày, 0 ở chi tiết không viền.
- Hiệu ứng SDF, viền và mày xuyên tóc cần shader của K. `FaceBrows.userData.throughHair=true`, `renderOrder=3` là **metadata**; dùng material riêng, chỉ phủ mày mờ trong vùng tóc của chính nhân vật khi nhìn phía trước, không vẽ xuyên vật cản khác. Xác nhận trong scene sau tích hợp.
