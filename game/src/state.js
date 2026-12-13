// state.js — seeded randomness, the run, and the branching map of rooms.
// One run: climb the flooded causeway from the shore to the Storm Leviathan.

import { STARTER_DECK } from './cards.js';

// mulberry32: tiny deterministic RNG so ?seed= replays the same run.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

export const NODE_INFO = {
  battle: { label: 'Battle', icon: 'swords', blurb: 'Storm creatures block the causeway.' },
  elite: { label: 'Elite', icon: 'skull', blurb: 'A fearsome foe. Rich rewards, real danger.' },
  rest: { label: 'Lamp Room', icon: 'lamp', blurb: 'Rest: heal, or upgrade a card.' },
  shop: { label: 'Smuggler', icon: 'coin', blurb: 'Spend gold on cards, relics and repairs.' },
  event: { label: 'Strange Tide', icon: 'wave', blurb: 'Something glitters in the floodwater…' },
  boss: { label: 'The Storm Leviathan', icon: 'leviathan', blurb: 'End the storm, or be ended by it.' },
};

// 8 climbing rows of branching rooms, then the boss. Edges only go upward
// to a neighbouring column, so every route is a real choice with a cost.
export function generateMap(rng) {
  const rows = [];
  const ROWS = 8;
  for (let r = 0; r < ROWS; r++) {
    const count = r === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let c = 0; c < count; c++) {
      row.push({ id: `n${r}-${c}`, row: r, col: c, type: 'battle', next: [], done: false });
    }
    rows.push(row);
  }
  for (let r = 0; r < ROWS - 1; r++) {
    for (const node of rows[r]) {
      const targets = rows[r + 1].filter((t) => Math.abs(t.col - node.col) <= 1);
      const chosen = new Set([rng.pick(targets).id]);
      if (rng.chance(0.55)) chosen.add(rng.pick(targets).id);
      node.next = [...chosen];
    }
    // No orphan rooms: every room above must be reachable from below.
    for (const t of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(t.id))) {
        const near = rows[r].filter((n) => Math.abs(n.col - t.col) <= 1);
        rng.pick(near.length ? near : rows[r]).next.push(t.id);
      }
    }
  }
  const boss = { id: 'boss', row: ROWS, col: 1, type: 'boss', next: [], done: false };
  for (const node of rows[ROWS - 1]) node.next = ['boss'];
  rows.push([boss]);

  // Room types: gentle start, guaranteed rest + shop before the boss,
  // elites and strange tides sprinkled where the climb gets steep.
  for (let r = 1; r < ROWS; r++) {
    for (const node of rows[r]) {
      const roll = rng.next();
      if (r >= 3 && roll < 0.16) node.type = 'elite';
      else if (roll < 0.30) node.type = 'event';
      else if (roll < 0.42) node.type = 'rest';
      else if (roll < 0.52) node.type = 'shop';
      else node.type = 'battle';
    }
  }
  rows[ROWS - 1].forEach((n, i) => { n.type = i % 2 ? 'shop' : 'rest'; });
  rows[4][0].type = 'rest';
  return rows;
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: 'title', // title | map | combat | reward | rest | shop | event | end
    hp: 70, maxHp: 70, gold: 60,
    deck: STARTER_DECK.map((id) => ({ id, upgraded: false })),
    relics: [],
    map: generateMap(rng),
    atNode: null, // node id the keeper stands on (null = shore, before row 0)
    visited: [],
    combat: null,
    reward: null,
    shopStock: null,
    eventState: null,
    message: '',
    stats: { battles: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    won: false,
  };
}

export function nodeById(run, id) {
  for (const row of run.map) for (const n of row) if (n.id === id) return n;
  return null;
}

// Rooms the keeper may enter next: row 0 from the shore, else the edges up.
export function reachableNodes(run) {
  if (!run.atNode) return run.map[0];
  const here = nodeById(run, run.atNode);
  return here ? here.next.map((id) => nodeById(run, id)).filter(Boolean) : [];
}

export function hasRelic(run, id) { return run.relics.includes(id); }

export function gainGold(run, amount) {
  const total = hasRelic(run, 'gull-feather') ? Math.round(amount * 1.25) : amount;
  run.gold += total;
  run.stats.goldEarned += total;
  return total;
}
