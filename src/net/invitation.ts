import { plazaLink, preloadFetch } from '../render/plazaLink.ts';
import { giftGrant, invitation } from './sync.ts';

export const base = globalThis.document?.baseURI && import.meta.env?.BASE_URL
  ? new URL(import.meta.env.BASE_URL, document.baseURI) : undefined;
if (base && import.meta.env.PROD && globalThis.location?.protocol === 'https:') {
  try {
    const grant = await giftGrant(invitation(new URL(location.href)));
    document.cookie = `ct_gift=${grant}; Path=${base.pathname}gift/; Secure; SameSite=Strict${grant ? '' : '; Max-Age=0'}`;
  } catch {}
}
if (base && plazaLink()) preloadFetch(new URL('gift/config.json', base).href);
