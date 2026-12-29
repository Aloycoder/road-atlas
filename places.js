'use strict';
// Address lookup. Uses ArcGIS when config.js has a key; otherwise, or if the key fails, Photon and Nominatim.
const Places = {
  key: (window.ATLAS_CONFIG?.arcgisKey || '').trim(),
  onKeyFailed: () => {},
  get gap() { return this.key ? 0 : 1100; },   // Nominatim allows one search a second

  async arcgis(action, params, signal) {
    const url = `https://geocode-api.arcgis.com/arcgis/rest/services/World/GeocodeServer/${action}?`;
    const r = await fetch(url + new URLSearchParams({ f: 'json', token: this.key, ...params }), { signal });
    const body = await r.json().catch(() => ({}));
    const code = body.error?.code || (r.ok ? 0 : r.status);
    if ([401, 403, 498, 499].includes(code)) { if (this.key) { this.key = ''; this.onKeyFailed(); } }
    if (code) throw new Error('arcgis ' + code);
    return body;
  },

  // -> [{ main, detail, text, at?, bounds?, magic? }]; ArcGIS entries carry `magic` and get their spot from find().
  async suggest(text, near, signal) {
    if (this.key) {
      try {
        const { suggestions = [] } = await this.arcgis('suggest', { text, location: `${near.lng.toFixed(2)},${near.lat.toFixed(2)}`, maxSuggestions: 7 }, signal);
        return suggestions.filter(s => !s.isCollection).map(s => {
          const [main, ...rest] = s.text.split(', ');
          return { main, detail: rest.join(', '), text: s.text, magic: s.magicKey };
        });
      } catch (err) { if (signal.aborted) throw err; }
    }
    const digits = near.mine ? 2 : 1;   // about half a mile, enough to rank places without sending an exact position
    const q = new URLSearchParams({ q: text, limit: 10, lang: 'en', lat: near.lat.toFixed(digits), lon: near.lng.toFixed(digits), zoom: Math.min(12, Math.round(near.zoom)) });
    const r = await fetch('https://photon.komoot.io/api/?' + q, { signal });
    if (!r.ok) throw new Error('photon ' + r.status);
    const found = (await r.json()).features.map(f => this.describe(f, text)).filter(p => p.main);
    if (!near.mine) return found;
    // Nearby first, then the service's own order. Places an ocean away show only if there is nothing closer.
    const within = km => p => L.latLng(near).distanceTo(p.at) < km * 1000;
    const close = found.filter(within(50)), reachable = found.filter(within(5000));
    return [...close, ...(reachable.length ? reachable : found).filter(p => !close.includes(p))];
  },

  describe({ properties: p, geometry }, typed) {
    const street = [p.housenumber, p.street].filter(Boolean).join(' ');
    // Someone typing a house number wants to see the address first, not the business that is there.
    const main = (/^\d/.test(typed) && p.housenumber && p.street ? street : p.name || street) || '';
    const rest = [main === street ? '' : street, p.city, p.state, p.country === 'United States' ? '' : p.country].filter((x, i, all) => x && x !== main && all.indexOf(x) === i);
    const [lng, lat] = geometry.coordinates, x = p.extent;
    return { main, detail: rest.join(', '), text: [main, ...rest].join(', '), at: [lat, lng], bounds: x && [[x[3], x[0]], [x[1], x[2]]] };
  },

  // Asks Nominatim to prefer, not require, places within about half a degree.
  box: near => near.mine ? '&viewbox=' + [near.lng - .5, near.lat + .5, near.lng + .5, near.lat - .5].map(n => n.toFixed(2)) : '',

  // -> { at, bounds, name }, or null when there is no such place
  async find(text, near, magic) {
    const signal = AbortSignal.timeout(12000);
    if (this.key) {
      try {
        const { candidates = [] } = await this.arcgis('findAddressCandidates', { SingleLine: text, ...(magic && { magicKey: magic }), location: `${near.lng.toFixed(2)},${near.lat.toFixed(2)}`, maxLocations: 1, forStorage: false }, signal);
        const c = candidates[0], e = c?.extent;
        return c ? { at: [c.location.y, c.location.x], name: c.address, bounds: e && [[e.ymin, e.xmin], [e.ymax, e.xmax]] } : null;
      } catch (err) { if (this.key) throw err; }   // a rejected key is cleared, so carry on with the basic search
    }
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + encodeURIComponent(text) + this.box(near), { signal });
    if (!r.ok) throw new Error('places ' + r.status);
    const [p] = await r.json();
    if (!p) return null;
    const [s, n, w, e] = p.boundingbox.map(Number);
    return { at: [+p.lat, +p.lon], name: p.display_name, bounds: [[s, w], [n, e]] };
  }
};
