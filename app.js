const $ = id => document.getElementById(id);
const KEY = 'openingTrainer.v1';
const GLYPH = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
const seen = new Map(); // how often each reply was played, so side lines get a turn

let openings, progress = {};
let view = 'home', mode = 'learn', opening = null, tree = null, chess = new Chess();
let trail = [null]; // book position after each ply; null once the game has left the book
let lineNo = 0; // which prepared line is being studied
let sel = null, hint = null, last = null, mark = null, wrong = null, misses = 0, clean = true;
let flipped = false, timer = null, engine = null, busy = false, stale = 0, note = '';

const node = () => trail[trail.length - 1];
const say = t => $('msg').textContent = t;
const inPlay = () => view === 'dojo' || mode === 'play';
const mySide = () => inPlay() ? $('side').value : opening.color;
const myTurn = () => chess.turn() === mySide();

/* ---------- storage ---------- */
function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { return false; }
}
function load() {
  openings = read(KEY);
  if (!Array.isArray(openings) || !openings.length) openings = STARTERS.map(o => ({ ...o }));
  openings = openings.map(o => {
    const built = STARTERS.find(x => x.name === o.name);
    if (!built || (o.pgn !== built.pgn && o.pgn !== OLD_PGN[o.name])) return o;
    return { ...built };
  });
  // Built-ins added after launch are appended once to an already-saved list.
  for (const name of ['Danish Gambit (White)']) {
    if (read(KEY) && !read(KEY + '.added.' + name) && !openings.some(o => o.name === name)) {
      openings.push({ ...STARTERS.find(o => o.name === name) });
      save();
    }
    write(KEY + '.added.' + name, true);
  }
  progress = read(KEY + '.progress') || {};
}
const save = () => write(KEY, openings);

// Openings you practiced most recently come first on the home page.
function touch() {
  if (!opening) return;
  const recent = read(KEY + '.recent') || {};
  recent[opening.name] = Date.now();
  write(KEY + '.recent', recent);
}

/* ---------- progress: 1 = line finished, 2 = finished from memory with no mistakes ---------- */
function lines(root) {
  const out = [];
  (function walk(n, path) {
    if (!n.children.length) out.push(path.join(' '));
    n.children.forEach(c => walk(c, [...path, c.san]));
  })(root, []);
  return out;
}
function learned(o, root) {
  const all = lines(root), got = progress[o.name] || {};
  const points = all.reduce((sum, l) => sum + (got[l] || 0), 0);
  return { percent: Math.round(100 * points / (2 * all.length)), total: all.length, done: all.filter(l => got[l] === 2).length };
}
function record() {
  const key = chess.history().join(' ');
  const got = progress[opening.name] || (progress[opening.name] = {});
  got[key] = Math.max(got[key] || 0, mode === 'drill' && clean ? 2 : 1);
  write(KEY + '.progress', progress);
}

/* ---------- boards ---------- */
function squares(position, flip, make) {
  const files = 'abcdefgh'.split(''), ranks = [8, 7, 6, 5, 4, 3, 2, 1];
  if (flip) { files.reverse(); ranks.reverse(); }
  const cells = [];
  for (const r of ranks) for (const f of files) {
    const s = f + r, p = position.get(s), el = make();
    el.className = 'sq ' + (position.square_color(s) === 'light' ? 'l' : 'd');
    if (p) { el.textContent = GLYPH[p.type] + '\uFE0E'; el.classList.add(p.color); }
    cells.push({ el, s, p, f, r, files, ranks });
  }
  return cells;
}
function draw() {
  const targets = sel ? chess.moves({ square: sel, verbose: true }).map(m => m.to) : [];
  $('board').replaceChildren(...squares(chess, flipped, () => document.createElement('button')).map(({ el, s, p, f, r, files, ranks }) => {
    if (last && (s === last.from || s === last.to)) el.classList.add('last');
    if (s === sel) el.classList.add('sel');
    if (targets.includes(s)) el.classList.add(p ? 'take' : 'to');
    if (hint && (s === hint.from || s === hint.to)) el.classList.add('hint');
    if (mark && s === mark.square) el.classList.add(mark.ok ? 'ok' : 'bad');
    for (const [show, type, text] of [[f === files[0], 'rank', r], [r === ranks[7], 'file', f]]) {
      if (!show) continue;
      const tag = document.createElement('span');
      tag.className = type; tag.textContent = text; tag.setAttribute('aria-hidden', 'true');
      el.append(tag);
    }
    el.dataset.square = s;
    el.setAttribute('aria-label', s + (p ? ' ' + p.color + p.type : ''));
    el.onclick = () => click(s);
    return el;
  }));
}

/* ---------- home page ---------- */
function elem(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function card(o) {
  const root = parsePGN(o.pgn), stats = learned(o, root);
  const a = elem('a', 'card');
  a.href = '#/open/' + encodeURIComponent(o.name);
  const position = new Chess(root.fen);
  let n = root;
  for (let i = 0; i < (o.thumb || 4) && n.children.length; i++) { n = n.children[0]; position.move(n.san); }
  const mini = elem('div', 'mini');
  mini.setAttribute('aria-hidden', 'true');
  mini.append(...squares(position, o.color === 'b', () => document.createElement('span')).map(c => c.el));
  const bar = elem('div', 'bar'), fill = elem('i');
  fill.style.width = stats.percent + '%';
  bar.append(fill);
  a.append(elem('h2', '', o.name), elem('p', '', o.desc || 'Your ' + (o.color === 'w' ? 'White' : 'Black') + ' opening.'), mini, bar,
    elem('small', '', stats.percent + '% learned · ' + stats.done + ' of ' + stats.total + ' lines mastered'),
    elem('span', 'go', (stats.percent ? 'Keep learning' : 'Start learning') + ' →'));
  return a;
}
function drawHome() {
  const recent = read(KEY + '.recent') || {};
  $('cards').replaceChildren(...[...openings].sort((a, b) => (recent[b.name] || 0) - (recent[a.name] || 0)).map(card));
  $('delname').replaceChildren(...openings.map(o => new Option(o.name, o.name)));
}

/* ---------- study and dojo ---------- */
function stopThinking() {
  clearTimeout(timer);
  if (wrong) { chess.undo(); last = wrong.last; wrong = mark = null; }
  if (busy && engine) { stale++; engine.postMessage('stop'); }
  busy = false;
}
function start() {
  stopThinking();
  tree = opening ? parsePGN(opening.pgn) : null;
  chess = tree ? new Chess(tree.fen) : new Chess();
  trail = [tree];
  sel = hint = last = mark = null; misses = 0; clean = true; note = '';
  flipped = mySide() === 'b';
  update();
}
function follow(san, child) {
  const done = chess.move(san);
  if (!done) return false;
  trail.push(child === undefined ? (node() && node().children.find(c => c.san === done.san)) || null : child);
  last = done; sel = hint = null; misses = 0;
  return true;
}
// Start on the first line not yet mastered.
function firstOpenLine() {
  const got = progress[opening.name] || {};
  return Math.max(0, lines(parsePGN(opening.pgn)).findIndex(l => got[l] !== 2));
}
function leastSeen(children) {
  // Weighted by how many lines sit under each reply, so every line comes up equally often.
  const count = c => (seen.get(c.fen) || 0) / lines(c).length;
  const pick = children.reduce((best, c) => count(c) < count(best) ? c : best);
  seen.set(pick.fen, (seen.get(pick.fen) || 0) + 1);
  return pick;
}
const names = n => n.children.map(c => c.san).join(' or ');

function update() {
  draw();
  $('badge').textContent = view === 'dojo' ? '' : { learn: 'Learn', drill: 'Drill', play: 'Play' }[mode];
  const fen = (tree ? tree.fen : new Chess().fen()).split(' ');
  const offset = fen[1] === 'b' ? 1 : 0;
  $('moves').textContent = chess.history().map((s, i) => {
    const ply = i + offset;
    return (ply % 2 === 0 ? (+fen[5] + ply / 2) + '. ' : '') + s;
  }).join(' ');
  $('nextline').hidden = $('relearn').hidden = inPlay();
  $('relearn').textContent = mode === 'drill' ? 'Retry line' : 'Relearn line';
  $('restart').hidden = !inPlay();
  $('nextline').classList.toggle('on', !inPlay() && !node().children.length);
  $('lineinfo').textContent = inPlay() ? '' : 'Line ' + (lineNo + 1) + ' of ' + lines(tree).length;
  $('next').hidden = inPlay() || mode !== 'learn';
  $('hint').hidden = inPlay();
  const n = node();
  if (!inPlay()) {
    if (!n.children.length) {
      record();
      const stats = learned(opening, tree);
      return say((n.comment ? n.comment + '\n' : '') + 'Line complete! ' + stats.percent + '% learned (' + stats.done + ' of ' + stats.total +
        ' lines mastered).\nPress Next line to keep going' + (mode === 'learn' ? ', or switch to Drill to master it.' : '.'));
    }
    if (!myTurn()) {
      say(mark ? '✓ Correct.' : '');
      timer = setTimeout(() => {
        const wanted = lines(tree)[lineNo].split(' ')[chess.history().length];
        const reply = n.children.find(c => c.san === wanted) || n.children[0];
        follow(reply.san, reply);
        if (mark && mark.square === reply.to) mark = null;
        update();
      }, 900);
    } else {
      say((n.comment ? n.comment + '\n' : '') + (mode === 'learn' ? 'Your move: play ' + names(n) + '.' : 'Your move.'));
    }
    return;
  }
  if (chess.game_over()) return say(chess.in_checkmate() ? (myTurn() ? 'Checkmate. The computer wins.' : 'Checkmate. You win!') : 'Draw.');
  if (myTurn()) return say((note ? note + '\n' : '') + 'Your move.');
  if (view === 'dojo' && n && n.children.length) {
    say('Computer is playing from the opening…');
    timer = setTimeout(() => {
      const reply = leastSeen(n.children);
      follow(reply.san, reply);
      note = node().children.length ? 'Still in the ' + opening.name + ' lines.' : 'End of the prepared line. The computer is on its own now.';
      update();
    }, 700);
    return;
  }
  think();
}
function think() {
  say((note ? note + '\n' : '') + 'Computer is thinking…');
  const [skill, depth, blunder] = $('level').value.split(',');
  // The engine is still strong at its lowest setting, so easy levels mix in random moves.
  if (Math.random() < +blunder) {
    timer = setTimeout(() => {
      const moves = chess.moves();
      follow(moves[Math.floor(Math.random() * moves.length)]);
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
      if (follow({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })) update();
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
  const n = node(), child = n && n.children.find(c => c.san === pick.san);
  if (inPlay()) {
    if (view === 'dojo' && n && n.children.length) note = child ? '' : 'You left the prepared lines, so the computer is on its own now.';
    else if (n) note = '';
    if (view === 'dojo') touch();
    follow(pick.san);
    return update();
  }
  if (child) {
    touch();
    follow(child.san, child);
    mark = { square: child.to, ok: true };
    return update();
  }
  // Show the wrong move with a red X, then take it back.
  sel = null; misses++; clean = false;
  wrong = { last };
  last = chess.move(pick.san);
  mark = { square: pick.to, ok: false };
  if (misses >= 2) hint = n.children[0];
  draw();
  say('✗ ' + pick.san + ' is not the move.' + (misses >= 2 ? ' Play ' + names(n) + '.' : ' Try again.'));
  timer = setTimeout(() => {
    chess.undo(); last = wrong.last; wrong = mark = null;
    draw();
  }, 900);
}
function back() {
  stopThinking();
  do {
    if (!chess.undo()) break;
    trail.pop();
  } while (!myTurn());
  sel = hint = last = mark = null; misses = 0; note = '';
  update();
}

/* ---------- navigation ---------- */
function setMode(m) {
  mode = m;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
}
function route() {
  stopThinking();
  const [, page, arg] = location.hash.split('/');
  let name = '';
  try { name = decodeURIComponent(arg || ''); } catch (e) {}
  const found = openings.find(o => o.name === name);
  view = page === 'dojo' ? 'dojo' : page === 'open' && found ? 'study' : 'home';
  $('home').hidden = view !== 'home';
  $('play').hidden = view === 'home';
  window.scrollTo(0, 0);
  if (view === 'home') return drawHome();
  const dojo = view === 'dojo';
  $('tabs').hidden = dojo;
  $('pickrow').hidden = !dojo;
  if (dojo) {
    opening = null;
    $('pick').replaceChildren(new Option('Just play (no opening)', ''), ...openings.map(o => new Option(o.name, o.name)));
    $('title').textContent = 'The Dojo';
    $('side').value = 'w';
  } else {
    opening = found;
    $('title').textContent = opening.name;
    $('side').value = opening.color;
    setMode('learn');
    lineNo = firstOpenLine();
  }
  $('siderow').hidden = !dojo;
  $('levelrow').hidden = !dojo;
  start();
}

document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
  stopThinking();
  setMode(b.dataset.mode);
  $('siderow').hidden = $('levelrow').hidden = mode !== 'play';
  // Play continues from the position on the board; learn and drill restart the line.
  if (mode === 'play') { sel = hint = mark = null; note = ''; flipped = mySide() === 'b'; update(); }
  else { $('side').value = opening.color; start(); }
});
$('pick').onchange = () => {
  opening = openings.find(o => o.name === $('pick').value) || null;
  $('side').value = opening ? opening.color : 'w';
  start();
};
$('side').onchange = () => {
  stopThinking();
  sel = hint = mark = null;
  flipped = mySide() === 'b';
  update();
};
$('restart').onclick = start;
$('relearn').onclick = start;
$('nextline').onclick = () => { lineNo = (lineNo + 1) % lines(tree).length; start(); };
$('back').onclick = back;
$('next').onclick = () => {
  const n = node();
  if (!wrong && myTurn() && n && n.children[0]) { clean = false; follow(n.children[0].san, n.children[0]); mark = null; update(); }
};
$('hint').onclick = () => {
  const n = node();
  if (!wrong && myTurn() && n && n.children[0]) { clean = false; hint = n.children[0]; draw(); }
};
$('flip').onclick = () => { flipped = !flipped; draw(); };

/* ---------- adding and managing openings ---------- */
const formMsg = t => $('formmsg').textContent = t;
$('file').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  $('pgn').value = await f.text();
  if (!$('name').value) $('name').value = f.name.replace(/\.\w+$/, '');
};
$('add').onclick = () => {
  const name = $('name').value.trim(), pgn = $('pgn').value.trim();
  if (!name || !pgn) return formMsg('Add a name and some PGN moves first.');
  if (openings.some(o => o.name === name)) return formMsg('You already have an opening with that name.');
  try { parsePGN(pgn); } catch (e) { return formMsg(e.message); }
  openings.push({ name, color: $('color').value, desc: $('desc').value.trim(), pgn });
  formMsg(save() ? 'Saved.' : 'This browser would not save. Use Download backup.');
  $('name').value = $('desc').value = $('pgn').value = $('file').value = '';
  drawHome();
};
$('del').onclick = () => {
  const name = $('delname').value;
  if (openings.length < 2 || !confirm('Delete "' + name + '"?')) return;
  openings = openings.filter(o => o.name !== name);
  delete progress[name];
  save(); write(KEY + '.progress', progress); drawHome();
};
$('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ openings, progress }, null, 1)], { type: 'application/json' }));
  a.download = 'openings-backup.json'; a.click();
};
$('import').onchange = async e => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    const list = Array.isArray(data) ? data : data.openings; // older backups were a plain list
    if (!list.length) throw 0;
    list.forEach(o => { if (!o.name || !['w', 'b'].includes(o.color)) throw 0; parsePGN(o.pgn); });
    openings = list; progress = data.progress || {};
    save(); write(KEY + '.progress', progress); drawHome(); formMsg('Backup restored.');
  } catch (err) { formMsg('That is not a valid backup file.'); }
  e.target.value = '';
};

// Remember the chosen difficulty.
try {
  const saved = localStorage.getItem(KEY + '.level');
  if ([...$('level').options].some(o => o.value === saved)) $('level').value = saved;
} catch (e) {}
$('level').onchange = () => { try { localStorage.setItem(KEY + '.level', $('level').value); } catch (e) {} };

/* ---------- light and dark mode ---------- */
const root = document.documentElement;
const labelTheme = () => $('theme').textContent = root.dataset.theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode';
$('theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(KEY + '.theme', root.dataset.theme); } catch (e) {}
  labelTheme();
};
labelTheme();

load();
window.onhashchange = route;
route();
