import type { Character } from '../character/rig';

export const options = {
  outfit: { winter:'Đông ấm', snow:'Tuyết Tinh', star:'Đêm Sao', lantern:'Đèn Lồng', wool:'Dạ đêm' },
  wings: { none:'Không cánh', ice:'Băng ngọc', gold:'Lông vũ', silk:'Dải sáng' },
  head: { none:'Không đội', halo:'Hào quang', crown:'Vương miện', muffs:'Bịt tai', rose:'Chấm hồng', glasses:'Kính tròn' },
  scarf: { none:'Khăn gốc', berry:'Đỏ lựu', mist:'Sương lam' },
  dye: { original:'Nguyên bản', blush:'Hồng trà', aqua:'Lam ngọc', lilac:'Tử đinh hương', honey:'Mật ong' },
};
export const dyes = { original:'#ffffff', blush:'#ff92af', aqua:'#7cf6ed', lilac:'#c29afa', honey:'#ffc27d' };
export type Look = { [Slot in keyof typeof options]: keyof typeof options[Slot] };
export const winter: Look = { outfit:'winter', wings:'none', head:'none', scarf:'none', dye:'original' };
const slots = Object.keys(options) as (keyof Look)[];

export function readLook(input: unknown): Look | null {
  if (!input || typeof input !== 'object') return null;
  const look = input as Look;
  for (const key of slots) {
    if (typeof look[key] !== 'string' || !Object.hasOwn(options[key], look[key])) return null;
  }
  const { outfit, wings, head, scarf, dye } = look;
  return { outfit, wings, head, scarf, dye };
}

const prefix = 'giang-sinh:wardrobe:1:';
export function load(who: Character): Look {
  try { return readLook(JSON.parse(localStorage.getItem(prefix+who) ?? 'null')) ?? winter; }
  catch { return winter; }
}

export function save(who: Character, look: Look) {
  try { localStorage.setItem(prefix+who, JSON.stringify(look)); return true; }
  catch { return false; }
}

export function room(bus: EventTarget, signal: AbortSignal, local: () => {character: Character; look: Look},
                     received: (character: Character, look: Look | null) => void) {
  let partner: Character | null = null;
  const publish = () => bus.dispatchEvent(new CustomEvent('net:send', {
    detail: { action:'wardrobe', ...local() },
  }));
  bus.addEventListener('net:partner', event => {
    const incoming = (event as CustomEvent).detail?.character ?? null;
    if (incoming && !partner) publish();
    if (!incoming && partner) received(partner,null);
    partner = incoming;
  }, { signal });
  bus.addEventListener('net:event', event => {
    const packet = (event as CustomEvent).detail;
    if (packet?.action !== 'wardrobe' || packet.self !== false) return;
    if (packet.character !== 'her' && packet.character !== 'him') return;
    const look = readLook(packet.look);
    if (look) received(packet.character,look);
  }, { signal });
  return publish;
}
