import type { Character } from './rig';
import type { follow } from './camera';
import './walk.css';

export function controls(canvas: HTMLCanvasElement, camera: ReturnType<typeof follow>,
  select: (choice: Character) => void, respawn: () => void, wave: () => void) {
  const hud = document.createElement('div');
  hud.className = 'walk-controls';
  hud.hidden = true;
  hud.innerHTML = `
    <div class="walk-tools">
      <button type="button" data-role="her" aria-pressed="true">Em</button>
      <button type="button" data-role="him" aria-pressed="false">Anh</button>
      <button type="button" data-role="wave" title="Vẫy tay (F)" aria-label="Vẫy tay">
        <svg viewBox="0 0 24 24"><path d="m6 12-2-5a1.4 1.4 0 0 1 2.6-1l3 6-3-8a1.4 1.4 0 0 1 2.6-1l3.1 8-2-7a1.4 1.4 0 0 1 2.7-.8l2.6 8-1-4a1.4 1.4 0 0 1 2.7-.7l2 7C22 21 12 25 7 19l-5-6c-1-2 1-3 2-2l3 3M19 3q3 1 3 5M2 18l3 4"/></svg>
      </button>
      <button type="button" data-role="home">Về gốc cây</button>
    </div>
    <div class="walk-stick" role="group" aria-label="Di chuyển"><span></span></div>
    <button type="button" class="walk-jump" data-role="jump" aria-label="Nhảy">
      <svg viewBox="0 0 24 24"><path d="M4 11l8-8 8 8M12 4v13M6 21h12"/></svg>
    </button>`;
  document.body.append(hud);
  const controller = new AbortController();
  const { signal } = controller;
  const keys = new Set<string>();
  const bound = new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyF','ShiftLeft','ShiftRight',
    'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']);
  const stick = hud.querySelector<HTMLElement>('.walk-stick')!;
  const thumb = stick.querySelector('span')!;
  const pointers = new Map<number,{left:number;top:number}>();
  let hand = -1, horizontal = 0, vertical = 0, jump = false;
  function release() {
    horizontal = vertical = 0;
    hand = -1;
    thumb.style.transform = '';
  }
  function clear() { release(); pointers.clear(); keys.clear(); jump = false; }
  function button(role: string) { return hud.querySelector<HTMLButtonElement>(`[data-role="${role}"]`)!; }
  function choose(choice: Character) {
    for (const role of ['her','him']) button(role).setAttribute('aria-pressed', String(role === choice));
    select(choice);
  }
  button('her').onclick = () => choose('her');
  button('him').onclick = () => choose('him');
  button('home').onclick = () => { clear(); respawn(); };
  button('wave').onclick = wave;
  button('jump').onpointerdown = () => { jump = true; };
  button('jump').onclick = event => { if (!event.detail) jump = true; };
  hud.addEventListener('click',event => {
    if (event.detail) (event.target as Element).closest('button')?.blur();
  });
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
  function move(event: PointerEvent) {
    if (hand !== event.pointerId) return;
    const box = stick.getBoundingClientRect();
    const across = event.clientX - box.left - box.width/2, down = event.clientY - box.top - box.height/2;
    const scale = Math.max(36,Math.hypot(across,down));
    horizontal = across/scale;
    vertical = -down/scale;
    thumb.style.transform = `translate(${horizontal*34}px,${-vertical*34}px)`;
  }
  stick.onpointerdown = event => {
    if (hand !== -1) return;
    hand = event.pointerId;
    stick.setPointerCapture(hand);
    move(event);
  };
  stick.onpointermove = move;
  stick.onlostpointercapture = event => { if (hand === event.pointerId) release(); };
  canvas.addEventListener('pointerdown',event => {
    if (hud.hidden) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,{left:event.clientX,top:event.clientY});
  },{signal});
  canvas.addEventListener('pointermove',event => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    if (pointers.size === 1) camera.orbit(event.clientX-last.left,event.clientY-last.top);
    else for (const [id,other] of pointers) {
      if (id !== event.pointerId) camera.zoom(3*(Math.hypot(last.left-other.left,last.top-other.top)
        - Math.hypot(event.clientX-other.left,event.clientY-other.top)));
    }
    last.left = event.clientX; last.top = event.clientY;
  },{signal});
  canvas.addEventListener('lostpointercapture',event => pointers.delete(event.pointerId),{signal});
  canvas.addEventListener('wheel', event => {
    if (hud.hidden || event.ctrlKey) return;
    event.preventDefault();
    camera.zoom(event.deltaY * (event.deltaMode === 1 ? 16 : 1));
  },{signal,passive:false});
  const key = (code:string, arrow:string) => Number(keys.has(code) || keys.has(arrow));
  return {
    visible(show: boolean) { hud.hidden = !show; clear(); },
    read() {
      const right = horizontal + key('KeyD','ArrowRight') - key('KeyA','ArrowLeft');
      const forward = vertical + key('KeyW','ArrowUp') - key('KeyS','ArrowDown');
      const amount = Math.hypot(right,forward);
      const run = key('ShiftLeft','ShiftRight') || Math.hypot(horizontal,vertical) > .88;
      const speed = amount > .1 ? (run ? 4.35 : 1.88) / Math.max(1,amount) : 0;
      const queued = jump;
      jump = false;
      return { right:right*speed, forward:forward*speed, jump:queued, turn:Number(keys.has('KeyQ'))-Number(keys.has('KeyE')) };
    },
    dispose() { controller.abort(); hud.remove(); },
  };
}
