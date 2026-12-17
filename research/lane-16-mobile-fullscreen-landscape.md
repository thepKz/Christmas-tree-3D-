# Lane 16: Phone full screen + landscape, every browser

> model gpt-6.3-astra xhigh · 79 web searches · 1215s · attempt 1

# Giáng sinh của hai ta — Phone fullscreen & landscape research

**Research date: December 17, 2026**  
**Target:** Three.js r187 · WebGL2 · TypeScript · Vite · HTTPS · Android and iPhone

## 1. Executive recommendation

**You can deliver a genuinely fullscreen, automatically landscape game on modern Android phones. On iPhones, the closest reliable web-only experience is a Home Screen web app combined with manual device rotation.** There is no universal JavaScript solution that forces both fullscreen and landscape on every phone.

I recommend building three presentation modes using the same game, scene and networking code:

| Mode | Target | Experience |
|---|---|---|
| **A — Native browser fullscreen** | Android Chrome, Samsung Internet | Tap Play → fullscreen → landscape lock → wake lock |
| **B — Installed web app** | iPhone and Android | Launch from Home Screen without normal browser toolbars; manual rotation on iPhone |
| **C — Adaptive browser mode** | Ordinary iPhone tabs, restricted browsers | Fill the available viewport, respect safe areas, request manual rotation, offer installation |

For links shared through **Zalo, Messenger and Facebook**, provide a lightweight Vietnamese landing screen before loading the expensive 3D scene. Encourage opening the link in Safari or Chrome, while retaining a **“Chơi ngay”** fallback.

Do not make successful fullscreen, microphone permission, installation or orientation locking a prerequisite for entering the village.

---

# Part I — Research findings

## 2. Browser compatibility as of December 17, 2026

### Version baseline

Apple went from iOS 18 to **iOS 26**, released September 15, 2025. There was no publicly released iOS 19 generation. Apple subsequently released Safari 27 on September 14, 2026, and **Safari 27.3 on December 14, 2026**. Safari 27.4 is currently beta, not the production baseline. ([developer.apple.com](https://developer.apple.com/documentation/safari-release-notes?utm_source=openai))

The other relevant December 2026 versions are:

- **Chrome Android 159.0.8154.107**, released December 15, 2026. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/?amp=1&utm_source=openai))
- **Chrome iOS 160.0.8195.43**, released December 15, 2026. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/12/chrome-stable-for-ios-update_01243705994.html?hl=en&utm_source=openai))
- **Samsung Browser 31.0** (formerly Samsung Internet), Chromium 148, recorded as current in MDN compatibility data; also target 30.0, Chromium 143. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/browsers/samsunginternet_android.json))
- **Edge iOS 159.4402.56** and **Firefox iOS 162.1**, according to their current App Store listings. ([apps.apple.com](https://apps.apple.com/us/app/microsoft-edge/id1288723196?platform=ipad&utm_source=openai))

### Compatibility matrix

✅ Supported under normal conditions · ⚠️ Conditional or limited · ❌ Not available as a dependable web capability

| Browser / environment | Arbitrary element fullscreen | JS landscape lock | Manifest landscape | Wake Lock | WebRTC microphone |
|---|---:|---:|---:|---:|---:|
| iPhone Safari 18.0–18.3 | ❌ | ❌ | ❌ | ✅ Tab; ❌ Home Screen | ✅ |
| iPhone Safari 18.4–18.x | ❌ | ❌ | ❌ | ✅ | ✅ |
| iPhone Safari 26.x | ❌ | ❌ | ❌ | ✅ | ✅ |
| iPhone Safari 27.0–27.3 | ❌ | ❌ | ❌ | ✅ | ✅ |
| iPhone Chrome 160 | ❌ | ❌ | ❌ | ⚠️ | ⚠️ |
| iPhone Edge 159 | ⚠️ Do not depend on it | ❌ | ❌ | ⚠️ | ⚠️ |
| iPhone Firefox 162 | ⚠️ Do not depend on it | ❌ | ❌ | ⚠️ | ⚠️ |
| iPhone Home Screen web app | ⚠️ Standalone instead | ❌ | ❌ | ✅ 18.4+ | ✅ Subject to permission |
| Android Chrome 159 | ✅ | ✅ Fullscreen | ✅ Installed | ✅ | ✅ |
| Samsung Internet 30/31 | ✅ | ✅ Fullscreen expected | ✅ Installed | ✅ | ✅ |
| Firefox Android 144+ | ✅ | ✅ | ✅ Installed | ✅ | ✅ |
| Android System WebView | ⚠️ Host-dependent | ❌ Standard WebView | ⚠️ Not an installed PWA | ⚠️ | ⚠️ Host-dependent |
| Zalo/Facebook/Messenger iOS | ⚠️ Host-dependent | ❌ | ❌ | ⚠️ | ⚠️ |
| Zalo/Facebook/Messenger Android | ⚠️ Host-dependent | ⚠️ Host-dependent | ⚠️ | ⚠️ | ⚠️ |

The matrix combines MDN browser compatibility records, WebKit release notes, Chromium implementation code and native WebView documentation. The in-app entries are deliberately conservative: a browser-engine version alone does not establish what a particular host application permits. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Element.json))

## 3. iPhone: the important limitations

### 3.1 Is the Fullscreen API finally supported on iPhone?

**No — not for arbitrary HTML elements in shipping iPhone Safari, including the current Safari 27.3 baseline.**

WebKit's Safari 16.4 announcement specifically introduced the unprefixed Fullscreen API on macOS and **iPadOS**, not iPhone. MDN's current compatibility data still identifies this distinction. ([webkit.org](https://webkit.org/blog/13966/?utm_source=openai))

Recent evidence:

- **March 24, 2026:** WebKit bug 310661 reported the missing API on iOS 26. ([www2.webkit.org](https://www2.webkit.org/show_bug.cgi?format=multiple&id=310661&utm_source=openai))
- **October 24, 2026:** WebKit bug 328773 reported the same limitation on iPhone 17 running iOS 27.0 and was marked as a duplicate of the longstanding fullscreen request. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=328773&utm_source=openai))
- **December 14, 2026:** Safari 27.3 shipped several fullscreen fixes, but did not announce general iPhone element fullscreen support. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/))

Consequently, none of these are dependable solutions on iPhone Safari:

```ts
await document.documentElement.requestFullscreen();
await canvas.requestFullscreen();
await gameContainer.requestFullscreen();
```

Always feature-detect rather than assuming an API is present because the browser is called Safari 27.

### 3.2 What about `webkitEnterFullscreen()`?

This is a **video playback API**:

```ts
video.webkitEnterFullscreen();
```

It is not a generic fullscreen method for a canvas, `div`, or WebGL scene. Apple's documentation describes it under fullscreen video playback. ([developer.apple.com](https://developer.apple.com/documentation/webkit/delivering-video-content-for-safari?utm_source=openai))

Do not attempt to convert the Three.js canvas into a video stream to exploit this behavior. Even if video presentation succeeds, it does not provide the normal DOM overlay, joystick, camera-drag surface, chat and interactive controls needed by this game.

### 3.3 Chrome, Edge and Firefox on iPhone

Installing Chrome on an iPhone does **not** give the player Chrome Android's capabilities.

Chrome's own iOS source code explicitly checks the device form factor before enabling the Fullscreen API and enables it only for tablets. Google also confirms Chrome uses WebKit on iOS. ([raw.githubusercontent.com](https://raw.githubusercontent.com/chromium/chromium/main/ios/chrome/browser/web/model/chrome_web_client.mm))

Mozilla's May 22, 2026 issue documents continuing limitations with non-video fullscreen in Firefox for iOS, even on iPad. ([github.com](https://github.com/mozilla-mobile/firefox-ios/issues/33992?utm_source=openai))

There is an important distinction: Apple allows native applications embedding `WKWebView` to enable element fullscreen through `isElementFullscreenEnabled`, which defaults to false. Apple demonstrated this on a phone at WWDC22. A website cannot change that native preference itself. ([developer.apple.com](https://developer.apple.com/documentation/webkit/wkpreferences/iselementfullscreenenabled?changes=_9_1&utm_source=openai))

**Implementation decision:** use the same conservative iPhone fallback for all three browsers, but honor genuine support if the runtime probe succeeds. Do not advertise switching from Safari to Chrome on iOS as a fullscreen fix.

## 4. Landscape locking

### Android Chrome and Samsung Internet

The correct sequence for a normal browser tab is:

```ts
await gameContainer.requestFullscreen({ navigationUI: 'hide' });
await screen.orientation.lock('landscape');
```

Chrome Android has supported orientation locking since version 38 and the unprefixed element Fullscreen API since version 71. Samsung's compatibility data mirrors Android Chromium for these APIs. Firefox Android gained working modern orientation lock support in version 144. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/ScreenOrientation.json))

The November 30, 2026 W3C Screen Orientation draft specifies the fullscreen precondition and unlocking behavior on fullscreen exit. Chromium's current Android implementation also explicitly checks that the page is fullscreen or using the fullscreen application display mode. ([w3.org](https://www.w3.org/TR/screen-orientation/))

Important details:

- Use `'landscape'`, not `'landscape-primary'`, so both horizontal orientations can work.
- Request fullscreen **before** requesting the orientation lock.
- `navigationUI: 'hide'` is a request, not an unconditional command to remove OS controls.
- An installed `display: fullscreen` app can qualify without a DOM fullscreen element.
- Do not assume `display: standalone` alone satisfies Chromium's fullscreen requirement.
- Orientation lock can fail or be unavailable on foldables, large screens, restricted hosts or unusual device configurations.
- After fullscreen exits, assume the orientation lock has been lost.

### iPhone Safari and Home Screen apps

Safari 16.4 added readable orientation properties and change events. The actual `lock()` and `unlock()` methods remained experimental and are still not listed as supported in current Safari compatibility data. The manifest `orientation` member is likewise unsupported. ([webkit.org](https://webkit.org/blog/13966/?utm_source=openai))

This means:

```ts
screen.orientation.type; // Useful on modern Safari
screen.orientation.angle; // Useful
screen.orientation.lock('landscape'); // Do not depend on this
```

If the user has enabled **Portrait Orientation Lock**, your code cannot turn it off. The player must open Control Center and disable it. ([support.apple.com](https://support.apple.com/vi-vn/guide/iphone/iph3badf94ec/ios?utm_source=openai))

## 5. PWA installation: the best iPhone solution

### What the manifest actually does

The manifest and the DOM Fullscreen API are independent. A fullscreen-installed application can legitimately report `document.fullscreenElement === null`.

The standardized display fallback order is:

```text
fullscreen → standalone → minimal-ui → browser
```

Safari supports standalone web applications but does not implement the true manifest `fullscreen` or `minimal-ui` display modes in the same way as Chromium. On iOS, requesting `fullscreen` can still result in a Home Screen web app running in standalone mode. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/display?utm_source=openai))

### iOS installation behavior by version

| Version | Behavior |
|---|---|
| iOS 18 | Configure the manifest with `standalone` or `fullscreen`, or use Apple's legacy web-app-capable tag. |
| iOS 26+ | Any website added to the Home Screen defaults to opening as a web app, unless the user disables **Open as Web App**. |
| iOS 27+ | Same installation approach; keep the toggle enabled. |

This changed with Safari 26 in September 2025. Eligible third-party iOS browsers have also been able to offer Add to Home Screen since iOS 16.4. ([webkit.org](https://webkit.org/blog/17333/?utm_source=openai))

**Recommended instructions in Vietnamese:**

> 🎄 Để chơi đẹp nhất trên iPhone
>
> 1. Mở trang này bằng Safari.
> 2. Nhấn **Chia sẻ** → **Thêm vào Màn hình chính**.
> 3. Bật **Mở dưới dạng ứng dụng web** nếu có.
> 4. Nhấn **Thêm**, rồi mở trò chơi từ biểu tượng mới.
> 5. Tắt khóa xoay màn hình và xoay ngang điện thoại nhé! ❤️

These labels follow Apple's Vietnamese iPhone guide. ([support.apple.com](https://support.apple.com/vi-vn/guide/iphone/iphea86e5236/27/ios/27?utm_source=openai))

For Android Chrome, use the browser's Install option. Current Chrome documentation calls the relevant menu **Install and create shortcut → Install**; a simple browser shortcut is not necessarily equivalent to installing the web app. ([support.google.com](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en---------&utm_source=openai))

### Status bar and Home indicator

Apple's legacy tag:

```html
<meta name="apple-mobile-web-app-status-bar-style"
      content="black-translucent">
```

allows app content to extend behind the status bar in supported standalone configurations. It does not guarantee the bar will disappear. ([developer.apple.com](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariHTMLRef/Articles/MetaTags.html?utm_source=openai))

There are active WebKit reports describing landscape status-bar inconsistencies on iOS 26 and unexpected top-edge overlays on iOS 27.2 Home Screen web apps. The latter issue was reopened in August 2026, with further reports in November 2026. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=301994))

**Design for an unobstructed playable area, not an assumed exact physical screen height.**

### Important multiplayer consequence

An installed iOS web app has isolated storage. Since iOS 17.2, cookies can be copied during installation, but other local storage is not copied into the new app. ([webkit.org](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/?utm_source=openai))

For this two-player gift:

- Provide a short room code players can re-enter after installation.
- Do not rely exclusively on `localStorage` from the browser tab.
- Do not permanently occupy one of the two player slots when showing the initial installation page.
- Allow a disconnected player to reclaim their authenticated player identity.
- Avoid embedding permanent private room credentials in the manifest.

## 6. Can we hide Safari's URL bar using scrolling tricks?

**Not reliably.**

The historical technique was:

```js
window.scrollTo(0, 1);
```

Google's own fullscreen guidance calls this a non-standard, poorly supported workaround and advises against using it. Safari still gives the user a manual **Hide Toolbar** option, but that is a browser command, not a webpage API. ([web.dev](https://web.dev/articles/fullscreen?hl=en))

Real scrolling can collapse browser toolbars, but manufacturing a scrollable document for a Three.js game creates other problems:

- Accidental scrolling during joystick movement.
- Camera drags moving the document.
- Blank strips during rotation.
- Keyboard and viewport sizing errors.
- Pull-to-refresh conflicts.

Do not use the obsolete viewport `minimal-ui` trick, oversized bodies, repeated `scrollTo()` calls, or fake video fullscreen. Let the game fill the actual available viewport.

## 7. Zalo, Facebook and Messenger in-app browsers

### Why this deserves its own launch flow

Recent Vietnamese App Store listings show Zalo 26.12.02, Messenger 590.0.0 and Facebook 590.1.0. These are app versions, not guarantees of WebView behavior. ([apps.apple.com](https://apps.apple.com/vn/app/zalo/id579523206?platform=ipad&utm_source=openai))

Meta documented its own Chromium-based Facebook Android WebView in September 2022. Android apps can also use System WebView or browser-powered Custom Tabs, which have different API and permission behavior. ([engineering.fb.com](https://engineering.fb.com/2022/09/30/android/launching-a-new-chromium-based-webview-for-android/?utm_source=openai))

The important architectural restrictions are:

- **Android WebView:** if the host does not implement `WebChromeClient.onShowCustomView()`, fullscreen is unavailable. Microphone access also requires native permission handling. ([developer.android.com](https://developer.android.com/reference/android/webkit/WebChromeClient?authuser=485&utm_source=openai))
- **iOS WKWebView:** microphone exposure depends on the embedding application being able to capture audio and allowing the permission request. WebKit added this capability beginning with iOS 14.3. ([webkit.org](https://webkit.org/blog/11353/mediarecorder-api/?utm_source=openai))
- **Orientation:** the host app can constrain its own window orientation, independently of the page.

I found no current official Zalo or Meta compatibility guarantee covering arbitrary website fullscreen, landscape lock, WebRTC microphone access and wake lock across their individual December 2026 in-app browser builds. Treat these as runtime-tested capabilities, not guaranteed product features.

### Recommended Vietnamese landing screen

```text
                    🎄
            Giáng sinh của hai ta

       Một ngôi làng nhỏ dành riêng cho chúng mình.

    Để chơi toàn màn hình và trò chuyện bằng giọng nói,
         hãy mở trò chơi bằng Safari hoặc Chrome nhé!

             [ Mở bằng Chrome ]     ← Android only
             [ Sao chép liên kết ]
             [ Hướng dẫn mở trình duyệt ]

                Vẫn chơi tại đây
```

For iPhone:

> Nhấn dấu ⋯ và chọn “Mở trong trình duyệt” nếu có. Nếu không thấy, hãy sao chép liên kết rồi dán vào Safari.

For Android:

> Nhấn dấu ⋮ và chọn “Mở bằng Chrome” hoặc “Mở trong trình duyệt”.

Menu labels differ by app, platform and release. Always provide a copyable URL and a way to enter the room manually.

### Detecting embedded browsers

Use UA markers **only to decide whether to show helpful instructions**, never as the final capability check. Zalo and Facebook UA examples contain recognizable tokens, but UA detection is inherently unreliable. Safari 26 even freezes the OS-version component of its user agent to an older iOS version. ([docs.uaparser.dev](https://docs.uaparser.dev/info/browser/name/zalo/?utm_source=openai))

```ts
export function detectEnvironment() {
  const ua = navigator.userAgent;
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  const zalo = /Zalo/i.test(ua);
  const meta = /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|FBAN\/Messenger/i.test(ua);
  const androidWebView = android && /;\s*wv\b/i.test(ua);

  const standalone =
    matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return {
    ios, android, zalo, meta, standalone,
    likelyEmbedded: !standalone && (zalo || meta || androidWebView),
    fullscreen: document.fullscreenEnabled === true &&
      typeof document.documentElement.requestFullscreen === 'function',
    wakeLock: 'wakeLock' in navigator,
    microphone: !!navigator.mediaDevices?.getUserMedia &&
      typeof RTCPeerConnection !== 'undefined',
  };
}
```

An unidentified WebView should still receive the ordinary fallback experience if any requested capability fails.

### Android `intent://` handoff

Chrome supports Android Intent links, including a fallback URL. They must be initiated by the user, and the embedding browser can still block or ignore them. ([developer.chrome.com](https://developer.chrome.com/docs/android/intents?authuser=447&utm_source=openai))

Example for a canonical HTTPS invitation URL using a query-based room code:

```ts
export function chromeIntent(roomCode: string): string {
  const url = new URL('/', location.origin);
  url.searchParams.set('room', roomCode);

  return `intent://${url.host}${url.pathname}${url.search}` +
    '#Intent;scheme=https;package=com.android.chrome;' +
    `S.browser_fallback_url=${encodeURIComponent(url.href)};end`;
}

const link = document.querySelector<HTMLAnchorElement>('#open-chrome')!;
link.href = chromeIntent(roomCode);
link.hidden = !detectEnvironment().android;
```

Use an actual tapped anchor. Do not trigger automatic redirects, retry loops or timed launches. If invitations use URL fragments, provide a separate canonical handoff URL rather than confusing the fragment with `#Intent`.

On iOS, do not depend on undocumented Safari URL schemes or `window.open()` to force an external browser. Copy-and-paste remains the dependable fallback.

---

# Part II — Concrete implementation checklist

## 8. Configure the application shell

### `index.html`

```html
<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport"
        content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-visual">

  <title>Giáng sinh của hai ta</title>
  <meta name="theme-color" content="#081326">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="Giáng sinh">
  <meta name="apple-mobile-web-app-status-bar-style"
        content="black-translucent">

  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="apple-touch-icon" href="/icons/apple-180.png">
</head>
<body>
  <main id="game">
    <div id="play-surface">
      <canvas id="world"></canvas>
      <div id="hud">
        <div id="joystick" class="control"></div>
        <button id="jump" class="control">Nhảy</button>
      </div>
    </div>

    <section id="menu"></section>
    <section id="rotate" hidden></section>
    <section id="chat" hidden></section>
    <audio id="remote-voice" autoplay></audio>
  </main>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

**Fullscreen the `#game` wrapper, not just the canvas.** The wrapper must contain the joystick, buttons, settings, chat, dialogs and rotate overlay. Otherwise, sibling elements may disappear from fullscreen presentation. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API?retiredLocale=pl&utm_source=openai))

### `public/manifest.webmanifest`

```json
{
  "id": "/",
  "name": "Giáng sinh của hai ta",
  "short_name": "Giáng sinh",
  "description": "Một ngôi làng Giáng sinh dành riêng cho hai ta.",
  "lang": "vi",
  "start_url": "/",
  "scope": "/",
  "display": "fullscreen",
  "orientation": "landscape",
  "background_color": "#081326",
  "theme_color": "#081326",
  "icons": [
    {
      "src": "/icons/game-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/game-512.png",
      "sizes": "512x512",
      "type": "image/png"
    },
    {
      "src": "/icons/game-maskable-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ]
}
```

This assumes the game is deployed at the domain root. Adjust `scope`, `start_url`, icon paths and Vite's base configuration if deployed under a subdirectory.

Serve the manifest as `application/manifest+json`. Use real icon artwork showing the glowing Christmas tree or the couple's silhouettes.

A service worker is useful for caching versioned models, textures, fonts and music, but is not what grants fullscreen. Safari 26 does not even require one for Home Screen installation. ([webkit.org](https://webkit.org/blog/17333/?utm_source=openai))

## 9. Implement fullscreen and landscape as progressive enhancements

### `src/platform/immersion.ts`

```ts
const game = document.querySelector<HTMLElement>('#game')!;

// Some TypeScript DOM library versions omit ScreenOrientation.lock().
type LockableOrientation = ScreenOrientation & {
  lock?: (mode: 'landscape') => Promise<void>;
  unlock?: () => void;
};

const orientation = screen.orientation as LockableOrientation | undefined;
const fullscreenMode = matchMedia('(display-mode: fullscreen)');

export function isFullscreen(): boolean {
  return !!document.fullscreenElement || fullscreenMode.matches;
}

export function canRequestFullscreen(): boolean {
  return document.fullscreenEnabled === true &&
    typeof game.requestFullscreen === 'function';
}

export async function enterImmersiveMode() {
  let locked = false;

  if (!isFullscreen() && canRequestFullscreen()) {
    try {
      await game.requestFullscreen({ navigationUI: 'hide' });
    } catch (error) {
      console.info('Fullscreen unavailable:', error);
    }
  }

  if (isFullscreen() && orientation?.lock) {
    try {
      await orientation.lock('landscape');
      locked = true;
    } catch (error) {
      console.info('Orientation lock unavailable:', error);
    }
  }

  return { fullscreen: isFullscreen(), locked };
}

export async function exitImmersiveMode() {
  try { orientation?.unlock?.(); } catch { /* unavailable */ }

  if (document.fullscreenElement) {
    await document.exitFullscreen().catch(() => {});
  }
}
```

### Preserve the user activation

Fullscreen requires transient user activation. The Fullscreen standard consumes that activation, and Safari 27.3 specifically fixed an issue where `requestFullscreen()` failed to consume it. ([fullscreen.spec.whatwg.org](https://fullscreen.spec.whatwg.org/))

Preload assets before enabling Play. Then execute the gesture-sensitive actions immediately:

```ts
playButton.addEventListener('click', () => {
  // Resume the actual Three.js audio context first.
  void listener.context.resume().catch(showAudioRetry);

  // No await, network request, timer or animation before this call.
  void enterImmersiveMode().finally(updatePresentationUI);

  setPlaying(true);
  startOrResumeGame();
  updatePresentationUI();
});
```

Do not wait for microphone permission, WebSocket connection, model downloads or a loading-screen transition before requesting fullscreen.

A sensible start screen is:

```text
              Giáng sinh của hai ta

                 [ Vào làng ]
                [ Bật âm thanh ]

         Xoay ngang để trải nghiệm đẹp nhất ❤️
```

## 10. Handle fullscreen exit and app switching

A player can exit fullscreen using Back, system gestures, application switching or browser UI. The browser can also exit fullscreen for reasons outside the game's control. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API/Guide?utm_source=openai))

```ts
function updatePresentationUI() {
  fullscreenButton.hidden =
    !canRequestFullscreen() || isFullscreen();

  // Installed fullscreen mode is not necessarily DOM fullscreen.
  exitFullscreenButton.hidden = !document.fullscreenElement;

  updateRotateOverlay();
  scheduleResize();
}

document.addEventListener('fullscreenchange', () => {
  resetAllInputs();
  updatePresentationUI();
});

document.addEventListener('fullscreenerror', updatePresentationUI);
fullscreenMode.addEventListener('change', updatePresentationUI);

fullscreenButton.addEventListener('click', () => {
  void enterImmersiveMode().finally(updatePresentationUI);
});

exitFullscreenButton.addEventListener('click', () => {
  void exitImmersiveMode();
});

window.addEventListener('pageshow', updatePresentationUI);
```

After an unexpected exit, show a small unobtrusive button:

> ⛶ Trở lại toàn màn hình

Do not automatically request fullscreen again from a `fullscreenchange`, `resize` or `visibilitychange` listener. It normally needs another user interaction and the player may have intentionally exited.

On iPhone, replace this button with **“Hướng dẫn toàn màn hình”** when running in a normal browser tab.

## 11. Viewport sizing: `dvh` vs. `svh` vs. `lvh`

Dynamic viewport units are available from Safari 15.4, Chrome 108 and Firefox 101. Browser toolbar transitions can update these units at a throttled rate, rather than at every animation frame. ([web.dev](https://web.dev/blog/viewport-units))

| Measurement | Meaning | Recommended use |
|---|---|---|
| `100vh` | Traditional viewport height, generally equivalent to the large viewport on mobile | Legacy fallback only |
| `100svh` | Small viewport with browser controls expanded | Stable menus and onboarding |
| `100lvh` | Large viewport with collapsible controls retracted | Decorative backgrounds, not important HUD controls |
| `100dvh` | Current dynamic browser viewport | Main game wrapper |
| `window.innerHeight` | Layout viewport height | JS fallback and diagnostics |
| `visualViewport.height` | Currently visible area, accounting for keyboard and zoom | Chat and keyboard UI |
| `getBoundingClientRect()` | Actual rendered element dimensions | Three.js render sizing |

### One significant late-2026 change

**Safari 27.3, released December 14, 2026, now supports `interactive-widget` in the viewport meta tag.** Chrome Android has supported modern keyboard resize behavior since Chrome 108.

- `resizes-visual`: keyboard reduces the visible viewport, leaving the layout stable.
- `resizes-content`: keyboard shrinks both the layout and visual viewport.
- `overlays-content`: keyboard can cover content without either viewport resizing.

For this game, explicitly request **`interactive-widget=resizes-visual`**. It prevents unnecessarily resizing and reallocating bloom render targets every time chat opens. Use `visualViewport` for the chat overlay so older Safari versions still work. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/?utm_source=openai))

Android WebView behavior is also version-dependent: Google's December 2026 documentation identifies M139 for keyboard-driven visual viewport resizing, M136 for fullscreen safe-area support, and M144 for safe-area support in all WebViews. ([developer.android.com](https://developer.android.com/develop/ui/views/layout/webapps/understand-window-insets?hl=en&utm_source=openai))

## 12. Safe areas, Dynamic Island and gameplay CSS

With `viewport-fit=cover`, the scene can extend into otherwise inset areas. Important controls must anchor inside the CSS safe-area values. This matters on iPhones with notches or Dynamic Island and on Android phones with gesture navigation. Chrome Android introduced its edge-to-edge changes beginning with Chrome 135 in 2025. ([webkit.org](https://webkit.org/blog/7929/designing-websites-for-iphone-x/?utm_source=openai))

### `src/styles/mobile.css`

```css
:root {
  color-scheme: dark;
  --safe-t: env(safe-area-inset-top, 0px);
  --safe-r: env(safe-area-inset-right, 0px);
  --safe-b: env(safe-area-inset-bottom, 0px);
  --safe-l: env(safe-area-inset-left, 0px);

  --edge-x: 22px;
  --edge-y: 14px;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  overscroll-behavior: none;
  background: #081326;
}

#game {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  isolation: isolate;
  background: #081326;
}

#game:fullscreen,
#game::backdrop {
  background: #081326;
}

#play-surface, #world, #hud {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

#world { display: block; }

#play-surface {
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}

#hud { pointer-events: none; }

.control {
  position: absolute;
  pointer-events: auto;
  touch-action: none;
  min-width: 48px;
  min-height: 48px;
}

#joystick {
  left: calc(var(--safe-l) + var(--edge-x));
  bottom: calc(var(--safe-b) + 22px);
  width: clamp(100px, 30dvh, 148px);
  aspect-ratio: 1;
  border-radius: 50%;
}

#jump {
  right: calc(var(--safe-r) + var(--edge-x));
  bottom: calc(var(--safe-b) + 24px);
  width: clamp(60px, 18dvh, 82px);
  aspect-ratio: 1;
  border-radius: 50%;
}

#menu, #rotate {
  position: absolute;
  inset: 0;
  z-index: 10;
  padding:
    calc(var(--safe-t) + 16px)
    calc(var(--safe-r) + 20px)
    calc(var(--safe-b) + 16px)
    calc(var(--safe-l) + 20px);
}

button, a { touch-action: manipulation; }

#chat, input, textarea {
  touch-action: auto;
  user-select: text;
  -webkit-user-select: text;
  -webkit-touch-callout: default;
}

input, textarea { font-size: 16px; }

[hidden] { display: none !important; }
```

### Suggested landscape layout

```text
┌──────────────────────────────────────────────────────────┐
│   SAFE   ❤️ Name / Partner      🎤  💬  ⚙️   SAFE        │
│                                                          │
│                      ⭐                                  │
│                     🎄                                   │
│               Character 1   Character 2                  │
│                                                          │
│      ╭─────╮                               ╭────╮        │
│      │  ●  │          Camera drag          │Jump│        │
│      ╰─────╯                               ╰────╯        │
│                 Home gesture clearance                   │
└──────────────────────────────────────────────────────────┘
```

My recommended starting values for this game:

- Joystick diameter: **100–148 CSS pixels**.
- Jump button: **60–82 CSS pixels**.
- Other interactive controls: at least **48 × 48 CSS pixels**.
- Horizontal edge clearance: safe-area inset **plus 20–28 CSS pixels**.
- Bottom clearance: safe-area inset **plus 18–24 CSS pixels**.

Keep the snow, sky, ground and bloom edge-to-edge. Apply safe areas to controls, **not** to the entire WebGL canvas.

Test both landscape directions. Do not assume the notch is always on the left.

## 13. Resize Three.js without stretching or excessive GPU allocation

Use `ResizeObserver` on the game wrapper. Do not base render dimensions solely on physical screen dimensions or the keyboard's visual viewport.

Three.js r187's `WebGLRenderer.setSize()` and `EffectComposer.setSize()` both apply pixel ratio internally. The composer also resizes its post-processing passes. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/EffectComposer.js))

```ts
const root = document.querySelector<HTMLElement>('#game')!;

let lastW = 0;
let lastH = 0;
let lastDpr = 0;
let resizeFrame = 0;

function resizeGame() {
  resizeFrame = 0;

  const rect = root.getBoundingClientRect();
  const w = Math.round(rect.width);
  const h = Math.round(rect.height);

  if (w < 2 || h < 2) return;

  // Initial mobile quality cap; tune on real hardware.
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  if (w === lastW && h === lastH && dpr === lastDpr) return;

  if (dpr !== lastDpr) {
    renderer.setPixelRatio(dpr);
    composer.setPixelRatio(dpr);
  }

  lastW = w;
  lastH = h;
  lastDpr = dpr;

  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  renderer.setSize(w, h, false);
  composer.setSize(w, h);
}

function scheduleResize() {
  if (!resizeFrame) resizeFrame = requestAnimationFrame(resizeGame);
}

const resizeObserver = new ResizeObserver(scheduleResize);
resizeObserver.observe(root);

window.addEventListener('resize', scheduleResize);
screen.orientation?.addEventListener('change', scheduleResize);
document.addEventListener('fullscreenchange', scheduleResize);
window.addEventListener('pageshow', scheduleResize);

scheduleResize();
```

The 1.5 DPR cap is a project-specific starting recommendation, not a browser limitation. Native DPR 3 renders four times as many pixels as DPR 1.5 at the same CSS dimensions. That difference is especially expensive with bloom and multiple render targets.

For slower phones, allow lowering DPR further or disabling bloom. Do not allocate additional WebGL contexts when orientation changes.

## 14. Rotate-device overlay

Do not attempt to physically force iPhone rotation using CSS transforms.

A whole-page `rotate(90deg)` workaround complicates touch coordinates, keyboard layout, camera dragging, safe areas and accessibility. Prefer a real landscape viewport and an optional compact portrait layout.

The CSS orientation query measures the **viewport**, not the physical device. A software keyboard can make a portrait viewport appear landscape. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/orientation))

```ts
const rotatePanel = document.querySelector<HTMLElement>('#rotate')!;
const landscape = matchMedia('(orientation: landscape)');

let playing = false;
let chatOpen = false;
let allowPortrait = false;

function updateRotateOverlay() {
  const shouldShow = playing && !chatOpen &&
    !allowPortrait && !landscape.matches;

  rotatePanel.hidden = !shouldShow;

  if (shouldShow) {
    resetAllInputs();
    sendNeutralMovement();
  }
}

landscape.addEventListener('change', updateRotateOverlay);
window.addEventListener('resize', updateRotateOverlay);
```

```html
<section id="rotate" hidden aria-labelledby="rotate-title">
  <div class="rotate-card">
    <div aria-hidden="true" class="phone-icon">📱 ↻</div>
    <h2 id="rotate-title">Xoay ngang điện thoại nhé!</h2>
    <p>Để cùng nhau ngắm trọn ngôi làng Giáng sinh ❤️</p>
    <p>Nếu màn hình không xoay, hãy tắt khóa xoay màn hình.</p>
    <button id="portrait-continue">Tiếp tục ở chế độ dọc</button>
  </div>
</section>
```

```css
#rotate:not([hidden]) {
  display: grid;
  place-items: center;
  text-align: center;
  background: rgb(5 13 32 / 94%);
  color: #fff4db;
  overflow: auto;
  z-index: 20;
}

.rotate-card { max-width: 360px; }

.phone-icon {
  font-size: 48px;
  animation: rotate-hint 2.4s ease-in-out infinite;
}

@keyframes rotate-hint {
  0%, 20% { transform: rotate(0deg); }
  60%, 85% { transform: rotate(-90deg); }
  100% { transform: rotate(0deg); }
}

@media (prefers-reduced-motion: reduce) {
  .phone-icon { animation: none; }
}
```

```ts
document.querySelector('#portrait-continue')!
  .addEventListener('click', () => {
    allowPortrait = true;
    updateRotateOverlay();
  });
```

Implementation rules:

- Allow the initial Play button to be tapped in portrait on Android. That gesture is what enables fullscreen and automatic rotation.
- Show the rotate hint only after attempting immersion, or after a short UI grace period while rotation settles.
- Preserve the multiplayer connection while the overlay is visible.
- Reduce rendering work behind the overlay

 by skipping bloom, lowering the frame rate to 10–15 FPS, or displaying a static snapshot of the village.
- Clear the joystick, movement vector and jump state when the overlay appears. Otherwise, one character may continue walking while their player is rotating the phone.
- Do not display the rotate overlay while someone is composing a chat message. A software keyboard can change the viewport aspect ratio without the physical device rotating. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/orientation))
- Do not use `transform: rotate(90deg)` on the entire application as a general-purpose fallback. It complicates pointer coordinates, keyboard placement, safe areas, accessibility and camera controls.

---

## Protect the gameplay surface from browser gestures

The game needs simultaneous joystick movement, camera dragging and jumping. Treat the gameplay surface as a multi-touch interactive application, but preserve normal browser behavior inside text chat and menus.

### Recommended CSS

```css
html,
body {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  overscroll-behavior: none;
  background: #050d20;
}

/* Gameplay input surfaces only */
#world,
#joystick,
#camera-touch-zone,
.game-action {
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}

#world {
  display: block;
  width: 100%;
  height: 100%;
}

/* Ordinary UI controls */
button {
  touch-action: manipulation;
}

/* Chat is a normal interactive document region */
#chat-panel {
  touch-action: auto;
  overscroll-behavior: contain;
}

#chat-history {
  overflow-y: auto;
  touch-action: pan-y pinch-zoom;
  overscroll-behavior-y: contain;
  -webkit-user-select: text;
  user-select: text;
}

input,
textarea,
[contenteditable] {
  font-size: 16px;
  touch-action: auto;
  -webkit-user-select: text;
  user-select: text;
  -webkit-touch-callout: default;
}
```

**Important:** Make `#chat-panel` a sibling of the gameplay input surfaces, not a child of an element with `touch-action: none`.

Browsers determine permitted touch gestures using the touched element and its ancestors. A child cannot generally restore a gesture that has already been prohibited by a relevant ancestor. `touch-action: manipulation` allows normal panning and pinch zoom but disables double-tap zoom. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action?utm_source=openai))

### What can actually be prevented?

| Gesture | Recommended approach | Reliability |
|---|---|---|
| Pinch zoom over the 3D scene | `touch-action: none` | High in normal modern browsers |
| Double-tap zoom on gameplay | `touch-action: none` | High |
| Double-tap zoom on buttons | `touch-action: manipulation` | High |
| Text selection on joystick | Both forms of `user-select: none` | High |
| iOS long-press callout | `-webkit-touch-callout: none` | Good for applicable elements |
| Browser pull-to-refresh | Non-scrolling root + `overscroll-behavior: none` | Good on Chromium; not guaranteed on iOS |
| iOS edge swipe to navigate back | Keep controls away from edges | Cannot reliably disable |
| Android system Back gesture | Keep controls away from edges | Cannot reliably disable |
| Home indicator swipe | Respect bottom safe area | Cannot disable |
| Notification shade / Control Center | Keep controls away from top corners | Cannot disable |

Chrome documents overscroll control from Chrome 63. WebKit still has public reports concerning history navigation and pull-to-refresh despite CSS overscroll restrictions, including reproduction on the iOS 18 beta. Do not interpret CSS feature detection as proof that every system gesture is suppressed. ([developer.chrome.com](https://developer.chrome.com/blog/overscroll-behavior))

Apple's CSS documentation confirms the purpose of `-webkit-touch-callout`. ([developer.apple.com](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariCSSRef/Articles/StandardCSSProperties.html?utm_source=openai))

### Optional WebKit gesture fallback

If testing on an actual iPhone reveals unwanted pinch gestures, add a narrowly scoped fallback:

```ts
const gameplaySurfaces = document.querySelectorAll<HTMLElement>(
  '#world, #joystick, #camera-touch-zone, .game-action'
);

for (const surface of gameplaySurfaces) {
  const prevent = (event: Event) => {
    if (event.cancelable) event.preventDefault();
  };

  surface.addEventListener('contextmenu', prevent);
  surface.addEventListener('gesturestart', prevent, {
    passive: false,
  });
  surface.addEventListener('gesturechange', prevent, {
    passive: false,
  });
}
```

`gesturestart` and `gesturechange` are WebKit-specific gesture events, not portable substitutes for Pointer Events. ([developer.apple.com](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/HandlingEvents/HandlingEvents.html?utm_source=openai))

Avoid global `touchmove` cancellation. It can break scrolling inside chat, normal input interaction and accessibility gestures.

### Pointer capture and cancellation

Use Pointer Events rather than maintaining separate mouse and touch implementations.

```ts
const joystick = document.querySelector<HTMLElement>('#joystick')!;
let joystickPointer: number | null = null;

joystick.addEventListener('pointerdown', (event) => {
  if (joystickPointer !== null) return;

  joystickPointer = event.pointerId;
  joystick.setPointerCapture(event.pointerId);
  updateJoystick(event.clientX, event.clientY);
});

joystick.addEventListener('pointermove', (event) => {
  if (event.pointerId !== joystickPointer) return;
  updateJoystick(event.clientX, event.clientY);
});

function stopJoystick(event?: PointerEvent) {
  if (event && event.pointerId !== joystickPointer) return;

  joystickPointer = null;
  resetMovement();
}

joystick.addEventListener('pointerup', stopJoystick);
joystick.addEventListener('pointercancel', stopJoystick);
joystick.addEventListener('lostpointercapture', stopJoystick);

window.addEventListener('blur', () => stopJoystick());

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopJoystick();
});
```

Maintain a separate pointer ID for camera rotation. Do not discard a second finger merely because another pointer is already active.

`pointercancel` is especially important because the browser can take ownership of an input gesture after interaction begins. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action?utm_source=openai))

### Physical control placement

For this project, start with the following design dimensions, expressed in CSS pixels rather than physical framebuffer pixels:

| Control | Suggested starting size / position |
|---|---|
| Joystick diameter | `clamp(100px, 30dvh, 148px)` |
| Joystick left margin | Left safe inset + 24–32px |
| Joystick bottom margin | Bottom safe inset + 20–28px |
| Jump button | 64–76px diameter |
| Run button | 52–64px diameter |
| Voice button | 48–52px diameter |
| Message button | 48–52px diameter |
| Camera drag region | Remaining unobstructed right-hand area |
| Top-right buttons | Right safe inset + at least 16px |

Keep the background scene edge-to-edge. Move only the interactive controls inward.

```css
#joystick {
  position: absolute;
  left: calc(env(safe-area-inset-left, 0px) + 28px);
  bottom: calc(env(safe-area-inset-bottom, 0px) + 24px);
  width: clamp(100px, 30dvh, 148px);
  aspect-ratio: 1;
}

#actions {
  position: absolute;
  right: calc(env(safe-area-inset-right, 0px) + 28px);
  bottom: calc(env(safe-area-inset-bottom, 0px) + 24px);
}
```

This also matters on Android. Chrome's edge-to-edge changes beginning with Chrome 135 make the bottom safe-area inset particularly relevant when gesture navigation and browser controls change position. ([developer.chrome.com](https://developer.chrome.com/docs/css-ui/edge-to-edge?authuser=1&hl=en&utm_source=openai))

---

## Keep the phone awake during gameplay

Use the **Screen Wake Lock API**, not a looping invisible video.

### Browser support

| Environment | Screen Wake Lock |
|---|---|
| Chrome Android 84+ | Supported |
| Samsung Internet 14+ | Supported through its Chromium implementation |
| Firefox 126+ | Supported |
| Safari / iOS Safari 16.4+ | Supported in browser tabs |
| iOS Home Screen web app before 18.4 | Known implementation limitation |
| iOS Home Screen web app 18.4+ | Supported |
| Zalo / Facebook / Messenger | Feature-detect and handle denial |

The iOS Home Screen distinction is significant. WebKit specifically announced the Home Screen Wake Lock fix with Safari 18.4 on **March 31, 2025**. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/WakeLock.json))

Wake locks can be revoked when the document is hidden, the operating system is conserving power, or the battery is low. A revoked sentinel cannot be reused. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API?utm_source=openai))

### Production-oriented TypeScript implementation

```ts
export class GameWakeLock {
  private sentinel: WakeLockSentinel | null = null;
  private wanted = false;
  private pending = false;

  constructor() {
    document.addEventListener(
      'visibilitychange', this.onVisibilityChange
    );
    window.addEventListener('pageshow', this.onVisibilityChange);
  }

  get active(): boolean {
    return Boolean(this.sentinel && !this.sentinel.released);
  }

  private onVisibilityChange = () => {
    if (document.visibilityState === 'visible' && this.wanted) {
      void this.acquire();
    }
  };

  async start(): Promise<void> {
    this.wanted = true;
    await this.acquire();
  }

  private async acquire(): Promise<void> {
    if (
      !this.wanted ||
      this.pending ||
      this.active ||
      document.visibilityState !== 'visible' ||
      !('wakeLock' in navigator)
    ) return;

    this.pending = true;

    try {
      const lock = await navigator.wakeLock.request('screen');

      if (!this.wanted || document.hidden) {
        await lock.release();
        return;
      }

      this.sentinel = lock;

      lock.addEventListener('release', () => {
        if (this.sentinel === lock) this.sentinel = null;
      }, { once: true });
    } catch (error) {
      console.debug('Wake lock unavailable', error);
    } finally {
      this.pending = false;
    }
  }

  async stop(): Promise<void> {
    this.wanted = false;
    const lock = this.sentinel;
    this.sentinel = null;

    if (lock && !lock.released) {
      await lock.release().catch(() => {});
    }
  }

  dispose(): void {
    document.removeEventListener(
      'visibilitychange', this.onVisibilityChange
    );
    window.removeEventListener('pageshow', this.onVisibilityChange);
    void this.stop();
  }
}
```

Usage:

```ts
const gameWakeLock = new GameWakeLock();

// When a player starts playing:
void gameWakeLock.start();

// When a player leaves the village:
void gameWakeLock.stop();
```

If the OS revokes a lock while the page remains visible, allow another attempt on the next meaningful interaction or explicit Resume action. Do not create an aggressive reacquisition loop that fights battery-saving policies.

**Wake Lock does not prevent thermal throttling, background suspension or process termination.** It is a screen-sleep prevention mechanism, not a performance guarantee.

---

## Landscape text chat and the on-screen keyboard

This is one of the most important implementation details for the couple's experience.

An iPhone in landscape may have only a small portion of usable height left after the keyboard opens. Trying to leave the complete HUD and joystick visible at that moment is unnecessary and makes chatting uncomfortable.

### Important December 2026 update

**Safari 27.3, released December 14, 2026**, added support for the `interactive-widget` viewport setting. This arrived just three days before this research date.

The available modes are:

| Value | Behavior when the keyboard appears |
|---|---|
| `resizes-visual` | Shrinks the visible area while retaining the layout viewport; default |
| `resizes-content` | Shrinks the layout viewport and visual viewport |
| `overlays-content` | Keyboard overlays content without resizing either viewport |

Chrome Android changed its default behavior to resize only the visual viewport beginning with Chrome 108, aligning it with iOS Safari's general behavior. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/?utm_source=openai))

For this Three.js game, I recommend:

```html
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-visual"
>
```

Keep the WebGL scene at its gameplay layout size where possible. Move the chat composer to the visible viewport rather than reallocating the entire bloom pipeline for every intermediate keyboard animation frame.

Safari 18 and 26 do not need to understand `interactive-widget` for this approach to remain useful; the `VisualViewport` implementation is the important fallback.

### Recommended chat interaction

1. Tap the message bubble.
2. Reset joystick and camera inputs.
3. Collapse the nonessential HUD.
4. Open a translucent message panel over the village.
5. Focus the input directly from the user's tap.
6. Keep the composer above the keyboard.
7. Continue receiving multiplayer updates and voice.
8. Restore controls when chat closes.

### Suggested markup

Place this inside the same application wrapper that enters fullscreen, outside the canvas interaction layer.

```html
<section id="chat-panel" hidden aria-label="Trò chuyện">
  <div id="chat-history" role="log" aria-live="polite"></div>

  <form id="chat-form">
    <input
      id="chat-input"
      type="text"
      placeholder="Nhắn gì đó cho người thương…"
      maxlength="300"
      enterkeyhint="send"
      autocomplete="off"
    >
    <button type="submit">Gửi</button>
    <button type="button" id="chat-close">Đóng</button>
  </form>
</section>
```

```css
#chat-panel:not([hidden]) {
  position: fixed;
  z-index: 50;
  top: 0;
  left: 0;
  width: var(--chat-width, 100%);
  height: var(--chat-height, 100dvh);
  transform: translate3d(
    var(--chat-left, 0px),
    var(--chat-top, 0px),
    0
  );
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 6px;
  padding-left: calc(8px + env(safe-area-inset-left, 0px));
  padding-right: calc(8px + env(safe-area-inset-right, 0px));
  background: rgb(5 13 32 / 65%);
}

#chat-history {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-wrap: anywhere;
  color: white;
}

#chat-form {
  display: flex;
  flex-shrink: 0;
  gap: 6px;
}

#chat-input {
  min-width: 0;
  flex: 1;
  font-size: 16px;
  min-height: 44px;
}

#chat-form button {
  min-height: 44px;
}

body.chat-open .game-controls {
  visibility: hidden;
  pointer-events: none;
}
```

Use `visualViewport.width`, `height`, `offsetTop` and `offsetLeft` together. Listening only for `window.resize` is insufficient when the keyboard reduces the visible region but leaves the layout viewport unchanged. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport))

```ts
const panel = document.querySelector<HTMLElement>('#chat-panel')!;
const input = document.querySelector<HTMLInputElement>('#chat-input')!;
const viewport = window.visualViewport;

let chatOpen = false;
let chatFrame = 0;

function scheduleChatLayout() {
  if (!chatOpen || chatFrame) return;

  chatFrame = requestAnimationFrame(() => {
    chatFrame = 0;
    if (!chatOpen) return;

    const width = viewport?.width ?? window.innerWidth;
    const height = viewport?.height ?? window.innerHeight;
    const top = viewport?.offsetTop ?? 0;
    const left = viewport?.offsetLeft ?? 0;

    const style = panel.style;
    style.setProperty('--chat-width', `${width}px`);
    style.setProperty('--chat-height', `${height}px`);
    style.setProperty('--chat-top', `${top}px`);
    style.setProperty('--chat-left', `${left}px`);
  });
}

viewport?.addEventListener('resize', scheduleChatLayout);
viewport?.addEventListener('scroll', scheduleChatLayout);
window.addEventListener('resize', scheduleChatLayout);

function openChat() {
  resetAllGameInputs();
  chatOpen = true;
  panel.hidden = false;
  document.body.classList.add('chat-open');

  // Keep focus inside the original tap handler.
  input.focus({ preventScroll: true });
  scheduleChatLayout();
}

function closeChat() {
  input.blur();
  chatOpen = false;
  panel.hidden = true;
  document.body.classList.remove('chat-open');

  resetAllGameInputs();
  requestAnimationFrame(updateRotateOverlay);
}
```

Avoid applying a transform, filter or perspective to an ancestor of this fixed-position panel. The offsets assume the panel is positioned in the layout viewport's coordinate system.

Ensure bottom safe-area clearance when the keyboard is dismissed. While it is open, avoid blindly adding the entire home-indicator inset on top of the keyboard height; that can create an unnecessary gap.

WebKit also has a November 2026 Safari 27 report describing unexpected whole-page panning while the keyboard is visible, even with a non-scrolling document. This is another reason for tracking `visualViewport.scroll` as well as resize. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=332417&utm_source=openai))

### Vietnamese keyboard and IME support

Vietnamese input methods may generate composition events. Do not submit a message from a raw Enter key event while the input is composing.

```ts
const form = document.querySelector<HTMLFormElement>('#chat-form')!;
let composing = false;

input.addEventListener('compositionstart', () => {
  composing = true;
});

input.addEventListener('compositionend', () => {
  composing = false;
});

input.addEventListener('keydown', (event) => {
  event.stopPropagation();

  if (event.isComposing || composing) return;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (composing) return;

  const message = input.value.trim();
  if (!message) return;

  sendChatMessage(message);
  input.value = '';
});
```

`KeyboardEvent.isComposing` specifically indicates keyboard events occurring during a composition session. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing))

Test typing the actual project title:

> Giáng sinh của hai ta 🎄❤️

Also test Telex, VNI, emoji, the iOS predictive-text row, paste, deleting accented characters and switching keyboard languages.

---

## Fullscreen exit and interruption recovery

Fullscreen is temporary state controlled by the browser and user.

A player might leave fullscreen because of:

- Android Back.
- A browser gesture.
- Switching to Zalo to read a message.
- Answering an incoming call.
- An OS permission dialog or browser-specific transition.
- Switching applications or locking the phone.
- Navigation or a browser decision to end fullscreen.

Never assume that the game is still fullscreen merely because the initial request succeeded.

The WHATWG Fullscreen Standard was updated **November 13, 2026**. The W3C Screen Orientation draft dated **November 30, 2026** specifies fullscreen preconditions for orientation locking and releasing orientation on fullscreen exit. ([fullscreen.spec.whatwg.org](https://fullscreen.spec.whatwg.org/))

### Recovery rules

| Event | Action |
|---|---|
| `fullscreenchange` | Read actual fullscreen state; update UI and renderer layout |
| `fullscreenerror` | Fall back without blocking gameplay |
| `visibilitychange` → hidden | Reset movement, suspend rendering where appropriate |
| `visibilitychange` → visible | Recheck connection, audio, wake lock and dimensions |
| `pageshow` | Revalidate room and viewport state, including restored pages |
| `pointercancel` | Immediately release affected virtual control |
| Voice track ends | Display a reconnect microphone action |
| Orientation lock rejected | Show rotate instructions, not an error page |

Use the application wrapper, not the canvas alone, as the fullscreen element. The joystick, chat, microphone controls and recovery buttons must remain descendants of the fullscreen element.

```ts
const appRoot = document.querySelector<HTMLElement>('#app')!;
const restoreButton = document.querySelector<HTMLButtonElement>(
  '#restore-fullscreen'
)!;

let hadElementFullscreen = false;

function updateFullscreenState() {
  const active = document.fullscreenElement === appRoot;

  if (active) {
    hadElementFullscreen = true;
    restoreButton.hidden = true;
  } else if (hadElementFullscreen) {
    resetAllGameInputs();
    restoreButton.hidden = !document.fullscreenEnabled;
  }

  scheduleGameResize();
  updateRotateOverlay();
}

document.addEventListener('fullscreenchange', updateFullscreenState);
document.addEventListener('fullscreenerror', updateFullscreenState);

restoreButton.addEventListener('click', () => {
  // Invoke the existing gesture-driven immersion function.
  void enterImmersiveMode();
});
```

```html
<button id="restore-fullscreen" hidden>
  ⛶ Toàn màn hình
</button>
```

Do not call `requestFullscreen()` automatically inside `visibilitychange`, `resize` or `fullscreenchange`. A fresh user interaction is the dependable recovery mechanism, and returning to windowed mode may have been deliberate. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen))

Also, do not confuse a manifest-launched fullscreen application with an element that entered fullscreen through JavaScript. An installed app can have a fullscreen display mode without `document.fullscreenElement` being set. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/display-mode))

### Network recovery

For this particular two-player village:

- Clear pending character movement on backgrounding.
- Send a neutral movement state when the socket is available.
- Have the server expire stale movement independently.
- Reconnect the WebSocket if necessary when returning.
- Resume the existing room identity instead of creating a second player.
- Request a fresh world snapshot rather than simulating every missed frame.
- Clamp the first animation delta after returning.
- Recheck the WebRTC connection independently of the WebSocket.

Mobile browsers can suspend or discard background pages. The Page Lifecycle documentation explains why relying on a final unload callback or uninterrupted background execution is unsafe. ([developer.chrome.com](https://developer.chrome.com/docs/web-platform/page-lifecycle-api))

A player should never come back from Messenger to find that their character has walked through the entire village.

---

## Three.js r187: resizing without repeatedly reallocating bloom

Separate three concerns:

1. **Game layout:** the application wrapper's actual CSS dimensions.
2. **Rendering:** the WebGL framebuffer and post-processing targets.
3. **Chat:** the currently visible viewport during keyboard interaction.

The scene renderer and `EffectComposer` both need correct dimensions. Three.js documents `WebGLRenderer` as WebGL2-based and `EffectComposer` as managing the post-processing chain. ([threejs.org](https://threejs.org/docs/pages/EffectComposer.html))

```ts
const renderHost = document.querySelector<HTMLElement>('#game-view')!;

let previousWidth = 0;
let previousHeight = 0;
let resizeFrame = 0;

function scheduleGameResize() {
  if (resizeFrame) return;

  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0;

    const width = Math.round(renderHost.clientWidth);
    const height = Math.round(renderHost.clientHeight);

    if (width < 2 || height < 2) return;

    if (width === previousWidth && height === previousHeight) {
      return;
    }

    previousWidth = width;
    previousHeight = height;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);
    composer.setSize(width, height);
  });
}

const gameResizeObserver = new ResizeObserver(scheduleGameResize);
gameResizeObserver.observe(renderHost);

window.addEventListener('resize', scheduleGameResize);
window.addEventListener('pageshow', scheduleGameResize);
screen.orientation?.addEventListener('change', scheduleGameResize);

scheduleGameResize();
```

Configure a capped device pixel ratio separately, during initialization or when the quality level changes:

```ts
const renderDpr = Math.min(window.devicePixelRatio || 1, 1.5);

renderer.setPixelRatio(renderDpr);
composer.setPixelRatio(renderDpr);
```

These are recommended starting values, not universal performance thresholds:

| Phone quality tier | Render DPR | Bloom | Target frame rate |
|---|---:|---|---:|
| Low | 1.0 | Reduced or disabled | 30 FPS |
| Medium | 1.25 | Reduced resolution | 30–45 FPS |
| High | 1.5 | Enabled | 45–60 FPS |

Do not multiply dimensions by DPR manually when also using the renderer and composer's pixel-ratio APIs.

Avoid connecting every `visualViewport.resize` event directly to `composer.setSize()`. That event is better reserved for placement of the chat and other keyboard-sensitive elements.

For the Christmas tree, prioritize a stable glow and consistent character movement over maximizing pixel density. A stable 30–45 FPS is preferable to an intermittent 60 FPS followed by thermal throttling.

---

## Audio unlock on iPhone and Android

### The important ordering rule

The initial **Bắt đầu** button should initiate audio unlock and fullscreen while still inside the original trusted user interaction.

Do not do this:

```ts
// Incorrect ordering for reliable gesture-sensitive operations.
playButton.onclick = async () => {
  await loadAllModels();
  await connectWebSocket();
  await audioContext.resume();
  await appRoot.requestFullscreen();
};
```

Long asynchronous work can lose the activation window. Fullscreen also consumes user activation under the standard; Safari 27.3 specifically fixed activation consumption for `requestFullscreen()`. ([fullscreen.spec.whatwg.org](https://fullscreen.spec.whatwg.org/))

Instead:

```ts
import * as THREE from 'three';

const playButton = document.querySelector<HTMLButtonElement>('#play')!;

playButton.addEventListener('click', () => {
  // All gesture-sensitive calls begin synchronously.
  const audio = THREE.AudioContext.getContext();

  void audio.resume().catch(() => {
    showAudioEnableButton();
  });

  void enterImmersiveMode();
  void gameWakeLock.start();

  // Independent asynchronous game startup.
  void startVillage();
});
```

`THREE.AudioContext.getContext()` returns the shared native context used by the engine. Avoid accidentally creating an unrelated context solely for unlocking audio. ([threejs.org](https://threejs.org/docs/pages/AudioContext.html))

Chrome has enforced Web Audio autoplay restrictions since Chrome 71. Google's game-specific autoplay recommendations explicitly support resuming the context from a user interaction. ([developer.chrome.com](https://developer.chrome.com/blog/autoplay?utm_source=openai))

### iPhone Silent Mode is a separate issue

A successful `AudioContext.resume()` does **not** necessarily mean the player can hear the Christmas music.

WebKit reports describe Web Audio being treated as ambient audio on iOS, meaning the Ring/Silent setting can silence game sounds even when ordinary media playback remains audible. WebKit engineers have recommended the Audio Session `playback` type as a possible solution. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=252746&utm_source=openai))

The Audio Session API is available in Safari from 16.4 according to MDN compatibility data, but it remains experimental and is not a universally supported cross-browser API. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Navigator.json))

```ts
interface OptionalAudioSession {
  type: 'auto' | 'ambient' | 'playback' | 'play-and-record';
}

function setAudioSession(
  type: OptionalAudioSession['type']
): void {
  const nav = navigator as Navigator & {
    audioSession?: OptionalAudioSession;
  };

  try {
    if (nav.audioSession) nav.audioSession.type = type;
  } catch {
    // Audio Session is optional.
  }
}
```

Recommended application policy:

| Player action | Audio session policy |
|---|---|
| Opens page | Default `auto`; no unsolicited music |
| Explicitly enables music | Optionally use `playback` |
| Enables microphone | Return to `auto` before capture, or test `play-and-record` |
| Voice chat active | `auto` or `play-and-record` |
| Stops voice and wants music | Optionally restore `playback` after stopping mic tracks |
| Leaves game | Restore `auto` |

**Do not permanently force `playback` while using the microphone.** The Audio Session specification's microphone rules distinguish `auto` and `play-and-record` from playback-only operation. ([w3c.github.io](https://w3c.github.io/audio-session/))

Changing audio session categories may also affect other audio applications, output routes and perceived volume. Test with wired headphones, Bluetooth earbuds and the built-in speaker.

Provide an understandable fallback:

> 🔊 Không nghe thấy nhạc? Hãy tăng âm lượng hoặc tắt chế độ im lặng trên điện thoại nhé.

### Recovery after app switching

On iOS Safari, an audio context may enter the `interrupted` state when the application is backgrounded or the phone is locked. MDN documents this behavior explicitly. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state))

```ts
function resumeGameAudio() {
  const context = THREE.AudioContext.getContext();

  if (context.state !== 'running' && context.state !== 'closed') {
    void context.resume().catch(showAudioEnableButton);
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && musicEnabled) {
    resumeGameAudio();
  }
});

soundButton.addEventListener('click', () => {
  if (!voiceActive) setAudioSession('playback');
  resumeGameAudio();
});
```

Keep an explicit **Bật âm thanh** button available if automatic recovery does not work. Preserve intentional player mute preferences.

A 2026 WebKit bug report also describes silent media after brief backgrounding despite apparently successful playback states. Treat the recovery button as a practical requirement rather than assuming one successful initialization lasts forever. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=323022&utm_source=openai))

---

## WebRTC microphone permissions

### What works in Safari

Safari has supported WebRTC and `getUserMedia()` since Safari 11 / iOS 11. Capture requires a secure context and appropriate user permission. ([webkit.org](https://webkit.org/blog/7763/a-closer-look-into-webrtc/?utm_source=openai))

For this project's VPS deployment:

- Serve the main document over valid HTTPS.
- Use `wss://` for room signaling.
- Prefer a top-level page rather than embedding the game inside an iframe.
- Avoid restrictive `Permissions-Policy` headers that unintentionally disable the microphone.
- Do not request camera access for a voice-only game.
- Do not ask for microphone permission merely because someone opened the invitation.

Recommended optional HTTP header for an exclusively same-origin application:

```http
Permissions-Policy: microphone=(self), camera=(), fullscreen=(self), screen-wake-lock=(self)
```

Adjust the policy if the architecture later uses embedded origins.

### Microphone opt-in UX

The initial button enters the village. A separate microphone button starts voice chat.

```html
<button id="enable-voice" type="button">
  🎙️ Bật trò chuyện thoại
</button>

<p id="voice-status" role="status"></p>

<audio id="remote-voice" autoplay></audio>
```

```ts
const voiceButton = document.querySelector<HTMLButtonElement>(
  '#enable-voice'
)!;

const voiceStatus = document.querySelector<HTMLElement>(
  '#voice-status'
)!;

let localVoice: MediaStream | null = null;
let voiceRequestPending = false;
let voiceRequestGeneration = 0;

async function enableVoice() {
  if (voiceRequestPending || localVoice) return;

  if (!window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia ||
      !('RTCPeerConnection' in window)) {
    voiceStatus.textContent =
      'Hãy mở bằng Safari hoặc Chrome để dùng mic nhé.';
    return;
  }

  const generation = ++voiceRequestGeneration;
  voiceRequestPending = true;
  voiceStatus.textContent = 'Đang chờ quyền truy cập micro…';

  setAudioSession('auto');
  resumeGameAudio();

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: false,
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    if (generation !== voiceRequestGeneration) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }

    localVoice = stream;
    const [track] = stream.getAudioTracks();

    track.addEventListener('ended', () => {
      if (localVoice !== stream) return;
      localVoice = null;
      voiceStatus.textContent = 'Micro đã ngắt. Chạm để kết nối lại.';
    });

    // Existing WebRTC signaling / sender integration.
    await attachLocalVoiceTrack(track, stream);

    if (generation !== voiceRequestGeneration) return;
    voiceStatus.textContent = 'Micro đang bật';
  } catch (error) {
    if (generation !== voiceRequestGeneration) return;

    localVoice?.getTracks().forEach(track => track.stop());
    localVoice = null;

    const name = error instanceof DOMException ? error.name : '';

    switch (name) {
      case 'NotAllowedError':
        voiceStatus.textContent =
          'Chưa được cấp quyền micro. Kiểm tra cài đặt trình duyệt nhé.';
        break;
      case 'NotFoundError':
        voiceStatus.textContent = 'Không tìm thấy micro.';
        break;
      case 'NotReadableError':
        voiceStatus.textContent =
          'Không thể sử dụng micro lúc này. Hãy thử lại nhé.';
        break;
      default:
        voiceStatus.textContent =
          'Chưa thể bật thoại. Mình vẫn nhắn tin được nhé ❤️';
    }
  } finally {
    if (generation === voiceRequestGeneration) {
      voiceRequestPending = false;
    }
  }
}

voiceButton.addEventListener('click', () => {
  void enableVoice();
});
```

`attachLocalVoiceTrack()` is the integration point with the game's existing `RTCPeerConnection`. It should reuse an appropriate audio sender when reconnecting rather than accumulating duplicate audio senders.

A microphone permission request can remain pending indefinitely if the user ignores the prompt. Therefore, never make joining the room depend on `await getUserMedia()`. After a reasonable delay, allow the player to continue with text chat and cancel their intent to join voice. Stop any stream that arrives after cancellation. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia))

### Mute versus disconnect

```ts
function setMicrophoneMuted(muted: boolean) {
  localVoice?.getAudioTracks().forEach(track => {
    track.enabled = !muted;
  });
}

function disconnectVoice() {
  voiceRequestGeneration++;
  voiceRequestPending = false;

  localVoice?.getTracks().forEach(track => track.stop());
  localVoice = null;

  // Also detach/replace the outgoing RTCRtpSender track.
  setAudioSession(musicEnabled ? 'playback' : 'auto');
  voiceStatus.textContent = 'Micro đã tắt';
}
```

Disabling a microphone track is a reversible mute. Stopping the track releases that capture track and requires obtaining another track if voice is enabled again. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/stop))

Make this difference clear in the UI. The player should always know whether the microphone is active.

### Receiving the other person's voice

```ts
const remoteVoice = document.querySelector<HTMLAudioElement>(
  '#remote-voice'
)!;

peerConnection.addEventListener('track', (event) => {
  if (event.track.kind !== 'audio') return;

  remoteVoice.srcObject =
    event.streams[0] ?? new MediaStream([event.track]);

  void remoteVoice.play().catch(() => {
    showRemoteAudioEnableButton();
  });
});

remoteAudioButton.addEventListener('click', () => {
  void remoteVoice.play().catch(showRemoteAudioEnableButton);
});
```

WebKit permits autoplay of incoming `MediaStream` media in certain circumstances, notably when the page is already capturing or playing audio. A receive-only player who denied microphone permission may still require an explicit playback interaction. ([webkit.org](https://webkit.org/blog/7763/a-closer-look-into-webrtc/?utm_source=openai))

The recovery label should be distinct from the microphone label:

- **Bật micro** — transmit my voice.
- **Nghe giọng người thương** — enable incoming voice playback.

Turning on someone's speaker should not silently turn on their microphone.

### In-app browser microphone limitations

There are two permission layers in many embedded browser environments:

1. The native application's own OS-level microphone permission.
2. The web-origin capture permission exposed by its embedded browser.

On iOS, WebKit made `getUserMedia()` available to qualifying WKWebView hosts beginning with iOS 14.3. The embedding application can manage capture permission decisions through `WKUIDelegate`. ([webkit.org](https://webkit.org/blog/11353/mediarecorder-api/?utm_source=openai))

On Android, the host application controls permission handling through `WebChromeClient.onPermissionRequest()`. It also controls fullscreen presentation through `onShowCustomView()`. If the fullscreen callback is not implemented, the WebView does not honor the webpage's fullscreen request. ([developer.android.com](https://developer.android.com/reference/android/webkit/WebChromeClient?utm_source=openai))

This explains why the same game can work perfectly in Chrome but fail inside an application installed on the same phone.

**Do not assume that granting Zalo or Messenger microphone access for native calls grants microphone access to arbitrary websites opened inside them.**

A November 24, 2026 WebKit report also describes a Home Screen app on iOS 27.2.1 refusing a

 new media permission request after opening and dismissing an external link. The reproducible test involved granting microphone access first and subsequently requesting camera access, although the reporter also observed microphone failures after cached permission expired. Force-quitting and reopening the Home Screen app cleared the condition. This is an **open bug report**, not evidence that all iOS 27 Home Screen apps have broken microphones. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=332895&utm_source=openai))

Another report, dated October 12, 2026, documents microphone and camera permissions being requested again on every cold launch of a Home Screen web app, even when the same origin has persistent permission in Safari. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=327237&utm_source=openai))

For this project:

- Keep the game's help, settings, and instructions inside the same document wherever practical.
- Do not automatically request microphone access during startup or reconnection.
- Do not display a permanent error simply because permission was granted on a previous visit but is required again.
- Provide a **Thử lại** button and a text-only fallback.
- If an installed iOS app repeatedly fails without showing a permission prompt, suggest closing and reopening the app, then trying the original link in Safari.

### Handle microphone requests that never complete

A less obvious problem: `getUserMedia()` can remain pending indefinitely if a user ignores the permission dialog. The application must not wait for that promise before letting the couple enter the village. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia))

Use a cancellable *application-level* request. The browser permission request itself cannot necessarily be cancelled, so stop any stream that arrives after the player has cancelled or left the room.

```ts
let micRequestGeneration = 0;
let micPending = false;
let localMic: MediaStream | undefined;

export async function enableMic(): Promise<MediaStream | null> {
  if (localMic?.getAudioTracks().some(t => t.readyState === 'live')) {
    return localMic;
  }

  if (micPending || document.hidden) return null;

  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    showMicError('Trình duyệt này không hỗ trợ micro.');
    return null;
  }

  const generation = ++micRequestGeneration;
  micPending = true;
  showMicStatus('Đang chờ cấp quyền micro…');

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });

    if (generation !== micRequestGeneration || document.hidden) {
      stream.getTracks().forEach(track => track.stop());
      return null;
    }

    localMic = stream;

    for (const track of stream.getAudioTracks()) {
      track.addEventListener('ended', () => {
        if (localMic === stream) {
          localMic = undefined;
          showMicStatus('Micro đã ngắt. Chạm để kết nối lại.');
        }
      });
    }

    return stream;
  } catch (error) {
    if (generation !== micRequestGeneration) return null;

    const name = error instanceof DOMException ? error.name : '';

    switch (name) {
      case 'NotAllowedError':
        showMicError('Chưa được cấp quyền micro. Bạn vẫn có thể nhắn tin.');
        break;
      case 'NotFoundError':
        showMicError('Không tìm thấy micro.');
        break;
      case 'NotReadableError':
        showMicError('Không thể sử dụng micro lúc này. Hãy thử lại.');
        break;
      default:
        showMicError('Không thể bật micro. Hãy thử lại.');
    }

    return null;
  } finally {
    if (generation === micRequestGeneration) micPending = false;
  }
}

export function disableMic(): void {
  ++micRequestGeneration;
  micPending = false;
  localMic?.getTracks().forEach(track => track.stop());
  localMic = undefined;
  showMicStatus('Micro đã tắt');
}
```

Here, `showMicStatus()` and `showMicError()` are application UI callbacks. Connect the returned stream to the WebRTC sender only if the relevant room and peer connection are still active.

If the WebRTC implementation has already negotiated an audio transceiver capable of sending, use its existing sender rather than repeatedly creating additional audio tracks:

```ts
const stream = await enableMic();

if (stream && currentPeerConnection === pc) {
  try {
    await audioTransceiver.sender.replaceTrack(
      stream.getAudioTracks()[0]
    );
    showMicStatus('Micro đang bật');
  } catch {
    disableMic();
    showMicError('Không thể kết nối cuộc gọi.');
  }
}
```

For a temporary mute, set `track.enabled = false`. For an explicit microphone shutdown or room exit, stop the capture tracks and detach them from the sender with `replaceTrack(null)` where applicable. These operations serve different purposes. ([w3.org](https://www.w3.org/TR/mediacapture-streams/))

**Important:** `NotAllowedError` does not prove that the player deliberately denied permission. Browser policy, embedding restrictions, or a platform failure can produce the same exception. A July 17, 2026 WebKit report, for example, documented an iOS 26 audio-device reset resulting in `NotAllowedError` despite existing microphone permission. A fix subsequently landed in WebKit, including a Safari branch commit on September 8, 2026. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=319706&utm_source=openai))

---

## Browser-specific decision tree for production

Implement the following as one capability-driven state machine, not as separate game builds.

### A. iPhone Safari

**Relevant targets:** iOS 18.x, 26.x, and 27.x, including Safari 27.3 released December 14, 2026. There was no public iOS 19 release between iOS 18 and iOS 26. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/browsers/safari_ios.json))

```text
Open invitation in Safari
│
├─ Already launched as a Home Screen web app?
│  ├─ YES → Hide installation instructions
│  │        Use standalone viewport and safe-area layout
│  └─ NO  → Offer Add to Home Screen or Play Now
│
├─ Portrait?
│  ├─ YES → Show rotate guidance
│  │        Suggest disabling Portrait Orientation Lock
│  └─ NO  → Continue
│
├─ Player taps Bắt đầu
│  ├─ Unlock game audio
│  ├─ Request screen wake lock if supported
│  ├─ Join room
│  └─ Start rendering
│
└─ Player explicitly taps Bật micro
   ├─ Granted → Send voice
   └─ Failed  → Explain recovery; retain text chat
```

Do not display a button promising true fullscreen when the game wrapper cannot enter it. The current compatibility data still limits Safari's arbitrary-element Fullscreen API on iOS devices to iPad, and an October 24, 2026 report specifically reproduced the limitation on an iPhone 17 running iOS 27.0. Safari 27.3's release notes do not announce removal of this restriction. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Element.json))

For players who do not want to install the app, offer a small optional tip:

> Muốn có thêm không gian chơi? Trong Safari, mở menu trang rồi chọn Ẩn thanh công cụ.

Apple documents the manual **Hide Toolbar** command on both iOS 26 and 27. This is preferable to unreliable scroll manipulation. ([support.apple.com](https://support.apple.com/guide/iphone/customize-your-safari-settings-iphb3100d149/27/ios/27?utm_source=openai))

### B. Chrome, Edge and Firefox on iPhone

Current version references for the test matrix:

| Browser | December 2026 version reference |
|---|---|
| Chrome for iOS | 160.0.8195.43 — December 15 ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/12/?hl=en&utm_source=openai)) |
| Edge for iOS | 159.0.4402.56 — December 14 ([learn.microsoft.com](https://learn.microsoft.com/en-au/deployedge/microsoft-edge-relnotes-security?utm_source=openai)) |
| Firefox for iOS | 162.1 — December 14 ([github.com](https://github.com/mozilla-mobile/firefox-ios/releases?utm_source=openai)) |

For the WebKit-based versions relevant to this Vietnamese deployment, use the iPhone fallback path.

There is particularly strong evidence for Chrome: Chromium's current iOS source explicitly enables its Fullscreen API implementation only for tablet form factors. Firefox's own May 2026 issue tracker also documents problems with non-video fullscreen on iOS devices. ([raw.githubusercontent.com](https://raw.githubusercontent.com/chromium/chromium/main/ios/chrome/browser/web/model/chrome_web_client.mm))

```text
iPhone + third-party browser
│
├─ Can the actual game wrapper request fullscreen?
│  ├─ YES → Permit an attempt from a player gesture
│  └─ NO  → Normal viewport mode
│
├─ Landscape → Play immediately
├─ Portrait  → Rotate guidance
│
└─ Wants an app-like experience?
   └─ Offer Home Screen instructions or copy link to Safari
```

**Do not tell an iPhone user to install Chrome specifically to obtain Android-style fullscreen.**

Also avoid relying exclusively on the value of `screen.orientation.type` inside the orientation event handler. WebKit has an open report concerning stale orientation values in non-Safari WKWebViews, including Chrome and Firefox on iOS. Re-evaluate the measured game container after layout. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=277878&utm_source=openai))

### C. Android Chrome

**Relevant stable target:** Chrome 159.0.8154.107, released December 15, 2026. Chrome 160.0.8195.60 was also rolling out to a small percentage of Android users on December 16. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/?amp=1&utm_source=openai))

This is the primary true-fullscreen path.

```text
Open invitation
│
├─ Already in display-mode: fullscreen?
│  ├─ YES → Skip element fullscreen request
│  │        Attempt landscape lock if necessary
│  └─ NO  → Wait for Bắt đầu gesture
│
├─ Gesture
│  ├─ Start/resume audio without awaiting it
│  └─ Request fullscreen on game wrapper
│
├─ Fullscreen succeeded?
│  ├─ YES → Attempt screen.orientation.lock('landscape')
│  │        Resize renderer, composer, camera and HUD
│  └─ NO  → Continue in normal viewport
│
├─ Still portrait?
│  └─ Show rotate overlay
│
└─ Fullscreen exited?
   └─ Offer Vào lại toàn màn hình; do not force re-entry
```

A useful implementation detail from Chromium's source: the Android orientation delegate requires fullscreen, and the provider accepts either an actual fullscreen state or a fullscreen display mode. It does **not** treat ordinary `standalone` display mode as automatically equivalent to fullscreen. ([raw.githubusercontent.com](https://raw.githubusercontent.com/chromium/chromium/main/content/browser/screen_orientation/screen_orientation_delegate_android.cc))

This makes the manifest setting `"display": "fullscreen"` especially relevant for the Android installation path.

### D. Samsung Internet / Samsung Browser

**Relevant target:** Samsung Browser 31.0, listed as current following its September 23, 2026 release; also test 30.0, which shipped May 11, 2026. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/browsers/samsunginternet_android.json))

Follow the Android Chrome decision tree, but keep fullscreen, orientation locking and wake lock as three independently fallible capabilities.

Both fullscreen and orientation locking are represented as supported in the browser compatibility data. That is not a guarantee that every Samsung firmware version, browser setting, multi-window configuration, or foldable posture will permit the requested combination. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Element.json))

Test these specifically:

- Samsung gesture navigation versus three-button navigation.
- Browser toolbar expanded and collapsed.
- Samsung keyboard versus Gboard.
- Portrait-locked system settings.
- Galaxy Z Flip cover/inner display transitions, if available.
- Split-screen or pop-up window mode.

If orientation locking rejects, **retain fullscreen**. Fullscreen landscape achieved through manual rotation is still an excellent experience.

### E. Zalo, Facebook and Messenger on iPhone

As of December 17, the Vietnamese App Store listings provide useful concrete test-build references:

| Host application | iOS version reference |
|---|---|
| Zalo | 26.12.02 ([apps.apple.com](https://apps.apple.com/vn/app/zalo/id579523206)) |
| Messenger | 590.0.0 ([apps.apple.com](https://apps.apple.com/vn/app/messenger/id454638411)) |
| Facebook | 590.1.0 ([apps.apple.com](https://apps.apple.com/vn/app/facebook/id284882215)) |

These are **host application versions**, not browser-engine version guarantees.

```text
Invitation opens inside a suspected in-app browser
│
├─ Show lightweight landing page
│  ├─ Mở bằng Safari
│  ├─ Sao chép liên kết
│  └─ Vẫn chơi ở đây
│
├─ User opens externally
│  └─ Continue through Safari flow
│
└─ User chooses to stay
   ├─ Check WebGL2 availability
   ├─ Use viewport-filling mode
   ├─ Offer manual rotation
   ├─ Attempt audio only after gesture
   └─ Attempt microphone only on explicit request
```

If an embedded browser is physically restricted to portrait by its host, rotating the phone may never change the viewport. The overlay must therefore include the external-browser escape route, not merely a spinning phone icon.

Suggested Vietnamese copy:

> **Cùng mở món quà này nhé! 🎄**
>
> Để chơi ngang màn hình và trò chuyện bằng giọng nói ổn định hơn, hãy mở liên kết bằng Safari.
>
> Nhấn **⋯** hoặc nút chia sẻ, rồi chọn mở bằng trình duyệt. Nếu không thấy, hãy sao chép liên kết và dán vào Safari.

Do not depend on a particular menu label remaining unchanged across host updates.

### F. Zalo, Facebook and Messenger on Android

```text
Suspected embedded browser
│
├─ Offer Mở bằng Chrome
│  ├─ User-triggered intent:// link succeeds → Chrome flow
│  └─ Blocked / unsupported → Manual menu or copy link
│
└─ Vẫn chơi ở đây
   ├─ Test WebGL2
   ├─ Attempt fullscreen only if exposed and enabled
   ├─ Attempt lock only after fullscreen is confirmed
   ├─ Test audio playback independently
   └─ Provide text-only fallback if capture fails
```

Meta documents that Facebook Android can use its own Chromium-based WebView, independently updated from the system WebView. Consequently, the installed Chrome version is not sufficient to determine Facebook's embedded-browser capabilities. ([engineering.fb.com](https://engineering.fb.com/2022/09/30/android/launching-a-new-chromium-based-webview-for-android/?utm_source=openai))

Chrome's Android intent documentation also establishes that application launches can be blocked without a user gesture. An `intent://` link should be an optional convenience, not an automatic redirect or the only way to proceed. ([developer.chrome.com](https://developer.chrome.com/docs/android/intents))

**Evidence limitation:** I could not verify an authoritative, version-by-version public compatibility matrix for arbitrary-element fullscreen, orientation locking, and microphone permissions inside current Zalo, Messenger and Facebook embedded browsers. The underlying WebView documentation explains the restrictions, but it cannot establish the configuration chosen by every host build. Those results require physical-device testing.

---

## Integration: keep presentation state separate from game state

One of the most important architectural decisions is that the game should never maintain a single boolean such as `isFullscreen` as its definition of whether a player is ready.

The following states are independent:

```ts
type PresentationState = {
  displayMode: 'browser' | 'minimal-ui' | 'standalone' | 'fullscreen';
  elementFullscreen: boolean;
  landscape: boolean;
  orientationLocked: boolean;
  wakeLockHeld: boolean;
  keyboardOpen: boolean;
  visible: boolean;
  likelyEmbedded: boolean;
};

type AudioState = {
  contextRunning: boolean;
  incomingVoicePlaying: boolean;
  microphone: 'off' | 'pending' | 'on' | 'blocked' | 'error';
};

type RoomState = {
  connected: boolean;
  peerPresent: boolean;
  voiceConnected: boolean;
};
```

For example, a perfectly valid iPhone session might have:

```ts
{
  displayMode: 'standalone',
  elementFullscreen: false,
  landscape: true,
  orientationLocked: false,
  wakeLockHeld: true,
  keyboardOpen: false,
  visible: true,
  likelyEmbedded: false,
}
```

That player should receive the complete game experience.

The Web Application Manifest specification explicitly distinguishes the applied display mode from the manifest's requested display mode. Its December 4, 2026 draft documents the fallback chain and the `display-mode` media feature. ([w3.org](https://www.w3.org/TR/appmanifest/))

### Recommended startup sequence

```ts
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape') => Promise<void>;
};

const gameRoot = document.querySelector<HTMLElement>('#game')!;

function fullscreenPresentation(): boolean {
  return Boolean(document.fullscreenElement) ||
    matchMedia('(display-mode: fullscreen)').matches;
}

async function tryLandscapeLock(): Promise<boolean> {
  const orientation = screen.orientation as
    | LockableOrientation
    | undefined;

  if (!fullscreenPresentation() || !orientation?.lock) {
    return false;
  }

  try {
    await orientation.lock('landscape');
    return true;
  } catch {
    return false;
  }
}

async function enterGamePresentation(): Promise<void> {
  if (!fullscreenPresentation() &&
      document.fullscreenEnabled &&
      typeof gameRoot.requestFullscreen === 'function') {
    try {
      await gameRoot.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      // Keep playing in the browser viewport.
    }
  }

  // Layout must not depend on the lock promise resolving.
  scheduleViewportUpdate();

  void tryLandscapeLock().then(locked => {
    presentation.orientationLocked = locked;
    scheduleViewportUpdate();
  });
}

startButton.addEventListener('click', () => {
  // Invoke activation-sensitive operations in the original gesture.
  if (audioContext.state !== 'running') {
    void audioContext.resume().catch(showAudioRetry);
  }

  void enterGamePresentation();

  // Independent operations: never block startup on these.
  void requestGameWakeLock();
  void joinRoom();
  startGameLoop();
}, { once: true });
```

The snippet assumes the earlier viewport, audio, room and wake-lock helpers are available. Keep the retry and fullscreen-recovery buttons separate from `startButton`, so pressing them cannot start a second render loop or create a duplicate room connection.

The Fullscreen Living Standard, updated November 13, 2026, specifies transient activation and its consumption during a fullscreen request. The November 30 Screen Orientation draft also distinguishes orientation-lock preconditions from the orientation itself. ([fullscreen.spec.whatwg.org](https://fullscreen.spec.whatwg.org/))

### Recovery after app switching

Mobile browsers can suspend or discard pages. Chrome's lifecycle documentation was updated October 16, 2026, and explicitly warns developers about suspension and resource-driven discarding. ([developer.chrome.com](https://developer.chrome.com/docs/web-platform/page-lifecycle-api))

Use this recovery policy:

| Event | Required game behavior |
|---|---|
| `visibilitychange` → hidden | Clear joystick input; stop sending movement; pause expensive rendering; release unnecessary wake lock. |
| `visibilitychange` → visible | Re-measure layout; reset simulation delta; verify room and peer connection; reacquire wake lock if desired. |
| `fullscreenchange` → exited | Clear active touches; recompute viewport; offer fullscreen recovery without forcing it. |
| `orientation.change` | Schedule a layout measurement rather than assuming final dimensions are already correct. |
| `visualViewport.resize` | Reposition chat and visible UI; avoid rebuilding the environment. |
| `visualViewport.scroll` | Follow keyboard-induced viewport offsets where necessary. |
| `pagehide` | Stop outgoing input and dispose of capture resources as appropriate. |
| `pageshow` | Reconcile the page with the current room snapshot, including after back/forward restoration. |
| `pointercancel` / `lostpointercapture` | Immediately release the affected joystick, camera or action pointer. |
| Microphone track `ended` | Return to an explicit microphone retry state. |
| Audio interruption | Show a tap-to-resume action if playback cannot recover automatically. |

Never simulate several seconds of missed character movement when returning from the background.

```ts
const MAX_FRAME_DELTA = 0.05; // 50 ms
let previousFrame = performance.now();

function getFrameDelta(now: number) {
  const delta = Math.max(0, (now - previousFrame) / 1000);
  previousFrame = now;
  return Math.min(delta, MAX_FRAME_DELTA);
}

document.addEventListener('visibilitychange', () => {
  clearAllTouchInputs();
  sendNeutralMovement();

  if (!document.hidden) {
    previousFrame = performance.now();
    scheduleViewportUpdate();
    reconcileRoomState();
  }
});
```

For multiplayer, `sendNeutralMovement()` should be a best-effort action. The authoritative room server should independently expire stale movement input if a phone disappears before delivering the final message.

---

## Physical-device acceptance test plan

Desktop responsive emulation is insufficient for this lane. In fact, Chromium's orientation implementation contains a specific DevTools-emulation path that can bypass the usual delegate checks and immediately report success. A passing desktop emulation test therefore does not establish that a real Android phone will lock successfully. ([raw.githubusercontent.com](https://raw.githubusercontent.com/chromium/chromium/main/content/browser/screen_orientation/screen_orientation_provider.cc))

### Minimum device matrix

| Priority | Device or environment | What must be verified |
|---|---|---|
| P0 | The actual two phones the couple will use | Complete invitation-to-gameplay journey, together over the internet. |
| P0 | iPhone Safari 26.x or 27.3 | Landscape viewport, browser chrome, audio, voice, keyboard. |
| P0 | Same iPhone, Home Screen installation | Standalone appearance, relaunch, permissions and wake lock. |
| P0 | Android Chrome 159/160 | True fullscreen, landscape lock, keyboard, Back gesture and recovery. |
| P0 | Zalo on both phones | Invitation opening, external-browser handoff, copy-link fallback. |
| P0 | Messenger on both phones | Same tests, including microphone behavior. |
| P1 | Samsung Browser 30/31 | Fullscreen, lock, gesture navigation, Samsung keyboard. |
| P1 | Facebook in-app browser | External handoff and uninterrupted fallback gameplay. |
| P1 | Chrome/Edge/Firefox on iPhone | Correct capability detection and no misleading fullscreen button. |
| P1 | Older iPhone running iOS 18.x | Compatibility floor, including Home Screen wake-lock differences before 18.4. |
| P2 | Foldables, split-screen and unusual aspect ratios | Layout recovery and graceful orientation-lock failure. |

### Interaction tests

Perform these in a production build served from the actual HTTPS domain, not only through the Vite development server.

#### Fullscreen and orientation

- [ ] Open in portrait orientation with system rotation enabled.
- [ ] Open in portrait with Portrait Orientation Lock enabled.
- [ ] Enter the game already holding the phone horizontally.
- [ ] Rotate from portrait to landscape and back five times.
- [ ] Test both landscape directions, including the notch on opposite sides.
- [ ] Press Android Back while fullscreen.
- [ ] Exit fullscreen through browser UI.
- [ ] Re-enter fullscreen using the recovery button.
- [ ] Verify no duplicate game loop, WebSocket connection or microphone stream is created.
- [ ] Confirm the game remains playable when fullscreen and orientation lock both fail.

#### Touch controls

- [ ] Hold the movement joystick while rotating the camera with another finger.
- [ ] Jump while continuing both movement and camera control.
- [ ] Rapidly double-tap jump.
- [ ] Place two fingers on the game surface and attempt a pinch.
- [ ] Hold a control for at least five seconds.
- [ ] Begin a swipe near each system navigation edge.
- [ ] Open Control Center or the notification shade while moving.
- [ ] Confirm the character stops immediately after gesture cancellation.
- [ ] Verify no accidental page refresh, text selection or long-press callout during ordinary gameplay.

#### Chat and keyboard

- [ ] Open chat while moving; the character must stop.
- [ ] Type Vietnamese with diacritics using the native keyboard.
- [ ] Test Gboard and Samsung Keyboard where available.
- [ ] Send an emoji and a multiline message.
- [ ] Verify the Send and Close buttons remain above the keyboard.
- [ ] Rotate while editing a message.
- [ ] Close the keyboard without sending.
- [ ] Confirm the previous message draft is preserved.
- [ ] Confirm the camera and joystick return to their correct locations.
- [ ] Check that opening the keyboard does not produce a false rotate-device prompt.

A November 19, 2026 WebKit report documents an iOS 27 Home Screen app where a keyboard-open finger pan moved the entire page despite root `overflow: hidden`. The recorded visual viewport offset reached approximately 58–77 CSS pixels in that particular reproduction. This is a useful regression test for the chat overlay. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=332417))

#### Audio, microphone and interruptions

- [ ] Start the game with iPhone Silent Mode enabled.
- [ ] Start again with Silent Mode disabled.
- [ ] Test audio through speakers, wired earphones if applicable, and Bluetooth headphones.
- [ ] Allow microphone permission.
- [ ] Deny microphone permission and verify text chat continues working.
- [ ] Leave the permission request unanswered.
- [ ] Cancel the in-game microphone request before subsequently granting browser permission.
- [ ] Toggle microphone off and confirm capture ends when explicitly requested.
- [ ] Test incoming voice when the local microphone is off.
- [ ] Switch to Zalo or Messenger for 5 seconds, then 30 seconds, then two minutes.
- [ ] Receive a phone call or another audio interruption and return to the village.
- [ ] Close and relaunch the installed Home Screen app.
- [ ] Confirm microphone permission and audio playback recover without rejoining the room unnecessarily.

WebKit has documented differing Silent Mode behavior between Web Audio and HTML media elements, as well as reports of silent audio following background transitions even when the audio context reports itself as running. Test audible output, not merely API state. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=252746&utm_source=openai))

#### Wake lock and sustained use

- [ ] Leave both characters standing near the Christmas tree for longer than the phone's configured auto-lock timeout.
- [ ] Repeat in battery-saving mode.
- [ ] Background and restore the game several times.
- [ ] Confirm wake-lock rejection does not terminate gameplay.
- [ ] Run a continuous 20–30 minute session with bloom and voice enabled.
- [ ] Monitor heat, visible frame-rate degradation and battery consumption.
- [ ] Verify the wake lock is released when the player leaves the village.

---

## Recommended diagnostic overlay for development

Because this is hosted on the owner's VPS and the target players are known, a hidden diagnostics panel will save considerable debugging time when a problem occurs inside Zalo or another embedded browser without an accessible console.

Enable it only in development or through an explicit debug setting.

```ts
export function readPhoneDiagnostics() {
  const vv = window.visualViewport;
  const orientation = screen.orientation as
    | LockableOrientation
    | undefined;

  const nav = navigator as Navigator & {
    standalone?: boolean;
  };

  return {
    secure: window.isSecureContext,
    visible: document.visibilityState,
    layout: `${innerWidth} × ${innerHeight}`,
    visual: vv
      ? `${Math.round(vv.width)} × ${Math.round(vv.height)}`
      : 'Unavailable',
    visualOffset: vv
      ? `${Math.round(vv.offsetLeft)}, ${Math.round(vv.offsetTop)}`
      : 'Unavailable',
    visualScale: vv?.scale,
    dpr: devicePixelRatio,
    landscape: matchMedia('(orientation: landscape)').matches,
    orientationType: orientation?.type,
    angle: orientation?.angle,
    fullscreenAvailable:
      typeof gameRoot.requestFullscreen === 'function',
    fullscreenEnabled: Boolean(document.fullscreenEnabled),
    elementFullscreen: Boolean(document.fullscreenElement),
    fullscreenDisplay:
      matchMedia('(display-mode: fullscreen)').matches,
    standalone:
      matchMedia('(display-mode: standalone)').matches ||
      nav.standalone === true,
    orientationLockAvailable:
      typeof orientation?.lock === 'function',
    wakeLockAvailable: 'wakeLock' in navigator,
    microphoneAvailable:
      typeof navigator.mediaDevices?.getUserMedia === 'function',
    dynamicViewport: CSS.supports('height', '100dvh'),
    maxTouchPoints: navigator.maxTouchPoints,
  };
}
```

Add the following runtime fields from the actual game state:

- Current renderer drawing-buffer dimensions.
- Camera aspect ratio.
- Effective rendering pixel ratio.
- FPS and measured frame time.
- Last fullscreen error name.
- Last orientation-lock rejection name.
- Wake-lock sentinel state.
- Audio context state.
- Microphone track state.
- WebSocket connection state.
- WebRTC connection and ICE connection state.

The most useful debugging feature will be a **Sao chép thông tin chẩn đoán** button that copies this information as JSON.

Do not include invitation credentials, private room tokens, chat contents, SDP, ICE candidates, microphone recordings, or player names in a diagnostic report.

---

## Final implementation checklist

### Phase 1 — Required before sharing the gift

- [ ] Serve the entire application over valid HTTPS and use `wss://` for the room connection.
- [ ] Make the playable application a top-level document.
- [ ] Include `viewport-fit=cover` in the viewport metadata.
- [ ] Create one fullscreen-capable wrapper containing the WebGL canvas, HUD, joystick, chat, pause controls and recovery overlays.
- [ ] Build a responsive viewport-filling fallback that does **not** depend on the Fullscreen API.
- [ ] Implement `100dvh` with a measured fallback for older or problematic browser hosts.
- [ ] Keep controls inside all four safe-area insets; let only decorative scenery extend underneath cutouts.
- [ ] Implement a portrait rotate overlay with Vietnamese instructions and an external-browser escape route.
- [ ] Use Pointer Events and independent pointer IDs for joystick, camera and jump.
- [ ] Apply `touch-action: none` to gameplay input surfaces, not the entire chat interface.
- [ ] Disable selection and iOS touch callouts only where gameplay requires it.
- [ ] Apply root overscroll suppression without assuming that it disables every operating-system gesture.
- [ ] Clear movement and camera input on cancellation, blur, hidden state and UI transitions.
- [ ] Use the actual game container size to update renderer, composer and camera.
- [ ] Implement a gesture-driven Start screen that unlocks audio and attempts fullscreen where supported.
- [ ] Keep microphone permission independent from room entry.
- [ ] Provide text chat even when voice cannot be established.
- [ ] Test the real invitation through Zalo and Messenger on both intended phones.

The safe-area treatment is important on Android as well as iPhone: Chrome began rolling out edge-to-edge rendering from version 135 in 2025. And the Three.js renderer and composer both have explicit logical-size and pixel-ratio behavior that must remain synchronized. ([developer.chrome.com](https://developer.chrome.com/blog/edge-to-edge))

### Phase 2 — Strongly recommended for the intended experience

- [ ] Supply a web manifest with `display: fullscreen`, `orientation: landscape`, appropriate icons, and a stable application `id`.
- [ ] Keep Apple-specific Home Screen metadata for compatibility with older iOS versions.
- [ ] Test the status-bar appearance against the dark winter scene.
- [ ] Provide iOS Home Screen installation instructions with **Open as Web App** enabled.
- [ ] Preserve room selection across installation and external-browser handoff using an appropriate invitation/rejoin mechanism.
- [ ] Add Android's user-initiated Chrome intent option and a universal copy-link fallback.
- [ ] Detect suspected embedded browsers heuristically, but never make a user-agent match the sole admission criterion.
- [ ] Implement optional screen wake lock with release/reacquisition handling.
- [ ] Make the chat editor react to both visual viewport resize and offset changes.
- [ ] Separate keyboard layout from world-rendering resolution.
- [ ] Implement fullscreen exit recovery without automatic re-entry.
- [ ] Implement audio and microphone recovery after interruption.
- [ ] Display a clear microphone-active indicator and accessible mute control.
- [ ] Implement room reconnection with stale-input expiration.
- [ ] Add a performance fallback that reduces bloom or rendering resolution when necessary.

Apple's Safari 26 release documentation confirms that Home Screen web-app behavior is now the default installation choice, while the current manifest data still distinguishes iOS standalone support from true fullscreen display and manifest orientation enforcement. Safari 18.4, released March 31, 2025, is the important Home Screen wake-lock compatibility milestone. ([webkit.org](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/?utm_source=openai))

### Phase 3 — Polish

- [ ] Animated rotate-device illustration with a reduced-motion alternative.
- [ ] A small fullscreen-recovery button that fades when not needed.
- [ ] A contextual Safari toolbar-hiding tip.
- [ ] A first-run speaker test using a gentle Christmas bell sound.
- [ ] In-app diagnostics accessible from settings.
- [ ] Vietnamese error messages explaining what the player can actually do next.
- [ ] Persistent preferences for camera sensitivity, joystick size, music volume, effects volume and voice volume.
- [ ] A battery-saving mode for long conversations near the glowing tree.
- [ ] A final real-world test with one phone on Wi-Fi and the other on mobile data.

---

## Final recommendation for *Giáng sinh của hai ta*

Build the gift around **three equally supported presentation modes**:

| Mode | Environment | Intended experience |
|---|---|---|
| **Immersive** | Android Chrome / Samsung Browser with successful fullscreen | True fullscreen, landscape lock, unobstructed HUD, wake lock when granted. |
| **Standalone** | iPhone Home Screen web app | No ordinary Safari toolbar, manually rotated landscape, safe-area-aware controls. |
| **Browser** | iPhone Safari, third-party iOS browsers, restricted embedded browsers | Maximum available viewport, manual rotation, optional external-browser invitation. |

The same village, characters, room, movement system and chat should function in all three modes.

For the actual invitation, I would send a short message alongside the link:

> 🎄 **Giáng sinh của hai ta**
>
> Anh có một món quà nhỏ dành riêng cho hai đứa mình. ❤️
>
> Nếu mở từ Zalo hoặc Messenger, em nhớ mở bằng Safari trên iPhone hoặc Chrome trên Android nhé.
>
> Xoay ngang điện thoại, bật âm thanh rồi cùng anh khám phá ngôi làng Giáng sinh của chúng mình. ✨

And for the first screen of the game itself:

> **Giáng sinh của hai ta**
>
> Một ngôi làng nhỏ, một mùa Giáng sinh, và hai chúng mình.
>
> **[ Cùng bước vào nào 🎄 ]**

That button should start the best presentation mode the phone actually permits, without exposing technical decisions to the couple.

**The release criterion should not be “every browser enters true fullscreen.” That is not achievable through ordinary web APIs across these targets as of December 17, 2026. The release criterion should be that neither player is ever prevented from entering the village, seeing the other character, moving comfortably, or communicating because an optional browser capability failed.**

## Cited URLs

