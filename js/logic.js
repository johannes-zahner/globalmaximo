/* Globalmaximo – Spiellogik ohne Oberfläche.
   Alle Funktionen geben einen neuen Zustand zurück (der alte bleibt unverändert),
   damit Rückgängig, Speichern und Tests einfach bleiben. */
(function (root) {
  'use strict';

  var VERSION = 3;
  var CARD_MODES = [4, 5];       // Karten pro Runde
  var MIN_PLAYERS = 2;
  var MAX_PLAYERS = 5;
  var POINTS_EXACT = 2;
  var POINTS_NEAR = 1;
  var MIN_GAP = 0.03;            // Werte einer Runde liegen mindestens 3 % auseinander
  var BOARD_FIELDS = 30;         // Feld 30 ist das Ziel; man muss es nicht genau treffen
  var HURDLE_EVERY = 2;          // Hürde zwischen Feld 2|3, 4|5, … 28|29 (14 Hürden)
  var CPU_LEVELS = ['easy', 'medium', 'hard'];

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  function shuffle(list, rng) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function indexCountries(data) {
    var map = {};
    data.countries.forEach(function (c) { map[c.iso] = c; });
    return map;
  }

  /* Länder-Auswahl: 'all' = alle Länder, 'main' = die bekannteren (ab 3 Mio. Einwohner, in Europa
     oder mit mindestens 2 Mio. Touristen im Jahr; ergibt 156 Länder). */
  function inScope(c, options) {
    if (!options.includeTerritories && c.territory) return false;
    if (options.scope !== 'main') return true;
    var v = c.values;
    return (v.einwohner || 0) >= 3000000 || c.region === 'Europa' || (v.touristen || 0) >= 2000000;
  }

  function eligibleIsos(data, categoryId, options) {
    return data.countries.filter(function (c) {
      return c.values[categoryId] != null && inScope(c, options);
    }).map(function (c) { return c.iso; });
  }

  function category(data, id) {
    return data.categories.filter(function (c) { return c.id === id; })[0];
  }

  /* ---------- Spielplan ---------- */

  /* Hürden liegen zwischen Feld h und h+1. */
  function hurdles() {
    var out = [];
    for (var h = HURDLE_EVERY; h < BOARD_FIELDS; h += HURDLE_EVERY) out.push(h);
    return out;
  }

  /* Feste Reihenfolge: 1. Hürde Land finden (Lupe), 2. Hürde Hauptstadt (Skyline), 3. Land finden, …
     In der einfachen Version sind alle Hürden „Land finden“. */
  function hurdleType(h, options) {
    if (options && options.easy) return 'map';
    return (h / HURDLE_EVERY) % 2 === 1 ? 'map' : 'capital';
  }

  /* Kategorien-Rad: die gewählten Kategorien in fester Reihenfolge, jede Runde ein Feld weiter. */
  function roundCategory(state, number) {
    var cats = state.options.categories;
    return cats[(state.wheelStart + number - 1) % cats.length];
  }

  /* Fragekarten: eigener Stapel je Fragetyp, unabhängig von den Rundenkarten.
     Hauptstadt-Fragen nicht zu Ländern, deren Name schon als Antwort zählt (Singapur, Monaco, Kuwait …). */
  function questionPool(data, options, type) {
    return data.countries.filter(function (c) {
      if (!inScope(c, options)) return false;
      if (type === 'map') return c.plan != null && c.lat != null && c.lon != null;
      return !!c.capital && !namesOf(c).some(function (n) { return capitalMatches(c, n, data.countries); });
    }).map(function (c) { return c.iso; });
  }

  function drawQuestion(state, data, type, rng) {
    if (type === 'map' && questionPool(data, state.options, 'map').length === 0) type = 'capital';
    var q = state.questions[type];
    if (q.deck.length === 0) {
      var pool = shuffle(questionPool(data, state.options, type), rng);
      // die zuletzt gestellte Frage nicht gleich wieder
      if (pool.length > 1 && pool[0] === q.last) pool.push(pool.shift());
      q.deck = pool;
    }
    q.last = q.deck.shift();
    return { type: type, iso: q.last };
  }

  /* Zieht eine Figur um steps Felder. Liegt eine Hürde im Weg, bleibt sie davor stehen
     und eine Hürdenfrage kommt in die Warteschlange der Runde. */
  function move(state, data, playerId, steps, rng, cleared) {
    var p = state.players[playerId];
    var target = p.pos + steps;
    var gone = state.blown || [];
    var h = hurdles().filter(function (x) { return x !== cleared && gone.indexOf(x) < 0 && p.pos <= x && target > x; })[0];
    if (h === undefined) { p.pos = Math.min(target, BOARD_FIELDS); return; }
    p.pos = h;
    var q = drawQuestion(state, data, hurdleType(h, state.options), rng);
    state.round.hurdles.push({ player: playerId, at: h, type: q.type, iso: q.iso, remaining: target - h, answer: null, correct: null });
  }

  /* Explodierende Hürden: Wer eine Hürde als Erster schafft, sprengt sie weg. Wer in dieser Runde
     noch an derselben Hürde wartet, zieht ohne Frage weiter. */
  function blast(state, data, h, rng) {
    if (!state.options.explode) return;
    if (!state.blown) state.blown = [];
    if (state.blown.indexOf(h.at) < 0) state.blown.push(h.at);
    h.blast = true;
    state.round.hurdles.slice().forEach(function (x) {
      if (x === h || x.correct !== null || x.at !== h.at) return;
      x.correct = true;
      x.free = true;
      move(state, data, x.player, x.remaining, rng, x.at);
    });
  }

  function openHurdle(state) {
    if (!state.round || !state.round.hurdles) return null;
    return state.round.hurdles.filter(function (x) { return x.correct === null; })[0] || null;
  }

  function roundDone(state) { return state.round.phase === 'revealed' && !openHurdle(state); }

  function checkWinners(state) {
    if (!roundDone(state)) return;
    var w = state.players.filter(function (p) { return p.pos >= BOARD_FIELDS; }).map(function (p) { return p.id; });
    state.winners = w.length ? w : null;
  }

  /* ---------- Spiel und Runde ---------- */

  /* setup: {players:[{name, color}], options:{cards, categories:[id, …], easy, includeTerritories}} */
  function newGame(data, setup, rng) {
    var o = setup.options || {};
    var cards = CARD_MODES.indexOf(o.cards) >= 0 ? o.cards : 5;
    var n = setup.players ? setup.players.length : 0;
    if (n < MIN_PLAYERS || n > MAX_PLAYERS) throw new Error('2 bis 5 Spieler');
    if (n > cards) throw new Error('Mit ' + cards + ' Karten höchstens ' + cards + ' Spieler');
    var all = data.categories.map(function (c) { return c.id; });
    var cats = (o.categories || []).filter(function (id, i, a) { return all.indexOf(id) >= 0 && a.indexOf(id) === i; });
    if (!cats.length) cats = all;
    cats = wheelOrder(data, cats, rng);
    var options = { cards: cards, categories: cats, easy: !!o.easy, explode: !!o.explode, includeTerritories: !!o.includeTerritories, scope: o.scope === 'all' ? 'all' : 'main' };
    // Stapel: alle Länder, die in mindestens einer gewählten Kategorie einen Wert haben
    var pool = data.countries.filter(function (c) {
      return inScope(c, options) && cats.some(function (id) { return c.values[id] != null; });
    }).map(function (c) { return c.iso; });
    cats.forEach(function (id) {
      if (eligibleIsos(data, id, options).length < cards * 2) throw new Error('Zu wenige Länder mit Daten');
    });
    var state = {
      version: VERSION,
      options: options,
      wheelStart: Math.floor(rng() * cats.length),
      players: setup.players.map(function (p, i) {
        var name = String(p.name || '').trim() || ('Spieler ' + (i + 1));
        var pl = { id: i, name: name, color: p.color, pos: 0 };
        if (CPU_LEVELS.indexOf(p.cpu) >= 0) pl.cpu = p.cpu; // Computer-Gegner
        return pl;
      }),
      deck: shuffle(pool, rng),
      discard: [],
      questions: { capital: { deck: [], last: null }, map: { deck: [], last: null } },
      round: null,
      blown: [],
      winners: null,
      history: []
    };
    return startRound(state, data, rng);
  }

  /* Reihenfolge auf dem Rad: zu Spielbeginn gemischt, dann fest. Ähnliche Kategorien (gleiche Gruppe)
     und zwei schwere Kategorien sollen möglichst nicht nebeneinander stehen. */
  function wheelOrder(data, cats, rng) {
    var meta = {};
    data.categories.forEach(function (c) { meta[c.id] = c; });
    var bad = function (a, b) {
      var x = meta[a], y = meta[b];
      return (x.group && x.group === y.group ? 1 : 0) + (x.level === 'schwer' && y.level === 'schwer' ? 1 : 0);
    };
    var best = null, bestScore = Infinity;
    for (var t = 0; t < 2000 && bestScore > 0; t++) {
      var o = shuffle(cats, rng), score = 0;
      if (o.length > 2) for (var i = 0; i < o.length; i++) score += bad(o[i], o[(i + 1) % o.length]);
      if (score < bestScore) { best = o; bestScore = score; }
    }
    return best;
  }

  /* Zu nah beieinander: Abstand höchstens minGap (Kategorie, sonst 3 %) des größeren Werts. */
  function tooClose(a, b, gap) { return Math.abs(a - b) <= (gap || MIN_GAP) * Math.max(Math.abs(a), Math.abs(b)); }

  /* Zieht die Karten einer Runde. Ist der Stapel leer, wird der Ablagestapel neu gemischt; die
     Karten der letzten Runde kommen dabei nach unten, damit sie nicht gleich wiederkommen.
     Fast gleiche Werte (< 3 % Abstand) werden vermieden, damit Raten nicht reines Glück ist. */
  function drawCards(state, data, rng, lastCards, categoryId) {
    var byIso = indexCountries(data);
    var gap = (category(data, categoryId) || {}).minGap;
    var count = state.options.cards;
    var cards = [];
    var vals = [];
    var skipped = [];
    var guard = 0;
    while (cards.length < count) {
      if (state.deck.length === 0) {
        var pool = state.discard.concat(skipped);
        var recent = pool.filter(function (iso) { return lastCards.indexOf(iso) >= 0; });
        var rest = pool.filter(function (iso) { return lastCards.indexOf(iso) < 0; });
        state.deck = shuffle(rest, rng).concat(shuffle(recent, rng));
        state.discard = [];
        skipped = [];
      }
      var iso = state.deck.shift();
      var v = byIso[iso].values[categoryId];
      // ohne Wert in dieser Kategorie oder zu nah an einem anderen Wert: zurücklegen
      var clash = v == null || cards.indexOf(iso) >= 0 || vals.some(function (w) { return tooClose(v, w, gap); });
      if (clash) { skipped.push(iso); } else { cards.push(iso); vals.push(v); }
      if (++guard > 5000) throw new Error('Keine ausreichend verschiedenen Werte ziehbar');
    }
    state.deck = state.deck.concat(skipped);
    return cards;
  }

  function startRound(prev, data, rng) {
    if (prev.winners) throw new Error('Spiel ist vorbei');
    if (prev.round && !roundDone(prev)) throw new Error('Runde läuft noch');
    var state = clone(prev);
    var lastCards = state.round ? state.round.cards.slice() : [];
    if (state.round) state.discard = state.discard.concat(state.round.cards);
    var number = state.round ? state.round.number + 1 : 1;
    var startPlayer = state.round ? (state.round.startPlayer + 1) % state.players.length : 0;
    var categoryId = roundCategory(state, number);
    state.round = {
      number: number,
      categoryId: categoryId,
      startPlayer: startPlayer,
      cards: drawCards(state, data, rng, lastCards, categoryId),
      guesses: [],
      phase: 'guessing',
      results: null,
      ranks: null,
      startPos: null,
      hurdles: []
    };
    return state;
  }

  function turnOrder(state) {
    var n = state.players.length;
    var order = [];
    for (var i = 0; i < n; i++) order.push((state.round.startPlayer + i) % n);
    return order;
  }

  function currentPlayerId(state) {
    if (state.round.phase !== 'guessing') return null;
    var order = turnOrder(state);
    return state.round.guesses.length < order.length ? order[state.round.guesses.length] : null;
  }

  function takenBy(state, iso) {
    var g = state.round.guesses.filter(function (x) { return x.iso === iso; })[0];
    return g ? g.player : null;
  }

  /* Jede Zahl darf mehrfach gelegt werden. */
  function availableRanks(state) {
    var all = [];
    for (var r = 1; r <= state.options.cards; r++) all.push(r);
    return all;
  }

  function placeGuess(prev, iso, rank) {
    var player = currentPlayerId(prev);
    if (player === null) throw new Error('Niemand ist am Zug');
    if (prev.round.cards.indexOf(iso) < 0) throw new Error('Karte liegt nicht aus');
    if (takenBy(prev, iso) !== null) throw new Error('Land ist schon vergeben');
    if (availableRanks(prev).indexOf(rank) < 0) throw new Error('Rang nicht erlaubt');
    var state = clone(prev);
    state.round.guesses.push({ player: player, iso: iso, rank: rank });
    return state;
  }

  function undoGuess(prev) {
    if (prev.round.phase !== 'guessing' || prev.round.guesses.length === 0) return prev;
    var state = clone(prev);
    state.round.guesses.pop();
    return state;
  }

  function allGuessed(state) {
    return state.round.phase === 'guessing' && state.round.guesses.length === turnOrder(state).length;
  }

  /* Rang 1 = höchster Wert (bei higherIsBetter), sonst niedrigster. */
  function trueRanks(cards, valueOf, higherIsBetter) {
    var sorted = cards.slice().sort(function (a, b) {
      return higherIsBetter ? valueOf(b) - valueOf(a) : valueOf(a) - valueOf(b);
    });
    var ranks = {};
    sorted.forEach(function (iso, i) { ranks[iso] = i + 1; });
    return ranks;
  }

  function pointsFor(guessRank, actualRank) {
    var d = Math.abs(guessRank - actualRank);
    return d === 0 ? POINTS_EXACT : d === 1 ? POINTS_NEAR : 0;
  }

  /* Deckt auf, vergibt Punkte und zieht die Figuren (in Zugreihenfolge). Wer an eine
     Hürde kommt, bleibt davor stehen, bis die Hürdenfrage beantwortet ist. */
  function reveal(prev, data, rng) {
    if (!allGuessed(prev)) throw new Error('Noch nicht alle haben getippt');
    rng = rng || Math.random;
    var state = clone(prev);
    var byIso = indexCountries(data);
    var catId = state.round.categoryId;
    var cat = category(data, catId);
    var ranks = trueRanks(state.round.cards, function (iso) { return byIso[iso].values[catId]; }, cat.higherIsBetter !== false);
    state.round.results = state.round.guesses.map(function (g) {
      return { player: g.player, iso: g.iso, rank: g.rank, actual: ranks[g.iso], points: pointsFor(g.rank, ranks[g.iso]) };
    });
    state.round.ranks = ranks;
    state.round.phase = 'revealed';
    state.round.startPos = state.players.map(function (p) { return p.pos; });
    state.round.hurdles = [];
    turnOrder(state).forEach(function (id) {
      var pts = state.round.results.filter(function (x) { return x.player === id; })
        .reduce(function (s, x) { return s + x.points; }, 0);
      if (pts > 0) move(state, data, id, pts, rng);
    });
    state.history.push({ number: state.round.number, categoryId: catId, cards: state.round.cards.slice(), results: clone(state.round.results) });
    checkWinners(state);
    return state;
  }

  /* Ergebnis der offenen Hürdenfrage. Richtig: weiterziehen. Falsch: vor der Hürde
     stehen bleiben, die restlichen Schritte verfallen; nächste Runde neuer Versuch. */
  function answerHurdle(prev, data, correct, answer, rng) {
    var open = openHurdle(prev);
    if (!open) throw new Error('Keine offene Hürde');
    var state = clone(prev);
    var h = openHurdle(state);
    h.correct = !!correct;
    h.answer = answer == null ? null : String(answer).slice(0, 60);
    if (h.correct) {
      blast(state, data, h, rng || Math.random);
      move(state, data, h.player, h.remaining, rng || Math.random, h.at);
    }
    checkWinners(state);
    return state;
  }

  /* Tisch entscheidet: eine als falsch gewertete Antwort nachträglich als richtig zählen.
     Nur für die zuletzt beantwortete Hürde und nur, solange danach nichts passiert ist. */
  function overrideHurdle(prev, data, rng) {
    var hs = prev.round.hurdles || [];
    var i = -1;
    for (var k = hs.length - 1; k >= 0; k--) { if (hs[k].correct !== null) { i = k; break; } }
    if (i < 0 || hs[i].correct !== false || hs.slice(i + 1).some(function (x) { return x.correct !== null; })) {
      throw new Error('Nichts zu korrigieren');
    }
    var state = clone(prev);
    var h = state.round.hurdles[i];
    h.correct = true;
    h.overruled = true;
    state.winners = null;
    blast(state, data, h, rng || Math.random);
    move(state, data, h.player, h.remaining, rng || Math.random, h.at);
    checkWinners(state);
    return state;
  }

  /* ---------- Antworten prüfen ---------- */

  function normalize(s) {
    return String(s || '').toLowerCase()
      .replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/đ/g, 'd')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\b(saint|sankt|st)\b\.?/g, 'st')
      .replace(/[^a-z0-9]/g, '');
  }

  /* Tippfehler zählen: einfügen, löschen, ersetzen, zwei Buchstaben vertauschen (je 1). */
  function editDistance(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d.push([i]); }
    for (j = 1; j <= b.length; j++) d[0].push(j);
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        var v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2][j - 2] + 1);
        d[i][j] = v;
      }
    }
    return d[a.length][b.length];
  }

  function answersOf(c) { return [c.capital].concat(c.capitalAlt || []).filter(Boolean); }
  /* Ländername, dazu die Namen in den anderen Sprachen (nameAlt, von i18n.js eingetragen) */
  function namesOf(c) { return [c.name].concat(c.nameAlt || []).filter(Boolean); }

  /* Kleine Tippfehler sind erlaubt: ab 5 Buchstaben einer, ab 9 Buchstaben zwei.
     Aber: Wer eine andere Hauptstadt oder ein Land nennt (Kingstown statt Kingston,
     Ruanda statt Luanda), liegt falsch, auch wenn es nur ein Buchstabe ist. */
  function capitalMatches(country, input, countries) {
    var got = normalize(input);
    if (!got) return false;
    var own = answersOf(country).map(normalize);
    if (own.indexOf(got) >= 0) return true;
    var best = Infinity;
    own.forEach(function (want) {
      var tol = want.length >= 9 ? 2 : want.length >= 5 ? 1 : 0;
      var dist = editDistance(got, want);
      if (dist <= tol && dist < best) best = dist;
    });
    if (best === Infinity) return false;
    return !(countries || []).some(function (c) {
      if (c.iso === country.iso) return false;
      return answersOf(c).concat(namesOf(c)).some(function (x) {
        var other = normalize(x);
        return own.indexOf(other) < 0 && editDistance(got, other) < best;
      });
    });
  }

  /* ---------- Spielstand prüfen ---------- */

  function isValidState(state, data) {
    try {
      var byIso = indexCountries(data);
      var exists = function (iso) { return !!byIso[iso]; };
      if (!state || state.version !== VERSION) return false;
      var o = state.options;
      if (!o || CARD_MODES.indexOf(o.cards) < 0) return false;
      if (!Array.isArray(o.categories) || !o.categories.length || !o.categories.every(function (id) { return !!category(data, id); })) return false;
      if (!(state.wheelStart >= 0 && state.wheelStart < o.categories.length && state.wheelStart === Math.floor(state.wheelStart))) return false;
      var inPlay = function (iso) { return exists(iso) && o.categories.some(function (id) { return byIso[iso].values[id] != null; }); };
      var n = state.players && state.players.length;
      if (!Array.isArray(state.players) || n < MIN_PLAYERS || n > MAX_PLAYERS || n > o.cards) return false;
      if (!state.players.every(function (p, i) {
        return p && p.id === i && typeof p.name === 'string' && p.pos === Math.floor(p.pos) && p.pos >= 0 && p.pos <= BOARD_FIELDS &&
          (p.cpu === undefined || CPU_LEVELS.indexOf(p.cpu) >= 0);
      })) return false;
      if (!Array.isArray(state.deck) || !Array.isArray(state.discard) || !Array.isArray(state.history)) return false;
      if (!state.deck.every(inPlay) || !state.discard.every(inPlay)) return false;
      var q = state.questions;
      if (!q || !['capital', 'map'].every(function (t) { return q[t] && Array.isArray(q[t].deck) && q[t].deck.every(exists); })) return false;
      if (!q.map.deck.every(function (iso) { return byIso[iso].plan != null; })) return false;
      var r = state.round;
      if (!r || r.categoryId !== roundCategory(state, r.number)) return false;
      if (!Array.isArray(r.cards) || r.cards.length !== o.cards || !r.cards.every(function (iso) { return exists(iso) && byIso[iso].values[r.categoryId] != null; })) return false;
      if (!(r.startPlayer >= 0 && r.startPlayer < n) || !Array.isArray(r.guesses) || !Array.isArray(r.hurdles)) return false;
      if (r.guesses.length > turnOrder(state).length) return false;
      if (r.cards.some(function (iso, i) { return r.cards.indexOf(iso) !== i; })) return false;
      var order = turnOrder(state);
      if (!r.guesses.every(function (x, i) {
        return x && x.player === order[i] && r.cards.indexOf(x.iso) >= 0 && x.rank >= 1 && x.rank <= o.cards && x.rank === Math.floor(x.rank) &&
          r.guesses.filter(function (y) { return y.iso === x.iso; }).length === 1;
      })) return false;
      var hs = hurdles();
      var gone = state.blown === undefined ? [] : state.blown;
      if (!Array.isArray(gone) || (gone.length && !o.explode)) return false;
      if (!gone.every(function (x, i) { return hs.indexOf(x) >= 0 && gone.indexOf(x) === i; })) return false;
      if (!r.hurdles.every(function (h) {
        return h && exists(h.iso) && h.player >= 0 && h.player < n && (h.type === 'map' || (h.type === 'capital' && !o.easy)) &&
          hs.indexOf(h.at) >= 0 && (h.remaining === 1 || h.remaining === 2) && (h.type !== 'map' || byIso[h.iso].plan != null) &&
          (h.correct === null || h.correct === true || h.correct === false);
      })) return false;
      var open = openHurdle(state);
      if (open && state.players[open.player].pos !== open.at) return false;
      if (open && gone.indexOf(open.at) >= 0) return false;
      if (state.winners != null) {
        if (!Array.isArray(state.winners) || !state.winners.length || open) return false;
        if (!state.winners.every(function (id) { return state.players[id] && state.players[id].pos >= BOARD_FIELDS; })) return false;
      }
      if (r.phase === 'revealed') return Array.isArray(r.results) && !!r.ranks && Array.isArray(r.startPos);
      return r.phase === 'guessing' && r.hurdles.length === 0 && !state.winners;
    } catch (e) { return false; }
  }

  /* ---------- Computer-Gegner ----------
     Der Computer kennt die echten Werte, schätzt sie aber unscharf: je leichter, desto größer der Fehler
     (auf logarithmischer Skala, damit große und kleine Werte gleich behandelt werden). */
  var CPU_NOISE = { easy: 2.6, medium: 1.3, hard: 0.7 };
  var CPU_HURDLE = { easy: 0.45, medium: 0.65, hard: 0.8 };

  function gauss(rng) {
    var u = Math.max(1e-9, rng()), v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /* Tipp des Computers am Zug: { iso, rank } */
  function cpuGuess(state, data, rng) {
    rng = rng || Math.random;
    var id = currentPlayerId(state);
    if (id === null) throw new Error('Niemand ist am Zug');
    var level = state.players[id].cpu || 'medium';
    var byIso = indexCountries(data);
    var catId = state.round.categoryId;
    var cat = category(data, catId);
    // in kniffligen Kategorien liegt auch der Computer öfter daneben (wie Menschen)
    var noise = CPU_NOISE[level] * (cat.level === 'schwer' && level !== 'easy' ? 1.4 : 1);
    var guess = {};
    state.round.cards.forEach(function (iso) {
      var v = byIso[iso].values[catId];
      guess[iso] = (v > 0 ? Math.log(v) : -30) + noise * gauss(rng);
    });
    var ranks = trueRanks(state.round.cards, function (iso) { return guess[iso]; }, cat.higherIsBetter !== false);
    var free = state.round.cards.filter(function (iso) { return takenBy(state, iso) === null; });
    var iso;
    if (level === 'easy') iso = free[Math.floor(rng() * free.length)];
    else {
      // lieber ein Land am Rand (Rang 1 oder letzter Rang): da ist man sich sicherer
      var mid = (state.options.cards + 1) / 2;
      var best = -1;
      free.forEach(function (x) {
        var score = Math.abs(ranks[x] - mid) + rng() * (level === 'hard' ? 0.6 : 1.5);
        if (score > best) { best = score; iso = x; }
      });
    }
    var avail = availableRanks(state);
    var rank = avail.reduce(function (a, b) { return Math.abs(b - ranks[iso]) < Math.abs(a - ranks[iso]) ? b : a; });
    return { iso: iso, rank: rank };
  }

  /* Antwort des Computers an der Hürde: { correct, answer, sel, capIso } (capIso: Land, dessen Hauptstadt er nennt,
     damit die Oberfläche sie in der gewählten Sprache eintippen kann).
     Bekannte (große) Länder weiß er öfter, kleine seltener. Falsche Antworten sind plausibel:
     eine andere Hauptstadt derselben Region oder ein Nachbarland auf der Karte. */
  function cpuHurdleAnswer(state, data, rng) {
    rng = rng || Math.random;
    var h = openHurdle(state);
    if (!h) throw new Error('Keine offene Hürde');
    var level = state.players[h.player].cpu || 'medium';
    var c = indexCountries(data)[h.iso];
    var pop = c.values.einwohner || 0;
    var p = CPU_HURDLE[level] + (pop >= 30000000 ? 0.1 : pop < 2000000 ? -0.15 : 0) +
      (h.type === 'map' ? 0.05 : level === 'easy' ? -0.1 : 0); // Hauptstadt schreiben fällt „Kindern“ schwerer
    var right = rng() < Math.max(0.05, Math.min(0.97, p));
    if (h.type === 'capital') {
      var from = c;
      if (!right) {
        var others = data.countries.filter(function (x) { return x.iso !== c.iso && x.capital && x.region === c.region; });
        if (!others.length) others = data.countries.filter(function (x) { return x.iso !== c.iso && x.capital; });
        from = others[Math.floor(rng() * others.length)];
      }
      return { correct: capitalMatches(c, from.capital, data.countries), answer: from.capital, sel: null, capIso: from.iso };
    }
    var sel = c.plan;
    if (!right) {
      var near = data.countries.filter(function (x) { return x.iso !== c.iso && x.plan != null && x.lat != null; }).map(function (x) {
        var dx = (x.lon - c.lon) * Math.cos(c.lat * Math.PI / 180), dy = x.lat - c.lat;
        return { plan: x.plan, d: dx * dx + dy * dy };
      }).sort(function (a, b) { return a.d - b.d; });
      var pick = level === 'easy' ? Math.floor(rng() * Math.min(6, near.length)) : Math.floor(rng() * Math.min(2, near.length));
      sel = near[pick].plan;
    }
    return { correct: sel === c.plan, answer: 'Nummer ' + sel, sel: sel };
  }

  function sortedCards(state) {
    if (!state.round.ranks) return state.round.cards.slice();
    return state.round.cards.slice().sort(function (a, b) { return state.round.ranks[a] - state.round.ranks[b]; });
  }

  root.GlobalmaximoLogic = {
    VERSION: VERSION, CARD_MODES: CARD_MODES, MIN_PLAYERS: MIN_PLAYERS, MAX_PLAYERS: MAX_PLAYERS,
    POINTS_EXACT: POINTS_EXACT, POINTS_NEAR: POINTS_NEAR, MIN_GAP: MIN_GAP,
    BOARD_FIELDS: BOARD_FIELDS, HURDLE_EVERY: HURDLE_EVERY,
    shuffle: shuffle, indexCountries: indexCountries, eligibleIsos: eligibleIsos, inScope: inScope, category: category,
    hurdles: hurdles, hurdleType: hurdleType, roundCategory: roundCategory, wheelOrder: wheelOrder, questionPool: questionPool,
    newGame: newGame, startRound: startRound, turnOrder: turnOrder, currentPlayerId: currentPlayerId,
    takenBy: takenBy, availableRanks: availableRanks, placeGuess: placeGuess, undoGuess: undoGuess,
    allGuessed: allGuessed, trueRanks: trueRanks, pointsFor: pointsFor, reveal: reveal,
    openHurdle: openHurdle, roundDone: roundDone, answerHurdle: answerHurdle, overrideHurdle: overrideHurdle,
    normalize: normalize, capitalMatches: capitalMatches,
    isValidState: isValidState, sortedCards: sortedCards,
    CPU_LEVELS: CPU_LEVELS, cpuGuess: cpuGuess, cpuHurdleAnswer: cpuHurdleAnswer
  };
})(typeof window !== 'undefined' ? window : globalThis);
