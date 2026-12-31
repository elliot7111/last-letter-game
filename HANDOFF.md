# Handoff

Shared brief between the two AI assistants. The rules for it are in `AGENTS.md`.

## Now

- In progress: nothing. Personal frames use fixed slots 61 and 62. Use 63 or higher for the next one.
- Known problems: none written down yet.
- Not tested yet: a full ranked match online with three or more real players since the points changed. The scoring itself has tests. Join requests were tested with a stand-in for the directory, not with two real accounts.
- To add a missing answer: put it in `byHand57` in `site/index.html`, under the category number, as `Name|other name|other name` (songs: `Title|Artist`).

## Decisions

- Daily coins are a wheel, one spin a day: 10, 20, 50 or 75 coins. The eight slices are equally likely (10 ×3, 20 ×3, 50 ×1, 75 ×1).
- Ranked: only 1st and 2nd place gain points. 1st +25 RP, 2nd +10 RP, everyone else −10 RP. With two players, two teams or in Impostor, the losing side gets −10 RP. With three or four teams, the team that goes out last is second (+10 RP).

## Log

### 2026-12-31, HannesVarga with Claude: home screen lined up

- The four mode cards share their rows (`subgrid`, from 721px up), so icons, names and texts stay at the same height even when one of them wraps. The cards are a little wider, so every text normally fits on one line.
- The question mark at the top has the same gap as the other buttons.

### 2026-12-31, HannesVarga with Claude: Teams mode, join requests, countries under cities, return to lobby, season numbers

- Tournament is gone. Mode 8 is now Teams, for 3–8 online players: two to four teams (`rules.squads65`), and the whole team that is up answers at the same time. The first right answer counts. The trophy and its 30 coins are gone too.
- Players pick a team in the lobby, and the host can move or shuffle players. `settle63` puts everyone else on the smallest team. During a match `party33.teams63` holds the team number per player, `sides63()` returns it, and `mate63(a,b)` says if two players are on the same team, also for the normal team battle.
- In Teams `turn` is only one player of the team that is up, and becomes the player who acts. Ask `onTurn65(i)` instead of comparing a seat with `turn`, and use `name65(i)` for texts.
- Teammates see what the others type and can take it over with Finish it (`draft65` messages). The host only passes them to teammates. Unknown answers go to the other teams for a vote. Each team shares its lives. Someone who gives up or leaves is out, and the team plays on.
- The host can go back to the lobby at any time with the Lobby button, also from the leave window and after a game (`toLobby65`). Everyone stays in the same room. A game that was called off has no winner, and wagers are paid back.
- Friends in a lobby show up in Friends, with players, mode and category, and a Request to join button. The friend gets a card with a sound and lets them in or not (`#knock65`). Any player in the lobby can let their own friends in. This needed no change in Supabase: a lobby is reported as `playing` with a channel that starts with `mark65` and holds what the friends see (`doorChannel65`, `readDoor65`). The request goes straight between the two browsers, with the same one-time pass as spectating. The old switch Friend spectating is now called Open to friends and covers both.
- Cities show their country under the name, also in the chain. `cityCodes65` has two letters for every name in `extraLists[1]`, in the same order, so add a new city at the end of both. `cityPairs65` holds well-known names that two countries share. The countries come from Wikidata. About 5% are unknown (`--`) and show no country.
- The daily coin wheel has its own button at the top, next to the level (`#spin65`), with a green dot when a spin is ready. The wheel window no longer scrolls sideways.
- In Chaos Wheel the category always stands above the answer field, in green, and in yellow when it is new.
- An answer that was already used gives a locked sound, shakes the field and shows Already taken with who played it, also when it was under another name (`showTaken62`).
- When the Chaos Wheel changes the category, the wheel shows the category itself. During that round a yellow bar above the answer field says New category (`newCategory62`). It also shows after a passed vote and on the way back from a detour.
- Achievements and category titles pop up at the top, one at a time, with a sound (`unlocked62(kind,name,detail,gain)`). They wait for the wheel and for a level-up message.
- New sounds in `tunes60`: `taken`, `swap`, `badge`.
- Seasons have a number: December 2026 is Season 1, January 2027 is Season 2, and so on (`season64`). It shows on the Season Pass button, in the pass and with the rank. Only the name changed: the month is still the key in saved progress, so nobody loses anything.
- Tests added for all of this, and the ones for the tournament removed.

### 2026-12-31, Codex: Flying Cash glow alignment

- The mint pulse now starts outside the rank border, and the lives badge stays above the flying clip. Keep the glow offset matched to the 5px outer shadow in `.ring32`. The previous SVG circle scaled with the avatar and crossed the fixed-width border.

### 2026-12-31, Codex: Flying Cash

- The second personal frame has a winged money clip, a pulsing mint border and an ONLY YOURS label. Its owner can choose Wear it once on the main screen or equip it under Profile > Frames anytime.
- `orbit61` now handles both frames. Keep the preview circle positioned relative so the artwork stays inside its card. The clip counter-rotates to stay upright. Reduced motion stops the orbit, wings and glow. The same browser-side ownership and guest checks apply to both frames.

### 2026-12-31, HannesVarga with Claude: a personal frame (`e8a842b`, `032b0e9`)

- New avatar frame Wild horse, only for the player murran: a horse that gallops around the avatar. It is not in the shop. They get a message about it once on the main screen and find it under Profile > Frames. It needs a public username, claimed under Friends. Everyone in the room sees it.
- `frames32[61]` has a fourth value, the username it belongs to in lower case. `mayWear61` compares it with the username the directory confirmed, and hides the frame while the owner plays as a guest. `guardFrame61` drops it from cards without an account.
- The number 61 is fixed, so new season frames in `themes38` don't move it. Give the next personal frame a fixed number above 61.
- `horseRing61` places the drawing. A picture can't hold other elements, so the avatar gets a `horse-ring` holder of the same size.
- This is checked in the browser, like every other cosmetic. A real lock would need a table in Supabase, like the gifted titles have.
- One test added.

### 2026-12-31, HannesVarga with Claude: wager card and hover sound (`80ce59b`)

- A coin wager now drops in as a card at the top of the screen (`#wager60`) for everyone in the room, with Agree and Not now on it. It also shows for players who went back to the menu, and it tells who agreed or backed out. The text in the lobby is still there and does the same (`agree60`).
- `wagerNews60` decides what a change in the lobby means for a player. It asks again after any change if the player had agreed, and it leaves players alone who said Not now, unless the amount changes. Nothing changed in what is sent between players.
- A soft tick plays when the mouse moves onto anything you can press (`hoverTone60`). Only for a mouse, not for a disabled button, not when the page moves by itself, and never when sounds are muted. New buttons get it by themselves.
- Named sounds are in `tunes60`. Add one there and play it with `cueSound('name')`.
- Two tests added.

### 2026-12-31, HannesVarga with Claude: Beat the clock, titles, friends in a game, two backgrounds (`7e31876`)

- New on the start screen: Beat the clock. One player, no computer, one clock of 1, 2 or 3 minutes for the whole game. Every answer in the chain is a point and a new letter costs 5 seconds. It is `mode===12`. It is hidden from the normal mode lists, and it never counts as a win, a loss or the end of a streak. A run without a single answer gives no XP.
- High scores: `scores59` in the player's saved progress. Keys are `clock<seconds>:<category>` and `solo<mode>:<category>`; against the computer the score is the player's own correct answers. Shown in setup, during the game, at the end and under Player > Stats. See `saveScore59`.
- The equipped title now has its own line under the name in games, lobbies, results, the profile and the top bar. Use `title59(i)`. `tag24` no longer contains the title.
- Own pictures fill the whole round frame in a game. Before, they kept their lobby size.
- Add friend also works during a game: press a player, then Add friend. The other player gets a small bar with Accept and Not now. With public usernames on both sides the request also goes to the directory. A profile stays open while others play and closes on your own turn.
- Two backgrounds: `wall` is for the menu, `wall59` for the game (empty means the same as the menu). Each has its own photo. Switch at the top of Profile > Backgrounds.
- Invites play a sound (`cueSound('invite')`), once each, and never during a game. For this the page also checks for invites while another tab is in front, so friends now stay online as long as the game is open in a tab.
- Five tests added.

### 2026-12-31, HannesVarga with Claude: the Back button works inside the game (`e1e96cc`)

- Back on the mouse, in the browser or on a phone now undoes one thing at a time instead of leaving the site: it closes a pop-up (or returns to the panel it came from), goes back a setup step, or goes from the lobby to the menu while keeping the room. On the main screen it leaves the site as before.
- During a match Back asks "Leave game?" first. After a match online it asks before leaving the room, so a rematch isn't lost by accident.
- How it works: `depth58` counts how deep the player is, `syncBack58` gives each step a place in the browser's history, and `goBack58` does one step back. Screens and pop-ups are watched, so new ones work without extra code.
- A new panel that leads to other pop-ups can set `next58={name,open}` right before its `ask(...)`. Back then returns to it. See `openClub`.
- Browsers skip history places that were added without a click. That is why a match starts with a few spare places and they are only filled up again after a click or key press.
- Two tests added.

### 2026-12-31, HannesVarga with Claude: much bigger and cleaner answer lists (`3bd9ac6`)

- Every category got the well-known answers it was missing, from Wikidata. Footballers 49,000 → 79,000, Animals 300 → 16,000, Brands 3,200 → 12,000, Video games 11,600 → 20,000, Movies & series 53,000 → 66,000. Kosovo and four capitals were added too.
- They are in a new data line, `#more57`, one text per category with the best-known answers first. `moreAnswers57` puts them in front of the older lists when a category is chosen. The computer picks from the front, so it now names people you have heard of.
- Another name on the same line that used to be an answer of its own is now the same answer (Pelé and Edson Arantes do Nascimento), so it can't be played twice. `oldKeys57` remembers the old key so its picture is still found.
- Bands count without "The" (Weeknd, Beatles). Films and games that are only a number (1917, 2048) are read digit by digit, as Songs already did. See `digitTitles57`.
- Music artists also accepts artists with Wikipedia pages in 20 or more languages, even without a place in the listener list. The category text says so.
- Removed junk: game titles with "(US sales)" and similar, and film credits or whole sentences in the actor list.
- The first download grows by about 2.8 MB, from 9.6 to 12.4 MB. Start-up time is the same.
- Very obscure names were left out, so a category is still a challenge.
- In an online room everyone needs the new version, so reload tabs that were open before the update.
- Three tests added.

### 2026-12-30, HannesVarga with Claude: coin wheel and ranked points (`ce8975e`)

- The daily gift of 10 coins became the coin wheel under Player > Rewards. See `coinSlices56`, `claimSpin56` and `dailyWheel56`. The coins are saved before the wheel moves, so closing the page can't lose or repeat a spin. It still uses `claimed` in the player's saved progress.
- Ranked points now depend on the finishing place. See `rankPoints29` and `rankChange29`, which read `placements29` (first player out comes first). `progress29` takes the change as its last argument.
- Each player's own page works out their points, so a tab opened before this update still uses the old ones until it is reloaded.
- Two tests added.
