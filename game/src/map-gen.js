// The run map: 3 acts x 16 rooms. Each act is a branching chart of battles,
// elites, events, shops and rests that ends at a boss — the road ahead is
// always visible, so every route is a decision.

export const ROOM = {
  battle: { icon: '⚔', label: 'Battle', color: '#e8eef7' },
  elite: { icon: '♛', label: 'Elite', color: '#ffd94d' },
  event: { icon: '?', label: 'Event', color: '#6be8d4' },
  shop: { icon: '⚖', label: 'Shop', color: '#ffb347' },
  rest: { icon: '☾', label: 'Rest', color: '#8fe388' },
  boss: { icon: '☠', label: 'Boss', color: '#ff5a6e' },
  start: { icon: '⚓', label: 'Harbour', color: '#ffe38c' },
};

export function buildActMap(act, rng) {
  // 16 rooms: start + 14 charted + boss, in 7 columns of branching nodes.
  const columns = [[{ type: 'start' }]];
  const weights = [
    ['battle', 46], ['event', 20], ['elite', 12], ['shop', 10], ['rest', 12],
  ];
  const pickType = (col) => {
    if (col === 1) return 'battle';
    if (col === 6) return rng.chance(0.6) ? 'rest' : 'shop';
    let roll = rng.range(0, 100);
    for (const [type, w] of weights) {
      roll -= w;
      if (roll <= 0) return type;
    }
    return 'battle';
  };
  let remaining = 14;
  for (let col = 1; col <= 6; col++) {
    const slots = col === 6 ? remaining : Math.min(3, Math.max(2, remaining - (6 - col) * 2));
    const take = col === 6 ? remaining : rng.int(2, Math.min(3, slots));
    const nodes = [];
    for (let i = 0; i < take; i++) nodes.push({ type: pickType(col) });
    remaining -= take;
    columns.push(nodes);
  }
  columns.push([{ type: 'boss' }]);

  // lay out + connect each node to 1-2 nodes in the next column
  const nodes = [];
  columns.forEach((colNodes, col) => {
    colNodes.forEach((node, row) => {
      node.id = nodes.length;
      node.col = col;
      node.row = row;
      node.act = act;
      node.x = 150 + col * 150;
      node.y = 400 + (row - (colNodes.length - 1) / 2) * 150 + rng.range(-16, 16);
      node.next = [];
      node.done = false;
      nodes.push(node);
    });
  });
  for (let col = 0; col < columns.length - 1; col++) {
    const here = columns[col], nextCol = columns[col + 1];
    here.forEach((node, i) => {
      const sorted = [...nextCol].sort((a, b) => Math.abs(a.y - node.y) - Math.abs(b.y - node.y));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
      void i;
    });
    // every next-column node needs an incoming road
    for (const target of nextCol) {
      if (!here.some((n) => n.next.includes(target.id))) {
        const nearest = [...here].sort((a, b) => Math.abs(a.y - target.y) - Math.abs(b.y - target.y))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return nodes;
}
