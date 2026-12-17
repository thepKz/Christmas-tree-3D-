import type { Ctx, SceneModule } from '../../types';
import { parseVrm, type Mood, type VrmRig } from './index';
import { stage } from './stage';
import './preview.css';

const icons = {
  open: ['Chọn tệp VRM', 'M3 19V5h7l2 3h9v11z M12 17V10m-3 3 3-3 3 3'],
  jump: ['Nhảy', 'M12 18V4m-6 6 6-6 6 6M5 20h14'],
  blink: ['Chớp mắt', 'M2 9q10 12 20 0M6 13l-2 3m8-1v4m6-6 2 3'],
  spin: ['Xoay nhân vật', 'M7 9c-7 2-6 8 5 8s12-6 5-8M9 14l3 3-3 3M12 4v7'],
  portrait: ['Cận mặt', 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M9 10v1m6-1v1m-6 3q3 3 6 0'],
  shot: ['Chụp ảnh', 'M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
  exit: ['Về món quà', 'M5 5l14 14M19 5 5 19'],
};

function button(action: keyof typeof icons) {
  const [name, path] = icons[action];
  return `<button type="button" data-action="${action}" aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
}

export async function createVrmPreview(ctx: Ctx): Promise<SceneModule> {
  const studio = stage(ctx);
  const life = new AbortController();
  const { signal } = life;
  const panel = document.createElement('section');
  panel.className = 'vrm-preview';
  panel.setAttribute('aria-label', 'Phòng thử VRM');
  panel.innerHTML = `<input type="file" accept=".vrm" hidden>
    <div class="vrm-top">${button('open')}<output role="status"></output>${button('exit')}</div>
    <section class="vrm-invite" role="dialog" aria-label="Thử nhân vật">
      <h1>Thử nhân vật</h1><p>Kéo tệp .vrm vào cảnh hoặc chọn từ máy.</p>
      <button type="button" data-action="open">Chọn tệp VRM</button>
      <small>VRM 0.x và 1.0, chỉ đọc trên máy này</small>
    </section>
    <div class="vrm-tools" role="group" aria-label="Diễn xuất" hidden>
      <select aria-label="Chuyển động"><option value="0">Đứng</option><option value="1.6">Đi bộ</option><option value="4.25">Chạy</option></select>
      ${button('jump')}
      <select aria-label="Biểu cảm"><option value="neutral">Tự nhiên</option><option value="happy">Mỉm cười</option><option value="surprised">Ngạc nhiên</option><option value="shy">Ngượng</option></select>
      ${button('blink')}${button('spin')}${button('portrait')}${button('shot')}
    </div>`;
  const input = panel.querySelector('input')!;
  const message = panel.querySelector('output')!;
  const invite = panel.querySelector<HTMLElement>('.vrm-invite')!;
  const tools = panel.querySelector<HTMLElement>('.vrm-tools')!;
  const [speed, mood] = panel.querySelectorAll('select');
  const opener = panel.querySelector<HTMLButtonElement>('.vrm-top button')!;
  opener.hidden = true;
  let rig: VrmRig | undefined, loading: AbortController | undefined;
  let capture = false;
  document.documentElement.dataset.vrm = '';
  document.body.append(panel);

  async function open(file?: File) {
    if (!file) return;
    loading?.abort();
    loading = new AbortController();
    const request = loading.signal;
    if (!/\.vrm$/i.test(file.name)) { message.textContent = 'Hãy chọn tệp .vrm.'; return; }
    message.textContent = 'Đang thử nhân vật…';
    try {
      const next = await parseVrm(await file.arrayBuffer(), /^him\b/i.test(file.name) ? 'him' : 'her', ctx, request);
      if (request.aborted) { next.dispose(); return; }
      rig = next;
      rig.mood = mood.value as Mood;
      studio.mount(rig);
      invite.hidden = true;
      tools.hidden = opener.hidden = false;
      const warning = rig.calls > 5 || rig.triangles > 24998 ? 'Cần giảm tải. ' : '';
      message.textContent = `${warning}VRM ${rig.version} / ${rig.triangles.toLocaleString('vi-VN')} tam giác / ${rig.calls} lượt vẽ`;
      speed.focus({ preventScroll: true });
    } catch {
      if (!request.aborted) message.textContent = 'Không đọc được nhân vật. Hãy xuất lại VRM từ VRoid Studio.';
    }
  }
  input.onchange = () => { void open(input.files?.[0]); input.value = ''; };
  panel.ondragover = event => { event.preventDefault(); panel.classList.add('drag'); };
  panel.ondragleave = event => { if (!panel.contains(event.relatedTarget as Node | null)) panel.classList.remove('drag'); };
  panel.ondrop = event => {
    event.preventDefault();
    panel.classList.remove('drag');
    void open(event.dataTransfer?.files[0]);
  };
  speed.onchange = () => studio.speed(Number(speed.value));
  mood.onchange = () => { if (rig) rig.mood = mood.value as Mood; };
  panel.onclick = event => {
    const control = (event.target as Element).closest('button');
    if (!control) return;
    switch (control.dataset.action) {
      case 'open': input.click(); break;
      case 'jump': studio.jump(); break;
      case 'blink': rig?.blink(); break;
      case 'spin': control.setAttribute('aria-pressed', String(studio.spin())); break;
      case 'portrait': control.setAttribute('aria-pressed', String(studio.portrait())); break;
      case 'shot': capture = true; break;
      case 'exit': {
        const url = new URL(location.href);
        url.searchParams.delete('vrm');
        location.assign(url);
      }
    }
  };
  function screenshot() {
    if (signal.aborted) return;
    const fail = () => { message.textContent = 'Không chụp được ảnh. Hãy thử lại.'; };
    try {
      ctx.canvas.toBlob(blob => {
        if (signal.aborted) return;
        if (!blob) return fail();
        const link = document.createElement('a');
        link.download = 'giang-sinh-vrm.png';
        link.href = URL.createObjectURL(blob);
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      }, 'image/png');
    } catch { fail(); }
  }
  return {
    name: 'character', object: studio.object,
    update(dt) {
      studio.update(dt);
      if (capture) { capture = false; queueMicrotask(screenshot); }
    },
    dispose() {
      life.abort();
      loading?.abort();
      studio.dispose();
      panel.remove();
      delete document.documentElement.dataset.vrm;
    },
  };
}
