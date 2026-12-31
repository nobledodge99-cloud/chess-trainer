const $ = id => document.getElementById(id);
const STARTERS = [
  { name: 'Italian Game (White)', color: 'w', pgn: '1. e4 e5 2. Nf3 {Develops and attacks e5.} Nc6 3. Bc4 {Aims at f7.} Bc5 (3... Nf6 4. d3 {The quiet, solid setup.} Bc5 5. c3) 4. c3 {Prepares d4.} Nf6 5. d3 d6 6. O-O O-O' },
  { name: "Queen's Gambit (White)", color: 'w', pgn: '1. d4 d5 2. c4 {Offers a wing pawn for central control.} e6 (2... dxc4 3. e3 b5 4. a4 c6 5. axb5 cxb5 6. Qf3 {Wins material.}) (2... c6 3. Nf3 Nf6 4. Nc3) 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3' },
  { name: "King's Gambit (White)", color: 'w', pgn: '1. e4 e5 2. f4 {Gives a pawn to open the f-file.} exf4 (2... Bc5 3. Nf3 {Stops ...Qh4+.} d6) 3. Nf3 g5 4. h4 g4 5. Ne5' },
  { name: 'Sicilian Najdorf (Black)', color: 'b', pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 {The Najdorf move, controlling b5.} 6. Be3 (6. Bg5 e6 7. f4 Be7) e5 7. Nb3 Be6' },
  { name: 'Stafford Gambit (Black)', color: 'b', pgn: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 {The gambit: a pawn for fast development. Objectively dubious, but full of traps.} 4. Nxc6 dxc6 5. d3 (5. Nc3 Bc5 6. Bc4 Ng4 7. O-O Qh4 8. h3 h5) Bc5 6. Bg5 (6. Be2 h5 7. c3 Ng4) Nxe4 {The trap.} 7. Bxd8 (7. dxe4 Bxf2+ 8. Kxf2 Qxd1 {Black wins the queen.}) Bxf2+ 8. Ke2 Bg4#' },
  { name: "Scholar's Mate (White)", color: 'w', pgn: '1. e4 e5 2. Bc4 Nc6 (2... Bc5 3. Qh5 Qe7 4. Nf3) 3. Qh5 {Threatens Qxf7 mate.} Nf6 (3... g6 4. Qf3 {Threatens f7 again.} Nf6 5. Ne2) 4. Qxf7# {Only works if Black misses the threat.}' },
  { name: 'Traxler Counterattack (Black)', color: 'b', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 Bc5 {The Traxler: ignore the threat on f7 and counterattack f2.} 5. Nxf7 (5. Bxf7+ Ke7 6. Bb3 Rf8) Bxf2+ 6. Kxf2 (6. Kf1 Qe7 7. Nxh8 d5 8. exd5 Nd4) Nxe4+ 7. Kg1 (7. Ke3 Qh4) Qh4 8. g3 Nxg3 9. hxg3 Qxg3+ 10. Kf1 Rf8' },
  { name: 'Caro-Kann Defense (Black)', color: 'b', pgn: '1. e4 c6 {Supports ...d5 without blocking the light-squared bishop.} 2. d4 d5 3. Nc3 (3. e5 Bf5 4. Nf3 e6 5. Be2 c5) (3. exd5 cxd5 4. Bd3 Nc6 5. c3 Nf6) dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6' }
];
const KEY = 'openingTrainer.v1';
const GLYPH = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
let openings, tree, mode = 'learn', chess = new Chess(), node, path = [], sel = null, flipped = false;
let misses = 0, hint = null, last = null, timer = null, engine = null, busy = false, stale = 0;
let mark = null, wrong = null;
const seen = new Map(); // how often each reply was played, so side lines get a turn

function load() {
  try { openings = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!Array.isArray(openings) || !openings.length) openings = STARTERS.map(o => ({ ...o }));
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(openings)); }
  catch (e) { say('This browser would not save. Use Download backup.'); }
}
const say = t => $('msg').textContent = t;
const current = () => openings[$('opening').value];
const mySide = () => mode === 'play' ? $('side').value : current().color;
const myTurn = () => chess.turn() === mySide();

function fillList(i = 0) {
  $('opening').replaceChildren(...openings.map((o, n) => new Option(o.name, n)));
  $('opening').value = i;
}
function stopThinking() {
  clearTimeout(timer);
  if (wrong) { chess.undo(); last = wrong.last; wrong = mark = null; }
  if (busy && engine) { stale++; engine.postMessage('stop'); }
  busy = false;
}
function reset() {
  stopThinking();
  tree = parsePGN(current().pgn);
  node = tree; path = []; chess = new Chess(tree.fen);
  sel = hint = last = mark = null; misses = 0;
  flipped = mySide() === 'b';
  update();
}
function setMode(m) {
  mode = m;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
}
function apply(m) {
  const done = chess.move(m);
  if (!done) return null;
  last = done; sel = hint = null;
  return done;
}
function follow(child) {
  path.push(node); node = child; misses = 0;
  apply(child.san);
}
function update() {
  draw();
  const h = chess.history();
  const start = +tree.fen.split(' ')[5], blackFirst = tree.fen.split(' ')[1] === 'b' ? 1 : 0;
  $('moves').textContent = h.map((s, i) => {
    const ply = i + blackFirst;
    return (ply % 2 === 0 ? (start + ply / 2) + '. ' : '') + s;
  }).join(' ');
  $('next').hidden = mode !== 'learn';
  $('hint').hidden = mode === 'play';
  if (mode !== 'play') {
    if (!node.children.length) {
      return say((node.comment ? node.comment + '\n' : '') + 'Line complete. Restart to go again (side lines take turns), or choose Play computer to continue from here.');
    }
    if (!myTurn()) {
      say(mark ? '✓ Correct.' : '');
      timer = setTimeout(() => {
        const count = c => seen.get(c.fen) || 0;
        const reply = node.children.reduce((best, c) => count(c) < count(best) ? c : best);
        seen.set(reply.fen, count(reply) + 1);
        follow(reply);
        if (mark && mark.square === reply.to) mark = null;
        update();
      }, 900);
    } else {
      const ask = mode === 'learn' ? 'Your move: play ' + node.children.map(c => c.san).join(' or ') + '.' : 'Your move.';
      say((node.comment ? node.comment + '\n' : '') + ask);
    }
  } else {
    if (chess.game_over()) return say(chess.in_checkmate() ? 'Checkmate.' : 'Draw.');
    if (myTurn()) say('Your move.'); else think();
  }
}
function think() {
  say('Computer is thinking…');
  const [skill, depth, blunder] = $('level').value.split(',');
  // The engine is still strong at its lowest setting, so easy levels mix in random moves.
  if (Math.random() < +blunder) {
    timer = setTimeout(() => {
      const moves = chess.moves();
      apply(moves[Math.floor(Math.random() * moves.length)]);
      update();
    }, 500);
    return;
  }
  if (!engine) {
    try { engine = new Worker('stockfish.js'); }
    catch (e) { return say('The computer opponent needs the site to be served over http, not opened as a file.'); }
    engine.onerror = () => { busy = false; say('The chess engine failed to load.'); };
    engine.onmessage = e => {
      const line = String(e.data);
      if (!line.startsWith('bestmove')) return;
      if (stale) { stale--; return; }
      busy = false;
      const u = line.split(' ')[1];
      if (apply({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })) update();
    };
    engine.postMessage('uci');
  }
  busy = true;
  engine.postMessage('setoption name Skill Level value ' + skill);
  engine.postMessage('position fen ' + chess.fen());
  engine.postMessage('go depth ' + depth);
}
function click(square) {
  if (wrong || !myTurn()) return;
  const piece = chess.get(square);
  if (piece && piece.color === chess.turn()) { sel = square; mark = null; return draw(); }
  if (!sel) return;
  const legal = chess.moves({ square: sel, verbose: true }).filter(m => m.to === square);
  if (!legal.length) { sel = null; return draw(); }
  const pick = legal.find(m => !m.promotion || m.promotion === $('promo').value);
  if (mode === 'play') { apply(pick.san); return update(); }
  const child = node.children.find(c => c.san === pick.san);
  if (child) {
    follow(child);
    mark = { square: child.to, ok: true };
    return update();
  }
  // Show the wrong move with a red X, then take it back.
  misses++;
  wrong = { last };
  apply(pick.san);
  mark = { square: pick.to, ok: false };
  draw();
  if (misses >= 2) hint = node.children[0];
  say('✗ ' + pick.san + ' is not the move.' + (misses >= 2 ? ' Play ' + node.children.map(c => c.san).join(' or ') + '.' : ' Try again.'));
  timer = setTimeout(() => {
    chess.undo(); last = wrong.last; wrong = mark = null;
    draw();
  }, 900);
}
function draw() {
  const files = 'abcdefgh'.split(''), ranks = [8, 7, 6, 5, 4, 3, 2, 1];
  if (flipped) { files.reverse(); ranks.reverse(); }
  const targets = sel ? chess.moves({ square: sel, verbose: true }).map(m => m.to) : [];
  const cells = [];
  for (const r of ranks) for (const f of files) {
    const s = f + r, p = chess.get(s), el = document.createElement('button');
    el.className = 'sq ' + (chess.square_color(s) === 'light' ? 'l' : 'd');
    if (last && (s === last.from || s === last.to)) el.classList.add('last');
    if (s === sel) el.classList.add('sel');
    if (targets.includes(s)) el.classList.add(p ? 'take' : 'to');
    if (hint && (s === hint.from || s === hint.to)) el.classList.add('hint');
    if (mark && s === mark.square) el.classList.add(mark.ok ? 'ok' : 'bad');
    if (p) { el.textContent = GLYPH[p.type] + '\uFE0E'; el.classList.add(p.color); }
    // Coordinates: numbers down the left edge, letters along the bottom edge.
    for (const [show, type, text] of [[f === files[0], 'rank', r], [r === ranks[7], 'file', f]]) {
      if (!show) continue;
      const tag = document.createElement('span');
      tag.className = type; tag.textContent = text; tag.setAttribute('aria-hidden', 'true');
      el.append(tag);
    }
    el.dataset.square = s;
    el.setAttribute('aria-label', s + (p ? ' ' + p.color + p.type : ''));
    el.onclick = () => click(s);
    cells.push(el);
  }
  $('board').replaceChildren(...cells);
}
function back() {
  stopThinking();
  // In drill and play, also take back the reply so it is your turn again.
  do {
    if (!chess.undo()) break;
    if (path.length > chess.history().length) node = path.pop();
  } while (!myTurn());
  sel = hint = last = mark = null; misses = 0;
  update();
}

document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
  stopThinking();
  const m = b.dataset.mode;
  setMode(m);
  // Play continues from the position on the board; learn and drill restart the line.
  if (m === 'play') { sel = hint = mark = null; flipped = mySide() === 'b'; update(); } else reset();
});
$('opening').onchange = () => { $('side').value = current().color; reset(); };
$('side').onchange = () => {
  if (mode !== 'play') setMode('play');
  stopThinking();
  sel = hint = mark = null;
  flipped = mySide() === 'b';
  update();
};
$('restart').onclick = reset;
$('back').onclick = back;
$('next').onclick = () => { if (!wrong && myTurn() && node.children[0]) { follow(node.children[0]); mark = null; update(); } };
$('hint').onclick = () => { if (!wrong && myTurn() && node.children[0]) { hint = node.children[0]; draw(); } };
$('flip').onclick = () => { flipped = !flipped; draw(); };
$('file').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  $('pgn').value = await f.text();
  if (!$('name').value) $('name').value = f.name.replace(/\.\w+$/, '');
};
$('add').onclick = () => {
  const name = $('name').value.trim(), pgn = $('pgn').value.trim();
  if (!name || !pgn) return say('Add a name and some PGN moves first.');
  try { parsePGN(pgn); } catch (e) { return say(e.message); }
  openings.push({ name, color: $('color').value, pgn });
  fillList(openings.length - 1); reset(); save();
  $('name').value = $('pgn').value = $('file').value = '';
  $('side').value = current().color;
};
$('del').onclick = () => {
  if (openings.length < 2 || !confirm('Delete "' + current().name + '"?')) return;
  openings.splice($('opening').value, 1); save(); fillList(); $('side').value = current().color; reset();
};
$('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(openings, null, 1)], { type: 'application/json' }));
  a.download = 'openings-backup.json'; a.click();
};
$('import').onchange = async e => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    data.forEach(o => { if (!o.name || !['w', 'b'].includes(o.color)) throw 0; parsePGN(o.pgn); });
    if (!data.length) throw 0;
    openings = data; save(); fillList(); $('side').value = current().color; reset();
  } catch (err) { say('That is not a valid backup file.'); }
  e.target.value = '';
};

// Remember the chosen difficulty.
try {
  const saved = localStorage.getItem(KEY + '.level');
  if ([...$('level').options].some(o => o.value === saved)) $('level').value = saved;
} catch (e) {}
$('level').onchange = () => { try { localStorage.setItem(KEY + '.level', $('level').value); } catch (e) {} };

load(); fillList(); $('side').value = current().color; setMode('learn'); reset();
