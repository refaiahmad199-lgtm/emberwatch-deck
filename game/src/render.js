// render.js — all drawing: hand-drawn SVG art for creatures, cards and rooms,
// plus one view function per screen. No images, no fonts, no network.

import { CARDS, RELICS, cardDef } from './cards.js';
import { NODE_INFO, reachableNodes } from './state.js';
import { intentDamage, livingEnemies } from './combat.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- little SVG icon set (stroke drawings, currentColor) ----------
const ICON_PATHS = {
  swords: '<path d="M4 4 L16 16 M16 4 L4 16 M4 13 L7 16 M16 13 L13 16"/>',
  skull: '<circle cx="10" cy="9" r="6"/><circle cx="7.5" cy="9" r="1.4" fill="currentColor"/><circle cx="12.5" cy="9" r="1.4" fill="currentColor"/><path d="M8 15 v3 M12 15 v3 M7 18 h6"/>',
  lamp: '<path d="M7 3 h6 M8 3 v3 h4 V3 M6 18 h8 M8 18 v-6 a2 2 0 0 1 4 0 v6"/><circle cx="10" cy="10" r="1.6" fill="currentColor"/>',
  coin: '<circle cx="10" cy="10" r="7"/><path d="M10 6 v8 M7.5 8.2 c0-1 5-1 5 .6 c0 1.8-5 .8-5 2.6 c0 1.6 5 1.6 5 .4"/>',
  wave: '<path d="M2 8 c3-3 6-3 8 0 c2 3 5 3 8 0 M2 14 c3-3 6-3 8 0 c2 3 5 3 8 0"/>',
  leviathan: '<path d="M3 14 c4-8 10-10 14-6 l-3 1 3 3 c-5 4-11 3-14 2 Z"/><circle cx="14" cy="10" r="1.2" fill="currentColor"/>',
  shield: '<path d="M10 2 l6 2 v6 c0 4-3 7-6 8 c-3-1-6-4-6-8 V4 Z"/>',
  sword: '<path d="M14 2 l4 4 -9 9 -4 1 1-4 Z M5 13 l2 2"/>',
  flame: '<path d="M10 2 c2 4 5 6 5 10 a5 5 0 0 1-10 0 c0-3 2-5 3-7 c1 2 2 2 2 4 c1-2 0-5 0-7 Z"/>',
  drop: '<path d="M10 2 c3 5 5 7 5 10 a5 5 0 0 1-10 0 c0-3 2-5 5-10 Z"/>',
  eye: '<path d="M2 10 c3-5 13-5 16 0 c-3 5-13 5-16 0 Z"/><circle cx="10" cy="10" r="2.6"/>',
  up: '<path d="M10 17 V4 M4 10 l6-6 6 6"/>',
  heart: '<path d="M10 17 C4 12 2 9 4 6 c1.6-2.4 5-1.6 6 .6 c1-2.2 4.4-3 6-.6 c2 3 0 6-6 11 Z"/>',
  key: '<circle cx="7" cy="10" r="4"/><path d="M11 10 h7 M15 10 v4 M18 10 v3"/>',
  gem: '<path d="M5 3 h10 l3 5 -8 9 -8-9 Z M2 8 h16 M10 17 L7 8 l3-5 3 5 Z"/>',
  coat: '<path d="M7 3 l3 3 3-3 4 3 -2 3 v8 H5 v-8 L3 6 Z"/>',
  compass: '<circle cx="10" cy="10" r="8"/><path d="M13 7 l-2 6 -4-2 Z"/>',
  jar: '<path d="M6 4 h8 M7 4 v3 c-2 1-3 3-3 5 a6 6 0 0 0 12 0 c0-2-1-4-3-5 V4"/>',
  feather: '<path d="M16 3 C9 4 4 9 4 16 l-1 2 M16 3 c1 7-4 12-11 12 M4 16 C8 11 12 7 16 3"/>',
  bell: '<path d="M10 3 a6 6 0 0 1 6 6 c0 4 1 5 2 6 H2 c1-1 2-2 2-6 a6 6 0 0 1 6-6 Z M8 18 a2 2 0 0 0 4 0"/>',
  locket: '<circle cx="10" cy="13" r="5"/><path d="M6 9 C6 4 14 4 14 9"/>',
};
export function icon(name, size = 20) {
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name] || ICON_PATHS.flame}</svg>`;
}

// ---------- creature art: layered SVG silhouettes per kind ----------
export function enemyArt(kind, hue) {
  const body = `hsl(${hue} 45% 32%)`, dark = `hsl(${hue} 55% 18%)`, glow = `hsl(${hue} 90% 68%)`;
  const eye = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd76a"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#1a1206"/>`;
  const shapes = {
    gull: `<path d="M20 78 Q60 30 100 66 Q140 30 180 78 Q140 62 118 84 Q100 96 82 84 Q60 62 20 78Z" fill="${body}"/>
      <ellipse cx="100" cy="86" rx="26" ry="20" fill="${dark}"/><path d="M122 80 L152 88 L122 96Z" fill="#f2a541"/>
      ${eye(108, 78)}<path d="M84 104 l-4 14 M104 106 l2 14" stroke="#f2a541" stroke-width="4"/>`,
    brute: `<ellipse cx="100" cy="86" rx="62" ry="52" fill="${body}"/>
      ${[58, 84, 112, 140].map((x, i) => `<circle cx="${x}" cy="${52 + (i % 2) * 16}" r="13" fill="${dark}"/><circle cx="${x}" cy="${52 + (i % 2) * 16}" r="6" fill="${glow}" opacity=".55"/>`).join('')}
      <path d="M40 108 Q18 122 26 140 M160 108 Q182 122 174 140" stroke="${dark}" stroke-width="16" fill="none" stroke-linecap="round"/>
      ${eye(84, 92, 5)}${eye(116, 92, 5)}<path d="M78 116 Q100 126 122 116" stroke="#0c141c" stroke-width="5" fill="none"/>`,
    serpent: `<path d="M30 138 Q40 84 84 92 Q128 100 118 56 Q112 26 142 22" stroke="${body}" stroke-width="30" fill="none" stroke-linecap="round"/>
      <path d="M30 138 Q40 84 84 92 Q128 100 118 56" stroke="${glow}" stroke-width="7" fill="none" opacity=".5" stroke-linecap="round"/>
      <ellipse cx="150" cy="24" rx="24" ry="16" fill="${dark}"/><path d="M168 18 L196 26 L168 34Z" fill="${body}"/>
      ${eye(146, 20)}<path d="M120 44 l-14-16 M132 38 l-6-20" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>`,
    bell: `<path d="M100 14 a52 52 0 0 1 52 52 c0 34 8 44 16 52 H32 c8-8 16-18 16-52 a52 52 0 0 1 52-52Z" fill="${body}"/>
      <path d="M48 118 h104" stroke="${glow}" stroke-width="6"/><circle cx="100" cy="132" r="13" fill="${dark}"/>
      ${eye(82, 72, 5)}${eye(118, 72, 5)}<path d="M84 94 Q100 86 116 94" stroke="#14100a" stroke-width="5" fill="none"/>
      <path d="M100 14 v-8 M88 6 h24" stroke="${dark}" stroke-width="6"/>`,
    sailor: `<path d="M64 146 V84 Q64 60 100 60 Q136 60 136 84 V146Z" fill="${body}"/>
      <circle cx="100" cy="42" r="26" fill="hsl(${hue} 30% 55%)"/><path d="M70 34 Q100 12 130 34 L136 26 Q100 2 64 26Z" fill="${dark}"/>
      ${eye(90, 42)}${eye(110, 42)}<path d="M86 58 Q100 52 114 58" stroke="#0c141c" stroke-width="4" fill="none"/>
      <path d="M64 96 L34 128 M136 96 L166 74" stroke="${body}" stroke-width="17" stroke-linecap="round"/>
      <path d="M166 74 l16-20" stroke="#c8d4de" stroke-width="6" stroke-linecap="round"/>`,
    kelp: `<path d="M52 148 Q40 80 66 44 M100 148 Q92 66 108 30 M148 148 Q160 84 134 46" stroke="${body}" stroke-width="24" fill="none" stroke-linecap="round"/>
      <path d="M52 148 Q40 80 66 44 M148 148 Q160 84 134 46" stroke="${glow}" stroke-width="5" fill="none" opacity=".45"/>
      <ellipse cx="100" cy="92" rx="34" ry="30" fill="${dark}"/>${eye(88, 86, 6)}${eye(112, 86, 6)}
      <path d="M80 108 Q100 120 120 108 l-6 10 M92 114 l2 10 M108 114 l4 9" stroke="#e8f4e4" stroke-width="4" fill="none"/>`,
    captain: `<path d="M58 148 V82 Q58 54 100 54 Q142 54 142 82 V148Z" fill="${body}"/>
      <circle cx="100" cy="38" r="27" fill="hsl(${hue} 25% 58%)"/>
      <path d="M58 30 Q100 2 142 30 L150 18 Q100-12 50 18Z" fill="${dark}"/><circle cx="100" cy="14" r="7" fill="#ffd76a"/>
      ${eye(89, 38)}<path d="M104 32 l14 10 M118 32 l-14 10" stroke="#14100a" stroke-width="4"/>
      <path d="M78 62 Q100 84 122 62 L116 92 Q100 102 84 92Z" fill="${dark}"/>
      <path d="M142 92 L178 58" stroke="${body}" stroke-width="17" stroke-linecap="round"/>
      <path d="M178 58 l14-26" stroke="#dfe9f2" stroke-width="7" stroke-linecap="round"/>`,
    leviathan: `<path d="M6 132 Q54 58 116 76 Q172 92 166 38 Q162 6 196 4 L184 32 Q208 28 202 58 Q194 94 148 110 Q76 136 6 132Z" fill="${body}"/>
      <path d="M26 120 Q82 72 134 88" stroke="${glow}" stroke-width="8" fill="none" opacity=".55" stroke-linecap="round"/>
      <path d="M52 84 L34 46 L66 66 M92 78 L82 36 L110 62 M128 84 L128 42 L148 70" fill="${dark}"/>
      ${eye(176, 42, 6.5)}
      <path d="M198 60 l-24 10 20 6-22 8 18 8" fill="#eaf6ff"/>
      <path d="M158 96 Q176 108 168 126 Q146 118 142 104Z" fill="${dark}"/>
      <circle cx="44" cy="28" r="5" fill="${glow}"/><circle cx="80" cy="16" r="4" fill="${glow}"/><circle cx="146" cy="22" r="4" fill="${glow}"/>`,
  };
  return `<svg viewBox="0 0 200 155" class="enemy-svg">${shapes[kind] || shapes.gull}</svg>`;
}

// Keeper figure with the great lantern.
export function keeperArt() {
  return `<svg viewBox="0 0 200 210" class="keeper-svg">
    <circle cx="132" cy="66" r="46" fill="#ffb84d" opacity=".20"/>
    <circle cx="132" cy="66" r="30" fill="#ffcf7a" opacity=".28"/>
    <path d="M58 206 L70 96 Q72 74 94 74 Q116 74 118 96 L130 206Z" fill="#274b63"/>
    <path d="M70 96 L118 96 L122 140 L66 140Z" fill="#1d3a4f"/>
    <circle cx="94" cy="52" r="24" fill="#e8b48a"/>
    <path d="M68 46 Q94 22 120 46 L126 38 Q94 8 62 38Z" fill="#f2a541"/>
    <path d="M78 72 Q94 88 110 72 L106 96 Q94 104 82 96Z" fill="#d8dde2"/>
    <circle cx="86" cy="52" r="3" fill="#1a1206"/><circle cx="102" cy="52" r="3" fill="#1a1206"/>
    <path d="M116 104 L132 82" stroke="#274b63" stroke-width="15" stroke-linecap="round"/>
    <path d="M72 106 L50 146" stroke="#274b63" stroke-width="15" stroke-linecap="round"/>
    <rect x="118" y="48" width="28" height="36" rx="5" fill="#3a2c14" stroke="#f2a541" stroke-width="3"/>
    <path d="M132 56 c6 7 8 10 8 15 a8 8 0 0 1-16 0 c0-5 2-8 8-15Z" fill="#ffd76a"/>
    <path d="M124 48 q8-12 16 0" stroke="#f2a541" stroke-width="4" fill="none"/>
  </svg>`;
}

// Card art window: a bold glyph scene per art key, tinted by card type.
const ART_GLYPH = {
  flare: 'flame', shutter: 'shield', oil: 'drop', lantern: 'lamp', ember: 'flame', wave: 'wave',
  flame: 'flame', spray: 'drop', scissors: 'sword', harpoon: 'sword', tar: 'drop', wind: 'wave',
  gull: 'feather', blanket: 'drop', beams: 'lamp', lens: 'eye', backdraft: 'flame', railing: 'shield',
  glass: 'gem', phosphor: 'flame', ration: 'heart', weight: 'shield', siren: 'wave', chain: 'flame',
  dawn: 'lamp', greatlamp: 'lamp', fog: 'wave', anchor: 'shield', match: 'flame', heart: 'heart',
};
export function cardHtml(card, opts = {}) {
  const def = cardDef(card.id, card.upgraded);
  const cls = ['card', `rar-${def.rarity}`, `type-${def.type}`,
    opts.selected ? 'selected' : '', opts.unplayable ? 'unplayable' : '', opts.big ? 'big' : ''].join(' ');
  const key = opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : '';
  const price = opts.price !== undefined ? `<span class="card-price">${icon('coin', 15)} ${opts.price}</span>` : '';
  return `<button class="${cls}" ${opts.action ? `data-action="${opts.action}"` : ''}
      ${opts.index !== undefined ? `data-index="${opts.index}"` : ''} title="${esc(def.name)}">
    <span class="cost">${def.cost}</span>${key}
    <span class="card-name">${esc(def.name)}</span>
    <span class="card-art">${icon(ART_GLYPH[def.art] || 'flame', opts.big ? 74 : 54)}</span>
    <span class="card-type">${def.type.toUpperCase()} · ${def.rarity.toUpperCase()}</span>
    <span class="card-text">${esc(def.text)}</span>${price}
  </button>`;
}

function statusChips(e) {
  const chips = [];
  if (e.smolder) chips.push(`<span class="chip smolder">${icon('flame', 13)} Smolder ${e.smolder}</span>`);
  if (e.exposed) chips.push(`<span class="chip exposed">${icon('eye', 13)} Exposed ${e.exposed}</span>`);
  if (e.drenched) chips.push(`<span class="chip drenched">${icon('drop', 13)} Drenched ${e.drenched}</span>`);
  if (e.kindled) chips.push(`<span class="chip kindled">${icon('up', 13)} Kindled +${e.kindled}</span>`);
  if (e.block) chips.push(`<span class="chip block">${icon('shield', 13)} ${e.block}</span>`);
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

function intentBadge(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  if (m.intent === 'attack') {
    const per = intentDamage(enemy);
    return `<div class="intent attack" title="Will attack">${icon('sword', 22)}<b>${per}${m.hits ? `×${m.hits}` : ''}</b></div>`;
  }
  if (m.intent === 'defend') return `<div class="intent defend" title="Will gain Block">${icon('shield', 22)}<b>${m.block}</b></div>`;
  if (m.intent === 'buff') return `<div class="intent buff" title="Will grow stronger">${icon('up', 22)}<b>+${m.kindled}</b></div>`;
  return `<div class="intent debuff" title="Will weaken you">${icon('drop', 22)}<b>${m.drenched || m.exposed || ''}</b></div>`;
}

export function topBar(run) {
  const relics = run.relics.map((id) =>
    `<span class="relic" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${icon(RELICS[id].icon, 18)}</span>`).join('');
  return `<header id="topbar">
    <div class="brand">${icon('lamp', 24)} EMBERWATCH</div>
    <div class="stat hp">${icon('heart', 19)} ${run.hp}/${run.maxHp}
      <span class="hpbar"><i style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></i></span></div>
    <div class="stat gold">${icon('coin', 19)} ${run.gold} gold</div>
    <div class="stat">${icon('swords', 19)} Deck ${run.deck.length} cards</div>
    <div class="relics">${relics || '<span class="dim">no relics yet</span>'}</div>
    <button class="mini" data-action="deck">View deck (D)</button>
    <button class="mini" data-action="help">Help (H)</button>
  </header>`;
}

export function titleView(run) {
  return `<section class="screen title-screen">
    <div class="title-lamp">${keeperArt()}</div>
    <h1>EMBERWATCH</h1>
    <p class="tagline">The last keeper. A drowned causeway. One lamp against the storm.</p>
    <p class="how">Climb the branching map room by room, build your deck from the cards
      the sea gives up, read every enemy's intent, and keep the light burning
      until the <b>Storm Leviathan</b> itself comes for the lamp.</p>
    <div class="title-keys">
      <span><b>Mouse</b> click a card, then its target</span>
      <span><b>1–9</b> select card</span><span><b>E</b> end turn</span>
      <span><b>D</b> deck</span><span><b>H</b> help</span>
    </div>
    <button class="cta" data-action="start">Light the lamp — begin the climb</button>
    <p class="dim small">A roguelike deckbuilder · every run reshuffles the map, the deck and the storm</p>
  </section>`;
}

export function mapView(run) {
  const rows = run.map;
  const W = 820, H = 576;
  const pos = (n) => {
    const rowCount = rows[n.row].length;
    const x = rowCount === 1 ? W / 2 : 90 + (W - 180) * (n.col / (rowCount - 1));
    const y = H - 40 - n.row * ((H - 92) / (rows.length - 1));
    return { x, y };
  };
  const reachable = new Set(reachableNodes(run).map((n) => n.id));
  let edges = '';
  for (const row of rows) for (const n of row) for (const id of n.next) {
    const t = rows.flat().find((m) => m.id === id);
    const a = pos(n), b = pos(t);
    const live = reachable.has(id) && (run.atNode === n.id || !run.atNode);
    edges += `<path d="M${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${(a.y + b.y) / 2} ${b.x} ${b.y}"
      class="edge ${live ? 'live' : ''} ${n.done && t.done ? 'walked' : ''}"/>`;
  }
  let nodes = '';
  for (const row of rows) for (const n of row) {
    const p = pos(n);
    const state = n.done ? 'done' : reachable.has(n.id) ? 'open' : 'locked';
    nodes += `<button class="map-node ${n.type} ${state}" style="left:${p.x - 23}px;top:${p.y - 23}px"
        ${state === 'open' ? `data-action="node" data-id="${n.id}"` : 'disabled'}
        title="${NODE_INFO[n.type].label} — ${NODE_INFO[n.type].blurb}">
        ${icon(NODE_INFO[n.type].icon, n.type === 'boss' ? 34 : 26)}
        <span class="node-label">${n.type === 'boss' ? 'BOSS' : NODE_INFO[n.type].label}</span>
      </button>`;
  }
  const here = run.atNode ? 'Choose your next room — the lit paths are open.' : 'The shore. Pick a first room to begin the climb.';
  return `<section class="screen map-screen">
    <div class="map-wrap">
      <h2>The Drowned Causeway</h2>
      <p class="map-hint">${here} Every road ends at the Leviathan.</p>
      <div class="map-board" style="width:${W}px;height:${H}px">
        <svg class="map-edges" width="${W}" height="${H}">${edges}</svg>${nodes}
        <div class="shore">— the shore —</div>
      </div>
    </div>
    <aside class="map-side">
      <h3>Legend</h3>
      ${Object.entries(NODE_INFO).map(([k, v]) =>
        `<div class="legend-row">${icon(v.icon, 20)}<div><b>${v.label}</b><br><span>${v.blurb}</span></div></div>`).join('')}
      <h3>Your deck (${run.deck.length})</h3>
      <p class="dim small">${deckSummary(run)}</p>
      <h3>Relics</h3>
      <p class="dim small">${run.relics.length ? run.relics.map((id) => RELICS[id].name).join(' · ') : 'None yet — elites and smugglers carry them.'}</p>
    </aside>
  </section>`;
}

export function deckSummary(run) {
  const counts = {};
  for (const c of run.deck) {
    const name = CARDS[c.id].name + (c.upgraded ? '+' : '');
    counts[name] = (counts[name] || 0) + 1;
  }
  return Object.entries(counts).map(([n, c]) => `${n} ×${c}`).join(' · ');
}

export function combatView(run) {
  const c = run.combat;
  const enemies = c.enemies.map((e, i) => {
    if (e.dead) return `<div class="enemy dead">${enemyArt(e.kind, e.hue)}<div class="enemy-name">${e.name}</div></div>`;
    const targetable = c.selected >= 0 && cardDef(c.hand[c.selected].id).target === 'enemy';
    return `<div class="enemy ${targetable ? 'targetable' : ''} ${e.flash ? 'flash' : ''}"
        data-action="enemy" data-index="${i}" title="${e.name}">
      ${intentBadge(e)}
      ${enemyArt(e.kind, e.hue)}
      <div class="enemy-name">${e.name}</div>
      <div class="enemy-hp"><i style="width:${e.hp / e.maxHp * 100}%"></i><span>${e.hp}/${e.maxHp}</span></div>
      ${statusChips(e)}
    </div>`;
  }).join('');
  const hand = c.hand.map((card, i) => {
    const def = cardDef(card.id, card.upgraded);
    return cardHtml(card, {
      action: 'card', index: i, keyHint: i + 1,
      selected: c.selected === i, unplayable: def.cost > c.energy || c.over,
    });
  }).join('');
  const keeperChips = statusChips({ smolder: 0, exposed: c.exposed, drenched: c.drenched, kindled: c.kindled, block: 0 });
  const fxHtml = c.fx.map((f) => `<span class="fx fx-${f.kind} fx-t${f.target}">${esc(f.text)}</span>`).join('');
  return `<section class="screen combat-screen ${c.nodeType === 'boss' ? 'boss-fight' : ''}">
    <div class="scene">
      <div class="lighthouse"><i class="beam"></i></div>
      <div class="keeper">
        ${keeperArt()}
        <div class="keeper-name">The Keeper</div>
        <div class="enemy-hp keeper-hp"><i style="width:${run.hp / run.maxHp * 100}%"></i><span>${run.hp}/${run.maxHp}</span></div>
        ${c.block ? `<div class="block-badge">${icon('shield', 20)} ${c.block} Block</div>` : ''}
        ${keeperChips}
      </div>
      <div class="enemies">${enemies}</div>
      <div class="fx-layer">${fxHtml}</div>
      <div class="turn-banner">Turn ${c.turn} · ${c.nodeType === 'boss' ? 'THE STORM LEVIATHAN' : c.nodeType === 'elite' ? 'ELITE' : 'Battle'}</div>
      <div class="combat-log">${c.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    </div>
    <div class="hand-bar">
      <div class="piles">
        <div class="pile draw" title="Draw pile">${icon('lamp', 22)}<b>${c.drawPile.length}</b><span>DECK</span></div>
        <div class="energy" title="Energy">${c.energy}<small>/${c.maxEnergy}</small><span>ENERGY</span></div>
      </div>
      <div class="hand">${hand || '<p class="dim">No cards in hand.</p>'}</div>
      <div class="piles">
        <div class="pile" title="Discard pile"><b>${c.discardPile.length}</b><span>DISCARD</span></div>
        <div class="pile" title="Exhaust pile"><b>${c.exhaustPile.length}</b><span>EXHAUST</span></div>
        <button class="end-turn" data-action="end-turn" ${c.over ? 'disabled' : ''}>End Turn<span>E</span></button>
      </div>
    </div>
    ${c.selected >= 0 ? '<div class="target-hint">Choose a target — or press the number again to cancel</div>' : ''}
  </section>`;
}

export function rewardView(run) {
  const r = run.reward;
  return `<section class="screen reward-screen">
    <h2>${r.title}</h2>
    <p class="reward-sub">${r.gold ? `You pry <b>${r.gold} gold</b> from the wreckage. ` : ''}
      ${r.relic ? `Relic claimed: <b>${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text} ` : ''}
      Add one card to your deck:</p>
    <div class="reward-cards">${r.cards.map((card, i) =>
      cardHtml(card, { action: 'reward-card', index: i, big: true, keyHint: i + 1 })).join('')}</div>
    <button class="cta ghost" data-action="reward-skip">Skip — keep the deck lean</button>
  </section>`;
}

export function restView(run) {
  const upgradable = run.deck.map((c, i) => ({ c, i })).filter(({ c }) => !c.upgraded);
  return `<section class="screen rest-screen">
    <h2>${icon('lamp', 30)} The Lamp Room</h2>
    <p class="reward-sub">Dry socks, hot tea, a moment out of the wind. Choose one:</p>
    <div class="choice-row">
      <button class="choice" data-action="rest-heal">${icon('heart', 34)}
        <b>Rest</b><span>Heal ${Math.round(run.maxHp * 0.3)} HP (30% of max)</span></button>
      <button class="choice" data-action="rest-upgrade" ${upgradable.length ? '' : 'disabled'}>${icon('up', 34)}
        <b>Tend the Lamp</b><span>Upgrade a card forever</span></button>
    </div>
    ${run.upgradePick ? `<p class="reward-sub">Which card burns brighter?</p>
      <div class="reward-cards small-cards">${upgradable.slice(0, 10).map(({ c, i }) =>
        cardHtml({ id: c.id, upgraded: true }, { action: 'upgrade-card', index: i })).join('')}</div>` : ''}
  </section>`;
}

export function shopView(run) {
  const s = run.shopStock;
  return `<section class="screen shop-screen">
    <h2>${icon('coin', 30)} The Smuggler's Raft</h2>
    <p class="reward-sub">"Lamp oil, sharp things, shiny things. Gold only, keeper." You carry <b>${run.gold} gold</b>.</p>
    <div class="reward-cards">${s.cards.map((item, i) => item.sold
      ? '<div class="sold-slot">SOLD</div>'
      : cardHtml(item.card, { action: 'buy-card', index: i, big: true, price: item.price })).join('')}
    </div>
    <div class="choice-row">
      ${s.relic && !s.relic.sold ? `<button class="choice" data-action="buy-relic">${icon(RELICS[s.relic.id].icon, 30)}
        <b>${RELICS[s.relic.id].name} — ${s.relic.price} gold</b><span>${RELICS[s.relic.id].text}</span></button>` : ''}
      <button class="choice" data-action="buy-heal">${icon('heart', 30)}
        <b>Hot meal — 40 gold</b><span>Heal 20 HP</span></button>
      <button class="choice" data-action="buy-remove">${icon('sword', 30)}
        <b>Cut a card — 60 gold</b><span>Remove a card from your deck</span></button>
      <button class="choice" data-action="leave-shop">${icon('wave', 30)}
        <b>Back to the causeway</b><span>Leave the raft</span></button>
    </div>
    ${run.removePick ? `<p class="reward-sub">Which card goes overboard?</p>
      <div class="reward-cards small-cards">${run.deck.slice(0, 12).map((c, i) =>
        cardHtml(c, { action: 'remove-card', index: i })).join('')}</div>` : ''}
  </section>`;
}

export function eventView(run) {
  const e = run.eventState;
  return `<section class="screen event-screen">
    <h2>${icon('wave', 30)} ${e.title}</h2>
    <p class="event-text">${e.text}</p>
    ${e.result ? `<p class="event-result">${e.result}</p>
      <button class="cta" data-action="event-leave">Walk on</button>`
    : `<div class="choice-row">${e.choices.map((ch, i) =>
        `<button class="choice" data-action="event-choice" data-index="${i}"><b>${ch.label}</b><span>${ch.hint}</span></button>`).join('')}
      </div>`}
  </section>`;
}

export function endView(run) {
  const s = run.stats;
  return `<section class="screen end-screen ${run.won ? 'won' : 'lost'}">
    <div class="title-lamp">${keeperArt()}</div>
    <h1>${run.won ? 'DAWN BREAKS' : 'THE LAMP GOES OUT'}</h1>
    <p class="tagline">${run.won
      ? 'The Leviathan sinks beneath a calming sea. Ships will find their way home tonight — because you kept the light.'
      : 'The storm takes the causeway, the lamp, and the keeper. Somewhere, a ship turns toward the rocks…'}</p>
    <div class="end-stats">
      <span>Battles won <b>${s.battles}</b></span><span>Cards played <b>${s.cardsPlayed}</b></span>
      <span>Damage dealt <b>${s.damageDealt}</b></span><span>Gold earned <b>${s.goldEarned}</b></span>
      <span>Deck size <b>${run.deck.length}</b></span><span>Relics <b>${run.relics.length}</b></span>
    </div>
    <button class="cta" data-action="restart">Light the lamp again (R)</button>
  </section>`;
}

export function deckOverlay(run) {
  const sorted = run.deck.slice().sort((a, b) => CARDS[a.id].cost - CARDS[b.id].cost);
  return `<div class="overlay"><div class="overlay-box">
    <h2>Your deck (${run.deck.length} cards)</h2>
    <div class="deck-grid">${sorted.map((c) => cardHtml(c, {})).join('')}</div>
    <button class="cta" data-action="close-overlay">Close (D)</button></div></div>`;
}

export function helpOverlay() {
  return `<div class="overlay"><div class="overlay-box help">
    <h2>How to keep the light</h2>
    <p><b>Goal.</b> Climb the map to the Storm Leviathan and defeat it. If your HP hits 0, the run ends.</p>
    <p><b>Combat.</b> Each turn you draw 5 cards and get 3 Energy. Click a card (or press 1–9);
      targeted cards then ask for an enemy. Block absorbs damage and fades next turn.
      The badge over each enemy is its <b>intent</b> — sword = attack damage, shield = it will
      gain Block, arrow = it grows stronger, droplet = it weakens you. Plan around it, then End Turn (E).</p>
    <p><b>Statuses.</b> Smolder burns at the end of the round. Exposed takes +50% damage.
      Drenched deals −25% damage. Kindled adds damage to every attack.</p>
    <p><b>The climb.</b> Battles pay gold and a choice of 1 card from 3. Elites drop relics.
      Lamp Rooms heal or upgrade. The Smuggler sells cards, relics, meals and card removal.
      Strange Tides are gambles. A lean deck of strong cards beats a fat deck of weak ones.</p>
    <button class="cta" data-action="close-overlay">Back to the storm (H)</button></div></div>`;
}

export { livingEnemies };
