import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MusicBox } from './audio.js';

// ---------- Tree shape ----------
const TREE_H = 9, TREE_R = 3.6, BASE_Y = -4.4;
const rand = (a, b) => a + Math.random() * (b - a);
// t ∈ [0,1] from base to tip → point on the cone at angle a, pushed inward by depth (0 = surface)
const conePoint = (t, a, depth = 0) => {
  const r = TREE_R * (1 - t) * (1 - depth);
  return new THREE.Vector3(Math.cos(a) * r, BASE_Y + t * TREE_H, Math.sin(a) * r);
};
const chaosPoint = () => {
  const v = new THREE.Vector3().randomDirection().multiplyScalar(rand(5, 15));
  v.y = v.y * 0.6 + 2;
  return v;
};

// ---------- Renderer / scene ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const DPR = Math.min(window.devicePixelRatio, 2);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 0.6, 17);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.2, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 8;
controls.maxDistance = 26;
controls.minPolarAngle = Math.PI * 0.28;
controls.maxPolarAngle = Math.PI * 0.56;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.45;
let idleTimer;
controls.addEventListener('start', () => { controls.autoRotate = false; document.getElementById('card').hidden = true; clearTimeout(idleTimer); });
controls.addEventListener('end', () => { idleTimer = setTimeout(() => (controls.autoRotate = true), 4000); });

const loader = new THREE.TextureLoader();
const loadTex = (url) => { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; return t; };

// Painted background (generated): screen-fixed, "cover" fit, biased toward the river at the bottom.
const bgTex = loadTex('assets/bg-night.jpg');
scene.background = bgTex;
function fitBackground() {
  const img = bgTex.image; if (!img) return;
  const ia = img.width / img.height, va = innerWidth / innerHeight;
  if (va > ia) { bgTex.repeat.set(1, ia / va); bgTex.offset.set(0, (1 - ia / va) * 0.3); }
  else { bgTex.repeat.set(va / ia, 1); bgTex.offset.set((1 - va / ia) / 2, 0); }
}
bgTex.onUpdate = fitBackground;
loader.load('assets/bg-night.jpg', fitBackground);

// ---------- Fireflies that form the tree ----------
const FIREFLIES = matchMedia('(max-width: 700px)').matches ? 4200 : 7000;
const ffGeo = new THREE.BufferGeometry();
{
  const pos = new Float32Array(FIREFLIES * 3), chaos = new Float32Array(FIREFLIES * 3);
  const col = new Float32Array(FIREFLIES * 3), seed = new Float32Array(FIREFLIES);
  const warm = [new THREE.Color('#ffcf6b'), new THREE.Color('#ff9a3c'), new THREE.Color('#fff1c4')];
  const jade = [new THREE.Color('#5fe0a8'), new THREE.Color('#2fb38a'), new THREE.Color('#8ff0d0')];
  const ARMS = 6, TURNS = 4.2;
  for (let i = 0; i < FIREFLIES; i++) {
    let p, c;
    if (i % 10 < 6) { // light garlands spiralling up
      const t = Math.pow(Math.random(), 0.85);
      const arm = i % ARMS;
      const a = t * TURNS * Math.PI * 2 + (arm / ARMS) * Math.PI * 2 + rand(-0.12, 0.12);
      p = conePoint(t, a, rand(0, 0.08));
      p.y += rand(-0.08, 0.08);
      c = warm[(Math.random() * warm.length) | 0];
    } else { // soft jade body of the tree
      const t = 1 - Math.sqrt(Math.random()) * 0.98;
      p = conePoint(t, Math.random() * Math.PI * 2, Math.pow(Math.random(), 2.2));
      c = jade[(Math.random() * jade.length) | 0].clone().multiplyScalar(rand(0.35, 0.8));
    }
    pos.set([p.x, p.y, p.z], i * 3);
    const q = chaosPoint(); chaos.set([q.x, q.y, q.z], i * 3);
    col.set([c.r, c.g, c.b], i * 3);
    seed[i] = Math.random();
  }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  ffGeo.setAttribute('aChaos', new THREE.BufferAttribute(chaos, 3));
  ffGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  ffGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
}
const ffMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
  uniforms: { uTime: { value: 0 }, uMix: { value: 1 }, uSize: { value: 30 * DPR } },
  vertexShader: /* glsl */`
    attribute vec3 aChaos; attribute float aSeed;
    uniform float uTime, uMix, uSize;
    varying vec3 vColor; varying float vTw;
    void main() {
      float m = smoothstep(0.0, 1.0, clamp(uMix * 1.4 - aSeed * 0.4, 0.0, 1.0));
      vec3 p = mix(position, aChaos, m);
      float s = aSeed * 60.0;
      p += vec3(sin(uTime * 0.7 + s), cos(uTime * 0.9 + s * 1.3), sin(uTime * 0.6 + s * 0.7)) * (0.03 + m * 0.45);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vTw = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(uTime * (1.2 + aSeed * 2.8) + s), 2.0);
      vColor = color;
      gl_PointSize = uSize * (0.45 + aSeed * 0.75) * (0.6 + 0.4 * vTw) / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vColor; varying float vTw;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = smoothstep(0.5, 0.0, d); a *= a;
      gl_FragColor = vec4(vColor * vTw * 1.7, a);
    }`,
});
scene.add(new THREE.Points(ffGeo, ffMat));

// ---------- Snow ----------
const SNOW = 1600;
const snowGeo = new THREE.BufferGeometry();
{
  const p = new Float32Array(SNOW * 3), s = new Float32Array(SNOW);
  for (let i = 0; i < SNOW; i++) { p.set([rand(-18, 18), rand(0, 22), rand(-14, 12)], i * 3); s[i] = Math.random(); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
}
const snowMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uTime: { value: 0 }, uSize: { value: 9 * DPR } },
  vertexShader: /* glsl */`
    attribute float aSeed; uniform float uTime, uSize; varying float vA;
    void main() {
      vec3 p = position;
      p.y = mod(p.y - uTime * (0.35 + aSeed * 0.5), 22.0) - 9.0;
      p.x += sin(uTime * 0.5 + aSeed * 30.0) * 0.6;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vA = 0.35 + aSeed * 0.5;
      gl_PointSize = uSize * (0.5 + aSeed) / -mv.z * 3.0;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    varying float vA;
    void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.82, 0.88, 1.0), smoothstep(0.5, 0.1, d) * vA); }`,
});
scene.add(new THREE.Points(snowGeo, snowMat));

// ---------- Glow sprites (canvas gradients) ----------
function glowTexture(inner, outer = 'rgba(0,0,0,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const groundGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture('rgba(255,170,70,0.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
}));
groundGlow.scale.set(13, 2.6, 1);
groundGlow.position.set(0, BASE_Y - 0.2, 0);
scene.add(groundGlow);

// ---------- Star topper ----------
const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: loadTex('assets/star.png'), transparent: true, depthWrite: false }));
star.material.color.setScalar(1.6);
star.scale.setScalar(1.5);
star.position.set(0, BASE_Y + TREE_H + 0.55, 0);
const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture('rgba(255,210,120,0.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
}));
starHalo.scale.setScalar(4);
starHalo.position.copy(star.position);
scene.add(starHalo, star);

// ---------- Lanterns ----------
const lanternTex = [loadTex('assets/lantern-red.png'), loadTex('assets/lantern-gold.png')];
const haloTex = glowTexture('rgba(255,150,60,0.7)');
const lanterns = []; // { sprite, halo, home, chaos, phase, wish?, flight? }
const lanternGroup = new THREE.Group();
scene.add(lanternGroup);

function makeLantern(home, { kind = Math.random() < 0.55 ? 0 : 1, size = rand(0.42, 0.58), wish = null } = {}) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: lanternTex[kind], transparent: true, depthWrite: false }));
  sprite.scale.setScalar(size);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    opacity: wish ? 0.95 : 0.45,
  }));
  halo.scale.setScalar(size * (wish ? 3.4 : 2.2));
  const L = { sprite, halo, home, chaos: chaosPoint(), phase: Math.random() * 100, size, wish, kind };
  sprite.userData.lantern = L;
  sprite.position.copy(home); halo.position.copy(home);
  lanternGroup.add(halo, sprite);
  lanterns.push(L);
  return L;
}

// Decorative lanterns hang along three garlands; wish lanterns fill a separate set of slots.
{
  const N = 84, TURNS = 3.3;
  for (let i = 0; i < N; i++) {
    const g = i % 3, t = 0.05 + (Math.floor(i / 3) / (N / 3)) * 0.86;
    const a = t * TURNS * Math.PI * 2 + (g / 3) * Math.PI * 2 + 1.1;
    const p = conePoint(t, a, -0.04); p.y -= 0.15;
    makeLantern(p);
  }
}
const wishSlots = [];
{
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 160; i++) {
    const t = 0.08 + 0.8 * ((i * 0.618034) % 1);
    wishSlots.push(conePoint(t, i * GOLDEN * 7.0 + 0.4, -0.08));
  }
}

// ---------- Wishes (persisted) ----------
const STORE = 'cay-den-uoc:wishes';
const wishes = JSON.parse(localStorage.getItem(STORE) || '[]');
const countEl = document.getElementById('wish-count');
const updateCount = () => {
  countEl.textContent = wishes.length ? `${wishes.length} chiếc đèn ước đang sáng trên cây` : '';
};
wishes.slice(0, wishSlots.length).forEach((w, i) => makeLantern(wishSlots[i], { kind: w.kind, size: 0.62, wish: w }));
updateCount();

const music = new MusicBox();

function releaseWish(text) {
  if (wishes.length >= wishSlots.length) return false;
  const w = { text, t: Date.now(), kind: Math.random() < 0.6 ? 0 : 1 };
  wishes.push(w);
  localStorage.setItem(STORE, JSON.stringify(wishes));
  const home = wishSlots[wishes.length - 1];
  const L = makeLantern(home, { kind: w.kind, size: 0.62, wish: w });
  // Lift off from the river in front of the viewer, arc out, then settle onto the tree.
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target).setY(0).normalize();
  const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(rand(-3, 3));
  const start = dir.clone().multiplyScalar(7).add(side).setY(BASE_Y - 1.2);
  const ctrl = start.clone().lerp(home, 0.5).add(dir.clone().multiplyScalar(3)); ctrl.y = home.y + 2.5;
  L.flight = { start, ctrl, t0: clock.elapsedTime, dur: 5.2 };
  L.sprite.position.copy(start);
  updateCount();
  return true;
}

// ---------- Post-processing ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.85, 0.55, 0.62);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- Interaction ----------
let scatterTarget = 1, scatter = 1; // starts dispersed; the intro gathers it
const btnScatter = document.getElementById('btn-scatter');
const setScatter = (on) => { scatterTarget = on ? 1 : 0; document.getElementById('card').hidden = true; btnScatter.classList.toggle('on', on); };
btnScatter.addEventListener('click', () => setScatter(scatterTarget < 0.5));
addEventListener('keydown', (e) => {
  if (e.code === 'Space' && document.activeElement !== input) { e.preventDefault(); setScatter(scatterTarget < 0.5); }
});

const btnMusic = document.getElementById('btn-music');
btnMusic.addEventListener('click', () => btnMusic.classList.toggle('on', music.toggle()));

document.getElementById('btn-start').addEventListener('click', () => {
  document.getElementById('intro').classList.add('gone');
  music.start(); btnMusic.classList.add('on');
  setScatter(false);
});

const form = document.getElementById('wish-form'), input = document.getElementById('wish-input');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) { input.focus(); return; }
  if (scatterTarget > 0.5) setScatter(false);
  if (releaseWish(text)) { input.value = ''; music.whoosh(); }
  else input.placeholder = 'Cây đã kín đèn rồi ✨';
});

// Click a wish lantern to read it.
const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
const card = document.getElementById('card'), cardText = document.getElementById('card-text'), cardDate = document.getElementById('card-date');
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(lanterns.filter((l) => l.wish && !l.flight).map((l) => l.sprite))[0];
  if (!hit) { card.hidden = true; return; }
  const w = hit.object.userData.lantern.wish;
  cardText.textContent = `“${w.text}”`;
  cardDate.textContent = new Date(w.t).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
  card.style.left = `${Math.min(Math.max(e.clientX, 140), innerWidth - 140)}px`;
  card.style.top = `${Math.max(e.clientY, 150)}px`;
  card.hidden = false;
  card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
  music.chime(2);
});

// ---------- Resize ----------
function resize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 58 : 45; // keep the whole tree in frame on phones
  camera.updateProjectionMatrix();
  renderer.setSize(w, h); composer.setSize(w, h); bloom.setSize(w, h);
  fitBackground();
}
addEventListener('resize', resize);
resize();

if (location.search.includes('debug')) window.__tree = { lanterns, camera, controls, setScatter };

// ---------- Loop ----------
const clock = new THREE.Clock();
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const tmp = new THREE.Vector3();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  scatter += (scatterTarget - scatter) * (1 - Math.exp(-dt * (scatterTarget > scatter ? 2.2 : 1.1)));
  ffMat.uniforms.uTime.value = t; ffMat.uniforms.uMix.value = scatter;
  snowMat.uniforms.uTime.value = t;

  const formed = 1 - scatter;
  star.material.opacity = starHalo.material.opacity = Math.min(1, formed * 1.3);
  starHalo.scale.setScalar(3.6 + Math.sin(t * 1.6) * 0.35);
  star.material.rotation = Math.sin(t * 0.4) * 0.08;
  groundGlow.material.opacity = 0.35 + formed * 0.65;

  for (const L of lanterns) {
    const flicker = 0.85 + 0.15 * Math.sin(t * 7 + L.phase) * Math.sin(t * 3.1 + L.phase * 2);
    if (L.flight) {
      const k = Math.min(1, (t - L.flight.t0) / L.flight.dur), e = ease(k);
      const { start, ctrl } = L.flight;
      // quadratic bezier + a gentle sway like a lantern caught by the breeze
      tmp.copy(start).multiplyScalar((1 - e) ** 2)
        .addScaledVector(ctrl, 2 * (1 - e) * e).addScaledVector(L.home, e * e);
      tmp.x += Math.sin(t * 2 + L.phase) * 0.25 * (1 - e);
      L.sprite.position.copy(tmp);
      L.sprite.scale.setScalar(L.size * (1.6 - 0.6 * e));
      if (k >= 1) { L.flight = null; music.chime(4); }
    } else {
      tmp.copy(L.home).lerp(L.chaos, scatter);
      tmp.y += Math.sin(t * 1.3 + L.phase) * 0.05;
      L.sprite.position.copy(tmp);
      L.sprite.scale.setScalar(L.size);
    }
    L.sprite.material.rotation = Math.sin(t * 1.1 + L.phase) * 0.07;
    L.sprite.material.color.setScalar(1.15 * flicker + (L.wish ? 0.25 : 0));
    L.halo.position.copy(L.sprite.position);
    L.halo.material.opacity = (L.wish ? 0.9 : 0.4) * flicker;
  }

  controls.update();
  composer.render();
});
