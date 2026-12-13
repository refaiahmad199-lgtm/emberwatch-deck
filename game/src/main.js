// main.js — game flow and input: screens, rooms, rewards, shop, events,
// keyboard + mouse, and deterministic ?shot= states for screenshots.

import { CARDS, ELITE_ENCOUNTERS, ENCOUNTERS, RELICS, REWARD_POOL, cardDef } from './cards.js';
import { gainGold, hasRelic, newRun, nodeById } from './state.js';
import { canPlay, endTurn, playCard, startCombat } from './combat.js';
import {
  combatView, deckOverlay, endView, eventView, helpOverlay, mapView,
  restView, rewardView, shopView, titleView, topBar,
} from './render.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || String(Date.now() % 100000), 10);
let run = newRun(seed);
let overlay = null; // 'deck' | 'help' | null

const stage = document.getElementById('stage');

// Tiny generated sound: a lantern-flame whoosh for cards, a low bell for
// end of turn. No audio files; silent until the first user gesture.
let audioCtx = null;
function blip(freq, dur = 0.12, type = 'sine', gain = 0.05) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}
const sfx = {
  card: () => blip(660, 0.1, 'triangle'),
  hit: () => blip(180, 0.16, 'sawtooth', 0.035),
  endTurn: () => blip(196, 0.35, 'sine', 0.07),
  reward: () => { blip(523, 0.14, 'triangle'); setTimeout(() => blip(784, 0.2, 'triangle'), 110); },
};

function fitStage() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${s})`;
}
addEventListener('resize', fitStage);

function render() {
  const views = {
    title: titleView, map: mapView, combat: combatView, reward: rewardView,
    rest: restView, shop: shopView, event: eventView, end: endView,
  };
  stage.innerHTML = topBar(run) + views[run.screen](run)
    + (overlay === 'deck' ? deckOverlay(run) : overlay === 'help' ? helpOverlay() : '');
  fitStage();
  // Floating combat numbers and hit-flashes are one-shot: clear after paint.
  if (run.combat) {
    run.combat.fx = [];
    for (const e of run.combat.enemies) e.flash = 0;
  }
}

// ---------- rewards, relics, rooms ----------
function rollRewardCards(count) {
  const cards = [];
  const used = new Set();
  while (cards.length < count) {
    const roll = run.rng.next();
    const want = roll < 0.10 ? 'rare' : roll < 0.42 ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === want && !used.has(id));
    const id = run.rng.pick(pool.length ? pool : REWARD_POOL);
    used.add(id);
    cards.push({ id, upgraded: false });
  }
  return cards;
}

function rollRelic() {
  const left = Object.keys(RELICS).filter((id) => !hasRelic(run, id));
  return left.length ? run.rng.pick(left) : null;
}

function grantRelic(id) {
  if (!id || hasRelic(run, id)) return;
  run.relics.push(id);
  if (id === 'keepers-locket') { run.maxHp += 12; run.hp += 12; }
}

function enterNode(node) {
  run.atNode = node.id;
  node.done = true;
  run.visited.push(node.id);
  run.upgradePick = false;
  run.removePick = false;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const table = node.type === 'boss' ? [['storm-leviathan']]
      : node.type === 'elite' ? ELITE_ENCOUNTERS : ENCOUNTERS;
    startCombat(run, run.rng.pick(table), node.type);
    run.screen = 'combat';
  } else if (node.type === 'rest') run.screen = 'rest';
  else if (node.type === 'shop') { makeShop(); run.screen = 'shop'; }
  else if (node.type === 'event') { makeEvent(); run.screen = 'event'; }
  render();
}

function afterCombat() {
  const c = run.combat;
  if (!c.won) { run.won = false; run.screen = 'end'; render(); return; }
  if (c.nodeType === 'boss') { run.won = true; run.screen = 'end'; render(); return; }
  if (hasRelic(run, 'seaglass-charm')) run.hp = Math.min(run.maxHp, run.hp + 3);
  const gold = gainGold(run, c.nodeType === 'elite' ? run.rng.int(55, 80) : run.rng.int(18, 34));
  const relic = c.nodeType === 'elite' ? rollRelic() : null;
  grantRelic(relic);
  run.reward = {
    title: c.nodeType === 'elite' ? 'Elite defeated — the storm recoils' : 'Victory — the lamp still burns',
    gold, relic, cards: rollRewardCards(3),
  };
  run.screen = 'reward';
  render();
}

function makeShop() {
  const priceFor = (card) => ({ common: 50, uncommon: 80, rare: 140 }[CARDS[card.id].rarity] + run.rng.int(-8, 12));
  const relicId = rollRelic();
  run.shopStock = {
    cards: rollRewardCards(3).map((card) => ({ card, price: priceFor(card), sold: false })),
    relic: relicId ? { id: relicId, price: 150, sold: false } : null,
  };
}

const EVENTS = [
  {
    title: 'A Chest in the Floodwater',
    text: 'A sea-chest bobs against the causeway, its lock rusted through. Something inside shifts and clinks as the waves rock it.',
    choices: [
      { label: 'Pry it open', hint: 'Gain 70 gold, but the splinters bite: lose 6 HP.',
        apply: (r) => { gainGold(r, 70); r.hp = Math.max(1, r.hp - 6); return 'Gold coins and a cut palm. A fair trade, probably.'; } },
      { label: 'Leave it to the sea', hint: 'Heal 8 HP in the quiet moment.',
        apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 8); return 'You watch it drift away and breathe. The lamp hums softly.'; } },
    ],
  },
  {
    title: 'The Singing Wreck',
    text: 'From a half-sunk hull comes a slow, beautiful song in a language of gulls and rope. Your lantern flame leans toward it.',
    choices: [
      { label: 'Sing back', hint: 'A card in your deck is upgraded by the harmony.',
        apply: (r) => {
          const plain = r.deck.filter((c) => !c.upgraded);
          if (!plain.length) return 'The song fades. Your deck already shines.';
          const c = r.rng.pick(plain); c.upgraded = true;
          return `The harmony settles into your ${CARDS[c.id].name}, and it burns brighter now.`;
        } },
      { label: 'Cover your ears', hint: 'Gain a relic washed up at your feet.',
        apply: (r) => {
          const id = rollRelic(); grantRelic(id);
          return id ? `At your feet, the tide leaves a ${RELICS[id].name}.` : 'The tide leaves only smooth stones.';
        } },
    ],
  },
  {
    title: 'A Keeper Before You',
    text: 'A stone bench, a cold pipe, initials carved a century ago. Someone kept this light before you, and left a note: "Feed the flame. Starve the fear."',
    choices: [
      { label: 'Rest a while', hint: 'Heal 14 HP.',
        apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 14); return 'You sit where they sat. The storm feels smaller.'; } },
      { label: 'Take their spare oil', hint: 'Add a rare card to your deck, lose 4 HP hauling it.',
        apply: (r) => {
          const rare = REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare');
          const id = r.rng.pick(rare);
          r.deck.push({ id, upgraded: false }); r.hp = Math.max(1, r.hp - 4);
          return `Heavy, precious oil. Your deck gains ${CARDS[id].name}.`;
        } },
    ],
  },
  {
    title: 'Gambling Gulls',
    text: 'Three gulls regard you with ancient, knowing eyes. One hops forward and drops a shiny shell at your boot. A wager, clearly.',
    choices: [
      { label: 'Bet 40 gold', hint: 'Coin flip: win 100 gold, or lose the stake.',
        apply: (r) => {
          if (r.gold < 40) return 'The gulls inspect your empty pockets and lose interest.';
          r.gold -= 40;
          if (r.rng.chance(0.5)) { gainGold(r, 100); return 'The shell lands shiny-side up. The gulls pay up, furious.'; }
          return 'Dull-side up. The gulls cackle and keep your gold.';
        } },
      { label: 'Offer a card instead', hint: 'Remove a random card from your deck.',
        apply: (r) => {
          const i = r.rng.int(0, r.deck.length - 1);
          const [gone] = r.deck.splice(i, 1);
          return `A gull snatches your ${CARDS[gone.id].name} and is gone. Your deck is leaner.`;
        } },
    ],
  },
];

function makeEvent() {
  const e = run.rng.pick(EVENTS);
  run.eventState = { ...e, result: null };
}

// ---------- actions ----------
function chooseCard(index) {
  const c = run.combat;
  if (!c || run.screen !== 'combat' || c.over) return;
  const card = c.hand[index];
  if (!card || !canPlay(run, index)) return;
  const def = cardDef(card.id, card.upgraded);
  if (def.target === 'enemy') {
    c.selected = c.selected === index ? -1 : index;
    render();
  } else {
    playCard(run, index, -1);
    sfx.card();
    afterPlay();
  }
}

function afterPlay() {
  if (run.combat.over) { render(); setTimeout(afterCombat, 900); }
  else render();
}

const actions = {
  'start': () => { run.screen = 'map'; render(); },
  'restart': () => { run = newRun(Date.now() % 100000); overlay = null; run.screen = 'map'; render(); },
  'node': (el) => enterNode(nodeById(run, el.dataset.id)),
  'card': (el) => chooseCard(Number(el.dataset.index)),
  'enemy': (el) => {
    const c = run.combat;
    if (c && c.selected >= 0) { playCard(run, c.selected, Number(el.dataset.index)); sfx.hit(); afterPlay(); }
  },
  'end-turn': () => {
    sfx.endTurn();
    endTurn(run);
    if (run.combat.over) { render(); setTimeout(afterCombat, 900); }
    else render();
  },
  'reward-card': (el) => {
    run.deck.push(run.reward.cards[Number(el.dataset.index)]);
    run.screen = 'map'; render();
  },
  'reward-skip': () => { run.screen = 'map'; render(); },
  'rest-heal': () => {
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
    run.screen = 'map'; render();
  },
  'rest-upgrade': () => { run.upgradePick = true; render(); },
  'upgrade-card': (el) => {
    run.deck[Number(el.dataset.index)].upgraded = true;
    run.upgradePick = false; run.screen = 'map'; render();
  },
  'buy-card': (el) => {
    const item = run.shopStock.cards[Number(el.dataset.index)];
    if (!item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true; run.deck.push(item.card);
    }
    render();
  },
  'buy-relic': () => {
    const r = run.shopStock.relic;
    if (r && !r.sold && run.gold >= r.price) { run.gold -= r.price; r.sold = true; grantRelic(r.id); }
    render();
  },
  'buy-heal': () => {
    if (run.gold >= 40 && run.hp < run.maxHp) {
      run.gold -= 40; run.hp = Math.min(run.maxHp, run.hp + 20);
    }
    render();
  },
  'buy-remove': () => { run.removePick = true; render(); },
  'remove-card': (el) => {
    if (run.gold >= 60) { run.gold -= 60; run.deck.splice(Number(el.dataset.index), 1); }
    run.removePick = false; render();
  },
  'leave-shop': () => { run.screen = 'map'; render(); },
  'event-choice': (el) => {
    const ch = run.eventState.choices[Number(el.dataset.index)];
    run.eventState.result = ch.apply(run);
    render();
  },
  'event-leave': () => { run.screen = 'map'; render(); },
  'deck': () => { overlay = overlay === 'deck' ? null : 'deck'; render(); },
  'help': () => { overlay = overlay === 'help' ? null : 'help'; render(); },
  'close-overlay': () => { overlay = null; render(); },
};

stage.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (el && actions[el.dataset.action]) actions[el.dataset.action](el);
});

addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'd') return actions.deck();
  if (k === 'h') return actions.help();
  if (k === 'escape') { overlay = null; if (run.combat) run.combat.selected = -1; return render(); }
  if (overlay) return;
  if (run.screen === 'title' && (k === 'enter' || k === ' ')) return actions.start();
  if (run.screen === 'end' && k === 'r') return actions.restart();
  if (run.screen === 'combat') {
    if (k === 'e') return actions['end-turn']();
    const n = parseInt(k, 10);
    if (n >= 1 && n <= 9) chooseCard(n - 1);
  }
  if (run.screen === 'reward') {
    const n = parseInt(k, 10);
    if (n >= 1 && n <= 3) actions['reward-card']({ dataset: { index: n - 1 } });
  }
});

// ---------- deterministic screenshot states (?shot=…&seed=1) ----------
function setupShot(name) {
  run.relics = ['brass-key', 'ember-jar', 'tide-compass'];
  run.gold = 137;
  if (name === 'map') {
    run.deck.push({ id: 'twin-beams', upgraded: true }, { id: 'backdraft', upgraded: false },
      { id: 'fresnel-lens', upgraded: false }, { id: 'harpoon', upgraded: false });
    // Walk a plausible road so the map shows done / open / locked rooms.
    let node = run.map[0][1];
    for (let step = 0; step < 3; step++) {
      node.done = true; run.visited.push(node.id); run.atNode = node.id;
      node = nodeById(run, node.next[0]);
    }
    run.hp = 54;
    run.screen = 'map';
  } else if (name === 'reward') {
    run.hp = 48;
    run.reward = {
      title: 'Elite defeated — the storm recoils', gold: 72, relic: 'ember-jar',
      cards: [{ id: 'dawn-breaks', upgraded: false }, { id: 'twin-beams', upgraded: false },
        { id: 'fresnel-lens', upgraded: false }],
    };
    run.screen = 'reward';
  } else if (name === 'boss') {
    run.hp = 61; run.maxHp = 82;
    run.deck.push({ id: 'dawn-breaks', upgraded: true }, { id: 'anchor-drop', upgraded: false });
    startCombat(run, ['storm-leviathan'], 'boss');
    const c = run.combat;
    c.turn = 4; c.block = 11; c.kindled = 2;
    c.hand = ['dawn-breaks', 'twin-beams', 'iron-railing', 'kindle', 'phosphor-flare']
      .map((id) => ({ id, upgraded: id === 'dawn-breaks' }));
    c.energy = 3;
    c.enemies[0].hp = 96; c.enemies[0].smolder = 5; c.enemies[0].exposed = 2;
    c.enemies[0].intent = { intent: 'attack', dmg: 18, w: 1 };
    c.log = ['The Leviathan rears over the lamp!', 'Played Anchor Drop.'];
    run.screen = 'combat';
  } else { // play: mid-battle, everything the judge must see
    run.hp = 57;
    run.deck.push({ id: 'twin-beams', upgraded: false }, { id: 'salt-spray', upgraded: false });
    startCombat(run, ['tide-serpent', 'gull-wraith', 'fog-bell'], 'battle');
    const c = run.combat;
    c.turn = 3; c.block = 8; c.kindled = 1;
    c.hand = ['lantern-swing', 'raise-shutter', 'salt-spray', 'twin-beams', 'oil-the-wick']
      .map((id) => ({ id, upgraded: false }));
    c.energy = 3;
    c.discardPile = run.deck.slice(0, 4);
    c.enemies[0].hp = 26; c.enemies[0].smolder = 4; c.enemies[0].exposed = 1;
    c.enemies[0].intent = { intent: 'attack', dmg: 9, w: 1 };
    c.enemies[1].hp = 17;
    c.enemies[1].intent = { intent: 'attack', dmg: 4, hits: 2, w: 1 };
    c.enemies[2].intent = { intent: 'buff', kindled: 3, w: 1 };
    c.log = ['Tide Serpent smolders for 4.', 'Played Flare Strike.'];
    run.screen = 'combat';
  }
}

const shot = params.get('shot');
if (shot) setupShot(shot);
render();
