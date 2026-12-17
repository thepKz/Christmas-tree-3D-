import { Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, type Group } from 'three';
import type { Ctx } from '../types';
import type { Action, ChatRow, Emote, Partner, Pose, Status } from './sync';
import atlas from './travellers.webp';
import embrace from './hug.webp';

function traveller(object: Group) {
  let ready = false;
  const texture = new TextureLoader().load(atlas, () => { ready = true; });
  texture.colorSpace = SRGBColorSpace;
  texture.repeat.x = 0.25;
  const sprite = new Sprite(new SpriteMaterial({ map: texture, depthWrite: false, alphaTest: 0.02 }));
  sprite.name = 'net:traveller';
  sprite.center.set(0.5, 8 / 512);
  sprite.visible = false;
  object.add(sprite);
  return {
    draw(pose: Partner | null, time: number) {
      sprite.visible = Boolean(ready && pose);
      if (!pose) return;
      const { position, character, anim, emote, opacity } = pose;
      const height = (character === 'him' ? 1.75 : 1.65) * 512 / 496;
      const stride = anim === 'run' ? 13 : anim === 'walk' ? 8 : 0;
      const phase = time * stride;
      texture.offset.x = ((character === 'him' ? 1 : 0) + (emote === 'wave' ? 2 : 0)) / 4;
      sprite.material.opacity = opacity;
      sprite.material.rotation = Math.sin(phase) * 0.024;
      sprite.position.set(position.x, position.y + 0.04 * Math.abs(Math.sin(phase)), position.z);
      sprite.scale.set(height * 0.5, height, 1);
    },
    dispose() { sprite.removeFromParent(); sprite.material.dispose(); texture.dispose(); },
  };
}

const messages: Record<Status, string> = {
  solo: 'Đang chơi một mình', connected: 'Đã kết nối với phòng riêng',
  wrong: 'Khóa phòng không đúng. Bạn vẫn có thể dạo làng một mình.',
  full: 'Phòng đã đủ hai người. Bạn vẫn có thể dạo làng một mình.',
  replaced: 'Bạn đã mở phòng ở thẻ khác. Thẻ này chơi một mình.',
};

export function presence(ctx: Ctx, object: Group, send: (action: Emote) => void) {
  const panel = document.createElement('div');
  panel.className = 'net-presence';
  panel.dataset.tier = String(ctx.quality.tier);
  panel.innerHTML = `<span class="net-dot" role="img"></span>
    <span role="status" class="net-waiting" hidden></span>
    <span role="status" class="net-message"></span>
    <div class="net-emotes" hidden><button type="button">Vẫy tay</button><button type="button">Ôm</button></div>`;
  document.body.append(panel);
  const dot = panel.querySelector<HTMLElement>('.net-dot')!;
  const message = panel.querySelector<HTMLElement>('.net-message')!;
  const buttons = panel.querySelector<HTMLElement>('.net-emotes')!;
  const [wave, hug] = buttons.querySelectorAll('button');
  wave.hidden = Boolean(document.querySelector('button[data-role="wave"]'));
  wave.onclick = () => send('wave');
  hug.onclick = () => send('hug');
  const art = new Image();
  art.alt = 'Một cái ôm cho hai ta';
  art.className = 'net-embrace';
  let timer: number | undefined;
  let fallback: ReturnType<typeof traveller> | undefined;
  let present = false;
  const recipient = ctx.config.herName.normalize('NFC').replace(/[\u00b7\u2014\s]+/gu, ' ').trim() || 'Em';
  const room = panel.querySelector<HTMLElement>('.net-waiting')!;
  let waiting = '';

  function notice(text: string, duration = 6000) {
    clearTimeout(timer);
    message.textContent = text;
    timer = window.setTimeout(() => { message.textContent = ''; art.remove(); }, duration);
  }
  function state(status: Status) {
    waiting = '';
    dot.dataset.state = status;
    dot.title = messages[status];
    dot.setAttribute('aria-label', messages[status]);
    if (status !== 'solo' && status !== 'connected') notice(messages[status], 9000);
  }
  state('solo');
  return {
    state,
    history(rows: ChatRow[]) {
      const log = document.querySelector<HTMLElement>('.qs-history');
      if (!log || !rows.length) return;
      log.replaceChildren(...rows.map(({ character, text }) => {
        const row = document.createElement('p');
        const name = document.createElement('strong'), body = document.createElement('span');
        name.textContent = character === 'her' ? recipient : 'Anh';
        body.textContent = text;
        row.append(name, body);
        return row;
      }));
      log.scrollTop = log.scrollHeight;
    },
    announce(action: Action, self: boolean) {
      if (action === 'hug') {
        art.src = embrace;
        panel.append(art);
        notice('', 2100);
      } else if (!self) {
        notice({ gift: 'Người ấy vừa mở quà', lantern: 'Người ấy vừa thả đèn trời',
          fireworks: 'Cùng ngắm pháo hoa nhé', wave: 'Người ấy đang vẫy tay' }[action], 2600);
      }
    },
    draw(local: Pose | null, remote: Partner | null, time: number) {
      if (!local || remote) {
        waiting = '';
        if (!room.hidden) room.hidden = true;
      } else if (waiting !== local.character) {
        waiting = local.character;
        const partner = local.character === 'her' ? 'Anh' : recipient;
        room.hidden = false;
        room.textContent = dot.dataset.state === 'replaced' ? messages.replaced : `${partner} đang trên đường tới`;
      }
      if (!remote && !present) return;
      present = Boolean(remote);
      const unhandled = ctx.bus.dispatchEvent(new CustomEvent('net:partner', { cancelable: true, detail: remote }));
      if (unhandled && remote) fallback ??= traveller(object);
      fallback?.draw(unhandled ? remote : null, time);
      const distance = local && remote && remote.opacity === 1
        ? Math.hypot(local.position.x - remote.position.x, local.position.y - remote.position.y, local.position.z - remote.position.z)
        : Infinity;
      const hide = distance > (wave.hidden ? 1.2 : 6);
      if (buttons.hidden !== hide) buttons.hidden = hide;
      if (hug.hidden !== (distance > 1.2)) hug.hidden = distance > 1.2;
    },
    dispose() {
      clearTimeout(timer);
      if (present) ctx.bus.dispatchEvent(new CustomEvent('net:partner', { detail: null }));
      fallback?.dispose();
      panel.remove();
    },
  };
}
