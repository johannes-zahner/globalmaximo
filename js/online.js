/* Globalmaximo – Online-Spiel über Firebase Realtime Database.
   Ein Raum liegt unter rooms/<CODE>:
     doc  – der gemeinsame Spielstand als JSON-Text { v, seq, t, game, seats, ui }.
            Als Text, weil Firebase leere Listen und null-Werte sonst stillschweigend weglässt.
            Jede Änderung läuft als Transaktion und zählt seq hoch; wer einen veralteten Stand
            ändern will, wird abgewiesen (kein Doppelzug, wenn zwei gleichzeitig tippen).
     live – was der Spieler an der Hürde gerade eintippt oder auf der Karte wählt (für die Zuschauer).
   Das Firebase-SDK wird erst geladen, wenn jemand online spielt. */
(function (root) {
  'use strict';
  var SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
  var CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // ohne I, O, 0, 1 (leicht zu verwechseln)
  var CLIENT_KEY = 'globalmaximo.client';
  var fb = null;       // { app, db, F: Funktionen aus firebase-database }
  var loading = null;

  function clientId() {
    var id = null;
    try { id = localStorage.getItem(CLIENT_KEY); } catch (e) { /* privat */ }
    if (!id || !/^[a-z0-9]{12}$/.test(id)) {
      id = '';
      var buf = new Uint8Array(12);
      (root.crypto || {}).getRandomValues ? root.crypto.getRandomValues(buf) : buf.forEach(function (_, i) { buf[i] = Math.floor(Math.random() * 256); });
      for (var i = 0; i < 12; i++) id += 'abcdefghijklmnopqrstuvwxyz0123456789'[buf[i] % 36];
      try { localStorage.setItem(CLIENT_KEY, id); } catch (e) { /* privat */ }
    }
    return id;
  }

  function connect() {
    if (fb) return Promise.resolve(fb);
    if (loading) return loading;
    var cfg = root.GLOBALMAXIMO_FIREBASE;
    if (!cfg) return Promise.reject(new Error('Keine Firebase-Konfiguration'));
    loading = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-database.js')]).then(function (m) {
      var app = m[0].initializeApp(cfg, 'globalmaximo');
      fb = { app: app, db: m[1].getDatabase(app), F: m[1] };
      return fb;
    }, function (e) { loading = null; throw e; });
    return loading;
  }

  function normCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); }
  var validCode = function (c) { return new RegExp('^[' + CODE_CHARS + ']{4}$').test(c); };

  function randomCode() {
    var buf = new Uint8Array(4);
    if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(buf);
    else for (var j = 0; j < 4; j++) buf[j] = Math.floor(Math.random() * 256);
    var s = '';
    for (var i = 0; i < 4; i++) s += CODE_CHARS[buf[i] % CODE_CHARS.length];
    return s;
  }

  function parse(v) {
    if (typeof v !== 'string') return null;
    try { var d = JSON.parse(v); return d && typeof d === 'object' && typeof d.seq === 'number' ? d : null; } catch (e) { return null; }
  }

  /* Neuen Raum anlegen: freien Code suchen und den Start-Stand hineinschreiben. */
  function create(doc) {
    return connect().then(function (f) {
      var tries = 0;
      function attempt() {
        var code = randomCode();
        var r = f.F.ref(f.db, 'rooms/' + code + '/doc');
        var first = Object.assign({}, doc, { seq: 1, t: Date.now() });
        return f.F.runTransaction(r, function (cur) {
          if (cur != null) return; // belegt: abbrechen
          return JSON.stringify(first);
        }, { applyLocally: false }).then(function (res) {
          if (res.committed) return { code: code, doc: first };
          if (++tries >= 8) throw new Error('Kein freier Raum gefunden');
          return attempt();
        });
      }
      return attempt();
    });
  }

  /* Raum betreten: ruft onDoc(doc | null) bei jeder Änderung auf, onLive(live) für die Hürden-Eingabe,
     onConn(true/false) für die Verbindung, onPresence({ clientId: true }) für die anwesenden Geräte. Gibt ein Objekt mit act / setLive / leave zurück. */
  function join(code, handlers) {
    return connect().then(function (f) {
      var F = f.F;
      var base = 'rooms/' + code;
      var docRef = F.ref(f.db, base + '/doc');
      var liveRef = F.ref(f.db, base + '/live');
      var offs = [];
      var last = null;
      return new Promise(function (resolve, reject) {
        var room = {
          code: code,
          /* fn bekommt eine Kopie des aktuellen Stands und gibt den neuen zurück (oder nichts = abbrechen).
             Nur wenn der Stand noch der ist, den man gesehen hat (seq), wird geschrieben. */
          act: function (seq, fn) {
            var out = null;
            return F.runTransaction(docRef, function (cur) {
              out = null;
              var d = parse(cur);
              if (!d || d.seq !== seq) return; // veraltet: abbrechen
              var nd = fn(JSON.parse(cur));
              if (!nd) return;
              nd.seq = d.seq + 1;
              nd.t = Date.now();
              out = nd;
              return JSON.stringify(nd);
            }, { applyLocally: false }).then(function (res) {
              if (!res.committed || !out) return null;
              if (!last || out.seq > last.seq) last = out;
              return out;
            });
          },
          setLive: function (v) { return F.set(liveRef, v).catch(function () { /* egal */ }); },
          leave: function () { offs.forEach(function (o) { o(); }); offs = []; }
        };
        var first = true;
        offs.push(F.onValue(docRef, function (snap) {
          var d = parse(snap.val());
          if (first) {
            first = false;
            if (!d) { offs.forEach(function (o) { o(); }); reject(new Error('Raum nicht gefunden')); return; }
            last = d;
            watchPresence();
            resolve(room);
            handlers.onDoc(d);
            return;
          }
          if (d && last && d.seq <= last.seq) return;
          last = d || last;
          handlers.onDoc(d);
        }, function (err) { if (first) { first = false; reject(err); } else if (handlers.onError) handlers.onError(err); }));
        offs.push(F.onValue(liveRef, function (snap) { if (handlers.onLive) handlers.onLive(snap.val()); }, function () { /* egal */ }));
        /* Anwesenheit (erst, wenn der Raum sicher existiert): solange das Gerät verbunden ist, steht es unter presence; Firebase löscht den Eintrag beim Trennen. */
        function watchPresence() {
        var me = clientId();
        var presRef = F.ref(f.db, base + '/presence/' + me);
        offs.push(F.onValue(F.ref(f.db, '.info/connected'), function (snap) {
          var on = snap.val() === true;
          if (on) F.onDisconnect(presRef).remove().then(function () { return F.set(presRef, true); }).catch(function () { /* egal */ });
          if (handlers.onConn) handlers.onConn(on);
        }));
        offs.push(F.onValue(F.ref(f.db, base + '/presence'), function (snap) { if (handlers.onPresence) handlers.onPresence(snap.val()); }, function () { /* egal */ }));
        offs.push(function () { F.remove(presRef).catch(function () { /* egal */ }); F.onDisconnect(presRef).cancel().catch(function () { /* egal */ }); });
        }
      });
    });
  }

  root.GMOnline = { clientId: clientId, connect: connect, create: create, join: join, normCode: normCode, validCode: validCode, CODE_CHARS: CODE_CHARS };
})(window);
