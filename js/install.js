/* The site as an app: the install button, the steps for phones that have no such button, and the copy for offline use. */
(function () {
'use strict';
const { $, $$, ic, dialog, toast } = UI, ua = navigator.userAgent, web = /^https?:$/.test(location.protocol) && !UI.framed;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua), inside = /FBAN|FBAV|Instagram|Line\/|WhatsApp|Snapchat|; wv\)|Twitter/.test(ua);
const standalone = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true; let ask = null, done = false;
const can = () => web && !standalone() && !done;
/* Shows or hides everything that offers the app. */
const paint = () => $$('[data-install]').forEach(e => { e.hidden = !can(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; paint(); }); addEventListener('appinstalled', () => { done = true; ask = null; paint(); toast('The app is on your device'); });
const step = (n, t) => `<li><i>${n}</i><span>${t}</span></li>`, share = '<svg class="ic" viewBox="0 0 24 24" aria-label="Share"><path d="M12 15V3.5M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>', dots = '<svg class="ic" viewBox="0 0 24 24" aria-label="Menu"><path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="4"/></svg>';
function guide() {
  const L = inside ? ['Open it in your browser first', `This window belongs to another app, and it cannot install anything.`, [`Open the menu of this window ${dots}`, `Choose <b>Open in ${ios ? 'Safari' : 'Chrome'}</b>, or copy the address and open it there`, 'Then press <b>Install app</b> again']]
    : ios ? ['Put it on your iPhone or iPad', 'Apple has no install button, but it takes only three taps.', [`Tap <b>Share</b> ${share} in the browser bar. If you do not see it, open the menu ••• first`, 'Scroll down and tap <b>Add to Home Screen</b>', 'Tap <b>Add</b>. The K-maps icon is now on your home screen']]
    : android ? ['Put it on your phone', 'Your browser does it from its own menu.', [`Open the browser menu ${dots}`, 'Tap <b>Install app</b> or <b>Add to Home screen</b>', 'Confirm it. The K-maps icon is now on your phone']]
    : ['Install it on this computer', 'This works in Chrome and Edge.', ['Look for the install symbol at the right end of the address bar', 'Or open the browser menu and choose <b>Install</b>', 'On your phone, open this same address and press <b>Install app</b> there']];
  dialog(L[0], `<div class="getapp"><img src="icons/icon-192.png" width="76" height="76" alt=""><p>${L[1]}</p></div><ol class="isteps">${L[2].map((t, i) => step(i + 1, t)).join('')}</ol><p class="small">It is free, needs little space and works without internet.${ios ? ' The app keeps its own progress. To bring yours along, use "Copy progress" in the settings here and "Paste progress" there.' : ''}</p>`);
}
async function install() { if (!ask) return guide(); const e = ask; ask = null; try { await e.prompt(); const r = await e.userChoice; if (r.outcome === 'accepted') { done = true; paint(); } } catch (_) { guide(); } }
document.addEventListener('click', e => { if (e.target.closest('[data-install]')) install(); });
if (web && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* the site works without it */ }); navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'new-version') toast('A new version is ready. You see it at the next start.'); }); });
window.Install = { paint, can, guide };
})();
