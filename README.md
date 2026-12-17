# Rainbowed

A Flash-era stickman shooter where every enemy bursts into rainbows. Play it at https://rainbowed.ca

Plain static files, no build step. Cloudflare serves the `public/` folder (see `wrangler.jsonc`), and every push to `main` redeploys it.

It plays offline: `public/sw.js` (a service worker, registered only on rainbowed.ca and localhost) keeps a copy of every file index.html loads, plus the fonts. Online it always fetches fresh files first, so updates still show up right away; with no signal, or a signal too weak to answer within a few seconds, it uses the copy. Scores set offline are kept on the device and sent to the leaderboard when there's signal again.

The one bit of server code is `src/worker.js`: the arcade-style leaderboard (top 10 per arena, three initials) at `/api/scores`, stored in a Workers KV namespace that Wrangler creates on the first deploy. To remove a bad entry, open the SCORES namespace in the Cloudflare dashboard (Storage & Databases > KV) and edit the `top:<arena>` key. Opened as a file or from the offline bundle, the game just skips the leaderboard.

## Layout

```
public/
  index.html          page markup; loads the scripts below in order
  style.css
  js/engine/          shared game engine
    core.js           constants, canvas, state, the ARENAS and BOSSES registries
    input.js          keyboard, mouse, touch, secret codes, start and game-over screens
    world.js          physics, spawning, effects, damage, kicks, aiming
    weapons.js        supply crates (every 15 kills) and the rainbow grenade launcher
    wipe.js           the rainbow wipe when you die (fills the arena, shatters into confetti)
    sound.js          the few sounds (the cabin's laugh, thunder, the shotgun, hold music, the ding, the stamp, a trap snapping, a howl, a snore, a mosquito, a singing fish, an alarm, a rifle), synthesized with Web Audio
    bosses.js         boss loop, spawning, knockouts, cutscene camera
    update.js         the per-frame update
    draw.js           drawing and HUD
    padlayout.js      the Move buttons editor for touch controls
    board.js          the leaderboard on the game-over screen (initials entry, top 10)
  js/arenas/          one file per arena (shelves, name, boss loop)
  js/bosses/          one file per boss
  js/main.js          picks the arena and starts the game
src/worker.js         the Worker: static files plus the /api/scores leaderboard
tests/sim.js          headless gameplay tests
tests/worker.mjs      leaderboard Worker tests
tools/bundle.py       bundles everything into one HTML file (previews, offline play)
IDEAS.md              what's next
public/og.png         the link-preview image (Bluesky, Discord, iMessage...)
public/robots.txt, sitemap.xml   for search engines
```

## Adding an arena

Create `public/js/arenas/<name>.js`:

```js
ARENAS['grandmas-house'] = {
  id: 'grandmas-house', number: 2, name: "Grandma's House",
  plats: [{x: 90, y: 305, w: 170}, ...],          // shelves: left edge, top, width
  bossLoop: ['giant', 'dustbunny', 'giant', 'chancla'],
  drawStage() { ... },                            // optional: custom background and furniture
};
```

and add a `<script>` tag for it in `index.html`, after the engine core. The start screen shows every arena in one swipeable row (arrows and arrow keys too), opening on the one you played last, so there's no limit on how many there are. Add the arena's id to `ARENAS` in `src/worker.js` to give it a leaderboard.

## Adding a boss

Create `public/js/bosses/<name>.js` and register it:

```js
BOSSES.dustbunny = {
  name: 'THE DUST BUNNY', ko: 'DUST BUSTED', pts: 7500, koZoom: 2,
  warning: 'Something is stirring under the couch.',
  spawn(level) { return {x, y, hp, scale: 1, st: 'enter', ...}; },
  update(b, dt, fighting, dx, dy) { ... },
  // optional: draw, drawUnder, zone, damage, aimPoint, intro, koY, explode, afterExplode
};
```

A boss with a `timer` field gets a "SURVIVE 0:45" countdown under its health bar. See `bosses/eraser.js` for a full example.

## Arena hooks

Besides `drawStage`, `drawOver`, `spawnPoint` and `setup`, an arena can define `holdEnemy(e, dt)` (return true to keep a stickman busy instead of chasing: the Waiting Room's seated ticket-holders; the Woods' snared, netted and burning stickmen), `onKill(e)`, `onSplat(x, y, h, r)` (return false to stop a splat sticking), `fireHook(angle)` (take over a shot: Buster's frisbee, the Fishing Cabin's rifle; return a number to set the cooldown), `drawHeld(hx, hy, cos, sin)` (draw something else in your hands), and `shotBlock(e, bullet)` (return true to soak up a shot: the Precast Plant's hard hats). Bullets can carry `pierce` (stickmen they go through) and `dmg` (a boss damage multiplier).

## Weapons per arena

An arena with `shotgun: true` swaps the pistol for a 6-shell shotgun (a spread of short-range pellets, shells loaded one at a time). Uncle's Creepy Cabin uses it.

Guns you bring: the pistol, plus the shotgun (unlocked by surviving the Tree in Uncle's Creepy Cabin) and the hunting rifle (unlocked by surviving THE SNORE in the Fishing Cabin). Unlocks are saved on the device (`rsb-guns`), not with a cheat code on. You pick one on the arena screen (◀ ▶, or the up and down arrow keys); there's no swapping during a run. The Creepy Cabin always hands you its shotgun. Each leaderboard score keeps the gun it was set with (`g`). In the console, `gunsOpen.rifle = true` unlocks one for testing.

## Testing

```
node tests/sim.js
node tests/worker.mjs
```

Runs scripted games against the real files and checks the boss loop, Rainbow Mode, kicks, right-click, wall flips, reloading, the secret codes and the Eraser. Run it before pushing.

For playtesting, add a boss name to the address to start one kill before it: `#giant`, `#sensei`, `#giant2`, `#eraser` on Page One, `#dustbunny`, `#chancla` for Grandma's House, `#inkblob`, `#slowone` for The Long Hallway, `#cub`, `#clowncar` for The Bear Cave, `#rooster`, `#grandpa` for Grandpa's Farm, `#hand`, `#tree` for Uncle's Creepy Cabin, `#printer`, `#clerk` for The Waiting Room, `#trapper`, `#wolf` for The Woods, `#mosquito`, `#snore` for The Fishing Cabin, `#foreman`, `#pour` for The Precast Plant, or `#carolers`, `#chimney` for Home for the Holidays (the link switches arenas). On the farm, `arena.busterTime('fetch')` (or `zoomies`, `herd`, `nap`) in the console sets Buster off. In Grandma's House, `arena.sophyTime('light')` in the browser console makes Sophy go for the ceiling light. Secret codes: `sophy` (no reloading), `loaf` (10 hearts). Type them anywhere on a keyboard, or on a phone tap the small line above the title five times to open a code box, which also takes a boss name (`chancla`, `eraser`, `giant2`...) to jump to that boss. Runs with a code on don't save a best score.
