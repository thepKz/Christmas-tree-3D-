import { giftGrant, invitation } from './sync';

const base = new URL(import.meta.env.BASE_URL, document.baseURI);
if (import.meta.env.PROD && location.protocol === 'https:') {
  try {
    const grant = await giftGrant(invitation(new URL(location.href)));
    document.cookie = `ct_gift=${grant}; Path=${base.pathname}gift/; Secure; SameSite=Strict${grant ? '' : '; Max-Age=0'}`;
  } catch {}
}
if (document.getElementById('plaza-pack')) {
  const config = document.createElement('link');
  config.rel = 'preload';
  config.as = 'fetch';
  config.crossOrigin = 'anonymous';
  config.href = new URL('gift/config.json', base).href;
  document.head.append(config);
}
