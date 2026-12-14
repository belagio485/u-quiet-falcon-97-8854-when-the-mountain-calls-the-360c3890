// world.js — generates the seeded pass: nine connected regions, one quest,
// one true clue, and gear placed so each piece gates the danger after it.
// Generation is pure: same seed, same mountain, every time.

import { makeRng } from "./rng.js";
import { REGIONS, FOES, GEAR, QUESTS, CLUES } from "./data.js";

export const W = 46;
export const H = 23;

const BIOME_FILL = {
  pines:   { floor: ".", decor: "T", decorP: 0.10, hazard: ",", hazardP: 0.05 },
  steps:   { floor: ".", decor: "^", decorP: 0.06, hazard: ":", hazardP: 0.16 },
  scree:   { floor: ":", decor: "^", decorP: 0.08, hazard: ",", hazardP: 0.08 },
  ice:     { floor: "=", decor: "^", decorP: 0.05, hazard: "~", hazardP: 0.06 },
  gallery: { floor: ".", decor: "#", decorP: 0.12, hazard: ":", hazardP: 0.06 },
  thorn:   { floor: ".", decor: "*", decorP: 0.14, hazard: "*", hazardP: 0.08 },
  chimney: { floor: ".", decor: "#", decorP: 0.14, hazard: ":", hazardP: 0.10 },
  bell:    { floor: ".", decor: "^", decorP: 0.07, hazard: ",", hazardP: 0.10 },
  shrine:  { floor: ".", decor: "^", decorP: 0.09, hazard: "=", hazardP: 0.08 },
};

// Which foes walk which region, shallow to deep. Revenants only ever
// appear on the return journey (engine adds them then).
const REGION_FOES = [
  ["goat", "marmot"],
  ["goat", "raven", "marmot"],
  ["wolf", "marmot", "archer"],
  ["wolf", "lynx", "goat"],
  ["archer", "acolyte", "spider"],
  ["spider", "wraith", "wolf"],
  ["golem", "archer", "wraith"],
  ["acolyte", "golem", "lynx"],
  ["yeti", "wraith", "acolyte"],
];

// Gear is seeded but ordered: the tool for a danger is always found
// before that danger peaks. Crampons before the Tarn's far shore,
// salt before the wraiths thicken, the bell before the acolytes toll.
const GEAR_REGION = {
  rope: 1, crampons: 2, lantern: 3, pick: 4,
  salt: 5, cloak: 5, bell: 6, kettle: 2,
};

function blankRegion(rng, biome) {
  const fill = BIOME_FILL[biome];
  const grid = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) row.push("#");
      else if (rng.chance(fill.decorP)) row.push(fill.decor);
      else if (rng.chance(fill.hazardP)) row.push(fill.hazard);
      else row.push(fill.floor);
    }
    grid.push(row);
  }
  return grid;
}

function carvePath(grid, rng, x0, y0, x1, y1) {
  // A guaranteed walkable spine west gate -> east gate, so no seed can
  // wall the player out of the next region. Hazards stay; walls go.
  let x = x0, y = y0;
  let guard = 0;
  while ((x !== x1 || y !== y1) && guard++ < 400) {
    if (grid[y][x] === "#" || grid[y][x] === "T" || grid[y][x] === "^") grid[y][x] = ".";
    if (x !== x1 && (y === y1 || rng.chance(0.72))) x += Math.sign(x1 - x);
    else y += Math.sign(y1 - y);
  }
  grid[y1][x1] = ".";
}

function freeTiles(grid, rng, count, avoid) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 600) {
    const x = rng.range(2, W - 3), y = rng.range(2, H - 3);
    const t = grid[y][x];
    if (t === "#" || t === "T" || t === "^" || t === "+" || t === "<") continue;
    if (avoid.some((a) => Math.abs(a.x - x) + Math.abs(a.y - y) < 5)) continue;
    if (out.some((a) => a.x === x && a.y === y)) continue;
    out.push({ x, y });
  }
  return out;
}

export function generateWorld(seed) {
  const root = makeRng(seed);
  const quest = QUESTS[root.int(QUESTS.length)];
  const questRegion = root.range(7, 8); // 0-based: region 8 or 9
  const questDir = root.pick(["north", "south", "east", "west"]);
  const clueText = root.pick(CLUES[quest.id])
    .replace("{r}", String(questRegion + 1)).replace("{dir}", questDir);

  const regions = REGIONS.map((meta, i) => {
    const rng = root.fork("region-" + i);
    const grid = blankRegion(rng, meta.biome);
    const midY = Math.floor(H / 2) + rng.range(-3, 3);
    const west = { x: 1, y: midY };
    const east = { x: W - 2, y: Math.floor(H / 2) + rng.range(-3, 3) };
    carvePath(grid, rng, west.x, west.y, east.x, east.y);
    if (i > 0) grid[west.y][west.x] = "<";
    if (i < 8) grid[east.y][east.x] = "+";
    // One warm place per region: a brazier, or a shrine in the deep pass.
    const warm = freeTiles(grid, rng, 1, [west, east])[0];
    if (warm) grid[warm.y][warm.x] = i >= 6 ? "S" : "B";

    const foeCount = 3 + Math.floor(i * 0.8) + rng.range(0, 2);
    const spots = freeTiles(grid, rng, foeCount, [west, east]);
    const foes = spots.map((s) => {
      const kindId = rng.pick(REGION_FOES[i]);
      const kind = FOES.find((f) => f.id === kindId);
      return { kind: kind.id, x: s.x, y: s.y, hp: kind.hp, maxHp: kind.hp,
               intent: kind.intent, stunned: 0, awake: false, salted: false };
    });

    const items = [];
    for (const gear of GEAR) {
      if (GEAR_REGION[gear.id] === i) {
        const spot = freeTiles(grid, rng, 1, [west, east, ...spots])[0];
        if (spot) items.push({ kind: "gear", id: gear.id, x: spot.x, y: spot.y });
      }
    }
    const rations = freeTiles(grid, rng, rng.range(1, 2), [west, east, ...spots]);
    for (const s of rations) items.push({ kind: "ration", id: "ration", x: s.x, y: s.y });
    const stones = freeTiles(grid, rng, rng.range(2, 4), [west, east]);
    for (const s of stones) items.push({ kind: "stone", id: "stone", x: s.x, y: s.y });

    return { index: i, name: meta.name, biome: meta.biome, blurb: meta.blurb,
             grid, west, east, foes, items, visited: false, changed: false };
  });

  // The quest mark sits in its region, on the side the clue names.
  const qr = regions[questRegion];
  const qrng = root.fork("quest");
  const side = { north: { x: qrng.range(8, W - 9), y: 2 },
                 south: { x: qrng.range(8, W - 9), y: H - 3 },
                 east:  { x: W - 4, y: qrng.range(3, H - 4) },
                 west:  { x: 3, y: qrng.range(3, H - 4) } }[questDir];
  qr.grid[side.y][side.x] = "¤";
  const guardianKind = quest.id === "beast" ? "yeti" : quest.id === "curse" ? "wraith" : "golem";
  const gk = FOES.find((f) => f.id === guardianKind);
  qr.foes.push({ kind: guardianKind, x: side.x + 1, y: side.y, hp: gk.hp + 6,
                 maxHp: gk.hp + 6, intent: gk.intent, stunned: 0, awake: true,
                 salted: false, guardian: true });

  return { seed, quest, questRegion, questDir, clueText, regions,
           clueFoundAt: 1 }; // the clue waits in region 2, always true
}

// The return journey: once the quest is done, the pass answers. Called
// once per region as the player re-enters it heading down.
export function changeRegionOnReturn(region, rng) {
  if (region.changed) return [];
  region.changed = true;
  const notes = [];
  const grid = region.grid;
  // Avalanche: rubble seals part of the old spine; a side way stays open.
  let rubble = 0;
  for (let y = 2; y < H - 2 && rubble < 7; y++) {
    for (let x = 6; x < W - 6 && rubble < 7; x++) {
      if (grid[y][x] === "." && rng.chance(0.05)) { grid[y][x] = "X"; rubble++; }
    }
  }
  if (rubble) notes.push("An avalanche has sealed part of the old trail (X).");
  // Meltwater: low trail floods; it pushes you west, toward home.
  let flooded = 0;
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      if ((grid[y][x] === "," || grid[y][x] === "=") && rng.chance(0.45)) {
        grid[y][x] = "~"; flooded++;
      }
    }
  }
  if (flooded) notes.push("Meltwater floods the low ground (~) and pushes west.");
  // Revenants walk the way back, knowing the route you took up.
  const spots = freeTiles(grid, rng, region.index >= 4 ? 2 : 1, [region.west, region.east]);
  for (const s of spots) {
    const kind = FOES.find((f) => f.id === "revenant");
    region.foes.push({ kind: "revenant", x: s.x, y: s.y, hp: kind.hp,
                       maxHp: kind.hp, intent: "hunt", stunned: 0,
                       awake: true, salted: false });
  }
  if (spots.length) notes.push("Revenants (R) walk your route back. Salt stops them.");
  return notes;
}
