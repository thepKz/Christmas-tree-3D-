import type { Ctx } from '../types';
import type { visitFor, Moment } from './visit';
import { itinerary, journey, observeActions } from './journey';
import { footprints } from './footprints';
import './guide.css';

const captions: Record<Moment, [string, string]> = {
  letter: ['Lá thư dưới cây', 'Đọc thư'],
  santa: ['Gặp ông già Noel', 'Theo dấu chân vàng'],
  outfit: ['Thử áo mới', 'Mở tủ đồ'],
  attic: ['Gác mái dưới trăng', 'Theo dấu chân vàng'],
  memory: ['Kỷ niệm của đôi mình', 'Mở album'],
  dance: ['Khiêu vũ dưới cây', 'Cùng nhau'],
  finale: ['Điều ước cuối đêm', 'Ngắm trời sao'],
};
const constellation = [[18, 30], [59, 14], [102, 34], [141, 22], [179, 32], [222, 13]];

export function guide(ctx: Ctx, root: HTMLElement, visit: ReturnType<typeof visitFor>, signal: AbortSignal, end: () => void) {
  const shell = document.createElement('div');
  shell.className = 'gs-guide';
  shell.lang = 'vi';
  shell.innerHTML =
    '<button class="gs-guide-toggle" aria-controls="gs-map"><span aria-hidden="true">✧</span> ' +
    '<b class="gs-goal">Hành trình</b><small class="gs-goal-step"></small></button>' +
    '<section id="gs-map" aria-label="Hành trình đêm Noel" hidden>' +
    '<svg aria-hidden="true" viewBox="0 0 240 48" fill="none">' +
    '<polyline points="' + constellation.join(' ') + '" stroke="#e9ce9e" stroke-dasharray="2 3"/>' +
    constellation.map(([east, south], index) => {
      const previous = constellation[index - 1];
      return '<g transform="translate(' + east + ' ' + south + ')">' +
        (previous ? '<path stroke="currentColor" d="M0 0L' + (previous[0] - east) + ' ' + (previous[1] - south) + '"/>' : '') +
        '<circle r="11" stroke="currentColor"/><path fill="currentColor" d="M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10"/></g>';
    }).join('') + '</svg><h2></h2><div><button class="gs-route"></button>' +
    '<button class="gs-hide" aria-label="Ẩn hướng dẫn">Ẩn</button></div></section>';
  root.append(shell);
  const map = shell.querySelector<HTMLElement>('#gs-map')!;
  const toggle = shell.querySelector<HTMLButtonElement>('.gs-guide-toggle')!;
  const hide = shell.querySelector<HTMLButtonElement>('.gs-hide')!;
  const route = shell.querySelector<HTMLButtonElement>('.gs-route')!;
  const title = shell.querySelector('h2')!;
  const goal = shell.querySelector('.gs-goal')!;
  const step = shell.querySelector('.gs-goal-step')!;
  const nodes = shell.querySelectorAll('g');
  const tracks = footprints(ctx, root, signal);
  const trail = journey(ctx, visit, signal, redraw);
  const compact = matchMedia('(max-height: 430px), (max-width: 960px) and (any-pointer: coarse)');
  const menu = () => document.querySelector<HTMLButtonElement>('.winter-menu');
  // phones fold the journey button into the round menu: keep the current goal on screen anyway
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'gs-objective';
  chip.hidden = true;
  chip.innerHTML = '<span aria-hidden="true">✧</span><b></b><small></small>';
  root.append(chip);
  const status = document.createElement('div');
  status.className = 'gs-whisper';
  status.setAttribute('role', 'status');
  root.append(status);
  let timer: number | undefined;
  let current: Moment | null = null;
  let expanded = false;
  let registered = false;
  let announce = false;

  function whisper(text: string) {
    clearTimeout(timer);
    status.textContent = text;
    timer = window.setTimeout(() => { status.textContent = ''; }, 3600);
  }
  function sync() {
    const radial = compact.matches && !!menu() && !registered;
    shell.toggleAttribute('data-radial', radial);
    const open = radial ? document.documentElement.hasAttribute('data-winter-open') : expanded;
    map.hidden = !open || !!visit.state.hideGuide;
    toggle.hidden = registered || (radial && (!open || !map.hidden));
    toggle.setAttribute('aria-expanded', String(!map.hidden));
    toggle.ariaLabel = map.hidden ? 'Hiện hành trình' : 'Thu gọn hành trình';
  }
  function redraw() {
    const { index, lit, next } = itinerary(visit.state.moments, !!ctx.config.memories.length);
    const [heading, action] = next ? captions[next] : ['Trọn một đêm Noel', 'Ngắm lại trời sao'];
    title.textContent = heading;
    title.ariaLabel = next ? 'Chặng ' + (index + 1) + ' trên 6: ' + heading : heading;
    route.textContent = action;
    // the current goal stays on the button itself, so the next step is always on screen
    goal.textContent = heading;
    step.textContent = next ? (index + 1) + '/6 · ' + action : '';
    chip.querySelector('b')!.textContent = heading;
    chip.querySelector('small')!.textContent = step.textContent;
    chip.ariaLabel = 'Việc tiếp theo: ' + heading + (next ? ', ' + action : '');
    map.dataset.next = next ?? 'complete';
    nodes.forEach((node, position) => {
      node.classList.toggle('lit', lit[position]);
      node.classList.toggle('next', position === index);
    });
    if (current !== next) announce = true;
    current = next;
    sync();
  }
  function close() {
    expanded = false;
    if (document.documentElement.hasAttribute('data-winter-open')) menu()?.click();
    sync();
  }
  toggle.onclick = () => {
    expanded = map.hidden;
    if (visit.state.hideGuide) visit.save({ hideGuide: false });
    if (shell.hasAttribute('data-radial') && !document.documentElement.hasAttribute('data-winter-open')) {
      expanded = false;
      menu()?.click();
    }
    sync();
    if (!map.hidden) route.focus({ preventScroll: true });
  };
  hide.onclick = () => {
    visit.save({ hideGuide: true });
    whisper('');
    close();
    (toggle.hidden ? menu() : toggle)?.focus({ preventScroll: true });
  };
  route.onclick = () => {
    close();
    const click = (selector: string) => {
      const button = document.querySelector<HTMLButtonElement>(selector);
      if (!button || button.hidden || button.disabled) return false;
      button.click();
      return true;
    };
    switch (current) {
      case 'letter': click('.gs-read'); break;
      case 'outfit': if (!click('.wardrobe-trigger')) whisper('Tủ đồ chưa sẵn sàng'); break;
      case 'memory': if (!click('.memories-enter')) whisper('Chọn khung ảnh trên cây'); break;
      case 'dance':
        if (trail.indoors || !ctx.player || Math.hypot(ctx.player.position.x, ctx.player.position.z) > 8)
          whisper('Về bên cây thông để khiêu vũ');
        else if (!click('.qs-together')) whisper('Đến gần nhau để khiêu vũ');
        break;
      case 'santa': case 'attic': whisper(trail.indoors ? 'Trở ra quảng trường' : title.textContent!); break;
      default: end();
    }
  };
  chip.onclick = () => route.click();
  function ready() {
    observeActions(trail, signal);
    registered = !ctx.bus.dispatchEvent(new CustomEvent('menu:register', { cancelable: true,
      detail: { id: 'journey', label: 'Hành trình', action: () => toggle.click() },
    }));
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributeFilter: ['data-winter-open'] });
    compact.addEventListener('change', close, { signal });
    document.addEventListener('pointerdown', event => {
      if (expanded && !shell.contains(event.target as Node)) close();
    }, { signal, capture: true });
    signal.addEventListener('abort', () => { clearTimeout(timer); observer.disconnect(); }, { once: true });
    redraw();
  }
  function dismiss() {
    if (!expanded) return false;
    close();
    toggle.focus({ preventScroll: true });
    return true;
  }
  function update() {
    const enabled = !visit.state.hideGuide && !!current;
    if (announce && enabled) {
      announce = false;
      whisper(title.textContent!);
    }
    tracks(enabled && !trail.indoors ? current : null);
    const show = enabled && toggle.hidden && !!ctx.player?.active && map.hidden;
    if (chip.hidden === show) chip.hidden = !show;
  }
  return { ready, update, close, dismiss };
}
