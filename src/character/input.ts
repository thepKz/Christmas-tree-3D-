import type { Character } from './rig';
import type { follow } from './camera';
import './walk.css';

// Walk-mode HUD, laid out like landscape mobile action games:
//  - left half: floating joystick that appears under the thumb (no label); pushing to the rim = run (ring turns gold)
//  - right half: drag to orbit the camera, pinch to zoom
//  - bottom-right: icon-only action arc (big jump, smaller wave)
//  - top-left: character switch + back to the tree; top-right (left of the mute button): letter shortcut
// Zones never overlap; the story dock is hidden while walking (html[data-walking]).
const icon = {
  jump: '<svg viewBox="0 0 24 24"><path d="M5 12l7-7 7 7M12 5v11M7 20h10"/></svg>',
  wave: '<svg viewBox="0 0 24 24"><path d="m6 12-2-5a1.4 1.4 0 0 1 2.6-1l3 6-3-8a1.4 1.4 0 0 1 2.6-1l3.1 8-2-7a1.4 1.4 0 0 1 2.7-.8l2.6 8-1-4a1.4 1.4 0 0 1 2.7-.7l2 7C22 21 12 25 7 19l-5-6c-1-2 1-3 2-2l3 3"/></svg>',
  tree: '<svg viewBox="0 0 24 24"><path d="M12 2l3 5h-2l4 6h-3l4 6H6l4-6H7l4-6H9z"/><path d="M12 19v3"/></svg>',
  letter: '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
};

export function controls(canvas: HTMLCanvasElement, camera: ReturnType<typeof follow>,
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
      <button type="button" class="walk-act walk-wave" data-role="wave" aria-label="Vẫy tay" title="Vẫy tay (F)">${icon.wave}</button>
      <button type="button" class="walk-act walk-jump" data-role="jump" aria-label="Nhảy" title="Nhảy (Space)">${icon.jump}</button>
    </div>
    <div class="walk-keys" aria-hidden="true"><kbd>W A S D</kbd> đi <kbd>Shift</kbd> chạy <kbd>Space</kbd> nhảy <kbd>F</kbd> vẫy tay</div>`;
  document.body.append(hud);
  const controller = new AbortController();
  const { signal } = controller;
  const keys = new Set<string>();
  const bound = new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyF','ShiftLeft','ShiftRight',
    'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']);
  const zone = hud.querySelector<HTMLElement>('.walk-zone')!;
  const stick = hud.querySelector<HTMLElement>('.walk-stick')!;
  const thumb = stick.querySelector('span')!;
  const RADIUS = 52; // px the knob can travel; rim (> 0.85) = run
  const pointers = new Map<number,{left:number;top:number}>();
  let hand = -1, horizontal = 0, vertical = 0, jump = false, originX = 0, originY = 0;

  function release() {
    horizontal = vertical = 0;
    hand = -1;
    thumb.style.transform = '';
    stick.classList.remove('is-active', 'is-run');
    stick.style.left = stick.style.top = '';
  }
  function clear() { release(); pointers.clear(); keys.clear(); jump = false; }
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
  button('jump').onpointerdown = () => { jump = true; };
  button('jump').onclick = event => { if (!event.detail) jump = true; };
  hud.addEventListener('click',event => {
    if (event.detail) (event.target as Element).closest('button')?.blur();
  });
  hud.addEventListener('contextmenu', event => event.preventDefault(), {signal});

  const wake = () => { if (!hud.hidden) camera.wake(); };
  document.addEventListener('pointerdown',wake,{capture:true,signal});
  document.addEventListener('keydown',wake,{capture:true,signal});
  window.addEventListener('keydown',event => {
    if (hud.hidden || !bound.has(event.code) || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable=true]')) return;
    if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    keys.add(event.code);
    if (!event.repeat && event.code === 'Space') jump = true;
    if (!event.repeat && event.code === 'KeyF') wave();
  },{signal});
  window.addEventListener('keyup',event => keys.delete(event.code),{signal});
  window.addEventListener('blur',clear,{signal});
  document.addEventListener('visibilitychange',clear,{signal});

  // Floating joystick: the base appears where the thumb lands inside the left zone.
  function move(event: PointerEvent) {
    if (hand !== event.pointerId) return;
    const across = event.clientX - originX, down = event.clientY - originY;
    const length = Math.hypot(across, down), clamped = Math.min(length, RADIUS);
    const nx = length ? across / length : 0, ny = length ? down / length : 0;
    horizontal = nx * clamped / RADIUS;
    vertical = -ny * clamped / RADIUS;
    thumb.style.transform = `translate(${nx * clamped}px,${ny * clamped}px)`;
    stick.classList.toggle('is-run', Math.hypot(horizontal, vertical) > .85);
  }
  zone.addEventListener('pointerdown', event => {
    if (hand !== -1) return;
    event.preventDefault();
    camera.interrupt();
    hand = event.pointerId;
    try { zone.setPointerCapture(hand); } catch { /* synthetic or already-released pointer: still usable */ }
    const box = zone.getBoundingClientRect();
    // keep the whole ring on screen
    originX = Math.min(Math.max(event.clientX, box.left + RADIUS + 14), box.right - RADIUS - 14);
    originY = Math.min(Math.max(event.clientY, box.top + RADIUS + 14), box.bottom - RADIUS - 14);
    stick.style.left = `${originX - box.left}px`;
    stick.style.top = `${originY - box.top}px`;
    stick.classList.add('is-active');
    move(event);
  }, {signal});
  zone.addEventListener('pointermove', move, {signal});
  zone.addEventListener('pointerup', event => { if (hand === event.pointerId) release(); }, {signal});
  zone.addEventListener('pointercancel', event => { if (hand === event.pointerId) release(); }, {signal});
  zone.addEventListener('lostpointercapture', event => { if (hand === event.pointerId) release(); }, {signal});

  // Camera: drag anywhere outside the HUD (right half on touch), pinch to zoom.
  canvas.addEventListener('pointerdown',event => {
    if (hud.hidden) return;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    camera.interrupt();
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
      camera.zoom(1450*Math.log(after/before));
    }
    last.left = event.clientX; last.top = event.clientY;
  },{signal});
  const releaseCamera = (event: PointerEvent) => pointers.delete(event.pointerId);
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
    },
    read() {
      if (hand !== -1 || pointers.size || keys.size) camera.interrupt();
      const right = horizontal + key('KeyD','ArrowRight') - key('KeyA','ArrowLeft');
      const forward = vertical + key('KeyW','ArrowUp') - key('KeyS','ArrowDown');
      const amount = Math.hypot(right,forward);
      const run = key('ShiftLeft','ShiftRight') || Math.hypot(horizontal,vertical) > .85;
      const speed = amount > .1 ? (run ? 4.35 : 1.88) / Math.max(1,amount) : 0;
      const queued = jump;
      jump = false;
      return { right:right*speed, forward:forward*speed, jump:queued, turn:Number(keys.has('KeyQ'))-Number(keys.has('KeyE')) };
    },
    dispose() { controller.abort(); hud.remove(); delete document.documentElement.dataset.walking; },
  };
}
