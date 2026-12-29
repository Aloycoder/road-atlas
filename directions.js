'use strict';
// Turns router output into plain directions, and finds which saved notes lie along a route.
const Directions = {
  time(s) {
    const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60);
    return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
  },
  short(m, miles) {
    if (miles) return m < 160 ? `${Math.max(50, Math.round(m * 3.28084 / 50) * 50)} ft` : `${m < 16093 ? (m / 1609.344).toFixed(1) : Math.round(m / 1609.344)} mi`;
    return m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${m < 10000 ? (m / 1000).toFixed(1) : Math.round(m / 1000)} km`;
  },
  road(s) {
    const ref = (s.ref || '').split(';')[0].trim().replace(/^I (?=\d)/, 'I-');
    const name = (s.name || '').split(';')[0].trim();
    return name && ref && name !== ref ? `${name} (${ref})` : name || ref;
  },
  text(s) {
    const { type, modifier: mod = '', exit } = s.maneuver, road = this.road(s), side = /left/.test(mod) ? 'left' : /right/.test(mod) ? 'right' : '';
    const onto = road ? ` onto ${road}` : '', toward = s.destinations ? ` toward ${s.destinations.replace(/^[^:]*: /, '').split(',').slice(0, 2).join(',')}` : '';
    const turn = mod === 'uturn' ? 'Make a U-turn' : mod === 'straight' || !mod ? 'Go straight' : /slight/.test(mod) ? `Bear ${side}` : /sharp/.test(mod) ? `Turn sharp ${side}` : `Turn ${side}`;
    switch (type) {
      case 'depart': return road ? `Start on ${road}` : 'Start driving';
      case 'arrive': return side ? `Arrive, on your ${side}` : 'Arrive';
      case 'new name': case 'notification': return `Continue${onto}`;
      case 'continue': return !side && mod !== 'uturn' ? `Continue${onto}` : turn + onto;
      case 'merge': return `Merge${side ? ' ' + side : ''}${onto}`;
      case 'on ramp': return `Take the ramp${side ? ` on the ${side}` : ''}${onto || toward}`;
      case 'off ramp': return `Take ${s.exits ? 'exit ' + s.exits.split(';')[0] : 'the exit'}${side ? ` on the ${side}` : ''}${toward || onto}`;
      case 'fork': return `Keep ${side || 'straight'} at the fork${toward || onto}`;
      case 'roundabout': case 'rotary': return `At the roundabout, take ${exit ? 'exit ' + exit : 'the exit'}${onto}`;
      default: return turn + onto;
    }
  },
  steps(list) {
    const out = [];
    for (const s of list) {
      // Leaving a roundabout is already covered by the instruction for entering it.
      if (/^exit r/.test(s.maneuver.type) && out.length) { out.at(-1).meters += s.distance; continue; }
      const [lng, lat] = s.maneuver.location, text = this.text(s);
      if (out.length && text === out.at(-1).text && /^Continue/.test(text)) { out.at(-1).meters += s.distance; continue; }
      out.push({ text, meters: s.distance, at: [lat, lng] });
    }
    return out;
  },

  // Joins the legs of a trip. names[i] is what to call point i, or null for a point you just drive through.
  trip(legs, names) {
    const out = [];
    legs.forEach((leg, i) => {
      const steps = this.steps(leg.steps);
      if (names[i] === null && out.length && steps.length) out.at(-1).meters += steps.shift().meters;
      const end = steps.pop() || (names[i + 1] !== null ? { at: out.at(-1)?.at } : null);
      out.push(...steps);
      if (names[i + 1] !== null && end) out.push({ text: (i === legs.length - 1 && /on your/.test(end.text) ? end.text + ', at ' : 'Arrive at ') + names[i + 1], meters: 0, at: end.at, arrive: true });
    });
    return out;
  },
  bearing(p, q) {
    const r = Math.PI / 180, y = Math.sin((q.lng - p.lng) * r) * Math.cos(q.lat * r);
    const x = Math.cos(p.lat * r) * Math.sin(q.lat * r) - Math.sin(p.lat * r) * Math.cos(q.lat * r) * Math.cos((q.lng - p.lng) * r);
    return Math.round(Math.atan2(y, x) / r + 360) % 360;
  },
  gap(p, q) {
    return Math.hypot((p.lng - q.lng) * Math.cos(p.lat * Math.PI / 180), p.lat - q.lat) * 111195;
  },
  // Index of the route point nearest to p, or -1 if none is within reach.
  nearest(line, p, reach) {
    let best = -1, d = reach;
    line.forEach((q, i) => { const g = this.gap(p, q); if (g < d) { d = g; best = i; } });
    return best;
  },
  // Metres driven so far for someone standing at `at`, or null if they are not on the route.
  travelled(route, at) {
    const i = this.nearest(route.line, at, 1000);
    if (i < 0) return null;
    // A there-and-back trip passes the same spot twice: take the pass that best continues from the last known progress.
    const limit = this.gap(at, route.line[i]) + 100, last = route.gone || 0;
    let best = i;
    route.line.forEach((p, k) => { if (this.gap(at, p) <= limit && Math.abs(route.start[k] - last) < Math.abs(route.start[best] - last)) best = k; });
    return route.gone = route.start[best];
  },

  // Matches notes to a route whose points are at most 150 m apart. Returns the notes in driving order (along), the
  // rated stretches as { mark, from, to } in metres (rated), and the totals. No mile is counted twice.
  along(line, marks, dense) {
    const CELL = .004, grid = new Map(), start = [0];
    for (let i = 1; i < line.length; i++) start.push(start[i - 1] + this.gap(line[i], line[i - 1]));
    const cell = v => Math.floor(v / CELL), roads = marks.filter(m => m.type === 'road');
    for (const mark of roads) for (const p of dense(mark.line.map(q => L.latLng(q)))) {
      const k = cell(p.lat) + ',' + cell(p.lng);
      grid.has(k) ? grid.get(k).push([p, mark]) : grid.set(k, [[p, mark]]);
    }
    const near = line.map(p => {
      const hit = new Set(), y = cell(p.lat), x = cell(p.lng);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [q, m] of grid.get((y + a) + ',' + (x + b)) || []) if (!hit.has(m) && this.gap(p, q) < 130) hit.add(m);
      return hit;
    });
    const covered = new Map(), first = new Map();
    near.forEach((hit, i) => { for (const m of hit) { covered.set(m, (covered.get(m) || 0) + (i ? start[i] - start[i - 1] : 0)); if (!first.has(m)) first.set(m, start[i]); } });
    // Roads that only cross or briefly touch the route don't count.
    const counts = new Set(roads.filter(m => covered.get(m) >= Math.min(1600, m.meters * .4)));
    const rated = [];
    near.forEach((hit, i) => {
      let mark = null;
      for (const m of hit) if (counts.has(m) && (!mark || m.edited >= mark.edited)) mark = m;   // where two overlap, the latest opinion wins
      if (!mark || !i) return;
      const last = rated.at(-1);
      if (last && last.mark === mark && start[i - 1] - last.to < 400) last.to = start[i];
      else rated.push({ mark, from: Math.max(start[i - 1], last ? last.to : 0), to: start[i] });
    });
    const along = [...counts].map(mark => ({ mark, start: first.get(mark) }));
    for (const mark of marks) if (mark.type === 'stop') {
      const i = this.nearest(line, L.latLng(mark.at), 1600);
      if (i >= 0) along.push({ mark, start: start[i] });
    }
    const sum = r => rated.filter(s => s.mark.rating === r).reduce((t, s) => t + s.to - s.from, 0);
    return { along: along.sort((a, b) => a.start - b.start), rated, start, length: start.at(-1) || 1, good: sum('up'), bad: sum('down') };
  }
};
