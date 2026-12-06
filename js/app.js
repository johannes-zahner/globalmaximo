/* Globalmaximo – Oberfläche (Pass-and-Play auf einem iPad). */
{
  'use strict';
  const L = window.GlobalmaximoLogic;
  const DATA = window.GLOBALMAXIMO_DATA;
  const MAP = window.GLOBALMAXIMO_MAP;
  const BY = L.indexCountries(DATA);
  const STORE = 'globalmaximo.v3';
  const TAP_LOCK_MS = 450; // schützt vor Doppeltipps, wenn an derselben Stelle ein neuer Knopf erscheint
  const STEP_MS = 300;     // Figur: Zeit pro Feld
  // Farbe + Symbol, damit Spieler auch ohne Farbsehen unterscheidbar sind
  const COLORS = [
    { name: 'Rot', hex: '#d7263d', text: '#fff', sym: '●' },
    { name: 'Blau', hex: '#1f63c6', text: '#fff', sym: '▲' },
    { name: 'Grün', hex: '#16884a', text: '#fff', sym: '■' },
    { name: 'Gelb', hex: '#f2b300', text: '#10213f', sym: '◆' },
    { name: 'Lila', hex: '#7d3fb8', text: '#fff', sym: '★' }
  ];
  const REGION = {
    Europa: '#a3d67f', Afrika: '#f7b45c', Asien: '#f6d44c', Nordamerika: '#f2a9c2', Mittelamerika: '#f2a9c2',
    Karibik: '#9ed9e6', 'Südamerika': '#f09a84', Ozeanien: '#c2b2f0'
  };
  const HURDLE = { map: 'Land finden', capital: 'Hauptstadt' };
  const REF_ISO = 'DE'; // Vergleichsmarke auf dem Wertbalken
  const FAN = ['JP', 'BR', 'DE', 'KE', 'AU'];
  const PLANNED = DATA.countries.filter((c) => c.plan != null).sort((a, b) => a.plan - b.plan);
  const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ALL_CATS = DATA.categories.map((c) => c.id);
  const freshDraft = () => ({ count: 3, names: ['', '', '', '', ''], cards: 5, categories: ALL_CATS.slice(), easy: false, scope: 'main' });

  // peek: Karten kurz ausblenden, um die Weltkarte zu sehen · anim: Figuren laufen gerade
  const S = { moving: null, anim: false, peek: false, screen: 'setup', draft: freshDraft(), game: null, sel: null, busy: false, gen: 0, lockUntil: 0, shown: null, quiz: null, layout: null };

  /* ---------- Speichern ---------- */
  const snapshot = () => ({ draft: S.draft, game: S.game, screen: S.screen, quiz: S.quiz && S.quiz.step === 'result' ? S.quiz : null });
  function save() { try { localStorage.setItem(STORE, JSON.stringify(snapshot())); } catch (e) { /* privat / voll */ } }
  function load() { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return null; } }
  function cleanDraft(d) {
    const out = freshDraft();
    if (!d || typeof d !== 'object') return out;
    const n = Number(d.count);
    if (n >= L.MIN_PLAYERS && n <= L.MAX_PLAYERS) out.count = n;
    if (Array.isArray(d.names)) out.names = out.names.map((_, i) => (typeof d.names[i] === 'string' ? d.names[i].slice(0, 14) : ''));
    if (L.CARD_MODES.includes(d.cards)) out.cards = d.cards;
    if (out.cards < out.count) out.cards = 5;
    if (Array.isArray(d.categories)) {
      const cats = ALL_CATS.filter((id) => d.categories.includes(id));
      if (cats.length) out.categories = cats;
    }
    out.easy = d.easy === true;
    out.scope = d.scope === 'all' ? 'all' : 'main';
    return out;
  }

  /* ---------- Hilfen ---------- */
  /* offizielle Flaggen als SVG im Ordner flags/ (Wikimedia Commons, gemeinfrei) */
  function flagHtml(iso, cls = '') {
    if (!/^[A-Z]{2}$/.test(iso)) return '';
    return `<img class="flag ${cls}" src="flags/${iso.toLowerCase()}.svg" alt="" draggable="false" decoding="async">`;
  }
  /* Hürden-Symbole: Lupe = Land auf der Karte suchen, Skyline = Hauptstadt */
  const ICON = {
    map: '<circle cx="10" cy="10" r="6.3" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M5.6 10a4.4 4.4 0 0 1 4.4-4.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity=".55"/><path d="M14.7 14.7 20.6 20.6" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>',
    capital: '<path fill="currentColor" d="M1 20.8h22V22.5H1zM2 13h3.2v7.8H2zM5.9 7.2h2.9v13.6H5.9zM6.8 7.2l.55-3.6.55 3.6zM9.6 15h4.8v5.8H9.6zM10.2 12.6h3.6V15h-3.6zM10 12.6a2 2 0 0 1 4 0zM11.75 8.3h.5v2.4h-.5zM15.2 10h3.1v10.8h-3.1zM18.9 14.2h3.1v6.6h-3.1z"/><path fill="#fff" opacity=".85" d="M2.7 14.2h.8v1h-.8zM2.7 16.4h.8v1h-.8zM3.9 14.2h.8v1h-.8zM6.6 9h.6v1h-.6zM7.6 9h.6v1h-.6zM6.6 11.4h.6v1h-.6zM7.6 11.4h.6v1h-.6zM6.6 13.8h.6v1h-.6zM7.6 13.8h.6v1h-.6zM10.5 16.2h.7v4.6h-.7zM11.65 16.2h.7v4.6h-.7zM12.8 16.2h.7v4.6h-.7zM15.9 11.4h.7v1h-.7zM16.9 11.4h.7v1h-.7zM15.9 13.8h.7v1h-.7zM16.9 13.8h.7v1h-.7zM19.6 15.6h.7v1h-.7zM20.7 15.6h.7v1h-.7z"/>'
  };
  /* Kategorie-Symbole (24×24, Farbe = currentColor). Neue Kategorie ohne Symbol bekommt einen Punkt. */
  const S2 = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
  const CAT_ICON = {
    einwohner: '<circle cx="9" cy="7.5" r="3.6"/><path d="M2.3 20.5c0-4.2 3-6.8 6.7-6.8s6.7 2.6 6.7 6.8z"/><circle cx="17.2" cy="8.6" r="2.9"/><path d="M15.6 13.6c.5-.1 1-.2 1.6-.2 3.1 0 5 2.4 5 6.1h-4.8c0-2.4-.7-4.4-1.8-5.9z"/>',
    flaeche: `<path d="M5.5 3.5 10 2l5.5 2.5L20 3v13.5l-4.5 1.5L10 15.5 5.5 17z" ${S2} stroke-width="1.9"/><path d="M3 20.5h18M3 20.5l2.2-1.6M3 20.5l2.2 1.6M21 20.5l-2.2-1.6M21 20.5l-2.2 1.6" ${S2} stroke-width="1.7"/><path d="M7 6.6 10 5.5l5.5 2.5 3-1v7.4l-3 1L10 12.9 7 14z"/>`,
    dichte: '<circle cx="5" cy="5" r="2.3"/><circle cx="12" cy="5" r="2.3"/><circle cx="19" cy="5" r="2.3"/><path d="M1.5 11.3a3.5 3.5 0 0 1 7 0zM8.5 11.3a3.5 3.5 0 0 1 7 0zM15.5 11.3a3.5 3.5 0 0 1 7 0z"/><circle cx="5" cy="14.6" r="2.3"/><circle cx="12" cy="14.6" r="2.3"/><circle cx="19" cy="14.6" r="2.3"/><path d="M1.5 20.9a3.5 3.5 0 0 1 7 0zM8.5 20.9a3.5 3.5 0 0 1 7 0zM15.5 20.9a3.5 3.5 0 0 1 7 0z"/>',
    bip_pro_kopf: '<rect x="1.5" y="6" width="21" height="12.5" rx="2"/><circle cx="12" cy="12.25" r="3.6" fill="#fff"/><path d="M12 10.1v4.3M13.3 11c-.3-.5-.8-.7-1.4-.7-.8 0-1.3.4-1.3 1s.6.8 1.4 1c.8.2 1.4.5 1.4 1.1s-.6 1-1.4 1c-.7 0-1.2-.3-1.5-.8" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><circle cx="5" cy="12.25" r="1.2" fill="#fff"/><circle cx="19" cy="12.25" r="1.2" fill="#fff"/>',
    co2: '<path d="M2 21.5V12l4.5 2.8V12l4.5 2.8V12l4.5 2.8V6h3.5v15.5z"/><path d="M14.6 6.2a3.3 3.3 0 0 1 3.7-3.9 3 3 0 0 1 5 1.7 2.4 2.4 0 0 1-1 4.5h-6a2.3 2.3 0 0 1-1.7-2.3z"/>',
    aerzte: `<path d="M8.5 6.5V4.8A1.8 1.8 0 0 1 10.3 3h3.4a1.8 1.8 0 0 1 1.8 1.8v1.7" ${S2} stroke-width="2"/><rect x="2" y="6.5" width="20" height="14.5" rx="2.6"/><path d="M10.4 9.6h3.2v2.7h2.7v3.2h-2.7v2.7h-3.2v-2.7H7.7v-3.2h2.7z" fill="#fff"/>`,
    touristen: `<path d="M9 6.5V4.6A1.6 1.6 0 0 1 10.6 3h2.8A1.6 1.6 0 0 1 15 4.6v1.9" ${S2} stroke-width="2"/><rect x="2.5" y="6.5" width="19" height="14" rx="2.6"/><path d="M7.5 6.5v14M16.5 6.5v14" stroke="#fff" stroke-width="1.6"/>`,
    mobilfunk: '<rect x="6" y="1.8" width="12" height="20.4" rx="2.6"/><rect x="8" y="4.6" width="8" height="12.8" rx=".7" fill="#fff"/><circle cx="12" cy="19.7" r="1.1" fill="#fff"/>',
    strassen: '<path d="M9.3 2.5h5.4L21.5 21.5h-19z"/><path d="M12 4.6v2.4M12 9.6v3M12 15.6v3.8" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
    gefangene: `<circle cx="12" cy="8" r="3.3"/><path d="M5.6 21.5c0-4.6 2.9-7.6 6.4-7.6s6.4 3 6.4 7.6z"/><path d="M2.5 2.5h19M2.5 21.5h19M5 2.5v19M9.7 2.5v19M14.3 2.5v19M19 2.5v19" ${S2} stroke-width="1.8" stroke="currentColor"/>`,
    geburtenrate: `<path d="M12 2.8a8.2 8.2 0 0 1 8.2 8.2H12z"/><path d="M3.2 11.5h17a6.3 5 0 0 1-6.3 5H9.5a6.3 5 0 0 1-6.3-5z"/><circle cx="8" cy="19.6" r="2.1"/><circle cx="16" cy="19.6" r="2.1"/><path d="M3.2 11.5 1.6 8" ${S2} stroke-width="1.8"/>`,
    hoechster_punkt: '<path d="M1.5 21 9.5 5.5l4.3 7.6 2.6-3.7L22.5 21z"/><path d="M9.5 5.5l2.3 4.1-1.3-.7-1 1-1-1-1.2.7z" fill="#fff"/>'
  };
  const CAT_COLORS = ['#f6d44c', '#a3d67f', '#f7b45c', '#9ed9e6', '#c9b8f2', '#f2a9c2', '#f09a84', '#8fd3b6', '#ffe08a', '#b5c8f2', '#e3c49c', '#d4e88a'];
  const catColor = (id) => CAT_COLORS[Math.max(0, ALL_CATS.indexOf(id)) % CAT_COLORS.length];
  const catIcon = (id, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="currentColor">${CAT_ICON[id] || '<circle cx="12" cy="12" r="6"/>'}</g></svg>`;
  const icon = (type, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[type]}</svg>`;
  /* Weltkarte: ein Pfad pro Land, Farben wie auf der Wikimedia-Karte */
  const LAND = MAP.countries.map((c) => `<path fill="${c.c}" d="${c.d}"/>`).join('');
  const nextHurdle = (pos) => L.hurdles().find((h) => h >= pos);
  const pal = (i) => COLORS[i] || COLORS[0];
  const pvars = (i) => `--pc:${pal(i).hex};--pt:${pal(i).text}`;
  const cat = () => L.category(DATA, S.game ? S.game.round.categoryId : ALL_CATS[0]);
  /* Werte lesbar: große Zahlen in Mio./Mrd., kleine mit Nachkommastellen (höchstens so viele wie in der Excel-Datei) */
  const NF = {};
  const nf = (d) => NF[d] || (NF[d] = new Intl.NumberFormat('de-DE', { maximumFractionDigits: d }));
  function numParts(v, c) {
    if (v >= 1e9) return [nf(2).format(v / 1e9), 'Mrd.'];
    if (v >= 1e6) return [nf(v >= 1e8 ? 0 : v >= 1e7 ? 1 : 2).format(v / 1e6), 'Mio.'];
    return [nf(Math.min(c.decimals || 0, v < 10 ? 2 : v < 100 ? 1 : 0)).format(v), ''];
  }
  const valueHtml = (v, c = cat()) => { const [n, big] = numParts(v, c); return `${n}<small>${big ? big + ' ' : ''}${esc(c.unit)}</small>`; };
  const valueText = (v, c = cat()) => { const [n, big] = numParts(v, c); return `${n} ${big ? big + ' ' : ''}${c.unit}`; };
  const player = (id) => S.game.players[id];
  const symName = (p) => `<span class="sym" aria-hidden="true">${pal(p.color).sym}</span>${esc(p.name)}`;
  const locked = () => S.busy || performance.now() < S.lockUntil;
  const lock = () => { S.lockUntil = performance.now() + TAP_LOCK_MS; };
  const shownPos = (id) => (S.shown ? S.shown[id] : player(id).pos);
  const names = (ids) => { const n = ids.map((id) => player(id).name); return n.length > 1 ? `${n.slice(0, -1).join(', ')} und ${n[n.length - 1]}` : n[0]; };
  function say(text) { const el = $('say'); el.textContent = ''; setTimeout(() => { el.textContent = text; }, 30); }

  /* Logarithmische Skala über alle Länder der Kategorie: kleine und große Werte bleiben sichtbar. */
  const SCALES = {};
  function logScale(catId) {
    if (SCALES[catId]) return SCALES[catId];
    const vals = DATA.countries.map((c) => c.values[catId]).filter((v) => v > 0);
    const lo = Math.log(Math.min(...vals));
    const hi = Math.log(Math.max(...vals));
    return (SCALES[catId] = (v) => Math.max(0.02, Math.min(1, (Math.log(v) - lo) / (hi - lo))));
  }

  /* Natural-Earth-Projektion, gleiche Formel wie tools/build_map.py */
  function project(lat, lon) {
    const l = lon * Math.PI / 180, p = lat * Math.PI / 180, p2 = p * p, p4 = p2 * p2;
    const x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
    const y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
    return [(x + MAP.xmax) * MAP.k, (MAP.ytop - y) * MAP.k];
  }
  function markersSvg(scale, mark = {}) {
    return PLANNED.map((c) => {
      const [x, y] = project(c.lat, c.lon);
      const cls = mark[c.plan] ? ` ${mark[c.plan]}` : '';
      return `<g class="mk${cls}${c.plan > 99 ? ' n3' : ''}" data-nr="${c.plan}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale})"><circle class="hit" r="24"/><circle class="dot" r="14"/><text dy=".36em">${c.plan}</text></g>`;
    }).join('');
  }

  /* halber Abstand jeder Nummer zur nächsten (in Karteneinheiten): so groß darf ihr Kreis werden */
  const ROOM = (() => {
    const pts = PLANNED.map((c) => project(c.lat, c.lon));
    const out = {};
    PLANNED.forEach((c, i) => {
      let d = Infinity;
      pts.forEach((p, j) => { if (j !== i) d = Math.min(d, Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); });
      out[c.plan] = d / 2;
    });
    return out;
  })();

  /* ---------- Render ---------- */
  function render() {
    const inGame = S.screen === 'game' && S.game;
    $('setup').hidden = !!inGame;
    $('game').hidden = !inGame;
    $('topActions').hidden = !inGame;
    if (inGame) renderGame(); else { $('cat').innerHTML = ''; renderSetup(); }
  }

  function renderSetup() {
    const d = S.draft;
    $('countSeg').innerHTML = [2, 3, 4, 5].map((n) =>
      `<button type="button" role="radio" aria-checked="${n === d.count}" class="${n === d.count ? 'on' : ''}" data-n="${n}">${n}</button>`).join('');
    $('cardSeg').innerHTML = L.CARD_MODES.map((n) =>
      `<button type="button" role="radio" aria-checked="${n === d.cards}" class="${n === d.cards ? 'on' : ''}" data-cards="${n}" ${n < d.count ? 'disabled' : ''}>${n}</button>`).join('');
    $('cardNote').textContent = d.count > 4 ? 'Bei 5 Spielern immer 5 Karten.' : d.cards === 4 ? 'Ränge 1 bis 4, kürzere Runden.' : 'Ränge 1 bis 5.';
    if ($('names').querySelectorAll('input').length !== d.count) {
      $('names').innerHTML = COLORS.slice(0, d.count).map((c, i) =>
        `<label class="name"><span class="tok" style="${pvars(i)}" aria-hidden="true">${c.sym}</span><input id="name-${i}" data-i="${i}" type="text" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="${i < d.count - 1 ? 'next' : 'done'}" placeholder="${esc(c.name)}" value="${esc(d.names[i] || '')}" aria-label="Name Spieler ${i + 1} (${esc(c.name)})"></label>`).join('');
    }
    $('catPick').innerHTML = DATA.categories.map((c) => {
      const on = d.categories.includes(c.id);
      return `<button type="button" class="catchip${on ? ' on' : ''}" data-cat="${c.id}" aria-pressed="${on}" style="--cc:${catColor(c.id)}"><span class="cicon">${catIcon(c.id)}</span><span class="cname2">${esc(c.name)}${c.level === 'schwer' ? '<small class="hard">knifflig</small>' : ''}</span></button>`;
    }).join('');
    $('catCount').textContent = `${d.categories.length} von ${ALL_CATS.length} gewählt`;
    $('catAll').textContent = d.categories.length === ALL_CATS.length ? 'Alle abwählen' : 'Alle wählen';
    $('modeSeg').innerHTML = [['0', 'Normal'], ['1', 'Einfach']].map(([v, t]) =>
      `<button type="button" role="radio" aria-checked="${(v === '1') === d.easy}" class="${(v === '1') === d.easy ? 'on' : ''}" data-easy="${v}">${t}</button>`).join('');
    $('modeNote').innerHTML = d.easy
      ? `Alle Hürden: ${icon('map', 'inl')}Land auf der Karte finden.`
      : `Abwechselnd ${icon('map', 'inl')}Land finden und ${icon('capital', 'inl')}Hauptstadt.`;
    const nMain = DATA.countries.filter((c) => L.inScope(c, { scope: 'main' })).length;
    $('scopeSeg').innerHTML = [['main', `${nMain} Länder`], ['all', `Alle ${DATA.countries.length}`]].map(([v, t]) =>
      `<button type="button" role="radio" aria-checked="${v === d.scope}" class="${v === d.scope ? 'on' : ''}" data-scope="${v}">${t}</button>`).join('');
    $('scopeNote').textContent = d.scope === 'main'
      ? 'Die bekannteren Länder: ab 3 Mio. Einwohner, in Europa oder viel besucht.'
      : 'Auch kleine Inselstaaten und Kleinstaaten.';
    $('poolInfo').textContent = `${d.scope === 'main' ? nMain : DATA.countries.length} Länder`;
    const resume = $('btnResume');
    resume.hidden = !S.game;
    if (S.game) resume.textContent = `Weiterspielen (Runde ${S.game.round.number})`;
    if (!$('fan').childElementCount) {
      $('fan').innerHTML = FAN.map((iso, i) => {
        const tok = i === 1 ? `<span class="tok" style="${pvars(0)}">2</span>` : i === 3 ? `<span class="tok" style="${pvars(2)}">4</span>` : '<span class="empty"></span>';
        return `<div class="card" style="--r:${(i - 2) * 11}deg;--y:${Math.abs(i - 2) * 10}px">${cardHtml(iso)}<span class="slot">${tok}</span></div>`;
      }).join('');
    }
  }

  function cardHtml(iso) {
    const c = BY[iso];
    const rc = REGION[c.region] || '#ddd';
    return `<span class="inner">
      <span class="face front" style="--rc:${rc}"><span class="band">${esc(c.region)}</span>${flagHtml(iso)}<span class="cname" lang="de">${esc(c.name)}</span></span>
      <span class="face back" style="--rc:${rc}"><span class="rk"></span><span class="bname">${flagHtml(iso, 'sm')}<span lang="de">${esc(c.name)}</span></span><span class="val"></span><span class="bar"><i></i><b class="ref"></b></span></span>
    </span>`;
  }

  /* Karten liegen im Innenfeld des Spielplans, solange getippt wird und das Ergebnis zu sehen ist. */
  const cardsOn = () => !S.peek && (S.game.round.phase === 'guessing' || S.results);

  function renderHeader() {
    const c = cat();
    $('cat').innerHTML = `${catIcon(c.id, 'hic')}<b>${esc(c.name)}</b><span class="r1">Rang 1 = ${esc(c.rankOne)}</span>`;
  }

  function renderGame(opt = {}) {
    const on = cardsOn();
    renderHeader();
    $('roundLabel').textContent = `Runde ${S.game.round.number}`;
    $('btnNew').disabled = S.busy;
    $('btnRules').disabled = S.busy;
    const view = $('btnView');
    view.style.visibility = on || S.peek ? '' : 'hidden'; // Platz bleibt, damit die Kopfzeile nicht umbricht
    view.disabled = S.busy;
    view.textContent = S.peek ? 'Karten zeigen' : 'Weltkarte';
    view.setAttribute('aria-pressed', S.peek ? 'true' : 'false');
    $('board').classList.toggle('cards-on', on);
    $('cards').hidden = !on;
    renderPlayers(opt);
    renderTray();
    sizeBoard();
    if (on) renderCards(opt);
  }

  function renderPlayers(opt = {}) {
    const g = S.game;
    const r = g.round;
    const cur = L.currentPlayerId(g);
    const hide = opt.hideResults && r.phase === 'revealed';
    const gain = {};
    if (r.phase === 'revealed') r.results.forEach((x) => { gain[x.player] = (gain[x.player] || 0) + x.points; });
    const hurdle = L.openHurdle(g);
    $('players').innerHTML = g.players.map((p) => {
      const pos = shownPos(p.id);
      const atHurdle = !!hurdle && !S.busy && !S.shown && hurdle.player === p.id;
      const isCur = p.id === cur || atHurdle;
      const win = g.winners && g.winners.includes(p.id) && !S.shown;
      return `<li class="pl${isCur ? ' cur' : ''}${win ? ' win' : ''}" style="${pvars(p.color)}"${isCur ? ' aria-current="step"' : ''}>
        <span class="tok" aria-hidden="true">${pal(p.color).sym}</span><span class="pn">${esc(p.name)}</span>
        ${isCur ? `<span class="now">${p.id === cur ? 'ist dran' : 'an der Hürde'}</span>` : ''}${p.id === r.startPlayer && r.phase === 'guessing' ? '<span class="tag" title="Beginnt diese Runde">Start</span>' : ''}
        <span class="ps">${pos >= L.BOARD_FIELDS ? 'Ziel' : `<small>Feld</small>${pos}`}</span>${!hide && gain[p.id] && S.shown ? `<span class="gain">+${gain[p.id]}</span>` : ''}</li>`;
    }).join('');
  }

  function renderCards(opt = {}) {
    const g = S.game;
    const r = g.round;
    const wrap = $('cards');
    const cur = L.currentPlayerId(g);
    wrap.style.setProperty('--n', g.options.cards);
    if (cur !== null) { wrap.style.setProperty('--pc', pal(player(cur).color).hex); wrap.style.setProperty('--pt', pal(player(cur).color).text); }
    let fresh = false;
    if (wrap.dataset.round !== String(r.number)) { wrap.innerHTML = ''; wrap.dataset.round = String(r.number); fresh = true; }
    const order = r.phase === 'revealed' && !opt.unsorted ? L.sortedCards(g) : r.cards;
    const scale = logScale(r.categoryId);
    order.forEach((iso, i) => {
      let el = wrap.querySelector(`[data-iso="${iso}"]`);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'card';
        el.dataset.iso = iso;
        el.innerHTML = cardHtml(iso) + '<span class="slot"></span>';
        if (fresh && motion()) {
          el.classList.add('deal');
          el.style.animationDelay = `${i * 70}ms`;
          el.addEventListener('animationend', () => { el.classList.remove('deal'); el.style.animationDelay = ''; }, { once: true });
        }
      }
      wrap.appendChild(el);
      updateCard(el, iso, scale, opt);
    });
  }

  function updateCard(el, iso, scale, opt) {
    const g = S.game;
    const r = g.round;
    const c = BY[iso];
    const v = c.values[r.categoryId];
    const guess = r.guesses.find((x) => x.iso === iso);
    const revealed = r.phase === 'revealed';
    const flipped = revealed && !opt.noFlip;
    const pending = !revealed && S.sel === iso;
    const free = r.phase === 'guessing' && !guess && L.currentPlayerId(g) !== null;
    el.disabled = !free || S.busy;
    el.classList.toggle('sel', pending);
    el.classList.toggle('flipped', flipped);
    el.querySelector('.rk').textContent = revealed ? r.ranks[iso] : '';
    el.querySelector('.val').innerHTML = revealed ? valueHtml(v) : '';
    el.querySelector('.bar i').style.width = `${scale(v) * 100}%`;
    const ref = BY[REF_ISO] && BY[REF_ISO].values[r.categoryId];
    const refEl = el.querySelector('.bar .ref');
    refEl.hidden = !ref;
    if (ref) { refEl.style.left = `${scale(ref) * 100}%`; refEl.title = `Deutschland: ${valueText(ref)}`; }
    let slot = '<span class="empty"></span>';
    let verdict = '';
    let label = c.name;
    if (guess) {
      const p = player(guess.player);
      const res = revealed && r.results.find((x) => x.iso === iso);
      if (res && flipped && !opt.hideResults) verdict = `<span class="verdict p${res.points}">${res.points ? '+' + res.points : '0'}</span>`;
      slot = `<span class="tok" style="${pvars(p.color)}">${guess.rank}</span><span class="who">${symName(p)}</span>`;
      label += `, ${p.name} tippt Rang ${guess.rank}`;
    } else if (pending) {
      slot = '<span class="tok ghost">?</span>';
    } else if (revealed) {
      slot = '';
    }
    if (revealed) label += `, tatsächlich Rang ${r.ranks[iso]}, ${valueText(v)}`;
    const slotEl = el.querySelector('.slot');
    if (slotEl.dataset.k !== slot) { slotEl.innerHTML = slot + '<span class="vdw"></span>'; slotEl.dataset.k = slot; }
    const vdw = slotEl.querySelector('.vdw');
    if (vdw.dataset.k !== verdict) { vdw.innerHTML = verdict; vdw.dataset.k = verdict; }
    el.setAttribute('aria-label', label);
    el.setAttribute('aria-pressed', pending ? 'true' : 'false');
  }

  /* ---------- Spielplan ---------- */
  /* Rundkurs am Rand: Start oben links, im Uhrzeigersinn bis Feld 30 (Ziel) links daneben.
     Im Innenfeld liegt die farbige Weltkarte; darauf werden die Karten ausgelegt.
     Die kurze Seite ist immer 630 Einheiten lang, die lange passt sich dem freien Platz an. */
  const BOARD_SHORT = 630;
  function boardGeom(W, H) {
    const m = 36;
    const w = W - 2 * m, h = H - 2 * m;
    const rc = Math.min(w, h) * 0.16; // Eckenradius: Felder drängen sich nicht in den Ecken
    const sw = w - 2 * rc, sh = h - 2 * rc, arc = Math.PI * rc / 2;
    const P = 2 * (sw + sh) + 4 * arc, N = L.BOARD_FIELDS + 1, step = P / N;
    const r = Math.min(step * 0.3, m - 6);
    // Weg im Uhrzeigersinn: oben, Ecke, rechts, Ecke, unten, Ecke, links, Ecke
    const segs = [
      [sw, (t) => [m + rc + t, m]],
      [arc, (t) => { const a = -Math.PI / 2 + t / rc; return [m + w - rc + rc * Math.cos(a), m + rc + rc * Math.sin(a)]; }],
      [sh, (t) => [m + w, m + rc + t]],
      [arc, (t) => { const a = t / rc; return [m + w - rc + rc * Math.cos(a), m + h - rc + rc * Math.sin(a)]; }],
      [sw, (t) => [m + w - rc - t, m + h]],
      [arc, (t) => { const a = Math.PI / 2 + t / rc; return [m + rc + rc * Math.cos(a), m + h - rc + rc * Math.sin(a)]; }],
      [sh, (t) => [m, m + h - rc - t]],
      [arc, (t) => { const a = Math.PI + t / rc; return [m + rc + rc * Math.cos(a), m + rc + rc * Math.sin(a)]; }]
    ];
    const at = (d) => {
      d = ((d % P) + P) % P;
      for (const [len, f] of segs) { if (d <= len) return f(d); d -= len; }
      return segs[0][1](0);
    };
    const slots = [];
    for (let i = 0; i < N; i++) slots.push(at(step * (i + 0.5)));
    const hs = L.hurdles().map((f) => {
      const [x, y] = at(step * (f + 1));
      const a = at(step * (f + 1) - 2), b = at(step * (f + 1) + 2);
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
      let nx = -ty, ny = tx; // Normale
      if ((W / 2 - x) * nx + (H / 2 - y) * ny < 0) { nx = -nx; ny = -ny; } // nach innen
      return { f, x, y, nx, ny };
    });
    const inset = m + r + 30;
    const inner = { x: inset, y: inset, w: W - 2 * inset, h: H - 2 * inset };
    const ms = Math.min(inner.w / MAP.w, inner.h / MAP.h);
    const map = { s: ms, w: MAP.w * ms, h: MAP.h * ms };
    map.x = inner.x + (inner.w - map.w) / 2; map.y = inner.y + (inner.h - map.h) / 2;
    return { W, H, m, r, rc, slots, hs, map, inner };
  }

  function renderBoard(G) {
    const g = S.game;
    const el = $('bsvg');
    const open = L.openHurdle(g);
    const key = `${G.W}x${G.H}${g.options.easy ? 'e' : ''}`;
    if (el.dataset.k !== key) {
      el.dataset.k = key;
      const fields = G.slots.map(([x, y], i) => {
        const cls = i === 0 ? ' start' : i === L.BOARD_FIELDS ? ' goal' : '';
        const label = i === 0 ? 'Start' : i === L.BOARD_FIELDS ? 'Ziel' : i;
        return `<g class="field${cls}" data-f="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${G.r.toFixed(1)}"/><path class="gl" d="M${-G.r * 0.92} 0h${G.r * 1.84}M0 ${-G.r * 0.92}v${G.r * 1.84}" /><ellipse class="gl" rx="${(G.r * 0.45).toFixed(1)}" ry="${(G.r * 0.92).toFixed(1)}"/><text dy=".36em" class="${i === 0 || i === L.BOARD_FIELDS ? 'word' : ''}">${label}</text></g>`;
      }).join('');
      const bars = G.hs.map((h0) => {
        const h = { ...h0, type: L.hurdleType(h0.f, g.options) };
        const L1 = G.r * 1.05;
        const ix = h.x + h.nx * (G.r + 19), iy = h.y + h.ny * (G.r + 19);
        return `<g class="hurdle ${h.type}" data-h="${h.f}"><line x1="${(h.x - h.nx * L1).toFixed(1)}" y1="${(h.y - h.ny * L1).toFixed(1)}" x2="${(h.x + h.nx * L1).toFixed(1)}" y2="${(h.y + h.ny * L1).toFixed(1)}"/>
          <g class="badge" transform="translate(${ix.toFixed(1)} ${iy.toFixed(1)})"><circle r="17"/><g transform="translate(-10.8 -10.8) scale(.9)">${ICON[h.type]}</g></g><title>Hürde zwischen Feld ${h.f} und ${h.f + 1}: ${HURDLE[h.type]}</title></g>`;
      }).join('');
      el.innerHTML = `<svg viewBox="0 0 ${G.W} ${G.H}" role="img" aria-label="Spielplan mit ${L.BOARD_FIELDS} Feldern und ${G.hs.length} Hürden, in der Mitte die Weltkarte">
        <rect class="lane" x="${G.m}" y="${G.m}" width="${G.W - 2 * G.m}" height="${G.H - 2 * G.m}" rx="${G.rc.toFixed(1)}" stroke-width="${(G.r * 2.5).toFixed(1)}"/>
        <svg class="mapbox" x="${G.map.x.toFixed(1)}" y="${G.map.y.toFixed(1)}" width="${G.map.w.toFixed(1)}" height="${G.map.h.toFixed(1)}" viewBox="0 0 ${MAP.w} ${MAP.h}"><g class="land">${LAND}</g></svg>
        ${fields}${bars}</svg>`;
    }
    el.querySelectorAll('.hurdle').forEach((b) => b.classList.toggle('active', !!open && !S.busy && !S.shown && Number(b.dataset.h) === open.at));
    el.querySelectorAll('.field.goal').forEach((f) => f.classList.toggle('win', !!g.winners && !S.shown));
    const pieces = $('pieces');
    if (pieces.dataset.k !== g.players.map((p) => p.color).join()) {
      pieces.dataset.k = g.players.map((p) => p.color).join();
      pieces.innerHTML = g.players.map((p) => `<span class="piece tok" data-p="${p.id}" style="${pvars(p.color)}" aria-hidden="true">${pal(p.color).sym}</span>`).join('');
    }
    placePieces(G);
  }

  function placePieces(G = S.layout && S.layout.G) {
    if (!G) return;
    const g = S.game;
    const groups = {};
    g.players.forEach((p) => { const f = Math.min(shownPos(p.id), L.BOARD_FIELDS); (groups[f] = groups[f] || []).push(p.id); });
    $('pieces').querySelectorAll('.piece').forEach((el) => {
      const id = Number(el.dataset.p);
      const f = Math.min(shownPos(id), L.BOARD_FIELDS);
      const grp = groups[f];
      const k = grp.indexOf(id);
      const ang = (k / grp.length) * Math.PI * 2 - Math.PI / 2;
      const rad = grp.length > 1 ? G.r * (grp.length > 2 ? 0.62 : 0.5) : 0;
      const [x, y] = G.slots[f];
      el.style.left = `${((x + Math.cos(ang) * rad) / G.W) * 100}%`;
      el.style.top = `${((y + Math.sin(ang) * rad) / G.H) * 100}%`;
      el.style.width = el.style.height = `calc(var(--u) * ${(G.r * (grp.length > 2 ? 1.05 : 1.35)).toFixed(1)})`;
    });
  }

  /* Spielplan an den freien Platz anpassen. Die Form (Seitenverhältnis) bleibt stabil, solange sich
     der Platz nur wenig ändert, damit der Plan nicht bei jedem Wechsel der Leiste umspringt. */
  function sizeBoard() {
    const el = $('board');
    const game = $('game');
    if (game.hidden || !S.game) return;
    const cs = getComputedStyle(game);
    const gap = parseFloat(cs.rowGap) || 12;
    const availW = $('table').clientWidth;
    const phone = window.innerWidth <= 600; // Handy: hochkant in voller Breite, dafür scrollen
    // Platz für die höchste Leiste dieses Spiels freihalten, damit der Plan zwischen den Phasen nicht springt
    const vp = `${window.innerWidth}x${window.innerHeight}`;
    if (S.trayKey !== vp) { S.trayKey = vp; S.trayH = 0; S.playersH = 0; }
    S.trayH = Math.max(S.trayH || 0, $('tray').offsetHeight);
    S.playersH = Math.max(S.playersH || 0, $('players').offsetHeight);
    let availH = game.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - S.playersH - S.trayH - 2 * gap;
    if (phone) availH = availW * 1.1;
    availH = Math.max(240, availH);
    const ar = Math.min(2.2, Math.max(0.74, availW / availH));
    const short = BOARD_SHORT;
    S.phone = phone;
    let G = S.layout && S.layout.short === short && Math.abs(S.layout.ar - ar) / ar < 0.08 ? S.layout.G : null;
    if (!G) G = ar >= 1 ? boardGeom(Math.round(short * ar), short) : boardGeom(short, Math.round(short / ar));
    if (!S.layout || S.layout.G !== G) S.layout = { ar, G, short };
    const s = Math.max(0.3, Math.min(availW / G.W, availH / G.H));
    el.style.width = `${Math.floor(G.W * s)}px`;
    el.style.height = `${Math.floor(G.H * s)}px`;
    el.style.setProperty('--u', `${s}px`);
    renderBoard(G);
    layoutCards(G, s);
    renderWheel();
  }

  /* Kategorien-Rad: ein Feld pro gewählter Kategorie; der rote Zeiger oben zeigt die Kategorie der Runde.
     Jede Runde dreht es sich ein Feld weiter (immer in dieselbe Richtung). */
  function renderWheel() {
    const g = S.game;
    const el = $('wheel');
    const cats = g.options.categories;
    const n = cats.length, step = 360 / n, R = 50;
    const key = cats.join();
    if (el.dataset.k !== key) {
      el.dataset.k = key;
      const pt = (a, r) => `${(r * Math.sin((a * Math.PI) / 180)).toFixed(2)} ${(-r * Math.cos((a * Math.PI) / 180)).toFixed(2)}`;
      const isz = Math.min(22, ((2 * Math.PI * 34) / n) * 0.62);
      const segs = cats.map((id, i) => {
        const a0 = (i - 0.5) * step, a1 = (i + 0.5) * step;
        const wedge = n === 1 ? `<circle r="${R}" fill="${catColor(id)}"/>` : `<path d="M0 0L${pt(a0, R)}A${R} ${R} 0 ${step > 180 ? 1 : 0} 1 ${pt(a1, R)}Z" fill="${catColor(id)}" stroke="#fff" stroke-width="1.2"/>`;
        return `${wedge}<g transform="rotate(${(i * step).toFixed(2)}) translate(0 -34)"><g class="wic" data-a="${(i * step).toFixed(2)}"><g transform="scale(${(isz / 24).toFixed(3)}) translate(-12 -12)"><g fill="currentColor">${CAT_ICON[id] || '<circle cx="12" cy="12" r="6"/>'}</g></g></g></g>`;
      }).join('');
      el.innerHTML = `<svg viewBox="-56 -63 112 119" aria-hidden="true"><circle r="${R + 3}" class="rim"/><g class="wrot">${segs}</g><circle r="16" class="hub"/><g class="hubic"></g><path class="ptr" d="M-7.5 -61H7.5L0 -45Z"/></svg><div class="wlabel"><b></b><span></span></div>`;
      el.querySelector('.wrot').style.transition = 'none';
    }
    const k = g.wheelStart + g.round.number - 1;
    const c = L.category(DATA, cats[k % n]);
    const rot = el.querySelector('.wrot');
    rot.style.transform = `rotate(${-k * step}deg)`;
    // Symbole aufrecht halten (gegen die Drehung des Rads)
    rot.querySelectorAll('.wic').forEach((w) => w.setAttribute('transform', `rotate(${(k * step - Number(w.dataset.a)).toFixed(2)})`));
    if (rot.style.transition === 'none') { void rot.getBoundingClientRect(); rot.style.transition = ''; }
    el.querySelector('.hubic').innerHTML = `<g transform="scale(1.05) translate(-12 -12)"><g fill="currentColor">${CAT_ICON[c.id] || ''}</g></g>`;
    el.querySelector('.wlabel b').textContent = c.name;
    el.querySelector('.wlabel span').textContent = n > 1 ? `Nächste Runde: ${L.category(DATA, cats[(k + 1) % n]).name}` : 'Nur diese Kategorie';
    el.setAttribute('aria-label', `Kategorien-Rad. Diese Runde: ${c.name}.${n > 1 ? ` Nächste Runde: ${L.category(DATA, cats[(k + 1) % n]).name}.` : ''}`);
  }

  /* Karten im Innenfeld: nebeneinander, wenn sie groß genug werden, sonst als Zeilen untereinander.
     Ist auch dafür kein Platz (kleine Handys), liegen sie unter dem Spielplan. */
  function layoutCards(G, s) {
    const wrap = $('cards');
    const n = S.game.options.cards;
    const inside = $('inside');
    inside.style.left = `${(G.inner.x / G.W) * 100}%`;
    inside.style.top = `${(G.inner.y / G.H) * 100}%`;
    inside.style.width = `${(G.inner.w / G.W) * 100}%`;
    inside.style.height = `${(G.inner.h / G.H) * 100}%`;
    const iw0 = G.inner.w * s, ih0 = G.inner.h * s;
    // Kategorien-Rad: im Querformat links neben den Karten, sonst darüber
    const side = iw0 / ih0 > 1.6;
    const wsz = Math.round(side ? Math.min(ih0 * 0.5, iw0 * 0.14, 160) : Math.max(96, Math.min(iw0 * 0.3, ih0 * 0.22, 150)));
    const wheel = $('wheel');
    wheel.classList.toggle('side', side);
    wheel.style.setProperty('--ws', `${wsz}px`);
    const wpad = wsz + 14;
    inside.style.paddingLeft = side ? `${wpad}px` : '0';
    inside.style.paddingTop = side ? '0' : `${wpad}px`;
    const iw = side ? iw0 - wpad : iw0, ih = side ? ih0 : ih0 - wpad;
    const gap = Math.round(Math.max(8, Math.min(18, iw * 0.016)));
    const cw = Math.floor(Math.min((iw - (n - 1) * gap) / n, ((ih - 62) * 5) / 7, 230));
    let mode = 'grid';
    let rh = 0;
    if (cw < 118) {
      rh = Math.floor(Math.min(112, (ih - (n - 1) * gap) / n));
      // auf dem iPad bleiben die Karten immer auf dem Plan; nur auf kleinen Handys darunter
      mode = !S.phone || (rh >= 48 && iw >= 300) ? 'rows' : 'below';
      if (mode === 'rows') rh = Math.max(rh, 38);
      if (mode === 'below') rh = 62;
    }
    const host = mode === 'below' ? $('table') : inside;
    if (wrap.parentNode !== host) host.appendChild(wrap);
    $('table').classList.toggle('below', mode === 'below');
    $('board').classList.toggle('cards-in', mode !== 'below');
    wrap.classList.toggle('rows', mode !== 'grid');
    const rowW = mode === 'below' ? Math.min($('table').clientWidth, 760) : Math.min(iw, 760);
    wrap.classList.toggle('narrow', mode !== 'grid' && rowW < 400);
    wrap.style.setProperty('--iw', `${Math.floor(rowW)}px`);
    wrap.style.setProperty('--n', n);
    wrap.style.setProperty('--gap', `${gap}px`);
    if (mode === 'grid') {
      wrap.style.setProperty('--cw', `${cw}px`);
      wrap.style.width = `${n * cw + (n - 1) * gap}px`;
    } else {
      wrap.style.setProperty('--rh', `${rh}px`);
      wrap.style.width = mode === 'below' ? '' : `${Math.floor(Math.min(iw, 760))}px`;
    }
  }

  /* Figuren nacheinander (Zugreihenfolge) Feld für Feld ziehen. */
  async function animateMoves() {
    if (!S.shown) return;
    const gen = S.gen;
    const g = S.game;
    S.results = false;
    S.peek = false;
    if (!motion()) { S.shown = null; lock(); renderGame(); announceBoard(); focusTray(); return; }
    S.busy = true;
    S.anim = true;
    renderGame();
    for (const id of L.turnOrder(g)) {
      const to = Math.min(g.players[id].pos, L.BOARD_FIELDS);
      if (S.shown[id] < to) { S.moving = id; renderTray(); }
      while (S.shown && S.shown[id] < to) {
        await wait(STEP_MS);
        if (gen !== S.gen) return;
        S.shown[id]++;
        placePieces();
        renderPlayers();
      }
    }
    await wait(STEP_MS);
    if (gen !== S.gen) return;
    S.shown = null;
    S.moving = null;
    S.anim = false;
    S.busy = false;
    lock();
    renderGame();
    announceBoard();
    focusTray();
  }

  function announceBoard() {
    const g = S.game;
    const h = L.openHurdle(g);
    if (g.winners) say(`${names(g.winners)} ${g.winners.length > 1 ? 'gewinnen' : 'gewinnt'}!`);
    else if (h) say(`${player(h.player).name} steht vor einer Hürde: ${HURDLE[h.type]}.`);
    else say('Alle Figuren gezogen.');
  }

  /* ---------- Aktionsleiste ---------- */
  function renderTray() {
    const g = S.game;
    const r = g.round;
    const tray = $('tray');
    const c = cat();
    tray.dataset.phase = S.busy ? 'busy' : r.phase;
    if (S.busy) {
      tray.innerHTML = S.anim
        ? `<div class="turn"${S.moving != null ? ` style="${pvars(player(S.moving).color)}"` : ''}>${S.moving != null ? `<span class="tok" aria-hidden="true">${pal(player(S.moving).color).sym}</span>` : ''}<div><div class="who-t">${S.moving != null ? `${esc(player(S.moving).name)} zieht …` : 'Figuren ziehen …'}</div><div class="hint">In der Reihenfolge dieser Runde.</div></div></div>`
        : '<div class="turn"><div><div class="who-t">Karten werden umgedreht …</div><div class="hint">Vom niedrigsten zum höchsten Wert.</div></div></div>';
      return;
    }
    if (r.phase === 'revealed') {
      if (!S.results) { tray.innerHTML = boardTray(); return; }
      const ref = BY[REF_ISO] && BY[REF_ISO].values[r.categoryId];
      const rows = r.results.map((x) => {
        const p = player(x.player);
        const word = x.points === 2 ? 'Volltreffer' : x.points === 1 ? 'Knapp' : 'Daneben';
        // kurz halten: Land und Wert stehen schon auf den Karten
        return `<div class="rc" style="${pvars(p.color)}" aria-label="${esc(p.name)}: ${esc(BY[x.iso].name)}, Tipp ${x.rank}, richtig ${x.actual}, ${word}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><b aria-hidden="true">${esc(p.name)}</b><span class="verdict p${x.points}" aria-hidden="true">${word} ${x.points ? '+' + x.points : '0'}</span></div>`;
      }).join('');
      const note = ref ? `<p class="refnote"><span class="refmark" aria-hidden="true"></span>= Deutschland (${esc(valueText(ref, c))})</p>` : '';
      const btn = `<button type="button" class="btn primary big" id="btnToBoard">${S.shown ? 'Figuren ziehen' : 'Weiter'}</button>`;
      tray.innerHTML = `<div class="res" aria-label="Ergebnis Runde ${r.number}">${rows}${note}</div><div class="acts">${btn}</div>`;
      return;
    }
    const cur = L.currentPlayerId(g);
    const last = r.guesses[r.guesses.length - 1];
    const undo = last
      ? `<button type="button" class="btn" id="btnUndo">Tipp von ${esc(player(last.player).name)} zurücknehmen</button>`
      : '';
    if (cur === null) {
      tray.innerHTML = `<div class="acts start">${undo}<button type="button" class="btn primary big" id="btnReveal">Karten umdrehen</button></div>
        <div class="turn"><div><div class="who-t">Alle haben getippt</div><div class="hint">Die Karten werden umgedreht und nach ${esc(c.name)} sortiert.</div></div></div>`;
      return;
    }
    const p = player(cur);
    const n = g.options.cards;
    const avail = L.availableRanks(g);
    const hint = S.sel ? `Auf welchen Rang kommt <b>${esc(BY[S.sel].name)}</b>?` : 'Tippe ein freies Land an.';
    const tiles = Array.from({ length: n }, (_, i) => i + 1).map((k) =>
      `<button type="button" class="tile" data-rank="${k}" ${S.sel && avail.includes(k) ? '' : 'disabled'} aria-label="Rang ${k}">${k}</button>`).join('');
    tray.innerHTML = `<div class="turn" style="${pvars(p.color)}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><div><div class="who-t">${esc(p.name)} ist dran</div><div class="hint">${hint}</div></div></div>
      <div class="ranks" style="${pvars(p.color)}"><div class="tiles" role="group" aria-label="Rang wählen">${tiles}</div><div class="rank-cap"><span>1 = höchstes</span><span>${n} = niedrigstes</span></div></div>
      <div class="acts">${undo}</div>`;
  }

  function boardTray() {
    const g = S.game;
    if (S.shown) {
      return `<div class="turn"><div><div class="who-t">Ergebnis Runde ${g.round.number}</div><div class="hint">Die Figuren ziehen gleich los.</div></div></div>
        <div class="acts"><button type="button" class="btn primary big" id="btnToBoard">Figuren ziehen</button></div>`;
    }
    if (g.winners) {
      const w = g.winners.map((id) => player(id));
      return `<div class="turn win"><span class="tok" style="${pvars(w[0].color)}" aria-hidden="true">${pal(w[0].color).sym}</span><div><div class="who-t">${esc(names(g.winners))} ${w.length > 1 ? 'gewinnen gemeinsam' : 'gewinnt'}!</div><div class="hint">Ziel erreicht in Runde ${g.round.number}.</div></div></div>
        <div class="acts"><button type="button" class="btn" id="btnNewGame">Neues Spiel</button><button type="button" class="btn primary big" id="btnRematch">Revanche</button></div>`;
    }
    const h = L.openHurdle(g);
    if (h) {
      const p = player(h.player);
      const what = h.type === 'map' ? 'Wo liegt das Land auf der Karte?' : 'Wie heißt die Hauptstadt?';
      const after = g.round.hurdles.filter((x) => x.correct === null && x !== h).map((x) => player(x.player).name);
      return `<div class="turn" style="${pvars(p.color)}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><div><div class="who-t">${esc(p.name)}: Hürde ${icon(h.type, 'inl')}${HURDLE[h.type]}</div><div class="hint">${what} Richtig: noch ${h.remaining} ${h.remaining === 1 ? 'Feld' : 'Felder'} weiter. Falsch: vor der Hürde stehen bleiben.${after.length ? ` Danach: ${esc(after.join(', '))}.` : ''}</div></div></div>
        <div class="acts"><button type="button" class="btn primary big" id="btnAsk">Frage zeigen</button></div>`;
    }
    const lead = Math.max(...g.players.map((p) => p.pos));
    return `<div class="turn"><div><div class="who-t">Alle Figuren gezogen</div><div class="hint">Vorne: ${esc(names(g.players.filter((p) => p.pos === lead).map((p) => p.id)))} auf Feld ${lead}. Ziel ist Feld ${L.BOARD_FIELDS}.</div></div></div>
      <div class="acts"><button type="button" class="btn primary big" id="btnNext">Nächste Runde</button></div>`;
  }

  /* ---------- Hürdenfrage ---------- */
  function openQuiz() {
    const h = L.openHurdle(S.game);
    if (!h || locked()) return;
    S.quiz = { step: 'ask', sel: null, view: null };
    openDialog('quiz');
    renderQuiz();
    const c = BY[h.iso];
    say(`${player(h.player).name}: ${h.type === 'map' ? `Welche Nummer hat ${c.name} auf der Karte?` : `Wie heißt die Hauptstadt von ${c.name}?`}`);
  }

  function renderQuiz() {
    const box = $('quizBox');
    const q = S.quiz;
    const g = S.game;
    const h = q.step === 'ask' ? L.openHurdle(g) : q.hurdle;
    const p = player(h.player);
    const c = BY[h.iso];
    const head = `<div class="qhead" style="${pvars(p.color)}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><div><div class="qkicker">${esc(p.name)} · Hürde zwischen Feld ${h.at} und ${h.at + 1} · ${HURDLE[h.type]}</div>
      <h2 id="quizTitle" tabindex="-1">${icon(h.type, 'qic')}${h.type === 'map' ? 'Wo liegt' : 'Hauptstadt von'} ${flagHtml(h.iso, 'q')} <span>${esc(c.name)}${h.type === 'map' ? '?' : ''}</span></h2></div></div>`;
    if (h.type === 'capital') {
      if (q.step === 'ask') {
        box.innerHTML = `${head}<form class="qform" id="qForm" autocomplete="off"><label class="sr-only" for="qInput">Hauptstadt</label>
          <input id="qInput" type="text" maxlength="40" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Hauptstadt eintippen">
          <div class="dialog-actions"><button type="button" class="btn" id="qSkip">Weiß ich nicht</button><button type="submit" class="btn primary big" id="qSubmit" disabled>Antworten</button></div></form>`;
        const inp = $('qInput');
        inp.addEventListener('input', () => { $('qSubmit').disabled = !inp.value.trim(); });
        inp.focus(); // direkt, damit iPadOS die Tastatur öffnet
      } else {
        const all = [c.capital].concat(c.capitalAlt || []);
        box.innerHTML = `${head}${verdictHtml(q, `Richtig ist: <b>${esc(all.join(' oder '))}</b>.`)}`;
        focusResult();
      }
      return;
    }
    // Lage: Nummer auf der Karte antippen oder eintippen
    const mark = {};
    if (q.step === 'result') { mark[c.plan] = 'right'; if (q.sel && q.sel !== c.plan) mark[q.sel] = 'wrong'; } else if (q.sel) mark[q.sel] = 'chosen';
    const mapUi = `<div class="qmap" id="qMap"><svg id="qSvg" viewBox="0 0 ${MAP.w} ${MAP.h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect class="sea" x="-2000" y="-2000" width="5000" height="5000"/><g class="land">${LAND}</g><g id="qMarks">${markersSvg(1, mark)}</g></svg>
      <div class="zoom"><button type="button" class="btn" data-z="in" aria-label="Vergrößern">+</button><button type="button" class="btn" data-z="out" aria-label="Verkleinern">−</button><button type="button" class="btn" data-z="all">Welt</button></div></div>`;
    if (q.step === 'ask') {
      box.innerHTML = `${head}${mapUi}<div class="dialog-actions spread"><label class="qnum"><span>Nummer</span><input id="qNum" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" value="${q.sel || ''}" aria-describedby="qHint"></label><span class="qhint" id="qHint">Nummer antippen oder eingeben. Kleine Punkte werden beim Vergrößern (zwei Finger auseinander) zu Nummern.</span><span class="qbtns"><button type="button" class="btn" id="qSkip">Weiß ich nicht</button><button type="button" class="btn primary big" id="qSubmit" ${q.sel ? '' : 'disabled'}>Antworten</button></span></div>`;
      $('qNum').addEventListener('input', (e) => {
        const v = e.target.value.replace(/\D/g, '');
        if (v !== e.target.value) e.target.value = v;
        setMapSel(v ? Number(v) : null);
      });
      $('qNum').addEventListener('keydown', (e) => { if (e.key === 'Enter' && S.quiz.sel) { e.preventDefault(); submitQuiz(false); } });
      initMapZoom();
      $('quizTitle').focus();
    } else {
      box.innerHTML = `${head}${mapUi}${verdictHtml(q, `Richtig ist Nummer <b>${c.plan}</b>.`)}`;
      initMapZoom();
      focusResult();
    }
  }

  /* Auswahl auf der Karte und im Zahlenfeld gleich halten, ohne neu zu zeichnen (Fokus bleibt). */
  function setMapSel(nr) {
    const q = S.quiz;
    q.sel = nr;
    document.querySelectorAll('#qSvg .mk').forEach((m) => {
      const on = Number(m.dataset.nr) === nr;
      m.classList.toggle('chosen', on);
      if (on) m.parentNode.appendChild(m); // obenauf
    });
    if (q.apply) q.apply();
    const inp = $('qNum');
    if (inp && document.activeElement !== inp) inp.value = nr || '';
    $('qSubmit').disabled = !nr;
  }

  function focusResult() {
    const t = $('quizTitle');
    if (t) t.focus();
  }

  function verdictHtml(q, solution) {
    const p = player(q.hurdle.player);
    const given = q.answer ? `Antwort: „${esc(q.answer)}“. ` : '';
    let over = '';
    if (!q.correct) {
      over = q.confirm
        ? '<button type="button" class="btn warn" id="qOverride">Ja, als richtig zählen</button>'
        : '<button type="button" class="btn" id="qOverride">Tisch entscheidet: doch richtig?</button>';
    }
    const msg = q.correct
      ? `<div class="qres ok" role="status"><b>${q.overruled ? 'Vom Tisch als richtig gezählt.' : 'Richtig!'}</b> ${esc(p.name)} springt über die Hürde.</div>`
      : `<div class="qres no" role="status"><b>Leider falsch.</b> ${given}${solution} ${esc(p.name)} bleibt vor der Hürde stehen.</div>`;
    // „Weiter“ rechts, der Einspruch links: nicht dort, wo vorher „Weiß ich nicht“ / „Antworten“ war
    return `${msg}<div class="dialog-actions result"><span>${over}</span><button type="button" class="btn primary big" id="qDone">Weiter</button></div>`;
  }

  const RESULT_LOCK_MS = 1000; // Ergebnis erst lesen, dann weiter: schützt vor Doppeltipps

  function submitQuiz(skip) {
    if (locked() || !S.quiz || S.quiz.step !== 'ask') return;
    const h = L.openHurdle(S.game);
    if (!h) return;
    const c = BY[h.iso];
    let answer = '';
    let correct = false;
    if (!skip) {
      if (h.type === 'capital') { answer = ($('qInput').value || '').trim(); correct = L.capitalMatches(c, answer, DATA.countries); }
      else { answer = S.quiz.sel ? `Nummer ${S.quiz.sel}` : ''; correct = S.quiz.sel === c.plan; }
    }
    const before = S.game.players.map((p) => p.pos);
    S.game = L.answerHurdle(S.game, DATA, correct, answer, Math.random);
    S.quiz = { step: 'result', hurdle: h, sel: S.quiz.sel, correct, answer, before, view: S.quiz.view };
    S.lockUntil = performance.now() + RESULT_LOCK_MS;
    save();
    renderQuiz();
    say(correct ? 'Richtig!' : `Leider falsch. Richtig ist ${h.type === 'capital' ? c.capital : 'Nummer ' + c.plan}.`);
  }

  function overrideQuiz() {
    if (locked() || !S.quiz || S.quiz.correct) return;
    if (!S.quiz.confirm) { S.quiz.confirm = true; lock(); renderQuiz(); say('Wirklich als richtig zählen? Zum Bestätigen noch einmal tippen.'); return; }
    try { S.game = L.overrideHurdle(S.game, DATA, Math.random); } catch (e) { return; }
    S.quiz.correct = true;
    S.quiz.overruled = true;
    lock();
    save();
    renderQuiz();
    say('Als richtig gezählt.');
  }

  function closeQuiz() {
    if (locked() || !S.quiz) return;
    const q = S.quiz;
    S.quiz = null;
    closeDialog($('quiz'));
    lock();
    save();
    if (q.correct) { S.shown = q.before; animateMoves(); return; }
    renderGame();
    announceBoard();
    focusTray();
  }

  /* Nach dem Schließen den Hauptknopf der Leiste fokussieren (Safari fokussiert getippte Knöpfe nicht). */
  function focusTray() {
    const b = document.querySelector('#tray .btn.primary');
    if (b) b.focus({ preventScroll: true });
  }

  /* Karte im Quiz: ziehen zum Verschieben, zwei Finger / Mausrad / Knöpfe zum Zoomen. */
  function initMapZoom() {
    const svg = $('qSvg');
    if (!svg) return;
    const q = S.quiz;
    const rect = () => svg.getBoundingClientRect();
    const fit = () => {
      const R = rect();
      const ar = R.height / R.width || MAP.h / MAP.w;
      let w = MAP.w, h = w * ar;
      if (h < MAP.h) { h = MAP.h; w = h / ar; }
      return { x: (MAP.w - w) / 2, y: (MAP.h - h) / 2, w, h };
    };
    if (!q.view) q.view = fit();
    if (q.step === 'result' && !q.zoomed) {
      // auf das richtige Land zoomen
      const c = BY[q.hurdle.iso];
      const [x, y] = project(c.lat, c.lon);
      const v = fit();
      // so nah, dass die Nachbarn als Nummern lesbar sind
      const w = Math.min(v.w, 260, Math.max(60, ((rect().width || MAP.w) * ROOM[c.plan]) / 12)), h = w * (v.h / v.w);
      q.view = { x: x - w / 2, y: y - h / 2, w, h };
      q.zoomed = true;
    }
    /* Jede Nummer so groß, wie Platz bis zur nächsten ist: dicht beieinander erst nur Punkte,
       beim Hineinzoomen werden daraus lesbare Nummern. Gewählte und aufgelöste bleiben groß. */
    const apply = () => {
      const v = q.view;
      svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
      const ppu = (rect().width || MAP.w) / v.w; // Bildpunkte pro Karteneinheit
      svg.querySelectorAll('.mk').forEach((m) => {
        const room = ROOM[m.dataset.nr] * ppu;
        const keep = m.classList.contains('chosen') || m.classList.contains('right') || m.classList.contains('wrong');
        let rpx = keep ? 15 : Math.max(4.5, Math.min(15, room - 1));
        if (rpx < 10.5) rpx = Math.min(rpx, 6.5); // zu eng für eine Nummer: kleiner Punkt
        const sc = rpx / 14 / ppu;
        m.classList.toggle('small', rpx < 7);
        m.setAttribute('transform', m.getAttribute('transform').replace(/scale\([^)]*\)/, `scale(${sc.toFixed(5)})`));
        m.firstChild.setAttribute('r', ((Math.max(rpx + 5, Math.min(24, room)) * 14) / rpx).toFixed(1));
      });
    };
    q.apply = apply;
    const clampView = (v) => {
      const full = fit();
      v.w = Math.min(full.w, Math.max(40, v.w));
      v.h = v.w * (full.h / full.w);
      v.x = Math.min(MAP.w - v.w * 0.25, Math.max(-v.w * 0.75, v.x));
      v.y = Math.min(MAP.h - v.h * 0.25, Math.max(-v.h * 0.75, v.y));
      if (v.w >= full.w) { v.x = full.x; v.y = full.y; }
      return v;
    };
    const zoomAt = (factor, cx, cy) => {
      const v = q.view;
      const nw = v.w * factor, nh = v.h * factor;
      q.view = clampView({ x: cx - (cx - v.x) * (nw / v.w), y: cy - (cy - v.y) * (nh / v.h), w: nw, h: nh });
      apply();
    };
    const toUnits = (px, py) => { const R = rect(); const v = q.view; return [v.x + ((px - R.left) / R.width) * v.w, v.y + ((py - R.top) / R.height) * v.h]; };
    apply();

    const pts = new Map();
    let gesture = null;
    svg.addEventListener('pointerdown', (e) => {
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const mk = e.target.closest && e.target.closest('.mk');
      gesture = { view: { ...q.view }, start: [...pts.values()].map((p) => ({ ...p })), moved: pts.size > 1, mk: pts.size === 1 && mk ? Number(mk.dataset.nr) : null, small: !!mk && mk.classList.contains('small') };
    });
    svg.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || !gesture) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const R = rect();
      const now = [...pts.values()];
      const g0 = gesture;
      if (now.length === 1 && g0.start.length === 1) {
        const dx = now[0].x - g0.start[0].x, dy = now[0].y - g0.start[0].y;
        if (Math.hypot(dx, dy) > 8) g0.moved = true;
        if (!g0.moved) return;
        q.view = clampView({ ...g0.view, x: g0.view.x - (dx / R.width) * g0.view.w, y: g0.view.y - (dy / R.height) * g0.view.h });
        apply();
      } else if (now.length >= 2 && g0.start.length >= 2) {
        const d0 = Math.hypot(g0.start[0].x - g0.start[1].x, g0.start[0].y - g0.start[1].y) || 1;
        const d1 = Math.hypot(now[0].x - now[1].x, now[0].y - now[1].y) || 1;
        const m0 = [(g0.start[0].x + g0.start[1].x) / 2, (g0.start[0].y + g0.start[1].y) / 2];
        const m1 = [(now[0].x + now[1].x) / 2, (now[0].y + now[1].y) / 2];
        const v0 = g0.view;
        const ux = v0.x + ((m0[0] - R.left) / R.width) * v0.w, uy = v0.y + ((m0[1] - R.top) / R.height) * v0.h;
        const nw = v0.w * (d0 / d1), nh = v0.h * (d0 / d1);
        q.view = clampView({ x: ux - ((m1[0] - R.left) / R.width) * nw, y: uy - ((m1[1] - R.top) / R.height) * nh, w: nw, h: nh });
        apply();
      }
    });
    const end = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      const g0 = gesture;
      if (g0 && !g0.moved && g0.mk != null && pts.size === 0 && e.type === 'pointerup' && g0.small) {
        // kleiner Punkt: erst hineinzoomen, damit man nicht aus Versehen das Nachbarland erwischt
        const c = PLANNED.find((x) => x.plan === g0.mk);
        const [cx, cy] = project(c.lat, c.lon);
        zoomAt(0.4, cx, cy);
        say('Vergrößert. Jetzt die Nummer antippen.');
        gesture = null;
        return;
      }
      if (g0 && !g0.moved && g0.mk != null && pts.size === 0 && q.step === 'ask' && e.type === 'pointerup') {
        setMapSel(g0.mk);
        say(`Nummer ${g0.mk} gewählt.`);
        return;
      }
      // verbleibender Finger: neue Geste ab hier
      gesture = pts.size ? { view: { ...q.view }, start: [...pts.values()].map((p) => ({ ...p })), moved: true, mk: null } : null;
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const [cx, cy] = toUnits(e.clientX, e.clientY);
      zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, cx, cy);
    }, { passive: false });
    $('qMap').querySelector('.zoom').addEventListener('click', (e) => {
      const b = e.target.closest('[data-z]');
      if (!b) return;
      const v = q.view;
      if (b.dataset.z === 'all') { q.view = fit(); apply(); return; }
      // „+“ zoomt auf die gewählte Nummer, sonst auf die Mitte
      let cx = v.x + v.w / 2, cy = v.y + v.h / 2;
      const target = q.step === 'result' ? BY[q.hurdle.iso] : PLANNED.find((c) => c.plan === q.sel);
      if (b.dataset.z === 'in' && target) [cx, cy] = project(target.lat, target.lon);
      const f = b.dataset.z === 'in' ? 0.6 : 1 / 0.6;
      q.view = clampView({ x: cx - (v.w * f) / 2, y: cy - (v.h * f) / 2, w: v.w * f, h: v.h * f });
      apply();
    });
  }

  /* ---------- Aktionen ---------- */
  function newGameFrom(players, options) {
    S.gen++;
    S.busy = false;
    S.game = L.newGame(DATA, { players, options }, Math.random);
    S.sel = null;
    S.shown = null;
    S.results = false;
    S.anim = false;
    S.peek = false;
    S.screen = 'game';
    $('cards').dataset.round = '';
    $('wheel').dataset.k = '';
    lock();
    save();
    render();
    say(`Runde 1: ${cat().name}. ${S.game.players[L.currentPlayerId(S.game)].name} ist dran.`);
  }

  function startGame() {
    const d = S.draft;
    const players = COLORS.slice(0, d.count).map((c, i) => ({ name: (d.names[i] || '').trim() || c.name, color: i }));
    newGameFrom(players, { cards: Math.max(d.cards, d.count), categories: d.categories.slice(), easy: d.easy, scope: d.scope });
  }

  function rematch() {
    if (locked()) return;
    const g = S.game;
    newGameFrom(g.players.map((p) => ({ name: p.name, color: p.color })), g.options);
  }

  function pickCard(iso) {
    if (locked() || S.game.round.phase !== 'guessing') return;
    S.sel = S.sel === iso ? null : iso;
    renderGame();
    if (S.sel) say(`${BY[iso].name} gewählt. Rang 1 bis ${S.game.options.cards} wählen.`);
  }

  function pickRank(rank) {
    if (locked() || !S.sel) return;
    const who = player(L.currentPlayerId(S.game)).name;
    try { S.game = L.placeGuess(S.game, S.sel, rank); } catch (e) { return; }
    const placed = BY[S.sel].name;
    S.sel = null;
    lock();
    save();
    renderGame();
    const next = L.currentPlayerId(S.game);
    say(`${who}: ${placed} auf Rang ${rank}. ${next === null ? 'Alle haben getippt.' : player(next).name + ' ist dran.'}`);
    pulseTurn();
  }

  /* kurzer Hinweis beim Spielerwechsel */
  function pulseTurn() {
    if (!motion()) return;
    const t = document.querySelector('#tray .turn');
    if (t) { t.classList.remove('pulse'); void t.offsetWidth; t.classList.add('pulse'); }
  }

  function undo() {
    if (locked()) return;
    S.game = L.undoGuess(S.game);
    S.sel = null;
    lock();
    save();
    renderGame();
    say(`Tipp zurückgenommen. ${player(L.currentPlayerId(S.game)).name} ist dran.`);
  }

  async function revealRound() {
    if (locked() || !L.allGuessed(S.game)) return;
    const gen = ++S.gen;
    S.game = L.reveal(S.game, DATA, Math.random);
    S.shown = S.game.round.startPos.slice();
    S.results = true;
    S.peek = false;
    save();
    const done = () => {
      if (gen !== S.gen) return;
      S.busy = false;
      lock();
      renderGame();
      const pts = {};
      S.game.round.results.forEach((x) => { pts[x.player] = (pts[x.player] || 0) + x.points; });
      say('Aufgedeckt. ' + S.game.players.map((p) => `${p.name} plus ${pts[p.id] || 0}`).join(', ') + '.');
    };
    if (!motion()) { done(); return; }
    S.busy = true;
    renderGame({ unsorted: true, noFlip: true, hideResults: true });
    const wrap = $('cards');
    const ranks = S.game.round.ranks;
    const els = [...wrap.children].sort((a, b) => ranks[b.dataset.iso] - ranks[a.dataset.iso]); // letzter Rang zuerst
    await wait(60);
    els.forEach((el, i) => flipOver(el, i * 320));
    await wait(els.length * 320 + 700);
    if (gen !== S.gen) return;
    flipSort(wrap);
    await wait(800);
    done();
  }

  /* Karte umdrehen: auf 90° drehen, Seite tauschen, zurückdrehen. */
  async function flipOver(el, delay) {
    await wait(delay);
    el.classList.add('turning');
    await wait(260);
    el.classList.add('flipped');
    el.classList.remove('turning');
  }

  /* FLIP: Karten gleiten von ihrer alten an die neue Position. */
  function flipSort(wrap) {
    if (!S.game) return;
    const first = new Map([...wrap.children].map((el) => [el, el.getBoundingClientRect()]));
    L.sortedCards(S.game).forEach((iso) => { const el = wrap.querySelector(`[data-iso="${iso}"]`); if (el) wrap.appendChild(el); });
    for (const el of wrap.children) {
      const a = first.get(el);
      const b = el.getBoundingClientRect();
      el.style.transition = 'none';
      el.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px)`;
    }
    void wrap.offsetWidth;
    for (const el of wrap.children) {
      el.style.transition = 'transform .75s cubic-bezier(.2,.8,.2,1)';
      el.style.transform = '';
    }
    setTimeout(() => { for (const el of wrap.children) el.style.transition = ''; }, 820);
  }

  /* „Figuren ziehen“: Karten vom Plan nehmen, dann laufen die Figuren. */
  function moveFigures() {
    if (locked()) return;
    if (S.shown) { animateMoves(); return; }
    S.results = false;
    S.peek = false;
    lock();
    renderGame();
    announceBoard();
    focusTray();
  }

  /* Karten kurz ausblenden, um die Weltkarte darunter zu sehen */
  function togglePeek() {
    if (S.busy) return;
    S.peek = !S.peek;
    renderGame();
    say(S.peek ? 'Karten ausgeblendet.' : 'Karten wieder sichtbar.');
  }

  function nextRound() {
    if (locked() || !L.roundDone(S.game) || S.game.winners) return;
    S.game = L.startRound(S.game, DATA, Math.random);
    S.sel = null;
    S.shown = null;
    S.results = false;
    S.peek = false;
    lock();
    save();
    renderGame();
    say(`Runde ${S.game.round.number}: ${cat().name}. ${player(L.currentPlayerId(S.game)).name} ist dran.`);
  }

  function openDialog(id) {
    const o = $(id);
    o.hidden = false;
    $('app').inert = true;
    o.dataset.ret = document.activeElement && document.activeElement.id ? document.activeElement.id : '';
    const b = o.querySelector('.btn.primary, [data-close]');
    if (b) b.focus();
  }
  function closeDialog(o) {
    o.hidden = true;
    $('app').inert = false;
    const ret = o.dataset.ret && $(o.dataset.ret);
    if (ret) ret.focus();
  }

  function backToSetup() {
    S.gen++;
    S.busy = false;
    S.game = null;
    S.sel = null;
    S.shown = null;
    S.results = false;
    S.anim = false;
    S.peek = false;
    S.screen = 'setup';
    save();
    render();
  }

  /* ---------- Ereignisse ---------- */
  function bind() {
    $('countSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-n]');
      if (!b) return;
      S.draft.count = Number(b.dataset.n);
      if (S.draft.cards < S.draft.count) S.draft.cards = 5;
      save();
      renderSetup();
    });
    $('cardSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cards]');
      if (!b || b.disabled) return;
      S.draft.cards = Number(b.dataset.cards);
      save();
      renderSetup();
    });
    $('names').addEventListener('input', (e) => {
      if (!e.target.dataset.i) return;
      S.draft.names[Number(e.target.dataset.i)] = e.target.value;
      save();
    });
    $('names').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !e.target.dataset.i) return;
      e.preventDefault();
      const next = $(`name-${Number(e.target.dataset.i) + 1}`);
      if (next) next.focus(); else { e.target.blur(); $('btnStart').focus(); }
    });
    $('catPick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      const id = b.dataset.cat;
      const on = S.draft.categories.includes(id);
      if (on && S.draft.categories.length === 1) { say('Mindestens eine Kategorie bleibt ausgewählt.'); return; }
      S.draft.categories = ALL_CATS.filter((x) => (x === id ? !on : S.draft.categories.includes(x)));
      save();
      renderSetup();
    });
    $('catAll').addEventListener('click', () => {
      S.draft.categories = S.draft.categories.length === ALL_CATS.length ? [ALL_CATS[0]] : ALL_CATS.slice();
      save();
      renderSetup();
    });
    $('scopeSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-scope]');
      if (!b) return;
      S.draft.scope = b.dataset.scope;
      save();
      renderSetup();
    });
    $('modeSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-easy]');
      if (!b) return;
      S.draft.easy = b.dataset.easy === '1';
      save();
      renderSetup();
    });
    $('btnStart').addEventListener('click', startGame);
    $('btnResume').addEventListener('click', () => { if (S.game) { S.screen = 'game'; $('cards').dataset.round = ''; lock(); save(); render(); } });
    $('btnRules').addEventListener('click', () => { if (!S.busy) openDialog('rules'); });
    $('btnNew').addEventListener('click', () => { if (!S.busy) openDialog('confirmNew'); });
    $('btnView').addEventListener('click', togglePeek);
    $('btnConfirmNew').addEventListener('click', () => { closeDialog($('confirmNew')); backToSetup(); });
    document.querySelectorAll('.overlay:not([data-modal])').forEach((o) => {
      o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('[data-close]')) closeDialog(o); });
    });
    $('quizBox').addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      if (t.id === 'qSkip') submitQuiz(true);
      else if (t.id === 'qSubmit' && t.type !== 'submit') submitQuiz(false);
      else if (t.id === 'qOverride') overrideQuiz();
      else if (t.id === 'qDone') closeQuiz();
    });
    $('quizBox').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = $('qInput');
      if (inp && inp.value.trim()) submitQuiz(false);
    });
    $('cards').addEventListener('click', (e) => {
      const card = e.target.closest('.card');
      if (card && !card.disabled) pickCard(card.dataset.iso);
    });
    $('tray').addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      if (t.dataset.rank) pickRank(Number(t.dataset.rank));
      else if (t.id === 'btnUndo') undo();
      else if (t.id === 'btnReveal') revealRound();
      else if (t.id === 'btnNext') nextRound();
      else if (t.id === 'btnToBoard') moveFigures();
      else if (t.id === 'btnAsk') openQuiz();
      else if (t.id === 'btnRematch') rematch();
      else if (t.id === 'btnNewGame') { if (!locked()) backToSetup(); }
    });
    document.addEventListener('keydown', (e) => {
      const open = document.querySelector('.overlay:not([hidden])');
      if (e.key === 'Escape' && open && !open.hasAttribute('data-modal')) { closeDialog(open); return; }
      if (open || S.screen !== 'game' || !S.game || e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key) && S.sel && Number(e.key) <= S.game.options.cards) pickRank(Number(e.key));
    });
    let raf = 0;
    const relayout = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (S.screen === 'game' && S.game) sizeBoard(); }); };
    if (window.ResizeObserver) new ResizeObserver(relayout).observe($('game')); else window.addEventListener('resize', relayout);
  }

  /* ---------- Start ---------- */
  function restore(snap) {
    const saved = snap && (snap.draft || snap.game) ? snap : load();
    S.draft = cleanDraft(saved && saved.draft);
    S.game = saved && L.isValidState(saved.game, DATA) ? saved.game : null;
    S.screen = saved && saved.screen === 'game' && S.game ? 'game' : 'setup';
    // Ergebnis einer Hürdenfrage wieder anzeigen (damit „doch richtig“ nach dem Neuladen noch geht)
    const q = saved && saved.quiz;
    const last = S.game && S.game.round.hurdles.filter((x) => x.correct !== null).pop();
    if (q && q.step === 'result' && q.hurdle && last && last.player === q.hurdle.player && last.iso === q.hurdle.iso && last.at === q.hurdle.at && Array.isArray(q.before)) {
      S.quiz = { ...q, correct: last.correct, overruled: !!last.overruled, confirm: false, view: null, zoomed: false };
    }
  }
  function start(snap) {
    try { localStorage.removeItem('globalmaximo.v2'); } catch (e) { /* egal */ }
    restore(snap);
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(snapshot);
    bind();
    try {
      render();
      if (S.quiz && S.screen === 'game') { openDialog('quiz'); renderQuiz(); }
    } catch (e) {
      // beschädigter Spielstand: verwerfen statt hängen bleiben
      try { localStorage.removeItem(STORE); } catch (e2) { /* egal */ }
      S.game = null; S.quiz = null; $('quiz').hidden = true; $('app').inert = false; S.draft = freshDraft(); S.screen = 'setup'; S.busy = false; S.results = false; S.anim = false; S.peek = false;
      render();
    }
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
}
