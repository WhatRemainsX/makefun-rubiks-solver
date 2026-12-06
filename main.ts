// Rubik's Cube solver entry: Kociemba two-phase search (cube.mjs/twophase.mjs, MIT, see NOTICE)
// run on all 24 rotation conjugates of each cube and on each conjugate's inverse (48 views),
// each with a fixed deterministic node budget; the shortest verified solution wins.
// Node counts (never the clock) keep runs byte-identical.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, FACES, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODES_PER_VIEW = 1200000;

// Facelet geometry: normal, picture-right and picture-down vectors per face.
const N = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
const Rt = { U: [1, 0, 0], D: [1, 0, 0], R: [0, 0, -1], L: [0, 0, 1], F: [1, 0, 0], B: [-1, 0, 0] };
const Dn = { U: [0, 0, 1], D: [0, 0, -1], R: [0, -1, 0], L: [0, -1, 0], F: [0, -1, 0], B: [0, -1, 0] };
const geo = [];
for (const f of FACES)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      geo.push({ p: [0, 1, 2].map((i) => N[f][i] + Rt[f][i] * (c - 1) + Dn[f][i] * (r - 1)), n: N[f] });
const idx = new Map(geo.map((g, i) => [g.p.join(',') + '|' + g.n.join(','), i]));

// The 24 rotation matrices (signed permutations with determinant +1), fixed order.
const rots = [];
for (const perm of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]])
  for (let s = 0; s < 8; s++) {
    const sg = [s & 1 ? -1 : 1, s & 2 ? -1 : 1, s & 4 ? -1 : 1];
    const M = [0, 1, 2].map((i) => { const row = [0, 0, 0]; row[perm[i]] = sg[i]; return row; });
    const det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1])
      - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0])
      + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    if (det === 1) rots.push(M);
  }
const applyM = (M, v) => M.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);

function conjugate(s, M) {
  const faceMap = {};
  for (const f of FACES) {
    const n2 = applyM(M, N[f]).join(',');
    faceMap[f] = [...FACES].find((g) => N[g].join(',') === n2);
  }
  const out = new Array(54);
  geo.forEach((g, i) => { out[idx.get(applyM(M, g.p).join(',') + '|' + applyM(M, g.n).join(','))] = faceMap[s[i]]; });
  return { s: out.join(''), faceMap };
}

function inverse(c) {
  const r = new Cube();
  for (let i = 0; i < 8; i++) { r.cp[c.cp[i]] = i; r.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { r.ep[c.ep[i]] = i; r.eo[c.ep[i]] = c.eo[i]; }
  return r;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const s = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const orig = Cube.fromFacelets(s);
  if (orig === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  for (const M of rots) {
    const { s: s2, faceMap } = conjugate(s, M);
    const c2 = Cube.fromFacelets(s2);
    if (c2 === null) continue;
    const invMap = {};
    for (const f of FACES) invMap[faceMap[f]] = f;
    for (const isInv of [false, true]) {
      const r = solve(isInv ? inverse(c2) : c2, { maxLength: 20, nodes: NODES_PER_VIEW });
      if (!r.moves || (best && r.moves.length >= best.length)) continue;
      let mv = r.moves;
      if (isInv) mv = mv.slice().reverse().map((m) => ((m / 3) | 0) * 3 + [2, 1, 0][m % 3]);
      mv = mv.map((m) => FACES.indexOf(invMap[FACES[(m / 3) | 0]]) * 3 + (m % 3));
      if (orig.clone().apply(mv).isSolved()) best = mv;
    }
    if (best && best.length <= 16) break;
  }
  if (!best) best = solve(orig, { maxLength: 22, first: true }).moves ?? [];
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
