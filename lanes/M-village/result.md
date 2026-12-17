# Lane M-village result

## Done

- `src/village/index.ts:10`: thay stub `createVillage(ctx)`, gắn vào `ctx.world`, dùng uniform chung, hoàn tác khi dispose. Không sửa core hay package.
- `src/village/layout.ts:12`, `src/village/layout.ts:35`, `src/village/layout.ts:110`: quảng trường phẳng r = 14 m, vành đường 14-17 m, bốn phố, 34 nhà, nhà thờ phía bắc, cabin phía tây, chợ bốn quầy ở tây nam và hồ đông. Va chạm cho nhà, cột đèn, ghế, rào, biển, giếng, quầy, 72 khối tường và gốc cây. Nhà xoay dùng nhiều hộp mỏng theo lát cắt.
- `src/village/architecture.ts:11`, `src/village/batch.ts:11`, `src/village/craft.ts:214`: `loadGLB` song song, giữ biến đổi Meshopt, màu đỉnh/AO, atlas, normal và ánh sáng qua kính. Gộp vật liệu và instance các bản lặp. Nếu thiếu từng mẫu, dùng nhà gỗ có xà, mái, chớp, kính, ban công, vòng lá, tháp chuông, quầy hàng và nội thất đường phố dựng bằng mã. Dùng trang trí và tường từ `plaza.glb`, bỏ riêng đĩa `paving` để không che lớp tuyết.
- `src/village/architecture.ts:74`: chọn LOD theo khoảng cách và phần ngân sách còn lại, nhà xa hơn 45 m dùng shader giản lược, loại kiến trúc ngoài 68 m. Hình học tĩnh đã trừ khỏi ngân sách trước khi nâng chi tiết.
- `src/village/landscape.ts:37`, `src/village/landscape.ts:113`: tuyết, đá lát, gờ tuyết, bóng tiếp xúc, quầng đèn và hai hàng dấu giày hội tụ. Hồ tại (30, -11) có vết trượt, phản chiếu đèn xấp xỉ và ảnh chiếu của hai người trượt băng.
- `src/village/materials.ts:32`, `src/village/festival.ts:94`, `src/village/people.ts:86`: bóng đôi người thấp thoáng sau kính, khói bếp và hơi rượu ở `steam_03`, đèn viền mái, dây võng đan chéo, đèn sao giấy, 1-3 đôi đi bộ và hai người trượt băng. Giảm chuyển động theo thiết lập hệ thống.

## Evidence

**Texture.** Dùng astra-local qua `node tools/gen-image.mjs assets-src/village/<tên>.png "<prompt>" opaque 1024x1024`, riêng vòng lá dùng `transparent`. Hai đợt, mỗi đợt ba yêu cầu. Đã mở cả sáu ảnh qua hai bảng xem, kiểm tra alpha, xử lý mép ghép, nén WebP q85 và mở lại bằng Pillow. Kết quả từ `Get-Content assets-src/village/*.stdout`:

```text
saved assets-src/village/cobbles.png 4415234 bytes
saved assets-src/village/ice.png 2682911 bytes
saved assets-src/village/snow.png 2519636 bytes
saved assets-src/village/timber.png 3579441 bytes
saved assets-src/village/window.png 2881898 bytes
saved assets-src/village/wreath.png 2519519 bytes
```

`(Get-ChildItem public/textures/village/*.webp | Measure-Object -Sum Length).Sum` = **1.065.254 byte**. Đá và gỗ 1024 px, tuyết và băng 768 px, kính và vòng lá 512 px. Không commit ảnh thô. `dist/assets/*.js` trước 1.223.423 byte (`index-DWLh5JeC.js`), sau 1.257.610 byte, tăng **34.187 byte** chưa gzip. GLB của L không tính vào texture của M.

**TypeScript và Vite** (cả hai exit 0). Đã sửa lỗi `Vector3.length()` và kiểu cho danh sách LOD. Vite vẫn cảnh báo kích thước chunk, không đổi cấu hình để giấu cảnh báo.

```text
> npm run typecheck
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit

> npx vite build
✓ 74 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.79 kB │ gzip:   0.47 kB
dist/assets/index--DnOMgem.css     15.91 kB │ gzip:   5.03 kB
dist/assets/index-CIHbzz_Z.js   1,257.61 kB │ gzip: 382.58 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 900 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 396ms
```

**Hình học** (Node 24.18, script cuối tệp, exit 0). `none` = không GLB, `local` = worktree M chỉ có cabin, `L` = bốn tệp thật từ worktree L sạch tại `270fa865631666941ef07980c5208658eef3846b` cộng cabin. GLB trong log đếm mẫu instance nạp được, không đếm đĩa quảng trường. `start` ở (0, 2.2, 9.5); `max` là hai cực đại riêng của lượt vẽ/tam giác, quét lưới 2 m trong bán kính 70 m. Cộng mỗi mesh hiện một lần, nhân số instance, trước frustum culling; không phải `renderer.info` toàn trang.

```text
none tier0 GLB=0 poses=3854 start=31/75072 max=35/93144 colliders=317
none tier1 GLB=0 poses=3854 start=35/118738 max=35/124510 colliders=324
none tier2 GLB=0 poses=3854 start=34/163660 max=35/177410 colliders=324
local tier0 GLB=1 poses=3854 start=31/74956 max=35/97476 colliders=317
local tier1 GLB=1 poses=3854 start=35/118602 max=35/127140 colliders=324
local tier2 GLB=1 poses=3854 start=34/163496 max=35/188708 colliders=324
L tier0 GLB=19 poses=3854 start=31/112908 max=32/114000 colliders=331
L tier1 GLB=19 poses=3854 start=35/192122 max=38/197996 colliders=338
L tier2 GLB=19 poses=3854 start=36/311552 max=37/380152 colliders=338
```

Đã kiểm tất cả thuộc tính hình học hữu hạn (phát hiện và sửa NaN ở mái tháp dự phòng), thay đổi ma trận NPC, vùng phẳng, va chạm tại tâm từng vật, hai vòng đi bộ, bốn trục đường với bán kính người 0,31 m và thu hồi collider. Thử hình riêng bằng OpenGL ES 3.0 ANGLE trên RTX 3060: 11 chương trình shader liên kết được; đã xem cảnh quảng trường, hồ, chợ, phố và mặt tiền với GLB lẫn bản dựng dự phòng. Bản thử dùng ma trận và buffer từ module, bổ sung khai báo GLSL thay Three, bỏ hai include màu và tone mapping; không có sky, cây, bloom hay hậu kỳ của ứng dụng. Bảng ảnh chỉ để xem tại máy `assets-src/village/L.jpg` và `assets-src/village/none.jpg` (gitignored).

## Not verified / risks

- Không chạy browser hoặc dev server theo `lanes/coord.md`. Chưa xác nhận hiệu năng 60 fps, HDR/bloom thực, chuyển LOD khi đi liên tục, camera nhân vật, joystick hoặc trải nghiệm hai người. Script Node mô phỏng đọc tệp và bộ giải mã ảnh, dùng GLTFLoader và Meshopt thật.
- Vệt sáng phản chiếu trên băng là xấp xỉ, không phải render lại toàn cảnh. Các hộp va chạm xoay là xấp xỉ; cần đi thử sát góc và nhảy lên tường sau tích hợp.

## Requests to coordinator

- Tích hợp cùng L. `src/environment/index.ts:81` ở nền nhánh M vẫn đặt cabin cũ gần cây, tạo snowfield riêng và cây rừng trong vùng nhà. Khi ráp, bỏ nền cũ, dời rừng khỏi đường và chỉ giữ **một** cabin tây ở (-58, 0). M đã nạp cabin nếu không phát hiện cabin tại đó. Giữ quà, bầu trời và nguồn sáng. Tránh đăng ký thêm collider gốc cây nếu M đã tạo.
- Xem tổng thể sau khi cập nhật tỷ lệ cây và hiệu ứng. `src/core/gltf.ts:13` có timer cảnh báo dù promise có thể đã thành công; cân nhắc dọn timer sau tải ở lane core. Không sửa file dùng chung trong lane này.

### Kiểm tra hình học có thể chạy lại

```powershell
$env:L_MODELS='../L-village-blender/public/models/village'
$measure=[regex]::Match((Get-Content -Raw -Encoding utf8 lanes/M-village/result.md),'(?ms)^```js\r?\n(.*?)^```').Groups[1].Value
$measure | node --input-type=module
```

Nếu đã ghép L thì bỏ biến `L_MODELS` để dùng `public/models/village` tại chỗ. Không có thư mục L thì tự bỏ nhánh đo L.

```js
import * as THREE from 'three';
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
registerHooks({
  resolve(spec, context, next) {
    if (spec.startsWith('.') && !spec.endsWith('.ts') && context.parentURL?.endsWith('.ts')) spec += '.ts';
    return next(spec,context);
  },
  load(url,context,next) {
    if (!url.endsWith('.ts')) return next(url,context);
    const code = ts.transpileModule(readFileSync(new URL(url),'utf8'),{ compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
    return { format:'module', source:code.outputText, shortCircuit:true };
  }
});
globalThis.self = globalThis;
globalThis.ProgressEvent = class { constructor(type,init) { Object.assign(this,init,{type}); } };
globalThis.createImageBitmap = async blob => ({width:1,height:1,blob});
THREE.TextureLoader.prototype.loadAsync = async path => new THREE.Texture({path});
const native = globalThis.fetch;
const {createVillage} = await import('./src/village/index.ts');
const {World} = await import('./src/core/world.ts');
const {layout} = await import('./src/village/layout.ts');
const oldTimer = globalThis.setTimeout;
globalThis.setTimeout = (...args) => args[1] >= 8000 ? oldTimer(...args).unref() : oldTimer(...args);
const imports = process.env.L_MODELS ?? 'public/models/village';
for (const mode of ['none','local','L']) {
  if (mode === 'L' && !existsSync(`${imports}/houses.glb`)) continue;
  globalThis.fetch = async (url,options) => {
    if (String(url).startsWith('blob:')) return native(url,options);
    const file = new URL(url.url ?? url).pathname.slice(1).replace('public/models/village', mode === 'L' ? imports : 'public/models/village');
    if (mode === 'none' || !existsSync(file)) return new Response(null,{status:404});
    return new Response(options?.method === 'HEAD' ? null : readFileSync(file), {headers:{'content-type':'model/gltf-binary'}});
  };
  for (const tier of [0,1,2]) {
    const camera = new THREE.PerspectiveCamera(), world = new World();
    const uniforms = {uTime:{value:0},uReveal:{value:1},uWind:{value:.35}};
    const village = await createVillage({world,camera,scene:new THREE.Scene(),quality:{tier},base:'https://offline.invalid/public/',uniforms});
    const meshes = village.object.children;
    for (const mesh of meshes) for (const attribute of Object.values(mesh.geometry.attributes)) {
      assert.ok(attribute.array.every(Number.isFinite),mesh.name);
    }
    const count = (mesh) => mesh.isInstancedMesh ? mesh.count : 1;
    let peak = 0, calls = 0, start = '', samples = 0;
    const loaded = meshes.filter(mesh=>mesh.name.endsWith('/glb')).length;
    if (mode === 'L') assert.ok(loaded >= 18);
    if (mode === 'none') assert.equal(loaded,0);
    const people = village.object.getObjectByName('couples/skaters');
    const first = people.instanceMatrix.array.slice();
    const sample = (east,south) => {
      camera.position.set(east,2.2,south);
      uniforms.uTime.value += .1;
      village.update(.1,uniforms.uTime.value);
      let draws = 0, faces = 0;
      for (const mesh of meshes) if (mesh.visible && count(mesh)) {
        draws++;
        faces += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3 * count(mesh);
        if (/^house_.*\/(glb|craft)$/.test(mesh.name)) {
          for (let index=0;index<mesh.count;index++) {
            const center = new THREE.Vector3().fromArray(mesh.instanceMatrix.array,index*16+12);
            assert.ok(center.distanceTo(camera.position) <= 45);
          }
        }
      }
      if (!samples) start = `${draws}/${faces}`;
      calls = Math.max(calls,draws); peak = Math.max(peak,faces); samples++;
    };
    sample(0,9.5);
    for (let east=-70;east<=70;east+=2) for (let south=-70;south<=70;south+=2) {
      if (Math.hypot(east,south) <= 70) sample(east,south);
    }
    assert.notDeepEqual(people.instanceMatrix.array,first);
    for (const site of layout(tier)) {
      const {x:east,z:south} = site.center;
      assert.ok(world.colliders.some(item => item.tag === site.kind && (item.kind === 'circle'
        ? Math.hypot(item.x-east,item.z-south) < item.r : east >= item.minX-.001 && east <= item.maxX+.001 && south >= item.minZ-.001 && south <= item.maxZ+.001)), site.kind);
    }
    assert.equal(world.colliders.filter(item=>item.tag==='wall').length,72);
    assert.ok(world.colliders.some(item=>item.tag==='tree'));
    const clear = (east,south) => {
      const corrected = world.resolve(east,south,world.groundHeight(east,south),.31);
      assert.ok(Math.hypot(corrected.x-east,corrected.z-south) < .0001);
    };
    for (let street=0;street<4;street++) {
      for (let step=40;step<=[600,600,310,530][street];step++) {
        clear(Math.sin(street*Math.PI/2)*step/10,Math.cos(street*Math.PI/2)*step/10);
      }
    }
    for (const radius of [15.12,15.86]) for (let step=0;step<630;step++) {
      clear(radius*Math.sin(step*.01),radius*Math.cos(step*.01));
    }
    for (let east=-14;east<=14;east++) for (let south=-14;south<=14;south++) {
      if (Math.hypot(east,south) <= 14) assert.equal(world.groundHeight(east,south),0);
    }
    console.log(`${mode} tier${tier} GLB=${loaded} poses=${samples} start=${start} max=${calls}/${peak} colliders=${world.colliders.length}`);
    assert.ok(calls <= 40 && peak <= [114000,200000,450000][tier]);
    village.dispose(); assert.equal(world.colliders.length,0);
  }
}
```
