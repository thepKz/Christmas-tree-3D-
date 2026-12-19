// Snowball fight (user 19/12: "Muốn đánh nhau thì sao?"). Cute, no violence: snowmen pop up around the
// player, lob snowballs back with a visible wind-up, the player throws with auto-aim. First to 10 hits wins,
// three hearts to lose. Everything is pooled: one InstancedMesh for all balls, one Points cloud for puffs,
// the snowman model is loaded only when the first match starts.
import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { loadGLB } from '../core/gltf';
import { isWalkInputBlocked } from '../ui/prompts';
import css from './combat.css?inline';
import { aimAssist, ballistic, MATCH, segmentBlocked } from './rules';

const BALLS = 24, PUFF = 240, GRAVITY = 9.8;

interface Ball { alive: boolean; enemy: boolean; p: THREE.Vector3; v: THREE.Vector3; age: number }
interface Foe { root: THREE.Object3D; hp: number; next: number; windup: number; pop: number; hit: number; alive: boolean }

export async function createCombat(ctx: Ctx): Promise<SceneModule> {
  const object = new THREE.Group();
  object.name = 'combat';

  // Snowballs: one instanced draw for player and enemy balls.
  const ballMat = new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 0.85, emissive: '#26364f', emissiveIntensity: 0.35 });
  const balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 2), ballMat, BALLS);
  balls.frustumCulled = false;
  balls.count = 0;
  object.add(balls);
  const pool: Ball[] = Array.from({ length: BALLS }, () => ({ alive: false, enemy: false, p: new THREE.Vector3(), v: new THREE.Vector3(), age: 0 }));

  // Snow puffs: one Points draw, CPU-simulated (240 points, trivial).
  const puffPos = new Float32Array(PUFF * 3), puffVel = new Float32Array(PUFF * 3), puffLife = new Float32Array(PUFF);
  const puffGeo = new THREE.BufferGeometry();
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
  const puffs = new THREE.Points(puffGeo, new THREE.PointsMaterial({
    color: '#ffffff', size: 0.07, transparent: true, opacity: 0.9, depthWrite: false, map: dot(), alphaTest: 0.05,
  }));
  puffs.frustumCulled = false;
  puffs.visible = false;
  object.add(puffs);
  let puffCursor = 0;

  // HUD
  const root = document.createElement('div');
  root.className = 'sb';
  root.lang = 'vi';
  root.innerHTML = `<style>${css}</style>
    <button class="sb-start" type="button" hidden aria-label="Chơi ném tuyết"><i aria-hidden="true"></i><span>Ném tuyết</span></button>
    <div class="sb-hud" hidden>
      <div class="sb-score" role="status"><b>0</b><small>/ ${MATCH.win}</small></div>
      <div class="sb-hearts" aria-label="Tim còn lại"></div>
      <div class="sb-ammo" aria-label="Tuyết trong tay"></div>
      <button class="sb-exit" type="button" aria-label="Thoát trò ném tuyết">✕</button>
      <button class="sb-throw" type="button" aria-label="Ném (Q)"><i aria-hidden="true"></i><span>Ném</span></button>
      <p class="sb-toast" aria-live="polite"></p>
      <div class="sb-frost" aria-hidden="true"></div>
    </div>
    <dialog class="sb-end"><h2></h2><p></p><div><button class="sb-again" type="button">Chơi lại</button><button class="sb-leave" type="button">Về làng</button></div></dialog>`;
  document.body.append(root);
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const start = $<HTMLButtonElement>('.sb-start'), hud = $<HTMLDivElement>('.sb-hud');
  const scoreEl = $<HTMLElement>('.sb-score b'), heartsEl = $<HTMLElement>('.sb-hearts'), ammoEl = $<HTMLElement>('.sb-ammo');
  const toast = $<HTMLElement>('.sb-toast'), frost = $<HTMLElement>('.sb-frost'), end = $<HTMLDialogElement>('.sb-end');

  let snowman: THREE.Object3D | null | undefined;
  const foes: Foe[] = [];
  let playing = false, score = 0, hearts: number = MATCH.hearts, ammo: number = MATCH.ammo, reload = 0, cooldown = 0, toastUntil = 0, time = 0;

  function render() {
    scoreEl.textContent = String(score);
    heartsEl.innerHTML = Array.from({ length: MATCH.hearts }, (_, i) => `<i class="${i < hearts ? 'on' : ''}"></i>`).join('');
    ammoEl.innerHTML = Array.from({ length: MATCH.ammo }, (_, i) => `<i class="${i < ammo ? 'on' : ''}"></i>`).join('');
  }
  function say(text: string) { toast.textContent = text; toast.classList.add('show'); toastUntil = time + 1.1; }

  async function model() {
    if (snowman !== undefined) return snowman;
    const asset = await loadGLB(`${ctx.base}models/snowman.glb`);
    if (!asset) return (snowman = fallbackSnowman());
    const box = new THREE.Box3().setFromObject(asset.scene);
    const s = 1.15 / Math.max(0.01, box.max.y - box.min.y);
    asset.scene.scale.setScalar(s);
    asset.scene.position.y = -box.min.y * s;
    const wrap = new THREE.Group();
    wrap.add(asset.scene);
    return (snowman = wrap);
  }

  const tmp = new THREE.Vector3(), fwd = new THREE.Vector3(), chest = new THREE.Vector3();
  function playerChest() {
    const p = ctx.player!.position;
    return chest.set(p.x, p.y + 1.2, p.z);
  }

  // A snowman behind Santa's sleigh or a house is no fun: reject spots whose line of sight from the camera
  // crosses a walking collider taller than knee height (sleigh, Santa, houses, tree, stalls).
  function hidden(x: number, _y: number, z: number) {
    const p = ctx.player!.position;
    return segmentBlocked(p.x, p.z, x, z, ctx.world.colliders);
  }

  function placeFoe(f: Foe) {
    const p = ctx.player!.position;
    ctx.camera.getWorldDirection(fwd);
    const base = Math.atan2(fwd.x, fwd.z);
    for (let tries = 0; tries < 32; tries++) {
      // First try in front of the camera; in a cramped spot (Santa's sleigh at spawn) fall back to all around.
      const wide = tries < 10 ? 1.3 : tries < 20 ? 3 : Math.PI * 2;
      const a = base + (Math.random() - 0.5) * wide, d = 4.5 + Math.random() * 4.5;
      const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      const r = ctx.world.resolve(x, z, 0, 0.5);
      if (Math.hypot(r.x - x, r.z - z) > 0.05) continue;
      if (foes.some((o) => o !== f && o.alive && o.root.position.distanceTo(tmp.set(x, o.root.position.y, z)) < 1.6)) continue;
      if (hidden(x, ctx.world.groundHeight(x, z) + 0.7, z)) continue;
      f.root.position.set(x, ctx.world.groundHeight(x, z), z);
      f.root.lookAt(p.x, f.root.position.y, p.z);
      f.hp = 2; f.alive = true; f.pop = 0; f.hit = 0; f.windup = 0;
      f.next = time + 3 + Math.random() * 3;
      f.root.visible = true;
      return;
    }
    f.root.visible = f.alive = false;
    f.next = time + 1;
  }

  async function begin() {
    if (!ctx.player?.active) return;
    start.disabled = true;
    const m = await model();
    start.disabled = false;
    const n = ctx.quality.tier === 0 ? 3 : MATCH.foes;
    while (foes.length < n) {
      const r = m!.clone(true);
      object.add(r);
      foes.push({ root: r, hp: 2, next: 0, windup: 0, pop: 0, hit: 0, alive: false });
    }
    for (const f of foes) f.root.visible = false;
    foes.slice(0, n).forEach(placeFoe);
    score = 0; hearts = MATCH.hearts; ammo = MATCH.ammo; reload = 0; cooldown = 0;
    for (const b of pool) b.alive = false;
    playing = true;
    document.documentElement.dataset.snowball = '1';
    hud.hidden = false; start.hidden = true;
    render();
    say(foes.some((f) => f.alive) ? 'Ném trúng 10 người tuyết nhé!' : 'Ra chỗ rộng, người tuyết sẽ hiện ra!');
    ctx.emit('sound:sfx', { name: 'sparkle' });
  }

  function stop() {
    playing = false;
    delete document.documentElement.dataset.snowball;
    hud.hidden = true;
    for (const f of foes) f.root.visible = f.alive = false;
    for (const b of pool) b.alive = false;
    if (end.open) end.close();
  }

  function finish(won: boolean) {
    playing = false;
    end.querySelector('h2')!.textContent = won ? 'Công Túa thắng rồi!' : 'Hết tim mất rồi';
    end.querySelector('p')!.textContent = won ? `Trúng ${score} lần, người tuyết xin thua.` : `Trúng ${score} lần. Làm thêm ván nữa nhé?`;
    end.showModal();
    ctx.emit('sound:sfx', { name: won ? 'lights-on' : 'page' });
  }

  function spawnBall(from: THREE.Vector3, vel: THREE.Vector3, enemy: boolean) {
    const b = pool.find((x) => !x.alive);
    if (!b) return;
    b.alive = true; b.enemy = enemy; b.age = 0;
    b.p.copy(from); b.v.copy(vel);
  }

  function throwBall() {
    if (!playing || !ctx.player?.active || cooldown > 0) return;
    if (ammo <= 0) { say('Hết tuyết, đợi nặn thêm…'); return; }
    ammo--; cooldown = MATCH.cooldown; reload = MATCH.reload;
    const from = playerChest().clone();
    ctx.camera.getWorldDirection(fwd);
    const targets = foes.filter((f) => f.alive).map((f) => f.root.position);
    const aim = aimAssist(from, fwd, targets, MATCH.assistDeg);
    const target = aim ? tmp.copy(aim).setY(aim.y + 0.75) : tmp.copy(from).addScaledVector(fwd.setY(0).normalize(), 9).setY(from.y - 0.4);
    spawnBall(from, ballistic(from, target, MATCH.throwSpeed, GRAVITY), false);
    render();
    ctx.emit('sound:sfx', { name: 'paper' });
  }

  function burst(at: THREE.Vector3, n: number, spread: number) {
    puffs.visible = true;
    for (let i = 0; i < n; i++) {
      const k = puffCursor = (puffCursor + 1) % PUFF;
      puffPos[k * 3] = at.x; puffPos[k * 3 + 1] = at.y; puffPos[k * 3 + 2] = at.z;
      puffVel[k * 3] = (Math.random() - 0.5) * spread;
      puffVel[k * 3 + 1] = Math.random() * spread * 0.9;
      puffVel[k * 3 + 2] = (Math.random() - 0.5) * spread;
      puffLife[k] = 0.5 + Math.random() * 0.4;
    }
  }

  start.onclick = () => void begin();
  $<HTMLButtonElement>('.sb-throw').onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); throwBall(); };
  $<HTMLButtonElement>('.sb-exit').onclick = stop;
  $<HTMLButtonElement>('.sb-again').onclick = () => { end.close(); void begin(); };
  $<HTMLButtonElement>('.sb-leave').onclick = stop;
  end.oncancel = stop;
  addEventListener('keydown', (e) => {
    if (!playing || e.repeat) return;
    if (e.code === 'KeyQ') { e.preventDefault(); throwBall(); }
  });

  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), probe = new THREE.Vector3();
  function onScreen(p: THREE.Vector3) {
    pv.multiplyMatrices(ctx.camera.projectionMatrix, ctx.camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    return frustum.containsPoint(probe.copy(p).setY(p.y + 0.6));
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  function update(dt: number) {
    time += dt;
    const walking = !!ctx.player?.active;
    start.hidden = playing || !walking || isWalkInputBlocked();
    if (playing && !walking) stop();
    if (toastUntil && time > toastUntil) { toast.classList.remove('show'); toastUntil = 0; }

    if (playing) {
      cooldown = Math.max(0, cooldown - dt);
      if (ammo < MATCH.ammo && (reload -= dt) <= 0) { ammo++; reload = MATCH.reload; render(); }
      const pc = playerChest();
      for (const f of foes) {
        if (!f.root.visible && !f.alive) { if (f.next && time > f.next && foes.indexOf(f) < (ctx.quality.tier === 0 ? 3 : MATCH.foes)) placeFoe(f); continue; }
        // pop-in / hit squash / wind-up wobble
        f.pop = Math.min(1, f.pop + dt * 3.5);
        f.hit = Math.max(0, f.hit - dt * 4);
        const s = easeBack(f.pop) * (1 - 0.18 * f.hit);
        f.root.scale.set(s * (1 + 0.12 * f.hit), s, s * (1 + 0.12 * f.hit));
        const p = ctx.player!.position;
        f.root.rotation.y = Math.atan2(p.x - f.root.position.x, p.z - f.root.position.z);
        if (!f.alive) continue;
        // Only one snowman winds up at a time, and only one the player can see on screen.
        if (!f.windup && time > f.next && !foes.some((o) => o.windup) && onScreen(f.root.position)) f.windup = time + MATCH.windup;
        if (f.windup) {
          f.root.rotation.z = Math.sin((time - f.windup) * 30) * 0.08;
          if (time >= f.windup) {
            f.root.rotation.z = 0;
            f.windup = 0;
            f.next = time + MATCH.foeEvery * (0.7 + Math.random() * 0.6);
            const from = tmp.copy(f.root.position).setY(f.root.position.y + 0.95).clone();
            const lead = pc.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8));
            spawnBall(from, ballistic(from, lead, MATCH.foeSpeed, GRAVITY), true);
          }
        }
      }
    }

    // Balls
    let n = 0;
    for (const b of pool) {
      if (!b.alive) continue;
      b.age += dt;
      b.v.y -= GRAVITY * dt;
      b.p.addScaledVector(b.v, dt);
      let gone = b.age > 4 || b.p.y < ctx.world.groundHeight(b.p.x, b.p.z);
      if (!gone && b.enemy && ctx.player?.active && b.p.distanceTo(playerChest()) < MATCH.playerRadius) {
        gone = true;
        hearts--;
        frost.classList.remove('hit'); void frost.offsetWidth; frost.classList.add('hit');
        say(hearts > 0 ? 'Á, lạnh quá!' : 'Ui…');
        render();
        if (hearts <= 0) finish(false);
      }
      if (!gone && !b.enemy) {
        for (const f of foes) {
          if (!f.alive) continue;
          const c = f.root.position;
          if (Math.hypot(b.p.x - c.x, b.p.z - c.z) < 0.42 && b.p.y > c.y && b.p.y < c.y + 1.25) {
            gone = true;
            f.hit = 1;
            if (--f.hp <= 0) {
              f.alive = false;
              burst(tmp.copy(c).setY(c.y + 0.6), 40, 3.2);
              setTimeout(() => { if (!f.alive) f.root.visible = false; }, 220);
              f.next = time + 1.2;
            }
            score++;
            say(score % 3 === 0 ? 'Trúng liền ba!' : 'Trúng rồi!');
            ctx.emit('sound:sfx', { name: 'sparkle' });
            render();
            if (score >= MATCH.win) finish(true);
            break;
          }
        }
      }
      if (gone) { b.alive = false; burst(b.p, 14, 1.6); continue; }
      m4.compose(b.p, q, one);
      balls.setMatrixAt(n++, m4);
    }
    for (let i = n; i < balls.count; i++) balls.setMatrixAt(i, zero);
    balls.count = n;
    balls.instanceMatrix.needsUpdate = true;

    // Puffs
    if (puffs.visible) {
      let live = 0;
      for (let k = 0; k < PUFF; k++) {
        if (puffLife[k] <= 0) { puffPos[k * 3 + 1] = -999; continue; }
        live++;
        puffLife[k] -= dt;
        puffVel[k * 3 + 1] -= 4 * dt;
        puffPos[k * 3] += puffVel[k * 3] * dt;
        puffPos[k * 3 + 1] += puffVel[k * 3 + 1] * dt;
        puffPos[k * 3 + 2] += puffVel[k * 3 + 2] * dt;
      }
      puffGeo.attributes.position.needsUpdate = true;
      if (!live) puffs.visible = false;
    }
  }

  return { name: 'combat', object, update, dispose() { root.remove(); } };
}

function easeBack(t: number) { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

function dot() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(240,246,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function fallbackSnowman() {
  const g = new THREE.Group();
  const snow = new THREE.MeshStandardMaterial({ color: '#f3f7ff', roughness: 0.9 });
  const coal = new THREE.MeshStandardMaterial({ color: '#1b1b22', roughness: 0.6 });
  const carrot = new THREE.MeshStandardMaterial({ color: '#ff7a2e', roughness: 0.6 });
  const red = new THREE.MeshStandardMaterial({ color: '#b8283b', roughness: 0.8 });
  for (const [r, y] of [[0.36, 0.33], [0.27, 0.8], [0.2, 1.12]] as const) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), snow); m.position.y = y; g.add(m);
  }
  for (const x of [-0.07, 0.07]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), coal); e.position.set(x, 1.17, 0.18); g.add(e); }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 10), carrot); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.12, 0.26); g.add(nose);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 20), red); scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.98; g.add(scarf);
  return g;
}
