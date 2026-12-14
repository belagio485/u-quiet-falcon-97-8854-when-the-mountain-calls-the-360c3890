// main.js — boot, seed handling, and the four screenshot states.
// ?seed=<word> replays a run exactly. ?shot=cover|fight|return|end
// stages a real mid-run state of this same code for the screenshots:
// the cover, an ordinary encounter with its choice, the changed pass
// on the way back, and the run's end with its outcome.

import { newRun, act } from "./engine.js";
import { render } from "./render.js";
import { bindInput } from "./input.js";
import { makeRng, seedName } from "./rng.js";
import { changeRegionOnReturn } from "./world.js";

const els = { map: document.getElementById("map"), panel: document.getElementById("panel") };
const params = new URLSearchParams(location.search);
const seed = params.get("seed") || "ninebells-1";
let state = newRun(seed);

function draw() { render(state, els); }

function stageCover() {
  // A few honest steps east so the cover shows a run already moving,
  // with the first gear and the quest panel on screen.
  for (let i = 0; i < 6; i++) act(state, { type: "move", dx: 1, dy: 0 });
  state.gear.push("rope");
  state.log.push("Gear found: climbing rope ~ — [1] pull a foe to your feet.");
}

function stageFight() {
  // Region 3, the Scree Choir: a golem about to slam, an archer with a
  // marked line, gear in hand. The panel spells out the choice.
  state.region = 2;
  const region = state.world.regions[2];
  region.visited = true;
  state.clueKnown = true;
  state.gear = ["rope", "crampons", "lantern", "bell"];
  state.px = 22; state.py = 11;
  region.grid[11][22] = ".";
  region.foes = [
    { kind: "golem", x: 23, y: 11, hp: 12, maxHp: 12, intent: "slam", stunned: 0, awake: true, salted: false },
    { kind: "archer", x: 30, y: 11, hp: 5, maxHp: 5, intent: "shoot", stunned: 0, awake: true, salted: false },
    { kind: "wolf", x: 19, y: 8, hp: 6, maxHp: 6, intent: "lunge", stunned: 0, awake: true, salted: false },
    { kind: "goat", x: 26, y: 15, hp: 4, maxHp: 4, intent: "charge", stunned: 0, awake: false, salted: false },
  ];
  for (const f of region.foes) region.grid[f.y][f.x] = ".";
  state.log = ["Region 3 of 9: Scree Choir. Every step rings.",
    "TRUE CLUE — " + state.world.clueText,
    "The golem telegraphs SLAM; the archer's line is marked red."];
}

function stageReturn() {
  // Quest done, heading down through region 5 at night: avalanche
  // rubble, meltwater, revenants on the old route.
  state.questDone = true; state.returning = true; state.clueKnown = true;
  state.gear = ["rope", "crampons", "lantern", "pick", "salt", "cloak", "bell"];
  state.region = 4;
  const region = state.world.regions[4];
  region.visited = true;
  const notes = changeRegionOnReturn(region, makeRng(seed + "::shot-return"));
  state.px = region.east.x - 3; state.py = region.east.y;
  state.log = ["QUEST DONE. Now come back down through all nine regions.",
    ...notes.map((n) => "THE PASS CHANGED: " + n),
    "Night on the return. Salt stops the revenants; meltwater pushes west."];
}

function stageEnd() {
  state.questDone = true; state.returning = true; state.clueKnown = true;
  state.gear = ["rope", "crampons", "lantern", "pick", "salt", "cloak", "bell", "kettle"];
  state.region = 0; state.turn = 412; state.kills = 17; state.shoves = 9;
  state.hp = 11; state.medals = ["Quest Kept", "Came Back Down", "Shoved, Not Slain", "Bell-Ringer"];
  state.over = true; state.won = true;
  state.log = ["You come back down with the quest kept. The ninth bell tolls once.",
    "Death would have ended the run; the pass let you through instead."];
}

const shot = params.get("shot");
if (shot === "cover") stageCover();
else if (shot === "fight") stageFight();
else if (shot === "return") stageReturn();
else if (shot === "end") stageEnd();

bindInput(state,
  (action) => { act(state, action); draw(); },
  () => {
    const next = seedName(makeRng(String(Date.now())));
    location.search = "?seed=" + encodeURIComponent(next);
  });
draw();
