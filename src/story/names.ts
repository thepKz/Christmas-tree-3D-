import { Box3, MathUtils, Vector2, Vector3, type Object3D } from 'three';
import { boomLimit } from '../character/physics';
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
  return selected;
}

export function nameSight({ camera, world, bus }: Pick<Ctx, 'camera' | 'world' | 'bus'>, signal: AbortSignal) {
  const eye = new Vector3(), direction = new Vector3();
  const room = new Box3();
  bus.addEventListener('world:enter', () => {
    room.makeEmpty();
    for (const wall of world.colliders) {
      if (wall.kind !== 'box' || !/^col_(front|rear|east|west|wall-?1)$/.test(wall.tag ?? '')) continue;
      room.expandByPoint(direction.set(wall.minX, world.groundHeight(wall.minX, wall.minZ), wall.minZ));
      room.expandByPoint(direction.set(wall.maxX, wall.top, wall.maxZ));
    }
  }, { signal });
  bus.addEventListener('world:exit', () => room.makeEmpty(), { signal });

  return (head: Vector3) => {
    if (!room.isEmpty() && !room.containsPoint(head)) return false;
    eye.setFromMatrixPosition(camera.matrixWorld);
    const distance = direction.subVectors(head, eye).length();
    if (distance < .4 || distance >= 13) return false;
    return boomLimit(world, eye, direction.divideScalar(distance), distance, undefined, 0) >= distance;
  };
}

export function nameplates(ctx: Ctx, names: Names, hud: HTMLElement, signal: AbortSignal) {
  const { scene, camera } = ctx;
  const inSight = nameSight(ctx, signal);
  const selected = labelDialogs(names, hud, signal);
  const shortcut = hud.querySelector('[data-role="letter"]');
  shortcut?.setAttribute('aria-label', 'Thư gửi ' + names.her);
  shortcut?.setAttribute('title', 'Thư gửi ' + names.her);
  const cast = scene.getObjectByName('character');
  const social = document.querySelector('.qs');
  const speech = social?.querySelector<HTMLElement>('.qs-stack:not(.qs-mine)');
  signal.addEventListener('abort', () => speech?.removeAttribute('data-gs-occluded'), { once: true });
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
      if (rig?.visible === false || head?.visible === false) return;
      return head ?? body;
    }
    return { tag, anchor, body, left: 0, bottom: 0, alpha: 0, radius: 0, width: 96 };
  });
  const point = new Vector3();
  const viewport = new Vector2();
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
    const { width: screenWidth, height: screenHeight } = ctx.renderer.getSize(viewport);
    const focal = camera.projectionMatrix.elements[5] * screenHeight / 2;
    const obscured = document.querySelector('dialog[open]') ||
      social?.classList.contains('qs-photo') || social?.classList.contains('qs-dialog');
    for (const plate of plates) {
      const anchor = plate.anchor();
      plate.alpha = 0;
      if (!anchor || obscured) continue;
      point.setFromMatrixPosition(anchor.matrixWorld);
      if (anchor === plate.body) point.y += 1.55;
      if (!inSight(point)) continue;
      point.applyMatrix4(camera.matrixWorldInverse);
      if (point.z >= -.4) continue;
      const distance = point.length();
      plate.radius = .34 * focal / -point.z;
      point.applyMatrix4(camera.projectionMatrix);
      plate.left = Math.round((1 + point.x) * screenWidth / 2);
      plate.bottom = Math.round((1 - point.y) * screenHeight / 2 - plate.radius - 5);
      if (Math.abs(point.x) < 1 && Math.abs(point.y) < 1) plate.alpha = 1 - MathUtils.smoothstep(distance, 5, 13);
    }
    const [her, him] = plates;
    if (speech?.childElementCount) {
      const partner = selected() === 'her' ? him : her;
      speech.toggleAttribute('data-gs-occluded', !partner.alpha);
    }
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
      const visible = alpha > .01 && bottom >= 26 && left >= width / 2 && left <= screenWidth - width / 2;
      if (tag.hidden === visible) tag.hidden = !visible;
      if (!visible) continue;
      tag.style.transform = 'translate3d(' + left + 'px,' + bottom + 'px,0) translate(-50%,-100%)';
      tag.style.opacity = alpha.toFixed(2);
    }
  };
}
