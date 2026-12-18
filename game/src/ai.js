// The Ash Warden's brain: readable on purpose. Its intent for next turn is
// telegraphed on the table (attack / summon / burn / ward), and it plays
// the most expensive card it can afford, saving burn for lethal or for
// clearing a Guard it cannot otherwise get past. You can plan around it.

import { boardPower, canPlay, drawCards, log, playCard, strikePhase } from './engine.js';

export function wardenIntent(state) {
  const w = state.warden;
  const power = boardPower(w);
  const biggest = Math.max(0, ...w.hand.map((h) => h.card.cost));
  if (power >= state.player.life + state.player.ward && power > 0) return { icon: '☠', label: 'LETHAL — it will strike for the win' };
  if (w.hand.some((h) => h.card.effect === 'burn') && state.player.life <= 8) return { icon: '◆', label: 'It is holding fire — burn incoming' };
  if (biggest >= 3) return { icon: '♟', label: 'It will summon something heavy' };
  if (power >= 5) return { icon: '⚔', label: `It will strike for about ${power}` };
  return { icon: '◐', label: 'It is gathering strength' };
}

function scoreCard(state, inst) {
  const c = inst.card;
  const p = state.player;
  let score = c.cost * 2;
  if (c.kind === 'creature') score += c.atk + c.hp * 0.6 + (c.guard ? 2 : 0) + (c.rush ? 1.5 : 0);
  if (c.effect === 'burn') score += p.life <= 6 ? 30 : 1; // hold burn until it matters
  if (c.effect === 'sweep' || c.effect === 'quake') {
    const targets = p.lanes.filter(Boolean).length;
    score += targets >= 2 ? 6 : -4;
  }
  if (c.effect === 'mend') score += state.warden.life <= 14 ? 5 : -2;
  if (c.effect === 'ward') score += p.lanes.some(Boolean) ? 3 : 0;
  if (c.effect === 'rally') score += boardPower(state.warden) > 0 ? 4 : -5;
  return score;
}

// One full Warden turn, as a list of steps the renderer can pace out so
// the player watches each card land instead of the board teleporting.
export function wardenTurnSteps(state) {
  const w = state.warden;
  const steps = [];
  steps.push(() => {
    w.maxEnergy = Math.min(6, w.maxEnergy + 1);
    w.energy = w.maxEnergy;
    w.playedSuits = [];
    for (const c of w.lanes) if (c) { c.ready = true; c.atkBonus = 0; }
    drawCards(state, w, 1);
    log(state, `The Ash Warden moves (energy ${w.energy}).`);
  });
  steps.push(() => {
    // Play greedily until nothing affordable scores above doing nothing.
    for (let guard = 0; guard < 6; guard++) {
      let best = -1; let bestScore = 0.5;
      w.hand.forEach((inst, i) => {
        if (!canPlay(state, w, inst)) return;
        const s = scoreCard(state, inst);
        if (s > bestScore) { bestScore = s; best = i; }
      });
      if (best < 0) break;
      playCard(state, w, state.player, best);
      if (state.phase === 'won' || state.phase === 'lost') break;
    }
  });
  steps.push(() => strikePhase(state, w, state.player));
  return steps;
}
