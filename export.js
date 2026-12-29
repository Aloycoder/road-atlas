'use strict';
// Hands a planned trip to Google: links for Google Maps, and a KML file for Google My Maps.
const GoogleExport = {
  // pts: [{ at, stop }] in driving order, where stop is null for points that only keep the route on a road.
  // A link holds 9 places between start and end, or 3 in a phone browser, so long trips become several links.
  links(pts, max) {
    let list = pts;
    if (pts.length - 2 > max) {   // too many: keep just the middle point of each road
      list = pts.filter((p, i) => p.stop !== null || (pts[i - 1]?.stop === null && pts[i + 1]?.stop === null) || (pts[i - 1]?.road !== p.road && pts[i + 1]?.road !== p.road));
    }
    const out = [], text = p => `${p.at.lat.toFixed(5)},${p.at.lng.toFixed(5)}`;
    for (let i = 0; i < list.length - 1; i += max + 1) {
      const part = list.slice(i, i + max + 2), between = part.slice(1, -1).map(text);
      out.push('https://www.google.com/maps/dir/?' + new URLSearchParams({ api: 1, origin: text(part[0]), destination: text(part.at(-1)), travelmode: 'driving', ...(between.length && { waypoints: between.join('|') }) }));
    }
    return out;
  },

  // My Maps doesn't fully support folders, so everything is one flat list.
  // places: [{ name, at, note? }], line: [LatLng], notes: marks to include
  kml(name, places, line, notes) {
    const x = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const at = p => `${(p.lng ?? p[1]).toFixed(5)},${(p.lat ?? p[0]).toFixed(5)}`;
    const item = (title, note, style, shape) => `<Placemark><name>${x(title)}</name>${note ? `<description>${x(note)}</description>` : ''}<styleUrl>#${style}</styleUrl>${shape}</Placemark>`;
    const dot = p => `<Point><coordinates>${at(p)}</coordinates></Point>`, path = l => `<LineString><tessellate>1</tessellate><coordinates>${l.map(at).join(' ')}</coordinates></LineString>`;
    // KML colours are written alpha, blue, green, red.
    const pin = (id, c) => `<Style id="${id}"><IconStyle><color>${c}</color><Icon><href>https://maps.google.com/mapfiles/kml/paddle/wht-blank.png</href></Icon></IconStyle></Style>`;
    const pen = (id, c, w) => `<Style id="${id}"><LineStyle><color>${c}</color><width>${w}</width></LineStyle></Style>`;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${x(name)}</name>\n`
      + [pin('place', 'ffe06917'), pin('up', 'ff00652f'), pin('down', 'ff4f00b0'), pin('none', 'ff2e2014'), pen('route', 'ffe06917', 4), pen('goodroad', 'ff00e08f', 8), pen('badroad', 'ff944dff', 8)].join('') + '\n'
      + [item('Route', '', 'route', path(line)),
        ...notes.filter(m => m.type === 'road').map(m => item(m.title || 'Highlighted road', [m.rating === 'up' ? 'Good road.' : 'Bad road.', m.note].filter(Boolean).join(' '), m.rating === 'up' ? 'goodroad' : 'badroad', path(m.line))),
        ...places.map(p => item(p.name, p.note, 'place', dot(p.at))),
        ...notes.filter(m => m.type === 'stop').map(m => item(m.title || m.label, [m.label + '.', { up: 'Thumbs up.', down: 'Thumbs down.' }[m.rating], m.note].filter(Boolean).join(' '), m.rating || 'none', dot(m.at)))].join('\n')
      + '\n</Document></kml>\n';
  }
};
