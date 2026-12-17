const panels = [
  '.qs:not([hidden]) :is(.qs-log,.qs-menu):not([hidden]) header button',
  '.qs:not([hidden]) .qs-wheel:not([hidden]) button:last-child',
  '.qs:not([hidden]) .qs-frame:not([hidden]) button',
  '.qs:not([hidden]) .qs-detail:not([hidden]) > button:last-child',
  '.gs-letter:not([inert]) .gs-close',
  '[data-winter-open] .winter-menu',
  '.qs:not([hidden]) .qs-together[aria-expanded=true]',
  '.gs-guide:not([data-radial]) .gs-guide-toggle[aria-expanded=true]:not([hidden])',
];

function topPanel() {
  const dialog = document.activeElement?.closest<HTMLDialogElement>('dialog[open]') ??
    Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).at(-1);
  if (dialog) return dialog.matches('.gs-mobile:is([data-view=rotate],[data-view=recovery])') ? undefined : dialog;
  for (const selector of panels) {
    const button = document.querySelector<HTMLButtonElement>(selector);
    if (button && !button.closest('[hidden], [inert]')) return button;
  }
}

export function androidBack(signal: AbortSignal) {
  const marker = 'gift:panel';
  let armed = false, returning = false;
  function sync() {
    if (returning) return;
    const panel = topPanel();
    if (panel && !armed) {
      try {
        history.pushState({ ...history.state, [marker]: true }, '');
        armed = true;
      } catch {}
    } else if (!panel && armed && history.state?.[marker]) {
      armed = false;
      returning = true;
      history.back();
    }
  }
  window.addEventListener('popstate', event => {
    returning = false;
    if (event.state?.[marker]) {
      armed = true;
    } else if (armed) {
      armed = false;
      const panel = topPanel();
      if (panel instanceof HTMLDialogElement) {
        if (panel.requestClose) panel.requestClose();
        else if (panel.dispatchEvent(new Event('cancel', { cancelable: true }))) panel.close();
      } else panel?.click();
    }
    sync();
  }, { signal });
  const observer = new MutationObserver(records => {
    if (records.some(record => (record.target as Element).matches(
      'html, dialog, .gs-letter, .gs-guide-toggle, .qs, .qs-together, .qs-sheet, .qs-wheel, .qs-frame'
    ))) sync();
  });
  observer.observe(document.documentElement, {
    subtree: true, attributeFilter: ['open', 'hidden', 'inert', 'aria-expanded', 'data-winter-open', 'data-view'],
  });
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  sync();
}
