'use strict';
{
const $ = id => document.getElementById(id);
const KEY = 'road-atlas-v1';
const ROUTER = 'https://router.project-osrm.org/route/v1/driving/';
const CREDIT = { basic: '<a href="https://photon.komoot.io">Photon</a>', arcgis: 'Powered by <a href="https://www.esri.com">Esri</a>' };

const ICON = {
  thumb: 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
  coffee: 'M20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.11 0 2-.9 2-2V5c0-1.11-.89-2-2-2zm0 5h-2V5h2v3zM2 21h18v-2H2v2z',
  pit: 'M5.5 22v-7.5H4V9c0-1.1.9-2 2-2h3c1.1 0 2 .9 2 2v5.5H9.5V22h-4zM18 22v-6h3l-2.54-7.63C18.18 7.55 17.42 7 16.56 7h-.12c-.86 0-1.63.55-1.9 1.37L12 16h3v6h3zM7.5 6c1.11 0 2-.89 2-2s-.89-2-2-2-2 .89-2 2 .89 2 2 2zm9 0c1.11 0 2-.89 2-2s-.89-2-2-2-2 .89-2 2 .89 2 2 2z',
  view: 'M14 6l-3.75 5 2.85 3.8-1.6 1.2C9.81 13.75 7 10 7 10l-6 8h22L14 6z',
  food: 'M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z',
  fuel: 'M19.77 7.23l.01-.01-3.72-3.72L15 4.56l2.11 2.11c-.94.36-1.61 1.26-1.61 2.33 0 1.38 1.12 2.5 2.5 2.5.36 0 .69-.08 1-.21v7.21c0 .55-.45 1-1 1s-1-.45-1-1V14c0-1.1-.9-2-2-2h-1V5c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2v16h10v-7.5h1.5v5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V9c0-.69-.28-1.32-.73-1.77zM12 10H6V5h6v5z',
  up: 'M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z',
  close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  swap: 'M16 17.01V10h-2v7.01h-3L15 21l4-3.99h-3zM9 3L5 6.99h3V14h2V6.99h3L9 3z',
  here: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.94 3A9 9 0 0 0 13 3.06V1h-2v2.06A9 9 0 0 0 3.06 11H1v2h2.06A9 9 0 0 0 11 20.94V23h2v-2.06A9 9 0 0 0 20.94 13H23v-2h-2.06zM12 19a7 7 0 1 1 0-14 7 7 0 0 1 0 14z',
  spot: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
  save: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  other: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z'
};
const KINDS = { coffee: 'Coffee', pit: 'Pit stop', view: 'Viewpoint', food: 'Food', fuel: 'Gas', other: 'Other' };
const FILTERS = { all: 'All', up: 'Thumbs up', down: 'Thumbs down', road: 'Roads', stop: 'Stops' };
const COLOR = { up: '#a6f500', down: '#ff6fa8' };
const icon = (name, flip) => `<svg class="i${flip ? ' flip' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}"/></svg>`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const niceDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); };
const MILES = /-(US|GB|LR|MM)\b/i.test(navigator.language);
const distance = m => { const n = m / (MILES ? 1609.344 : 1000); return `${n < 10 ? n.toFixed(1) : Math.round(n)} ${MILES ? 'mi' : 'km'}`; };

/* ---------- saved data ---------- */

// Everything read from storage or from someone's file goes through here.
function clean(raw) {
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const point = p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 90 ? [p[0], p[1]] : null;
  if (!raw || !Array.isArray(raw.trips) || !Array.isArray(raw.marks)) throw new Error('not an atlas file');
  const trips = raw.trips.filter(t => t && str(t.id, 40)).map(t => ({ id: str(t.id, 40), name: str(t.name, 80) || 'Untitled trip', example: !!t.example,
    planned: Number(t.planned) || 0, plan: (Array.isArray(t.plan) ? t.plan : []).slice(0, 26).filter(p => p && typeof p === 'object').map(p => {
      const at = point(p.at);
      return { text: str(p.text, 200), ...(at && { at }), ...(p.me === true && { me: true }), ...(str(p.road, 40) && { road: str(p.road, 40) }) };
    }) }));
  const ids = new Set(trips.map(t => t.id));
  const marks = [];
  for (const m of raw.marks) {
    if (!m || !str(m.id, 40) || !ids.has(m.trip)) continue;
    const o = { id: str(m.id, 40), trip: m.trip, title: str(m.title, 120), note: str(m.note, 2000),
      date: /^\d{4}-\d\d-\d\d$/.test(m.date) ? m.date : '', rating: ['up', 'down'].includes(m.rating) ? m.rating : '', edited: Number(m.edited) || 0 };
    if (m.type === 'road') {
      const line = Array.isArray(m.line) ? m.line.map(point) : [];
      if (line.length < 2 || line.includes(null)) continue;
      marks.push({ ...o, type: 'road', rating: o.rating || 'up', line, meters: Math.max(0, Number(m.meters) || 0) });
    } else {
      const at = point(m.at);
      if (at) marks.push({ ...o, type: 'stop', at, kind: Object.hasOwn(KINDS, m.kind) ? m.kind : 'other' });
    }
  }
  return { trips, marks };
}

// Earlier versions came with an example trip. Take it out, except for anything the person edited or put in a plan.
function dropExample(d) {
  const planned = new Set(d.trips.flatMap(t => t.plan.map(p => p.road)));
  for (const t of d.trips.filter(t => t.example)) {
    d.marks = d.marks.filter(m => m.trip !== t.id || m.edited || planned.has(m.id));
    if (!d.marks.some(m => m.trip === t.id) && !t.plan.some(p => p.text)) d.trips = d.trips.filter(x => x !== t);
    t.example = false;
  }
  return d;
}

let data, blocked = false;
function read() {
  let text = null;
  try { text = localStorage.getItem(KEY); } catch { return null; }
  if (!text) return null;
  try { return dropExample(clean(JSON.parse(text))); }
  catch { try { localStorage.setItem(KEY + '-damaged', text); } catch {} return null; }
}
function store() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); blocked = false; }
  catch { if (!blocked) toast('This browser could not save that. Use “Save a copy” so you don’t lose your notes.'); blocked = true; }
}
data = read() || { trips: [], marks: [] };

let navOpen = false;
let trip = 'all', filter = 'all', words = '', editing = null, draft = null;
try { trip = localStorage.getItem(KEY + '-trip') || 'all'; } catch {}
if (!data.trips.some(t => t.id === trip)) trip = 'all';
const find = id => data.marks.find(m => m.id === id);
const inTrip = () => data.marks.filter(m => trip === 'all' || m.trip === trip);
const nameOf = m => m.title || (m.type === 'road' ? 'Unnamed stretch' : KINDS[m.kind]);

/* ---------- messages ---------- */

let toastTimer;
function toast(text, label, act) {
  const b = $('toast').lastElementChild;
  $('toast').firstElementChild.textContent = text;
  b.hidden = !label; b.textContent = label || '';
  b.onclick = () => { $('toast').hidden = true; act(); };
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').hidden = true, label ? 10000 : 6000);
}
function hint(text) { $('hint').hidden = !text; $('hint').textContent = text || ''; }

/* ---------- map ---------- */

const map = L.map('map', { zoomControl: true, worldCopyJump: true }).setView([39.5, -98.5], 4);
const liveMap = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="https://project-osrm.org">OSRM</a>' }).addTo(map);
try { localStorage.removeItem(KEY + '-look'); } catch {}   // left over from the map styles, since removed
map.createPane('hl').style.zIndex = 450;
const drawn = L.layerGroup().addTo(map), sketch = L.layerGroup().addTo(map);
const pin = (cls, html, size) => L.divIcon({ className: '', html: `<div class="pin ${cls}">${html}</div>`, iconSize: [size, size] });
const stroke = () => Math.max(9, Math.min(22, map.getZoom() * 1.5));
const hl = rating => ({ pane: 'hl', color: COLOR[rating], weight: stroke(), opacity: .8, lineCap: 'butt', lineJoin: 'round' });

function halfway(line) {
  const pts = line.map(p => L.latLng(p)), step = pts.map((p, i) => i ? p.distanceTo(pts[i - 1]) : 0);
  let left = step.reduce((a, b) => a + b) / 2, i = 1;
  while (i < pts.length - 1 && left > step[i]) left -= step[i++];
  const f = step[i] ? left / step[i] : 0, a = pts[i - 1], b = pts[i];
  return [a.lat + (b.lat - a.lat) * f, a.lng + (b.lng - a.lng) * f];
}

function drawMap() {
  drawn.clearLayers();
  for (const m of shown()) {
    const tip = document.createElement('span');
    tip.textContent = nameOf(m);
    const on = editing === m.id ? ' on' : '';
    let where = m.at, look;
    if (m.type === 'road') {
      L.polyline(m.line, hl(m.rating)).on('click', e => { if (!draft) { L.DomEvent.stop(e); open(m.id); } }).addTo(drawn);
      // A badge would cover a stretch that is only a few pixels long at this zoom.
      if (!on && map.project(m.line[0]).distanceTo(map.project(m.line.at(-1))) < 70) continue;
      where = halfway(m.line);
      look = pin(`badge ${m.rating}${on}`, icon('thumb', m.rating === 'down'), 32);
    } else look = pin(`${m.rating}${on}`, icon(m.kind), 38);
    L.marker(where, { icon: look, alt: nameOf(m), title: '', interactive: !draft, keyboard: !draft })
      .bindTooltip(tip, { direction: 'top', offset: [0, -18] }).on('click', () => open(m.id)).addTo(drawn);
  }
}
map.on('zoomend', () => { drawMap(); sketch.eachLayer(l => l.setStyle && l.setStyle({ weight: stroke() })); });
const bounds = m => L.latLngBounds(m.type === 'road' ? m.line : [m.at]);
function fit(marks) {
  if (!marks.length) return;
  const b = marks.reduce((b, m) => b.extend(bounds(m)), L.latLngBounds([]));
  map.fitBounds(b, { paddingTopLeft: [40, 60], paddingBottomRight: [40, 100], maxZoom: 14 });
}

/* ---------- highlighting and pinning ---------- */

function start(tool, id) {
  close();
  $('panel').classList.remove('open'); $('sheet').ariaExpanded = 'false';
  draft = { tool, id, points: [], legs: [], busy: false };
  $('map').classList.add('draw');
  $('tools').hidden = true; $('drawing').hidden = false;
  map.doubleClickZoom.disable();
  $('undoPoint').hidden = $('finish').hidden = !(tool in COLOR);
  drawMap(); sketchNow();
}
function stopDrawing() {
  draft = null; sketch.clearLayers(); hint('');
  $('map').classList.remove('draw');
  $('tools').hidden = false; $('drawing').hidden = true;
  map.doubleClickZoom.enable();
  drawMap();
  if (navOpen) sheet(true);
}
function sketchNow() {
  const d = draft;
  sketch.clearLayers();
  for (const leg of d.legs) L.polyline(leg.line, hl(d.tool)).addTo(sketch);
  for (const p of d.points) L.marker(p, { interactive: false, icon: L.divIcon({ className: '', html: '<div class="dot"></div>', iconSize: [18, 18] }) }).addTo(sketch);
  hint(d.tool === 'place' ? 'Tap the map to choose this place'
    : d.tool === 'stop' ? 'Tap the map where the stop is'
    : d.busy ? 'Finding the road…'
    : !d.points.length ? 'Tap the road where this stretch starts'
    : !d.legs.length ? 'Now tap where it ends'
    : 'Tap farther along to extend it, or press Finish');
  $('undoPoint').disabled = d.busy || !d.points.length;
  $('finish').disabled = d.busy || !d.legs.length;
}

// Adds points so that no gap is over 150 m; straight highways have very few of their own.
function dense(pts) {
  return pts.flatMap((p, i) => {
    if (!i) return [p];
    const q = pts[i - 1], n = Math.ceil(q.distanceTo(p) / 150) || 1;
    return Array.from({ length: n }, (_, k) => L.latLng(q.lat + (p.lat - q.lat) * (k + 1) / n, q.lng + (p.lng - q.lng) * (k + 1) / n));
  });
}
// Index where the road first comes within reach of p and is closest before it moves away again.
function passing(road, p, slack) {
  const d = road.map(q => q.distanceTo(p)), reach = Math.max(slack, d.reduce((a, b) => Math.min(a, b)) + 60);
  let i = d.findIndex(x => x <= reach), best = i;
  for (; i < d.length && d[i] < d[best] + reach * .15; i++) if (d[i] < d[best]) best = i;
  return best;
}
async function route(a, b, slack) {
  const ask = async (p, q) => {
    const r = await fetch(`${ROUTER}${p.lng.toFixed(5)},${p.lat.toFixed(5)};${q.lng.toFixed(5)},${q.lat.toFixed(5)}?overview=full&geometries=geojson&steps=true`, { signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error('router ' + r.status);
    const x = (await r.json()).routes[0];
    if (!x.distance) throw new Error('same spot');
    return x;
  };
  let best = await ask(a, b);
  // On a divided highway a tap can land on the opposite lanes and cause a long loop, so try the other direction too.
  if (best.distance > a.distanceTo(b) * 1.25) {
    try { const back = await ask(b, a); if (back.distance < best.distance) { back.geometry.coordinates.reverse(); best = back; } } catch {}
  }
  // Zoomed out, a tap is easily a mile off the highway, and the router then leaves it and wanders down side
  // streets to reach the exact spot. Cut each end where the road first passes closest to the tap.
  let road = dense(best.geometry.coordinates.map(([x, y]) => L.latLng(y, x))), meters = best.distance;
  const to = passing(road, b, slack), from = road.length - 1 - passing([...road].reverse(), a, slack);
  if (from < to) {
    road = road.slice(from, to + 1);
    meters = road.reduce((sum, p, i) => i ? sum + p.distanceTo(road[i - 1]) : 0, 0);
  }
  const pts = road.map(p => map.project(p, 15));
  const line = L.LineUtil.simplify(pts, 3).map(p => { const g = map.unproject(p, 15); return [+g.lat.toFixed(5), +g.lng.toFixed(5)]; });
  const names = {};
  for (const s of best.legs[0].steps) { const n = (s.ref || s.name || '').split(';')[0].trim(); if (n) names[n] = (names[n] || 0) + s.distance; }
  return { line, meters, names };
}

map.on('click', async e => {
  const d = draft;
  if (!d || d.busy) return;
  const at = e.latlng.wrap();
  if (d.tool === 'place') {
    stopDrawing();
    const p = plan.find(p => p.id === d.id);
    return p && setPlace(p, { text: 'Point on the map', at });
  }
  if (d.tool === 'stop') {
    stopDrawing();
    return add({ type: 'stop', kind: 'coffee', rating: 'up', title: '', at: [+at.lat.toFixed(5), +at.lng.toFixed(5)] });
  }
  d.points.push(at);
  if (d.points.length > 1) {
    const from = d.points.at(-2);
    const metersPerPixel = 40075016 * Math.cos(at.lat * Math.PI / 180) / 256 / 2 ** map.getZoom();
    d.busy = true; sketchNow();
    let leg;
    try { leg = await route(from, at, metersPerPixel * 14); }
    catch {
      leg = { line: [from, at].map(p => [p.lat, p.lng]), meters: from.distanceTo(at), names: {} };
      if (draft === d) toast('Couldn’t find the road there, so this part is a straight line. Undo tap to try again.');
    }
    if (draft !== d) return;
    d.legs.push(leg); d.busy = false;
    if (d.legs.length === 1) d.points[0] = L.latLng(leg.line[0]);
    d.points[d.points.length - 1] = L.latLng(leg.line.at(-1));
  }
  sketchNow();
});

function finish() {
  const d = draft;
  if (!d || d.busy || !d.legs.length) return;
  const names = {};
  for (const l of d.legs) for (const n in l.names) names[n] = (names[n] || 0) + l.names[n];
  const title = Object.keys(names).sort((a, b) => names[b] - names[a])[0]?.replace(/^I (?=\d)/, 'I-') || '';
  stopDrawing();
  add({ type: 'road', rating: d.tool, title, line: d.legs.flatMap((l, i) => i ? l.line.slice(1) : l.line), meters: d.legs.reduce((s, l) => s + l.meters, 0) });
}
function add(m) {
  let t = (data.trips.find(t => t.id === trip) || data.trips.at(-1))?.id;
  if (!t) { t = uid(); data.trips.push({ id: t, name: 'My trip' }); }
  if (trip !== 'all') trip = t;
  m = { id: uid(), trip: t, note: '', date: today(), edited: Date.now(), ...m };
  data.marks.push(m);
  filter = 'all'; words = $('words').value = '';
  store(); open(m.id, true);
}

/* ---------- list ---------- */

function shown() {
  const q = words.toLowerCase();
  return inTrip().filter(m => (filter === 'all' || m.rating === filter || m.type === filter) &&
    (!q || `${nameOf(m)} ${m.note} ${m.kind ? KINDS[m.kind] : 'road'}`.toLowerCase().includes(q)));
}
function options(select, value, all) {
  select.replaceChildren(...(all ? [new Option('All trips', 'all')] : []), ...data.trips.map(t => new Option(t.name, t.id)));
  select.value = value;
}
function render() {
  options($('trip'), trip, true);
  $('tripact').hidden = trip === 'all';
  const here = inTrip(), sum = r => here.filter(m => m.type === 'road' && m.rating === r).reduce((s, m) => s + m.meters, 0);
  $('tally').textContent = here.length ? `${distance(sum('up'))} of good road, ${distance(sum('down'))} to skip, ${here.filter(m => m.type === 'stop').length} stops` : '';
  $('sheet').textContent = navOpen ? 'Trip plan' : `Notes (${here.length})`;
  $('filters').innerHTML = Object.entries(FILTERS).map(([k, v]) =>
    `<button data-f="${k}" aria-pressed="${k === filter}"${k === 'up' || k === 'down' ? ` aria-label="${v}">${icon('thumb', k === 'down')}` : `>${v}`}</button>`).join('');
  $('filters').hidden = $('words').hidden = !here.length;
  const marks = shown().reverse(); // newest first
  $('list').replaceChildren(...marks.map(m => {
    const li = document.createElement('li'), b = document.createElement('button');
    li.className = `${m.type} ${m.rating}`;
    b.innerHTML = `<span class="mk">${m.type === 'road' ? icon('thumb', m.rating === 'down') : icon(m.kind)}</span><b></b><p></p><small></small>`;
    b.querySelector('b').textContent = nameOf(m);
    b.querySelector('p').textContent = m.note; b.querySelector('p').hidden = !m.note;
    b.querySelector('small').textContent = [m.type === 'road' ? distance(m.meters) : KINDS[m.kind],
      { up: 'Thumbs up', down: 'Thumbs down' }[m.rating], m.date && niceDate(m.date)].filter(Boolean).join(', ');
    b.onclick = () => open(m.id, false, true);
    li.append(b);
    return li;
  }));
  if (!marks.length) {
    const li = document.createElement('li');
    li.className = 'none';
    li.textContent = here.length ? 'Nothing matches. Try another filter or word.' : 'Nothing marked yet. Press Good road, Bad road or Add a stop on the map to begin.';
    $('list').append(li);
  }
  drawMap(); paintSoon();
}

/* ---------- editor ---------- */

function open(id, fresh, move) {
  const m = find(id);
  if (!m || draft) return;
  editing = id;
  view();
  $('panel').classList.add('open'); $('sheet').ariaExpanded = 'true';
  $('edhead').textContent = m.type === 'road' ? `Stretch of road, ${distance(m.meters)}` : 'Stop';
  $('edkind').hidden = m.type === 'road';
  $('edtitle').value = m.title; $('ednote').value = m.note; $('eddate').value = m.date;
  $('ednote').placeholder = m.type === 'road' ? 'Great views, too many trucks, take it at sunset…' : 'Clean restrooms, strong coffee, easy parking…';
  options($('edtrip'), m.trip);
  chips(m); render(); $('panel').scrollTop = 0;
  map.invalidateSize();
  if (move || !map.getBounds().contains(bounds(m))) fit([m]);
  if (fresh && matchMedia('(min-width:801px)').matches) $(m.type === 'road' ? 'ednote' : 'edtitle').focus();
}
function chips(m) {
  $('kinds').innerHTML = Object.entries(KINDS).map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${m.kind === k}">${icon(k)}${v}</button>`).join('');
  $('verdict').innerHTML = [['up', 'Thumbs up'], ['down', 'Thumbs down'], ...(m.type === 'stop' ? [['', 'No verdict']] : [])]
    .map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${m.rating === k}">${k ? icon('thumb', k === 'down') : ''}${v}</button>`).join('');
}
function close() {
  if (!editing) return;
  editing = null;
  view(); render();
}
function view() {
  $('editor').hidden = !editing;
  $('nav').hidden = !!editing || !navOpen;
  $('navopen').ariaExpanded = String(navOpen);
  $('listview').hidden = !!editing || navOpen;
}
function sheet(on) { $('panel').classList.toggle('open', on); $('sheet').ariaExpanded = String(on); }
function change(patch) {
  const m = find(editing);
  if (!m) return;
  Object.assign(m, patch, { edited: Date.now() });
  store();
}
$('edtitle').oninput = e => change({ title: e.target.value });
$('ednote').oninput = e => change({ note: e.target.value });
$('eddate').onchange = e => change({ date: e.target.value });
$('edtrip').onchange = e => { change({ trip: e.target.value }); if (trip !== 'all') trip = e.target.value; };
for (const [box, key, field] of [['kinds', 'k', 'kind'], ['verdict', 'v', 'rating']]) $(box).onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  change({ [field]: b.dataset[key] }); chips(find(editing)); drawMap();
  $(box).querySelector('[aria-pressed=true]').focus();
};
$('editor').onsubmit = e => { e.preventDefault(); close(); };
$('delete').onclick = () => {
  const i = data.marks.findIndex(m => m.id === editing), [gone] = data.marks.splice(i, 1);
  store(); close();
  toast(`Deleted “${nameOf(gone)}”.`, 'Undo', () => {
    if (!data.trips.some(t => t.id === gone.trip)) return toast('Its trip was deleted, so it can’t be put back.');
    data.marks.splice(i, 0, gone); store(); render();
  });
};

/* ---------- where you are ---------- */

// me.at also ranks address suggestions; the pin and the progress bar follow it once "Where am I?" is pressed.
const me = { at: null, when: 0, asking: null, watch: null, pin: null };
function locateMe() {
  if (!navigator.geolocation || Date.now() - me.when < 5 * 60000) return Promise.resolve(false);
  return me.asking ??= new Promise(done => {
    navigator.geolocation.getCurrentPosition(
      p => { me.at = L.latLng(p.coords.latitude, p.coords.longitude); me.when = Date.now(); done(true); },
      () => { me.when = Date.now(); done(false); },   // refused or unavailable: carry on with the map view
      { timeout: 15000, maximumAge: 5 * 60000 });
  }).finally(() => me.asking = null);
}
const searchSpot = () => me.at ? { lat: me.at.lat, lng: me.at.lng, zoom: 12, mine: true } : { ...map.getCenter().wrap(), zoom: map.getZoom() };
const away = at => me.at && at ? `${distance(me.at.distanceTo(at))} away` : '';

function herePopup() {
  const box = document.createElement('div'), b = document.createElement('b');
  b.textContent = 'You are here';
  const button = (text, act) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = text; x.onclick = () => { map.closePopup(); if (!draft) act(); }; return x; };
  box.className = 'here';
  box.append(b, button('Save a stop here', () => add({ type: 'stop', kind: 'other', rating: '', title: '', at: [+me.at.lat.toFixed(5), +me.at.lng.toFixed(5)] })),
    button('Start my plan here', () => { openNav(); setPlace(plan[0], { text: 'My location', me: true, at: me.at }); }));
  return box;
}
function moved(p, first) {
  me.at = L.latLng(p.coords.latitude, p.coords.longitude); me.when = Date.now();
  if (!me.pin) {
    me.pin = L.marker(me.at, { zIndexOffset: 2000, alt: 'You are here', icon: L.divIcon({ className: '', iconSize: [40, 50], iconAnchor: [20, 48], popupAnchor: [0, -46],
      html: '<svg class="herepin" viewBox="0 0 40 50" aria-hidden="true"><path d="M20 2C10 2 3 9.4 3 19c0 12 17 29 17 29s17-17 17-29C37 9.4 30 2 20 2z"/><circle cx="20" cy="19" r="7"/></svg>' }) })
      .bindPopup(herePopup, { minWidth: 190, autoPanPaddingTopLeft: [10, 66] }).addTo(map);
  } else me.pin.setLatLng(me.at);
  if (first) { map.setView(me.at, Math.max(map.getZoom(), 14)); me.pin.openPopup(); }
  drawProgress();
}
function showMe() {
  map.invalidateSize();
  const sorry = () => toast('Couldn’t get your location. Check that this page is allowed to use it.');
  if (!navigator.geolocation) return sorry();
  if (me.watch !== null && me.pin) { map.setView(me.at, Math.max(map.getZoom(), 14)); return me.pin.openPopup(); }
  if (me.watch !== null) navigator.geolocation.clearWatch(me.watch);
  let first = true;
  me.watch = navigator.geolocation.watchPosition(p => { moved(p, first); first = false; }, () => {
    // A brief signal loss after a first fix is normal on the road, so keep the last pin and keep listening.
    if (first) { navigator.geolocation.clearWatch(me.watch); me.watch = null; sorry(); }
  }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 });
}

/* ---------- trip planner ---------- */

// A plan is an ordered list of places. Each has the text in its box and one of: a spot (at), a suggestion still
// to be looked up (magic), your live location (me), or a highlighted road to drive along (road = its note id).
const place = o => ({ id: uid(), text: '', at: null, found: '', magic: null, road: null, me: false, unsaved: false, info: '', ...o });
const routeLayer = L.layerGroup().addTo(map);
let saving = null;   // the download in progress, if any
let plan = [place(), place()], planTrip = null, routes = [], chosen = 0, request = 0;
// Places you arrive at are lettered in order; a road in the middle of the plan gets a thumb instead.
const letter = i => String.fromCharCode(65 + plan.slice(0, i).filter((p, n) => !p.road || !n).length % 26);

function openNav() {
  if (draft) stopDrawing();
  navOpen = true;
  const want = trip !== 'all' ? trip : data.trips.some(t => t.id === planTrip) ? planTrip : data.trips.at(-1)?.id || null;
  if (want !== planTrip) loadPlan(want);
  if (editing) close(); else { view(); render(); }
  drawPlaces();
  if (!routes.length) showSaved();
  sheet(true); $('panel').scrollTop = 0;
}
function closeNav() { navOpen = false; view(); render(); sheet(false); }   // the route and its bar stay on the map
function loadPlan(id) {
  planTrip = id; request++; clearRoute();
  const saved = data.trips.find(t => t.id === id)?.plan || [];
  plan = saved.map(p => place({ ...p, at: p.at ? L.latLng(p.at) : null }));
  while (plan.length < 2) plan.push(place());
}
function savePlan() {
  let t = data.trips.find(t => t.id === planTrip);
  if (!t) { if (!plan.some(p => p.text)) return; t = { id: uid(), name: 'My trip' }; data.trips.push(t); planTrip = t.id; render(); planTrips(); }
  // Your own position is never saved, and neither are spots looked up through ArcGIS, whose terms for this kind
  // of lookup don't allow it. Both are found again from the text when needed.
  t.plan = plan.map(p => ({ text: p.text, ...(p.at && !p.me && !p.unsaved && { at: [+p.at.lat.toFixed(5), +p.at.lng.toFixed(5)] }), ...(p.me && { me: true }), ...(p.road && { road: p.road }) }));
  t.planned = Date.now();
  store();
}
function clearRoute() {
  routes = []; saving?.abort(); routeLayer.clearLayers(); $('result').hidden = $('progress').hidden = true; $('navgo').hidden = false;
  say(''); $('navgo').disabled = false;
  for (const p of plan) p.info = '';
  noteAll();
}
function say(text) { $('navsay').hidden = !text; $('navsay').textContent = text; }
const full = () => plan.every(p => p.text.trim());

// Every edit to the plan ends here. Once every box is filled in, the route is worked out straight away.
function planChanged(redraw = true) {
  request++; clearRoute(); savePlan();
  if (redraw) drawPlaces();
  if (redraw && full()) planRoute();   // but not on every keystroke
}
function setPlace(p, o) { Object.assign(p, place({ id: p.id }), o, o.at && { at: L.latLng(o.at) }); planChanged(); }

function planTrips() { options($('plantrip'), planTrip || ''); $('plantriprow').hidden = !data.trips.length; }
function noteAll() {
  plan.forEach(p => {
    const el = $('note-' + p.id);
    if (!el) return;
    el.textContent = p.info || (p.found && p.found.split(', ').slice(0, 3).join(', ')) || '';
    el.hidden = !el.textContent;
  });
}
function drawPlaces() {
  planTrips();
  $('places').replaceChildren(...plan.map((p, i) => {
    const li = document.createElement('li'), last = i === plan.length - 1, name = i === 0 ? 'Starting place' : last ? 'Destination' : 'Place on the way', what = p.text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`) || name.toLowerCase();
    li.dataset.id = p.id; li.className = plan.length > 2 ? 'many' : '';
    li.innerHTML = `<span class="let${p.road && i && !last ? ' via' : ''}" aria-hidden="true">${p.road && i && !last ? icon('thumb', find(p.road)?.rating === 'down') : letter(i)}</span>
      <label class="sr" for="place-${p.id}">${name}</label><input id="place-${p.id}" placeholder="${name}" autocomplete="off" maxlength="200">
      ${plan.length > 2 ? `<span class="acts">${i ? `<button type="button" data-do="up" aria-label="Move ${what} up" title="Move up">${icon('up')}</button>` : ''}<button type="button" data-do="remove" aria-label="Remove ${what}" title="Remove">${icon('close')}</button></span>` : ''}
      <p class="small" id="note-${p.id}" hidden></p>`;
    li.querySelector('input').value = p.text;
    return li;
  }));
  for (const p of plan) {
    const input = $('place-' + p.id);
    input.addEventListener('input', () => { Object.assign(p, place({ id: p.id }), { text: input.value }); planChanged(false); });
    suggest(input, { near: searchSpot, locate: locateMe, away, saved: savedNotes, actions: () => [
      { main: 'Use my location', detail: '', icon: icon('here'), run: () => usePosition(p) },
      { main: 'Pick on the map', detail: '', icon: icon('spot'), run: () => start('place', p.id) }], pick: s => {
      Object.assign(p, place({ id: p.id }), { text: s.text, at: s.at ? L.latLng(s.at) : null, magic: s.magic || null, road: s.road || null, unsaved: !!s.magic });
      planChanged();
    } });
  }
  noteAll();
}
function savedNotes(text) {
  return data.marks.filter(m => m.title && m.title.toLowerCase().includes(text.toLowerCase())).slice(0, 3).map(m => m.type === 'stop'
    ? { main: m.title, detail: `Your saved stop, ${KINDS[m.kind].toLowerCase()}`, text: m.title, at: m.at }
    : { main: m.title, detail: `Your ${m.rating === 'up' ? 'good' : 'bad'} road, drives the whole stretch`, text: m.title, road: m.id });
}
$('places').onclick = e => {
  const act = e.target.closest('[data-do]')?.dataset.do, p = plan.find(p => p.id === e.target.closest('li')?.dataset.id), i = plan.indexOf(p);
  if (!act || !p) return;
  if (act === 'up') { plan.splice(i, 1); plan.splice(i - 1, 0, p); }
  if (act === 'remove') plan.splice(i, 1);
  planChanged();
  ($('places').querySelector(`[data-id="${p.id}"] [data-do="${act}"]`) || $('addplace')).focus();
};
function usePosition(p) {
  const now = ++request; clearRoute(); say('Getting your location…');
  position().then(at => { if (now === request) setPlace(p, { text: 'My location', me: true, at }); },
    err => { if (now === request) say(err.friendly); });
}
function position() {
  return new Promise((ok, no) => {
    const fail = () => no(Object.assign(new Error('location'), { friendly: 'Couldn’t get your location. Type a place or pick it on the map.' }));
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(p => ok(L.latLng(p.coords.latitude, p.coords.longitude)), fail, { timeout: 15000, enableHighAccuracy: true });
  });
}
$('addplace').onclick = () => { const p = place(); plan.splice(-1, 0, p); planChanged(); $('place-' + p.id).focus(); };
$('reverse').onclick = () => { plan.reverse(); planChanged(); };
$('clearplan').onclick = () => {
  const old = plan, was = planTrip;
  plan = [place(), place()]; planChanged();
  toast('Cleared the plan.', 'Undo', () => { if (planTrip === was) { plan = old; planChanged(); } });
};
$('plantrip').onchange = e => { const id = e.target.value; if (trip !== 'all') pick(id); loadPlan(id); render(); drawPlaces(); showSaved(); };

// From a note: fill an empty box if there is one, otherwise slot it in where it adds the least distance.
$('goto').onclick = () => {
  const m = find(editing), p = place(m.type === 'road' ? { text: nameOf(m), road: m.id } : { text: nameOf(m), at: L.latLng(m.at) });
  openNav();
  const empty = plan.findLastIndex(x => !x.text.trim());
  if (empty > 0 && !p.road) plan[empty] = p;
  else {
    const spots = plan.map(spot), here = spot(p), cost = [];
    for (let i = 1; i < plan.length; i++) cost.push(spots[i - 1] && spots[i] ? spots[i - 1].distanceTo(here) + here.distanceTo(spots[i]) - spots[i - 1].distanceTo(spots[i]) : Infinity);
    const least = cost.reduce((a, b) => Math.min(a, b));
    plan.splice(least < Infinity ? cost.indexOf(least) + 1 : plan.length - 1, 0, p);
  }
  planChanged();
  toast(`Added “${p.text}” to your plan.`);
};
function spot(p) { const m = p.road && find(p.road); return m ? L.latLng(halfway(m.line)) : p.at; }

async function lookUp(p) {   // true if it had to ask the place service
  if (p.road) {
    if (!find(p.road)) throw Object.assign(new Error('gone'), { friendly: `The highlighted road “${p.text}” was deleted. Remove it from the plan.` });
    return false;
  }
  if (p.at) return false;
  if (p.me) { p.at = await position(); return false; }
  const text = p.text.trim(), stop = data.marks.find(m => m.type === 'stop' && m.title.toLowerCase() === text.toLowerCase());
  if (stop) { p.at = L.latLng(stop.at); return false; }
  const got = await Places.find(text, searchSpot(), p.magic);
  if (!got) throw Object.assign(new Error('none'), { friendly: `Couldn’t find “${text}”. Try adding the state or country.` });
  Object.assign(p, { at: L.latLng(got.at), found: got.name, unsaved: !!Places.key });
  return true;
}

// The points to route through. A highlighted road gives three, with the direction of travel, so that the route
// follows it on the correct side; only the points with a `stop` number are places where you arrive.
function waypoints() {
  const out = [];
  plan.forEach((p, i) => {
    if (!p.road) return out.push({ at: p.at, stop: i });
    const before = i && spot(plan[i - 1]), after = i < plan.length - 1 && spot(plan[i + 1]);
    let line = dense(find(p.road).line.map(q => L.latLng(q)));
    const cost = l => (before ? before.distanceTo(l[0]) : 0) + (after ? after.distanceTo(l.at(-1)) : 0), back = [...line].reverse();
    if (cost(back) < cost(line)) line = back;
    [.04, .5, .96].forEach((f, n) => {   // `road` groups them for the Google Maps links
      const k = Math.min(line.length - 2, Math.floor(f * (line.length - 1)));
      out.push({ road: p.id, at: line[k], bearing: Directions.bearing(line[k], line[k + 1]), stop: (i === 0 && n === 0) || (i === plan.length - 1 && n === 2) ? i : null });
    });
  });
  return out;
}

$('nav').onsubmit = e => {
  e.preventDefault();
  const blank = plan.find(p => !p.text.trim());
  if (blank) { say(blank === plan[0] ? 'Where are you starting?' : blank === plan.at(-1) ? 'Where are you going?' : 'Fill in this place, or remove it.'); return $('place-' + blank.id).focus(); }
  planRoute();
};
async function planRoute() {
  clearRoute();
  const now = ++request;
  $('navgo').disabled = true; say('Finding the way…');
  try {
    let looked = false;
    for (const p of plan) {
      if (looked && !p.at && !p.road) await new Promise(r => setTimeout(r, Places.gap));
      if (now !== request) return;
      looked = await lookUp(p) || looked;
      if (now !== request) return;
      noteAll();
    }
    savePlan();
    const pts = waypoints(), q = new URLSearchParams({ overview: 'full', geometries: 'geojson', steps: 'true' });
    if (pts.length === 2) q.set('alternatives', 'true');
    if (pts.some(p => p.bearing !== undefined)) q.set('bearings', pts.map(p => p.bearing === undefined ? '' : `${p.bearing},50`).join(';'));
    const r = await fetch(`${ROUTER}${pts.map(p => `${p.at.lng.toFixed(5)},${p.at.lat.toFixed(5)}`).join(';')}?${q}`, { signal: AbortSignal.timeout(30000) });
    const body = await r.json().catch(() => ({}));
    if (now !== request) return;
    if (['NoRoute', 'NoSegment'].includes(body.code)) throw Object.assign(new Error('none'), { friendly: 'There’s no way to drive between all of those places.' });
    if (!r.ok || !body.routes?.length) throw new Error('router ' + r.status);
    const names = pts.map(p => p.stop === null ? null : `${letter(p.stop)}, ${plan[p.stop].text}`);
    routes = body.routes.map(x => {
      const arrive = [];   // running totals at each place you arrive at
      let m = 0, s = 0;
      pts.forEach((p, i) => { if (i) { m += x.legs[i - 1].distance; s += x.legs[i - 1].duration; } if (p.stop !== null) arrive.push({ stop: p.stop, meters: m, seconds: s }); });
      return { meters: x.distance, seconds: x.duration, arrive, pts, steps: Directions.trip(x.legs, names), line: dense(x.geometry.coordinates.map(([lng, lat]) => L.latLng(lat, lng))) };
    }).sort((a, b) => a.seconds - b.seconds);
    chosen = 0; say(''); showRoute(true);
  } catch (err) {
    if (now !== request || (!err.friendly && await showSaved())) return;
    say(err.friendly || 'Directions aren’t reachable right now. Check your connection and try again.');
  } finally { if (now === request) $('navgo').disabled = false; }
}

// Coloured strip of a route: good and bad stretches in place, the rest grey.
function strip(r, tappable) {
  const bar = document.createElement('div');
  bar.className = 'strip';
  for (const s of r.rated) {
    const b = document.createElement(tappable ? 'button' : 'i'), w = (s.to - s.from) / r.length * 100;
    b.className = s.mark.rating; b.style.left = s.from / r.length * 100 + '%'; b.style.width = w + '%';
    if (tappable) {
      b.type = 'button'; b.title = nameOf(s.mark);
      b.ariaLabel = `${s.mark.rating === 'up' ? 'Good' : 'Bad'} road: ${nameOf(s.mark)}, ${distance(s.to - s.from)}`;
      if (w > 9) b.innerHTML = icon('thumb', s.mark.rating === 'down');
      b.onclick = () => open(s.mark.id, false, true);
    }
    bar.append(b);
  }
  return bar;
}
function drawProgress() {
  const r = routes[chosen];
  $('progress').hidden = !r;
  if (!r) return;
  const bar = $('bar'), flags = document.createElement('div');
  flags.className = 'flags';
  for (const a of r.arrive) { const i = document.createElement('i'); i.textContent = letter(a.stop); i.title = plan[a.stop].text; i.style.left = a.meters / r.meters * 100 + '%'; flags.append(i); }
  bar.replaceChildren(flags, strip(r, true));
  const gone = me.pin ? Directions.travelled(r, me.at) : null;
  if (gone !== null) { const i = document.createElement('i'); i.className = 'now'; i.style.left = gone / r.length * 100 + '%'; bar.lastChild.append(i); }
  $('where').textContent = gone !== null ? `${distance(gone)} done, ${distance(Math.max(0, r.length - gone))} to go` : me.pin ? 'You’re not on this route right now' : `${distance(r.meters)}, ${Directions.time(r.seconds)}`;
  $('key').innerHTML = [['up', r.good, 'good'], ['down', r.bad, 'bad'], ['none', r.length - r.good - r.bad, 'not rated']].filter(x => x[1] > 80)
    .map(([c, m, t]) => `<span class="${c}">${distance(m)} ${t}</span>`).join('');
}

let paint;
function paintSoon() { if (routes.length) { clearTimeout(paint); paint = setTimeout(showRoute, 150); } }
function showRoute(zoom) {
  if (!routes.length) return;
  for (const r of routes) Object.assign(r, Directions.along(r.line, data.marks, dense));
  const best = Math.max(...routes.map(r => r.good)), r = routes[chosen];
  $('result').hidden = false; $('navgo').hidden = true;
  $('routes').replaceChildren(...routes.map((x, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.ariaPressed = String(i === chosen);
    const parts = [`${Directions.time(x.seconds)}, ${distance(x.meters)}`,
      [i === 0 && routes.length > 1 && 'Fastest', best > 0 && x.good === best && routes.some(y => y.good < best) && 'Most good road'].filter(Boolean).join(', '),
      [x.good && `${distance(x.good)} you liked`, x.bad && `${distance(x.bad)} you’d skip`].filter(Boolean).join(', ')];
    b.append(...parts.filter(Boolean).map((t, n) => { const el = document.createElement(n ? 'span' : 'b'); el.textContent = t; return el; }), strip(x, false));
    b.onclick = () => { chosen = i; showRoute(true); $('routes').children[i].focus(); };
    return b;
  }));
  plan.forEach(p => p.info = p.road ? 'Drives this whole stretch' : '');
  r.arrive.forEach((a, i) => { if (i) { const b = r.arrive[i - 1]; plan[a.stop].info = `${Directions.time(a.seconds - b.seconds)}, ${distance(a.meters - b.meters)} from ${letter(b.stop)}`; } });
  noteAll();
  $('along').replaceChildren(...r.along.map(a => {
    const li = document.createElement('li'), b = document.createElement('button'), m = a.mark;
    b.type = 'button'; b.className = m.rating;
    b.innerHTML = `<span class="mk">${m.type === 'road' ? icon('thumb', m.rating === 'down') : icon(m.kind)}</span><b></b><p></p><small></small>`;
    b.querySelector('b').textContent = nameOf(m);
    b.querySelector('p').textContent = m.note; b.querySelector('p').hidden = !m.note;
    b.querySelector('small').textContent = a.start < 500 ? 'Near the start' : `${distance(a.start)} into the drive`;
    b.onclick = () => open(m.id, false, true);
    li.append(b); return li;
  }));
  if (!r.along.length) { const li = document.createElement('li'); li.textContent = 'You haven’t marked anything along this route yet.'; $('along').append(li); }
  $('steps').replaceChildren(...r.steps.map(s => {
    const li = document.createElement('li'), b = document.createElement('button'), d = document.createElement('small');
    b.type = 'button'; b.append(s.text); d.textContent = s.meters ? Directions.short(s.meters, MILES) : '';
    if (s.arrive) b.className = 'arrive';
    b.append(d); b.onclick = () => map.setView(s.at, 15);
    li.append(b); return li;
  }));
  const links = GoogleExport.links(r.pts, matchMedia('(pointer:coarse)').matches ? 3 : 9);
  $('gmaps').replaceChildren(...links.map((href, i) => {
    const x = document.createElement('a');
    x.className = 'button main'; x.href = href; x.target = '_blank'; x.rel = 'noopener';
    x.textContent = 'Open in Google Maps' + (links.length > 1 ? `, part ${i + 1} of ${links.length}` : '');
    return x;
  }));

  routeLayer.clearLayers();
  routes.forEach((x, i) => { if (i !== chosen) L.polyline(x.line, { color: '#66717e', weight: 6, opacity: .7 }).on('click', e => { if (!draft) { L.DomEvent.stop(e); chosen = i; showRoute(); } }).addTo(routeLayer); });
  L.polyline(r.line, { color: '#fff', weight: 11, interactive: false }).addTo(routeLayer);
  L.polyline(r.line, { color: '#1769e0', weight: 6, interactive: false }).addTo(routeLayer);
  for (const a of r.arrive) L.marker(r.pts.find(x => x.stop === a.stop).at, { interactive: false, zIndexOffset: 1000, icon: pin('end', letter(a.stop), 36) }).addTo(routeLayer);
  drawProgress(); drawOffline();
  if (zoom) { map.invalidateSize(); map.fitBounds(L.latLngBounds(r.line), $('tools').offsetHeight ? { paddingTopLeft: [40, 50], paddingBottomRight: [40, 90] } : { paddingTopLeft: [30, 24], paddingBottomRight: [30, 24] }); }
}

$('navopen').onclick = () => { if (navOpen && !editing && !draft && $('panel').classList.contains('open')) return closeNav(); openNav(); if (!full() && matchMedia('(pointer:fine)').matches) $('place-' + plan.find(p => !p.text.trim()).id).focus(); };
/* ---------- offline copies ---------- */

const planKey = () => JSON.stringify(plan.map(p => [p.text.trim(), p.road || '']));
// Where a place sits on the route itself. Used wherever a spot found through ArcGIS may not be stored.
const onRoute = (r, a) => r.line[Math.max(0, r.start.findLastIndex(m => m <= a.meters / r.meters * r.length + 1))];
const pair = p => [+p.lat.toFixed(5), +p.lng.toFixed(5)];

function packRoute(r) {
  return { meters: r.meters, seconds: r.seconds, arrive: r.arrive, steps: r.steps.map(s => ({ ...s, at: s.at && pair(L.latLng(s.at)) })), line: r.line.map(pair),
    pts: r.pts.map(p => ({ stop: p.stop, road: p.road, at: pair(p.stop !== null && plan[p.stop].unsaved ? onRoute(r, r.arrive.find(a => a.stop === p.stop)) : p.at) })) };
}
// Puts a saved route back on screen if it still matches the plan. Works with no signal.
async function showSaved() {
  const now = request, saved = await Offline.load(planTrip).catch(() => null);
  if (!saved || now !== request || saved.key !== planKey()) return false;
  const r = saved.route;
  routes = [{ ...r, saved: true, line: r.line.map(p => L.latLng(p)), pts: r.pts.map(p => ({ ...p, at: L.latLng(p.at) })) }];
  chosen = 0; say(''); $('navgo').disabled = false; showRoute(true);
  return true;
}
const megabytes = b => `${Math.max(1, Math.round(b / 1e6))} MB`;
let offlineCheck = 0;
async function drawOffline() {
  if (saving) return;
  const me = ++offlineCheck, saved = await Offline.load(planTrip).catch(() => null), r = routes[chosen];
  if (me !== offlineCheck || saving || !r) return;
  const same = saved && saved.key === planKey() && saved.route.meters === r.meters;
  $('savetrip').hidden = same; $('dropsaved').hidden = !saved; $('savebar').hidden = true;
  $('savetrip').lastChild.textContent = saved ? 'Update the offline copy' : 'Save trip for offline';
  $('savesay').textContent = !Offline.supported ? 'This browser can only save trips when the atlas is on a secure (https) address.'
    : same ? `Ready to use without a signal. Saved ${new Date(saved.when).toLocaleDateString()}, ${megabytes(saved.bytes)}.${saved.deepest < 14 ? ' It’s a long trip, so small streets are left out of the map.' : ''}`
    : saved ? 'Your offline copy is of an earlier version of this trip.' : 'Keeps the map along your route, the directions and your notes on this device.';
  $('savetrip').disabled = !Offline.supported;
}
$('savetrip').onclick = async () => {
  if (saving || !routes[chosen] || !planTrip) return;
  const r = routes[chosen], stop = saving = new AbortController();
  $('savetrip').hidden = $('dropsaved').hidden = true; $('savebar').hidden = $('savestop').hidden = false; $('savebar').value = 0;
  $('savesay').textContent = 'Saving the map…';
  let last = 0, failed = '';
  try {
    await Offline.save({ id: planTrip, key: planKey(), route: packRoute(r) }, r.line, (share, bytes) => {
      if (saving !== stop || (Date.now() - last < 200 && share < 1)) return;
      last = Date.now(); $('savebar').value = share; $('savesay').textContent = `Saving the map, ${Math.round(share * 100)}% (${megabytes(bytes)})`;
    }, stop.signal);
  } catch (err) {
    if (!stop.signal.aborted) failed = err.name === 'QuotaExceededError' ? 'There isn’t enough free space on this device to save the trip.' : 'The save didn’t finish. Check your connection and try again.';
    stop.abort();
  }
  if (saving === stop) saving = null;
  $('savestop').hidden = $('savebar').hidden = true;
  await drawOffline();
  if (failed) toast(failed);
};
$('savestop').onclick = () => saving?.abort();
$('dropsaved').onclick = async () => { await Offline.forget(planTrip); drawOffline(); toast('Removed the offline copy. Your notes and plan are still here.'); };

Offline.watch(map, liveMap, on => { $('offnote').hidden = !on; });
if (Offline.supported) navigator.serviceWorker.register('sw.js').catch(err => console.warn('offline app', err));

$('navclose').onclick = closeNav;
for (const [id, name] of [['addplace', 'plus'], ['reverse', 'swap'], ['navclose', 'close'], ['kml', 'save'], ['savetrip', 'save'], ['find', 'here']]) $(id).insertAdjacentHTML('afterbegin', icon(name));

$('kml').onclick = () => {
  const r = routes[chosen], name = data.trips.find(t => t.id === planTrip)?.name || 'Road trip';
  if (!r) return;
  const places = r.arrive.map(a => ({ name: `${letter(a.stop)}. ${plan[a.stop].text}`, at: plan[a.stop].unsaved || !plan[a.stop].at ? onRoute(r, a) : plan[a.stop].at }));
  const line = L.LineUtil.simplify(r.line.map(p => map.project(p, 15)), 3).map(p => map.unproject(p, 15));
  const notes = r.along.map(x => ({ ...x.mark, label: x.mark.kind && KINDS[x.mark.kind] })).filter(m => {
    // A saved stop that is also in the plan gets one pin, carrying its comment.
    const same = m.type === 'stop' && places.find(p => p.at.distanceTo(m.at) < 5);
    if (same) same.note = m.note;
    return !same;
  });
  download(`${name.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'Road trip'}.kml`, GoogleExport.kml(name, places, line, notes), 'application/vnd.google-earth.kml+xml');
  $('kmlhow').open = true;
};

/* ---------- trips ---------- */

let renaming = false;
function tripForm(rename) {
  renaming = rename;
  $('tripform').hidden = false;
  $('tripname').value = rename ? data.trips.find(t => t.id === trip).name : '';
  $('tripname').focus();
}
$('newTrip').onclick = () => tripForm(false);
$('renameTrip').onclick = () => tripForm(true);
$('tripcancel').onclick = () => $('tripform').hidden = true;
$('tripform').onsubmit = e => {
  e.preventDefault();
  const name = $('tripname').value.trim();
  if (!name) return $('tripname').focus();
  if (renaming) Object.assign(data.trips.find(t => t.id === trip), { name });
  else { const t = { id: uid(), name }; data.trips.push(t); pick(t.id); }
  $('tripform').hidden = true;
  store(); render();
};
function pick(id) { trip = id; try { localStorage.setItem(KEY + '-trip', id); } catch {} }
$('trip').onchange = e => { pick(e.target.value); $('tripform').hidden = true; render(); fit(shown()); };
$('deleteTrip').onclick = () => {
  const before = data, old = trip, t = data.trips.find(t => t.id === trip), n = inTrip().length;
  data = { trips: data.trips.filter(x => x !== t), marks: data.marks.filter(m => m.trip !== t.id) };
  pick('all'); $('tripform').hidden = true; store(); render();
  if (planTrip === t.id) loadPlan(null);
  tidyOffline();
  toast(`Deleted “${t.name}” and its ${n} notes.`, 'Undo', () => {
    data = { trips: [...data.trips, t], marks: [...data.marks, ...before.marks.filter(m => m.trip === t.id)] };
    pick(old); store(); render();
  });
};

// Frees the space of trips that no longer exist. Runs later, so that Undo can still bring a trip back whole.
function tidyOffline() {
  setTimeout(async () => { if (Offline.supported) for (const k of await caches.keys()) { const id = k.match(/^atlas-map-(.+)-\d+$/)?.[1]; if (id && !data.trips.some(t => t.id === id)) caches.delete(k); } }, 15000);
}

/* ---------- sharing copies ---------- */

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$('save').onclick = () => download(`road-atlas-${today()}.json`, JSON.stringify(data), 'application/json');
$('load').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let got;
  try { got = dropExample(clean(JSON.parse(await f.text()))); }
  catch { return toast('That file isn’t a road atlas copy.'); }
  let added = 0, updated = 0;
  for (const t of got.trips) {
    const mine = data.trips.find(x => x.id === t.id);
    if (!mine) data.trips.push(t);
    else if (t.planned > (mine.planned || 0)) {
      Object.assign(mine, { plan: t.plan, planned: t.planned });
      if (planTrip === t.id) loadPlan(t.id);
    }
  }
  for (const m of got.marks) {
    if (!data.trips.some(t => t.id === m.trip)) continue;
    const mine = find(m.id);
    if (!mine) { data.marks.push(m); added++; }
    else if (m.edited > mine.edited) { Object.assign(mine, m); updated++; }
  }
  pick('all'); store(); render(); if (navOpen) drawPlaces(); fit(shown());
  toast(`Added ${added} notes and updated ${updated}.`);
};
addEventListener('storage', e => { if (e.key === KEY && !draft) { const d = read(); if (d) { data = d; if (editing && !find(editing)) close(); if (!data.trips.some(t => t.id === trip)) trip = 'all'; render(); } } });

/* ---------- controls ---------- */

for (const b of $('tools').children) {
  const t = b.dataset.tool;
  b.innerHTML = t === 'stop' ? icon('coffee') + 'Add a stop' : icon('thumb', t === 'down') + (t === 'up' ? 'Good road' : 'Bad road');
  b.onclick = () => start(t);
}
$('undoPoint').onclick = () => { if (draft && !draft.busy) { draft.points.pop(); draft.legs.length = Math.max(0, draft.points.length - 1); sketchNow(); } };
$('cancel').onclick = stopDrawing;
$('finish').onclick = finish;
$('filters').onclick = e => { const b = e.target.closest('button'); if (b) { filter = b.dataset.f; render(); $('filters').querySelector('[aria-pressed=true]').focus(); } };
$('words').oninput = e => { words = e.target.value.trim(); render(); };
$('sheet').onclick = () => { $('sheet').ariaExpanded = String($('panel').classList.toggle('open')); };
addEventListener('keydown', e => { if (e.key === 'Escape') draft ? stopDrawing() : editing ? close() : navOpen && closeNav(); });
new ResizeObserver(() => map.invalidateSize()).observe($('map'));
// Browsers pause that observer for pages in the background, so check again on return.
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => map.invalidateSize(), 100); });

async function goTo(text, place) {
  const me = goTo.latest = {};
  try {
    const p = place?.at ? place : await Places.find(text, searchSpot(), place?.magic);
    if (me !== goTo.latest) return;
    if (!p) return toast(`Couldn’t find “${text}”. Try adding the state or country.`);
    p.bounds ? map.fitBounds(p.bounds, { maxZoom: 16 }) : map.setView(p.at, 16);
  } catch { toast('Place search isn’t reachable right now. You can still drag the map.'); }
}
suggest($('place'), { near: searchSpot, locate: locateMe, away, pick: p => goTo(p.text, p) });
$('search').onsubmit = e => { e.preventDefault(); const q = $('place').value.trim(); if (q) goTo(q); };
Places.onKeyFailed = () => { credit(); toast('The ArcGIS key in config.js was refused, so basic address search is on.'); };
function credit() {
  map.attributionControl.removeAttribution(CREDIT.basic).removeAttribution(CREDIT.arcgis).addAttribution(Places.key ? CREDIT.arcgis : CREDIT.basic);
}
credit();
$('find').onclick = showMe;

render();
fit(shown());
}
