'use strict';
// Address suggestions under a text box. Lookups go through places.js.
// options: near() -> { lat, lng, zoom } to favour nearby places; locate() asks for the person's location, true if it changed;
// away(at) -> distance text; saved(text) -> own places to list first; pick(place);
// actions() -> choices such as "Pick on the map", offered before anything is typed
function suggest(input, { near, locate, away = () => '', saved = () => [], actions = () => [], pick }) {
  const box = document.createElement('div'), list = document.createElement('ul'), status = document.createElement('span');
  box.className = 'suggest'; input.before(box); box.append(input, list, status);
  list.id = input.id + 'list'; list.role = 'listbox'; list.ariaLabel = 'Suggestions'; list.hidden = true;
  status.className = 'sr'; status.role = 'status';
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-controls', list.id);
  input.ariaAutoComplete = 'list'; input.ariaExpanded = 'false';
  let places = [], active = -1, timer, asking;

  function hide() {
    clearTimeout(timer); asking?.abort();
    list.hidden = true; active = -1; status.textContent = '';
    input.ariaExpanded = 'false'; input.removeAttribute('aria-activedescendant');
  }
  function choose(place) { hide(); if (place.run) return place.run(); input.value = place.text; pick(place); }
  function highlight(i) {
    active = i;
    [...list.children].forEach((li, n) => li.ariaSelected = String(n === i));
    if (i < 0) return input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-activedescendant', list.children[i].id);
    list.children[i].scrollIntoView({ block: 'nearest' });
  }
  function show(found) {
    places = found; active = -1;
    input.removeAttribute('aria-activedescendant');
    list.replaceChildren(...found.map((p, i) => {
      const li = document.createElement('li'), b = document.createElement('b'), small = document.createElement('small');
      li.id = `${list.id}-${i}`; li.role = 'option'; li.ariaSelected = 'false';
      if (p.run) li.className = 'act';
      if (p.icon) li.insertAdjacentHTML('beforeend', p.icon);
      b.textContent = p.main; small.textContent = [away(p.at), p.detail].filter(Boolean).join(' · ');
      li.append(b, small);
      li.onclick = () => choose(p);
      return li;
    }));
    list.hidden = !found.length;
    input.ariaExpanded = String(!!found.length);
    // On a phone, move the box to the top of the drawer so the list has room above the keyboard.
    if (found.length && box.closest('#panel') && matchMedia('(max-width:800px)').matches) box.scrollIntoView({ block: 'start' });
    status.textContent = found.length ? `${found.length} suggestions` : '';
  }
  async function look(text, own) {
    asking = new AbortController();
    const { signal } = asking;
    try {
      const seen = new Set(), found = (await Places.suggest(text, near(), signal)).filter(p => {
        const key = p.text.toLowerCase();
        return !seen.has(key) && seen.add(key);
      });
      if (!signal.aborted) show(own.length || found.length ? [...own, ...found].slice(0, 7) : actions());
    } catch { /* offline or replaced by newer typing: the box still works without suggestions */ }
  }

  function update() {
    clearTimeout(timer); asking?.abort();
    const text = input.value.trim();
    if (!text) return show(actions());
    const own = saved(text);
    show(own);
    if (text.length >= 3) timer = setTimeout(look, 300, text, own);
  }
  input.addEventListener('input', update);
  input.addEventListener('click', () => { if (list.hidden) show(actions()); });
  input.addEventListener('focus', async () => {
    show(actions());
    // The browser may ask for permission here; redo what is on screen if the answer changes what is nearby.
    if (await locate?.() && input.value.trim() && !list.hidden && active < 0 && !places[0]?.run) update();
  });
  input.addEventListener('keydown', e => {
    if (e.isComposing || list.hidden) return;
    const n = places.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); highlight(active + 1 < n ? active + 1 : 0); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(active > 0 ? active - 1 : n - 1); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(places[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); }
  });
  list.addEventListener('mousedown', e => e.preventDefault());   // keeps the box focused so a tap isn't lost to blur
  input.addEventListener('blur', hide);
  input.form.addEventListener('submit', hide);
}
