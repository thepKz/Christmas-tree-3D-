import { MathUtils, Vector3, type Object3D } from 'three';
import type { Ctx, GiftConfig } from '../types';

const roles = ['her', 'him'] as const;
type Names = Record<typeof roles[number], string>;

export function characterNames(config: Pick<GiftConfig, 'herName'> & { hisName?: string }): Names {
  function clean(value?: string) {
    return typeof value === 'string' ? value.normalize('NFC').replace(/[\s\u00b7\u2014]+/gu, ' ').trim() : '';
  }
  return { her: clean(config.herName) || 'Công Túa', him: clean(config.hisName) || 'Anh' };
}

function labelDialogs(names: Names, hud: HTMLElement, signal: AbortSignal) {
  const selected = () => hud.querySelector('[data-role="him"][aria-pressed="true"]') ? 'him' : 'her';
  const wardrobe = document.querySelector('dialog.wardrobe');
  const observer = new MutationObserver(records => {
    for (const { target, addedNodes } of records) {
      if (target === wardrobe) {
        const title = wardrobe?.querySelector('h2');
        if (title) title.textContent = 'Tủ đồ của ' + names[selected()];
      }
      for (const node of addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        const local = selected();
        const other = local === 'her' ? 'him' : 'her';
        if (node.matches('.qs-speech')) {
          node.dataset.speaker = names[node.closest('.qs-mine') ? local : other];
        } else if (node.matches('.qs-history p')) {
          const author = node.querySelector('strong');
          if (author?.textContent === 'Em') author.textContent = names.her;
          else if (author?.textContent === 'Anh') author.textContent = names.him;
          else if (author?.textContent === 'Bạn đồng hành') author.textContent = names[other] + ' (đồng hành)';
        } else if (node.matches('.wardrobe-scroll > p')) {
          node.textContent = node.textContent.replace('Anh và Em', () => names.him + ' và ' + names.her);
        }
      }
    }
  });
  if (wardrobe) observer.observe(wardrobe, { attributeFilter: ['open'] });
  for (const list of document.querySelectorAll('.qs-history, .qs-stack, .wardrobe-scroll')) {
    observer.observe(list, { childList: true });
  }
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}

export function nameplates({ scene, camera }: Ctx, names: Names, hud: HTMLElement, signal: AbortSignal) {
  labelDialogs(names, hud, signal);
  const shortcut = hud.querySelector('[data-role="letter"]');
  shortcut?.setAttribute('aria-label', 'Thư gửi ' + names.her);
  shortcut?.setAttribute('title', 'Thư gửi ' + names.her);
  const cast = scene.getObjectByName('character');
  const social = document.querySelector('.qs');
  const plates = roles.map(role => {
    const button = hud.querySelector<HTMLButtonElement>('.walk-switch [data-role="' + role + '"]');
    const ribbon = document.createElement('span');
    ribbon.className = 'gs-ribbon';
    ribbon.textContent = names[role];
    if (button) {
      button.setAttribute('aria-label', 'Chơi ' + names[role]);
      button.title = names[role];
      button.append(ribbon);
    }
    const tag = document.createElement('span');
    tag.className = 'gs-nameplate';
    tag.textContent = names[role];
    tag.hidden = true;
    tag.setAttribute('aria-hidden', 'true');
    hud.prepend(tag);
    signal.addEventListener('abort', () => { ribbon.remove(); tag.remove(); }, { once: true });
    const body = cast?.children.find(child => child.name === role);
    let rig: Object3D | undefined, head: Object3D | undefined;
    function anchor() {
      if (!body?.visible || !cast?.visible) return;
      if (rig !== body.children.at(-1)) {
        rig = body.children.at(-1);
        head = rig?.getObjectByName('head');
      }
      return head ?? body;
    }
    return { tag, anchor, body, left: 0, bottom: 0, alpha: 0, radius: 0, width: 96 };
  });
  const point = new Vector3();
  if (typeof ResizeObserver !== 'undefined') {
    const measure = new ResizeObserver(entries => {
      for (const entry of entries) {
        const plate = plates.find(item => item.tag === entry.target);
        if (plate && entry.borderBoxSize?.[0]?.inlineSize) plate.width = entry.borderBoxSize[0].inlineSize;
      }
    });
    for (const plate of plates) measure.observe(plate.tag);
    signal.addEventListener('abort', () => measure.disconnect(), { once: true });
  }
  return () => {
    const focal = camera.projectionMatrix.elements[5] * innerHeight / 2;
    for (const plate of plates) {
      const anchor = plate.anchor();
      plate.alpha = 0;
      if (!anchor || social?.classList.contains('qs-photo')) continue;
      point.setFromMatrixPosition(anchor.matrixWorld);
      if (anchor === plate.body) point.y += 1.55;
      point.applyMatrix4(camera.matrixWorldInverse);
      if (point.z >= -.4) continue;
      const distance = point.length();
      plate.radius = .34 * focal / -point.z;
      point.applyMatrix4(camera.projectionMatrix);
      plate.left = Math.round((1 + point.x) * innerWidth / 2);
      plate.bottom = Math.round((1 - point.y) * innerHeight / 2 - plate.radius - 5);
      if (Math.abs(point.x) < 1 && Math.abs(point.y) < 1) plate.alpha = 1 - MathUtils.smoothstep(distance, 5, 13);
    }
    const [her, him] = plates;
    if (her.alpha && him.alpha) {
      const gap = Math.abs(her.left - him.left);
      const higher = her.bottom < him.bottom ? her : him;
      const lower = higher === him ? her : him;
      if (gap < lower.width / 2 + higher.radius && lower.bottom - higher.bottom < higher.radius * 2 + 32) {
        lower.bottom = higher.bottom;
      }
      if (gap < (her.width + him.width) / 2 + 5) higher.bottom = Math.min(higher.bottom, lower.bottom - 28);
    }
    for (const { tag, alpha, left, bottom, width } of plates) {
      const visible = alpha > .01 && bottom >= 26 && left >= width / 2 && left <= innerWidth - width / 2;
      if (tag.hidden === visible) tag.hidden = !visible;
      if (!visible) continue;
      tag.style.transform = 'translate3d(' + left + 'px,' + bottom + 'px,0) translate(-50%,-100%)';
      tag.style.opacity = alpha.toFixed(2);
    }
  };
}
