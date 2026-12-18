// Card catalogue for Emberfall Duels: four suits, each with its own colour,
// shape and job, so a card can be read at thumbnail size by colour alone.
// Ember burns, Tide flows, Stone holds, Gale dances.

export const SUITS = {
  ember: { name: 'Ember', glyph: '◆', color: '#ff7a3c', deep: '#7a2408', job: 'burn & burst' },
  tide: { name: 'Tide', glyph: '●', color: '#3cc8ff', deep: '#0a4a6e', job: 'draw & mend' },
  stone: { name: 'Stone', glyph: '■', color: '#ffc93c', deep: '#6e520a', job: 'wall & ward' },
  gale: { name: 'Gale', glyph: '▲', color: '#7dff8a', deep: '#14662a', job: 'swift & chain' },
};

// kind: 'creature' goes to a lane with atk/hp; 'spell' resolves at once.
// text is what the player reads on the card face.
export const CARDS = [
  { id: 'cinder-imp', name: 'Cinder Imp', suit: 'ember', cost: 1, kind: 'creature', atk: 3, hp: 2, text: 'Rush: strikes the turn it lands.' , rush: true },
  { id: 'ash-knight', name: 'Ash Knight', suit: 'ember', cost: 3, kind: 'creature', atk: 5, hp: 4, text: 'A blade still warm from the forge.' },
  { id: 'spark-fox', name: 'Spark Fox', suit: 'ember', cost: 2, kind: 'creature', atk: 4, hp: 3, text: 'Rush: strikes the turn it lands.', rush: true },
  { id: 'kindle', name: 'Kindle', suit: 'ember', cost: 1, kind: 'spell', text: 'Deal 3 to the Warden.', effect: 'burn', amount: 3 },
  { id: 'wildfire', name: 'Wildfire', suit: 'ember', cost: 3, kind: 'spell', text: 'Deal 2 to every enemy creature.', effect: 'sweep', amount: 2 },
  { id: 'tide-sprite', name: 'Tide Sprite', suit: 'tide', cost: 1, kind: 'creature', atk: 2, hp: 3, text: 'On play: draw a card.', onPlay: 'draw' },
  { id: 'reef-guard', name: 'Reef Guard', suit: 'tide', cost: 2, kind: 'creature', atk: 2, hp: 6, text: 'Guard: foes must strike it first.', guard: true },
  { id: 'second-wind', name: 'Second Wind', suit: 'tide', cost: 1, kind: 'spell', text: 'Heal 5 and draw a card.', effect: 'mend', amount: 5 },
  { id: 'undertow', name: 'Undertow', suit: 'tide', cost: 2, kind: 'spell', text: 'Deal 4 to the strongest enemy.', effect: 'snipe', amount: 4 },
  { id: 'stone-warden', name: 'Stone Warden', suit: 'stone', cost: 3, kind: 'creature', atk: 3, hp: 8, text: 'Guard: foes must strike it first.', guard: true },
  { id: 'pebble-golem', name: 'Pebble Golem', suit: 'stone', cost: 2, kind: 'creature', atk: 3, hp: 5, text: 'Slow, patient, immovable.' },
  { id: 'aegis', name: 'Aegis of Dawn', suit: 'stone', cost: 1, kind: 'spell', text: 'Gain 6 ward (blocks damage).', effect: 'ward', amount: 6 },
  { id: 'quake', name: 'Quake', suit: 'stone', cost: 2, kind: 'spell', text: 'Deal 3 to every creature, both sides.', effect: 'quake', amount: 3 },
  { id: 'gale-dancer', name: 'Gale Dancer', suit: 'gale', cost: 2, kind: 'creature', atk: 3, hp: 3, text: 'Chain: +2 ATK if you played Gale this turn.', chain: true },
  { id: 'zephyr', name: 'Zephyr', suit: 'gale', cost: 0, kind: 'spell', text: 'Draw 2 cards. Free as air.', effect: 'draw2', amount: 2 },
  { id: 'sky-lancer', name: 'Sky Lancer', suit: 'gale', cost: 3, kind: 'creature', atk: 6, hp: 3, text: 'Rush: strikes the turn it lands.', rush: true },
  { id: 'tail-wind', name: 'Tailwind', suit: 'gale', cost: 1, kind: 'spell', text: 'Your creatures gain +2 ATK this turn.', effect: 'rally', amount: 2 },
  { id: 'ember-drake', name: 'Ember Drake', suit: 'ember', cost: 4, kind: 'creature', atk: 7, hp: 6, text: 'Rush. The sky remembers fire.', rush: true },
];

const byId = new Map(CARDS.map((c) => [c.id, c]));
export function cardById(id) { return byId.get(id); }

// Two 24-card decks with different tempers: the player mixes all four suits,
// the Ash Warden leans Ember/Stone and telegraphs heavier turns.
export const PLAYER_DECK = [
  'cinder-imp', 'cinder-imp', 'spark-fox', 'ash-knight', 'kindle', 'kindle',
  'tide-sprite', 'tide-sprite', 'reef-guard', 'second-wind', 'undertow',
  'stone-warden', 'pebble-golem', 'pebble-golem', 'aegis', 'quake',
  'gale-dancer', 'gale-dancer', 'zephyr', 'sky-lancer', 'tail-wind',
  'ember-drake', 'wildfire', 'spark-fox',
];
export const WARDEN_DECK = [
  'cinder-imp', 'cinder-imp', 'spark-fox', 'ash-knight', 'ash-knight', 'kindle',
  'pebble-golem', 'pebble-golem', 'stone-warden', 'aegis', 'quake',
  'reef-guard', 'tide-sprite', 'undertow', 'gale-dancer', 'sky-lancer',
  'ember-drake', 'wildfire', 'kindle', 'tail-wind', 'zephyr',
  'spark-fox', 'stone-warden', 'second-wind',
];
