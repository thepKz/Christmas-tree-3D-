import { Raycaster, Vector2, Vector3 } from 'three';
import type { Ctx } from '../types';
import { isWalkInputBlocked, promptSource } from '../ui/prompts';
import type { Character } from './rig';
import type { follow } from './camera';
import './walk.css';

const icon = {
  jump: '<svg viewBox="0 0 24 24"><path d="M5 12l7-7 7 7M12 5v11M7 20h10"/></svg>',
  wave: '<svg viewBox="0 0 24 24"><path d="m6 12-2-5a1.4 1.4 0 0 1 2.6-1l3 6-3-8a1.4 1.4 0 0 1 2.6-1l3.1 8-2-7a1.4 1.4 0 0 1 2.7-.8l2.6 8-1-4a1.4 1.4 0 0 1 2.7-.7l2 7C22 21 12 25 7 19l-5-6c-1-2 1-3 2-2l3 3"/></svg>',
  tree: '<svg viewBox="0 0 24 24"><path d="M12 2l3 5h-2l4 6h-3l4 6H6l4-6H7l4-6H9z"/><path d="M12 19v3"/></svg>',
  letter: '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
};

export function stickSpeed(amount: number, sprint: boolean) {
  if (amount <= .12+1e-8) return 0;
  if (amount <= .6) return 1.6 * (amount - .12) / .48;
  return 1.6 + ((sprint ? 6 : 4.2) - 1.6) * (Math.min(1,amount) - .6) / .4;
}

function nearby(ctx: Ctx) {
  const centre = new Vector3(), screen = new Vector3(), pointer = new Vector2(), ray = new Raycaster();
  const photo = document.querySelector<HTMLButtonElement>('.gs-photo');
  let nextScan = 0;
  function bauble() {
    const player = ctx.player;
    if (!player?.active || player.position.lengthSq() > 49) return false;
    let best = 2.4 ** 2;
    let chosen;
    for (const target of ctx.interactive) {
      if (target.parent?.visible !== false || !/^round-\d+$/.test(target.name)) continue;
      target.getWorldPosition(centre);
      const distance = (centre.x-player.position.x)**2 + (centre.z-player.position.z)**2 + (centre.y-player.position.y-1.4)**2;
      if (distance >= best || centre.x*(ctx.camera.position.x-centre.x) + centre.z*(ctx.camera.position.z-centre.z) <= 0) continue;
      centre.project(ctx.camera);
      if (Math.abs(centre.x) > .97 || Math.abs(centre.y) > .95 || Math.abs(centre.z) > 1) continue;
      screen.copy(centre);
      best = distance;
      chosen = target;
    }
    if (!chosen) return false;
    ray.setFromCamera(pointer.set(screen.x,screen.y),ctx.camera);
    return ray.intersectObjects(ctx.interactive,false)[0]?.object === chosen;
  }
  function ring() {
    if (!bauble()) return;
    const rect = ctx.canvas.getBoundingClientRect();
    const point = {clientX:rect.left+(1+screen.x)*rect.width/2,clientY:rect.top+(1-screen.y)*rect.height/2,
      pointerType:'mouse', isPrimary:true, button:0};
    for (const type of ['pointerdown','pointerup']) ctx.canvas.dispatchEvent(new PointerEvent(type,point));
  }
  const hug = () => document.querySelector<HTMLButtonElement>('.qs:not([hidden]) .qs-arc:not([hidden]) [data-action=hug]:enabled');
  const partner = promptSource(ctx.bus,{id:'partner',icon:'heart',key:'E',priority:1,action:() => hug()?.click()});
  const ornament = promptSource(ctx.bus,{id:'bauble',icon:'bauble',key:'E',priority:8,action:ring});
  const memory = promptSource(ctx.bus,{id:'photo',icon:'photo',key:'E',priority:40,action:() => photo?.click()});
  return (active: boolean) => {
    const time = ctx.uniforms.uTime.value;
    if (active && time < nextScan) return;
    nextScan = active ? time + (ctx.quality.tier === 0 ? .15 : .1) : 0;
    memory(active && photo && !photo.hidden ? 'Xem kỷ niệm' : undefined);
    ornament(active && bauble() ? 'Chạm quả châu' : undefined);
    partner(active && hug() ? 'Ôm nhau' : undefined);
  };
}

type Orbit = ReturnType<typeof follow>;
type WalkCamera = Pick<Orbit,'orbit' | 'interrupt' | 'wake' | 'zoom'> & Partial<Pick<Orbit,'ctx' | 'steer' | 'release' | 'endPinch'>>;

export function controls(canvas: HTMLCanvasElement, camera: WalkCamera,
  select: (choice: Character) => void, respawn: () => void, wave: () => void, herName: string) {
  const hud = document.createElement('div');
  hud.className = 'walk-controls';
  hud.hidden = true;
  hud.innerHTML = `
    <div class="walk-top-left">
      <div class="walk-switch" role="group" aria-label="Chọn nhân vật">
        <button type="button" data-role="her" aria-pressed="true"><b>E</b></button>
        <button type="button" data-role="him" aria-pressed="false" aria-label="Chơi Anh"><b>A</b></button>
      </div>
      <button type="button" class="walk-icon" data-role="home" aria-label="Về gốc cây" title="Về gốc cây">${icon.tree}</button>
    </div>
    <div class="walk-top-right">
      <button type="button" class="walk-icon" data-role="letter" aria-label="Đọc thư" title="Đọc thư">${icon.letter}</button>
    </div>
    <div class="walk-zone" aria-hidden="true">
      <div class="walk-stick"><i></i><span></span></div>
    </div>
    <div class="walk-actions">
      <button type="button" class="walk-act walk-sprint" data-role="sprint" aria-pressed="false" aria-label="Chạy nước rút" title="Chạm để bật hoặc tắt, giữ để chạy"></button>
      <button type="button" class="walk-act walk-wave" data-role="wave" aria-label="Vẫy tay" title="Vẫy tay (F)">${icon.wave}</button>
      <button type="button" class="walk-act walk-jump" data-role="jump" aria-label="Nhảy" title="Nhảy (Space)">${icon.jump}</button>
    </div>
    <div class="walk-keys" aria-hidden="true"><kbd>W A S D</kbd> đi <kbd>Shift</kbd> chạy <kbd>Space</kbd> nhảy <kbd>E</kbd> tương tác <kbd>F</kbd> vẫy tay</div>`;
  document.body.append(hud);
  const controller = new AbortController();
  const { signal } = controller;
  const keys = new Set<string>();
  const context = camera.ctx && nearby(camera.ctx);
  const bound = new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyF','ShiftLeft','ShiftRight',
    'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']);
  const zone = hud.querySelector<HTMLElement>('.walk-zone')!;
  const stick = hud.querySelector<HTMLElement>('.walk-stick')!;
  const thumb = stick.querySelector('span')!;
  const RADIUS = 52;
  const sprint = button('sprint');
  let sprintHand = -1, pressedAt = 0, lastTap = -Infinity, latched = false, running = false;
  const pointers = new Map<number,{left:number;top:number}>();
  let hand = -1, horizontal = 0, vertical = 0, jump = false, originX = 0, originY = 0;
  let inputOriginX = 0, inputOriginY = 0;

  function release() {
    horizontal = vertical = 0;
    running = false;
    hand = -1;
    thumb.style.transform = '';
    stick.classList.remove('is-active', 'is-run');
    stick.style.left = stick.style.top = '';
  }
  function sprinting() { return latched || sprintHand !== -1 || keys.has('ShiftLeft') || keys.has('ShiftRight'); }
  function showSprint() {
    if (sprint.ariaPressed !== String(sprinting())) sprint.setAttribute('aria-pressed',String(sprinting()));
    const amount = Math.hypot(horizontal,vertical);
    running = amount > (running ? .56 : .6);
    stick.classList.toggle('is-run',running);
  }
  function clear() {
    release(); pointers.clear(); keys.clear(); jump = latched = false; sprintHand = -1;
    lastTap = -Infinity;
    showSprint();
    camera.release?.();
  }
  function button(role: string) { return hud.querySelector<HTMLButtonElement>(`[data-role="${role}"]`)!; }
  function choose(choice: Character) {
    for (const role of ['her','him']) button(role).setAttribute('aria-pressed', String(role === choice));
    select(choice);
  }
  button('her').setAttribute('aria-label', `Chơi ${herName.normalize('NFC').replace(/[\u00b7\u2014\s]+/gu, ' ').trim() || 'Em'}`);
  button('her').onclick = () => choose('her');
  button('him').onclick = () => choose('him');
  button('home').onclick = () => { clear(); respawn(); };
  button('letter').onclick = () => document.querySelector<HTMLButtonElement>('.gs-explore .gs-read, [data-open-letter]')?.click();
  button('wave').onclick = wave;
  sprint.onpointerdown = event => {
    if (sprintHand !== -1 || event.button !== 0) return;
    sprintHand = event.pointerId;
    pressedAt = event.timeStamp;
    try { sprint.setPointerCapture(sprintHand); } catch {}
    showSprint();
  };
  sprint.onpointerup = sprint.onpointercancel = sprint.onlostpointercapture = event => {
    if (sprintHand !== event.pointerId) return;
    const tap = event.type === 'pointerup' && event.timeStamp - pressedAt < 240;
    const twice = tap && pressedAt - lastTap < 280;
    latched = tap && (twice || !latched);
    lastTap = tap && !twice ? event.timeStamp : -Infinity;
    sprintHand = -1;
    showSprint();
  };
  sprint.onclick = event => { if (!event.detail) { latched = !latched; showSprint(); } };
  button('jump').onpointerdown = event => { if (event.button === 0) jump = true; };
  button('jump').onclick = event => { if (!event.detail) jump = true; };
  hud.addEventListener('click',event => {
    if (event.detail) (event.target as Element).closest('button')?.blur();
  });
  hud.addEventListener('contextmenu', event => event.preventDefault(), {signal});

  const wake = () => { if (!hud.hidden) camera.wake(); };
  document.addEventListener('pointerdown',wake,{capture:true,signal});
  document.addEventListener('keydown',wake,{capture:true,signal});
  window.addEventListener('keydown',event => {
    if (hud.hidden || event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable],dialog,[role=textbox]')) return;
    if (event.code === 'KeyE' && !isWalkInputBlocked()) {
      const action = document.querySelector<HTMLButtonElement>('.winter-prompt:not([hidden]):enabled') ??
        document.querySelector<HTMLButtonElement>('.qs:not([hidden]) .qs-together:not([hidden])');
      if (action) {
        event.preventDefault();
        if (!event.repeat) action.click();
      }
      return;
    }
    if (!bound.has(event.code) || isWalkInputBlocked()) return;
    if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    keys.add(event.code);
    if (event.code.startsWith('Shift')) showSprint();
    if (!event.repeat && event.code === 'Space') jump = true;
    if (!event.repeat && event.code === 'KeyF') wave();
  },{signal});
  window.addEventListener('keyup',event => {
    if (keys.delete(event.code) && event.code.startsWith('Shift')) showSprint();
  },{signal});
  window.addEventListener('blur',clear,{signal});
  document.addEventListener('visibilitychange',clear,{signal});

  // Floating joystick: the base appears where the thumb lands inside the left zone.
  function move(event: PointerEvent) {
    if (hand !== event.pointerId) return;
    const across = event.clientX - inputOriginX, down = event.clientY - inputOriginY;
    const length = Math.hypot(across, down), clamped = Math.min(length, RADIUS);
    const nx = length ? across / length : 0, ny = length ? down / length : 0;
    horizontal = nx * clamped / RADIUS;
    vertical = -ny * clamped / RADIUS;
    thumb.style.transform = `translate(${nx * clamped}px,${ny * clamped}px)`;
    showSprint();
  }
  zone.addEventListener('pointerdown', event => {
    if (hand !== -1 || event.button > 0 || isWalkInputBlocked()) return;
    event.preventDefault();
    camera.interrupt();
    hand = event.pointerId;
    try { zone.setPointerCapture(hand); } catch { /* synthetic or already-released pointer: still usable */ }
    const box = zone.getBoundingClientRect();
    const pad = 66;
    const right = box.right ?? box.left + box.width, bottom = box.bottom ?? box.top + box.height;
    const zoneWidth = box.width ?? right-box.left, zoneHeight = box.height ?? bottom-box.top;
    const maxX = Math.min(right-pad,box.left+Math.max(pad,zoneWidth*.72));
    const minY = Math.max(box.top+pad,bottom-Math.min(190,Math.max(120,zoneHeight*.72)));
    originX = Math.min(Math.max(event.clientX,box.left+pad),maxX);
    originY = Math.min(Math.max(event.clientY,minY),bottom-pad);
    inputOriginX = camera.steer ? event.clientX : originX;
    inputOriginY = camera.steer ? event.clientY : originY;
    stick.style.left = `${originX-box.left}px`;
    stick.style.top = `${originY-box.top}px`;
    stick.classList.add('is-active');
    if (camera.steer) {
      horizontal = vertical = 0;
      thumb.style.transform = '';
      showSprint();
    } else move(event);
  }, {signal});
  zone.addEventListener('pointermove', move, {signal});
  zone.addEventListener('pointerup', event => { if (hand === event.pointerId) release(); }, {signal});
  zone.addEventListener('pointercancel', event => { if (hand === event.pointerId) release(); }, {signal});
  zone.addEventListener('lostpointercapture', event => { if (hand === event.pointerId) release(); }, {signal});

  // Camera: drag anywhere outside the HUD (right half on touch), pinch to zoom.
  canvas.addEventListener('pointerdown',event => {
    if (hud.hidden || event.button !== 0 || pointers.size >= 2 || isWalkInputBlocked()) return;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    camera.orbit(0,0);
    pointers.set(event.pointerId,{left:event.clientX,top:event.clientY});
  },{signal});
  canvas.addEventListener('pointermove',event => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    if (pointers.size === 1) camera.orbit(event.clientX-last.left,event.clientY-last.top);
    else for (const [id,other] of pointers) {
      if (id === event.pointerId) continue;
      const before = Math.max(18,Math.hypot(last.left-other.left,last.top-other.top));
      const after = Math.max(18,Math.hypot(event.clientX-other.left,event.clientY-other.top));
      camera.zoom(420*Math.log(before/after));
    }
    last.left = event.clientX; last.top = event.clientY;
  },{signal});
  const releaseCamera = (event: PointerEvent) => {
    if (pointers.delete(event.pointerId)) camera.endPinch?.();
  };
  canvas.addEventListener('pointerup',releaseCamera,{signal});
  canvas.addEventListener('pointercancel',releaseCamera,{signal});
  canvas.addEventListener('lostpointercapture',releaseCamera,{signal});
  canvas.addEventListener('wheel', event => {
    if (hud.hidden || event.ctrlKey) return;
    event.preventDefault();
    camera.zoom(event.deltaY * (event.deltaMode === 1 ? 16 : 1));
  },{signal,passive:false});

  const key = (code:string, arrow:string) => Number(keys.has(code) || keys.has(arrow));
  return {
    visible(show: boolean) {
      hud.hidden = !show;
      if (show) document.documentElement.dataset.walking = '1';
      else delete document.documentElement.dataset.walking;
      clear();
      if (!show) context?.(false);
    },
    read() {
      context?.(true);
      if ((hand !== -1 || pointers.size || keys.size || sprinting() || jump) && isWalkInputBlocked()) clear();
      if (pointers.size) camera.orbit(0,0);
      else if (hand !== -1 || keys.size) camera.interrupt();
      const right = horizontal + key('KeyD','ArrowRight') - key('KeyA','ArrowLeft');
      const forward = vertical + key('KeyW','ArrowUp') - key('KeyS','ArrowDown');
      const amount = Math.hypot(right,forward);
      const pace = !amount ? 0 : hand !== -1 ? stickSpeed(amount,sprinting()) : sprinting() ? 6 : 1.6;
      const speed = pace / (amount || 1);
      const queued = jump;
      jump = false;
      const rotate = keys.has('KeyQ');
      return camera.steer?.(right*speed,forward*speed,queued,rotate) ??
        {right:right*speed,forward:forward*speed,jump:queued,turn:Number(rotate)};
    },
    dispose() { context?.(false); controller.abort(); hud.remove(); delete document.documentElement.dataset.walking; },
  };
}
