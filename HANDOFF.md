# Handoff

Shared brief between the two AI assistants. The rules for it are in `AGENTS.md`.

## Now

- In progress: nothing.
- Known problems: none written down yet.
- Not tested yet: a full ranked match online with three or more real players since the points changed. The scoring itself has tests.

## Decisions

- Daily coins are a wheel, one spin a day: 10, 20, 50 or 75 coins. The eight slices are equally likely (10 ×3, 20 ×3, 50 ×1, 75 ×1).
- Ranked: only 1st and 2nd place gain points. 1st +25 RP, 2nd +10 RP, everyone else −10 RP. With two players, two teams or in Impostor, the losing side gets −10 RP.

## Log

### 2026-12-30, HannesVarga with Claude: coin wheel and ranked points (`ce8975e`)

- The daily gift of 10 coins became the coin wheel under Player > Rewards. See `coinSlices56`, `claimSpin56` and `dailyWheel56`. The coins are saved before the wheel moves, so closing the page can't lose or repeat a spin. It still uses `claimed` in the player's saved progress.
- Ranked points now depend on the finishing place. See `rankPoints29` and `rankChange29`, which read `placements29` (first player out comes first). `progress29` takes the change as its last argument.
- Each player's own page works out their points, so a tab opened before this update still uses the old ones until it is reloaded.
- Two tests added.
