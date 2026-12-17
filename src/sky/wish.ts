import type { Ctx } from '../types';

const fallback = [
  'Ước gì mùa đông nào cũng có Em bên Anh.',
  'Mong đôi tay mình luôn tìm thấy nhau.',
  'Năm sau, mình lại cùng ngắm tuyết nhé.',
];

export function wishCard(ctx: Ctx) {
  const wishes = (ctx.config as { wishes?: unknown } | undefined)?.wishes;
  const lines: string[] = [];
  if (Array.isArray(wishes)) {
    for (const wish of wishes) {
      if (typeof wish !== 'string') continue;
      const line = wish.normalize('NFC').trim().split(/[\r\n]/, 1)[0].replace(/[\s\u00b7\u2014]+/gu, ' ').trim();
      if (line && line.length <= 72) lines.push(line);
    }
  }
  let card: HTMLDivElement | undefined;
  let index = 0;
  function clear() {
    card?.remove();
    card = undefined;
  }
  function show() {
    clear();
    const paper = document.createElement('div');
    card = paper;
    paper.setAttribute('role', 'status');
    paper.lang = 'vi';
    paper.style.cssText = `position:fixed;pointer-events:none;z-index:12;left:50%;top:50%;transform:translate(-50%,-50%);
      width:min(24rem,88vw);padding:1.45rem min(3.4rem,12vw);text-align:center;text-wrap:balance;overflow-wrap:anywhere;
      background:#090e23 url("${ctx.base}textures/sky/wish.webp") center/100% 100% no-repeat;
      box-shadow:0 9px 36px #030412ab,0 0 24px #ebc78342;border-radius:5px;
      font:italic 600 clamp(1.27rem,3.8vw,1.6rem)/1.38 var(--serif);color:var(--ivory)`;
    document.body.appendChild(paper);
    const pool = lines.length ? lines : fallback;
    paper.textContent = pool[index++ % pool.length];
    const reveal = paper.animate([
      { opacity: 0 }, { opacity: 1, offset: .07 }, { opacity: 1, offset: .91 }, { opacity: 0 },
    ], { duration: 5600, fill: 'forwards' });
    reveal.onfinish = () => { if (card === paper) clear(); };
    ctx.emit('sound:sfx', { name: 'sparkle' });
  }
  return { clear, show };
}
