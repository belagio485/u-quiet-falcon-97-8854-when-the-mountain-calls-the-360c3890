// engine.js — the turn itself. One keyboard turn at a time: the player
// acts, then every awake foe carries out the intent it telegraphed.
// The tactical choice lives here: shove into hazards, break a shooter's
// line, spend a gear verb, or simply step off the marked tile.

import { FOES, GEAR, TERRAIN, MEDALS } from "./data.js";
import { generateWorld, changeRegionOnReturn, W, H } from "./world.js";
import { makeRng } from "./rng.js";

export function newRun(seed) {
  const world = generateWorld(seed);
  const start = world.regions[0];
  start.visited = true;
  return {
    seed, world, region: 0,
    px: start.west.x + 1, py: start.west.y,
    hp: 18, maxHp: 18, stamina: 10, maxStamina: 10,
    stones: 3, rations: 1, gear: [], cloakUsedIn: -1,
    turn: 0, kills: 0, shoves: 0, bells: 0, saltLines: 0,
    questDone: false, returning: false, over: false, won: false,
    clueKnown: false, webbed: false, chilled: 0, saltTiles: [],
    log: ["The pass is nine regions deep. Region 1 of 9: " + start.name + ".",
          "Quest: " + world.quest.line,
          "A true clue waits in region 2. Gear you find opens the way."],
    medals: [], lastChoice: "",
    rng: makeRng(seed + "::play"),
  };
}

export const foeDef = (foe) => FOES.find((f) => f.id === foe.kind);
export const gearDef = (id) => GEAR.find((g) => g.id === id);
const regionOf = (s) => s.world.regions[s.region];
const tileAt = (s, x, y) => regionOf(s).grid[y]?.[x] ?? "#";
const foeAt = (s, x, y) => regionOf(s).foes.find((f) => f.x === x && f.y === y && f.hp > 0);
const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

function say(s, line) { s.log.push(line); if (s.log.length > 7) s.log.shift(); }
function award(s, medal) {
  if (MEDALS.includes(medal) && !s.medals.includes(medal)) {
    s.medals.push(medal); say(s, "Medal: " + medal + ".");
  }
}

function hurtPlayer(s, dmg, why) {
  s.hp -= dmg;
  say(s, why + " (-" + dmg + " hp)");
  if (s.hp <= 0 && !s.over) {
    s.hp = 0; s.over = true; s.won = false;
    say(s, "Death ends the run in " + regionOf(s).name + ".");
  }
}

function hurtFoe(s, foe, dmg, why) {
  foe.hp -= dmg; foe.awake = true;
  if (foe.hp <= 0) {
    s.kills++;
    say(s, "The " + foeDef(foe).name + " is " + why + ".");
    if (foe.guardian) completeQuest(s);
  } else {
    say(s, "You hit the " + foeDef(foe).name + " (" + foe.hp + " hp left).");
  }
}

function completeQuest(s) {
  if (s.questDone) return;
  s.questDone = true; s.returning = true;
  award(s, "Quest Kept");
  say(s, "QUEST DONE: " + s.world.quest.thing + " settled. Now come back down.");
  say(s, "Behind you, the pass begins to change: avalanche, meltwater, night.");
}

function enterRegion(s, index, fromWest) {
  s.region = index;
  const region = regionOf(s);
  const gate = fromWest ? region.west : region.east;
  s.px = gate.x + (fromWest ? 1 : -1); s.py = gate.y;
  s.saltTiles = [];
  const first = !region.visited;
  region.visited = true;
  say(s, "Region " + (index + 1) + " of 9: " + region.name + ". " + region.blurb);
  if (index === s.world.clueFoundAt && !s.clueKnown) {
    s.clueKnown = true;
    say(s, "TRUE CLUE — " + s.world.quest.clueKind + " " + s.world.clueText);
  }
  if (s.returning && !first) {
    for (const note of changeRegionOnReturn(region, s.rng.fork("return-" + index))) {
      say(s, "THE PASS CHANGED: " + note);
    }
  }
  if (index === 0 && s.questDone && !s.over) {
    s.over = true; s.won = true;
    award(s, "Came Back Down");
    if (s.hp === s.maxHp) award(s, "Unbloodied to the Tarn");
    say(s, "You come back down with the quest kept. The ninth bell tolls once.");
  }
}

// Tiles a foe threatens next turn — drawn on the map so the choice reads
// at a glance. This preview is the heart of every ordinary encounter.
export function threatenedTiles(s) {
  const out = new Map();
  for (const foe of regionOf(s).foes) {
    if (foe.hp <= 0 || !foe.awake || foe.stunned > 0) continue;
    const d = dist(foe.x, foe.y, s.px, s.py);
    const mark = (x, y) => { if (x >= 0 && y >= 0 && x < W && y < H) out.set(x + "," + y, foe); };
    switch (foe.intent) {
      case "slam": case "drain":
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) mark(foe.x + dx, foe.y + dy);
        break;
      case "shoot": case "charge": case "lunge": case "pounce": {
        if (foe.x === s.px || foe.y === s.py) {
          const sx = Math.sign(s.px - foe.x), sy = Math.sign(s.py - foe.y);
          for (let i = 1; i <= 6; i++) mark(foe.x + sx * i, foe.y + sy * i);
        } else if (d <= 3) mark(s.px, s.py);
        break;
      }
      case "throw": mark(s.px, s.py); mark(s.px + 1, s.py); mark(s.px, s.py + 1);
        break;
      default: if (d <= 2) mark(s.px, s.py);
    }
  }
  return out;
}

// The choice, in words, for the panel: what threatens you and three ways
// an ordinary encounter can end differently.
export function choicePreview(s) {
  const threats = threatenedTiles(s);
  const near = regionOf(s).foes.filter((f) => f.hp > 0 && f.awake && dist(f.x, f.y, s.px, s.py) <= 4);
  if (!near.length) return "No foe is awake here. The pass is quiet — for now.";
  const names = near.map((f) => foeDef(f).name + " (" + f.intent + ")").join(", ");
  const onMark = threats.has(s.px + "," + s.py);
  const options = [];
  if (onMark) options.push("step off the marked tile");
  const shovable = near.find((f) => dist(f.x, f.y, s.px, s.py) === 1);
  if (shovable) options.push("Shift+move to shove the " + foeDef(shovable).name + " into hazard");
  if (s.gear.includes("bell")) options.push("[4] toll the hand bell to stun");
  if (s.gear.includes("lantern")) options.push("[2] flare the lantern to blind");
  if (s.gear.includes("cloak") && s.cloakUsedIn !== s.region) options.push("[5] cloak-dash through");
  if (s.stones > 0) options.push("[T] throw a stone to lure it off");
  options.push("trade a bump-attack");
  return "Awake: " + names + ". " + (onMark ? "You stand on a marked tile. " : "") +
         "Choice: " + options.slice(0, 4).join(" · ") + ".";
}

function slideOnIce(s, dx, dy) {
  if (s.gear.includes("crampons")) return;
  while (tileAt(s, s.px, s.py) === "=") {
    const nx = s.px + dx, ny = s.py + dy;
    if (!TERRAIN[tileAt(s, nx, ny)]?.walk || foeAt(s, nx, ny)) break;
    s.px = nx; s.py = ny;
    say(s, "The ice carries you.");
    break;
  }
}

function pickup(s) {
  const region = regionOf(s);
  const item = region.items.find((i) => i.x === s.px && i.y === s.py);
  if (!item) return;
  region.items = region.items.filter((i) => i !== item);
  if (item.kind === "gear") {
    s.gear.push(item.id);
    const g = gearDef(item.id);
    say(s, "Gear found: " + g.name + " " + g.glyph + " — " + g.note);
  } else if (item.kind === "ration") { s.rations++; say(s, "A ration. [E] eats it (+6 hp)."); }
  else { s.stones++; say(s, "A throwing stone. [T] lures a foe."); }
}

function stepPlayer(s, dx, dy, shove) {
  const nx = s.px + dx, ny = s.py + dy;
  const foe = foeAt(s, nx, ny);
  if (foe && shove) {
    const bx = nx + dx, by = ny + dy;
    const beyond = tileAt(s, bx, by);
    s.shoves++;
    if (TERRAIN[beyond]?.walk && !foeAt(s, bx, by)) {
      foe.x = bx; foe.y = by; foe.awake = true;
      const hazard = beyond === "*" ? 3 : beyond === "=" ? 2 : beyond === "~" ? 2 : 1;
      hurtFoe(s, foe, hazard, "shoved into " + TERRAIN[beyond].name);
      foe.stunned = Math.max(foe.stunned, 1);
      if (s.shoves >= 3) award(s, "Shoved, Not Slain");
      s.lastChoice = "You shoved instead of striking.";
    } else {
      hurtFoe(s, foe, 2, "slammed into the rock");
      foe.stunned = Math.max(foe.stunned, 1);
    }
    return true;
  }
  if (foe) {
    let dmg = 2 + (s.gear.includes("pick") && (foe.kind === "golem" || foe.kind === "yeti") ? 2 : 0);
    if (foe.kind === "wraith" && !s.gear.includes("salt") && !s.gear.includes("bell")) dmg = 1;
    hurtFoe(s, foe, dmg, "felled");
    s.lastChoice = "You traded blows.";
    return true;
  }
  const t = tileAt(s, nx, ny);
  if (!TERRAIN[t]?.walk) { say(s, "The " + (TERRAIN[t]?.name ?? "rock") + " blocks you."); return false; }
  if (s.webbed) { s.webbed = false; say(s, "You tear free of the web — the turn is spent."); return true; }
  s.px = nx; s.py = ny;
  if (t === "*") hurtPlayer(s, 1, "Thorn drinks");
  if (t === ":") { for (const f of regionOf(s).foes) if (dist(f.x, f.y, s.px, s.py) <= 6) f.awake = true; }
  if (t === "~") { s.chilled = 2; if (s.px > 2 && TERRAIN[tileAt(s, s.px - 1, s.py)]?.walk) { s.px--; say(s, "Meltwater pushes you west."); } }
  slideOnIce(s, dx, dy);
  pickup(s);
  if (tileAt(s, s.px, s.py) === "¤") {
    if (s.world.quest.id === "relic") { say(s, "The Sun Relic is yours — warm as a held coal."); completeQuest(s); }
    else if (s.world.quest.id === "curse") {
      if (s.gear.includes("salt") || s.gear.includes("bell")) { say(s, "Salt and bell-voice: the curse-knot comes undone."); completeQuest(s); }
      else say(s, "The curse-knot resists bare hands. It wants salt, or a toll.");
    } else say(s, "The beast's den. Drive out its guardian.");
  }
  if (t === "+" && s.region < 8) enterRegion(s, s.region + 1, true);
  if (t === "<" && s.region > 0) enterRegion(s, s.region - 1, false);
  return true;
}

function foeTurn(s, foe) {
  if (foe.hp <= 0 || s.over) return;
  const def = foeDef(foe);
  const d = dist(foe.x, foe.y, s.px, s.py);
  if (!foe.awake) { if (d <= 5) foe.awake = true; else return; }
  if (foe.stunned > 0) { foe.stunned--; return; }
  if (foe.salted && (foe.kind === "wraith" || foe.kind === "revenant")) {
    hurtFoe(s, foe, 2, "unmade by salt"); foe.salted = false; return;
  }
  const toward = () => {
    const dx = Math.sign(s.px - foe.x), dy = Math.sign(s.py - foe.y);
    const tries = Math.abs(s.px - foe.x) > Math.abs(s.py - foe.y)
      ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
    for (const [mx, my] of tries) {
      const nx = foe.x + mx, ny = foe.y + my;
      if (nx === s.px && ny === s.py) return false;
      if (!TERRAIN[tileAt(s, nx, ny)]?.walk || foeAt(s, nx, ny)) continue;
      if (s.saltTiles.some((t) => t.x === nx && t.y === ny) &&
          (foe.kind === "wraith" || foe.kind === "revenant")) continue;
      foe.x = nx; foe.y = ny;
      if (tileAt(s, nx, ny) === "*") hurtFoe(s, foe, 2, "torn by thorn");
      if (tileAt(s, nx, ny) === "=" && foe.kind !== "lynx") { foe.stunned = 1; }
      return true;
    }
    return false;
  };
  switch (foe.intent) {
    case "slam":
      if (d <= 1) hurtPlayer(s, def.dmg, "The cairn golem slams the ground");
      else toward();
      break;
    case "shoot":
      if ((foe.x === s.px || foe.y === s.py) && d <= 7) hurtPlayer(s, def.dmg, "A toll arrow finds you");
      else toward();
      break;
    case "charge": case "lunge": case "pounce":
      if ((foe.x === s.px || foe.y === s.py) && d <= 4) {
        hurtPlayer(s, def.dmg, "The " + def.name + " " + foe.intent + "s into you");
        foe.x += Math.sign(s.px - foe.x) * Math.max(0, d - 1);
        foe.y += Math.sign(s.py - foe.y) * Math.max(0, d - 1);
      } else toward();
      break;
    case "throw":
      if (d <= 6) hurtPlayer(s, def.dmg, "A boulder lands where you stood");
      else toward();
      break;
    case "drain":
      if (d <= 3) { s.stamina = Math.max(0, s.stamina - 2); hurtPlayer(s, 1, "The wraith drains your warmth"); }
      else toward();
      break;
    case "web":
      if (d <= 3 && !s.webbed) { s.webbed = true; say(s, "Thorn-silk webs your boots."); }
      else if (d === 1) hurtPlayer(s, def.dmg, "The thorn spider bites");
      else toward();
      break;
    case "steal":
      if (d === 1 && s.stones > 0) { s.stones--; say(s, "The raven steals a stone and flees east."); foe.x += 3; }
      else toward();
      break;
    case "toll":
      say(s, "The acolyte tolls — every foe stirs twice as fast.");
      for (const f of regionOf(s).foes) if (f !== foe && f.hp > 0) f.awake = true;
      if (d === 1) hurtPlayer(s, def.dmg, "The acolyte strikes");
      break;
    default:
      if (d === 1) hurtPlayer(s, def.dmg, "The " + def.name + " hits you");
      else toward();
  }
}

function endTurn(s) {
  s.turn++;
  if (s.chilled > 0) { s.chilled--; if (s.turn % 3 === 0) hurtPlayer(s, 1, "The chill bites"); }
  for (const foe of regionOf(s).foes) foeTurn(s, foe);
  if (s.turn % 6 === 0) s.stamina = Math.min(s.maxStamina, s.stamina + 1);
}

// One player action. Returns true when a turn was spent.
export function act(s, action) {
  if (s.over) return false;
  let spent = false;
  if (action.type === "move") spent = stepPlayer(s, action.dx, action.dy, action.shove);
  else if (action.type === "wait") { say(s, "You wait, and listen to the bells."); spent = true; }
  else if (action.type === "eat") {
    if (s.rations > 0) { s.rations--; s.hp = Math.min(s.maxHp, s.hp + 6); say(s, "You eat. (+6 hp)"); spent = true; }
    else say(s, "No rations left.");
  } else if (action.type === "throw") {
    if (s.stones <= 0) say(s, "No stones left to throw.");
    else {
      s.stones--;
      const tx = s.px + action.dx * 3, ty = s.py + action.dy * 3;
      const foe = foeAt(s, tx, ty) || foeAt(s, s.px + action.dx, s.py + action.dy);
      if (foe) hurtFoe(s, foe, 1, "stoned");
      else {
        say(s, "The stone clatters away — awake foes turn toward the sound.");
        for (const f of regionOf(s).foes) if (f.awake) { f.x += Math.sign(tx - f.x); }
      }
      s.lastChoice = "You spent a stone instead of blood.";
      spent = true;
    }
  } else if (action.type === "gear") spent = useGear(s, action.id, action.dx || 1, action.dy || 0);
  if (spent && !s.over) endTurn(s);
  return spent;
}

function useGear(s, id, dx, dy) {
  if (!s.gear.includes(id)) { say(s, "You do not carry the " + (gearDef(id)?.name ?? id) + " yet."); return false; }
  if (id === "rope") {
    for (let i = 1; i <= 3; i++) {
      const foe = foeAt(s, s.px + dx * i, s.py + dy * i);
      if (foe) { foe.x = s.px + dx; foe.y = s.py + dy; foe.stunned = 1; say(s, "The rope hauls the " + foeDef(foe).name + " to your feet, stunned."); return true; }
    }
    say(s, "The rope finds nothing to haul."); return false;
  }
  if (id === "lantern") {
    let n = 0;
    for (const f of regionOf(s).foes) if (f.awake && dist(f.x, f.y, s.px, s.py) <= 5) { f.stunned = Math.max(f.stunned, 2); n++; }
    say(s, "Lantern flare: " + n + " foe(s) blinded for two turns.");
    s.lastChoice = "You spent light instead of blood.";
    return true;
  }
  if (id === "salt") {
    for (let dy2 = -1; dy2 <= 1; dy2++) for (let dx2 = -1; dx2 <= 1; dx2++) {
      s.saltTiles.push({ x: s.px + dx2, y: s.py + dy2 });
    }
    for (const f of regionOf(s).foes) {
      if ((f.kind === "wraith" || f.kind === "revenant") && dist(f.x, f.y, s.px, s.py) <= 2) f.salted = true;
    }
    s.saltLines++; if (s.saltLines >= 2) award(s, "Salt Line");
    say(s, "Grave salt rings you. The dead cannot cross.");
    return true;
  }
  if (id === "bell") {
    let n = 0;
    for (const f of regionOf(s).foes) {
      if (dist(f.x, f.y, s.px, s.py) <= 6) { f.stunned = Math.max(f.stunned, 2); f.awake = true; n++; }
    }
    s.bells++; if (s.bells >= 3) award(s, "Bell-Ringer");
    say(s, "You toll the hand bell: " + n + " foe(s) stunned — and now all awake.");
    s.lastChoice = "You spent noise instead of blood.";
    return true;
  }
  if (id === "cloak") {
    if (s.cloakUsedIn === s.region) { say(s, "The cloak is spent in this region."); return false; }
    s.cloakUsedIn = s.region;
    for (let i = 0; i < 3; i++) {
      const nx = s.px + dx, ny = s.py + dy;
      if (!TERRAIN[tileAt(s, nx, ny)]?.walk || foeAt(s, nx, ny)) break;
      s.px = nx; s.py = ny;
    }
    pickup(s);
    say(s, "Goat-hair cloak: you dash through the danger.");
    return true;
  }
  if (id === "kettle") {
    const nearWarm = [[0,1],[0,-1],[1,0],[-1,0]].some(([ox, oy]) =>
      ["B", "S"].includes(tileAt(s, s.px + ox, s.py + oy)));
    if (!nearWarm) { say(s, "The kettle needs a brazier (B) or shrine (S) beside you."); return false; }
    s.hp = Math.min(s.maxHp, s.hp + 4); s.webbed = false; s.chilled = 0;
    say(s, "You brew at the fire. (+4 hp, webs and chill cleared)");
    return true;
  }
  return false;
}

export function outcome(s) {
  return {
    won: s.won, quest: s.world.quest.line, seed: s.seed,
    region: s.region + 1, turns: s.turn, kills: s.kills,
    shoves: s.shoves, medals: s.medals.slice(),
    line: s.won
      ? "OUTCOME: quest kept, came back down alive in " + s.turn + " turns."
      : "OUTCOME: died in region " + (s.region + 1) + " (" + regionOf(s).name +
        ") after " + s.turn + " turns. Death ends the run.",
  };
}
