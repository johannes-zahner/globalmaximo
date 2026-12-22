/* Globalmaximo – Sprachen: Deutsch (de), Portugiesisch/Brasilien (pt), Englisch (en).
   Die festen Texte in index.html sind deutsch und tragen data-i18n-Marken; für pt/en werden sie hier ersetzt.
   Texte, die app.js zusammensetzt, kommen über t('schlüssel', {…}). Länder, Hauptstädte, Regionen und Kategorien
   stehen unten in COUNTRY, REGION und CAT; js/data.js bleibt deutsch.
   Beim Laden werden die englischen und portugiesischen Hauptstädte (und Ländernamen) als zusätzliche richtige
   Antworten in die Daten eingetragen: An der Hürde zählt jede der drei Sprachen. */
(function (root) {
  'use strict';
  var LANGS = ['de', 'pt', 'en'];
  var LOCALE = { de: 'de-DE', pt: 'pt-BR', en: 'en-GB' };
  var KEY = 'globalmaximo.lang';
  var plural = function (n, one, many) { return n === 1 ? one : many; };

  var IC_MAP = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.3" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M14.7 14.7 20.6 20.6" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/></svg>';
  var IC_CAP = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 20.8h22V22.5H1zM2 13h3.2v7.8H2zM5.9 7.2h2.9v13.6H5.9zM6.8 7.2l.55-3.6.55 3.6zM9.6 15h4.8v5.8H9.6zM10.2 12.6h3.6V15h-3.6zM10 12.6a2 2 0 0 1 4 0zM11.75 8.3h.5v2.4h-.5zM15.2 10h3.1v10.8h-3.1zM18.9 14.2h3.1v6.6h-3.1z"/></svg>';

  var D = {};

  /* ---------- Deutsch (nur, was app.js zusammensetzt; das Feste steht in index.html) ---------- */
  D.de = {
    'top.round': 'Runde {n}', 'top.new': 'Neues Spiel', 'top.leave': 'Verlassen', 'top.map': 'Weltkarte', 'top.cards': 'Karten zeigen', 'top.room': 'Raum',
    'color.0': 'Rot', 'color.1': 'Blau', 'color.2': 'Grün', 'color.3': 'Gelb', 'color.4': 'Lila',
    'cpu.easy': 'leicht', 'cpu.medium': 'mittel', 'cpu.hard': 'schwer', 'cpu.name': 'CPU {color}',
    'hurdle.map': 'Land finden', 'hurdle.capital': 'Hauptstadt',
    'num.mio': 'Mio.', 'num.mrd': 'Mrd.', 'and': 'und', 'or': 'oder',
    'take': 'Für {name} weiterspielen',
    'cards.five': 'Bei 5 Spielern immer 5 Karten.', 'cards.4': 'Ränge 1 bis 4, kürzere Runden.', 'cards.5': 'Ränge 1 bis 5.',
    'setup.human': 'Mensch', 'setup.nameHuman': 'Name Spieler {n} ({color})', 'setup.nameCpu': 'Name Computer {n} ({color})',
    'setup.cpuLevel': 'Stärke Computer {color}', 'setup.remove': '{name} entfernen',
    'setup.count': function (p) { return p.n + ' Spieler' + (p.c ? ', davon ' + p.c + ' Computer' : '') + (p.full ? ' · voll' : ''); },
    'cat.hard': 'knifflig', 'cats.count': '{n} von {all} gewählt', 'cats.all': 'Alle wählen', 'cats.none': 'Alle abwählen',
    'hm.0': 'Normal', 'hm.1': 'Einfach', 'hm.2': 'Explodieren', 'hm.aria': 'Hürden-Modus',
    'hm.note2': 'Alle Hürden: {map}Land finden. Wer als Erster drüber kommt, sprengt sie weg – Wartende an derselben Hürde ziehen frei weiter.',
    'hm.note1': 'Alle Hürden: {map}Land auf der Karte finden.',
    'hm.note0': 'Abwechselnd {map}Land finden und {capital}Hauptstadt.',
    'scope.main': '{n} Länder', 'scope.all': 'Alle {n}',
    'scope.mainNote': 'Die bekannteren Länder: ab 3 Mio. Einwohner, in Europa oder viel besucht.',
    'scope.allNote': 'Auch kleine Inselstaaten und Kleinstaaten.', 'pool': '{n} Länder',
    'rejoin': 'Zurück in Raum {code}', 'resume': 'Weiterspielen (Runde {n})',
    'rank1': 'Rang 1 = {x}',
    'tag.you': 'du', 'tag.youTitle': 'Diese Figur spielst du', 'tag.cpu': 'Computer, {lv}', 'now.turn': 'ist dran', 'now.hurdle': 'an der Hürde',
    'tag.start': 'Start', 'tag.startTitle': 'Beginnt diese Runde', 'pl.goal': 'Ziel', 'pl.field': 'Feld',
    'card.guess': '{name} tippt Rang {rank}', 'card.actual': 'tatsächlich Rang {rank}, {value}',
    'board.start': 'Start', 'board.goal': 'Ziel', 'board.hurdle': 'Hürde zwischen Feld {a} und {b}: {type}',
    'board.aria': 'Spielplan mit {n} Feldern und {h} Hürden, in der Mitte die Weltkarte',
    'wheel.aria': 'Kategorien-Rad. Diese Runde: {cat}.',
    'say.win': '{names} gewinnt!', 'say.wins': '{names} gewinnen!', 'say.hurdle': '{name} steht vor einer Hürde: {type}.', 'say.allMoved': 'Alle Figuren gezogen.',
    'tray.moving': '{name} zieht …', 'tray.movingAll': 'Figuren ziehen …', 'tray.movingHint': 'In der Reihenfolge dieser Runde.',
    'tray.flipping': 'Karten werden umgedreht …', 'tray.flippingHint': 'Vom niedrigsten zum höchsten Wert.',
    'res.2': 'Volltreffer', 'res.1': 'Knapp', 'res.0': 'Daneben',
    'res.aria': '{name}: {country}, Tipp {rank}, richtig {actual}, {word}', 'res.ref': '= {country} ({value})', 'res.roundAria': 'Ergebnis Runde {n}',
    'btn.move': 'Figuren ziehen', 'btn.continue': 'Weiter', 'btn.reveal': 'Karten umdrehen', 'btn.leaveRoom': 'Raum verlassen', 'btn.newGame': 'Neues Spiel',
    'btn.rematch': 'Revanche', 'btn.ask': 'Frage zeigen', 'btn.nextRound': 'Nächste Runde',
    'undo': 'Tipp von {name} zurücknehmen',
    'tray.allGuessed': 'Alle haben getippt', 'tray.sortHint': 'Die Karten werden umgedreht und nach {cat} sortiert.',
    'hint.rank': 'Auf welchen Rang kommt <b>{country}</b>?', 'hint.pick': 'Tippe ein freies Land an.',
    'hint.cpuSel': 'Der Computer legt auf <b>{country}</b> …', 'hint.cpuThink': 'Der Computer überlegt …',
    'hint.otherSel': 'Überlegt gerade: <b>{country}</b> …', 'hint.otherPick': 'Wählt gerade ein Land …',
    'hint.noDevice': '{name} hat noch kein Gerät, du darfst für {name} tippen.', 'hint.away': '{name} ist gerade nicht verbunden.',
    'head.you': 'Du bist dran, {name}!', 'head.turn': '{name} ist dran',
    'rank.aria': 'Rang {n}', 'rank.group': 'Rang wählen', 'rank.high': '1 = höchstes', 'rank.low': '{n} = niedrigstes',
    'board.result': 'Ergebnis Runde {n}', 'board.resultHint': 'Die Figuren ziehen gleich los.',
    'win.one': '{names} gewinnt!', 'win.many': '{names} gewinnen gemeinsam!', 'win.hint': 'Ziel erreicht in Runde {n}.',
    'hurdle.whatMap': 'Wo liegt das Land auf der Karte?', 'hurdle.whatCap': 'Wie heißt die Hauptstadt?',
    'hurdle.head': '{name}: Hürde {icon}{type}',
    'hurdle.hint': function (p) { return p.what + ' Richtig: noch ' + p.n + ' ' + plural(p.n, 'Feld', 'Felder') + ' weiter. Falsch: vor der Hürde stehen bleiben.'; },
    'hurdle.after': ' Danach: {names}.',
    'moved.title': 'Alle Figuren gezogen', 'moved.hint': 'Vorne: {names} auf Feld {lead}. Ziel ist Feld {goal}.',
    'say.qMap': '{name}: Welche Nummer hat {country} auf der Karte?', 'say.qCap': '{name}: Wie heißt die Hauptstadt von {country}?',
    'q.answering': '{name} antwortet …', 'q.kicker': '{name} · Hürde zwischen Feld {a} und {b} · {type}',
    'q.mapPre': 'Wo liegt', 'q.mapPost': '?', 'q.capPre': 'Hauptstadt von', 'q.capPost': '',
    'q.capLabel': 'Hauptstadt', 'q.typing': '{name} tippt …', 'q.capPh': 'Hauptstadt eintippen', 'q.skip': 'Weiß ich nicht', 'q.submit': 'Antworten',
    'q.number': 'Nummer', 'q.numberN': 'Nummer {n}',
    'q.mapHint': 'Nummer antippen oder eingeben. Kleine Punkte werden beim Vergrößern (zwei Finger auseinander) zu Nummern.',
    'q.answer': 'Antwort: „{a}“. ', 'q.solCap': 'Richtig ist: <b>{x}</b>.', 'q.solMap': 'Richtig ist Nummer <b>{n}</b>.',
    'q.overrideSure': 'Ja, als richtig zählen', 'q.override': 'Tisch entscheidet: doch richtig?',
    'q.overruled': 'Vom Tisch als richtig gezählt.', 'q.right': 'Richtig!', 'q.jumps': '{name} springt über die Hürde',
    'q.blast': ' und sprengt sie weg! Die Hürde ist für alle verschwunden.',
    'q.free': function (p) { return ' ' + p.names + ' ' + (p.n > 1 ? 'ziehen' : 'zieht') + ' ohne Frage weiter.'; },
    'q.wrong': 'Leider falsch.', 'q.stays': '{name} bleibt vor der Hürde stehen.',
    'zoom.in': 'Vergrößern', 'zoom.out': 'Verkleinern', 'zoom.world': 'Welt',
    'say.right': 'Richtig!', 'say.wrongCap': 'Leider falsch. Richtig ist {x}.', 'say.wrongMap': 'Leider falsch. Richtig ist Nummer {n}.',
    'say.confirm': 'Wirklich als richtig zählen? Zum Bestätigen noch einmal tippen.', 'say.overruled': 'Als richtig gezählt.',
    'say.zoomed': 'Vergrößert. Jetzt die Nummer antippen.', 'say.picked': 'Nummer {n} gewählt.',
    'say.round': 'Runde {n}: {cat}. {name} ist dran.', 'say.turn': '{name} ist dran.', 'say.allGuessed': 'Alle haben getippt.',
    'say.cardPicked': '{country} gewählt. Rang 1 bis {n} wählen.', 'say.placed': '{who}: {country} auf Rang {rank}.',
    'say.undone': 'Tipp zurückgenommen. {name} ist dran.', 'say.revealed': 'Aufgedeckt. {list}.', 'say.plus': '{name} plus {n}',
    'say.peekOn': 'Karten ausgeblendet.', 'say.peekOff': 'Karten wieder sichtbar.', 'say.minCat': 'Mindestens eine Kategorie bleibt ausgewählt.',
    'say.yourTurn': 'Du bist dran.', 'title.turn': '● Du bist dran – Globalmaximo',
    'toast.needHuman': 'Mindestens ein Mensch muss mitspielen.',
    'step.reveal': 'Karten umgedreht', 'step.rematch': 'Revanche gestartet', 'step.next': 'Nächste Runde', 'step.move': 'Figuren ziehen',
    'step.ask': 'Frage gezeigt', 'step.close': 'Frage geschlossen', 'step.overrule': 'als richtig gezählt',
    'online.gone': 'Der Raum existiert nicht mehr.', 'online.bad': 'Dieses Gerät versteht den Spielstand nicht. Bitte die Seite neu laden.',
    'online.someone': 'Ein Mitspieler', 'online.sending': 'Moment, wird noch gesendet …',
    'online.noConnDot': 'Keine Verbindung. Bitte warten, bis der Punkt wieder grün ist.', 'online.retry': 'Keine Verbindung. Bitte gleich noch einmal versuchen.',
    'online.creating': 'Raum wird eröffnet …', 'online.createFail': 'Online-Spiel konnte nicht eröffnet werden. Ist das Gerät mit dem Internet verbunden?',
    'online.codeBad': 'Der Code hat 4 Zeichen, zum Beispiel K7MX.', 'online.connecting': 'Verbinde mit Raum {code} …',
    'online.noRoom': 'Raum {code} gibt es nicht (mehr). Code richtig?', 'online.noConn': 'Keine Verbindung zum Online-Spiel. Bitte später noch einmal versuchen.',
    'online.back': 'Wieder verbunden.', 'online.lost': 'Verbindung zum Raum verloren. Bitte neu beitreten.',
    'seat.cpu': 'Computer · {lv}', 'seat.you': 'Du', 'seat.elsewhere': 'spielt woanders', 'seat.away': 'nicht verbunden · übernehmen', 'seat.free': 'frei',
    'seat.name': 'Name', 'seat.nameAria': 'Name für {color}', 'room.done': 'Fertig', 'room.watch': 'Nur zuschauen',
    'seat.confirm': '{name} wird gerade auf einem anderen Gerät gespielt. Trotzdem übernehmen?',
    'share.text': 'Spielst du mit bei Globalmaximo? Tippe auf den Link: {link} (Raum-Code {code})', 'share.copied': 'Einladung kopiert.',
    'badge.offline': ' · offline', 'badge.aria': 'Raum {code}, {state}. Figuren und Einladung.', 'badge.on': 'verbunden', 'badge.off': 'keine Verbindung',
    'confirm.newTitle': 'Neues Spiel beginnen?', 'confirm.newText': 'Das laufende Spiel wird beendet, der Punktestand geht verloren.', 'confirm.newBtn': 'Neues Spiel',
    'confirm.leaveTitle': 'Raum verlassen?', 'confirm.leaveText': 'Für die anderen läuft das Spiel weiter. Mit dem Code kommst du jederzeit zurück.', 'confirm.leaveBtn': 'Verlassen'
  };

  /* ---------- Englisch ---------- */
  D.en = {
    'top.round': 'Round {n}', 'top.new': 'New game', 'top.leave': 'Leave', 'top.map': 'World map', 'top.cards': 'Show cards', 'top.room': 'Room',
    'color.0': 'Red', 'color.1': 'Blue', 'color.2': 'Green', 'color.3': 'Yellow', 'color.4': 'Purple',
    'cpu.easy': 'easy', 'cpu.medium': 'medium', 'cpu.hard': 'hard', 'cpu.name': 'CPU {color}',
    'hurdle.map': 'Find the country', 'hurdle.capital': 'Capital',
    'num.mio': 'mn', 'num.mrd': 'bn', 'and': 'and', 'or': 'or',
    'take': 'Play on for {name}',
    'cards.five': 'With 5 players always 5 cards.', 'cards.4': 'Ranks 1 to 4, shorter rounds.', 'cards.5': 'Ranks 1 to 5.',
    'setup.human': 'Human', 'setup.nameHuman': 'Name of player {n} ({color})', 'setup.nameCpu': 'Name of computer {n} ({color})',
    'setup.cpuLevel': 'Difficulty of the {color} computer', 'setup.remove': 'Remove {name}',
    'setup.count': function (p) { return p.n + ' ' + plural(p.n, 'player', 'players') + (p.c ? ', ' + p.c + ' of them ' + plural(p.c, 'a computer', 'computers') : '') + (p.full ? ' · full' : ''); },
    'cat.hard': 'tricky', 'cats.count': '{n} of {all} selected', 'cats.all': 'Select all', 'cats.none': 'Deselect all',
    'hm.0': 'Normal', 'hm.1': 'Easy', 'hm.2': 'Explode', 'hm.aria': 'Hurdle mode',
    'hm.note2': 'All hurdles: {map}find the country. Whoever gets over one first blows it up – anyone waiting at the same hurdle moves on freely.',
    'hm.note1': 'All hurdles: {map}find the country on the map.',
    'hm.note0': 'Alternating: {map}find the country and {capital}capital.',
    'scope.main': '{n} countries', 'scope.all': 'All {n}',
    'scope.mainNote': 'The better-known countries: 3 million people or more, in Europe or popular with tourists.',
    'scope.allNote': 'Including small island nations and microstates.', 'pool': '{n} countries',
    'rejoin': 'Back to room {code}', 'resume': 'Continue (round {n})',
    'rank1': 'Rank 1 = {x}',
    'tag.you': 'you', 'tag.youTitle': 'You play this piece', 'tag.cpu': 'Computer, {lv}', 'now.turn': 'to play', 'now.hurdle': 'at the hurdle',
    'tag.start': 'Start', 'tag.startTitle': 'Starts this round', 'pl.goal': 'Finish', 'pl.field': 'Space',
    'card.guess': '{name} guesses rank {rank}', 'card.actual': 'actually rank {rank}, {value}',
    'board.start': 'Start', 'board.goal': 'Finish', 'board.hurdle': 'Hurdle between spaces {a} and {b}: {type}',
    'board.aria': 'Board with {n} spaces and {h} hurdles, the world map in the middle',
    'wheel.aria': 'Category wheel. This round: {cat}.',
    'say.win': '{names} wins!', 'say.wins': '{names} win!', 'say.hurdle': '{name} is in front of a hurdle: {type}.', 'say.allMoved': 'All pieces have moved.',
    'tray.moving': '{name} is moving …', 'tray.movingAll': 'Pieces are moving …', 'tray.movingHint': 'In this round’s order.',
    'tray.flipping': 'Turning the cards over …', 'tray.flippingHint': 'From the lowest to the highest value.',
    'res.2': 'Bullseye', 'res.1': 'Close', 'res.0': 'Miss',
    'res.aria': '{name}: {country}, guess {rank}, correct {actual}, {word}', 'res.ref': '= {country} ({value})', 'res.roundAria': 'Result of round {n}',
    'btn.move': 'Move pieces', 'btn.continue': 'Continue', 'btn.reveal': 'Turn cards over', 'btn.leaveRoom': 'Leave room', 'btn.newGame': 'New game',
    'btn.rematch': 'Rematch', 'btn.ask': 'Show question', 'btn.nextRound': 'Next round',
    'undo': 'Take back {name}’s guess',
    'tray.allGuessed': 'Everyone has guessed', 'tray.sortHint': 'The cards are turned over and sorted by {cat}.',
    'hint.rank': 'Which rank for <b>{country}</b>?', 'hint.pick': 'Tap a free country.',
    'hint.cpuSel': 'The computer is placing on <b>{country}</b> …', 'hint.cpuThink': 'The computer is thinking …',
    'hint.otherSel': 'Thinking about: <b>{country}</b> …', 'hint.otherPick': 'Choosing a country …',
    'hint.noDevice': '{name} has no device yet, you may guess for {name}.', 'hint.away': '{name} is not connected right now.',
    'head.you': 'Your turn, {name}!', 'head.turn': '{name}’s turn',
    'rank.aria': 'Rank {n}', 'rank.group': 'Choose a rank', 'rank.high': '1 = highest', 'rank.low': '{n} = lowest',
    'board.result': 'Result of round {n}', 'board.resultHint': 'The pieces are about to move.',
    'win.one': '{names} wins!', 'win.many': '{names} win together!', 'win.hint': 'Reached the finish in round {n}.',
    'hurdle.whatMap': 'Where is the country on the map?', 'hurdle.whatCap': 'What is the capital?',
    'hurdle.head': '{name}: hurdle {icon}{type}',
    'hurdle.hint': function (p) { return p.what + ' Right: ' + p.n + ' more ' + plural(p.n, 'space', 'spaces') + '. Wrong: stay in front of the hurdle.'; },
    'hurdle.after': ' Then: {names}.',
    'moved.title': 'All pieces have moved', 'moved.hint': 'In the lead: {names} on space {lead}. The finish is space {goal}.',
    'say.qMap': '{name}: which number on the map? Country: {country}.', 'say.qCap': '{name}: what is the capital? Country: {country}.',
    'q.answering': '{name} is answering …', 'q.kicker': '{name} · hurdle between spaces {a} and {b} · {type}',
    'q.mapPre': 'Find on the map:', 'q.mapPost': '', 'q.capPre': 'Name the capital:', 'q.capPost': '',
    'q.capLabel': 'Capital', 'q.typing': '{name} is typing …', 'q.capPh': 'Type the capital', 'q.skip': 'I don’t know', 'q.submit': 'Answer',
    'q.number': 'Number', 'q.numberN': 'number {n}',
    'q.mapHint': 'Tap or type the number. Small dots turn into numbers when you zoom in (two fingers apart).',
    'q.answer': 'Answer: “{a}”. ', 'q.solCap': 'The answer is: <b>{x}</b>.', 'q.solMap': 'The answer is number <b>{n}</b>.',
    'q.overrideSure': 'Yes, count it as right', 'q.override': 'Table decides: right after all?',
    'q.overruled': 'Counted as right by the table.', 'q.right': 'Right!', 'q.jumps': '{name} jumps over the hurdle',
    'q.blast': ' and blows it up! The hurdle is gone for everyone.',
    'q.free': function (p) { return ' ' + p.names + ' ' + (p.n > 1 ? 'move' : 'moves') + ' on without a question.'; },
    'q.wrong': 'Sorry, wrong.', 'q.stays': '{name} stays in front of the hurdle.',
    'zoom.in': 'Zoom in', 'zoom.out': 'Zoom out', 'zoom.world': 'World',
    'say.right': 'Right!', 'say.wrongCap': 'Sorry, wrong. The answer is {x}.', 'say.wrongMap': 'Sorry, wrong. The answer is number {n}.',
    'say.confirm': 'Really count it as right? Tap again to confirm.', 'say.overruled': 'Counted as right.',
    'say.zoomed': 'Zoomed in. Now tap the number.', 'say.picked': 'Number {n} selected.',
    'say.round': 'Round {n}: {cat}. {name}’s turn.', 'say.turn': '{name}’s turn.', 'say.allGuessed': 'Everyone has guessed.',
    'say.cardPicked': '{country} selected. Choose rank 1 to {n}.', 'say.placed': '{who}: {country} on rank {rank}.',
    'say.undone': 'Guess taken back. {name}’s turn.', 'say.revealed': 'Revealed. {list}.', 'say.plus': '{name} plus {n}',
    'say.peekOn': 'Cards hidden.', 'say.peekOff': 'Cards visible again.', 'say.minCat': 'At least one category stays selected.',
    'say.yourTurn': 'Your turn.', 'title.turn': '● Your turn – Globalmaximo',
    'toast.needHuman': 'At least one human has to play.',
    'step.reveal': 'cards turned over', 'step.rematch': 'rematch started', 'step.next': 'next round', 'step.move': 'pieces moving',
    'step.ask': 'question shown', 'step.close': 'question closed', 'step.overrule': 'counted as right',
    'online.gone': 'The room no longer exists.', 'online.bad': 'This device doesn’t understand the game state. Please reload the page.',
    'online.someone': 'A player', 'online.sending': 'One moment, still sending …',
    'online.noConnDot': 'No connection. Please wait until the dot is green again.', 'online.retry': 'No connection. Please try again in a moment.',
    'online.creating': 'Opening a room …', 'online.createFail': 'The online game couldn’t be opened. Is the device connected to the internet?',
    'online.codeBad': 'The code has 4 characters, for example K7MX.', 'online.connecting': 'Connecting to room {code} …',
    'online.noRoom': 'Room {code} doesn’t exist (any more). Is the code right?', 'online.noConn': 'No connection to the online game. Please try again later.',
    'online.back': 'Connected again.', 'online.lost': 'Connection to the room lost. Please join again.',
    'seat.cpu': 'Computer · {lv}', 'seat.you': 'You', 'seat.elsewhere': 'playing elsewhere', 'seat.away': 'not connected · take over', 'seat.free': 'free',
    'seat.name': 'Name', 'seat.nameAria': 'Name for {color}', 'room.done': 'Done', 'room.watch': 'Just watch',
    'seat.confirm': '{name} is being played on another device right now. Take over anyway?',
    'share.text': 'Will you play Globalmaximo with us? Tap the link: {link} (room code {code})', 'share.copied': 'Invitation copied.',
    'badge.offline': ' · offline', 'badge.aria': 'Room {code}, {state}. Pieces and invitation.', 'badge.on': 'connected', 'badge.off': 'no connection',
    'confirm.newTitle': 'Start a new game?', 'confirm.newText': 'The current game ends and the score is lost.', 'confirm.newBtn': 'New game',
    'confirm.leaveTitle': 'Leave the room?', 'confirm.leaveText': 'The game goes on for the others. With the code you can come back at any time.', 'confirm.leaveBtn': 'Leave',

    /* feste Texte der Seite (index.html) */
    'aria.lang': 'Language', 'aria.cats': 'Choose categories', 'aria.cards': 'Cards per round', 'aria.scope': 'Countries', 'aria.score': 'Score',
    'aria.actions': 'Actions', 'aria.zoomIn': 'Zoom in on the world map', 'aria.zoomOut': 'Zoom out of the world map', 'aria.code': 'Room code', 'aria.pieces': 'Pieces',
    'top.rules': 'Rules',
    'setup.who': 'Who is playing?', 'setup.addHuman': 'Player', 'setup.addCpu': 'Computer',
    'setup.cpuTip': 'Computer: easy (like a child), medium (like an adult) or hard (for geography fans).',
    'setup.cats': 'Which categories do you want to play?', 'setup.wheel': 'On the board, a wheel with these categories turns one step every round.',
    'setup.cards': 'Cards per round', 'setup.scope': 'Countries', 'setup.hurdles': 'Hurdles',
    'setup.start': 'Play on this device', 'setup.online': 'Start online game', 'setup.join': 'Join online game',
    'join.text': 'Enter the <b>room code</b> from the host:', 'join.go': 'Join', 'cancel': 'Cancel',
    'rules.title': 'How to play',
    'rules.1': '<b>Five (or four) countries</b> are drawn at random. The <b>category wheel</b> on the board shows what this round is about (for example population or highest mountain); every round it turns one step further. You are looking for the order of the countries: <b>rank 1</b> has the highest value, the last rank the lowest.',
    'rules.2': '<b>Taking turns</b>, everyone picks a country that is still free and puts a number tile on it. Only one player can take a country, but several may place the same number.',
    'rules.3': 'Once the last player has guessed, the cards are <b>turned over and sorted</b>.',
    'rules.4': '<b>Exactly right:</b> 2 spaces forward. <b>One rank off:</b> 1 space. Otherwise you stay where you are.',
    'rules.5': 'Every round the next player starts.',
    'rules.6': '<b>Hurdles</b> lie between spaces 2 and 3, 4 and 5 and so on. Whoever gets there stops in front of it and gets a new card. The order is fixed: 1st hurdle find the country, 2nd hurdle capital, 3rd hurdle find the country and so on.' +
      '<span class="rule-ic">' + IC_MAP + '<b>Magnifier:</b> find the country on the world map and tap its number.</span>' +
      '<span class="rule-ic">' + IC_CAP + '<b>Skyline:</b> type in the capital.</span>' +
      'In the <b>easy version</b> all hurdles are “find the country”. Right: move the remaining spaces. Wrong: stay in front of the hurdle and try again next round. If in doubt, the table decides.<br>' +
      'Variant <b>exploding hurdles</b> (start screen): whoever clears a hurdle first blows it up. Anyone still waiting in front of it this round moves on without a question; after that, everyone passes freely. Anyone who has already answered wrong at the hurdle only moves on next round.',
    'rules.7': 'The <b>finish</b> is space 30. You don’t have to land on it exactly. If several players get there in the same round, they win together.',
    'rules.8': 'The bar on the back of the card shows the value on a scale across all countries; the line marks Germany for comparison.',
    'rules.9': 'The cards lie in the middle of the board. Tap <b>World map</b> at the top to hide them for a moment.',
    'rules.note': 'Test version: 196 countries (all UN member states plus Kosovo, Taiwan and Palestine), each with a number on the map, 12 categories. On the start screen you choose the 156 better-known countries (3 million people or more, in Europe or with at least 2 million tourists a year) or all 196.',
    'rules.ok': 'Got it',
    'room.title': 'Online game', 'room.code': 'Room code',
    'room.help': 'Anyone still missing: <b>share the invitation</b> or read out the code. You can join via <b id="roomUrl"></b> or with the code on the start screen.',
    'room.which': 'Which piece do you play?',
    'room.fine': 'Tap your piece and enter your name. If you share a device, choose several pieces. Anyone may tap for a piece without a device.',
    'room.share': 'Share invitation',
    'net.banner': 'Connection lost – reconnecting …'
  };

  /* ---------- Portugiesisch (Brasilien) ---------- */
  D.pt = {
    'top.round': 'Rodada {n}', 'top.new': 'Novo jogo', 'top.leave': 'Sair', 'top.map': 'Mapa-múndi', 'top.cards': 'Mostrar cartas', 'top.room': 'Sala',
    'color.0': 'Vermelho', 'color.1': 'Azul', 'color.2': 'Verde', 'color.3': 'Amarelo', 'color.4': 'Roxo',
    'cpu.easy': 'fácil', 'cpu.medium': 'médio', 'cpu.hard': 'difícil', 'cpu.name': 'CPU {color}',
    'hurdle.map': 'Encontrar o país', 'hurdle.capital': 'Capital',
    'num.mio': 'mi', 'num.mrd': 'bi', 'and': 'e', 'or': 'ou',
    'take': 'Continuar jogando por {name}',
    'cards.five': 'Com 5 jogadores, sempre 5 cartas.', 'cards.4': 'Posições 1 a 4, rodadas mais curtas.', 'cards.5': 'Posições 1 a 5.',
    'setup.human': 'Humano', 'setup.nameHuman': 'Nome do jogador {n} ({color})', 'setup.nameCpu': 'Nome do computador {n} ({color})',
    'setup.cpuLevel': 'Nível do computador {color}', 'setup.remove': 'Remover {name}',
    'setup.count': function (p) { return p.n + ' ' + plural(p.n, 'jogador', 'jogadores') + (p.c ? ', ' + p.c + ' ' + plural(p.c, 'deles é computador', 'deles são computadores') : '') + (p.full ? ' · lotado' : ''); },
    'cat.hard': 'difícil', 'cats.count': '{n} de {all} escolhidas', 'cats.all': 'Selecionar todas', 'cats.none': 'Desmarcar todas',
    'hm.0': 'Normal', 'hm.1': 'Fácil', 'hm.2': 'Explodir', 'hm.aria': 'Modo dos obstáculos',
    'hm.note2': 'Todos os obstáculos: {map}encontrar o país. Quem passar primeiro explode o obstáculo – quem estiver esperando no mesmo obstáculo segue livre.',
    'hm.note1': 'Todos os obstáculos: {map}encontrar o país no mapa.',
    'hm.note0': 'Alternando: {map}encontrar o país e {capital}capital.',
    'scope.main': '{n} países', 'scope.all': 'Todos os {n}',
    'scope.mainNote': 'Os países mais conhecidos: a partir de 3 milhões de habitantes, na Europa ou muito visitados.',
    'scope.allNote': 'Inclusive pequenos países insulares e microestados.', 'pool': '{n} países',
    'rejoin': 'Voltar à sala {code}', 'resume': 'Continuar (rodada {n})',
    'rank1': 'Posição 1 = {x}',
    'tag.you': 'você', 'tag.youTitle': 'Você joga com este peão', 'tag.cpu': 'Computador, {lv}', 'now.turn': 'na vez', 'now.hurdle': 'no obstáculo',
    'tag.start': 'Começa', 'tag.startTitle': 'Começa esta rodada', 'pl.goal': 'Chegada', 'pl.field': 'Casa',
    'card.guess': '{name} aposta na posição {rank}', 'card.actual': 'na verdade posição {rank}, {value}',
    'board.start': 'Início', 'board.goal': 'Fim', 'board.hurdle': 'Obstáculo entre as casas {a} e {b}: {type}',
    'board.aria': 'Tabuleiro com {n} casas e {h} obstáculos, no meio o mapa-múndi',
    'wheel.aria': 'Roleta de categorias. Nesta rodada: {cat}.',
    'say.win': '{names} vence!', 'say.wins': '{names} vencem!', 'say.hurdle': '{name} está diante de um obstáculo: {type}.', 'say.allMoved': 'Todos os peões andaram.',
    'tray.moving': '{name} está andando …', 'tray.movingAll': 'Os peões estão andando …', 'tray.movingHint': 'Na ordem desta rodada.',
    'tray.flipping': 'Virando as cartas …', 'tray.flippingHint': 'Do menor para o maior valor.',
    'res.2': 'Na mosca', 'res.1': 'Quase', 'res.0': 'Errou',
    'res.aria': '{name}: {country}, palpite {rank}, certo {actual}, {word}', 'res.ref': '= {country} ({value})', 'res.roundAria': 'Resultado da rodada {n}',
    'btn.move': 'Andar com os peões', 'btn.continue': 'Continuar', 'btn.reveal': 'Virar as cartas', 'btn.leaveRoom': 'Sair da sala', 'btn.newGame': 'Novo jogo',
    'btn.rematch': 'Revanche', 'btn.ask': 'Mostrar pergunta', 'btn.nextRound': 'Próxima rodada',
    'undo': 'Desfazer palpite de {name}',
    'tray.allGuessed': 'Todos deram seu palpite', 'tray.sortHint': 'As cartas são viradas e ordenadas por: {cat}.',
    'hint.rank': '<b>{country}</b>: qual posição?', 'hint.pick': 'Toque em um país livre.',
    'hint.cpuSel': 'O computador está apostando em: <b>{country}</b> …', 'hint.cpuThink': 'O computador está pensando …',
    'hint.otherSel': 'Pensando em: <b>{country}</b> …', 'hint.otherPick': 'Escolhendo um país …',
    'hint.noDevice': '{name} ainda não tem aparelho, você pode palpitar por {name}.', 'hint.away': '{name} está desconectado no momento.',
    'head.you': 'Sua vez, {name}!', 'head.turn': 'Vez de {name}',
    'rank.aria': 'Posição {n}', 'rank.group': 'Escolher posição', 'rank.high': '1 = maior', 'rank.low': '{n} = menor',
    'board.result': 'Resultado da rodada {n}', 'board.resultHint': 'Os peões já vão andar.',
    'win.one': '{names} vence!', 'win.many': '{names} vencem juntos!', 'win.hint': 'Chegada alcançada na rodada {n}.',
    'hurdle.whatMap': 'Onde fica o país no mapa?', 'hurdle.whatCap': 'Qual é a capital?',
    'hurdle.head': '{name}: obstáculo {icon}{type}',
    'hurdle.hint': function (p) { return p.what + ' Certo: mais ' + p.n + ' ' + plural(p.n, 'casa', 'casas') + '. Errado: fica na frente do obstáculo.'; },
    'hurdle.after': ' Depois: {names}.',
    'moved.title': 'Todos os peões andaram', 'moved.hint': 'Na frente: {names} na casa {lead}. A chegada é a casa {goal}.',
    'say.qMap': '{name}: qual é o número no mapa? País: {country}.', 'say.qCap': '{name}: qual é a capital? País: {country}.',
    'q.answering': '{name} está respondendo …', 'q.kicker': '{name} · obstáculo entre as casas {a} e {b} · {type}',
    'q.mapPre': 'Encontre no mapa:', 'q.mapPost': '', 'q.capPre': 'Qual é a capital?', 'q.capPost': '',
    'q.capLabel': 'Capital', 'q.typing': '{name} está digitando …', 'q.capPh': 'Digite a capital', 'q.skip': 'Não sei', 'q.submit': 'Responder',
    'q.number': 'Número', 'q.numberN': 'número {n}',
    'q.mapHint': 'Toque no número ou digite. Os pontinhos viram números quando você amplia (afaste dois dedos).',
    'q.answer': 'Resposta: “{a}”. ', 'q.solCap': 'Resposta certa: <b>{x}</b>.', 'q.solMap': 'Resposta certa: número <b>{n}</b>.',
    'q.overrideSure': 'Sim, contar como certo', 'q.override': 'A mesa decide: estava certo?',
    'q.overruled': 'A mesa contou como certo.', 'q.right': 'Certo!', 'q.jumps': '{name} pula o obstáculo',
    'q.blast': ' e o explode! O obstáculo sumiu para todos.',
    'q.free': function (p) { return ' ' + p.names + ' ' + (p.n > 1 ? 'seguem' : 'segue') + ' sem pergunta.'; },
    'q.wrong': 'Que pena, errado.', 'q.stays': '{name} fica na frente do obstáculo.',
    'zoom.in': 'Ampliar', 'zoom.out': 'Reduzir', 'zoom.world': 'Mundo',
    'say.right': 'Certo!', 'say.wrongCap': 'Que pena, errado. A resposta certa é {x}.', 'say.wrongMap': 'Que pena, errado. A resposta certa é o número {n}.',
    'say.confirm': 'Contar mesmo como certo? Toque de novo para confirmar.', 'say.overruled': 'Contado como certo.',
    'say.zoomed': 'Ampliado. Agora toque no número.', 'say.picked': 'Número {n} escolhido.',
    'say.round': 'Rodada {n}: {cat}. Vez de {name}.', 'say.turn': 'Vez de {name}.', 'say.allGuessed': 'Todos deram seu palpite.',
    'say.cardPicked': '{country} escolhido. Escolha a posição de 1 a {n}.', 'say.placed': '{who}: {country} na posição {rank}.',
    'say.undone': 'Palpite desfeito. Vez de {name}.', 'say.revealed': 'Cartas viradas. {list}.', 'say.plus': '{name} mais {n}',
    'say.peekOn': 'Cartas escondidas.', 'say.peekOff': 'Cartas visíveis de novo.', 'say.minCat': 'Pelo menos uma categoria continua escolhida.',
    'say.yourTurn': 'Sua vez.', 'title.turn': '● Sua vez – Globalmaximo',
    'toast.needHuman': 'Pelo menos um humano precisa jogar.',
    'step.reveal': 'cartas viradas', 'step.rematch': 'revanche iniciada', 'step.next': 'próxima rodada', 'step.move': 'peões andando',
    'step.ask': 'pergunta mostrada', 'step.close': 'pergunta fechada', 'step.overrule': 'contado como certo',
    'online.gone': 'A sala não existe mais.', 'online.bad': 'Este aparelho não entende o estado do jogo. Por favor, recarregue a página.',
    'online.someone': 'Um jogador', 'online.sending': 'Um momento, ainda enviando …',
    'online.noConnDot': 'Sem conexão. Espere até o ponto ficar verde de novo.', 'online.retry': 'Sem conexão. Tente de novo daqui a pouco.',
    'online.creating': 'Abrindo a sala …', 'online.createFail': 'Não foi possível abrir o jogo online. O aparelho está conectado à internet?',
    'online.codeBad': 'O código tem 4 caracteres, por exemplo K7MX.', 'online.connecting': 'Conectando à sala {code} …',
    'online.noRoom': 'A sala {code} não existe (mais). O código está certo?', 'online.noConn': 'Sem conexão com o jogo online. Tente de novo mais tarde.',
    'online.back': 'Conectado de novo.', 'online.lost': 'Conexão com a sala perdida. Entre de novo.',
    'seat.cpu': 'Computador · {lv}', 'seat.you': 'Você', 'seat.elsewhere': 'jogando em outro aparelho', 'seat.away': 'desconectado · assumir', 'seat.free': 'livre',
    'seat.name': 'Nome', 'seat.nameAria': 'Nome para {color}', 'room.done': 'Pronto', 'room.watch': 'Só assistir',
    'seat.confirm': '{name} está sendo jogado em outro aparelho agora. Assumir mesmo assim?',
    'share.text': 'Vamos jogar Globalmaximo? Toque no link: {link} (código da sala {code})', 'share.copied': 'Convite copiado.',
    'badge.offline': ' · offline', 'badge.aria': 'Sala {code}, {state}. Peões e convite.', 'badge.on': 'conectado', 'badge.off': 'sem conexão',
    'confirm.newTitle': 'Começar um novo jogo?', 'confirm.newText': 'O jogo atual termina e a pontuação se perde.', 'confirm.newBtn': 'Novo jogo',
    'confirm.leaveTitle': 'Sair da sala?', 'confirm.leaveText': 'O jogo continua para os outros. Com o código você pode voltar quando quiser.', 'confirm.leaveBtn': 'Sair',

    /* feste Texte der Seite (index.html) */
    'aria.lang': 'Idioma', 'aria.cats': 'Escolher categorias', 'aria.cards': 'Cartas por rodada', 'aria.scope': 'Países', 'aria.score': 'Placar',
    'aria.actions': 'Ações', 'aria.zoomIn': 'Ampliar o mapa-múndi', 'aria.zoomOut': 'Reduzir o mapa-múndi', 'aria.code': 'Código da sala', 'aria.pieces': 'Peões',
    'top.rules': 'Regras',
    'setup.who': 'Quem vai jogar?', 'setup.addHuman': 'Jogador', 'setup.addCpu': 'Computador',
    'setup.cpuTip': 'Computador: fácil (como uma criança), médio (como um adulto) ou difícil (para fãs de geografia).',
    'setup.cats': 'Com quais categorias vocês vão jogar?', 'setup.wheel': 'No tabuleiro, uma roleta com estas categorias gira uma casa a cada rodada.',
    'setup.cards': 'Cartas por rodada', 'setup.scope': 'Países', 'setup.hurdles': 'Obstáculos',
    'setup.start': 'Jogar neste aparelho', 'setup.online': 'Criar jogo online', 'setup.join': 'Entrar em jogo online',
    'join.text': 'Digite o <b>código da sala</b> do anfitrião:', 'join.go': 'Entrar', 'cancel': 'Cancelar',
    'rules.title': 'Como jogar',
    'rules.1': '<b>Cinco (ou quatro) países</b> são sorteados. A <b>roleta de categorias</b> no tabuleiro mostra o tema da rodada (por exemplo, população ou montanha mais alta); a cada rodada ela gira uma casa. O desafio é descobrir a ordem dos países: a <b>posição 1</b> tem o maior valor, a última posição, o menor.',
    'rules.2': '<b>Cada um na sua vez</b> escolhe um país ainda livre e coloca nele uma ficha com um número. Cada país só pode ser escolhido por um jogador, mas vários podem usar o mesmo número.',
    'rules.3': 'Depois do palpite do último jogador, as cartas são <b>viradas e ordenadas</b>.',
    'rules.4': '<b>Acertou em cheio:</b> 2 casas para a frente. <b>Errou por uma posição:</b> 1 casa. Senão, fica onde está.',
    'rules.5': 'A cada rodada, o próximo jogador começa.',
    'rules.6': '<b>Obstáculos</b> ficam entre as casas 2 e 3, 4 e 5 e assim por diante. Quem chega lá para na frente e recebe uma nova carta. A ordem é fixa: 1º obstáculo encontrar o país, 2º obstáculo capital, 3º obstáculo encontrar o país e assim por diante.' +
      '<span class="rule-ic">' + IC_MAP + '<b>Lupa:</b> encontrar o país no mapa-múndi e tocar no número dele.</span>' +
      '<span class="rule-ic">' + IC_CAP + '<b>Skyline:</b> digitar a capital.</span>' +
      'Na <b>versão fácil</b>, todos os obstáculos são “encontrar o país”. Acertou: anda as casas que faltam. Errou: fica na frente do obstáculo e tenta de novo na próxima rodada. Em caso de dúvida, a mesa decide.<br>' +
      'Variante <b>obstáculos explosivos</b> (tela inicial): quem passar primeiro por um obstáculo o explode. Quem ainda estiver esperando na frente dele nesta rodada segue sem pergunta; depois disso, todos passam livremente. Quem já errou nesse obstáculo só segue na próxima rodada.',
    'rules.7': 'A <b>chegada</b> é a casa 30. Não é preciso cair exatamente nela. Se vários chegarem na mesma rodada, vencem juntos.',
    'rules.8': 'A barra no verso da carta mostra o valor numa escala de todos os países; o traço marca a Alemanha para comparação.',
    'rules.9': 'As cartas ficam no meio do tabuleiro. Com <b>Mapa-múndi</b>, lá em cima, você as esconde por um momento.',
    'rules.note': 'Versão de teste: 196 países (todos os membros da ONU, mais Kosovo, Taiwan e Palestina), todos com um número no mapa, 12 categorias. Na tela inicial você escolhe os 156 países mais conhecidos (a partir de 3 milhões de habitantes, na Europa ou com pelo menos 2 milhões de turistas por ano) ou todos os 196.',
    'rules.ok': 'Entendi',
    'room.title': 'Jogo online', 'room.code': 'Código da sala',
    'room.help': 'Falta alguém? <b>Compartilhe o convite</b> ou diga o código. Dá para entrar por <b id="roomUrl"></b> ou com o código na tela inicial.',
    'room.which': 'Com qual peão você joga?',
    'room.fine': 'Toque no seu peão e digite seu nome. Se vocês dividem um aparelho, escolham vários peões. Por um peão sem aparelho, qualquer um pode jogar.',
    'room.share': 'Compartilhar convite',
    'net.banner': 'Conexão interrompida – reconectando …'
  };

  /* ---------- Kategorien: Name, Rang 1, Einheit ---------- */
  var CAT = {
    en: {
      einwohner: ['Population', 'most people', 'people'],
      flaeche: ['Area', 'largest area', 'km²'],
      dichte: ['Population density', 'most densely populated', 'people/km²'],
      bip_pro_kopf: ['GDP per capita', 'highest GDP per capita', 'US$'],
      co2: ['CO₂ per capita', 'most tonnes of CO₂ per person', 't CO₂'],
      aerzte: ['Doctors', 'most doctors per 1,000 people', 'per 1,000 people'],
      touristen: ['Tourists', 'most tourists', 'arrivals'],
      mobilfunk: ['Mobile contracts', 'most contracts per 100 people', 'per 100 people'],
      strassen: ['Paved roads', 'longest road network', 'km'],
      gefangene: ['Prisoners', 'most prisoners per 100,000 people', 'per 100,000 people'],
      geburtenrate: ['Birth rate', 'most children per woman', 'children per woman'],
      hoechster_punkt: ['Highest mountain', 'highest mountain', 'm']
    },
    pt: {
      einwohner: ['População', 'mais habitantes', 'habitantes'],
      flaeche: ['Área', 'maior área', 'km²'],
      dichte: ['Densidade populacional', 'maior densidade', 'hab./km²'],
      bip_pro_kopf: ['PIB per capita', 'maior PIB per capita', 'US$'],
      co2: ['CO₂ per capita', 'mais toneladas de CO₂ por pessoa', 't CO₂'],
      aerzte: ['Médicos', 'mais médicos por 1.000 habitantes', 'por 1.000 hab.'],
      touristen: ['Turistas', 'mais turistas', 'chegadas'],
      mobilfunk: ['Linhas de celular', 'mais linhas por 100 habitantes', 'por 100 hab.'],
      strassen: ['Estradas asfaltadas', 'maior malha rodoviária', 'km'],
      gefangene: ['Presos', 'mais presos por 100.000 habitantes', 'por 100.000 hab.'],
      geburtenrate: ['Natalidade', 'mais filhos por mulher', 'filhos por mulher'],
      hoechster_punkt: ['Montanha mais alta', 'montanha mais alta', 'm']
    }
  };

  var REGION = {
    en: { Europa: 'Europe', Afrika: 'Africa', Asien: 'Asia', Nordamerika: 'North America', Mittelamerika: 'Central America', Karibik: 'Caribbean', 'Südamerika': 'South America', Ozeanien: 'Oceania' },
    pt: { Europa: 'Europa', Afrika: 'África', Asien: 'Ásia', Nordamerika: 'América do Norte', Mittelamerika: 'América Central', Karibik: 'Caribe', 'Südamerika': 'América do Sul', Ozeanien: 'Oceania' }
  };

  /* ---------- Länder: [englischer Name, englische Hauptstadt(e), portugiesischer Name, portugiesische Hauptstadt(e)]
     Mehrere Hauptstädte mit „|“ (die erste ist die offizielle); alle zählen an der Hürde als richtig. ---------- */
  var COUNTRY = {
    AF: ['Afghanistan', 'Kabul', 'Afeganistão', 'Cabul'],
    AL: ['Albania', 'Tirana', 'Albânia', 'Tirana'],
    DZ: ['Algeria', 'Algiers', 'Argélia', 'Argel'],
    AD: ['Andorra', 'Andorra la Vella', 'Andorra', 'Andorra-a-Velha'],
    AO: ['Angola', 'Luanda', 'Angola', 'Luanda'],
    AG: ['Antigua and Barbuda', 'St. John\'s', 'Antígua e Barbuda', 'Saint John\'s'],
    AR: ['Argentina', 'Buenos Aires', 'Argentina', 'Buenos Aires'],
    AM: ['Armenia', 'Yerevan', 'Armênia', 'Erevan'],
    AZ: ['Azerbaijan', 'Baku', 'Azerbaijão', 'Baku'],
    AU: ['Australia', 'Canberra', 'Austrália', 'Camberra'],
    BS: ['Bahamas', 'Nassau', 'Bahamas', 'Nassau'],
    BH: ['Bahrain', 'Manama', 'Bahrein', 'Manama'],
    BD: ['Bangladesh', 'Dhaka', 'Bangladesh', 'Daca'],
    BB: ['Barbados', 'Bridgetown', 'Barbados', 'Bridgetown'],
    BY: ['Belarus', 'Minsk', 'Belarus', 'Minsk'],
    BE: ['Belgium', 'Brussels', 'Bélgica', 'Bruxelas'],
    BZ: ['Belize', 'Belmopan', 'Belize', 'Belmopan'],
    BJ: ['Benin', 'Porto-Novo|Cotonou', 'Benin', 'Porto Novo|Cotonou'],
    BT: ['Bhutan', 'Thimphu', 'Butão', 'Timbu'],
    BO: ['Bolivia', 'Sucre|La Paz', 'Bolívia', 'Sucre|La Paz'],
    BA: ['Bosnia and Herzegovina', 'Sarajevo', 'Bósnia e Herzegovina', 'Sarajevo'],
    BW: ['Botswana', 'Gaborone', 'Botsuana', 'Gaborone'],
    BR: ['Brazil', 'Brasília', 'Brasil', 'Brasília'],
    BN: ['Brunei', 'Bandar Seri Begawan', 'Brunei', 'Bandar Seri Begawan'],
    BG: ['Bulgaria', 'Sofia', 'Bulgária', 'Sófia'],
    BF: ['Burkina Faso', 'Ouagadougou', 'Burkina Faso', 'Uagadugu'],
    BI: ['Burundi', 'Gitega', 'Burundi', 'Gitega'],
    CL: ['Chile', 'Santiago', 'Chile', 'Santiago'],
    CN: ['China', 'Beijing', 'China', 'Pequim'],
    CR: ['Costa Rica', 'San José', 'Costa Rica', 'San José'],
    CD: ['DR Congo', 'Kinshasa', 'RD Congo', 'Kinshasa'],
    DE: ['Germany', 'Berlin', 'Alemanha', 'Berlim'],
    DM: ['Dominica', 'Roseau', 'Dominica', 'Roseau'],
    DO: ['Dominican Republic', 'Santo Domingo', 'República Dominicana', 'Santo Domingo'],
    DJ: ['Djibouti', 'Djibouti', 'Djibuti', 'Djibuti'],
    DK: ['Denmark', 'Copenhagen', 'Dinamarca', 'Copenhague'],
    EC: ['Ecuador', 'Quito', 'Equador', 'Quito'],
    SV: ['El Salvador', 'San Salvador', 'El Salvador', 'San Salvador'],
    CI: ['Ivory Coast', 'Yamoussoukro|Abidjan', 'Costa do Marfim', 'Yamoussoukro|Abidjan'],
    ER: ['Eritrea', 'Asmara', 'Eritreia', 'Asmara'],
    EE: ['Estonia', 'Tallinn', 'Estônia', 'Tallinn'],
    SZ: ['Eswatini', 'Mbabane|Lobamba', 'Essuatíni', 'Mbabane|Lobamba'],
    FJ: ['Fiji', 'Suva', 'Fiji', 'Suva'],
    FI: ['Finland', 'Helsinki', 'Finlândia', 'Helsinque'],
    FR: ['France', 'Paris', 'França', 'Paris'],
    GA: ['Gabon', 'Libreville', 'Gabão', 'Libreville'],
    GM: ['Gambia', 'Banjul', 'Gâmbia', 'Banjul'],
    GE: ['Georgia', 'Tbilisi', 'Geórgia', 'Tbilisi'],
    GH: ['Ghana', 'Accra', 'Gana', 'Acra'],
    GD: ['Grenada', 'St. George\'s', 'Granada', 'Saint George\'s'],
    GR: ['Greece', 'Athens', 'Grécia', 'Atenas'],
    GT: ['Guatemala', 'Guatemala City', 'Guatemala', 'Cidade da Guatemala'],
    GN: ['Guinea', 'Conakry', 'Guiné', 'Conacri'],
    GW: ['Guinea-Bissau', 'Bissau', 'Guiné-Bissau', 'Bissau'],
    GY: ['Guyana', 'Georgetown', 'Guiana', 'Georgetown'],
    HT: ['Haiti', 'Port-au-Prince', 'Haiti', 'Porto Príncipe'],
    HN: ['Honduras', 'Tegucigalpa', 'Honduras', 'Tegucigalpa'],
    IN: ['India', 'New Delhi', 'Índia', 'Nova Délhi'],
    ID: ['Indonesia', 'Jakarta', 'Indonésia', 'Jacarta'],
    IQ: ['Iraq', 'Baghdad', 'Iraque', 'Bagdá'],
    IR: ['Iran', 'Tehran', 'Irã', 'Teerã'],
    IE: ['Ireland', 'Dublin', 'Irlanda', 'Dublin'],
    IS: ['Iceland', 'Reykjavík', 'Islândia', 'Reykjavík'],
    IL: ['Israel', 'Jerusalem', 'Israel', 'Jerusalém'],
    IT: ['Italy', 'Rome', 'Itália', 'Roma'],
    JM: ['Jamaica', 'Kingston', 'Jamaica', 'Kingston'],
    JP: ['Japan', 'Tokyo', 'Japão', 'Tóquio'],
    YE: ['Yemen', 'Sanaa', 'Iêmen', 'Saná'],
    JO: ['Jordan', 'Amman', 'Jordânia', 'Amã'],
    KH: ['Cambodia', 'Phnom Penh', 'Camboja', 'Phnom Penh'],
    CM: ['Cameroon', 'Yaoundé', 'Camarões', 'Iaundé'],
    CA: ['Canada', 'Ottawa', 'Canadá', 'Ottawa'],
    CV: ['Cape Verde', 'Praia', 'Cabo Verde', 'Praia'],
    KZ: ['Kazakhstan', 'Astana', 'Cazaquistão', 'Astana'],
    QA: ['Qatar', 'Doha', 'Catar', 'Doha'],
    KE: ['Kenya', 'Nairobi', 'Quênia', 'Nairóbi'],
    KG: ['Kyrgyzstan', 'Bishkek', 'Quirguistão', 'Bishkek'],
    KI: ['Kiribati', 'Tarawa', 'Kiribati', 'Tarawa'],
    CO: ['Colombia', 'Bogotá', 'Colômbia', 'Bogotá'],
    KM: ['Comoros', 'Moroni', 'Comores', 'Moroni'],
    XK: ['Kosovo', 'Pristina', 'Kosovo', 'Pristina'],
    HR: ['Croatia', 'Zagreb', 'Croácia', 'Zagreb'],
    CU: ['Cuba', 'Havana', 'Cuba', 'Havana'],
    KW: ['Kuwait', 'Kuwait City', 'Kuwait', 'Cidade do Kuwait'],
    LA: ['Laos', 'Vientiane', 'Laos', 'Vientiane'],
    LS: ['Lesotho', 'Maseru', 'Lesoto', 'Maseru'],
    LV: ['Latvia', 'Riga', 'Letônia', 'Riga'],
    LB: ['Lebanon', 'Beirut', 'Líbano', 'Beirute'],
    LR: ['Liberia', 'Monrovia', 'Libéria', 'Monróvia'],
    LY: ['Libya', 'Tripoli', 'Líbia', 'Trípoli'],
    LI: ['Liechtenstein', 'Vaduz', 'Liechtenstein', 'Vaduz'],
    LT: ['Lithuania', 'Vilnius', 'Lituânia', 'Vilnius'],
    LU: ['Luxembourg', 'Luxembourg', 'Luxemburgo', 'Luxemburgo'],
    MG: ['Madagascar', 'Antananarivo', 'Madagascar', 'Antananarivo'],
    MW: ['Malawi', 'Lilongwe', 'Malawi', 'Lilongwe'],
    MY: ['Malaysia', 'Kuala Lumpur|Putrajaya', 'Malásia', 'Kuala Lumpur|Putrajaya'],
    MV: ['Maldives', 'Malé', 'Maldivas', 'Malé'],
    ML: ['Mali', 'Bamako', 'Mali', 'Bamako'],
    MT: ['Malta', 'Valletta', 'Malta', 'Valeta'],
    MA: ['Morocco', 'Rabat', 'Marrocos', 'Rabat'],
    MH: ['Marshall Islands', 'Majuro', 'Ilhas Marshall', 'Majuro'],
    MR: ['Mauritania', 'Nouakchott', 'Mauritânia', 'Nouakchott'],
    MU: ['Mauritius', 'Port Louis', 'Maurício', 'Port Louis'],
    MX: ['Mexico', 'Mexico City', 'México', 'Cidade do México'],
    FM: ['Micronesia', 'Palikir', 'Micronésia', 'Palikir'],
    MD: ['Moldova', 'Chișinău', 'Moldávia', 'Chișinău'],
    MC: ['Monaco', 'Monaco', 'Mônaco', 'Mônaco'],
    MN: ['Mongolia', 'Ulaanbaatar', 'Mongólia', 'Ulan Bator'],
    ME: ['Montenegro', 'Podgorica', 'Montenegro', 'Podgorica'],
    MZ: ['Mozambique', 'Maputo', 'Moçambique', 'Maputo'],
    MM: ['Myanmar', 'Naypyidaw', 'Mianmar', 'Naypyidaw'],
    NA: ['Namibia', 'Windhoek', 'Namíbia', 'Windhoek'],
    NR: ['Nauru', 'Yaren', 'Nauru', 'Yaren'],
    NP: ['Nepal', 'Kathmandu', 'Nepal', 'Katmandu'],
    NZ: ['New Zealand', 'Wellington', 'Nova Zelândia', 'Wellington'],
    NI: ['Nicaragua', 'Managua', 'Nicarágua', 'Manágua'],
    NL: ['Netherlands', 'Amsterdam', 'Países Baixos', 'Amsterdã'],
    NE: ['Niger', 'Niamey', 'Níger', 'Niamey'],
    NG: ['Nigeria', 'Abuja', 'Nigéria', 'Abuja'],
    KP: ['North Korea', 'Pyongyang', 'Coreia do Norte', 'Pyongyang'],
    MK: ['North Macedonia', 'Skopje', 'Macedônia do Norte', 'Escópia'],
    NO: ['Norway', 'Oslo', 'Noruega', 'Oslo'],
    OM: ['Oman', 'Muscat', 'Omã', 'Mascate'],
    TL: ['East Timor', 'Dili', 'Timor-Leste', 'Díli'],
    PK: ['Pakistan', 'Islamabad', 'Paquistão', 'Islamabad'],
    PW: ['Palau', 'Ngerulmud', 'Palau', 'Ngerulmud'],
    PS: ['Palestine', 'East Jerusalem|Ramallah', 'Palestina', 'Jerusalém Oriental|Ramallah'],
    PA: ['Panama', 'Panama City', 'Panamá', 'Cidade do Panamá'],
    PG: ['Papua New Guinea', 'Port Moresby', 'Papua-Nova Guiné', 'Port Moresby'],
    PY: ['Paraguay', 'Asunción', 'Paraguai', 'Assunção'],
    PE: ['Peru', 'Lima', 'Peru', 'Lima'],
    PH: ['Philippines', 'Manila', 'Filipinas', 'Manila'],
    PL: ['Poland', 'Warsaw', 'Polônia', 'Varsóvia'],
    PT: ['Portugal', 'Lisbon', 'Portugal', 'Lisboa'],
    CG: ['Republic of the Congo', 'Brazzaville', 'República do Congo', 'Brazzaville'],
    RW: ['Rwanda', 'Kigali', 'Ruanda', 'Kigali'],
    RO: ['Romania', 'Bucharest', 'Romênia', 'Bucareste'],
    RU: ['Russia', 'Moscow', 'Rússia', 'Moscou'],
    SB: ['Solomon Islands', 'Honiara', 'Ilhas Salomão', 'Honiara'],
    ZM: ['Zambia', 'Lusaka', 'Zâmbia', 'Lusaka'],
    WS: ['Samoa', 'Apia', 'Samoa', 'Apia'],
    SM: ['San Marino', 'San Marino', 'San Marino', 'San Marino'],
    SA: ['Saudi Arabia', 'Riyadh', 'Arábia Saudita', 'Riad'],
    SE: ['Sweden', 'Stockholm', 'Suécia', 'Estocolmo'],
    CH: ['Switzerland', 'Bern', 'Suíça', 'Berna'],
    SN: ['Senegal', 'Dakar', 'Senegal', 'Dakar'],
    RS: ['Serbia', 'Belgrade', 'Sérvia', 'Belgrado'],
    SC: ['Seychelles', 'Victoria', 'Seicheles', 'Vitória'],
    SL: ['Sierra Leone', 'Freetown', 'Serra Leoa', 'Freetown'],
    ZW: ['Zimbabwe', 'Harare', 'Zimbábue', 'Harare'],
    SG: ['Singapore', 'Singapore', 'Singapura', 'Singapura'],
    SK: ['Slovakia', 'Bratislava', 'Eslováquia', 'Bratislava'],
    SI: ['Slovenia', 'Ljubljana', 'Eslovênia', 'Liubliana'],
    SO: ['Somalia', 'Mogadishu', 'Somália', 'Mogadíscio'],
    ES: ['Spain', 'Madrid', 'Espanha', 'Madri'],
    LK: ['Sri Lanka', 'Sri Jayawardenepura Kotte|Colombo', 'Sri Lanka', 'Sri Jayawardenepura Kotte|Colombo'],
    KN: ['Saint Kitts and Nevis', 'Basseterre', 'São Cristóvão e Névis', 'Basseterre'],
    LC: ['Saint Lucia', 'Castries', 'Santa Lúcia', 'Castries'],
    VC: ['Saint Vincent and the Grenadines', 'Kingstown', 'São Vicente e Granadinas', 'Kingstown'],
    SD: ['Sudan', 'Khartoum', 'Sudão', 'Cartum'],
    SR: ['Suriname', 'Paramaribo', 'Suriname', 'Paramaribo'],
    SY: ['Syria', 'Damascus', 'Síria', 'Damasco'],
    ST: ['São Tomé and Príncipe', 'São Tomé', 'São Tomé e Príncipe', 'São Tomé'],
    ZA: ['South Africa', 'Pretoria|Cape Town|Bloemfontein', 'África do Sul', 'Pretória|Cidade do Cabo|Bloemfontein'],
    KR: ['South Korea', 'Seoul', 'Coreia do Sul', 'Seul'],
    SS: ['South Sudan', 'Juba', 'Sudão do Sul', 'Juba'],
    TJ: ['Tajikistan', 'Dushanbe', 'Tajiquistão', 'Duchambe'],
    TW: ['Taiwan', 'Taipei', 'Taiwan', 'Taipé'],
    TZ: ['Tanzania', 'Dodoma|Dar es Salaam', 'Tanzânia', 'Dodoma|Dar es Salaam'],
    TH: ['Thailand', 'Bangkok', 'Tailândia', 'Bangkok'],
    TG: ['Togo', 'Lomé', 'Togo', 'Lomé'],
    TO: ['Tonga', 'Nukuʻalofa', 'Tonga', 'Nukualofa'],
    TT: ['Trinidad and Tobago', 'Port of Spain', 'Trinidad e Tobago', 'Porto de Espanha'],
    TD: ['Chad', 'N\'Djamena', 'Chade', 'N\'Djamena'],
    CZ: ['Czechia', 'Prague', 'Tchéquia', 'Praga'],
    TN: ['Tunisia', 'Tunis', 'Tunísia', 'Túnis'],
    TM: ['Turkmenistan', 'Ashgabat', 'Turcomenistão', 'Asgabate'],
    TV: ['Tuvalu', 'Funafuti', 'Tuvalu', 'Funafuti'],
    TR: ['Turkey', 'Ankara', 'Turquia', 'Ancara'],
    UG: ['Uganda', 'Kampala', 'Uganda', 'Kampala'],
    UA: ['Ukraine', 'Kyiv', 'Ucrânia', 'Kiev'],
    HU: ['Hungary', 'Budapest', 'Hungria', 'Budapeste'],
    UY: ['Uruguay', 'Montevideo', 'Uruguai', 'Montevidéu'],
    UZ: ['Uzbekistan', 'Tashkent', 'Uzbequistão', 'Tashkent'],
    VU: ['Vanuatu', 'Port Vila', 'Vanuatu', 'Porto Vila'],
    VE: ['Venezuela', 'Caracas', 'Venezuela', 'Caracas'],
    AE: ['United Arab Emirates', 'Abu Dhabi', 'Emirados Árabes Unidos', 'Abu Dhabi'],
    US: ['United States', 'Washington, D.C.', 'Estados Unidos', 'Washington, D.C.'],
    GB: ['United Kingdom', 'London', 'Reino Unido', 'Londres'],
    VN: ['Vietnam', 'Hanoi', 'Vietnã', 'Hanói'],
    CF: ['Central African Republic', 'Bangui', 'República Centro-Africana', 'Bangui'],
    CY: ['Cyprus', 'Nicosia', 'Chipre', 'Nicósia'],
    EG: ['Egypt', 'Cairo', 'Egito', 'Cairo'],
    GQ: ['Equatorial Guinea', 'Malabo|Ciudad de la Paz', 'Guiné Equatorial', 'Malabo|Ciudad de la Paz'],
    ET: ['Ethiopia', 'Addis Ababa', 'Etiópia', 'Adis Abeba'],
    AT: ['Austria', 'Vienna', 'Áustria', 'Viena']
  };
  // weitere gebräuchliche Namen, die an der Hürde zählen (z. B. „Holanda“, „Czech Republic“)
  var EXTRA_CAP = { NL: ['Den Haag', 'The Hague', 'Haia'], UA: ['Kiew', 'Kyiv', 'Kiev'], KI: ['South Tarawa'], MD: ['Chisinau', 'Quixinau'] };
  var EXTRA_NAME = { NL: ['Holland', 'Holanda'], CZ: ['Czech Republic', 'República Tcheca'], TL: ['Timor-Leste'], CI: ['Côte d\'Ivoire'], BY: ['Bielorrússia'], MM: ['Burma', 'Birmânia'] };

  var col = { en: 0, pt: 2 };
  var split = function (s) { return String(s || '').split('|').filter(Boolean); };

  /* Englische und portugiesische Hauptstädte und Namen als weitere richtige Antworten eintragen */
  function extendData(data) {
    if (!data || data.__i18n) return;
    data.__i18n = true;
    data.countries.forEach(function (c) {
      var row = COUNTRY[c.iso];
      var caps = [c.capital].concat(c.capitalAlt || []);
      var names = [];
      if (row) {
        caps = caps.concat(split(row[1]), split(row[3]));
        names = names.concat([row[0], row[2]]);
      }
      caps = caps.concat(EXTRA_CAP[c.iso] || []);
      names = names.concat(EXTRA_NAME[c.iso] || []);
      c.capitalAlt = caps.filter(function (x, i) { return x && x !== c.capital && caps.indexOf(x) === i; });
      c.nameAlt = names.filter(function (x, i) { return x && x !== c.name && names.indexOf(x) === i; });
    });
  }

  /* ---------- Technik ---------- */
  var lang = 'de';
  try { lang = localStorage.getItem(KEY) || ''; } catch (e) { lang = ''; }
  if (LANGS.indexOf(lang) < 0) {
    lang = 'de';
    var nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'de']);
    for (var i = 0; i < nav.length; i++) {
      var p = String(nav[i]).slice(0, 2).toLowerCase();
      if (LANGS.indexOf(p) >= 0) { lang = p; break; }
    }
  }

  function fmt(s, params) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return params && params[k] != null ? params[k] : m; });
  }
  /* t('schlüssel', {param}): aktuelle Sprache, sonst Deutsch, sonst der Schlüssel */
  function t(key, params) {
    var v = (D[lang] && D[lang][key]);
    if (v == null) v = D.de[key];
    if (v == null) return key;
    return typeof v === 'function' ? v(params || {}) : fmt(v, params);
  }
  function list(items) {
    if (items.length < 2) return items[0] || '';
    try { return new Intl.ListFormat(LOCALE[lang], { style: 'long', type: 'conjunction' }).format(items); } catch (e) { return items.slice(0, -1).join(', ') + ' ' + t('and') + ' ' + items[items.length - 1]; }
  }

  /* Länder, Hauptstädte, Regionen, Kategorien in der gewählten Sprache */
  function country(c) {
    var row = lang !== 'de' && COUNTRY[c.iso];
    return row ? row[col[lang]] : c.name;
  }
  function capitals(c) {
    var row = lang !== 'de' && COUNTRY[c.iso];
    if (row) return split(row[col[lang] + 1]);
    return [c.capital].concat(c.capitalAltDe || []);
  }
  function region(r) { return (lang !== 'de' && REGION[lang][r]) || r; }
  function catPart(c, k) {
    var row = lang !== 'de' && CAT[lang][c.id];
    return row ? row[k] : [c.name, c.rankOne, c.unit][k];
  }
  var catName = function (c) { return catPart(c, 0); };
  var catRankOne = function (c) { return catPart(c, 1); };
  var catUnit = function (c) { return catPart(c, 2); };

  /* Vorgegebene Spielernamen (Farben, „CPU Rot“) in jeder Sprache erkennen und in der gewählten zeigen */
  function displayName(name, color) {
    for (var k = 0; k < LANGS.length; k++) {
      var cn = D[LANGS[k]]['color.' + color];
      if (name === cn) return t('color.' + color);
      if (name === 'CPU ' + cn) return t('cpu.name', { color: t('color.' + color) });
    }
    return name;
  }

  /* Feste Texte der Seite: Original (deutsch) merken, für pt/en ersetzen */
  function has2(key) { return !!(D[lang] && D[lang][key] != null); }
  function applyStatic() {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    document.querySelectorAll('[data-i18n],[data-i18n-html],[data-i18n-attr]').forEach(function (el) {
      var o = el.__de || (el.__de = { attrs: {} });
      var k = el.getAttribute('data-i18n'), h = el.getAttribute('data-i18n-html'), a = el.getAttribute('data-i18n-attr');
      if (k) { if (o.text == null) o.text = el.textContent; el.textContent = lang === 'de' || !has2(k) ? o.text : D[lang][k]; }
      if (h) { if (o.html == null) o.html = el.innerHTML; el.innerHTML = lang === 'de' || !has2(h) ? o.html : D[lang][h]; }
      if (a) a.split(';').forEach(function (pair) {
        var ix = pair.indexOf(':'), name = pair.slice(0, ix), key = pair.slice(ix + 1);
        if (!(name in o.attrs)) o.attrs[name] = el.getAttribute(name);
        el.setAttribute(name, lang === 'de' || !has2(key) ? o.attrs[name] : D[lang][key]);
      });
    });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); });
  }

  function set(l) {
    if (LANGS.indexOf(l) < 0 || l === lang) return false;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* privat */ }
    return true;
  }

  // Deutsche Hauptstädte für die Anzeige merken, bevor die anderen Sprachen dazukommen
  var DATA = root.GLOBALMAXIMO_DATA;
  if (DATA && !DATA.__i18n) DATA.countries.forEach(function (c) { c.capitalAltDe = (c.capitalAlt || []).slice(); });
  extendData(DATA);

  root.GMI18n = {
    LANGS: LANGS, t: t, list: list, fmt: fmt, applyStatic: applyStatic, set: set, extendData: extendData,
    country: country, capitals: capitals, region: region, catName: catName, catRankOne: catRankOne, catUnit: catUnit, displayName: displayName,
    get lang() { return lang; }, get locale() { return LOCALE[lang]; }, get htmlLang() { return lang === 'pt' ? 'pt-BR' : lang; }
  };
})(window);
