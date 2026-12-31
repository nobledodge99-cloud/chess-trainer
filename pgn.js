// Turns PGN text (with variations and comments) into a move tree.
function parsePGN(text) {
  const root = { fen: new Chess().fen(), children: [], comment: '' };
  const games = text.replace(/\r/g, '').trim().split(/\n\s*\n(?=\s*\[)/);
  for (const game of games) {
    const fenTag = game.match(/\[FEN "([^"]+)"\]/);
    if (fenTag && fenTag[1] !== root.fen) {
      if (root.children.length) throw new Error('Chapters start from different positions. Save them as separate openings.');
      if (!new Chess().load(fenTag[1])) throw new Error('Invalid FEN tag.');
      root.fen = fenTag[1];
    }
    const body = game.replace(/^\s*\[.*\]\s*$/gm, '');
    const tokens = body.match(/\{[^}]*\}|;[^\n]*|\(|\)|\$\d+|[^\s(){};]+/g) || [];
    let node = root, parent = null;
    const stack = [], parents = new Map();
    for (const t of tokens) {
      if (t[0] === '{' || t[0] === ';') {
        const c = t.replace(/^[{;]|\}$/g, '').replace(/\[%[^\]]*\]/g, '').trim();
        if (c && !node.comment.includes(c)) node.comment += (node.comment ? ' ' : '') + c;
      } else if (t === '(') {
        stack.push(node);
        node = parents.get(node) || root;
      } else if (t === ')') {
        if (!stack.length) throw new Error('Unmatched ")" in PGN.');
        node = stack.pop();
      } else {
        const san = t.replace(/^\d+\.+/, '').replace(/[!?]+$/, '').replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O');
        if (!san || /^(\$\d+|1-0|0-1|1\/2-1\/2|\*|\.+)$/.test(san)) continue;
        const chess = new Chess(node.fen);
        const m = chess.move(san, { sloppy: true });
        if (!m) throw new Error('Illegal or unreadable move "' + t + '".');
        let child = node.children.find(c => c.san === m.san);
        if (!child) {
          child = { san: m.san, from: m.from, to: m.to, promotion: m.promotion, fen: chess.fen(), children: [], comment: '' };
          node.children.push(child);
        }
        parents.set(child, node);
        node = child;
      }
    }
  }
  if (!root.children.length) throw new Error('No moves found.');
  return root;
}
