// Rubik's Cube solver entry: Kociemba two-phase search (cube.mjs/twophase.mjs, MIT, see NOTICE)
// driven harder than the house baseline: instead of stopping at the first solution of at most
// 22 moves, each cube gets a fixed deterministic node budget to keep searching for shorter
// solutions, capped at 21 moves. Node counts (never the clock) keep runs byte-identical.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODES_PER_CUBE = Number(process.env.CUBE_NODES ?? 30000000);

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let { moves } = solve(cube, { maxLength: 21, nodes: NODES_PER_CUBE });
  if (!moves) moves = solve(cube, { maxLength: 22, first: true }).moves;
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
