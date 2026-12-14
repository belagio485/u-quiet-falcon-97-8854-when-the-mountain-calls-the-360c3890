// render.js — draws the pass as coloured ASCII and the panel that makes
// the run legible at a glance: seed, region x/9, quest, true clue, gear,
// the encounter choice, and the outcome when the run ends.

import { FOES, GEAR, CONTROLS } from "./data.js";
import { threatenedTiles, choicePreview, outcome } from "./engine.js";
import { W, H } from "./world.js";

const TILE_CLASS = {
  "#": "rock", ".": "trail", ",": "snow", ":": "scree", "=": "ice",
  "~": "water", "*": "thorn", "T": "pine", "^": "peak", "+": "gate",
  "<": "gate", "B": "brazier", "S": "shrine", "X": "rubble", "¤": "quest",
};

export function render(state, els) {
  const region = state.world.regions[state.region];
  const threats = threatenedTiles(state);
  const night = state.returning;
  let html = "";
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const foe = region.foes.find((f) => f.x === x && f.y === y && f.hp > 0);
      const item = region.items.find((i) => i.x === x && i.y === y);
      let glyph, cls;
      if (x === state.px && y === state.py) { glyph = "@"; cls = "player"; }
      else if (foe) {
        glyph = FOES.find((f) => f.id === foe.kind).glyph;
        cls = foe.guardian ? "guardian" : foe.awake ? "foe" : "foe-asleep";
        if (foe.stunned > 0) cls += " stunned";
      } else if (item) {
        glyph = item.kind === "gear" ? GEAR.find((g) => g.id === item.id).glyph
              : item.kind === "ration" ? "%" : "o";
        cls = item.kind === "gear" ? "gear" : "item";
      } else {
        glyph = region.grid[y][x];
        cls = TILE_CLASS[glyph] || "trail";
      }
      if (threats.has(x + "," + y) && !(x === state.px && y === state.py)) cls += " threatened";
      if (state.saltTiles.some((t) => t.x === x && t.y === y)) cls += " salt";
      html += '<span class="' + cls + '">' + glyph + "</span>";
    }
    html += "\n";
  }
  els.map.innerHTML = html;
  els.map.className = night ? "night" : "day";

  const gearLine = state.gear.length
    ? state.gear.map((id) => {
        const g = GEAR.find((x) => x.id === id);
        return g.glyph + " " + g.name + (g.key !== "passive" ? " [" + g.key + "]" : "");
      }).join(" · ")
    : "none yet — gear in the pass gates the danger ahead";
  const hpBar = "█".repeat(Math.max(0, state.hp)) + "░".repeat(Math.max(0, state.maxHp - state.hp));
  const end = state.over ? outcome(state) : null;

  els.panel.innerHTML =
    "<h1>NINEBELLS PASS</h1>" +
    '<p class="tag">Every foe shows its next move. Shove it, blind it, ' +
    "salt it, or step off the mark — the ordinary fight is the choice.</p>" +
    '<p class="seed">Seed <b>' + state.seed + "</b> · Region <b>" +
      (state.region + 1) + " of 9</b> — " + region.name +
      (state.returning ? ' · <b class="return">RETURN: the pass has changed</b>' : "") + "</p>" +
    '<p class="quest">Quest: <b>' + state.world.quest.line + "</b>" +
      (state.questDone ? " <b>DONE — get back to region 1.</b>" : "") + "</p>" +
    '<p class="clue">' + (state.clueKnown
      ? "True clue: " + state.world.clueText
      : "True clue: waiting in region 2 (Goatherd Steps).") + "</p>" +
    '<p class="vitals">@ HP ' + state.hp + "/" + state.maxHp + " " + hpBar +
      " · stamina " + state.stamina + " · stones " + state.stones +
      " · rations " + state.rations + " · turn " + state.turn + "</p>" +
    '<p class="gear">Gear: ' + gearLine + "</p>" +
    '<p class="choice">' + choicePreview(state) + "</p>" +
    (end
      ? '<p class="outcome">' + end.line + "<br>Medals: " +
        (end.medals.join(", ") || "none") + " · kills " + end.kills +
        " · shoves " + end.shoves + "<br>Press N for a new seed.</p>"
      : "") +
    '<div class="log">' + state.log.map((l) => "<p>" + l + "</p>").join("") + "</div>" +
    '<p class="controls">' + CONTROLS.join("<br>") + "</p>" +
    '<p class="credits">Original ASCII art drawn in code for this game; ' +
    "no external asset packs used. Glyphs: @ you · + gate east · &lt; gate back · " +
    "¤ quest · B brazier · S shrine · X avalanche · red tiles are threatened.</p>";
}
