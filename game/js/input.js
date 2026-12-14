// input.js — keyboard turns first (the brief's contract), mouse as a
// courtesy: click an adjacent tile to move, bump, or shove with Shift.

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};
const GEAR_KEYS = { "1": "rope", "2": "lantern", "3": "salt", "4": "bell", "5": "cloak", "6": "kettle" };

export function bindInput(state, onAction, onNewSeed) {
  let throwMode = false;
  let lastDir = [1, 0];
  window.addEventListener("keydown", (ev) => {
    const key = ev.key;
    if (key === "N") { onNewSeed(); return; }
    if (key === "." || key === " ") { ev.preventDefault(); onAction({ type: "wait" }); return; }
    if (key === "e" || key === "E") { onAction({ type: "eat" }); return; }
    if (key === "t" || key === "T") { throwMode = true; return; }
    if (GEAR_KEYS[key]) {
      onAction({ type: "gear", id: GEAR_KEYS[key], dx: lastDir[0], dy: lastDir[1] });
      return;
    }
    const dir = DIRS[key] || DIRS[key.toLowerCase()];
    if (dir) {
      ev.preventDefault();
      lastDir = dir;
      if (throwMode) { throwMode = false; onAction({ type: "throw", dx: dir[0], dy: dir[1] }); }
      else onAction({ type: "move", dx: dir[0], dy: dir[1], shove: ev.shiftKey });
    }
  });
  document.getElementById("map").addEventListener("click", (ev) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const cellW = rect.width / 46, cellH = rect.height / 23;
    const x = Math.floor((ev.clientX - rect.left) / cellW);
    const y = Math.floor((ev.clientY - rect.top) / cellH);
    const dx = Math.sign(x - state.px), dy = Math.sign(y - state.py);
    if (dx === 0 && dy === 0) { onAction({ type: "wait" }); return; }
    lastDir = [dx, dy];
    onAction({ type: "move", dx, dy, shove: ev.shiftKey });
  });
}
