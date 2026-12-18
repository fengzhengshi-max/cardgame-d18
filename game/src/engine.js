// Duel engine: pure state and rules for Emberfall Duels. No DOM here —
// render.js draws whatever this module says the table looks like.
//
// A duel: both duelists start at 30 life. Each turn you gain energy
// (growing to 6), draw, and play cards from hand: creatures take one of
// three lanes, spells resolve at once. When you end your turn your ready
// creatures strike — a Guard opposite soaks the blow, otherwise the
// creature in the same lane trades, otherwise the Warden takes it.
// Then the Ash Warden plays its telegraphed turn the same way.

import { cardById, PLAYER_DECK, WARDEN_DECK } from './cards.js';

let uid = 1;
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(ids, rng) {
  const deck = ids.map((id) => ({ uid: uid++, card: cardById(id) }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function duelist(name, deckIds, rng) {
  return {
    name, life: 30, ward: 0, energy: 0, maxEnergy: 0,
    deck: shuffled(deckIds, rng), hand: [], lanes: [null, null, null],
    playedSuits: [], fatigue: 0,
  };
}

export function newDuel(seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry(seed);
  const state = {
    seed, rng, turn: 0, phase: 'title', // title | play | warden | won | lost
    player: duelist('You', PLAYER_DECK, rng),
    warden: duelist('Ash Warden', WARDEN_DECK, rng),
    log: [], intent: null, lastEvents: [],
  };
  drawCards(state, state.player, 4);
  drawCards(state, state.warden, 4);
  return state;
}

export function drawCards(state, who, n) {
  for (let i = 0; i < n; i++) {
    if (who.deck.length === 0) {
      who.fatigue += 1;
      hurt(state, who, who.fatigue, 'fatigue');
      log(state, `${who.name} draws from an empty deck — fatigue ${who.fatigue}!`);
    } else if (who.hand.length < 8) {
      who.hand.push(who.deck.pop());
    } else {
      who.deck.pop();
      log(state, `${who.name}'s hand is full — a card burns away.`);
    }
  }
}

export function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 6);
}

export function hurt(state, who, amount, source = 'hit') {
  let left = amount;
  if (who.ward > 0) {
    const soaked = Math.min(who.ward, left);
    who.ward -= soaked; left -= soaked;
  }
  who.life -= left;
  state.lastEvents.push({ type: 'hurt', side: who === state.player ? 'player' : 'warden', amount, source });
  checkEnd(state);
}

export function checkEnd(state) {
  if (state.phase === 'won' || state.phase === 'lost') return;
  if (state.warden.life <= 0) { state.phase = 'won'; log(state, 'The Ash Warden crumbles to cinders. You win!'); }
  else if (state.player.life <= 0) { state.phase = 'lost'; log(state, 'Your ember gutters out. The Warden stands.'); }
}

export function startPlayerTurn(state) {
  state.turn += 1;
  const p = state.player;
  p.maxEnergy = Math.min(6, p.maxEnergy + 1);
  p.energy = p.maxEnergy;
  p.playedSuits = [];
  for (const c of p.lanes) if (c) { c.ready = true; c.atkBonus = 0; }
  drawCards(state, p, 1);
  state.phase = 'play';
  log(state, `Turn ${state.turn} — your move. Energy ${p.energy}.`);
}

export function canPlay(state, who, inst) {
  if (inst.card.cost > who.energy) return false;
  if (inst.card.kind === 'creature' && !who.lanes.some((l) => l === null)) return false;
  return true;
}

// Play a hand card. Creatures need a free lane (first free is used when
// lane is omitted, which is what the Warden and keyboard play do).
export function playCard(state, who, foe, handIndex, lane = -1) {
  const inst = who.hand[handIndex];
  if (!inst || !canPlay(state, who, inst)) return false;
  const card = inst.card;
  who.energy -= card.cost;
  who.hand.splice(handIndex, 1);
  const chained = who.playedSuits.includes(card.suit);
  who.playedSuits.push(card.suit);
  state.lastEvents.push({ type: 'play', side: who === state.player ? 'player' : 'warden', name: card.name });

  if (card.kind === 'creature') {
    const slot = lane >= 0 && !who.lanes[lane] ? lane : who.lanes.findIndex((l) => l === null);
    if (slot < 0) return false;
    const bonus = card.chain && chained ? 2 : 0;
    who.lanes[slot] = {
      uid: inst.uid, card, hp: card.hp, maxHp: card.hp,
      atkBonus: bonus, ready: Boolean(card.rush), justPlayed: true,
    };
    log(state, `${who.name} plays ${card.name} (${card.atk + bonus}/${card.hp})${bonus ? ' — chain +2!' : ''}`);
    if (card.onPlay === 'draw') drawCards(state, who, 1);
  } else {
    resolveSpell(state, who, foe, card);
  }
  checkEnd(state);
  return true;
}

function damageCreature(state, owner, lane, amount) {
  const c = owner.lanes[lane];
  if (!c) return;
  c.hp -= amount;
  state.lastEvents.push({ type: 'clash', side: owner === state.player ? 'player' : 'warden', lane, amount });
  if (c.hp <= 0) {
    owner.lanes[lane] = null;
    log(state, `${c.card.name} is destroyed.`);
  }
}

function resolveSpell(state, who, foe, card) {
  log(state, `${who.name} casts ${card.name}.`);
  switch (card.effect) {
    case 'burn': hurt(state, foe, card.amount, 'burn'); break;
    case 'sweep':
      foe.lanes.forEach((c, i) => { if (c) damageCreature(state, foe, i, card.amount); });
      break;
    case 'quake':
      [who, foe].forEach((d) => d.lanes.forEach((c, i) => { if (c) damageCreature(state, d, i, card.amount); }));
      break;
    case 'snipe': {
      let best = -1;
      foe.lanes.forEach((c, i) => { if (c && (best < 0 || c.card.atk > foe.lanes[best].card.atk)) best = i; });
      if (best >= 0) damageCreature(state, foe, best, card.amount);
      else hurt(state, foe, card.amount, 'snipe');
      break;
    }
    case 'mend':
      who.life = Math.min(30, who.life + card.amount);
      drawCards(state, who, 1);
      break;
    case 'ward': who.ward += card.amount; break;
    case 'draw2': drawCards(state, who, 2); break;
    case 'rally':
      who.lanes.forEach((c) => { if (c) c.atkBonus += card.amount; });
      break;
    default: break;
  }
}

// Every ready creature of `who` strikes once: an enemy Guard anywhere on
// the table intercepts first, then the creature opposite, else the face.
export function strikePhase(state, who, foe) {
  who.lanes.forEach((c, lane) => {
    if (!c || !c.ready || state.phase === 'won' || state.phase === 'lost') return;
    c.ready = false;
    const atk = c.card.atk + c.atkBonus;
    const guardLane = foe.lanes.findIndex((e) => e && e.card.guard);
    if (guardLane >= 0) {
      const guard = foe.lanes[guardLane];
      log(state, `${c.card.name} hits the Guard ${guard.card.name} for ${atk}.`);
      damageCreature(state, foe, guardLane, atk);
      // The Guard strikes back even if the blow destroyed it.
      if (who.lanes[lane]) damageCreature(state, who, lane, guard.card.atk);
    } else if (foe.lanes[lane]) {
      const defender = foe.lanes[lane];
      log(state, `${c.card.name} trades with ${defender.card.name} (${atk} vs ${defender.card.atk}).`);
      damageCreature(state, foe, lane, atk);
      if (who.lanes[lane]) damageCreature(state, who, lane, defender.card.atk);
    } else {
      log(state, `${c.card.name} strikes ${foe.name} for ${atk}!`);
      hurt(state, foe, atk, 'strike');
    }
  });
  for (const c of who.lanes) if (c) c.justPlayed = false;
}

export function boardPower(who) {
  return who.lanes.reduce((sum, c) => sum + (c ? c.card.atk + c.atkBonus : 0), 0);
}
