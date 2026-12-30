'use strict';
{
// A short guided tour that points at the real buttons. Opens by itself on a first visit; "How it works" replays it.
const SEEN = 'road-atlas-v1-tour', $ = s => document.querySelector(s);
const STEPS = [
  { title: 'Welcome to your road atlas', text: 'Highlight the roads you loved or would skip, remember good stops, and plan your next trip. Here’s a quick look around.' },
  { at: ['#tools [data-tool=up]', '#tools [data-tool=down]'], title: 'Highlight a road', text: 'Press Good road or Bad road. Tap where the stretch starts, tap where it ends, then press Finish.' },
  { at: ['#tools [data-tool=stop]'], title: 'Remember a stop', text: 'Press Add a stop, then tap the spot on the map. Pick coffee, viewpoint, pit stop or another kind, and jot down a comment.' },
  { at: ['#navopen'], title: 'Plan a trip', text: 'Add your places in order. A bar shows the whole drive, with good stretches in green and ones to skip in pink.' },
  { at: ['#find'], title: 'See where you are', text: 'This drops a pin at your location. If you’re on a planned route, the bar shows how far along you are.' },
  { at: ['#navopen'], title: 'Before you lose signal', text: 'Once a route is planned, press Save trip for offline to keep its map and directions on this device. You can also open your stops in Google Maps.' },
  { at: ['#sheet', '#listview footer'], first: true, title: 'Your notes stay with you', text: 'They’re saved on this device only. Under your notes you can save a copy, add one from family, or press How it works to see this again.' }
];
const box = document.createElement('dialog');
box.id = 'tour';
box.setAttribute('aria-labelledby', 'tourhead');
box.innerHTML = `<div class="ring"></div><div class="card"><div aria-live="polite"><h2 id="tourhead"></h2><p></p></div>
  <div class="foot"><span></span><button type="button" class="plain" data-go="skip">Skip</button><button type="button" data-go="back">Back</button><button type="button" class="main" data-go="next" autofocus>Next</button></div></div>`;
document.body.append(box);
const ring = box.querySelector('.ring'), card = box.querySelector('.card'), button = go => box.querySelector(`[data-go=${go}]`);
let n = 0;

function place() {
  if (!box.open) return;
  const s = STEPS[n];
  let seen = (s.at || []).map(q => $(q)?.getBoundingClientRect()).filter(r => r?.width);
  if (s.first) seen = seen.slice(0, 1);
  const H = innerHeight, W = innerWidth, h = card.offsetHeight, w = card.offsetWidth;
  ring.hidden = !seen.length;
  box.classList.toggle('plainback', !seen.length);
  let x = (W - w) / 2, y = (H - h) / 2;
  if (seen.length) {
    const l = Math.min(...seen.map(r => r.left)) - 6, t = Math.max(2, Math.min(...seen.map(r => r.top)) - 6);
    const r = Math.max(...seen.map(r => r.right)) + 6, b = Math.min(H - 2, Math.max(...seen.map(r => r.bottom)) + 6);
    Object.assign(ring.style, { left: l + 'px', top: t + 'px', width: r - l + 'px', height: b - t + 'px' });
    x = (l + r - w) / 2;
    y = b + 14 + h < H ? b + 14 : t - 14 - h;
  }
  card.style.left = Math.max(12, Math.min(W - w - 12, x)) + 'px';
  card.style.top = Math.max(12, Math.min(H - h - 12, y)) + 'px';
}
function show(i) {
  n = i;
  box.querySelector('h2').textContent = STEPS[n].title;
  box.querySelector('p').textContent = STEPS[n].text;
  box.querySelector('.foot span').textContent = `${n + 1} of ${STEPS.length}`;
  const last = n === STEPS.length - 1;
  button('back').hidden = !n; button('skip').hidden = last;
  button('next').textContent = last ? 'Get started' : 'Next';
  if (!n || last) button('next').focus();   // the button just pressed may have been hidden
  place();
}
function open() {
  if ($('#panel').classList.contains('open')) $('#sheet').click();   // on a phone, uncover the map
  $('#panel').scrollTop = 0;
  box.showModal(); show(0);
}
box.onclick = e => {
  const go = e.target.closest('button')?.dataset.go;
  if (go === 'next' && n < STEPS.length - 1) show(n + 1);
  else if (go === 'back') show(n - 1);
  else if (go) box.close();
};
box.onclose = () => { try { localStorage.setItem(SEEN, '1'); } catch {} };
addEventListener('resize', place);
document.fonts?.ready.then(place);
if ($('#howto')) $('#howto').onclick = open;

let fresh = false;
try { fresh = !localStorage.getItem('road-atlas-v1') && !localStorage.getItem(SEEN); } catch {}
if (fresh) open();
}
