/* Globalmaximo – Oberfläche: Pass-and-Play auf einem iPad oder online (jedes Gerät spielt seine Figuren). */
{
  'use strict';
  const L = window.GlobalmaximoLogic;
  const I = window.GMI18n;
  const t = I.t;
  const DATA = window.GLOBALMAXIMO_DATA;
  const MAP = window.GLOBALMAXIMO_MAP;
  const BY = L.indexCountries(DATA);
  const STORE = 'globalmaximo.v3';
  const TAP_LOCK_MS = 450; // schützt vor Doppeltipps, wenn an derselben Stelle ein neuer Knopf erscheint
  const STEP_MS = 300;     // Figur: Zeit pro Feld
  // Farbe + Symbol, damit Spieler auch ohne Farbsehen unterscheidbar sind
  const COLORS = [
    { hex: '#d7263d', text: '#fff', sym: '●' },
    { hex: '#1f63c6', text: '#fff', sym: '▲' },
    { hex: '#16884a', text: '#fff', sym: '■' },
    { hex: '#f2b300', text: '#10213f', sym: '◆' },
    { hex: '#7d3fb8', text: '#fff', sym: '★' }
  ];
  // Farbnamen in der gewählten Sprache
  COLORS.forEach((c, i) => { Object.defineProperty(c, 'name', { get: () => t(`color.${i}`) }); });
  const REGION = {
    Europa: '#a3d67f', Afrika: '#f7b45c', Asien: '#f6d44c', Nordamerika: '#f2a9c2', Mittelamerika: '#f2a9c2',
    Karibik: '#9ed9e6', 'Südamerika': '#f09a84', Ozeanien: '#c2b2f0'
  };
  const HURDLE = { get map() { return t('hurdle.map'); }, get capital() { return t('hurdle.capital'); } };
  const REF_ISO = 'DE'; // Vergleichsmarke auf dem Wertbalken
  const FAN = ['JP', 'BR', 'DE', 'KE', 'AU'];
  const PLANNED = DATA.countries.filter((c) => c.plan != null).sort((a, b) => a.plan - b.plan);
  /* Handy im Querformat: eigene Aufteilung (gleiche Bedingung wie der Block in css/style.css) */
  const QUER = matchMedia('(orientation:landscape) and (min-width:480px) and (max-width:1000px) and (max-height:500px)');
  const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ALL_CATS = DATA.categories.map((c) => c.id);
  const CPU_LABEL = { get easy() { return t('cpu.easy'); }, get medium() { return t('cpu.medium'); }, get hard() { return t('cpu.hard'); } };
  const ROBOT = '<svg class="ic robot" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="7" width="16" height="12" rx="3" fill="currentColor"/><circle cx="9" cy="13" r="1.8" fill="#fff"/><circle cx="15" cy="13" r="1.8" fill="#fff"/><path d="M12 3v4M12 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="3" r="1.6" fill="currentColor"/><path d="M2 12v3M22 12v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const defaultName = (i, cpu) => (cpu ? t('cpu.name', { color: COLORS[i].name }) : COLORS[i].name);
  /* Länder, Hauptstädte, Kategorien in der gewählten Sprache (die Daten selbst bleiben deutsch) */
  const cName = (iso) => I.country(BY[iso]);
  const catName = (c) => I.catName(c);
  /* Spieler fürs neue Spiel aus dem Startbildschirm (mit Computer-Gegnern); null, wenn kein Mensch mitspielt */
  function draftPlayers(d) {
    const players = COLORS.slice(0, d.count).map((c, i) => {
      const p = { name: (d.names[i] || '').trim() || defaultName(i, d.cpu[i]), color: i };
      if (d.cpu[i]) p.cpu = d.cpu[i];
      return p;
    });
    return players.some((p) => !p.cpu) ? players : null;
  }
  const freshDraft = () => ({ count: 3, names: ['', '', '', '', ''], cpu: ['', '', '', '', ''], cards: 5, categories: ALL_CATS.slice(), easy: false, explode: false, scope: 'main' });

  // peek: Karten kurz ausblenden, um die Weltkarte zu sehen · anim: Figuren laufen gerade
  const S = { sharedUntil: 0, sharedT: 0, cpuActing: false, cpuT: 0, cpuKey: null, cpuPlan: null, online: null, localGame: null, rejoin: null, connecting: false, toastT: 0, moving: null, results: false, anim: false, peek: false, screen: 'setup', draft: freshDraft(), game: null, sel: null, busy: false, gen: 0, lockUntil: 0, shown: null, quiz: null, layout: null };

  /* ---------- Speichern ---------- */
  /* Online liegt der Spielstand in Firebase; lokal merkt sich das Gerät nur den Raum-Code.
     Ein laufendes Spiel auf diesem Gerät (S.localGame) bleibt dabei erhalten. */
  const snapshot = () => (S.online
    ? { draft: S.draft, game: S.localGame, screen: 'setup', quiz: null, online: { code: S.online.code } }
    : { draft: S.draft, game: S.game, screen: S.screen, results: !!(S.results && S.shown), quiz: S.quiz && S.quiz.step === 'result' ? S.quiz : null, online: S.rejoin ? { code: S.rejoin } : null });
  function save() { try { localStorage.setItem(STORE, JSON.stringify(snapshot())); } catch (e) { /* privat / voll */ } }
  function load() { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return null; } }
  function cleanDraft(d) {
    const out = freshDraft();
    if (!d || typeof d !== 'object') return out;
    const n = Number(d.count);
    if (n >= L.MIN_PLAYERS && n <= L.MAX_PLAYERS) out.count = n;
    if (Array.isArray(d.names)) out.names = out.names.map((_, i) => (typeof d.names[i] === 'string' ? d.names[i].slice(0, 14) : ''));
    if (Array.isArray(d.cpu)) out.cpu = out.cpu.map((_, i) => (L.CPU_LEVELS.includes(d.cpu[i]) ? d.cpu[i] : ''));
    if (L.CARD_MODES.includes(d.cards)) out.cards = d.cards;
    if (out.cards < out.count) out.cards = 5;
    if (Array.isArray(d.categories)) {
      const cats = ALL_CATS.filter((id) => d.categories.includes(id));
      if (cats.length) out.categories = cats;
    }
    out.easy = d.easy === true;
    out.explode = d.explode === true;
    // mindestens ein Mensch
    if (!out.cpu.slice(0, out.count).some((c) => !c)) out.cpu[0] = '';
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
  const LAND = MAP.countries.map((c) => `<path data-i="${c.i}" fill="${c.c}" d="${c.d}"/>`).join('');
  const PLAN_ISO = {};
  DATA.countries.forEach((c) => { if (c.plan != null) PLAN_ISO[c.plan] = c.iso; });
  const nextHurdle = (pos) => L.hurdles().find((h) => h >= pos && !((S.game && S.game.blown) || []).includes(h));
  const pal = (i) => COLORS[i] || COLORS[0];
  const pvars = (i) => `--pc:${pal(i).hex};--pt:${pal(i).text}`;
  const cat = () => L.category(DATA, S.game ? S.game.round.categoryId : ALL_CATS[0]);
  /* Werte lesbar: große Zahlen in Mio./Mrd., kleine mit Nachkommastellen (höchstens so viele wie in der Excel-Datei) */
  const NF = {};
  const nf = (d) => NF[I.locale + d] || (NF[I.locale + d] = new Intl.NumberFormat(I.locale, { maximumFractionDigits: d }));
  function numParts(v, c) {
    if (v >= 1e9) return [nf(2).format(v / 1e9), t('num.mrd')];
    if (v >= 1e6) return [nf(v >= 1e8 ? 0 : v >= 1e7 ? 1 : 2).format(v / 1e6), t('num.mio')];
    return [nf(Math.min(c.decimals || 0, v < 10 ? 2 : v < 100 ? 1 : 0)).format(v), ''];
  }
  const valueHtml = (v, c = cat()) => { const [n, big] = numParts(v, c); return `${n}<small>${big ? big + ' ' : ''}<span class="un">${esc(I.catUnit(c))}</span></small>`; };
  const valueText = (v, c = cat()) => { const [n, big] = numParts(v, c); return `${n} ${big ? big + ' ' : ''}${I.catUnit(c)}`; };
  const player = (id) => S.game.players[id];
  /* Anzeigename: vorgegebene Farbnamen („Rot“, „CPU Rot“) folgen der Sprache, selbst getippte Namen nicht */
  const nameOf = (p) => I.displayName(p.name, p.color);
  const pName = (id) => nameOf(player(id));
  const symName = (p) => `<span class="sym" aria-hidden="true">${pal(p.color).sym}</span>${esc(nameOf(p))}`;
  const locked = () => S.busy || performance.now() < Math.max(S.lockUntil, S.sharedUntil) || !!(S.online && S.online.acting);
  /* Online spielt jedes Gerät seine eigenen Figuren; eine Figur ohne Gerät darf jeder spielen. */
  const seatOf = (id) => (S.online && S.online.doc ? S.online.doc.seats[id] : null);
  const isCpu = (id) => id != null && !!S.game && !!S.game.players[id] && !!S.game.players[id].cpu;
  const isMine = (id) => !!S.online && !isCpu(id) && seatOf(id) === S.online.me;
  const canAct = (id) => (isCpu(id) ? S.cpuActing : !S.online || id == null || seatOf(id) == null || seatOf(id) === S.online.me);
  /* Figur gehört einem anderen Gerät, das gerade nicht verbunden ist: dann darf man sie übernehmen. */
  const seatGone = (id) => !!S.online && !isCpu(id) && !!seatOf(id) && seatOf(id) !== S.online.me && !(S.online.present || {})[seatOf(id)];
  const takeBtn = (id) => `<button type="button" class="btn" data-take="${id}">${esc(t('take', { name: pName(id) }))}</button>`;
  const lock = () => { S.lockUntil = performance.now() + TAP_LOCK_MS; };
  const shownPos = (id) => (S.shown ? S.shown[id] : player(id).pos);
  const names = (ids) => I.list(ids.map((id) => pName(id)));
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
    $('cardSeg').innerHTML = L.CARD_MODES.map((n) =>
      `<button type="button" role="radio" aria-checked="${n === d.cards}" class="${n === d.cards ? 'on' : ''}" data-cards="${n}" ${n < d.count ? 'disabled' : ''}>${n}</button>`).join('');
    $('cardNote').textContent = d.count > 4 ? t('cards.five') : d.cards === 4 ? t('cards.4') : t('cards.5');
    const sig = d.cpu.slice(0, d.count).map((c) => c || 'h').join(',') + I.lang;
    if ($('names').dataset.sig !== sig) {
      $('names').dataset.sig = sig;
      const humans = d.cpu.slice(0, d.count).filter((c) => !c).length;
      $('names').innerHTML = COLORS.slice(0, d.count).map((c, i) => {
        const cpu = d.cpu[i];
        const canDel = d.count > L.MIN_PLAYERS && (cpu || humans > 1);
        return `<div class="name${cpu ? ' is-cpu' : ''}"><span class="tok" style="${pvars(i)}" aria-hidden="true">${cpu ? ROBOT : c.sym}</span><input id="name-${i}" data-i="${i}" type="text" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="${i < d.count - 1 ? 'next' : 'done'}" placeholder="${esc(defaultName(i, cpu))}" value="${esc(d.names[i] || '')}" aria-label="${esc(t(cpu ? 'setup.nameCpu' : 'setup.nameHuman', { n: i + 1, color: c.name }))}">${cpu
          ? `<select data-cpu="${i}" aria-label="${esc(t('setup.cpuLevel', { color: c.name }))}">${L.CPU_LEVELS.map((lv) => `<option value="${lv}"${cpu === lv ? ' selected' : ''}>${CPU_LABEL[lv]}</option>`).join('')}</select>`
          : `<span class="who">${t('setup.human')}</span>`}<button type="button" class="del" data-del="${i}" ${canDel ? '' : 'disabled'} aria-label="${esc(t('setup.remove', { name: d.names[i] || defaultName(i, cpu) }))}">×</button></div>`;
      }).join('');
    }
    const full = d.count >= L.MAX_PLAYERS;
    $('addHuman').disabled = full;
    $('addCpu').disabled = full;
    const nCpu = d.cpu.slice(0, d.count).filter(Boolean).length;
    $('countNote').textContent = t('setup.count', { n: d.count, c: nCpu, full });
    $('catPick').innerHTML = DATA.categories.map((c) => {
      const on = d.categories.includes(c.id);
      return `<button type="button" class="catchip${on ? ' on' : ''}" data-cat="${c.id}" aria-pressed="${on}" style="--cc:${catColor(c.id)}"><span class="cicon">${catIcon(c.id)}</span><span class="cname2">${esc(catName(c))}${c.level === 'schwer' ? `<small class="hard">${t('cat.hard')}</small>` : ''}</span></button>`;
    }).join('');
    $('catCount').textContent = t('cats.count', { n: d.categories.length, all: ALL_CATS.length });
    $('catAll').textContent = d.categories.length === ALL_CATS.length ? t('cats.none') : t('cats.all');
    // Hürden-Regler: Normal (0) · Einfach (1) · Explodieren (2); Explodieren nutzt die einfachen Hürden
    const hmI = d.explode ? 2 : d.easy ? 1 : 0;
    const hmLbl = [t('hm.0'), t('hm.1'), t('hm.2')];
    $('modeSeg').innerHTML = `<div class="slider hm" data-v="${hmI}">
      <div class="slider-track" aria-hidden="true"><span></span><span></span><span></span></div>
      <input id="hmRange" type="range" min="0" max="2" step="1" value="${hmI}" aria-label="${t('hm.aria')}" aria-valuetext="${hmLbl[hmI]}">
      <div class="slider-lbl" aria-hidden="true">${hmLbl.map((t, i) => `<span class="${i === hmI ? 'on' : ''}">${t}</span>`).join('')}</div>
    </div>`;
    $('modeNote').innerHTML = t(`hm.note${hmI}`, { map: icon('map', 'inl'), capital: icon('capital', 'inl') });
    const nMain = DATA.countries.filter((c) => L.inScope(c, { scope: 'main' })).length;
    $('scopeSeg').innerHTML = [['main', t('scope.main', { n: nMain })], ['all', t('scope.all', { n: DATA.countries.length })]].map(([v, txt]) =>
      `<button type="button" role="radio" aria-checked="${v === d.scope}" class="${v === d.scope ? 'on' : ''}" data-scope="${v}">${txt}</button>`).join('');
    $('scopeNote').textContent = d.scope === 'main' ? t('scope.mainNote') : t('scope.allNote');
    $('poolInfo').textContent = t('pool', { n: d.scope === 'main' ? nMain : DATA.countries.length });
    const rj = $('btnRejoin');
    rj.hidden = !S.rejoin || !!S.online;
    if (S.rejoin) rj.textContent = t('rejoin', { code: S.rejoin });
    const resume = $('btnResume');
    resume.hidden = !S.game;
    if (S.game) resume.textContent = t('resume', { n: S.game.round.number });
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
      <span class="face front" style="--rc:${rc}"><span class="band">${esc(I.region(c.region))}</span>${flagHtml(iso)}<span class="cname" lang="${I.htmlLang}">${esc(I.country(c))}</span></span>
      <span class="face back" style="--rc:${rc}"><span class="rk"></span><span class="bname">${flagHtml(iso, 'sm')}<span lang="${I.htmlLang}">${esc(I.country(c))}</span></span><span class="val"></span><span class="bar"><i></i><b class="ref"></b></span></span>
    </span>`;
  }

  /* Karten liegen im Innenfeld des Spielplans, solange getippt wird und das Ergebnis zu sehen ist. */
  const cardsOn = () => !S.peek && (S.game.round.phase === 'guessing' || !!S.results);

  function renderHeader() {
    const c = cat();
    $('cat').innerHTML = `${catIcon(c.id, 'hic')}<b>${esc(catName(c))}</b><span class="r1">${esc(t('rank1', { x: I.catRankOne(c) }))}</span>`;
  }

  function renderGame(opt = {}) {
    const on = cardsOn();
    renderHeader();
    $('roundLabel').textContent = t('top.round', { n: S.game.round.number });
    $('btnNew').textContent = S.online ? t('top.leave') : t('top.new');
    $('btnNew').disabled = S.busy;
    $('btnRules').disabled = S.busy;
    const view = $('btnView');
    view.style.visibility = on || S.peek ? '' : 'hidden'; // Platz bleibt, damit die Kopfzeile nicht umbricht
    view.disabled = S.busy;
    view.textContent = S.peek ? t('top.cards') : t('top.map');
    view.setAttribute('aria-pressed', S.peek ? 'true' : 'false');
    $('board').classList.toggle('cards-on', on);
    $('table').classList.toggle('guess', S.game.round.phase === 'guessing' && !S.busy);
    $('cards').hidden = !on;
    renderPlayers(opt);
    renderTray();
    sizeBoard();
    if (on) renderCards(opt);
    cpuTick();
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
        <span class="tok" aria-hidden="true">${pal(p.color).sym}</span><span class="pn">${esc(nameOf(p))}</span>
        ${isMine(p.id) ? `<span class="tag you" title="${t('tag.youTitle')}">${t('tag.you')}</span>` : ''}${p.cpu ? `<span class="tag cpu" title="${t('tag.cpu', { lv: CPU_LABEL[p.cpu] })}" aria-label="${t('tag.cpu', { lv: CPU_LABEL[p.cpu] })}">${ROBOT}<span class="lv">${CPU_LABEL[p.cpu]}</span></span>` : ''}${isCur ? `<span class="now">${p.id === cur ? t('now.turn') : t('now.hurdle')}</span>` : ''}${p.id === r.startPlayer && r.phase === 'guessing' ? `<span class="tag" title="${t('tag.startTitle')}">${t('tag.start')}</span>` : ''}
        <span class="ps">${pos >= L.BOARD_FIELDS ? t('pl.goal') : `<small>${t('pl.field')}</small>${pos}`}</span>${!hide && gain[p.id] && S.shown ? `<span class="gain">+${gain[p.id]}</span>` : ''}</li>`;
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
    const free = r.phase === 'guessing' && !guess && L.currentPlayerId(g) !== null && canAct(L.currentPlayerId(g));
    el.disabled = !free || S.busy;
    el.classList.toggle('sel', pending);
    el.classList.toggle('flipped', flipped);
    el.querySelector('.rk').textContent = revealed ? r.ranks[iso] : '';
    el.querySelector('.val').innerHTML = revealed ? valueHtml(v) : '';
    el.querySelector('.bar i').style.width = `${scale(v) * 100}%`;
    const ref = BY[REF_ISO] && BY[REF_ISO].values[r.categoryId];
    const refEl = el.querySelector('.bar .ref');
    refEl.hidden = !ref;
    if (ref) { refEl.style.left = `${scale(ref) * 100}%`; refEl.title = `${cName(REF_ISO)}: ${valueText(ref)}`; }
    let slot = '<span class="empty"></span>';
    let verdict = '';
    let label = I.country(c);
    if (guess) {
      const p = player(guess.player);
      const res = revealed && r.results.find((x) => x.iso === iso);
      if (res && flipped && !opt.hideResults) verdict = `<span class="verdict p${res.points}">${res.points ? '+' + res.points : '0'}</span>`;
      slot = `<span class="tok" style="${pvars(p.color)}">${guess.rank}</span><span class="who">${symName(p)}</span>`;
      label += `, ${t('card.guess', { name: nameOf(p), rank: guess.rank })}`;
    } else if (pending) {
      slot = '<span class="tok ghost">?</span>';
    } else if (revealed) {
      slot = '';
    }
    if (revealed) label += `, ${t('card.actual', { rank: r.ranks[iso], value: valueText(v) })}`;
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
  const BOARD_SHORT_LAND = 400; // Handy quer: weniger Einheiten, dafür größere Felder und Zahlen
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
    map.x = inner.x + (inner.w - map.w) / 2; map.y = S.land ? inner.y : inner.y + (inner.h - map.h) / 2; // Handy quer: darunter Platz für Rad und Zoomknöpfe
    return { W, H, m, r, rc, slots, hs, map, inner };
  }

  function renderBoard(G) {
    const g = S.game;
    const el = $('bsvg');
    const open = L.openHurdle(g);
    const key = `${G.W}x${G.H}${g.options.easy ? 'e' : ''}${I.lang}`;
    if (el.dataset.k !== key) {
      el.dataset.k = key;
      const fields = G.slots.map(([x, y], i) => {
        const cls = i === 0 ? ' start' : i === L.BOARD_FIELDS ? ' goal' : '';
        const label = i === 0 ? t('board.start') : i === L.BOARD_FIELDS ? t('board.goal') : i;
        return `<g class="field${cls}" data-f="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${G.r.toFixed(1)}"/><path class="gl" d="M${-G.r * 0.92} 0h${G.r * 1.84}M0 ${-G.r * 0.92}v${G.r * 1.84}" /><ellipse class="gl" rx="${(G.r * 0.45).toFixed(1)}" ry="${(G.r * 0.92).toFixed(1)}"/><text dy=".36em" class="${i === 0 || i === L.BOARD_FIELDS ? 'word' : ''}">${label}</text></g>`;
      }).join('');
      const bars = G.hs.map((h0) => {
        const h = { ...h0, type: L.hurdleType(h0.f, g.options) };
        const L1 = G.r * 1.05;
        const ix = h.x + h.nx * (G.r + 19), iy = h.y + h.ny * (G.r + 19);
        return `<g class="hurdle ${h.type}" data-h="${h.f}"><line x1="${(h.x - h.nx * L1).toFixed(1)}" y1="${(h.y - h.ny * L1).toFixed(1)}" x2="${(h.x + h.nx * L1).toFixed(1)}" y2="${(h.y + h.ny * L1).toFixed(1)}"/>
          <g class="badge" transform="translate(${ix.toFixed(1)} ${iy.toFixed(1)})"><circle r="17"/><g transform="translate(-10.8 -10.8) scale(.9)">${ICON[h.type]}</g></g><title>${esc(t('board.hurdle', { a: h.f, b: h.f + 1, type: HURDLE[h.type] }))}</title></g>`;
      }).join('');
      el.innerHTML = `<svg viewBox="0 0 ${G.W} ${G.H}" role="img" aria-label="${esc(t('board.aria', { n: L.BOARD_FIELDS, h: G.hs.length }))}">
        <rect class="lane" x="${G.m}" y="${G.m}" width="${G.W - 2 * G.m}" height="${G.H - 2 * G.m}" rx="${G.rc.toFixed(1)}" stroke-width="${(G.r * 2.5).toFixed(1)}"/>
        <svg class="mapbox" x="${G.map.x.toFixed(1)}" y="${G.map.y.toFixed(1)}" width="${G.map.w.toFixed(1)}" height="${G.map.h.toFixed(1)}" viewBox="0 0 ${MAP.w} ${MAP.h}"><g class="land">${LAND}</g></svg>
        ${fields}${bars}</svg>`;
      const bz = $('bzoom');
      const [bx, by, off] = S.land ? [G.inner.x + G.inner.w, G.inner.y + G.inner.h, 6] : [G.map.x + G.map.w, G.map.y + G.map.h, 8]; // unten rechts auf der Karte
      bz.style.left = `calc(${bx.toFixed(1)} * var(--u) - ${off}px)`;
      bz.style.top = `calc(${by.toFixed(1)} * var(--u) - ${off}px)`;
    }
    const bid = `${g.wheelStart}|${g.options.categories.join()}|${g.players.map((p) => p.name).join()}`;
    if (S.bviewId !== bid) { S.bview = null; S.bviewId = bid; } // neues Spiel: Weltkarte wieder ganz
    applyBoardView();
    el.querySelectorAll('.hurdle').forEach((b) => b.classList.toggle('active', !!open && !S.busy && !S.shown && Number(b.dataset.h) === open.at));
    // Explodierende Hürden: erst sprengen, wenn das Quiz zu ist
    const gid = `${g.wheelStart}|${g.options.categories.join()}|${g.players.map((p) => p.name).join()}`;
    const prev = S.blownShown && S.blownShown.id === gid ? S.blownShown.list : null;
    const gone = S.quiz && prev ? prev.filter((f) => (g.blown || []).includes(f)) : (g.blown || []).slice();
    S.blownShown = { id: gid, list: gone };
    el.querySelectorAll('.hurdle').forEach((b) => {
      const f = Number(b.dataset.h);
      const isGone = gone.includes(f);
      if (isGone && prev && !prev.includes(f) && !b.classList.contains('gone')) boom(el, G, f);
      b.classList.toggle('gone', isGone);
    });
    el.querySelectorAll('.field.goal').forEach((f) => f.classList.toggle('win', !!g.winners && !S.shown));
    const pieces = $('pieces');
    if (pieces.dataset.k !== g.players.map((p) => p.color).join()) {
      pieces.dataset.k = g.players.map((p) => p.color).join();
      pieces.innerHTML = g.players.map((p) => `<span class="piece tok" data-p="${p.id}" style="${pvars(p.color)}" aria-hidden="true">${pal(p.color).sym}</span>`).join('');
    }
    placePieces(G);
  }

  /* Weltkarte auf dem Spielplan: zoombar, sobald keine Karten darüber liegen (zwei Finger, Mausrad, Knöpfe) */
  const mapFree = () => S.screen === 'game' && !!S.game && !cardsOn() && !S.quiz;
  function clampBoard(v) {
    const w = Math.min(MAP.w, Math.max(60, v.w)), h = w * (MAP.h / MAP.w);
    if (w >= MAP.w) return null;
    return { x: Math.min(MAP.w - w, Math.max(0, v.x)), y: Math.min(MAP.h - h, Math.max(0, v.y)), w, h };
  }
  function applyBoardView() {
    const m = document.querySelector('#bsvg .mapbox');
    const v = S.bview || { x: 0, y: 0, w: MAP.w, h: MAP.h };
    if (m) m.setAttribute('viewBox', `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.w.toFixed(2)} ${v.h.toFixed(2)}`);
    const free = mapFree();
    $('board').classList.toggle('map-free', free);
    $('board').classList.toggle('map-zoomed', !!S.bview);
    $('bzoom').hidden = !free;
  }
  function zoomBoard(f, cx, cy) {
    const v = S.bview || { x: 0, y: 0, w: MAP.w, h: MAP.h };
    if (cx == null) { cx = v.x + v.w / 2; cy = v.y + v.h / 2; }
    const nw = v.w * f, nh = v.h * f;
    S.bview = clampBoard({ x: cx - (cx - v.x) * (nw / v.w), y: cy - (cy - v.y) * (nh / v.h), w: nw, h: nh });
    applyBoardView();
  }
  function initBoardZoom() {
    const host = $('bsvg');
    const pts = new Map();
    let g0 = null;
    const box = () => document.querySelector('#bsvg .mapbox').getBoundingClientRect();
    const cur = () => S.bview || { x: 0, y: 0, w: MAP.w, h: MAP.h };
    const units = (px, py) => { const R = box(), v = cur(); return [v.x + ((px - R.left) / R.width) * v.w, v.y + ((py - R.top) / R.height) * v.h]; };
    const inMap = (e) => { const R = box(); return e.clientX >= R.left && e.clientX <= R.right && e.clientY >= R.top && e.clientY <= R.bottom; };
    host.addEventListener('pointerdown', (e) => {
      if (!mapFree() || !inMap(e)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { host.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      g0 = { view: { ...cur() }, start: [...pts.values()].map((p) => ({ ...p })) };
    });
    host.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || !g0) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const R = box(), now = [...pts.values()], v0 = g0.view;
      if (now.length === 1 && g0.start.length === 1) {
        if (!S.bview) return; // ganz herausgezoomt: nichts zu schieben
        const dx = now[0].x - g0.start[0].x, dy = now[0].y - g0.start[0].y;
        S.bview = clampBoard({ ...v0, x: v0.x - (dx / R.width) * v0.w, y: v0.y - (dy / R.height) * v0.h });
      } else if (now.length >= 2 && g0.start.length >= 2) {
        const d0 = Math.hypot(g0.start[0].x - g0.start[1].x, g0.start[0].y - g0.start[1].y) || 1;
        const d1 = Math.hypot(now[0].x - now[1].x, now[0].y - now[1].y) || 1;
        const m0 = [(g0.start[0].x + g0.start[1].x) / 2, (g0.start[0].y + g0.start[1].y) / 2];
        const m1 = [(now[0].x + now[1].x) / 2, (now[0].y + now[1].y) / 2];
        const ux = v0.x + ((m0[0] - R.left) / R.width) * v0.w, uy = v0.y + ((m0[1] - R.top) / R.height) * v0.h;
        const nw = v0.w * (d0 / d1), nh = v0.h * (d0 / d1);
        S.bview = clampBoard({ x: ux - ((m1[0] - R.left) / R.width) * nw, y: uy - ((m1[1] - R.top) / R.height) * nh, w: nw, h: nh });
      } else return;
      applyBoardView();
    });
    const end = (e) => {
      if (!pts.delete(e.pointerId)) return;
      g0 = pts.size ? { view: { ...cur() }, start: [...pts.values()].map((p) => ({ ...p })) } : null;
    };
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);
    host.addEventListener('wheel', (e) => {
      if (!mapFree() || !inMap(e)) return;
      e.preventDefault();
      const [cx, cy] = units(e.clientX, e.clientY);
      zoomBoard(e.deltaY > 0 ? 1.15 : 1 / 1.15, cx, cy);
    }, { passive: false });
    host.addEventListener('dblclick', (e) => { if (mapFree() && inMap(e)) { S.bview = null; applyBoardView(); } });
    $('bzoom').addEventListener('click', (e) => {
      const b = e.target.closest('[data-bz]');
      if (!b) return;
      if (b.dataset.bz === 'all') { S.bview = null; applyBoardView(); return; }
      zoomBoard(b.dataset.bz === 'in' ? 0.6 : 1 / 0.6);
    });
  }

  function boom(el, G, f) {
    const h = G.hs.find((x) => x.f === f);
    const svg = el.querySelector('svg');
    if (!h || !svg || !motion()) return;
    const rays = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return `<line x1="${(Math.cos(a) * 10).toFixed(1)}" y1="${(Math.sin(a) * 10).toFixed(1)}" x2="${(Math.cos(a) * 34).toFixed(1)}" y2="${(Math.sin(a) * 34).toFixed(1)}"/>`;
    }).join('');
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`);
    g.innerHTML = `<g class="burst"><circle r="22"/>${rays}</g>`;
    svg.appendChild(g);
    setTimeout(() => g.remove(), 1100);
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
      const big = S.land ? 1.35 : 1; // Handy quer: Figuren größer als die kleinen Felder
      const rad = grp.length > 1 ? G.r * big * (grp.length > 2 ? 0.62 : 0.5) : 0;
      const [x, y] = G.slots[f];
      el.style.left = `${((x + Math.cos(ang) * rad) / G.W) * 100}%`;
      el.style.top = `${((y + Math.sin(ang) * rad) / G.H) * 100}%`;
      const size = G.r * big * (grp.length > 2 ? 1.05 : 1.35);
      el.style.width = el.style.height = `calc(var(--u) * ${size.toFixed(1)})`;
      el.style.fontSize = `calc(var(--u) * ${(size * 0.55).toFixed(1)})`; // Symbol passt immer in die Figur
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
    const land = QUER.matches; // Handy quer: Plan links, Leiste rechts daneben, kein Scrollen
    const phone = window.innerWidth <= 600 && !land; // Handy: hochkant in voller Breite, dafür scrollen
    // Platz für die höchste Leiste dieses Spiels freihalten, damit der Plan zwischen den Phasen nicht springt
    const vp = `${window.innerWidth}x${window.innerHeight}`;
    if (S.trayKey !== vp) { S.trayKey = vp; S.trayH = 0; S.playersH = 0; }
    S.trayH = Math.max(S.trayH || 0, $('tray').offsetHeight);
    S.playersH = Math.max(S.playersH || 0, $('players').offsetHeight);
    let availH = game.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - S.playersH - S.trayH - 2 * gap;
    if (phone) availH = availW * 1.1;
    availH = land ? Math.max(120, $('table').clientHeight) : Math.max(240, availH);
    const ar = Math.min(2.2, Math.max(0.74, availW / availH));
    const short = land ? BOARD_SHORT_LAND : BOARD_SHORT;
    S.phone = phone;
    S.land = land;
    let G = S.layout && S.layout.short === short && Math.abs(S.layout.ar - ar) / ar < 0.08 ? S.layout.G : null;
    if (!G) G = ar >= 1 ? boardGeom(Math.round(short * ar), short) : boardGeom(short, Math.round(short / ar));
    if (!S.layout || S.layout.G !== G) S.layout = { ar, G, short };
    const s = Math.max(land ? 0.2 : 0.3, Math.min(availW / G.W, availH / G.H));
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
    el.querySelector('.wlabel b').textContent = catName(c);
    el.querySelector('.wlabel span').textContent = '';
    el.setAttribute('aria-label', t('wheel.aria', { cat: catName(c) }));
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
    const side = S.land || iw0 / ih0 > 1.6;
    const wsz = Math.round(S.land ? Math.max(40, Math.min(72, ih0 - G.map.h * s)) : side ? Math.min(ih0 * 0.5, iw0 * 0.14, 160) : Math.max(96, Math.min(iw0 * 0.3, ih0 * 0.22, 150)));
    const wheel = $('wheel');
    wheel.classList.toggle('side', side);
    wheel.style.setProperty('--ws', `${wsz}px`);
    const wpad = wsz + 14;
    inside.style.paddingLeft = side ? `${wpad}px` : '0';
    inside.style.paddingTop = side ? '0' : `${wpad}px`;
    const iw = side ? iw0 - wpad : iw0, ih = side ? ih0 : ih0 - wpad;
    let gap = Math.round(Math.max(8, Math.min(18, iw * 0.016)));
    const cw = Math.floor(Math.min((iw - (n - 1) * gap) / n, ((ih - 62) * 5) / 7, 230));
    let mode = 'grid';
    let rh = 0;
    if (S.land) {
      // Handy quer: Karten als Zeilen über der ganzen linken Fläche, der Plan ist solange verdeckt
      mode = 'cover';
    } else if (cw < 118) {
      rh = Math.floor(Math.min(112, (ih - (n - 1) * gap) / n));
      // auf dem iPad bleiben die Karten immer auf dem Plan; nur auf kleinen Handys darunter
      mode = !S.phone || (rh >= 48 && iw >= 300) ? 'rows' : 'below';
      if (mode === 'rows') rh = Math.max(rh, 38);
      if (mode === 'below') rh = 62;
    }
    const host = mode === 'below' || mode === 'cover' ? $('table') : inside;
    if (wrap.parentNode !== host) host.appendChild(wrap);
    $('table').classList.toggle('below', mode === 'below');
    $('table').classList.toggle('cover', mode === 'cover' && cardsOn());
    $('board').classList.toggle('cards-in', mode !== 'below');
    wrap.classList.toggle('rows', mode !== 'grid');
    if (mode === 'cover') {
      const th = $('table').clientHeight;
      gap = th < 230 ? 4 : 6;
      rh = Math.max(30, Math.min(72, Math.floor((th - (n - 1) * gap) / n)));
    }
    const rowW = mode === 'cover' ? $('table').clientWidth : mode === 'below' ? Math.min($('table').clientWidth, 760) : Math.min(iw, 760);
    wrap.classList.toggle('narrow', mode !== 'grid' && rowW < 400);
    wrap.style.setProperty('--iw', `${Math.floor(rowW)}px`);
    wrap.style.setProperty('--n', n);
    wrap.style.setProperty('--gap', `${gap}px`);
    if (mode === 'grid') {
      wrap.style.setProperty('--cw', `${cw}px`);
      wrap.style.width = `${n * cw + (n - 1) * gap}px`;
    } else {
      wrap.style.setProperty('--rh', `${rh}px`);
      wrap.style.width = mode === 'below' || mode === 'cover' ? '' : `${Math.floor(Math.min(iw, 760))}px`;
    }
  }

  /* Figuren nacheinander (Zugreihenfolge) Feld für Feld ziehen. */
  async function animateMoves() {
    if (!S.shown) return;
    const gen = S.gen;
    const g = S.game;
    S.results = false;
    S.peek = false;
    if (!S.online) save();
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
    drainOnline();
  }

  function announceBoard() {
    const g = S.game;
    const h = L.openHurdle(g);
    if (g.winners) say(t(g.winners.length > 1 ? 'say.wins' : 'say.win', { names: names(g.winners) }));
    else if (h) say(t('say.hurdle', { name: pName(h.player), type: HURDLE[h.type] }));
    else say(t('say.allMoved'));
  }

  /* ---------- Aktionsleiste ---------- */
  function renderTray() {
    renderTrayInner();
    // gemeinsame Pause nach einem Schritt eines anderen Geräts: Knöpfe kurz ausgegraut statt Tipps zu schlucken
    const now = performance.now();
    const left = S.sharedUntil > now ? Math.max(S.sharedUntil, S.lockUntil) - now : 0;
    if (left > 0 && !S.busy) {
      $('tray').querySelectorAll('button').forEach((b) => { b.disabled = true; b.classList.add('cool'); });
      clearTimeout(S.sharedT);
      S.sharedT = setTimeout(() => { if (S.screen === 'game' && S.game) renderTray(); }, left + 30);
    }
  }
  function renderTrayInner() {
    const g = S.game;
    const r = g.round;
    const tray = $('tray');
    const c = cat();
    tray.dataset.phase = S.busy ? 'busy' : r.phase;
    if (S.busy) {
      tray.innerHTML = S.anim
        ? `<div class="turn"${S.moving != null ? ` style="${pvars(player(S.moving).color)}"` : ''}>${S.moving != null ? `<span class="tok" aria-hidden="true">${pal(player(S.moving).color).sym}</span>` : ''}<div><div class="who-t">${S.moving != null ? esc(t('tray.moving', { name: pName(S.moving) })) : t('tray.movingAll')}</div><div class="hint">${t('tray.movingHint')}</div></div></div>`
        : `<div class="turn"><div><div class="who-t">${t('tray.flipping')}</div><div class="hint">${t('tray.flippingHint')}</div></div></div>`;
      return;
    }
    if (r.phase === 'revealed') {
      if (!S.results) { tray.innerHTML = boardTray(); return; }
      const ref = BY[REF_ISO] && BY[REF_ISO].values[r.categoryId];
      const rows = r.results.map((x) => {
        const p = player(x.player);
        const word = t(`res.${x.points}`);
        // kurz halten: Land und Wert stehen schon auf den Karten
        return `<div class="rc" style="${pvars(p.color)}" aria-label="${esc(t('res.aria', { name: nameOf(p), country: cName(x.iso), rank: x.rank, actual: x.actual, word }))}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><b aria-hidden="true">${esc(nameOf(p))}</b><span class="verdict p${x.points}" aria-hidden="true"><span class="vw">${word} </span>${x.points ? '+' + x.points : '0'}</span></div>`;
      }).join('');
      const note = ref ? `<p class="refnote"><span class="refmark" aria-hidden="true"></span>${esc(t('res.ref', { country: cName(REF_ISO), value: valueText(ref, c) }))}</p>` : '';
      const btn = `<button type="button" class="btn primary big" id="btnToBoard">${S.shown ? t('btn.move') : t('btn.continue')}</button>`;
      tray.innerHTML = `<div class="res" aria-label="${esc(t('res.roundAria', { n: r.number }))}">${rows}${note}</div><div class="acts">${btn}</div>`;
      return;
    }
    const cur = L.currentPlayerId(g);
    const last = r.guesses[r.guesses.length - 1];
    const undo = last && canAct(last.player)
      ? `<button type="button" class="btn" id="btnUndo">${esc(t('undo', { name: pName(last.player) }))}</button>`
      : '';
    if (cur === null) {
      tray.innerHTML = `<div class="acts start">${undo}<button type="button" class="btn primary big" id="btnReveal">${t('btn.reveal')}</button></div>
        <div class="turn"><div><div class="who-t">${t('tray.allGuessed')}</div><div class="hint">${esc(t('tray.sortHint', { cat: catName(c) }))}</div></div></div>`;
      return;
    }
    const p = player(cur);
    const n = g.options.cards;
    const avail = L.availableRanks(g);
    const me = canAct(cur);
    // online sieht jeder, was der Spieler am Zug gerade gewählt hat
    const sel = S.sel ? { country: esc(cName(S.sel)) } : null;
    let hint = me
      ? (sel ? t('hint.rank', sel) : t('hint.pick'))
      : isCpu(cur)
        ? (sel ? t('hint.cpuSel', sel) : t('hint.cpuThink'))
        : (sel ? t('hint.otherSel', sel) : t('hint.otherPick'));
    let extra = '';
    if (S.online && me && !isMine(cur)) hint = `${esc(t('hint.noDevice', { name: nameOf(p) }))} ${hint}`;
    if (S.online && seatGone(cur)) { hint = esc(t('hint.away', { name: nameOf(p) })); extra = takeBtn(cur); }
    const head = esc(S.online && isMine(cur) ? t('head.you', { name: nameOf(p) }) : t('head.turn', { name: nameOf(p) }));
    const tiles = Array.from({ length: n }, (_, i) => i + 1).map((k) =>
      `<button type="button" class="tile" data-rank="${k}" ${me && S.sel && avail.includes(k) ? '' : 'disabled'} aria-label="${t('rank.aria', { n: k })}">${k}</button>`).join('');
    // Zuschauer brauchen keine Rang-Plättchen: der Tipp erscheint auf der Karte
    const ranks = me ? `<div class="ranks" style="${pvars(p.color)}"><div class="tiles" role="group" aria-label="${t('rank.group')}">${tiles}</div><div class="rank-cap"><span>${t('rank.high')}</span><span>${t('rank.low', { n })}</span></div></div>` : '';
    tray.innerHTML = `<div class="turn" style="${pvars(p.color)}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><div><div class="who-t">${head}</div><div class="hint">${hint}</div></div></div>
      ${ranks}<div class="acts">${extra}${undo}</div>`;
  }

  function boardTray() {
    const g = S.game;
    if (S.shown) {
      return `<div class="turn"><div><div class="who-t">${t('board.result', { n: g.round.number })}</div><div class="hint">${t('board.resultHint')}</div></div></div>
        <div class="acts"><button type="button" class="btn primary big" id="btnToBoard">${t('btn.move')}</button></div>`;
    }
    if (g.winners) {
      const w = g.winners.map((id) => player(id));
      return `<div class="turn win"><span class="tok" style="${pvars(w[0].color)}" aria-hidden="true">${pal(w[0].color).sym}</span><div><div class="who-t">${esc(t(w.length > 1 ? 'win.many' : 'win.one', { names: names(g.winners) }))}</div><div class="hint">${t('win.hint', { n: g.round.number })}</div></div></div>
        <div class="acts"><button type="button" class="btn" id="btnNewGame">${S.online ? t('btn.leaveRoom') : t('btn.newGame')}</button><button type="button" class="btn primary big" id="btnRematch">${t('btn.rematch')}</button></div>`;
    }
    const h = L.openHurdle(g);
    if (h) {
      const p = player(h.player);
      const what = QUER.matches ? '' : h.type === 'map' ? t('hurdle.whatMap') : t('hurdle.whatCap');
      const after = g.round.hurdles.filter((x) => x.correct === null && x !== h).map((x) => pName(x.player));
      return `<div class="turn" style="${pvars(p.color)}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><div><div class="who-t">${t('hurdle.head', { name: esc(nameOf(p)), icon: icon(h.type, 'inl'), type: HURDLE[h.type] })}</div><div class="hint">${t('hurdle.hint', { what, n: h.remaining })}${after.length ? esc(t('hurdle.after', { names: after.join(', ') })) : ''}</div></div></div>
        <div class="acts"><button type="button" class="btn primary big" id="btnAsk">${t('btn.ask')}</button></div>`;
    }
    const lead = Math.max(...g.players.map((p) => p.pos));
    return `<div class="turn"><div><div class="who-t">${t('moved.title')}</div><div class="hint">${esc(t('moved.hint', { names: names(g.players.filter((p) => p.pos === lead).map((p) => p.id)), lead, goal: L.BOARD_FIELDS }))}</div></div></div>
      <div class="acts"><button type="button" class="btn primary big" id="btnNext">${t('btn.nextRound')}</button></div>`;
  }

  /* ---------- Hürdenfrage ---------- */
  function openQuiz() {
    const h = L.openHurdle(S.game);
    if (!h || locked()) return;
    if (S.online) { onlineOpenQuiz(); return; }
    S.quiz = { step: 'ask', sel: null, view: null };
    openDialog('quiz');
    renderQuiz();
    cpuTick();
    say(t(h.type === 'map' ? 'say.qMap' : 'say.qCap', { name: pName(h.player), country: cName(h.iso) }));
  }

  function renderQuiz() {
    const box = $('quizBox');
    const q = S.quiz;
    const g = S.game;
    const h = q.step === 'ask' ? L.openHurdle(g) : q.hurdle;
    const p = player(h.player);
    const c = BY[h.iso];
    box.classList.toggle('qm', h.type === 'map');
    // online antwortet nur das Gerät der Figur (Figur ohne Gerät: wer die Frage geöffnet hat), die anderen schauen live zu
    const mine = canAct(h.player) && (!S.online || !!seatOf(h.player) || !q.opener || q.opener === S.online.me);
    q.mine = mine;
    const watch = `<span class="qwatch" role="status"><span class="tok" style="${pvars(p.color)}" aria-hidden="true">${pal(p.color).sym}</span><span class="qw-t">${esc(t('q.answering', { name: nameOf(p) }))}</span></span>`;
    const pre = h.type === 'map' ? 'q.mapPre' : 'q.capPre', post = h.type === 'map' ? 'q.mapPost' : 'q.capPost';
    const head = `<div class="qhead" style="${pvars(p.color)}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><div><div class="qkicker">${esc(t('q.kicker', { name: nameOf(p), a: h.at, b: h.at + 1, type: HURDLE[h.type] }))}</div>
      <h2 id="quizTitle" tabindex="-1">${icon(h.type, 'qic')}${esc(t(pre))} ${flagHtml(h.iso, 'q')} <span>${esc(I.country(c))}${esc(t(post))}</span></h2></div></div>`;
    if (h.type === 'capital') {
      if (q.step === 'ask' && !mine) {
        box.innerHTML = `${head}<div class="qform"><label class="sr-only" for="qInput">${t('q.capLabel')}</label>
          <input id="qInput" type="text" disabled placeholder="${esc(t('q.typing', { name: nameOf(p) }))}" value="${esc(q.typed || '')}">
          <div class="dialog-actions">${watch}</div></div>`;
      } else if (q.step === 'ask') {
        box.innerHTML = `${head}<form class="qform" id="qForm" autocomplete="off"><label class="sr-only" for="qInput">${t('q.capLabel')}</label>
          <input id="qInput" type="text" maxlength="40" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(t('q.capPh'))}">
          <div class="dialog-actions"><button type="button" class="btn" id="qSkip">${t('q.skip')}</button><button type="submit" class="btn primary big" id="qSubmit" disabled>${t('q.submit')}</button></div></form>`;
        const inp = $('qInput');
        inp.addEventListener('input', () => { $('qSubmit').disabled = !inp.value.trim(); pushLive(); });
        inp.focus(); // direkt, damit iPadOS die Tastatur öffnet
      } else {
        const all = I.capitals(c);
        box.innerHTML = `${head}${verdictHtml(q, t('q.solCap', { x: esc(all.join(` ${t('or')} `)) }))}`;
        focusResult();
      }
      return;
    }
    // Lage: Nummer auf der Karte antippen oder eintippen
    const mark = {};
    if (q.step === 'result') { mark[c.plan] = 'right'; if (q.sel && q.sel !== c.plan) mark[q.sel] = 'wrong'; } else if (q.sel) mark[q.sel] = 'chosen';
    const mapUi = `<div class="qmap" id="qMap"><svg id="qSvg" viewBox="0 0 ${MAP.w} ${MAP.h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect class="sea" x="-2000" y="-2000" width="5000" height="5000"/><g class="land">${LAND}</g><g id="qMarks">${markersSvg(1, mark)}</g></svg>
      <div class="zoom"><button type="button" class="btn" data-z="in" aria-label="${t('zoom.in')}">+</button><button type="button" class="btn" data-z="out" aria-label="${t('zoom.out')}">−</button><button type="button" class="btn" data-z="all">${t('zoom.world')}</button></div></div>`;
    if (q.step === 'ask' && !mine) {
      box.innerHTML = `${head}${mapUi}<div class="dialog-actions spread"><label class="qnum"><span>${t('q.number')}</span><input id="qNum" type="text" disabled value="${q.sel || ''}"></label>${watch}</div>`;
      initMapZoom();
    } else if (q.step === 'ask') {
      box.innerHTML = `${head}${mapUi}<div class="dialog-actions spread"><label class="qnum"><span>${t('q.number')}</span><input id="qNum" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" value="${q.sel || ''}" aria-describedby="qHint"></label><span class="qhint" id="qHint">${t('q.mapHint')}</span><span class="qbtns"><button type="button" class="btn" id="qSkip">${t('q.skip')}</button><button type="button" class="btn primary big" id="qSubmit" ${PLAN_ISO[q.sel] ? '' : 'disabled'}>${t('q.submit')}</button></span></div>`;
      $('qNum').addEventListener('input', (e) => {
        const v = e.target.value.replace(/\D/g, '');
        if (v !== e.target.value) e.target.value = v;
        setMapSel(v ? Number(v) : null);
      });
      $('qNum').addEventListener('keydown', (e) => { if (e.key === 'Enter' && PLAN_ISO[S.quiz.sel]) { e.preventDefault(); submitQuiz(false); } });
      initMapZoom();
      $('quizTitle').focus();
    } else {
      box.innerHTML = `${head}${mapUi}${verdictHtml(q, t('q.solMap', { n: c.plan }))}`;
      initMapZoom();
      focusResult();
    }
  }

  /* Gewähltes Land auf der Karte einfärben; im Ergebnis richtig grün, falsch rot */
  function markLand() {
    const svg = $('qSvg');
    const q = S.quiz;
    if (!svg || !q) return;
    const want = {};
    if (q.step === 'result') {
      want[q.hurdle.iso] = 'l-right';
      if (q.sel && PLAN_ISO[q.sel] && PLAN_ISO[q.sel] !== q.hurdle.iso) want[PLAN_ISO[q.sel]] = 'l-wrong';
    } else if (q.sel && PLAN_ISO[q.sel]) want[PLAN_ISO[q.sel]] = 'l-chosen';
    svg.querySelectorAll('.land path.l-chosen, .land path.l-right, .land path.l-wrong').forEach((el) => el.classList.remove('l-chosen', 'l-right', 'l-wrong'));
    const land = svg.querySelector('.land');
    Object.entries(want).forEach(([iso, cls]) => {
      svg.querySelectorAll(`.land path[data-i="${iso}"]`).forEach((el) => { el.classList.add(cls); land.appendChild(el); }); // obenauf, damit der Rand ganz zu sehen ist
    });
  }

  /* Auswahl auf der Karte und im Zahlenfeld gleich halten, ohne neu zu zeichnen (Fokus bleibt). */
  function setMapSel(nr) {
    const q = S.quiz;
    q.sel = nr;
    markLand();
    document.querySelectorAll('#qSvg .mk').forEach((m) => {
      const on = Number(m.dataset.nr) === nr;
      m.classList.toggle('chosen', on);
      if (on) m.parentNode.appendChild(m); // obenauf
    });
    if (q.apply) q.apply();
    const inp = $('qNum');
    if (inp && document.activeElement !== inp) inp.value = nr || '';
    if ($('qSubmit')) $('qSubmit').disabled = !PLAN_ISO[nr]; // nur Nummern, die es auf der Karte gibt
    if (q.mine) pushLive();
  }

  function focusResult() {
    const t = $('quizTitle');
    if (t) t.focus();
  }

  /* Explodierende Hürden: wer zuerst drüber ist, sprengt sie; Wartende an derselben Hürde ziehen frei weiter */
  function blastText(h) {
    const g = S.game;
    if (!g || !g.options.explode || !(g.blown || []).includes(h.at)) return '.';
    const free = g.round.hurdles.filter((x) => x.free && x.at === h.at).map((x) => pName(x.player));
    return `${t('q.blast')}${free.length ? esc(t('q.free', { names: I.list(free), n: free.length })) : ''}`;
  }

  function verdictHtml(q, solution) {
    const p = player(q.hurdle.player);
    // Kartenfrage: die Antwort aus der gewählten Nummer bilden (online kommt der Text sonst in der Sprache des anderen Geräts)
    const ans = q.hurdle.type === 'map' && q.sel ? t('q.numberN', { n: q.sel }) : q.answer;
    const given = ans ? esc(t('q.answer', { a: ans })) : '';
    let over = '';
    if (!q.correct) {
      over = q.confirm
        ? `<button type="button" class="btn warn" id="qOverride">${t('q.overrideSure')}</button>`
        : `<button type="button" class="btn" id="qOverride">${t('q.override')}</button>`;
    }
    const msg = q.correct
      ? `<div class="qres ok" role="status"><b>${q.overruled ? t('q.overruled') : t('q.right')}</b> ${esc(t('q.jumps', { name: nameOf(p) }))}${blastText(q.hurdle)}</div>`
      : `<div class="qres no" role="status"><b>${t('q.wrong')}</b> ${given}${solution} ${esc(t('q.stays', { name: nameOf(p) }))}</div>`;
    // „Weiter“ rechts, der Einspruch links: nicht dort, wo vorher „Weiß ich nicht“ / „Antworten“ war
    return `${msg}<div class="dialog-actions result"><span>${over}</span><button type="button" class="btn primary big" id="qDone">${t('btn.continue')}</button></div>`;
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
    finishQuiz(h, correct, answer, S.quiz.sel);
  }

  /* Antwort werten (Mensch oder Computer) */
  function finishQuiz(h, correct, answer, sel) {
    const c = BY[h.iso];
    if (S.online) { onlineSubmitQuiz(h, correct, answer, sel); return; }
    const before = S.game.players.map((p) => p.pos);
    S.game = L.answerHurdle(S.game, DATA, correct, answer, Math.random);
    S.quiz = { step: 'result', hurdle: h, sel, correct, answer, before, view: S.quiz.view };
    S.lockUntil = performance.now() + RESULT_LOCK_MS;
    save();
    renderQuiz();
    say(correct ? t('say.right') : h.type === 'capital' ? t('say.wrongCap', { x: I.capitals(c)[0] }) : t('say.wrongMap', { n: c.plan }));
  }

  function overrideQuiz() {
    if (locked() || !S.quiz || S.quiz.correct) return;
    if (!S.quiz.confirm) { S.quiz.confirm = true; lock(); renderQuiz(); say(t('say.confirm')); return; }
    if (S.online) { onlineOverride(); return; }
    try { S.game = L.overrideHurdle(S.game, DATA, Math.random); } catch (e) { return; }
    S.quiz.correct = true;
    S.quiz.overruled = true;
    lock();
    save();
    renderQuiz();
    say(t('say.overruled'));
  }

  function closeQuiz() {
    if (locked() || !S.quiz) return;
    if (S.online) { onlineCloseQuiz(); return; }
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
    markLand();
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
    // Zuschauer folgen dem Ausschnitt des antwortenden Spielers, dürfen aber selbst zoomen (nur bei sich)
    const follow = false;
    const clampView = (v) => {
      const full = fit();
      v.w = Math.min(full.w, Math.max(20, v.w));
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
      share();
    };
    const toUnits = (px, py) => { const R = rect(); const v = q.view; return [v.x + ((px - R.left) / R.width) * v.w, v.y + ((py - R.top) / R.height) * v.h]; };
    /* Ausschnitt mit den anderen Geräten teilen (Mitte + Breite; die Höhe passt jedes Gerät an seinen Bildschirm an) */
    const share = () => { const v = q.view; shareView({ x: v.x + v.w / 2, y: v.y + v.h / 2, w: v.w }); };
    // Handy gedreht: Ausschnitt an die neue Form der Karte anpassen (Mitte und Breite bleiben)
    q.refit = () => {
      if (!svg.isConnected) return;
      const v = q.view, full = fit(), w = Math.min(v.w, full.w), h = w * (full.h / full.w);
      q.view = clampView({ x: v.x + (v.w - w) / 2, y: v.y + (v.h - h) / 2, w, h });
      apply();
    };
    q.setView = (c) => {
      if (!svg.isConnected) return;
      const full = fit();
      const w = c.w, h = w * (full.h / full.w);
      q.view = clampView({ x: c.x - w / 2, y: c.y - h / 2, w, h });
      apply();
    };
    apply();
    if (q.remoteView) { q.setView(q.remoteView); q.remoteView = null; }
    if (follow) return;
    const touched = () => { q.touchAt = performance.now(); };
    svg.addEventListener('pointerdown', touched);
    svg.addEventListener('pointermove', (e) => { if (e.buttons) touched(); });
    svg.addEventListener('wheel', touched, { passive: true });
    $('qMap').querySelector('.zoom').addEventListener('pointerdown', touched);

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
        share();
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
        share();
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
        say(t('say.zoomed'));
        gesture = null;
        return;
      }
      if (g0 && !g0.moved && g0.mk != null && pts.size === 0 && q.step === 'ask' && q.mine !== false && e.type === 'pointerup') {
        setMapSel(g0.mk);
        say(t('say.picked', { n: g0.mk }));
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
      if (b.dataset.z === 'all') { q.view = fit(); apply(); share(); return; }
      // „+“ zoomt auf die gewählte Nummer, sonst auf die Mitte
      let cx = v.x + v.w / 2, cy = v.y + v.h / 2;
      const target = q.step === 'result' ? BY[q.hurdle.iso] : PLANNED.find((c) => c.plan === q.sel);
      if (b.dataset.z === 'in' && target) [cx, cy] = project(target.lat, target.lon);
      const f = b.dataset.z === 'in' ? 0.6 : 1 / 0.6;
      q.view = clampView({ x: cx - (v.w * f) / 2, y: cy - (v.h * f) / 2, w: v.w * f, h: v.h * f });
      apply();
      share();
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
    say(t('say.round', { n: 1, cat: catName(cat()), name: pName(L.currentPlayerId(S.game)) }));
  }

  function startGame() {
    const d = S.draft;
    const players = draftPlayers(d);
    if (!players) { toast(t('toast.needHuman'), true); return; }
    newGameFrom(players, { cards: Math.max(d.cards, d.count), categories: d.categories.slice(), easy: d.easy, explode: d.explode, scope: d.scope });
  }

  function rematch() {
    if (locked()) return;
    if (S.online) { onlineRematch(); return; }
    const g = S.game;
    newGameFrom(g.players.map((p) => (p.cpu ? { name: p.name, color: p.color, cpu: p.cpu } : { name: p.name, color: p.color })), g.options);
  }

  function pickCard(iso) {
    if (locked() || S.game.round.phase !== 'guessing' || !canAct(L.currentPlayerId(S.game))) return;
    if (S.online) { onlineSel(S.sel === iso ? null : iso); return; }
    S.sel = S.sel === iso ? null : iso;
    renderGame();
    if (S.sel) say(t('say.cardPicked', { country: cName(iso), n: S.game.options.cards }));
  }

  function pickRank(rank) {
    if (locked() || !S.sel || !canAct(L.currentPlayerId(S.game))) return;
    if (S.online) { onlineGuess(S.sel, rank); return; }
    const who = pName(L.currentPlayerId(S.game));
    try { S.game = L.placeGuess(S.game, S.sel, rank); } catch (e) { return; }
    const placed = cName(S.sel);
    S.sel = null;
    lock();
    save();
    renderGame();
    const next = L.currentPlayerId(S.game);
    say(`${t('say.placed', { who, country: placed, rank })} ${next === null ? t('say.allGuessed') : t('say.turn', { name: pName(next) })}`);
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
    if (S.online) { onlineUndo(); return; }
    const last = S.game.round.guesses[S.game.round.guesses.length - 1];
    if (!last || !canAct(last.player)) return;
    S.game = L.undoGuess(S.game);
    S.sel = null;
    lock();
    save();
    renderGame();
    say(t('say.undone', { name: pName(L.currentPlayerId(S.game)) }));
  }

  function revealRound() {
    if (locked() || !L.allGuessed(S.game)) return;
    if (S.online) { onlineReveal(); return; }
    S.game = L.reveal(S.game, DATA, Math.random);
    playReveal();
    save(); // nach playReveal: merkt sich auch, dass das Ergebnis noch zu sehen ist
  }

  /* Karten umdrehen und sortieren (S.game ist schon aufgedeckt). Online auf allen Geräten gleichzeitig. */
  async function playReveal() {
    const gen = ++S.gen;
    S.shown = S.game.round.startPos.slice();
    S.results = true;
    S.peek = false;
    const done = () => {
      if (gen !== S.gen) return;
      S.busy = false;
      lock();
      renderGame();
      const pts = {};
      S.game.round.results.forEach((x) => { pts[x.player] = (pts[x.player] || 0) + x.points; });
      say(t('say.revealed', { list: S.game.players.map((p) => t('say.plus', { name: nameOf(p), n: pts[p.id] || 0 })).join(', ') }));
      drainOnline();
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
    if (S.online) { onlineMove(); return; }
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
    say(S.peek ? t('say.peekOn') : t('say.peekOff'));
  }

  function nextRound() {
    if (locked() || !L.roundDone(S.game) || S.game.winners) return;
    if (S.online) { onlineNextRound(); return; }
    S.game = L.startRound(S.game, DATA, Math.random);
    S.sel = null;
    S.shown = null;
    S.results = false;
    S.peek = false;
    lock();
    save();
    renderGame();
    say(t('say.round', { n: S.game.round.number, cat: catName(cat()), name: pName(L.currentPlayerId(S.game)) }));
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

  /* ---------- Computer-Gegner ----------
     Der Computer spielt mit sichtbaren Pausen: erst ein Land wählen, dann den Rang legen; an der Hürde
     tippt er die Antwort ein bzw. wählt die Nummer. Online steuert genau ein Gerät die Computer
     (das mit der kleinsten Kennung unter den verbundenen), damit nichts doppelt passiert. */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const CPU_FALLBACK_MS = 9000; // rührt sich der steuernde Computer nicht, übernimmt nach dieser Zeit jedes Gerät
  function cpuDriver() {
    const o = S.online;
    if (!o) return true;
    const ids = Object.keys(o.present || {}).filter((k) => /^[a-z0-9]{12}$/.test(k));
    if (!ids.includes(o.me)) ids.push(o.me);
    return ids.sort()[0] === o.me || performance.now() - (o.lastDocAt || 0) > CPU_FALLBACK_MS;
  }
  /* Was müsste der Computer gerade tun? { key, delay, run } oder null */
  function cpuNeed() {
    const g = S.game;
    if (!g || S.screen !== 'game' || g.winners) return null;
    // hinter „Neues Spiel?“ oder den Regeln wartet der Computer
    if (!$('confirmNew').hidden || !$('rules').hidden) return null;
    const r = g.round;
    const cur = L.currentPlayerId(g);
    if (r.phase === 'guessing' && isCpu(cur)) {
      return S.sel
        ? { key: `rank|${r.number}|${r.guesses.length}|${S.sel}`, delay: rnd(900, 1500), run: cpuRank }
        : { key: `sel|${r.number}|${r.guesses.length}`, delay: rnd(1100, 1900), run: cpuSelect };
    }
    if (S.quiz && S.quiz.step === 'ask' && !$('quiz').hidden) {
      const h = L.openHurdle(g);
      if (h && isCpu(h.player)) return { key: `quiz|${hurdleKey(h)}`, delay: rnd(1300, 2000), run: cpuAnswer };
    }
    return null;
  }
  function cpuTick() {
    if (S.cpuRunning) return; // der Computer tippt gerade eine Antwort
    const need = cpuNeed();
    const driver = need && cpuDriver();
    // Schlüssel mit Spiel-Generation: nach „Neues Spiel“ oder Raumwechsel wird neu geplant
    const key = need ? `${driver ? 'go' : 'wait'}|${need.key}#${S.gen}` : null;
    if (key === S.cpuKey) return; // schon geplant
    clearTimeout(S.cpuT);
    S.cpuKey = key;
    if (!need) return;
    const gen = S.gen;
    if (!driver) {
      // ein anderes Gerät steuert den Computer; tut sich zu lange nichts, übernimmt dieses
      S.cpuT = setTimeout(() => { if (gen === S.gen) { S.cpuKey = null; cpuTick(); } }, CPU_FALLBACK_MS + 500);
      return;
    }
    S.cpuT = setTimeout(() => {
      if (gen !== S.gen) return;
      S.cpuKey = null;
      const now = cpuNeed();
      if (!now || now.key !== need.key || !cpuDriver()) { cpuTick(); return; }
      if (S.busy || locked()) { S.cpuT = setTimeout(() => { S.cpuKey = null; cpuTick(); }, 400); S.cpuKey = key; return; }
      need.run(need.key);
    }, need.delay);
  }
  /* als Computer handeln; danach neu zeichnen, damit die Knöpfe wieder für die Menschen gelten */
  const asCpu = (fn) => {
    S.cpuActing = true;
    try { fn(); } finally { S.cpuActing = false; }
    if (!S.online && S.screen === 'game' && S.game && !S.busy) renderGame();
  };
  function cpuSelect(key) {
    if (!isCpu(L.currentPlayerId(S.game)) || S.sel) return;
    const plan = L.cpuGuess(S.game, DATA, Math.random);
    S.cpuPlan = { ...plan, round: S.game.round.number, n: S.game.round.guesses.length };
    asCpu(() => pickCard(plan.iso));
  }
  function cpuRank() {
    const g = S.game;
    if (!isCpu(L.currentPlayerId(g)) || !S.sel) return;
    let p = S.cpuPlan;
    if (!p || p.iso !== S.sel || p.round !== g.round.number || p.n !== g.round.guesses.length) {
      // Auswahl kam von einem anderen Gerät: Rang für dieses Land neu schätzen
      p = L.cpuGuess(g, DATA, Math.random);
      if (p.iso !== S.sel) { asCpu(() => pickCard(S.sel)); return; }
    }
    S.cpuPlan = null;
    asCpu(() => pickRank(p.rank));
  }
  async function cpuAnswer(key) {
    const g = S.game;
    const h = L.openHurdle(g);
    if (!h || !isCpu(h.player) || !S.quiz || S.quiz.step !== 'ask') return;
    // gleiche Hürde, gleiche Antwort (auch wenn das Senden wiederholt werden muss)
    const hk = `${S.game.round.number}|${hurdleKey(h)}`;
    if (!S.cpuAns || S.cpuAns.hk !== hk) {
      const a = L.cpuHurdleAnswer(g, DATA, Math.random);
      // Hauptstadt in der gewählten Sprache eintippen (zählt in jeder Sprache)
      if (a.capIso && BY[a.capIso]) { a.answer = I.capitals(BY[a.capIso])[0]; a.correct = L.capitalMatches(BY[h.iso], a.answer, DATA.countries); }
      S.cpuAns = { hk, a };
    }
    const a = S.cpuAns.a;
    const still = () => S.quiz && S.quiz.step === 'ask' && hurdleKey(L.openHurdle(S.game)) === hurdleKey(h) && !$('quiz').hidden && cpuDriver();
    const gen = S.gen;
    S.cpuRunning = true;
    try { await cpuAnswerSteps(h, a, still, gen); } finally { S.cpuRunning = false; }
    if (gen === S.gen) cpuTick();
  }
  async function cpuAnswerSteps(h, a, still, gen) {
    if (h.type === 'capital') {
      // Buchstabe für Buchstabe eintippen
      for (let i = 1; i <= a.answer.length; i++) {
        await wait(motion() ? rnd(70, 140) : 0);
        if (gen !== S.gen || !still()) return;
        S.quiz.typed = a.answer.slice(0, i);
        const inp = $('qInput');
        if (inp) inp.value = S.quiz.typed;
        if (S.online) sendLive({ typed: S.quiz.typed });
      }
    } else {
      // erst in die Gegend zoomen, dann die Nummer wählen
      const c = PLANNED.find((x) => x.plan === a.sel);
      const look = (w) => {
        if (!c || !S.quiz.setView) return;
        const [x, y] = project(c.lat, c.lon);
        S.quiz.setView({ x, y, w });
        if (S.online) sendLive({ view: { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w } });
      };
      look(520);
      await wait(motion() ? 800 : 0);
      if (gen !== S.gen || !still()) return;
      look(260);
      await wait(motion() ? 700 : 0);
      if (gen !== S.gen || !still()) return;
      setMapSel(a.sel);
      if (S.online) sendLive({ sel: a.sel });
    }
    await wait(1100);
    for (let i = 0; i < 40 && locked(); i++) await wait(250);
    if (gen !== S.gen || !still() || locked()) return;
    finishQuiz(h, a.correct, a.answer, a.sel);
  }

  /* ---------- Online-Spiel ---------- */
  const OL = window.GMOnline;
  const ONLINE_V = 3; // bei inkompatiblen Änderungen hochzählen: alte Geräte melden dann „bitte neu laden“
  const freshUi = (move = null) => ({ sel: null, results: false, move, quiz: null });
  const hurdleKey = (h) => (h ? `${h.at}-${h.player}-${h.iso}` : '');

  function toast(text, error) {
    const el = $('toast');
    el.setAttribute('role', error ? 'alert' : 'status');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(S.toastT);
    S.toastT = setTimeout(() => { el.hidden = true; }, 4200);
  }

  /* Was von anderen Geräten kommt, wird geprüft, bevor es angezeigt wird. */
  const intIn = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  function cleanDoc(d) {
    if (!d || d.v !== ONLINE_V || !L.isValidState(d.game, DATA)) return null;
    const g = d.game, n = g.players.length, r = g.round;
    g.players.forEach((p) => { p.name = String(p.name).trim().slice(0, 14) || pal(p.color).name; });
    if (!Array.isArray(d.seats) || d.seats.length !== n) return null;
    if (r.phase === 'revealed') {
      // aufgedeckte Runde: Ergebnisse, Ränge und Startfelder genau prüfen (sonst stürzt die Anzeige ab)
      const k = g.options.cards;
      if (!r.cards.every((iso) => intIn(r.ranks[iso], 1, k))) return null;
      if (!Array.isArray(r.startPos) || r.startPos.length !== n || !r.startPos.every((x) => intIn(x, 0, L.BOARD_FIELDS))) return null;
      if (!r.results.every((x) => x && intIn(x.player, 0, n - 1) && r.cards.includes(x.iso) && intIn(x.rank, 1, k) && intIn(x.actual, 1, k) && intIn(x.points, 0, 2))) return null;
    }
    const seats = d.seats.map((x, i) => (typeof x === 'string' && /^[a-z0-9]{12}$/.test(x) && !g.players[i].cpu ? x : null));
    const u = d.ui && typeof d.ui === 'object' ? d.ui : {};
    const ui = freshUi();
    if (r.phase === 'guessing' && r.cards.includes(u.sel) && !r.guesses.some((x) => x.iso === u.sel)) ui.sel = u.sel;
    ui.results = r.phase === 'revealed' && u.results === true;
    const mv = u.move;
    if (mv && intIn(mv.n, 1, 1e9) && Array.isArray(mv.from) && mv.from.length === n && mv.from.every((x) => intIn(x, 0, L.BOARD_FIELDS + 2))) ui.move = { n: mv.n, from: mv.from.slice() };
    const q = u.quiz;
    const open = L.openHurdle(g);
    if (q && q.step === 'ask' && open) ui.quiz = { step: 'ask', opener: typeof q.opener === 'string' && /^[a-z0-9]{12}$/.test(q.opener) ? q.opener : null };
    else if (q && q.step === 'result' && q.hurdle && Array.isArray(q.before) && q.before.length === n && q.before.every((x) => intIn(x, 0, L.BOARD_FIELDS + 2))) {
      const h = q.hurdle;
      const ok = BY[h.iso] && intIn(h.player, 0, n - 1) && (h.type === 'map' || h.type === 'capital') && intIn(h.at, 1, L.BOARD_FIELDS) && intIn(h.remaining, 1, 2) && (h.type !== 'map' || BY[h.iso].plan != null);
      if (ok) {
        ui.quiz = {
          step: 'result', hurdle: { player: h.player, iso: h.iso, type: h.type, at: h.at, remaining: h.remaining },
          correct: q.correct === true, overruled: q.overruled === true, answer: typeof q.answer === 'string' ? q.answer.slice(0, 60) : '',
          sel: intIn(q.sel, 1, 999) ? q.sel : null, before: q.before.slice()
        };
      }
    }
    const by = typeof d.by === 'string' && /^[a-z0-9]{12}$/.test(d.by) ? d.by : null;
    return { v: ONLINE_V, seq: d.seq, t: d.t, by, game: g, seats, ui };
  }

  /* Neuer Stand aus Firebase (auch der eigene): anzeigen und, wenn nötig, Karten umdrehen oder Figuren ziehen lassen. */
  function onDoc(raw) {
    const o = S.online;
    if (!o) return;
    if (raw === null) { toast(t('online.gone')); leaveOnline(); return; }
    const d = cleanDoc(raw);
    if (!d) {
      // Stand lässt sich nicht lesen (meist: andere App-Version auf einem Gerät)
      if (!o.bad) { o.bad = true; toast(t('online.bad'), true); }
      return;
    }
    o.bad = false;
    const lastSeq = o.queue.length ? o.queue[o.queue.length - 1].seq : o.doc ? o.doc.seq : 0;
    if (d.seq <= lastSeq) return;
    o.queue.push(d); // der Reihe nach anzeigen; eine laufende Animation wird erst fertig gespielt
    drainOnline();
  }
  function drainOnline() {
    const o = S.online;
    if (!o) return;
    if (o.afterReveal && !S.busy) {
      // Umdrehen und Figurenziehen kamen in einem Stand an: nach dem Umdrehen gleich ziehen
      const from = o.afterReveal;
      o.afterReveal = null;
      S.results = false;
      S.shown = from;
      render();
      animateMoves();
      return;
    }
    while (o.queue.length && !S.busy && S.online === o) {
      const d = o.queue.shift();
      if (!o.doc || d.seq > o.doc.seq) applyDoc(d);
    }
  }

  function applyDoc(d) {
    const o = S.online;
    const prev = o.doc;
    const pg = prev && prev.game;
    o.doc = d;
    o.lastDocAt = performance.now();
    const g = d.game;
    if (!pg || pg.round.cards.join() !== g.round.cards.join() || pg.round.number !== g.round.number) $('cards').dataset.round = '';
    const revealNow = !!pg && pg.round.number === g.round.number && pg.round.cards.join() === g.round.cards.join() && pg.round.phase === 'guessing' && g.round.phase === 'revealed';
    const newMove = !!d.ui.move && d.ui.move.n !== o.moveN;
    o.moveN = d.ui.move ? d.ui.move.n : 0;
    // gemeinsame Schritte: kurz auf allen Geräten sperren und sagen, wer gedrückt hat
    let step = '';
    if (prev) {
      if (revealNow) step = t('step.reveal');
      else if (g.round.number === 1 && pg.winners && !g.winners) step = t('step.rematch');
      else if (g.round.number !== pg.round.number) step = t('step.next');
      else if (newMove && !prev.ui.quiz) step = t('step.move');
      else if (d.ui.quiz && !prev.ui.quiz) step = t('step.ask');
      else if (!d.ui.quiz && prev.ui.quiz) step = t('step.close');
      else if (d.ui.quiz && d.ui.quiz.overruled && prev.ui.quiz && !prev.ui.quiz.overruled) step = t('step.overrule');
    }
    if (step) {
      S.sharedUntil = performance.now() + 1200;
      if (d.by && d.by !== o.me) toast(`${byName(d)}: ${step}`);
    }
    S.game = g;
    S.sel = d.ui.sel;
    S.screen = 'game';
    updateMyTurn(prev);
    if (!$('room').hidden) renderSeats();
    renderOnlineBadge();
    syncQuiz(d.ui.quiz);
    if (prev && revealNow && newMove) { o.afterReveal = d.ui.move.from.slice(); render(); playReveal(); return; }
    if (prev && newMove) {
      S.results = false;
      S.shown = d.ui.move.from.slice();
      render();
      animateMoves();
      return;
    }
    if (revealNow) { render(); playReveal(); return; }
    S.results = d.ui.results;
    S.shown = null;
    const firstShow = $('game').hidden;
    render();
    if (prev && pg.round.number !== g.round.number) say(t('say.round', { n: g.round.number, cat: catName(cat()), name: pName(L.currentPlayerId(g)) }));
    else if (prev && g.round.guesses.length !== pg.round.guesses.length) {
      const cur = L.currentPlayerId(g);
      if (cur !== null && g.round.guesses.length > pg.round.guesses.length) {
        const x = g.round.guesses[g.round.guesses.length - 1];
        say(`${t('say.placed', { who: pName(x.player), country: cName(x.iso), rank: x.rank })} ${t('say.turn', { name: pName(cur) })}`);
        pulseTurn();
      } else if (cur === null) say(t('say.allGuessed'));
    } else if (prev && pg.round.phase === 'revealed' && g.round.phase === 'revealed' && !d.ui.quiz && prev.ui.quiz) announceBoard();
    if (firstShow) sizeBoard();
  }

  const byName = (d) => { const i = d.seats.indexOf(d.by); return i >= 0 ? nameOf(d.game.players[i]) : t('online.someone'); };
  /* Bin ich dran (Tipp oder Hürde)? Dann Titel und Ansage, auf dem Handy die Karten ins Bild holen. */
  function myTurnNow() {
    const g = S.game;
    if (!S.online || !g) return false;
    const cur = L.currentPlayerId(g);
    if (g.round.phase === 'guessing') return cur !== null && isMine(cur);
    const h = L.openHurdle(g);
    return !!h && isMine(h.player);
  }
  function updateMyTurn(prev) {
    const o = S.online;
    const now = myTurnNow();
    document.title = now ? t('title.turn') : 'Globalmaximo';
    const was = o.myTurn;
    o.myTurn = now;
    if (!now || was || !prev) return;
    say(t('say.yourTurn'));
    if (S.game.round.phase === 'guessing' && S.phone) {
      setTimeout(() => { if (!S.busy && $('cards').parentNode === $('table')) $('cards').scrollIntoView({ block: 'nearest', behavior: motion() ? 'smooth' : 'auto' }); }, 120);
    }
  }

  /* Hürdenfrage: Alle sehen sie; antworten darf nur das Gerät der Figur an der Hürde. */
  function syncQuiz(uq) {
    const box = $('quiz');
    if (!uq) {
      if (S.quiz) { S.quiz = null; if (!box.hidden) closeDialog(box); }
      return;
    }
    const h = uq.step === 'ask' ? L.openHurdle(S.game) : uq.hurdle;
    if (!h) return;
    const key = `${uq.step}|${hurdleKey(h)}|${uq.overruled ? 1 : 0}|${seatOf(h.player) || '-'}`;
    if (S.quiz && S.quiz.key === key && !box.hidden) return;
    const same = S.quiz && S.quiz.step === uq.step && S.quiz.hk === hurdleKey(h);
    const lk = uq.step === 'ask' ? hurdleKey(h) : 'r' + hurdleKey(h);
    const live = S.online.live && S.online.live.k === lk && S.online.live.by !== S.online.me ? S.online.live : null;
    S.quiz = {
      ...uq, key, hk: hurdleKey(h), confirm: false,
      view: same ? S.quiz.view : null, zoomed: same ? S.quiz.zoomed : false,
      sel: uq.step === 'ask' ? (live ? live.sel : null) : uq.sel, typed: live && uq.step === 'ask' ? live.typed : '',
      remoteView: live && live.view ? live.view : null
    };
    if (box.hidden) openDialog('quiz');
    renderQuiz();
    if (uq.step === 'ask' && !S.quiz.mine) renderWatchTake();
    cpuTick();
    if (uq.step === 'result') {
      S.lockUntil = performance.now() + RESULT_LOCK_MS;
      const c = BY[h.iso];
      say(S.quiz.correct ? (uq.overruled ? t('say.overruled') : t('say.right')) : h.type === 'capital' ? t('say.wrongCap', { x: I.capitals(c)[0] }) : t('say.wrongMap', { n: c.plan }));
    } else {
      say(t(h.type === 'map' ? 'say.qMap' : 'say.qCap', { name: pName(h.player), country: cName(h.iso) }));
    }
  }

  /* Zuschauer an der Hürde: ist das antwortende Gerät weg, kann man übernehmen. */
  function renderWatchTake() {
    const w = document.querySelector('#quizBox .qwatch');
    const h = S.game && L.openHurdle(S.game);
    if (!w || !h) return;
    const gone = seatGone(h.player);
    w.querySelector('.qw-t').textContent = gone ? t('hint.away', { name: pName(h.player) }) : t('q.answering', { name: pName(h.player) });
    const b = w.querySelector('[data-take]');
    if (gone && !b) w.insertAdjacentHTML('beforeend', takeBtn(h.player));
    if (!gone && b) b.remove();
  }

  /* Figur übernehmen (Gerät ist weg oder man will für jemanden weiterspielen) */
  function takeSeat(id) {
    act((d) => { if (d.seats[id] === undefined) return null; d.seats[id] = S.online.me; return d; });
  }

  /* Was der Spieler an der Hürde gerade eintippt, sehen die anderen live. */
  /* Live-Kanal neben dem Spielstand: Eingabe an der Hürde und der Kartenausschnitt (Zoom).
     Bei der Frage führt das antwortende Gerät, beim Ergebnis darf jeder zoomen. */
  const liveKey = (q) => (q ? (q.step === 'ask' ? q.hk : 'r' + q.hk) : '');
  function sendLive(patch, now) {
    const o = S.online;
    const q = S.quiz;
    if (!o || !o.room || !q) return;
    const k = liveKey(q);
    if (!o.liveOut || o.liveOut.k !== k) o.liveOut = { k, typed: '', sel: null, view: null };
    Object.assign(o.liveOut, patch);
    clearTimeout(o.liveT);
    const send = () => {
      const v = { k: o.liveOut.k, typed: o.liveOut.typed || '', by: o.me };
      if (o.liveOut.sel) v.sel = o.liveOut.sel;
      if (o.liveOut.view) v.view = o.liveOut.view;
      o.room.setLive(v);
    };
    if (now) send(); else o.liveT = setTimeout(send, 140);
  }
  function pushLive() {
    const q = S.quiz;
    if (!S.online || !q || q.step !== 'ask' || !q.mine) return;
    const inp = $('qInput');
    sendLive({ typed: inp && !inp.disabled ? inp.value.slice(0, 40) : '', sel: q.sel || null });
  }
  function shareView(v) {
    const q = S.quiz;
    if (!S.online || !q || (q.step === 'ask' && !q.mine)) return;
    const r = (x) => Math.round(x * 10) / 10;
    sendLive({ view: { x: r(v.x), y: r(v.y), w: r(v.w) } });
  }
  function onLive(v) {
    const o = S.online;
    if (!o) return;
    const fin = (x) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e5;
    const vw = v && v.view;
    o.live = v && typeof v === 'object' && typeof v.k === 'string'
      ? {
        k: v.k, typed: typeof v.typed === 'string' ? v.typed.slice(0, 40) : '', sel: intIn(v.sel, 1, 999) ? v.sel : null,
        view: vw && fin(vw.x) && fin(vw.y) && fin(vw.w) && vw.w > 1 ? { x: vw.x, y: vw.y, w: vw.w } : null,
        by: typeof v.by === 'string' ? v.by : ''
      }
      : null;
    const q = S.quiz;
    const lv = o.live;
    if (!q || !lv || $('quiz').hidden || lv.k !== liveKey(q) || lv.by === o.me) return;
    if (q.step === 'ask') {
      if (q.mine) return;
      q.typed = lv.typed;
      const inp = $('qInput');
      if (inp) inp.value = q.typed;
      if ($('qSvg') && q.sel !== lv.sel) setMapSel(lv.sel);
    }
    if (lv.view) {
      if (!q.setView) { q.remoteView = lv.view; return; }
      // wer gerade selbst zoomt, wird nicht weggerissen: fremden Ausschnitt kurz danach übernehmen
      const idle = performance.now() - (q.touchAt || 0);
      q.pendingView = lv.view;
      clearTimeout(q.viewT);
      const applyPending = () => { if (S.quiz === q && q.pendingView) { q.setView(q.pendingView); q.pendingView = null; } };
      if (idle > 700) applyPending(); else q.viewT = setTimeout(applyPending, 720 - idle);
    }
  }

  /* Änderung am gemeinsamen Stand: fn ändert eine Kopie und gibt sie zurück (oder nichts = nichts tun). */
  async function act(fn) {
    const o = S.online;
    if (!o || !o.doc) return null;
    if (o.acting) { toast(t('online.sending')); return null; }
    if (!o.conn) { toast(t('online.noConnDot'), true); return null; }
    o.acting = true;
    const seq = o.queue.length ? o.queue[o.queue.length - 1].seq : o.doc.seq; // gegen den neuesten bekannten Stand
    let out = null;
    try {
      // offline wartet Firebase still auf die Verbindung: nach 8 s Bescheid geben und wieder freigeben
      out = await Promise.race([
        o.room.act(seq, (d) => { const nd = fn(d); if (nd) nd.by = o.me; return nd ? cleanDoc(nd) && nd : null; }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))
      ]);
    } catch (e) {
      toast(t('online.retry'), true);
    }
    if (S.online !== o) return null;
    o.acting = false;
    if (out) onDoc(out);
    else if (S.screen === 'game' && S.game) renderGame();
    return out;
  }

  const onlineSel = (iso) => act((d) => { d.ui.sel = iso; return d; });
  const onlineGuess = (iso, rank) => act((d) => {
    try { d.game = L.placeGuess(d.game, iso, rank); } catch (e) { return null; }
    d.ui.sel = null;
    return d;
  });
  const onlineUndo = () => act((d) => {
    const last = d.game.round.guesses[d.game.round.guesses.length - 1];
    if (!last || !canAct(last.player)) return null;
    d.game = L.undoGuess(d.game);
    d.ui.sel = null;
    return d;
  });
  const onlineReveal = () => act((d) => {
    if (!L.allGuessed(d.game) || d.game.round.phase !== 'guessing') return null;
    d.game = L.reveal(d.game, DATA, Math.random);
    d.ui = freshUi(d.ui.move);
    d.ui.results = true;
    return d;
  });
  const nextMove = (d, from) => ({ n: (d.ui.move ? d.ui.move.n : 0) + 1, from: from.slice() });
  const onlineMove = () => act((d) => {
    if (d.game.round.phase !== 'revealed' || !d.ui.results) return null;
    d.ui.results = false;
    d.ui.move = nextMove(d, d.game.round.startPos);
    return d;
  });
  const onlineNextRound = () => act((d) => {
    if (!L.roundDone(d.game) || d.game.winners || d.ui.results) return null;
    d.game = L.startRound(d.game, DATA, Math.random);
    d.ui = freshUi(d.ui.move);
    return d;
  });
  const onlineRematch = () => act((d) => {
    if (!d.game.winners) return null;
    d.game = L.newGame(DATA, { players: d.game.players.map((p) => (p.cpu ? { name: p.name, color: p.color, cpu: p.cpu } : { name: p.name, color: p.color })), options: d.game.options }, Math.random);
    d.ui = freshUi(d.ui.move);
    return d;
  });
  function onlineOpenQuiz() {
    const h = L.openHurdle(S.game);
    S.online.room.setLive({ k: hurdleKey(h), typed: '', by: S.online.me });
    act((d) => {
      if (d.ui.quiz || d.ui.results || !L.openHurdle(d.game)) return null;
      d.ui.quiz = { step: 'ask', opener: S.online.me };
      return d;
    });
  }
  function onlineSubmitQuiz(h, correct, answer, sel) {
    act((d) => {
      const open = L.openHurdle(d.game);
      if (!d.ui.quiz || d.ui.quiz.step !== 'ask' || hurdleKey(open) !== hurdleKey(h)) return null;
      if (d.seats[h.player] && d.seats[h.player] !== S.online.me) return null;
      const before = d.game.players.map((p) => p.pos);
      try { d.game = L.answerHurdle(d.game, DATA, correct, answer, Math.random); } catch (e) { return null; }
      d.ui.quiz = { step: 'result', hurdle: { player: h.player, iso: h.iso, type: h.type, at: h.at, remaining: h.remaining }, correct, overruled: false, answer, sel: sel || null, before };
      return d;
    });
  }
  function onlineOverride() {
    act((d) => {
      const q = d.ui.quiz;
      if (!q || q.step !== 'result' || q.correct) return null;
      try { d.game = L.overrideHurdle(d.game, DATA, Math.random); } catch (e) { return null; }
      q.correct = true;
      q.overruled = true;
      return d;
    });
  }
  function onlineCloseQuiz() {
    act((d) => {
      const q = d.ui.quiz;
      if (!q || q.step !== 'result') return null;
      d.ui.quiz = null;
      if (q.correct) d.ui.move = nextMove(d, q.before);
      return d;
    });
  }

  /* Raum eröffnen: Optionen vom Startbildschirm, Namen wie eingetragen. */
  async function createOnline() {
    if (S.connecting) return;
    const d = S.draft;
    const players = draftPlayers(d);
    if (!players) { toast(t('toast.needHuman'), true); return; }
    const options = { cards: Math.max(d.cards, d.count), categories: d.categories.slice(), easy: d.easy, explode: d.explode, scope: d.scope };
    const game = L.newGame(DATA, { players, options }, Math.random);
    setConnecting(true, t('online.creating'));
    try {
      const res = await OL.create({ v: ONLINE_V, game, seats: players.map(() => null), ui: freshUi() });
      await enterOnline(res.code, true);
    } catch (e) {
      toast(t('online.createFail'));
    }
    setConnecting(false);
  }

  async function joinOnline(code, auto) {
    code = OL.normCode(code);
    if (!OL.validCode(code)) { toast(t('online.codeBad')); return; }
    if (S.connecting) return;
    setConnecting(true, t('online.connecting', { code }));
    try {
      await enterOnline(code, !auto);
    } catch (e) {
      if (/nicht gefunden/.test(e && e.message)) {
        toast(t('online.noRoom', { code }));
        if (S.rejoin === code) { S.rejoin = null; save(); }
      } else if (/Version/.test(e && e.message)) toast(t('online.bad'), true);
      else toast(t('online.noConn'), true);
    }
    setConnecting(false);
    if (!S.online) renderSetup();
  }

  async function enterOnline(code, showRoom) {
    if (S.online) leaveOnline(true);
    const o = { code, me: OL.clientId(), doc: null, queue: [], afterReveal: null, bad: false, moveN: 0, live: null, conn: true, acting: false, room: null, present: {}, myTurn: false };
    if (!S.online && S.localGame === null) S.localGame = S.game;
    S.online = o;
    S.gen++;
    S.busy = false; S.shown = null; S.results = false; S.anim = false; S.peek = false; S.quiz = null;
    $('cards').dataset.round = '';
    let timer = 0;
    const joinP = OL.join(code, {
        onDoc: (raw) => { if (S.online === o) onDoc(raw); },
        onLive: (v) => { if (S.online === o) onLive(v); },
        onConn: (on) => { if (S.online === o) { const was = o.conn; o.conn = on || !o.hadConn; renderOnlineBadge(); if (on && o.hadConn && !was) toast(t('online.back')); if (on) o.hadConn = true; cpuTick(); } },
        onPresence: (v) => {
          if (S.online !== o) return;
          o.present = v && typeof v === 'object' ? v : {};
          if (!$('room').hidden) renderSeats();
          if (S.screen === 'game' && S.game && !S.busy) renderTray();
          if (S.quiz && S.quiz.step === 'ask' && !S.quiz.mine) renderWatchTake();
          cpuTick();
        },
        onError: () => { if (S.online === o) { toast(t('online.lost'), true); leaveOnline(); } }
      });
    try {
      o.room = await Promise.race([joinP, new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('timeout')), 12000); })]);
    } catch (e) {
      joinP.then((r) => r.leave(), () => {}); // kommt die Antwort doch noch, gleich wieder abmelden
      if (S.online === o) { S.online = null; S.game = S.localGame; S.localGame = null; }
      throw e;
    } finally { clearTimeout(timer); }
    if (S.online !== o) { o.room.leave(); return; }
    if (!o.doc) { const bad = o.bad; leaveOnline(true); throw new Error(bad ? 'Version' : 'Raum nicht gefunden'); }
    S.rejoin = code;
    save();
    $('toast').hidden = true; // alte Meldung (z. B. falscher Code) nicht über dem Raum stehen lassen
    if (showRoom) openRoom();
  }

  function leaveOnline(silent) {
    const o = S.online;
    if (!o) return;
    if (o.room) o.room.leave();
    clearTimeout(o.liveT);
    S.online = null;
    S.gen++;
    S.busy = false; S.shown = null; S.results = false; S.anim = false; S.peek = false; S.sel = null;
    if (S.quiz || !$('quiz').hidden) { S.quiz = null; if (!$('quiz').hidden) closeDialog($('quiz')); }
    if (!$('room').hidden) closeDialog($('room'));
    S.game = S.localGame;
    S.localGame = null;
    $('cards').dataset.round = '';
    if (silent) return;
    S.rejoin = null;
    S.screen = 'setup';
    save();
    render();
  }

  function setConnecting(on, text) {
    S.connecting = on;
    ['btnOnline', 'btnJoin', 'btnRejoin', 'btnJoinOpen', 'btnStart', 'btnResume'].forEach((id) => { if ($(id)) $(id).disabled = on; });
    const jn = $('joinNote'); jn.textContent = on ? text : ''; jn.hidden = !on;
  }

  /* Raum-Fenster: Code zum Weitergeben und Figuren-Auswahl */
  function openRoom() {
    renderSeats();
    openDialog('room');
  }
  const roomLink = (code) => `${location.origin}${location.pathname.replace(/index\.html$/, '')}?raum=${code}`;
  function renderSeats() {
    const o = S.online;
    if (!o || !o.doc) return;
    if ($('seats').contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; // nicht beim Tippen neu zeichnen
    $('roomCode').textContent = o.code;
    $('roomUrl').textContent = roomLink(o.code).replace(/^https?:\/\//, '');
    const present = o.present || {};
    $('seats').innerHTML = o.doc.game.players.map((p) => {
      if (p.cpu) return `<div class="seatrow"><button type="button" class="seat cpu" disabled style="${pvars(p.color)}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><span class="sn">${esc(nameOf(p))}</span><span class="ss">${t('seat.cpu', { lv: CPU_LABEL[p.cpu] })}</span></button></div>`;
      const s = o.doc.seats[p.id];
      const st = s === o.me ? 'mine' : s ? 'taken' : 'free';
      const label = st === 'mine' ? t('seat.you') : st === 'taken' ? (present[s] ? t('seat.elsewhere') : t('seat.away')) : t('seat.free');
      const btn = `<button type="button" class="seat ${st}" data-seat="${p.id}" aria-pressed="${st === 'mine'}" style="${pvars(p.color)}"><span class="tok" aria-hidden="true">${pal(p.color).sym}</span><span class="sn">${esc(nameOf(p))}</span><span class="ss">${label}</span></button>`;
      const name = st === 'mine' ? `<label class="seatname"><span>${t('seat.name')}</span><input type="text" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" data-name="${p.id}" value="${esc(nameOf(p))}" aria-label="${esc(t('seat.nameAria', { color: pal(p.color).name }))}"></label>` : '';
      return `<div class="seatrow">${btn}${name}</div>`;
    }).join('');
    const mineCount = o.doc.seats.filter((x, i) => x === o.me && !o.doc.game.players[i].cpu).length;
    $('roomDone').textContent = mineCount ? t('room.done') : t('room.watch');
  }
  async function toggleSeat(id) {
    const o = S.online;
    const s = o && o.doc && o.doc.seats[id];
    // eine Figur, die gerade woanders gespielt wird, nur nach Rückfrage übernehmen
    if (s && s !== o.me && (o.present || {})[s]) {
      if (!window.confirm(t('seat.confirm', { name: pName(id) }))) return;
      // solange die Rückfrage offen war, kamen keine Neuigkeiten an: kurz nachholen, sonst wird die Übernahme als veraltet abgewiesen
      for (let i = 0; i < 4; i++) {
        await wait(250);
        if (S.online !== o || !o.conn) return;
        if (o.doc.seats[id] === o.me) return;
        if (o.acting) continue;
        if (await act((d) => { if (!d.seats || d.seats[id] === undefined || d.game.players[id].cpu) return null; d.seats[id] = o.me; return d; })) return;
      }
      if (S.online === o) toast(t('online.retry'), true);
      return;
    }
    act((d) => {
      if (!d.seats || d.seats[id] === undefined || d.game.players[id].cpu) return null;
      d.seats[id] = d.seats[id] === o.me ? null : o.me;
      return d;
    });
  }
  function renameSeat(id, value) {
    const v = String(value || '').trim().slice(0, 14);
    if (!v || !S.online || !isMine(id) || player(id).name === v || pName(id) === v) return;
    act((d) => { if (d.seats[id] !== S.online.me) return null; d.game.players[id].name = v; return d; });
  }
  async function shareRoom() {
    const o = S.online;
    if (!o) return;
    const text = t('share.text', { link: roomLink(o.code), code: o.code });
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      toast(t('share.copied'));
    } catch (e) { /* abgebrochen */ }
  }
  function renderOnlineBadge() {
    const b = $('btnRoom');
    const o = S.online;
    b.hidden = !o;
    $('btnNew').textContent = o ? t('top.leave') : t('top.new');
    $('netBanner').hidden = !o || o.conn;
    if (!o) return;
    b.innerHTML = `<span class="dot${o.conn ? '' : ' off'}" aria-hidden="true"></span>${esc(o.code)}${o.conn ? '' : t('badge.offline')}`;
    b.setAttribute('aria-label', t('badge.aria', { code: o.code, state: o.conn ? t('badge.on') : t('badge.off') }));
  }

  /* ---------- Ereignisse ---------- */
  function bind() {
    initBoardZoom();
    const addPlayer = (cpu) => {
      const d = S.draft;
      if (d.count >= L.MAX_PLAYERS) return;
      d.names[d.count] = '';
      d.cpu[d.count] = cpu;
      d.count++;
      if (d.cards < d.count) d.cards = 5;
      save();
      renderSetup();
      const inp = $(`name-${d.count - 1}`);
      if (inp && !cpu) inp.focus();
    };
    $('addHuman').addEventListener('click', () => addPlayer(''));
    $('addCpu').addEventListener('click', () => addPlayer('medium'));
    $('names').addEventListener('click', (e) => {
      const b = e.target.closest('[data-del]');
      if (!b || b.disabled) return;
      const d = S.draft, i = Number(b.dataset.del);
      if (d.count <= L.MIN_PLAYERS) return;
      d.names.splice(i, 1); d.names.push('');
      d.cpu.splice(i, 1); d.cpu.push('');
      d.count--;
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
    $('names').addEventListener('change', (e) => {
      const i = e.target.dataset.cpu;
      if (i == null) return;
      S.draft.cpu[Number(i)] = e.target.value;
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
      if (on && S.draft.categories.length === 1) { say(t('say.minCat')); return; }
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
    $('modeSeg').addEventListener('input', (e) => {
      if (e.target.id !== 'hmRange') return;
      const v = Number(e.target.value);
      S.draft.explode = v === 2;
      S.draft.easy = v >= 1;
      save();
      renderSetup();
      $('hmRange').focus(); // Fokus bleibt auf dem Regler
    });
    $('btnStart').addEventListener('click', startGame);
    $('btnOnline').addEventListener('click', createOnline);
    $('btnJoinOpen').addEventListener('click', () => {
      const f = $('joinForm');
      const open = f.hidden;
      f.hidden = !open;
      $('btnJoinOpen').setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { $('joinCode').focus(); $('joinCode').select(); }
    });
    $('btnJoinCancel').addEventListener('click', () => { $('joinForm').hidden = true; $('btnJoinOpen').setAttribute('aria-expanded', 'false'); $('btnJoinOpen').focus(); });
    $('joinForm').addEventListener('submit', (e) => { e.preventDefault(); $('joinCode').blur(); joinOnline($('joinCode').value, false); });
    $('joinCode').addEventListener('input', (e) => { const v = OL.normCode(e.target.value); if (v !== e.target.value) e.target.value = v; });
    $('btnRejoin').addEventListener('click', () => { if (S.rejoin) joinOnline(S.rejoin, true); });
    $('btnRoom').addEventListener('click', () => { if (S.online) openRoom(); });
    $('seats').addEventListener('click', (e) => { const b = e.target.closest('[data-seat]'); if (b) toggleSeat(Number(b.dataset.seat)); });
    $('seats').addEventListener('change', (e) => { const i = e.target.dataset.name; if (i != null) renameSeat(Number(i), e.target.value); });
    $('seats').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.name != null) { e.preventDefault(); e.target.blur(); } });
    $('toast').addEventListener('click', () => { $('toast').hidden = true; });
    $('btnShare').addEventListener('click', shareRoom);
    $('btnResume').addEventListener('click', () => { if (S.game) { S.screen = 'game'; $('cards').dataset.round = ''; lock(); save(); render(); } });
    $('btnRules').addEventListener('click', () => { if (!S.busy) openDialog('rules'); });
    $('btnNew').addEventListener('click', () => {
      if (S.busy) return;
      fillConfirm();
      openDialog('confirmNew');
    });
    $('btnView').addEventListener('click', togglePeek);
    $('langs').addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
    $('btnConfirmNew').addEventListener('click', () => { closeDialog($('confirmNew')); if (S.online) leaveOnline(); else backToSetup(); });
    document.querySelectorAll('.overlay:not([data-modal])').forEach((o) => {
      o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('[data-close]')) closeDialog(o); });
    });
    $('quizBox').addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      if (t.dataset.take) { if (S.online && !S.online.acting) takeSeat(Number(t.dataset.take)); }
      else if (t.id === 'qSkip') submitQuiz(true);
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
      if (t.dataset.take) { if (!locked()) takeSeat(Number(t.dataset.take)); }
      else if (t.dataset.rank) pickRank(Number(t.dataset.rank));
      else if (t.id === 'btnUndo') undo();
      else if (t.id === 'btnReveal') revealRound();
      else if (t.id === 'btnNext') nextRound();
      else if (t.id === 'btnToBoard') moveFigures();
      else if (t.id === 'btnAsk') openQuiz();
      else if (t.id === 'btnRematch') rematch();
      else if (t.id === 'btnNewGame') { if (!locked()) { if (S.online) leaveOnline(); else backToSetup(); } }
    });
    document.addEventListener('keydown', (e) => {
      const open = document.querySelector('.overlay:not([hidden])');
      if (e.key === 'Escape' && open && !open.hasAttribute('data-modal')) { closeDialog(open); return; }
      if (open || S.screen !== 'game' || !S.game || e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key) && S.sel && Number(e.key) <= S.game.options.cards) pickRank(Number(e.key));
    });
    let raf = 0;
    const relayout = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (S.screen === 'game' && S.game) sizeBoard(); if (S.quiz && S.quiz.refit) S.quiz.refit(); }); };
    if (window.ResizeObserver) new ResizeObserver(relayout).observe($('game')); else window.addEventListener('resize', relayout);
  }

  /* ---------- Sprache ---------- */
  function fillConfirm() {
    const k = S.online ? 'leave' : 'new';
    $('confirmTitle').textContent = t(`confirm.${k}Title`);
    $('confirmText').textContent = t(`confirm.${k}Text`);
    $('btnConfirmNew').textContent = t(`confirm.${k}Btn`);
  }
  /* Texte, Namen und Zahlen in der gewählten Sprache neu zeichnen (ohne das Spiel anzurühren) */
  function applyLang() {
    I.applyStatic();
    $('names').dataset.sig = '';
    $('fan').innerHTML = '';
    $('cards').innerHTML = ''; // Karten neu bauen (Landnamen), ohne neu auszuteilen
    render();
    if (S.online) { renderOnlineBadge(); updateMyTurn(null); }
    // offene Dialoge mitziehen (die Sprachtasten sind per Tab erreichbar)
    if (!$('confirmNew').hidden) fillConfirm();
    if (!$('room').hidden) renderSeats();
    if (S.quiz && !$('quiz').hidden) {
      const inp = $('qInput');
      const typed = inp && !inp.disabled ? inp.value : null;
      renderQuiz();
      const inp2 = $('qInput');
      if (typed != null && inp2 && !inp2.disabled) { inp2.value = typed; if ($('qSubmit')) $('qSubmit').disabled = !typed.trim(); }
    }
  }
  function setLang(l) {
    clearTimeout(S.langT);
    // während Karten umgedreht werden oder Figuren laufen, kurz warten
    if (S.busy) { S.langT = setTimeout(() => setLang(l), 250); return; }
    if (!I.set(l)) return;
    applyLang();
  }

  /* ---------- Start ---------- */
  function restore(snap) {
    const saved = snap && (snap.draft || snap.game) ? snap : load();
    S.draft = cleanDraft(saved && saved.draft);
    S.game = saved && L.isValidState(saved.game, DATA) ? saved.game : null;
    S.screen = saved && saved.screen === 'game' && S.game ? 'game' : 'setup';
    S.rejoin = saved && saved.online && OL.validCode(String(saved.online.code)) ? saved.online.code : null;
    // Ergebnis der Runde wieder anzeigen, wenn die Figuren noch nicht gezogen sind
    if (S.screen === 'game' && saved.results === true && S.game.round.phase === 'revealed' && Array.isArray(S.game.round.startPos) && S.game.round.hurdles.every((x) => x.correct === null)) {
      S.results = true;
      S.shown = S.game.round.startPos.slice();
    }
    // Ergebnis einer Hürdenfrage wieder anzeigen (damit „doch richtig“ nach dem Neuladen noch geht)
    const q = saved && saved.quiz;
    const last = S.game && S.game.round.hurdles.filter((x) => x.correct !== null && !x.free).pop();
    if (q && q.step === 'result' && q.hurdle && last && last.player === q.hurdle.player && last.iso === q.hurdle.iso && last.at === q.hurdle.at && Array.isArray(q.before)) {
      S.quiz = { ...q, correct: last.correct, overruled: !!last.overruled, confirm: false, view: null, zoomed: false };
    }
  }
  function start(snap) {
    try { localStorage.removeItem('globalmaximo.v2'); } catch (e) { /* egal */ }
    restore(snap);
    I.applyStatic();
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(snapshot);
    bind();
    try {
      render();
      if (S.quiz && S.screen === 'game') { openDialog('quiz'); renderQuiz(); }
      // Einladungslink …/?raum=K7MX: direkt beitreten
      const linkCode = OL.normCode(new URLSearchParams(location.search).get('raum'));
      if (linkCode) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* egal */ } }
      if (OL.validCode(linkCode) && linkCode !== S.rejoin) { S.rejoin = null; $('joinCode').value = linkCode; joinOnline(linkCode, false); }
      else if (S.rejoin && S.screen === 'setup') joinOnline(S.rejoin, true);
    } catch (e) {
      // beschädigter Spielstand: verwerfen statt hängen bleiben
      try { localStorage.removeItem(STORE); } catch (e2) { /* egal */ }
      S.game = null; S.quiz = null; $('quiz').hidden = true; $('app').inert = false; S.draft = freshDraft(); S.screen = 'setup'; S.busy = false; S.results = false; S.anim = false; S.peek = false;
      render();
    }
  }
  /* Offline: Service Worker speichert das ganze Spiel (mit Flaggen) auf dem Gerät */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* egal */ }); });
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
}
