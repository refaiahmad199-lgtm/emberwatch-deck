// combat.js — turn-based card combat: hand, energy, piles, block, statuses
// (Smolder burns each turn, Exposed takes +50%, Drenched deals -25%,
// Kindled adds damage) and enemy intents you can read before they hit.

import { ENEMIES, cardDef } from './cards.js';
import { hasRelic } from './state.js';

export function startCombat(run, enemyIds, nodeType) {
  const rng = run.rng;
  const enemies = enemyIds.map((id) => {
    const def = ENEMIES[id];
    const hp = rng.int(def.hp[0], def.hp[1]);
    return {
      id, name: def.name, kind: def.kind, hue: def.hue,
      hp, maxHp: hp, block: 0,
      smolder: hasRelic(run, 'ember-jar') ? 3 : 0,
      exposed: 0, drenched: 0, kindled: 0,
      intent: null, flash: 0,
    };
  });
  run.combat = {
    nodeType, enemies, turn: 0,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: 3, block: 0,
    kindled: 0, drenched: 0, exposed: 0,
    powers: { blockPerTurn: 0, extraEnergy: 0, extraDraw: 0, blockOnAttack: 0 },
    firstAttackBonus: hasRelic(run, 'iron-bell-clapper') ? 6 : 0,
    selected: -1, log: [], fx: [], over: false, won: false, busy: false,
  };
  if (hasRelic(run, 'brass-key')) run.combat.block = 6;
  for (const e of enemies) rollIntent(run, e);
  startPlayerTurn(run);
  log(run, nodeType === 'boss' ? 'The Storm Leviathan rises over the lamp!' : 'Storm creatures close in!');
}

export function log(run, text) {
  run.combat.log.unshift(text);
  run.combat.log = run.combat.log.slice(0, 5);
}

function fx(run, kind, target, text) { run.combat.fx.push({ kind, target, text, id: Math.random() }); }

export function rollIntent(run, enemy) {
  const moves = ENEMIES[enemy.id].moves;
  const total = moves.reduce((s, m) => s + m.w, 0);
  let roll = run.rng.next() * total;
  for (const m of moves) { roll -= m.w; if (roll <= 0) { enemy.intent = { ...m }; return; } }
  enemy.intent = { ...moves[0] };
}

// What an intent will actually do, after Kindled / Drenched — shown to the player.
export function intentDamage(enemy) {
  if (!enemy.intent || enemy.intent.intent !== 'attack') return 0;
  let dmg = enemy.intent.dmg + enemy.kindled;
  if (enemy.drenched > 0) dmg = Math.floor(dmg * 0.75);
  return dmg;
}

export function startPlayerTurn(run) {
  const c = run.combat;
  c.turn += 1;
  c.block = c.turn === 1 ? c.block : 0;
  if (c.powers.blockPerTurn) c.block += c.powers.blockPerTurn;
  c.maxEnergy = 3 + c.powers.extraEnergy;
  c.energy = c.maxEnergy;
  c.selected = -1;
  let draw = 5 + c.powers.extraDraw;
  if (c.turn === 1 && hasRelic(run, 'tide-compass')) draw += 1;
  drawCards(run, draw);
}

export function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = run.rng.shuffle(c.discardPile);
      c.discardPile = [];
      log(run, 'Discard pile shuffled back into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

function dealDamage(run, enemy, raw, source) {
  const c = run.combat;
  let dmg = raw;
  if (enemy.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const through = dmg - blocked;
  enemy.hp -= through;
  enemy.flash = 1;
  run.stats.damageDealt += through;
  fx(run, 'hit', c.enemies.indexOf(enemy), through > 0 ? `-${through}` : 'Blocked');
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0;
    log(run, `${enemy.name} dissolves into sea-spray!`);
    fx(run, 'die', c.enemies.indexOf(enemy), 'Down!');
  }
  return through;
}

export function livingEnemies(run) { return run.combat.enemies.filter((e) => !e.dead); }

export function canPlay(run, handIndex) {
  const c = run.combat;
  const card = c.hand[handIndex];
  if (!card || c.over || c.busy) return false;
  return cardDef(card.id, card.upgraded).cost <= c.energy;
}

// Play hand[handIndex] at targetIndex (enemy index; ignored for self/all cards).
export function playCard(run, handIndex, targetIndex) {
  const c = run.combat;
  const card = c.hand[handIndex];
  if (!card || !canPlay(run, handIndex)) return false;
  const def = cardDef(card.id, card.upgraded);
  const f = def.fx;
  c.energy -= def.cost;
  c.hand.splice(handIndex, 1);
  c.selected = -1;
  run.stats.cardsPlayed += 1;

  const targets = def.target === 'all' ? livingEnemies(run)
    : def.target === 'enemy' ? [c.enemies[targetIndex]].filter((e) => e && !e.dead) : [];
  if (def.target === 'enemy' && targets.length === 0) { // fizzle guard: refund
    c.energy += def.cost; c.hand.splice(handIndex, 0, card); return false;
  }

  if (f.dmg) {
    let hits = f.hits || 1;
    if (f.chainBonus && livingEnemies(run).length >= 3) hits = 2;
    for (let h = 0; h < hits; h++) {
      for (const e of targets) {
        let dmg = f.dmg + c.kindled;
        if (c.firstAttackBonus && def.type === 'attack') { dmg += c.firstAttackBonus; c.firstAttackBonus = 0; }
        if (c.drenched > 0) dmg = Math.floor(dmg * 0.75);
        dealDamage(run, e, dmg, def.name);
      }
    }
  }
  for (const e of targets) {
    if (f.smolder) { e.smolder += f.smolder; fx(run, 'status', c.enemies.indexOf(e), `Smolder ${e.smolder}`); }
    if (f.exposed) e.exposed += f.exposed;
    if (f.drenched) e.drenched += f.drenched;
    if (f.tripleSmolder) { e.smolder *= 3; fx(run, 'status', c.enemies.indexOf(e), `Smolder ${e.smolder}!`); }
    if (f.drawIfSmolder && e.smolder > 0) drawCards(run, f.drawIfSmolder);
  }
  if (f.block) { c.block += f.block; fx(run, 'block', -1, `+${f.block} Block`); }
  if (f.blockPerKindled) c.block += c.kindled * f.blockPerKindled;
  if (f.kindled) { c.kindled += f.kindled; fx(run, 'status', -1, `Kindled ${c.kindled}`); }
  if (f.energy) c.energy += f.energy;
  if (f.draw) drawCards(run, f.draw);
  if (f.heal) { run.hp = Math.min(run.maxHp, run.hp + f.heal); fx(run, 'heal', -1, `+${f.heal} HP`); }
  if (f.selfHurt) hurtKeeper(run, f.selfHurt, true);
  if (f.powerBlock) c.powers.blockPerTurn += f.powerBlock;
  if (f.powerEnergy) { c.powers.extraEnergy += f.powerEnergy; c.energy += f.powerEnergy; }
  if (f.powerDraw) c.powers.extraDraw += f.powerDraw;
  if (f.powerBlockOnAttack) c.powers.blockOnAttack += f.powerBlockOnAttack;
  if (def.type === 'attack' && c.powers.blockOnAttack) c.block += c.powers.blockOnAttack;

  if (f.exhaust || def.type === 'power') c.exhaustPile.push(card);
  else c.discardPile.push(card);
  log(run, `Played ${def.name}.`);
  checkCombatEnd(run);
  return true;
}

export function hurtKeeper(run, raw, ignoreBlock = false) {
  const c = run.combat;
  let dmg = raw;
  if (hasRelic(run, 'oilskin-coat') && !ignoreBlock) dmg = Math.max(0, dmg - 1);
  if (!ignoreBlock) {
    const blocked = Math.min(c.block, dmg);
    c.block -= blocked; dmg -= blocked;
  }
  run.hp -= dmg;
  fx(run, 'hurt', -1, dmg > 0 ? `-${dmg}` : 'Blocked');
  if (run.hp <= 0) { run.hp = 0; c.over = true; c.won = false; }
  return dmg;
}

// End turn: discard hand, enemies act on their intents, statuses tick.
export function endTurn(run) {
  const c = run.combat;
  if (c.over || c.busy) return;
  c.discardPile.push(...c.hand);
  c.hand = [];
  c.selected = -1;

  for (const e of livingEnemies(run)) {
    if (e.smolder > 0) {
      e.hp -= e.smolder;
      fx(run, 'burn', c.enemies.indexOf(e), `-${e.smolder} burn`);
      log(run, `${e.name} smolders for ${e.smolder}.`);
      e.smolder = Math.max(0, e.smolder - 1);
      if (e.hp <= 0) { e.dead = true; e.hp = 0; log(run, `${e.name} burns away!`); continue; }
    }
    const m = e.intent;
    if (!m) continue;
    if (m.intent === 'attack') {
      const per = intentDamage(e);
      for (let h = 0; h < (m.hits || 1); h++) hurtKeeper(run, per);
      log(run, `${e.name} hits for ${per}${m.hits ? ` x${m.hits}` : ''}.`);
    } else if (m.intent === 'defend') {
      e.block += m.block; log(run, `${e.name} hardens its shell (+${m.block} Block).`);
    } else if (m.intent === 'buff') {
      e.kindled += m.kindled; log(run, `${e.name} gathers storm-strength (+${m.kindled}).`);
    } else if (m.intent === 'debuff') {
      if (m.drenched) { c.drenched += m.drenched; log(run, `${e.name} drenches you — attacks weakened.`); }
      if (m.exposed) { c.exposed += m.exposed; log(run, `${e.name} marks you Exposed.`); }
    }
    if (c.over) return;
  }

  // Statuses fade by one each round.
  for (const e of c.enemies) {
    e.exposed = Math.max(0, e.exposed - 1);
    e.drenched = Math.max(0, e.drenched - 1);
    e.block = 0;
    if (!e.dead) rollIntent(run, e);
  }
  c.drenched = Math.max(0, c.drenched - 1);
  c.exposed = Math.max(0, c.exposed - 1);
  checkCombatEnd(run);
  if (!c.over) startPlayerTurn(run);
}

export function checkCombatEnd(run) {
  const c = run.combat;
  if (livingEnemies(run).length === 0 && !c.over) {
    c.over = true; c.won = true;
    run.stats.battles += 1;
    log(run, 'The way is clear. The lamp still burns.');
  }
}
