# Rubik's Cube solver

Node 22 entry (`main.ts`) for make.fun's Rubik's Cube solver bounty. Reads
`$MAKEFUN_INPUT_DIR/<id>/cube.txt` (54-letter facelet string, Kociemba order)
and writes `$MAKEFUN_OUTPUT_DIR/<id>/solution.txt` (space-separated moves,
half-turn metric).

The search is Kociemba's two-phase algorithm (`cube.mjs` / `twophase.mjs`,
MIT, see NOTICE), driven with a fixed deterministic budget of 30M search
nodes per cube and a 21-move cap, so it keeps looking for shorter solutions
instead of stopping at the first one. Node counts, never the clock, decide
when to stop, so two runs write identical bytes.

Practice set (kit): solutions of 18–21 moves in ~15 s for all 10 cubes,
score 667,388 vs the house baseline's 585,405 on the same set.
