export function liftControl(bus: EventTarget, signal: AbortSignal) {
  const hud = document.querySelector<HTMLElement>('.walk-controls');
  const jump = hud?.querySelector<HTMLButtonElement>('.walk-jump');
  const stick = hud?.querySelector('.walk-stick i');
  const coarse = matchMedia('(any-pointer: coarse)');
  const ring = document.createElement('div');
  ring.className = 'wardrobe-stamina';
  ring.setAttribute('role','meter');
  ring.setAttribute('aria-label','Sức bay');
  ring.setAttribute('aria-valuemin','0');
  ring.setAttribute('aria-valuemax','100');
  ring.hidden = true;
  function mount() { (coarse.matches && stick ? stick : hud)?.append(ring); }
  mount();
  coarse.addEventListener('change',mount,{signal});
  const label = jump?.getAttribute('aria-label') ?? 'Nhảy';
  const title = jump?.title ?? '';
  let key = false, pointer = -1, inside = false, equipped = false, percent = -1;
  function release() { key = false; pointer = -1; }
  function end(event: PointerEvent) {
    if (pointer === event.pointerId) pointer = -1;
  }
  function describe(enabled: boolean) {
    if (equipped === enabled || !jump) return;
    equipped = enabled;
    jump.setAttribute('aria-label',enabled ? 'Nhảy, giữ để bay lên' : label);
    jump.title = enabled ? 'Nhảy, giữ để bay lên (Space)' : title;
    if (!enabled) release();
  }
  jump?.addEventListener('pointerdown', event => {
    if (equipped && event.button === 0) pointer = event.pointerId;
  },{signal});
  window.addEventListener('pointerup',end,{capture:true,signal});
  window.addEventListener('pointercancel',end,{capture:true,signal});
  jump?.addEventListener('lostpointercapture',end,{signal});
  window.addEventListener('keydown',event => {
    if (!equipped || event.repeat || event.code !== 'Space' || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target instanceof Element && event.target.closest('button, input, textarea, select, [contenteditable=true], dialog')) return;
    key = true;
  },{signal});
  window.addEventListener('keyup',event => { if (event.code === 'Space') key = false; },{capture:true,signal});
  window.addEventListener('blur',release,{signal});
  document.addEventListener('visibilitychange',release,{signal});
  hud?.querySelector('[data-role=home]')?.addEventListener('click',release,{signal});
  bus.addEventListener('world:enter',() => { inside = true; release(); },{signal});
  bus.addEventListener('world:exit',() => { inside = false; release(); },{signal});
  bus.addEventListener('mode:change',() => { inside = false; release(); },{signal});
  signal.addEventListener('abort',() => { describe(false); ring.remove(); },{once:true});
  return {
    get outside() { return !inside; },
    get held() { return key || pointer !== -1; },
    update(enabled: boolean, visible: boolean, energy: number) {
      describe(enabled && !inside);
      const hidden = !equipped || !visible;
      if (ring.hidden !== hidden) ring.hidden = hidden;
      if (hidden) return;
      const level = Math.round(100*energy);
      if (level !== percent) {
        percent = level;
        ring.style.setProperty('--lift',percent+'%');
        ring.setAttribute('aria-valuenow',String(percent));
        ring.classList.toggle('is-low',percent<22);
      }
    },
  };
}
