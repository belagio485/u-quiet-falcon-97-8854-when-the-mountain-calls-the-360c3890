// main.ts — hand-in program for NINEBELLS PASS (Node 22, stdlib only).
// The grader runs `node /bot/main.ts` with cwd `/`, so every path here is
// resolved from this file's own URL, never from the working directory.
// It copies game/ and screenshots/ to /output and writes dossier.json
// with the kit library's buildDossier, byte for byte as the gate rebuilds it.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.OUTPUT_DIR || "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });

// Dossier is built from the /output copy, exactly what the gate rebuilds.
const dossier = buildDossier(out, { text_max_bytes: 163840 });
writeFileSync(join(out, "dossier.json"), dossier);
console.log("NINEBELLS PASS dossier written: " + dossier.length + " bytes");
