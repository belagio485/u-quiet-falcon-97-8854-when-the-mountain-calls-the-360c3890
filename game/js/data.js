// data.js — every named thing in NINEBELLS PASS: the nine regions, the
// twelve foe kinds with their telegraphed intents, the gear that gates the
// pass, the three quests, and the medals a run can earn.

export const REGIONS = [
  { name: "Trailhead Pines",  biome: "pines",   blurb: "The last trees. The pass starts listening." },
  { name: "Goatherd Steps",   biome: "steps",   blurb: "Cut stairs, loose scree, bells far above." },
  { name: "Scree Choir",      biome: "scree",   blurb: "Every step rings. Everything hears you." },
  { name: "Frozen Tarn",      biome: "ice",     blurb: "A lake that forgot to be water. It slides." },
  { name: "Lantern Gallery",  biome: "gallery", blurb: "Old miners left their lights burning." },
  { name: "Thorn Saddle",     biome: "thorn",   blurb: "Black thorn drinks whatever crosses it." },
  { name: "Widow's Chimney",  biome: "chimney", blurb: "A vertical crack the wind climbs screaming." },
  { name: "The Ninth Bell",   biome: "bell",    blurb: "Eight bells behind you. The ninth is the quest." },
  { name: "Summit Shrine",    biome: "shrine",  blurb: "Where the mountain keeps what it took." },
];

// intent: what the foe telegraphs it will do next turn. The player always
// sees the intent and the threatened tiles before choosing — that choice,
// in an ordinary fight, is the game.
export const FOES = [
  { id: "goat",    glyph: "g", name: "bell-goat",      hp: 4,  dmg: 1, intent: "charge",  note: "Charges in a straight line. Step aside, or shove it past you." },
  { id: "marmot",  glyph: "m", name: "scree marmot",   hp: 3,  dmg: 1, intent: "bite",    note: "Bites, then burrows. Corner it on stone." },
  { id: "raven",   glyph: "r", name: "pass raven",     hp: 3,  dmg: 1, intent: "steal",   note: "Steals a stone or ration, then flees east." },
  { id: "wolf",    glyph: "w", name: "snow wolf",      hp: 6,  dmg: 2, intent: "lunge",   note: "Lunges two tiles. Ice makes it overshoot." },
  { id: "archer",  glyph: "a", name: "toll archer",    hp: 5,  dmg: 2, intent: "shoot",   note: "Shoots the marked line. Break line of sight or close in." },
  { id: "golem",   glyph: "G", name: "cairn golem",    hp: 12, dmg: 3, intent: "slam",    note: "Slams every tile around it. Shove it onto ice or thorn." },
  { id: "wraith",  glyph: "W", name: "mist wraith",    hp: 5,  dmg: 2, intent: "drain",   note: "Drains stamina through walls. Salt and bells unmake it." },
  { id: "spider",  glyph: "s", name: "thorn spider",   hp: 4,  dmg: 1, intent: "web",     note: "Webs your tile: next move costs double. Burn the web." },
  { id: "yeti",    glyph: "Y", name: "young yeti",     hp: 14, dmg: 3, intent: "throw",   note: "Throws boulders at marked tiles. Keep moving." },
  { id: "acolyte", glyph: "A", name: "bell acolyte",   hp: 6,  dmg: 2, intent: "toll",    note: "Tolls: every foe moves twice. Silence it first." },
  { id: "lynx",    glyph: "l", name: "glass lynx",     hp: 5,  dmg: 2, intent: "pounce",  note: "Pounces from darkness. Lantern light pins it." },
  { id: "revenant",glyph: "R", name: "pass revenant",  hp: 9,  dmg: 3, intent: "hunt",    note: "Only walks the return journey. It knows your route." },
];

// Gear gates danger: each piece opens a verb or a road that was closed.
export const GEAR = [
  { id: "crampons", glyph: ")", name: "iron crampons", key: "passive",
    note: "Ice no longer slides you. The Frozen Tarn becomes a road." },
  { id: "rope",     glyph: "~", name: "climbing rope", key: "1",
    note: "[1] Pull a foe or item two tiles toward you — or anchor on a ledge." },
  { id: "lantern",  glyph: "(", name: "storm lantern", key: "2",
    note: "[2] Flare: blind every foe in sight for a turn; night shrinks." },
  { id: "salt",     glyph: "%", name: "grave salt",    key: "3",
    note: "[3] Scatter salt: wraiths and revenants cannot cross it." },
  { id: "bell",     glyph: "!", name: "hand bell",     key: "4",
    note: "[4] Toll: stun every foe that hears it — and wake the rest." },
  { id: "cloak",    glyph: "^", name: "goat-hair cloak", key: "5",
    note: "[5] Dash three tiles through danger, once per region." },
  { id: "pick",     glyph: "/", name: "ice pick",      key: "passive",
    note: "Your bump attack cracks golems and ice walls alike." },
  { id: "kettle",   glyph: "u", name: "tin kettle",    key: "6",
    note: "[6] Brew at a brazier: heal 4 and clear webs and chill." },
];

export const QUESTS = [
  { id: "relic", verb: "Recover", thing: "the Sun Relic",
    line: "Recover the Sun Relic from the Summit Shrine and bring it back down.",
    clueKind: "The shrine-keeper's scratch-marks point true:" },
  { id: "curse", verb: "Break", thing: "the Ninth Bell curse",
    line: "Break the curse on the Ninth Bell, then come back down alive.",
    clueKind: "A dead pilgrim's notebook, and it does not lie:" },
  { id: "beast", verb: "Drive out", thing: "the pass beast",
    line: "Drive the pass beast from its den above the shrine, then return.",
    clueKind: "Goatherd chalk on the trail stone, always true:" },
];

export const CLUES = {
  relic: [
    "The relic sleeps where the ninth bell's shadow falls at noon — region {r}, {dir} side.",
    "Scratch-marks: relic in region {r}. The wardens hate salt and bells.",
  ],
  curse: [
    "The curse-knot is tied in region {r}, {dir} of the bell. Salt loosens it; a toll breaks it.",
    "Notebook, last page: knot in region {r}. Do not toll twice.",
  ],
  beast: [
    "The beast dens in region {r}, {dir} side. It charges what it sees; it fears fire and falls.",
    "Chalk: beast in region {r}. Shove it, don't trade blows.",
  ],
};

export const MEDALS = [
  "Unbloodied to the Tarn", "Shoved, Not Slain", "Bell-Ringer", "Salt Line",
  "Night Walker", "Nine Regions, One Breath", "Quest Kept", "Came Back Down",
  "Stone Accountant", "Thorn Dancer", "Ice Reader", "Revenant Dodger",
];

export const TERRAIN = {
  "#": { name: "rock wall",      walk: false },
  ".": { name: "trail",          walk: true },
  ",": { name: "deep snow",      walk: true, slow: true },
  ":": { name: "scree (loud)",   walk: true, loud: true },
  "=": { name: "ice (slides)",   walk: true, ice: true },
  "~": { name: "meltwater",      walk: true, wet: true },
  "*": { name: "thorn",          walk: true, hurt: 1 },
  "T": { name: "pine",           walk: false },
  "^": { name: "peak",           walk: false },
  "+": { name: "gate to next region", walk: true, gate: 1 },
  "<": { name: "gate back",      walk: true, gate: -1 },
  "B": { name: "brazier",        walk: false, warm: true },
  "S": { name: "shrine",         walk: false, heal: true },
  "X": { name: "avalanche rubble", walk: false },
  "o": { name: "thrown stone",   walk: true },
  "¤": { name: "quest mark",     walk: true },
};

export const CONTROLS = [
  "Move / bump-attack: arrows, WASD, HJKL, or click a tile",
  "Wait: . or Space    Shove: Shift+move    Throw stone: T then direction",
  "Gear: 1 rope · 2 lantern · 3 salt · 4 bell · 5 cloak dash · 6 kettle",
  "Eat ration: E    New seed: N    Help: ?    The @ is you.",
];
