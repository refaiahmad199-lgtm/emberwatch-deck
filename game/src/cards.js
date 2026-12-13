// cards.js — every card, relic and storm-creature in Emberwatch, as plain data.
// Effects are read by combat.js; art keys are drawn by render.js (no images).

export const STARTER_DECK = [
  'flare-strike', 'flare-strike', 'flare-strike', 'flare-strike',
  'raise-shutter', 'raise-shutter', 'raise-shutter', 'raise-shutter',
  'oil-the-wick', 'lantern-swing',
];

export const CARDS = {
  'flare-strike': { name: 'Flare Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', art: 'flare',
    text: 'Deal 6 damage.', fx: { dmg: 6 }, up: { dmg: 9 } },
  'raise-shutter': { name: 'Raise Shutter', cost: 1, type: 'skill', rarity: 'starter', target: 'self', art: 'shutter',
    text: 'Gain 5 Block.', fx: { block: 5 }, up: { block: 8 } },
  'oil-the-wick': { name: 'Oil the Wick', cost: 0, type: 'skill', rarity: 'starter', target: 'self', art: 'oil',
    text: 'Gain 1 Energy. Exhaust.', fx: { energy: 1, exhaust: true }, up: { energy: 2 } },
  'lantern-swing': { name: 'Lantern Swing', cost: 2, type: 'attack', rarity: 'starter', target: 'enemy', art: 'lantern',
    text: 'Deal 10 damage. Apply 2 Smolder.', fx: { dmg: 10, smolder: 2 }, up: { dmg: 14, smolder: 3 } },

  'ember-jab': { name: 'Ember Jab', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', art: 'ember',
    text: 'Deal 4 damage.', fx: { dmg: 4 }, up: { dmg: 6 } },
  'tide-wall': { name: 'Tide Wall', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'wave',
    text: 'Gain 7 Block.', fx: { block: 7 }, up: { block: 10 } },
  'kindle': { name: 'Kindle', cost: 1, type: 'power', rarity: 'common', target: 'self', art: 'flame',
    text: 'Gain 2 Kindled (attacks deal +2).', fx: { kindled: 2 }, up: { kindled: 3 } },
  'salt-spray': { name: 'Salt Spray', cost: 1, type: 'attack', rarity: 'common', target: 'all', art: 'spray',
    text: 'Deal 4 damage to ALL enemies. Apply 1 Exposed.', fx: { dmg: 4, exposed: 1 }, up: { dmg: 6, exposed: 2 } },
  'quick-trim': { name: 'Quick Trim', cost: 0, type: 'skill', rarity: 'common', target: 'self', art: 'scissors',
    text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaust: true }, up: { draw: 3 } },
  'harpoon': { name: 'Harpoon Throw', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'harpoon',
    text: 'Deal 7 damage. Apply 2 Exposed.', fx: { dmg: 7, exposed: 2 }, up: { dmg: 9, exposed: 3 } },
  'tar-pot': { name: 'Tar Pot', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', art: 'tar',
    text: 'Apply 4 Smolder.', fx: { smolder: 4 }, up: { smolder: 6 } },
  'second-wind': { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'wind',
    text: 'Gain 4 Block. Draw 1 card.', fx: { block: 4, draw: 1 }, up: { block: 6, draw: 2 } },
  'gull-scatter': { name: 'Scatter the Gulls', cost: 1, type: 'attack', rarity: 'common', target: 'all', art: 'gull',
    text: 'Deal 5 damage to ALL enemies.', fx: { dmg: 5 }, up: { dmg: 8 } },
  'wet-blanket': { name: 'Wet Blanket', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', art: 'blanket',
    text: 'Apply 2 Drenched. Gain 3 Block.', fx: { drenched: 2, block: 3 }, up: { drenched: 3, block: 5 } },

  'twin-beams': { name: 'Twin Beams', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'beams',
    text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 }, up: { dmg: 5, hits: 2 } },
  'fresnel-lens': { name: 'Fresnel Lens', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', art: 'lens',
    text: 'At the start of your turn, gain 4 Block.', fx: { powerBlock: 4 }, up: { powerBlock: 6 } },
  'backdraft': { name: 'Backdraft', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: 'backdraft',
    text: 'Deal 9 damage to ALL enemies. Apply 2 Smolder to each.', fx: { dmg: 9, smolder: 2 }, up: { dmg: 12, smolder: 3 } },
  'iron-railing': { name: 'Iron Railing', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', art: 'railing',
    text: 'Gain 12 Block.', fx: { block: 12 }, up: { block: 16 } },
  'storm-glass': { name: 'Storm Glass', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'glass',
    text: 'Draw 3 cards. Exhaust.', fx: { draw: 3, exhaust: true }, up: { cost: 0 } },
  'phosphor-flare': { name: 'Phosphor Flare', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'phosphor',
    text: 'Deal 8 damage. If the target is Smoldering, draw 1.', fx: { dmg: 8, drawIfSmolder: 1 }, up: { dmg: 11 } },
  'keepers-ration': { name: "Keeper's Ration", cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'ration',
    text: 'Heal 6 HP. Exhaust.', fx: { heal: 6, exhaust: true }, up: { heal: 9 } },
  'counterweight': { name: 'Counterweight', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', art: 'weight',
    text: 'Gain Block equal to your Kindled x3. Draw 1.', fx: { blockPerKindled: 3, draw: 1 }, up: { blockPerKindled: 4 } },
  'siren-song': { name: 'Siren Song', cost: 2, type: 'skill', rarity: 'uncommon', target: 'all', art: 'siren',
    text: 'Apply 2 Drenched and 2 Exposed to ALL enemies.', fx: { drenched: 2, exposed: 2 }, up: { drenched: 3, exposed: 3 } },
  'chain-lightning': { name: 'Chain Lightning', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: 'chain',
    text: 'Deal 6 damage to ALL enemies, twice if 3+ enemies.', fx: { dmg: 6, chainBonus: true }, up: { dmg: 8 } },

  'dawn-breaks': { name: 'Dawn Breaks', cost: 3, type: 'attack', rarity: 'rare', target: 'all', art: 'dawn',
    text: 'Deal 16 damage to ALL enemies. Heal 4 HP.', fx: { dmg: 16, heal: 4 }, up: { dmg: 20, heal: 6 } },
  'the-great-lamp': { name: 'The Great Lamp', cost: 2, type: 'power', rarity: 'rare', target: 'self', art: 'greatlamp',
    text: 'Gain 1 extra Energy each turn. Draw 1 extra card each turn.', fx: { powerEnergy: 1, powerDraw: 1 }, up: { cost: 1 } },
  'immolate-the-fog': { name: 'Immolate the Fog', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', art: 'fog',
    text: 'Deal 5 damage. Triple the target\'s Smolder.', fx: { dmg: 5, tripleSmolder: true }, up: { dmg: 8 } },
  'anchor-drop': { name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', art: 'anchor',
    text: 'Deal 18 damage. Gain 8 Block.', fx: { dmg: 18, block: 8 }, up: { dmg: 24, block: 10 } },
  'last-match': { name: 'The Last Match', cost: 0, type: 'skill', rarity: 'rare', target: 'self', art: 'match',
    text: 'Gain 2 Energy. Draw 2. Lose 3 HP. Exhaust.', fx: { energy: 2, draw: 2, selfHurt: 3, exhaust: true }, up: { energy: 3 } },
  'beacon-heart': { name: 'Beacon Heart', cost: 1, type: 'power', rarity: 'rare', target: 'self', art: 'heart',
    text: 'Whenever you play an Attack, gain 2 Block.', fx: { powerBlockOnAttack: 2 }, up: { powerBlockOnAttack: 3 } },
};

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

export const RELICS = {
  'brass-key': { name: 'Brass Key', icon: 'key', text: 'Start each combat with 6 Block.' },
  'seaglass-charm': { name: 'Seaglass Charm', icon: 'gem', text: 'Heal 3 HP after each battle.' },
  'oilskin-coat': { name: 'Oilskin Coat', icon: 'coat', text: 'Take 1 less damage from every hit.' },
  'tide-compass': { name: 'Tide Compass', icon: 'compass', text: 'Draw 1 extra card on turn 1.' },
  'ember-jar': { name: 'Ember Jar', icon: 'jar', text: 'Enemies start combat with 3 Smolder.' },
  'gull-feather': { name: 'Gull Feather', icon: 'feather', text: 'Gain 25% more gold.' },
  'iron-bell-clapper': { name: 'Iron Clapper', icon: 'bell', text: 'Your first Attack each combat deals +6.' },
  'keepers-locket': { name: "Keeper's Locket", icon: 'locket', text: '+12 Max HP. Heal 12 now.' },
};

// Storm creatures. moves: weighted intents the keeper can read and plan around.
export const ENEMIES = {
  'gull-wraith': { name: 'Gull Wraith', hp: [24, 30], kind: 'gull', hue: 205,
    moves: [ { intent: 'attack', dmg: 7, w: 3 }, { intent: 'attack', dmg: 4, hits: 2, w: 2 }, { intent: 'buff', kindled: 2, w: 1 } ] },
  'barnacle-brute': { name: 'Barnacle Brute', hp: [40, 48], kind: 'brute', hue: 160,
    moves: [ { intent: 'attack', dmg: 11, w: 3 }, { intent: 'defend', block: 10, w: 2 }, { intent: 'debuff', drenched: 1, w: 1 } ] },
  'tide-serpent': { name: 'Tide Serpent', hp: [34, 42], kind: 'serpent', hue: 190,
    moves: [ { intent: 'attack', dmg: 9, w: 3 }, { intent: 'attack', dmg: 13, w: 1 }, { intent: 'debuff', exposed: 1, w: 2 } ] },
  'fog-bell': { name: 'Fog Bell', hp: [30, 36], kind: 'bell', hue: 45,
    moves: [ { intent: 'attack', dmg: 8, w: 2 }, { intent: 'buff', kindled: 3, w: 2 }, { intent: 'defend', block: 8, w: 1 } ] },
  'drowned-sailor': { name: 'Drowned Sailor', hp: [32, 40], kind: 'sailor', hue: 220,
    moves: [ { intent: 'attack', dmg: 10, w: 3 }, { intent: 'attack', dmg: 5, hits: 3, w: 1 }, { intent: 'debuff', drenched: 2, w: 1 } ] },
  'kelp-horror': { name: 'Kelp Horror', hp: [52, 62], kind: 'kelp', hue: 130, elite: true,
    moves: [ { intent: 'attack', dmg: 14, w: 3 }, { intent: 'attack', dmg: 7, hits: 2, w: 2 }, { intent: 'buff', kindled: 2, w: 1 }, { intent: 'defend', block: 12, w: 1 } ] },
  'wreck-captain': { name: 'Wreck Captain', hp: [66, 76], kind: 'captain', hue: 265, elite: true,
    moves: [ { intent: 'attack', dmg: 16, w: 3 }, { intent: 'attack', dmg: 9, hits: 2, w: 2 }, { intent: 'debuff', exposed: 2, w: 1 } ] },
  'storm-leviathan': { name: 'The Storm Leviathan', hp: [150, 150], kind: 'leviathan', hue: 250, boss: true,
    moves: [ { intent: 'attack', dmg: 18, w: 3 }, { intent: 'attack', dmg: 10, hits: 2, w: 2 },
             { intent: 'buff', kindled: 3, w: 1 }, { intent: 'debuff', drenched: 2, w: 1 }, { intent: 'defend', block: 18, w: 1 } ] },
};

export const ENCOUNTERS = [
  ['gull-wraith'], ['gull-wraith', 'gull-wraith'], ['barnacle-brute'], ['tide-serpent'],
  ['fog-bell', 'gull-wraith'], ['drowned-sailor'], ['tide-serpent', 'gull-wraith'],
  ['barnacle-brute', 'fog-bell'], ['drowned-sailor', 'gull-wraith', 'gull-wraith'],
  ['tide-serpent', 'fog-bell'], ['barnacle-brute', 'drowned-sailor'],
];
export const ELITE_ENCOUNTERS = [['kelp-horror'], ['wreck-captain'], ['kelp-horror', 'gull-wraith']];

export function cardDef(id, upgraded) {
  const base = CARDS[id];
  if (!upgraded) return { id, ...base, fx: { ...base.fx } };
  const fx = { ...base.fx, ...(base.up || {}) };
  const cost = base.up && base.up.cost !== undefined ? base.up.cost : base.cost;
  return { id, ...base, cost, fx, upgraded: true, name: base.name + '+' };
}
