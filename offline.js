'use strict';
// Saves a planned trip to this device: its route, and a map of the area along it, for use without a signal.
// Map data comes from OpenFreeMap, which allows offline copies of up to 3,000 tiles and 50 MB each, fetched at most
// four at a time and only when a person asks. (tile.openstreetmap.org, used for the normal map, forbids offline copies.)
const Offline = {
  HOST: 'https://tiles.openfreemap.org/',
  LIB: 'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl',
  BRIDGE: 'https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js',
  KEY: 'https://atlas.offline/',          // made-up address used to label things in the browser's cache
  MAX_TILES: 2900, MAX_BYTES: 48e6,
  supported: 'caches' in window && 'serviceWorker' in navigator,

  /* ---------- choosing and downloading tiles ---------- */

  // Wide coverage when zoomed out, a strip of about half a mile each side when zoomed in. Long trips stop at a lower zoom.
  tiles(line) {
    const all = [];
    let deepest = 0;
    for (let z = 0; z <= 14; z++) {
      const n = 2 ** z, pad = z <= 12 ? 1 : .35, here = new Set();
      for (const p of line) {
        const s = Math.sin(p.lat * Math.PI / 180), x = (p.lng + 180) / 360 * n, y = (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
        for (let a = Math.floor(x - pad); a <= Math.floor(x + pad); a++) for (let b = Math.floor(y - pad); b <= Math.floor(y + pad); b++) {
          if (b >= 0 && b < n) here.add(`${z}/${(a + n) % n}/${b}`);
        }
      }
      if (all.length + here.size > this.MAX_TILES) break;
      all.push(...here); deepest = z;
    }
    return { all, deepest };
  },

  async get(url, signal) {
    for (let go = 0; ; go++) {
      try {
        const r = await fetch(url, { signal });
        if (r.status === 404 || r.status === 204) return { body: new ArrayBuffer(0), size: 0 };   // open sea
        if (!r.ok) throw new Error(url + ' ' + r.status);
        const body = await r.arrayBuffer();
        return { body, size: Number(r.headers.get('content-length')) || body.byteLength, type: r.headers.get('content-type') };
      } catch (err) {
        if (signal?.aborted || go === 2) throw err;
        await new Promise(r => setTimeout(r, 800 * (go + 1)));
      }
    }
  },
  put(cache, key, { body, type }) { return cache.put(this.KEY + key, new Response(body, { headers: { 'content-type': type || 'application/octet-stream' } })); },

  // Style, lettering and symbols, shared by all saved trips.
  async base(signal) {
    const cache = await caches.open('atlas-map-base');
    const { sources, sprite, glyphs } = await (await fetch(this.HOST + 'styles/liberty', { signal })).json().then(async style => {
      const keep = structuredClone(style);
      delete keep.sources.ne2_shaded;
      keep.layers = keep.layers.filter(l => l.source !== 'ne2_shaded');
      keep.sources.openmaptiles = { type: 'vector', tiles: ['saved://tile/{z}/{x}/{y}'], maxzoom: 14, attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' };
      keep.sprite = 'saved://sprite/s'; keep.glyphs = 'saved://glyph/{fontstack}/{range}';
      await cache.put(this.KEY + 'style', new Response(JSON.stringify(keep)));
      return style;
    });
    const jobs = ['.json', '.png', '@2x.json', '@2x.png'].map(x => ['sprite/s' + x, sprite + x]);
    for (const font of ['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic']) for (const range of ['0-255', '256-511', '8192-8447']) jobs.push([`glyph/${encodeURIComponent(font)}/${range}`, glyphs.replace('{fontstack}', encodeURIComponent(font)).replace('{range}', range)]);
    await this.each(jobs, async ([key, url]) => this.put(cache, key, await this.get(url, signal)));
    // The app itself, in case the background worker hasn't stored these yet.
    const app = await caches.open('atlas-app');
    await this.each([this.LIB + '.js', this.LIB + '.css', this.BRIDGE], async u => { if (!await app.match(u)) await app.add(new Request(u, { signal })); });
    const info = await (await fetch(sources.openmaptiles.url, { signal })).json();
    return info.tiles[0];
  },
  async each(list, act) {
    const queue = list.values();
    await Promise.all([1, 2, 3, 4].map(async () => { for (const item of queue) await act(item); }));
  },

  // trip = { id, plan, route }; report(share done 0..1, bytes so far)
  async save(trip, line, report, signal) {
    navigator.storage?.persist?.().catch(() => {});   // ask the browser not to clear it when space runs low
    const name = `atlas-map-${trip.id}-${Date.now()}`, { all, deepest } = this.tiles(line);
    try {
      const url = await this.base(signal), cache = await caches.open(name);
      let done = 0, bytes = 0, saved = 0;
      await this.each(all, async t => {
        if (bytes < this.MAX_BYTES) {   // tiles are in zoom order, so a full quota only costs the closest detail
          const [z, x, y] = t.split('/'), got = await this.get(url.replace('{z}', z).replace('{x}', x).replace('{y}', y), signal);
          await this.put(cache, 'tile/' + t, got);
          bytes += got.size; saved++;
        }
        report(++done / all.length, bytes);
      });
      const info = { ...trip, when: Date.now(), tiles: saved, bytes, deepest };
      await cache.put(this.KEY + 'trip', new Response(JSON.stringify(info)));   // written last: marks the copy as complete
      await this.forget(trip.id, name);
      return info;
    } catch (err) { await caches.delete(name); throw err; }
  },
  async names(id) { return (await caches.keys()).filter(k => k.startsWith(`atlas-map-${id}-`)); },
  async forget(id, except) { for (const k of await this.names(id)) if (k !== except) await caches.delete(k); },
  async load(id) {
    if (!this.supported || !id) return null;
    for (const k of (await this.names(id)).reverse()) { const r = await (await caches.open(k)).match(this.KEY + 'trip'); if (r) return r.json(); }
    return null;
  },
  async any() {
    if (!this.supported) return false;
    for (const k of await caches.keys()) if (/^atlas-map-(?!base$)/.test(k) && await (await caches.open(k)).match(this.KEY + 'trip')) return true;
    return false;
  },

  /* ---------- showing the saved map ---------- */

  async layer() {
    if (this.gl) return this.gl;
    const add = (tag, o) => new Promise((ok, no) => document.head.append(Object.assign(document.createElement(tag), o, { onload: ok, onerror: () => no(new Error('library')) })));
    if (!window.maplibregl) {
      add('link', { rel: 'stylesheet', href: this.LIB + '.css' }).catch(() => {});
      await add('script', { src: this.LIB + '.js' });
      await add('script', { src: this.BRIDGE });
      maplibregl.addProtocol('saved', async req => {
        const path = req.url.replace('saved://', ''), hit = await caches.match(this.KEY + path);
        if (hit) return { data: req.type === 'json' ? await hit.json() : await hit.arrayBuffer() };
        if (path.startsWith('glyph/')) return { data: new ArrayBuffer(0) };   // a script we didn't save: skip those letters
        throw new Error('not saved: ' + path);                                 // the map then stretches a less detailed tile
      });
    }
    const style = await (await caches.match(this.KEY + 'style')).json();
    return this.gl = L.maplibreGL({ style, interactive: false });
  },

  // Swaps between the live and the saved map. Weak signal often looks "online" to the browser, so failed map
  // pictures count too, and while on the saved map it checks now and then whether the live one is back.
  watch(map, live, changed) {
    let on = false, busy = false, misses = 0, timer;
    const show = async want => {
      if (want === on || busy || (want && !await this.any())) return;
      busy = true;
      try {
        if (want) { (await this.layer()).addTo(map); live.remove(); } else { live.addTo(map); this.gl.remove(); }
        on = want; misses = 0; changed(on);
        clearInterval(timer);
        if (on) timer = setInterval(back, 45000);
      } catch (err) { console.warn('saved map', err); } finally { busy = false; }
    };
    const back = async () => {
      if (!navigator.onLine) return;
      try { if ((await fetch('https://tile.openstreetmap.org/0/0/0.png', { cache: 'no-store', signal: AbortSignal.timeout(6000) })).ok) show(false); } catch {}
    };
    live.on('tileerror', () => { if (++misses >= 4) show(true); }).on('tileload', () => misses = 0);
    addEventListener('offline', () => show(true));
    addEventListener('online', back);
    if (!navigator.onLine) show(true);
    return show;
  }
};
