import type { GiftConfig } from '../types';
import { mountStory } from '../story/view.ts';
import { giftGrant, invitation } from './sync.ts';

export const base = globalThis.document?.baseURI && import.meta.env?.BASE_URL
  ? new URL(import.meta.env.BASE_URL, document.baseURI) : undefined;
if (base && import.meta.env.PROD && globalThis.location?.protocol === 'https:') {
  try {
    const grant = await giftGrant(invitation(new URL(location.href)));
    document.cookie = `ct_gift=${grant}; Path=${base.pathname}gift/; Secure; SameSite=Strict${grant ? '' : '; Max-Age=0'}`;
  } catch {}
}

let letterRequest: Promise<GiftConfig | undefined> | undefined;

async function fetchLetter() {
  for (const delay of [0, 600, 1200]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    try {
      const response = await fetch(new URL('gift/config.json', base), {
        priority: 'high', cache: delay ? 'reload' : 'default', signal: AbortSignal.timeout(9000),
      });
      if (response.status === 401 || response.status === 403) break;
      if (!response.ok) continue;
      const config: GiftConfig = await response.json();
      if (Array.isArray(config.letter) && config.letter.length && config.letter.every(line => typeof line === 'string') &&
          typeof config.fromName === 'string' && (config.passcode === undefined || typeof config.passcode === 'string')) {
        return config;
      }
    } catch {}
  }
  letterRequest = undefined;
}

export function loadLetter() {
  return letterRequest ??= fetchLetter();
}

function prepareInvitation() {
  if (!base || !document.querySelector?.('#ui')) return;
  const view = mountStory();
  void loadLetter().then(config => { if (config) view.address(config); });
  return view;
}

let invitationView = prepareInvitation();
export function takeInvitation() {
  const view = invitationView ?? mountStory();
  invitationView = undefined;
  return view;
}
