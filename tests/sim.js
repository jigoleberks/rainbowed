// Headless gameplay tests. Run with: node tests/sim.js
// Loads the real game files (in the order index.html lists them) into a fake browser,
// plays scripted runs at 60fps, and checks that the main features still behave.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUBLIC = path.join(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const source = scripts.map(src => fs.readFileSync(path.join(PUBLIC, src), 'utf8')).join('\n;\n');

function boot(hash = '') {
  const drawn = [];
  const listeners = {}, winListeners = {};
  const ctx2d = () => new Proxy({}, {
    get: (t, k) => {
      if (k === 'measureText') return s => ({width: String(s).length * 10});
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({addColorStop() {}});
      if (k === 'fillText') return s => drawn.push(String(s));
      return k in t ? t[k] : () => {};
    },
    set: (t, k, v) => (t[k] = v, true),
  });
  const els = {};
  const el = id => els[id] || (els[id] = {
    id, hidden: false, textContent: '', dataset: {},
    addEventListener: (t, f) => (listeners[id + ':' + t] = listeners[id + ':' + t] || []).push(f),
    getContext: ctx2d, getBoundingClientRect: () => ({width: 800, height: 450, left: 0, top: 0}),
    classList: {add() {}, remove() {}, toggle() {}, contains() { return false; }}, setPointerCapture() {},
    children: [], appendChild(c) { this.children.push(c); return c; },
  });
  let raf = null, now = 0;
  const sandbox = {
    document: {getElementById: el, createElement: () => el('_c' + Math.random()), querySelectorAll: () => [], activeElement: null},
    matchMedia: () => ({matches: false}),
    localStorage: {getItem: () => null, setItem() {}},
    ResizeObserver: class { observe() {} },
    location: {hash},
    addEventListener: (t, f) => (winListeners[t] = winListeners[t] || []).push(f),
    requestAnimationFrame: f => (raf = f),
    performance: {now: () => now},
    Math, console,
  };
  sandbox.window = sandbox;
  const context = vm.createContext(sandbox);
  vm.runInContext(source, context, {filename: 'game.js'});
  const g = {
    get: expr => vm.runInContext(expr, context),
    run: code => vm.runInContext(code, context),
    drawn,
    step(n = 1) { for (let i = 0; i < n; i++) { now += 1000 / 60; raf(now); } },
    seconds(s, each) { for (let i = 0; i < s * 60; i++) { now += 1000 / 60; raf(now); if (each) each(i); } },
    start() { (listeners['go:click'] || []).forEach(f => f()); },
    key(code, down = true, key = '', target) { (winListeners[down ? 'keydown' : 'keyup'] || []).forEach(f => f({code, key, target, repeat: false, preventDefault() {}})); },
    tap(code) { this.key(code, true); this.key(code, false); },
    type(word) { for (const c of word) this.key('Key' + c.toUpperCase(), true, c); },
    pointer(type, o) { (listeners['game:' + type] || []).forEach(f => f(Object.assign({pointerType: 'mouse', clientX: 500, clientY: 200, pointerId: 1, preventDefault() {}}, o))); },
    saw: re => drawn.some(s => re.test(s)),
    godMode() { this.run('hurt = function () {};'); },
    el,
    click(id) { (listeners[id + ':click'] || []).forEach(f => f()); },
  };
  return g;
}

const results = [];
function test(name, fn) {
  try { fn(); results.push([true, name]); }
  catch (e) { results.push([false, name + ': ' + e.message]); }
}
function ok(cond, msg) { if (!cond) throw new Error(msg); }

test('boots to the title screen on Page One', () => {
  const g = boot();
  ok(g.get('state') === 'title', 'state is ' + g.get('state'));
  ok(g.get('arena.id') === 'page-one', 'arena is ' + g.get('arena.id'));
  ok(g.get('PLATS.length') === 3, 'expected 3 shelves');
});

test('start screen lists the arenas, and Arenas goes back to it', () => {
  const g = boot();
  const cards = g.el('arena-list').children;
  ok(cards.length >= 2, 'cards: ' + cards.length);
  ok(cards[0].disabled === false && cards[0].children[1].textContent === 'Page One', 'first card should be a playable Page One');
  ok(cards.some(c => !c.disabled && c.children[1].textContent === "Grandma's House"), "Grandma's House should be playable");
  g.run("pickArena('page-one')");
  ok(g.get('state') === 'play', 'picking an arena did not start a run');
  g.run('showOver()');
  ok(g.el('ov-actions').hidden === false && g.el('arena-list').hidden === true, 'game over should show Again and Arenas');
  g.click('to-arenas');
  ok(g.get('state') === 'title' && g.el('arena-list').hidden === false, 'Arenas did not return to the picker');
});

test('skip links start one kill before the boss', () => {
  for (const [hash, kills, kind] of [['#giant', 24, 'giant'], ['#sensei', 49, 'sensei'], ['#giant2', 74, 'giant'], ['#eraser', 99, 'eraser']]) {
    const g = boot(hash); g.start();
    ok(g.get('kills') === kills, hash + ' kills ' + g.get('kills'));
    ok(g.get('nextBossKind()') === kind, hash + ' next boss ' + g.get('nextBossKind()'));
  }
});

test('full boss loop: Giant, Sensei, Giant, Eraser, then Giant again', () => {
  const g = boot('#giant'); g.start(); g.godMode(); g.run('eraseMe = function () {};'); g.type('sophy'); g.key('KeyJ');
  const order = [];
  g.seconds(400, i => {
    const k = g.get('boss && boss.kind');
    if (k && order[order.length - 1] !== k) order.push(k);
    if (i % 45 === 0) g.tap('KeyW');
  });
  const want = ['giant', 'sensei', 'giant', 'eraser', 'giant'];
  ok(want.every((k, i) => order[i] === k), 'got ' + order.join(','));
});

test('the first Giant throw glows and drops Rainbow Mode', () => {
  const g = boot('#giant'); g.start(); g.godMode(); g.key('KeyJ');
  let glow = false, pickup = false;
  g.seconds(40, () => { if (g.get('enemies.some(e => e.glow)')) glow = true; if (g.get('pickups.length')) pickup = true; });
  ok(glow, 'no glowing stickman'); ok(pickup, 'no rainbow pickup dropped');
});

test('Rainbow Mode: invincible, no gun, touching rainbows stickmen', () => {
  const g = boot(); g.start(); g.step(5);
  g.run('rainbowT = RAINBOW_TIME; hp = 5;');
  g.run("enemies.push({x: player.x + 10, y: player.y, vx:0, vy:0, onGround:true, facing:-1, phase:0, speed:100, drop:0, jumpCd:1});");
  const k0 = g.get('kills');
  g.key('KeyJ'); g.step(10);
  ok(g.get('kills') > k0, 'touch did not rainbow the stickman');
  ok(g.get('hp') === 5, 'lost health in Rainbow Mode');
  ok(g.get('ammo') === 12, 'gun fired in Rainbow Mode');
});

test('kicks launch stickmen into chains', () => {
  const g = boot(); g.start(); g.godMode();
  g.seconds(60, i => { if (i % 20 === 0) g.tap('KeyK'); });
  ok(g.saw(/^KICK!$/), 'no kick landed'); ok(g.saw(/^CHAIN x[2-9]/), 'no chain');
});

test('right click kicks, alone and while holding fire', () => {
  const g = boot(); g.start(); g.step(10);
  g.pointer('pointerdown', {button: 2, buttons: 2}); g.step(2);
  ok(g.get('player.kickT') > 0, 'right click alone did not kick');
  g.pointer('pointerup', {button: 2, buttons: 0}); g.step(40);
  g.pointer('pointerdown', {button: 0, buttons: 1}); g.pointer('pointermove', {button: 2, buttons: 3}); g.step(2);
  ok(g.get('player.kickT') > 0, 'right click while firing did not kick');
});

test('wall flip pushes you away from the wall', () => {
  const g = boot(); g.start(); g.godMode(); g.run('spawn = function () {}; enemies = [];');
  g.key('KeyA'); g.step(130); g.tap('KeyW'); g.step(10); g.tap('KeyW'); g.step(3); g.key('KeyA', false);
  ok(g.get('player.vx') > 250, 'vx ' + g.get('player.vx'));
});

test('the gun reloads after 12 shots', () => {
  const g = boot(); g.start(); g.key('KeyJ'); g.step(100);
  ok(g.saw(/^RELOADING$/), 'never reloaded');
});

test('hidden code box: five taps reveal it; codes and boss names work; typing in it is ignored by the game', () => {
  const g = boot();
  ok(g.el('code-form').hidden === true, 'code box should start hidden');
  for (let i = 0; i < 5; i++) g.click('ov-arena');
  ok(g.el('code-form').hidden === false, 'five taps did not reveal the code box');
  ok(/Sophy mode on/.test(g.get("applyCode('SOPHY')")) && g.get('cheatSophy') === true, 'sophy via the box');
  g.get("applyCode('sophy')");
  ok(g.get('applyCode("banana")') === 'Nothing happened.', 'unknown code');
  g.get("applyCode('chancla')");
  ok(g.get('state') === 'play' && g.get('arena.id') === 'grandmas-house' && g.get('kills') === 99, 'chancla code: ' + g.get('arena.id') + ' ' + g.get('kills'));
  ok(g.el('code-form').hidden === true, 'code box should hide once a run starts');
  const h = boot(); h.start();
  h.key('KeyS', true, 's', {tagName: 'INPUT'});
  ok(h.get('keys.down') !== true, 'typing in the code box moved the player');
});

test('game over shows time survived and accuracy', () => {
  const g = boot(); g.start(); g.key('KeyJ');
  g.seconds(20, () => {});
  const fired = g.get('shotsFired'), hit = g.get('shotsHit');
  ok(fired > 50 && hit > 0 && hit <= fired, 'fired ' + fired + ' hit ' + hit);
  ok(Math.abs(g.get('runTime') - 20) < 0.5, 'runTime ' + g.get('runTime'));
  const stats = g.get('runStats()');
  ok(stats[0][1] === '0:20' && /^\d+%$/.test(stats[1][1]), JSON.stringify(stats));
  g.run('showOver()');
  ok(g.el('ov-stats').hidden === false && g.el('ov-stats').children.length === 3, 'stats not shown on game over');
});

test('sophy code: bottomless magazine and no saved score', () => {
  const g = boot(); g.start(); g.type('sophy'); g.key('KeyJ'); g.step(240);
  ok(g.get('ammo') === 12 && g.get('reloadT') === 0, 'ammo ' + g.get('ammo'));
  ok(g.get('runCheated') === true, 'run not marked as cheated');
});

test('loaf code: 10 hearts, and the Eraser costs 5 instead of the run', () => {
  const g = boot('#eraser'); g.start(); g.type('loaf');
  ok(g.get('hp') === 10, 'hp ' + g.get('hp'));
  g.godMode(); g.key('KeyJ');
  let saved = false;
  g.seconds(60, () => { if (g.get('hp') === 5 && g.get('state') === 'play') saved = true; });
  ok(saved, 'the Eraser touch did not cost exactly 5 hearts');
});

test('Eraser: survive 45 seconds and it gets bored', () => {
  const g = boot('#eraser'); g.start(); g.godMode(); g.run('eraseMe = function () {}; dropCrate = function () {};'); g.key('KeyJ');
  g.seconds(60, () => {});
  ok(g.saw(/THE ERASER GOT BORED/), 'eraser never left');
});

test('Eraser: first sweep is the floor, and the floor comes up every round', () => {
  for (let run = 0; run < 5; run++) {
    const g = boot('#eraser'); g.start(); g.godMode(); g.run('eraseMe = function () {}; dropCrate = function () {};'); g.key('KeyJ');
    const rows = [];
    g.seconds(60, () => { const r = g.get("boss && boss.kind === 'eraser' && boss.st === 'sweep' ? boss.row : null"); if (r !== null && rows[rows.length - 1] !== r) rows.push(r); });
    ok(rows[0] === 400, 'first sweep row ' + rows[0]);
    for (let k = 0; k + 4 <= rows.length; k++) ok(rows.slice(k, k + 4).includes(400), 'no floor sweep in ' + rows.slice(k, k + 4));
  }
});

test('Eraser: touching it ends the run with its own message', () => {
  const g = boot('#eraser'); g.start(); g.godMode(); g.key('KeyJ');
  g.seconds(60, () => {});
  ok(g.get('deathTitle') === 'You got erased.', 'deathTitle ' + g.get('deathTitle'));
});

/* ---------- Grandma's House ---------- */

test("Grandma's House: picking it loads its furniture, Sophy and the boss loop", () => {
  const g = boot(); g.run("pickArena('grandmas-house')");
  ok(g.get('state') === 'play', 'did not start');
  ok(g.get('PLATS.length') === 5, 'expected 5 pieces of furniture, got ' + g.get('PLATS.length'));
  ok(g.get("arena.bossLoop.join()") === 'giant,dustbunny,giant,chancla', 'boss loop ' + g.get('arena.bossLoop.join()'));
  ok(g.get('props.some(p => p.front)'), 'Sophy is missing');
  g.seconds(20, () => {});
  ok(g.get('enemies.length') > 0, 'no stickmen came in');
});

test("Grandma's House: skip links switch arenas", () => {
  const g = boot('#chancla'); g.start();
  ok(g.get('arena.id') === 'grandmas-house' && g.get('kills') === 99, 'arena ' + g.get('arena.id') + ' kills ' + g.get('kills'));
  const h = boot('#dustbunny'); h.start();
  ok(h.get('arena.id') === 'grandmas-house' && h.get('kills') === 49, 'dustbunny link');
});

test("Grandma's House: full boss loop, Giant, Dust Bunny, Giant, La Chancla, Giant", () => {
  const g = boot('#giant'); g.run("pickArena('grandmas-house')"); g.godMode(); g.type('sophy'); g.key('KeyJ');
  const order = [];
  g.seconds(420, i => {
    const k = g.get('boss && boss.kind');
    if (k && order[order.length - 1] !== k) order.push(k);
    if (i % 45 === 0) g.tap('KeyW');
  });
  const want = ['giant', 'dustbunny', 'giant', 'chancla', 'giant'];
  ok(want.every((k, i) => order[i] === k), 'got ' + order.join(','));
});

test('Dust Bunny splits into smaller bunnies and the swarm can be cleared', () => {
  const g = boot('#dustbunny'); g.start(); g.godMode(); g.type('sophy'); g.key('KeyJ');
  let most = 0, split = false;
  g.seconds(90, () => { const n = g.get("boss && boss.kind === 'dustbunny' ? boss.bunnies.length : 0"); most = Math.max(most, n); if (g.saw(/^SPLIT!$/)) split = true; });
  ok(split && most >= 3, 'max bunnies at once ' + most);
  ok(g.saw(/^DUST BUSTED$/), 'never cleared the swarm');
});

test("La Chancla: survive and her show comes on", () => {
  const g = boot('#chancla'); g.start(); g.godMode(); g.key('KeyJ');
  g.seconds(70, () => {});
  ok(g.saw(/^HER SHOW CAME ON$/), 'show never came on');
  ok(g.get('arena.tvT') > 0 || g.saw(/^HER SHOW CAME ON$/), 'tv');
});

test("La Chancla: her slippers rainbow stickmen, and can chancla you", () => {
  const g = boot('#chancla'); g.start();
  g.seconds(3, () => {});
  // no furniture, so nothing can shelter the player from the slippers
  g.run('enemies = []; kills = 100; hp = 1; invuln = 0; PLATS = [];');
  for (let i = 0; i < 40 * 60 && g.get('state') === 'play'; i++) { g.run('enemies = []'); g.step(1); }
  ok(g.get('deathTitle') === "You got chancla'd.", 'death title ' + g.get('deathTitle'));
  const h = boot('#chancla'); h.start(); h.godMode();
  h.run('kills = 100;');
  let k0 = null;
  for (let i = 0; i < 20 * 60; i++) {
    h.step(1);
    // when a slipper is in the air, put a stickman right where it will land
    if (k0 === null && h.get('boss && boss.slippers && boss.slippers.length > 0')) {
      k0 = h.get('kills');
      h.run("{ const s = boss.slippers[0]; enemies.push({x: s.tx + 20, y: s.ty, vx:0, vy:0, onGround:true, facing:-1, phase:0, speed:0, drop:0, jumpCd:9}); }");
    }
  }
  ok(k0 !== null, 'no slipper thrown');
  ok(h.get('kills') > k0, 'slippers never rainbowed a stickman');
});

test('La Chancla: knocking her to zero makes her sit down, not explode', () => {
  const g = boot('#chancla'); g.start(); g.godMode(); g.key('KeyJ');
  g.seconds(6, () => {});
  g.run('if (boss) { boss.hp = 1; hitBoss(boss, boss.x, boss.y - 30, 1, 0, 1); }');
  g.seconds(4, () => {});
  ok(g.saw(/^FINE\.$/), 'no FINE. banner');
  ok(g.get('props.some(p => p.sitting !== undefined)'), 'grandma did not retire to the couch');
});

test('Sophy brings a second gun: double fire rate, 24 rounds, dropped when hit', () => {
  const g = boot(); g.run("pickArena('grandmas-house')");
  g.run('spawn = function () {}; enemies = [];');
  g.seconds(2, () => {});
  g.run("banner = null; arena.sophyTime('gift')");
  let gun = false;
  g.seconds(5, () => { if (g.get("pickups.some(k => k.kind === 'gun')")) gun = true; });
  ok(gun, 'Sophy never dropped a gun');
  g.run("{ const k = pickups.find(k => k.kind === 'gun'); if (k) { player.x = k.x; player.y = G; } }");
  g.seconds(2, () => {});
  ok(g.get('dual') === true && g.get('ammo') === 24, 'dual ' + g.get('dual') + ' ammo ' + g.get('ammo'));
  const before = g.get('bullets.length'); g.key('KeyJ'); g.step(30); g.key('KeyJ', false);
  ok(g.get('24 - ammo') >= 8, 'fired only ' + g.get('24 - ammo') + ' shots in half a second');
  g.run('invuln = 0; hurt({x: player.x + 10});');
  ok(g.get('dual') === false && g.get('ammo') <= 12, 'still dual after getting hit');
});

test("Sophy: every kind of SOPHY TIME works, including the chandelier", () => {
  const g = boot(); g.run("pickArena('grandmas-house')"); g.godMode();
  g.seconds(3, () => {});
  for (const kind of ['nap', 'knock', 'swat']) { g.run("banner = null; arena.sophyTime('" + kind + "')"); g.seconds(4, () => {}); }
  ok(g.saw(/^SOPHY TIME$/), 'no SOPHY TIME');
  ok(g.saw(/^CRASH!$/), 'knock never crashed anything');
  for (let i = 0; i < 5; i++) g.run("enemies.push({x: 470 + " + i * 12 + ", y: G, vx:0, vy:0, onGround:true, facing:-1, phase:0, speed:0, drop:0, jumpCd:9})");
  const k0 = g.get('kills');
  g.run("banner = null; arena.sophyTime('light')");
  g.seconds(8, () => {});
  ok(g.saw(/^CHANDELIERED/), 'chandelier never fell');
  ok(g.get('kills') > k0, 'chandelier hit nobody');
});

/* ---------- The Long Hallway ---------- */

test('Long Hallway: loads, loops at the edges, no wall flips, stickmen come out of doors', () => {
  const g = boot(); g.run("pickArena('long-hallway')"); g.godMode();
  ok(g.get('arena.wrap') === true && g.get("arena.bossLoop.join()") === 'giant,inkblob,giant,slowone', 'arena setup');
  g.run('player.x = 790; player.vx = 300;'); g.step(5);
  ok(g.get('player.x') < 100, 'walking off the right edge should come back on the left, x=' + g.get('player.x'));
  g.run('player.x = 5; player.y = 300; player.vy = 0; player.onGround = false; player.wallT = 0;'); g.step(1);
  ok(!(g.get('player.wallT') > 0), 'no wall flips in a looping arena');
  let opened = false;
  g.seconds(12, () => { if (g.get('arena.doors.some(d => d.open > 0)')) opened = true; });
  ok(opened && g.get('enemies.length') > 0, 'no door opened');
});

test('Long Hallway: rainbow splats glow, and bullets loop around too', () => {
  const g = boot(); g.run("pickArena('long-hallway')"); g.godMode();
  g.run('spawn = function () {}; enemies = [];');
  g.run('bullets.push({x: 795, y: 300, vx: 1150, vy: 0, life: 0.8})'); g.step(2);
  ok(g.get('bullets.length') === 1 && g.get('bullets[0].x') < 100, 'bullet should wrap, not vanish');
  let calls = 0; g.run('const _o = arena.onSplat; arena.onSplat = function (...a) { globalThis.__glow = (globalThis.__glow || 0) + 1; return _o.apply(this, a); }');
  g.run("burst(400, 300, 0, -100, 40)"); g.seconds(2, () => {});
  ok(g.get('globalThis.__glow') > 5, 'splats did not glow');
});

test('Ink Blob: swallows lights, leaves slowing puddles, splits nothing, and the lights come back on', () => {
  const g = boot('#inkblob'); g.start(); g.godMode(); g.type('sophy');
  ok(g.get('arena.id') === 'long-hallway', 'inkblob link should switch to the hallway');
  g.run('kills = 50;');
  let dark = 0, puddle = false;
  g.seconds(14, () => {
    dark = Math.max(dark, g.get('arena.lights.filter(l => l.dead).length'));
    if (g.get('props.some(p => p.slowAt)')) puddle = true;
  });
  ok(g.get('boss && boss.kind') === 'inkblob', 'no ink blob');
  ok(dark >= 1, 'never swallowed a light');
  ok(puddle, 'no ink puddles');
  g.run('{ const pd = props.find(p => p.slowAt); player.x = pd.x; player.y = pd.y; }');
  ok(g.get('props.filter(p => p.slowAt).some(p => p.slowAt(player.x, player.y) < 1)'), 'puddle does not slow you');
  g.key('KeyJ'); g.seconds(60, () => {});
  ok(g.saw(/^LIGHTS BACK ON$/), 'never beat the blob');
  ok(g.get('arena.lights.every(l => !l.dead)'), 'lights did not come back on');
});

test('The Slow One: steps out of a door, stays forever while the loop carries on, and touching him ends the run', () => {
  const g = boot('#slowone'); g.start(); g.godMode(); g.run('slowOneTouch = function () {};'); g.type('sophy'); g.key('KeyJ');
  g.run('kills = 100;');
  g.seconds(8, () => {});
  ok(g.get('props.filter(p => p.slowOne).length') === 1, 'he should be out and walking');
  ok(g.get('boss') === null && g.get('nextBossAt') === 125, 'boss slot should free up, next boss at 125');
  const h0 = g.get('props.find(p => p.slowOne).health');
  g.seconds(5, () => {});
  ok(g.get('props.find(p => p.slowOne).health') < h0, 'shooting him does nothing');
  g.run('kills = 125;'); g.seconds(6, () => {});
  ok(g.get('boss && boss.kind') === 'giant' && g.get('props.some(p => p.slowOne)'), 'the Giant should come while he is still here');
  // touching him: no god mode for this part
  const t = boot('#slowone'); t.start(); t.run('kills = 100; spawn = function () {}; enemies = [];');
  t.seconds(5, () => {});
  t.run('{ const s = props.find(p => p.slowOne); player.x = s.x; player.y = s.y; invuln = 0; }'); t.step(2);
  ok(t.get('deathTitle') === 'He was always going to get you.', 'deathTitle ' + t.get('deathTitle'));
});

test('The Slow One: loaf costs 5 hearts instead of the run', () => {
  const g = boot('#slowone'); g.start(); g.type('loaf'); g.run('kills = 100; spawn = function () {}; enemies = [];');
  g.seconds(5, () => {});
  g.run('{ const s = props.find(p => p.slowOne); player.x = s.x; player.y = s.y; invuln = 0; }'); g.step(2);
  ok(g.get('state') === 'play' && g.get('hp') === 5, 'hp ' + g.get('hp') + ' state ' + g.get('state'));
});

test('a supply crate parachutes in every 15 kills and can hold two guns', () => {
  const g = boot(); g.start(); g.godMode(); g.run('spawn = function () {}; PLATS = []; kills = 15;');
  g.step(2);
  ok(g.get("pickups.some(k => k.kind === 'crate' && k.chute)"), 'no crate falling');
  ok(g.get('nextCrateAt') === 30, 'nextCrateAt ' + g.get('nextCrateAt'));
  g.run("player.x = pickups.find(k => k.kind === 'crate').x < W / 2 ? W - 30 : 30;");   // don't catch it on the way down
  g.seconds(7, () => {});
  ok(g.get("pickups.some(k => k.kind === 'crate' && !k.chute && k.y === G - 10)"), 'crate should land on the floor');
  g.run("{ const k = pickups.find(k => k.kind === 'crate'); k.what = 'gun'; player.x = k.x; player.y = G; }"); g.step(2);
  ok(g.get('dual') === true && g.get('pickups.length') === 0, 'crate should give two guns');
});

test('the rainbow launcher: 6 grenades that rainbow a crowd, then back to the pistol', () => {
  const g = boot(); g.start(); g.godMode(); g.run('spawn = function () {}; PLATS = []; kills = 15;');
  g.step(2);
  g.run("{ const k = pickups.find(k => k.kind === 'crate'); k.what = 'launcher'; k.chute = false; k.y = G - 10; player.x = k.x; player.y = G; }"); g.step(2);
  ok(g.get('grenades') === 6, 'grenades ' + g.get('grenades'));
  g.run(`enemies = []; player.x = 200; player.facing = 1;
    for (const x of [330, 345, 360]) enemies.push({x, y: G, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9});`);
  const k0 = g.get('kills');
  g.run('fireGrenade(0);');
  g.seconds(1, () => {});
  ok(g.get('kills') - k0 === 3, 'one grenade should rainbow all three, got ' + (g.get('kills') - k0));
  ok(g.get('grenades') === 5 && g.get('ammo') === 12, 'pistol ammo should be untouched');
  g.run('for (let i = 0; i < 5; i++) fireGrenade(0);'); g.seconds(2, () => {});
  ok(g.get('grenades') === 0 && g.get('nades.length') === 0, 'should be out of grenades');
});

test('Rainbow Time stacks during a big combo instead of restarting', () => {
  const g = boot(); g.start(); g.godMode(); g.run('spawn = function () {}; PLATS = []; dropCrate = function () {};');
  const mk = "enemies.push({x: 600, y: G, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9}); kill(enemies[enemies.length - 1], 1, 0, false);";
  g.run(mk + mk + mk);
  ok(Math.abs(g.get('slow') - 1) < 0.01, 'first combo starts it: ' + g.get('slow'));
  g.step(20);
  g.run(mk + mk + mk);
  ok(g.get('slow') > 1.5, 'second combo should add on: ' + g.get('slow'));
  ok(g.get("texts.filter(t => t.s === 'RAINBOW TIME').length") <= 1, 'only one RAINBOW TIME banner');
  g.run('for (let i = 0; i < 30; i++) { ' + mk + ' }');
  ok(g.get('slow') <= 4, 'capped at 4s: ' + g.get('slow'));
});

test('Dust Bunny: stomping squishes, and the tiny ones only stun', () => {
  const g = boot('#dustbunny'); g.start(); g.run('spawn = function () {}; enemies = []; dropCrate = function () {};');
  g.run('kills = 50;'); g.seconds(6, () => {});
  ok(g.get("boss && boss.kind === 'dustbunny' && boss.st === 'fight'"), 'no dust bunny fight');
  // land on the big one from above
  g.run('{ const bun = boss.bunnies[0]; bun.hopCd = 9; bun.iT = 0; player.x = bun.x; player.y = bun.y - bun.r * 2 - 2; player.vy = 300; }');
  const hp0 = g.get('boss.bunnies[0].hp');
  g.step(1);
  ok(g.get('player.vy') < 0, 'should bounce off');
  ok(g.get('boss.bunnies[0].hp') < hp0, 'big bunny should take damage');
  // a tiny bunny walks into you: no heart lost
  g.run('boss.bunnies = [makeBunny(0, player.x + 5, G, 0)]; boss.bunnies[0].iT = 0; boss.bunnies[0].hopCd = 9; player.y = G; player.vy = 0; player.onGround = true; invuln = 0;');
  const hearts = g.get('hp');
  g.step(2);
  ok(g.get('hp') === hearts, 'tiny bunny took a heart');
  ok(g.get('player.stunT') > 0, 'tiny bunny should stun you');
  g.seconds(1, () => {});
  ok(g.get('player.stunT') <= 0, 'stun should wear off');
  // and stomping a tiny one finishes it
  g.run('{ const bun = boss.bunnies[0]; bun.x = player.x; bun.vx = 0; bun.y = G; bun.onGround = true; player.y = G - bun.r * 2 - 2; player.vy = 300; }');
  g.step(1);
  ok(g.get('boss.bunnies.length') === 0 || g.get('boss.dead'), 'tiny bunny should be squished');
});

test('dying sets off the rainbow wipe: it fills the arena, then shatters into confetti that falls away', () => {
  const g = boot(); g.start(); g.run('spawn = function () {}; enemies = []; dropCrate = function () {};');
  g.run('hp = 1; invuln = 0; hurt({x: player.x + 10});');
  ok(g.get('state') === 'dying', 'should be dying');
  g.step(2);
  ok(g.get('wipe && wipe.t < 0'), 'wipe should wait a beat first');
  g.seconds(1.2, () => {});
  ok(g.get('wipe.confetti && wipe.confetti.length > 800'), 'should shatter into confetti: ' + g.get('wipe.confetti && wipe.confetti.length'));
  g.seconds(5, () => {});
  ok(g.get('state') === 'over' && g.get('wipe.confetti.length') === 0, 'confetti should have fallen away');
  g.start();
  ok(g.get('wipe') === null, 'a new run clears it');
});

test('Bear Cave: the belly bounces you, snores are ledges, and noise brings down stalactites', () => {
  const g = boot(); g.run("pickArena('bear-cave')"); g.godMode(); g.run('spawn = function () {}; enemies = []; dropCrate = function () {};');
  ok(g.get('arena.id') === 'bear-cave' && g.get("arena.bossLoop.join()") === 'giant,cub,giant,clowncar', 'arena setup');
  // drop onto the bear's back from high up
  g.run('player.x = 390; player.y = 150; player.vy = 0; player.onGround = false;');
  let bounced = false; g.seconds(1, () => { if (g.get('player.vy') < -500) bounced = true; });
  ok(bounced, 'landing on the belly should bounce you');
  // snoring: Z ledges appear and drift upward
  g.seconds(3, () => {});
  ok(g.get('PLATS.some(p => p.z)'), 'no snore ledges');
  const y0 = g.get('PLATS.find(p => p.z).y'); g.step(30);
  ok(g.get('PLATS.find(p => p.z) && PLATS.find(p => p.z).y') < y0, 'snores should rise');
  // lots of shooting: it grumbles and stalactites fall, rainbowing a stickman underneath
  g.run(`player.x = 283; player.y = G; enemies = [];
    for (const x of [283, 511]) enemies.push({x, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 0, drop: 0, jumpCd: 9});`);
  const k0 = g.get('kills');
  g.run('shotsFired += 20;'); g.step(2);
  ok(g.saw(/GRRMPH/), 'the bear should grumble');
  g.seconds(2.5, () => {});
  ok(g.get('kills') > k0, 'falling stalactites should rainbow stickmen');
});

test('The Cub bursts out of the bear, and goes back to bed when beaten', () => {
  const g = boot('#cub'); g.start(); g.godMode(); g.type('sophy'); g.key('KeyJ');
  ok(g.get('arena.id') === 'bear-cave' && g.get('kills') === 49, 'cub link');
  g.run('spawn = function () {}; dropCrate = function () {}; kills = 50; enemies = [];');
  let burst = false;
  g.seconds(60, () => { if (g.get("boss && boss.kind === 'cub' && boss.st !== 'bulge'")) burst = true; });
  ok(burst, 'the cub never came out');
  ok(g.saw(/BACK TO BED/), 'the cub was never beaten');
  ok(g.get("!boss || boss.kind !== 'cub'"), 'the cub fight should be over');
});

test('The Clown Car: bears pour out, then everyone goes back in and you learn how many', () => {
  const g = boot('#clowncar'); g.start(); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'bear-cave', 'clowncar link');
  g.run('spawn = function () {}; kills = 100; enemies = [];');
  let most = 0, eye = false, flipped = false;
  g.seconds(60, () => {
    if (g.get('arena.bear.eye') > 0.9) eye = true;
    if (g.get('arena.bear.flipped')) flipped = true;
    most = Math.max(most, g.get("boss && boss.kind === 'clowncar' ? boss.bears.length : 0"));
  });
  ok(eye, 'the bear should open one eye'); ok(flipped, 'the bear should roll over');
  ok(most >= 3, 'not enough bears came out: ' + most);
  ok(g.saw(/^THERE WERE \d+ BEARS IN THERE$/), 'no bear count at the end');
  ok(g.get("!boss || boss.kind !== 'clowncar'"), 'the clown car should be over');
  ok(g.get('arena.bear.eye') < 0.1, 'and he is still asleep');
});

test('The Clown Car: a bear can end your run with its own message', () => {
  const g = boot('#clowncar'); g.start(); g.run('spawn = function () {}; dropCrate = function () {}; kills = 100; enemies = [];');
  g.seconds(8, () => {});
  ok(g.get("boss && boss.kind === 'clowncar' && boss.bears.length > 0"), 'no bears out yet');
  g.run('hp = 1; invuln = 0; { const k = boss.bears[0]; player.x = k.x; player.y = k.y; player.vy = 0; player.kickT = 0; }'); g.step(2);
  ok(g.get('deathTitle') === 'You got bear-piled.', 'deathTitle ' + g.get('deathTitle'));
});

test("Grandpa's Farm: Buster's zoomies bowl stickmen over, and he herds them together", () => {
  const g = boot(); g.run("pickArena('grandpas-farm')"); g.godMode(); g.run('spawn = function () {}; dropCrate = function () {}; enemies = [];');
  ok(g.get('arena.id') === 'grandpas-farm' && g.get("arena.bossLoop.join()") === 'giant,rooster,giant,grandpa', 'arena setup');
  ok(g.get("arena.grandpa.st") === 'chair', 'Grandpa should be asleep on the porch');
  g.seconds(1, () => {});
  g.run(`for (const x of [150, 300, 450, 600]) enemies.push({x, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 0, drop: 0, jumpCd: 9});
    player.x = 400; player.y = 200; arena.busterTime('zoomies');`);
  const k0 = g.get('kills');
  g.seconds(4, () => {});
  ok(g.saw(/^BOWLED!$/) && g.get('kills') > k0, 'zoomies should bowl stickmen over');
  g.run(`banner = null; enemies = []; for (const x of [120, 400, 680]) enemies.push({x, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 0, drop: 0, jumpCd: 9});
    arena.busterTime('herd');`);
  g.seconds(3.6, () => {});
  const xs = g.get('enemies.map(e => e.x)');
  ok(Math.max(...xs) - Math.min(...xs) < 120, 'herding should bunch them up: ' + xs.map(Math.round));
});

test("Grandpa's Farm: Buster brings his frisbee, your next shot throws it, he fetches it back", () => {
  const g = boot(); g.run("pickArena('grandpas-farm')"); g.godMode(); g.run('spawn = function () {}; dropCrate = function () {}; enemies = [];');
  g.seconds(1, () => {});
  g.run("player.x = 300; player.y = G; arena.busterTime('fetch');");
  g.seconds(3, () => {});
  ok(g.get("arena.frisbee && arena.frisbee.st === 'ready'"), 'Buster should drop the frisbee at your feet');
  const shots = g.get('shotsFired');
  g.run('player.facing = 1;'); g.key('KeyJ'); g.step(2); g.key('KeyJ', false);
  ok(g.get("arena.frisbee && arena.frisbee.st === 'fly'") && g.get('shotsFired') === shots, 'the shot should throw the frisbee instead');
  let caught = false; g.seconds(6, () => { if (g.saw(/^CAUGHT IT!$/)) caught = true; });
  ok(caught, 'Buster should catch it');
  ok(g.get("arena.frisbee && arena.frisbee.st === 'ready'"), 'and bring it back for another throw');
});

test('The Rooster crows shockwaves, and storms back to the coop when beaten', () => {
  const g = boot('#rooster'); g.start(); g.godMode(); g.type('sophy'); g.key('KeyJ');
  ok(g.get('arena.id') === 'grandpas-farm' && g.get('kills') === 49, 'rooster link');
  g.run('spawn = function () {}; dropCrate = function () {}; kills = 50; enemies = []; arena.busterTime = function () {};');
  let waves = false;
  g.seconds(60, () => { if (g.get('waves.length') > 0) waves = true; });
  ok(waves || g.saw(/COCK-A-DOODLE-DOO!/), 'he never crowed');
  ok(g.saw(/COCK-A-DOODLE-DONE/), 'the rooster was never beaten');
});

test("Grandpa mows the lawn until supper, and it's his line if he gets you", () => {
  const g = boot('#grandpa'); g.start(); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'grandpas-farm', 'grandpa link');
  g.run('spawn = function () {}; kills = 100; enemies = [];');
  let mowing = false, mowed = false;
  g.seconds(14, i => {
    if (g.get('arena.mower && arena.mower.on')) mowing = true;
    if (i % 60 === 0) g.run('enemies.push({x: arena.mower ? arena.mower.x + arena.mower.dir * 60 : 400, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 0, drop: 0, jumpCd: 9});');
    if (g.saw(/^MOWED$/)) mowed = true;
  });
  ok(mowing && g.get("arena.grandpa.st") === 'away', 'Grandpa should be out mowing');
  ok(mowed, 'the mower should mow stickmen');
  g.seconds(50, () => {});
  ok(g.saw(/^SUPPER'S ON$/), 'Grandma never rang the bell');
  ok(g.get("!boss") && g.get("arena.grandpa.st") === 'chair', 'Grandpa should be back in his chair');
  // and getting mowed
  const t = boot('#grandpa'); t.start(); t.run('dropCrate = function () {}; spawn = function () {}; kills = 100; enemies = [];');
  t.seconds(6, () => {});
  t.run('hp = 1; invuln = 0; player.x = arena.mower.x; player.y = G; player.vy = 0; player.kickT = 0;'); t.step(2);
  ok(t.get('deathTitle') === 'Get off my lawn.', 'deathTitle ' + t.get('deathTitle'));
});

test("Uncle's Creepy Cabin: a shotgun with 6 shells, a spread of pellets, one shell at a time back in", () => {
  const g = boot(); g.run("pickArena('creepy-cabin')"); g.godMode(); g.run('spawn = function () {}; dropCrate = function () {}; enemies = [];');
  ok(g.get('arena.id') === 'creepy-cabin' && g.get("arena.bossLoop.join()") === 'giant,hand,giant,tree', 'arena setup');
  ok(g.get('ammo') === 6 && g.get('magSize()') === 6, 'six shells: ' + g.get('ammo'));
  g.seconds(1, () => {});
  // three stickmen close together in front of you: one blast gets more than one
  g.run(`player.x = 200; player.y = G; player.facing = 1; enemies = [];
    for (const y of [G, G - 6, G + 0]) enemies.push({x: 300 + enemies.length * 8, y, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9});`);
  const k0 = g.get('kills'), s0 = g.get('shotsFired');
  g.key('KeyJ'); g.step(2); g.key('KeyJ', false); g.step(20);
  ok(g.get('shotsFired') - s0 === 1 && g.get('kills') - k0 >= 2, 'one blast, several kills: ' + (g.get('kills') - k0));
  ok(g.get('shotsHit') <= g.get('shotsFired'), 'accuracy counts a blast once');
  g.run('ammo = 0; reloadT = 0; slow = 0; timeScale = 1; startReload();');
  g.step(25);
  const mid = g.get('ammo');
  ok(mid > 0 && mid < 6, 'shells go in one at a time: ' + mid);
  g.seconds(3, () => {});
  ok(g.get('ammo') === 6, 'and it fills up');
  // everywhere else is still the pistol
  const p = boot(); p.start();
  ok(p.get('ammo') === 12, 'the pistol elsewhere');
});

test("Uncle's Creepy Cabin: the trap door grabs you, and SPOOKY TIME makes the cabin laugh", () => {
  const g = boot(); g.run("pickArena('creepy-cabin')"); g.run('spawn = function () {}; dropCrate = function () {}; enemies = [];');
  g.seconds(1.5, () => {});
  g.run('player.x = 505; player.y = G; player.vx = 0; invuln = 0; hp = 3;');
  g.seconds(2.6, () => { g.run('player.x = 505; player.vx = 0;'); });
  ok(g.get('hp') === 2, 'something in the cellar should grab you: hp ' + g.get('hp'));
  g.run(`player.x = 100; banner = null; enemies = [];
    for (const x of [470, 500, 300]) enemies.push({x, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 100, drop: 0, jumpCd: 9});
    arena.spookyTime();`);
  g.seconds(2.6, () => {});
  ok(g.saw(/^SPOOKY TIME$/) && g.saw(/^HAHAHA$/), 'the cabin should laugh');
  ok(g.get('enemies.filter(e => e.spooked).length') > 0 || g.get('kills') > 0, 'the laughing should speed stickmen up (or books got them)');
});

test('The Hand comes up from the cellar, hides, springs, and goes back down when beaten', () => {
  const g = boot('#hand'); g.start(); g.godMode(); g.type('sophy'); g.key('KeyJ');
  ok(g.get('arena.id') === 'creepy-cabin' && g.get('kills') === 49, 'hand link');
  g.run('spawn = function () {}; dropCrate = function () {}; kills = 50; enemies = [];');
  let hid = false;
  g.seconds(80, () => { if (g.get("boss && boss.kind === 'hand' && boss.st === 'hidden'")) hid = true; });
  ok(hid, 'the hand never hid');
  ok(g.saw(/^HANDLED$/), 'the hand was never beaten');
});

test('The Tree grabs and drags you, you can break free, and it gives up at dawn', () => {
  const g = boot('#tree'); g.start(); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'creepy-cabin', 'tree link');
  g.run('spawn = function () {}; kills = 100; enemies = [];');
  let grabbed = false;
  g.seconds(25, () => { if (g.get("boss && boss.kind === 'tree' && boss.holding")) grabbed = true; });
  ok(grabbed, 'a branch should grab you');
  // break free with a kick-strength hit on the branch holding you
  g.run("if (!boss.holding) { const br = boss.branches.find(b => b.st === 'grow' || b.st === 'reach') || boss.branches[0]; }");
  g.seconds(30, i => {
    if (i % 20 === 0) g.run("if (boss && boss.holding) { boss.hitBranch = boss.holding; hitBoss(boss, player.x, player.y - 40, 0, -1, 4); }");
  });
  ok(g.saw(/^BROKE FREE$/), 'you should be able to break free');
  g.seconds(8, () => {});
  ok(g.saw(/^THE SUN CAME UP$/) && !g.get('boss'), 'dawn should end it');
  // and getting dragged out ends a run with its own line
  const t = boot('#tree'); t.start(); t.run('dropCrate = function () {}; spawn = function () {}; kills = 100; enemies = []; hp = 1;');
  t.seconds(40, () => { t.run('if (player.dead) {}'); });
  ok(t.get('deathTitle') === "You're staying for the weekend." || t.get('hp') > 0, 'deathTitle ' + t.get('deathTitle'));
});

test('The Waiting Room: stickmen take a number, sit down, and only come when called', () => {
  const g = boot(); g.run("pickArena('waiting-room')"); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'waiting-room' && g.get("arena.bossLoop.join()") === 'giant,printer,giant,clerk', 'arena setup');
  g.run('player.x = 700; player.y = 320;');   // up on the counter, out of the way
  g.run("arena.wr.callT = 999;");              // nobody gets called for now
  g.seconds(8, () => { g.run('player.x = 700; player.y = 320; arena.wr.callT = 999;'); });
  const seated = g.get("enemies.filter(e => e.wr === 'seated').length");
  ok(seated >= 2, 'they should be sitting with tickets: ' + seated);
  ok(g.get("enemies.filter(e => e.wr === 'seated').every(e => e.ticket > 0 && e.pose === 'sit')"), 'tickets and sitting');
  // call one: the lowest number gets up and comes for you
  const low = g.get("Math.min(...enemies.filter(e => e.ticket).map(e => e.ticket))");
  g.run('arena.callNext();'); g.step(1);
  ok(g.get('arena.wr.nowServing') === low, 'now serving ' + g.get('arena.wr.nowServing') + ' not ' + low);
  ok(g.get("enemies.some(e => e.ticket === " + low + " && e.wr === 'called')"), 'number ' + low + ' should be called');
  ok(g.saw(new RegExp('^NUMBER ' + low + '!$')), 'it should say so');
  // a kill calls the next number right away
  const before = g.get('arena.wr.nowServing');
  g.run("{ const e = enemies.find(e => e.wr === 'called'); kill(e, 1, 0, false); arena.wr.callT = Math.min(arena.wr.callT, 0.3); }");
  g.seconds(0.6, () => {});
  ok(g.get('arena.wr.nowServing') > before, 'a kill should call the next number');
});

test('The Waiting Room: Doug puts a stickman on hold', () => {
  const g = boot(); g.run("pickArena('waiting-room')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {};');
  g.seconds(1, () => {});
  g.run(`enemies = [{x: 300, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 120, drop: 0, jumpCd: 9, wr: 'called'}];
    player.x = 600; arena.wr.doug.holdT = 0.01;`);
  g.step(3);
  ok(g.get('enemies[0].held > 0'), 'the stickman should be on hold');
  const x0 = g.get('enemies[0].x'); g.seconds(1, () => {});
  ok(Math.abs(g.get('enemies[0].x') - x0) < 2, 'and stay put while on hold');
});

test('The Printer jams, takes double damage jammed, and runs out of toner', () => {
  const g = boot('#printer'); g.start(); g.godMode();
  ok(g.get('arena.id') === 'waiting-room' && g.get('kills') === 49, 'printer link');
  g.run('spawn = function () {}; dropCrate = function () {}; kills = 50; enemies = [];');
  let jammed = false;
  g.seconds(20, () => { if (g.get("boss && boss.kind === 'printer' && boss.st === 'jam'")) jammed = true; });
  ok(jammed, 'the printer never jammed');
  // jammed, a hit counts double
  g.run("boss.st = 'jam'; boss.t = 2;"); const hp0 = g.get('boss.hp');
  g.run('hitBoss(boss, boss.x, boss.y - 30, 1, 0, 3);');
  ok(hp0 - g.get('boss.hp') === 6, 'jammed hits should count double: ' + (hp0 - g.get('boss.hp')));
  g.type('sophy'); g.key('KeyJ');
  g.seconds(60, () => {});
  ok(g.saw(/^OUT OF TONER$/), 'the printer was never beaten');
});

test('The Clerk stamps DENIED, APPROVED heals, and she closes at 5:00', () => {
  const g = boot('#clerk'); g.start(); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'waiting-room', 'clerk link');
  g.run('spawn = function () {}; kills = 100; enemies = [];');
  let stamped = false;
  g.seconds(10, () => { if (g.get("boss && boss.kind === 'clerk' && boss.stamps.some(s => s.st === 'down')")) stamped = true; });
  ok(stamped, 'no stamp came down');
  // an APPROVED stamp right on top of you gives a heart back
  g.run("hp = 3; boss.stamps = []; boss.cd = 99; boss.stamps.push({x: player.x, y: stampSurface(player.x), st: 'aim', t: 0.05, approved: true});");
  g.step(20);
  ok(g.get('hp') === 4, 'approved should heal: hp ' + g.get('hp'));
  g.run('boss.cd = 0;');
  g.seconds(45, () => {});
  ok(g.saw(/^CLOSED$/) && !g.get('boss') && g.get("arena.wr.clerk.st") === 'away', 'she should close up at 5:00');
  // and a DENIED stamp can end your run
  const t = boot('#clerk'); t.start(); t.run('dropCrate = function () {}; spawn = function () {}; kills = 100; enemies = [];');
  t.seconds(4, () => {});
  t.run("hp = 1; invuln = 0; boss.stamps.push({x: player.x, y: stampSurface(player.x), st: 'aim', t: 0.05, approved: false}); boss.cd = 99;");
  t.step(20);
  ok(t.get('deathTitle') === 'Please take a number.', 'deathTitle ' + t.get('deathTitle'));
});

test("The Waiting Room: shooting Doug does nothing but annoy him", () => {
  const g = boot(); g.run("pickArena('waiting-room')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  g.seconds(1, () => {});
  g.run('arena.wr.doug.x = 400; arena.wr.doug.dest = 400; arena.wr.doug.say = null; arena.wr.doug.sayT = 99; player.x = 250; player.y = G; player.facing = 1;');
  const k0 = g.get('kills');
  g.run('bullets.push({x: 390, y: G - 40, vx: 1150, vy: 0, life: 0.8});'); g.step(2);
  ok(g.get('arena.wr.doug.say') !== null, 'Doug should complain');
  ok(g.get('kills') === k0, 'and not get hurt');
});

test('The Woods: a trap kill counts for the woods, not for you', () => {
  const g = boot(); g.run("pickArena('the-woods')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  ok(g.get('arena.id') === 'the-woods' && g.get("arena.bossLoop.join()") === 'giant,trapper,giant,wolf', 'arena setup');
  g.run('player.x = 700; player.y = G;');
  // a stickman walks onto the leaves over the pit
  g.run('enemies.push({x: arena.PIT.x0 - 30, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 120, drop: 0, jumpCd: 9});');
  g.seconds(1, () => {});
  ok(g.get('arena.st.woods') === 1 && g.get('kills') === 0 && g.get('score') === 0, 'woods ' + g.get('arena.st.woods') + ' kills ' + g.get('kills'));
  ok(g.get("arena.st.pit.st") === 'open' && g.saw(/THE WOODS GOT ONE|AAAA/), 'the pit should open');
});

test('The Woods: the snare hangs a stickman upside down; shoot him first or the woods get him', () => {
  const g = boot(); g.run("pickArena('the-woods')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  g.run('player.x = 700; player.y = G;');
  g.run('enemies.push({x: arena.SNARE.x - 30, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 120, drop: 0, jumpCd: 9});');
  g.seconds(0.8, () => {});
  ok(g.get('enemies.length === 1 && enemies[0].snared'), 'he should be in the snare');
  const y = g.get('enemies[0].y'); g.seconds(1, () => {});
  ok(Math.abs(g.get('enemies[0].y') - y) < 1 && y < 350, 'and hang there: y ' + y);
  g.run('kill(enemies[0], 1, 0, false);'); g.step(1);
  ok(g.get('kills') === 1 && g.get('arena.st.woods') === 0, 'shooting him counts for you');
  // the next one hangs there too long
  g.seconds(7, () => {});
  g.run('enemies.push({x: arena.SNARE.x - 30, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 120, drop: 0, jumpCd: 9});');
  g.seconds(6, () => {});
  ok(g.get('arena.st.woods') === 1 && g.saw(/^THE ROPE SNAPPED$/), 'the rope should snap: woods ' + g.get('arena.st.woods'));
});

test('The Woods: shoot the log loose and what it hits is yours; the bonfire sets them alight', () => {
  const g = boot(); g.run("pickArena('the-woods')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  g.run('player.x = 760; player.y = 166; arena.st.wire.st = "reset"; arena.st.wire.t = 999;');
  for (const x of [250, 330, 380]) g.run(`enemies.push({x: ${x}, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 0, drop: 0, jumpCd: 9});`);
  g.run('{ const p = arena.logPos(); bullets.push({x: p.x - 30, y: p.y, vx: -1150, vy: 0, life: 0.8}); }');
  g.step(2);
  ok(g.get("arena.st.log.st") === 'swing' && g.get('arena.st.log.mine'), 'the log should be swinging, and yours');
  g.seconds(2, () => { g.run('player.x = 760; player.y = 166;'); });
  ok(g.get('kills') >= 2 && g.saw(/^LOGGED$/), 'the log should have got them for you: kills ' + g.get('kills'));
  // walking into the fire (with the log out of the way)
  g.run('arena.st.log.st = "tied"; arena.st.log.a = arena.LOG.rest;');
  g.run('enemies = [{x: arena.FIRE.x - 5, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 0, drop: 0, jumpCd: 9, fireLook: true}];');
  g.step(2);
  ok(g.get('enemies[0].burn > 0'), 'he should be on fire');
  const w = g.get('arena.st.woods'); g.seconds(3, () => {});
  ok(g.get('arena.st.woods') === w + 1 && g.saw(/^TOASTED$/), 'and the woods get him');
});

test('The Trapper complains about his traps, throws bear traps, and ends up in his own snare', () => {
  const g = boot('#trapper'); g.start(); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'the-woods' && g.get('kills') === 49, 'trapper link');
  g.run('spawn = function () {}; kills = 50; enemies = [];');
  let thrown = false;
  g.seconds(12, () => { if (g.get("props.some(p => p.st === 'fly' || (p.st === 'set' && p.t !== undefined && p.vx !== undefined))")) thrown = true; });
  ok(g.get("boss && boss.kind === 'trapper'") && thrown, 'he should be out and throwing traps');
  g.run("arena.sprung('pit', 200);");
  ok(g.get('boss.say') && /pit|SPOON|DAYS/i.test(g.get('boss.say')), 'he should complain about his pit: ' + g.get('boss.say'));
  g.type('sophy'); g.key('KeyJ');
  let hanging = false;
  g.seconds(40, () => { if (g.get("props.some(p => p.target && p.say !== undefined && p.life !== undefined)")) hanging = true; });
  ok(g.saw(/^CAUGHT$/), 'the Trapper was never beaten');
  ok(hanging, 'he should be hanging from his snare');
});

test('The Wolf: five wolves, each out of the last one\'s backpack, and a sandwich', () => {
  const g = boot('#wolf'); g.start(); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'the-woods', 'wolf link');
  g.run('spawn = function () {}; kills = 100; enemies = [];');
  g.seconds(7, () => {});
  ok(g.get("boss && boss.kind === 'wolf' && boss.st !== 'enter'"), 'the wolf should be in');
  const sizes = new Set();
  for (let i = 0; i < 600 && g.get('boss && !boss.dead'); i++) {
    g.run("if (boss && !boss.dead && boss.st !== 'unzip' && boss.st !== 'enter') hitBoss(boss, boss.x, boss.y - 20, 1, 0, 2);");
    if (g.get('boss')) sizes.add(g.get('boss.s'));
    g.step(3);
  }
  ok(sizes.size === 5, 'there should be five wolves: ' + [...sizes].join(','));
  g.seconds(4, () => {});
  ok(g.saw(/^UNPACKED$/), 'the wolf was never beaten');
  ok(g.get("props.filter(p => p.s !== undefined && p.st === 'empty').length") === 5, 'five empty backpacks');
  ok(g.saw(/^a sandwich\?$/), 'there should be a sandwich');
  // eat it (if you haven't already walked over it)
  g.run("{ const w = props.find(p => p.vy !== undefined && p.life !== undefined && p.s === undefined && !p.target); if (w) { hp = 2; player.x = w.x; player.y = w.y + 6; } }");
  g.step(2);
  ok(g.saw(/^SANDWICH$/), 'the sandwich should give a heart back');
});

test('The Fishing Cabin: a snore stuns you but never takes a heart, and trips the stickmen', () => {
  const g = boot(); g.run("pickArena('fishing-cabin')"); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  ok(g.get('arena.id') === 'fishing-cabin' && g.get("arena.bossLoop.join()") === 'giant,mosquito,giant,snore', 'arena setup');
  g.seconds(1.5, () => {});
  g.run('player.x = 150; player.y = G; player.vy = 0; invuln = 0; hp = 5; arena.st.snoreT = 999;');
  g.run('enemies.push({x: 120, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 0, drop: 0, jumpCd: 9});');
  g.run('arena.snore(true);');
  let stunned = false;
  g.seconds(1.5, () => { g.run('arena.st.snoreT = 999;'); if (g.get('player.stunT > 0')) stunned = true; });
  ok(stunned, 'the snore should stun you');
  ok(g.get('hp') === 5, 'and not take a heart: hp ' + g.get('hp'));
  ok(g.saw(/^(TRIP|OOF|WHOA)$/), 'the stickman should trip');
});

test('The Fishing Cabin: ride a Z up, and the mattress bounces you and squashes them', () => {
  const g = boot(); g.run("pickArena('fishing-cabin')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  g.seconds(1, () => {});
  g.run('arena.st.snoreT = 999; arena.snore(false);');
  g.run('{ const z = arena.zs[0]; player.x = z.x + z.w / 2; player.y = z.y - 2; player.vy = 0; }');
  g.step(10); const y0 = g.get('player.y');
  g.seconds(1, () => { g.run('arena.st.snoreT = 999;'); });
  ok(g.get('player.onGround') && g.get('player.y') < y0 - 20, 'the Z should carry you up: ' + y0 + ' -> ' + g.get('player.y'));
  // land on the mattress with a stickman lying on it
  g.run('enemies = [{x: 330, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 0, drop: 0, jumpCd: 9}];');
  g.run('player.x = 400; player.y = 300; player.vy = 300; player.onGround = false; arena.st.py = 300;');
  g.step(12);
  ok(g.saw(/^BOING$/) && g.get('kills') === 1 && g.saw(/^SQUASHED$/), 'bounce and squash: kills ' + g.get('kills'));
});

test('The Fishing Cabin: the fish sings and the stickmen dance', () => {
  const g = boot(); g.run("pickArena('fishing-cabin')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  g.seconds(2, () => {});
  g.run('enemies.push({x: 700, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 140, drop: 0, jumpCd: 9}); player.x = 100; arena.st.snoreT = 999; arena.fishTime();');
  const x0 = g.get('enemies[0].x'); g.seconds(2, () => { g.run('arena.st.snoreT = 999;'); });
  ok(Math.abs(g.get('enemies[0].x') - x0) < 3 && g.get('enemies[0].dance'), 'he should be dancing, not chasing');
  g.seconds(3, () => { g.run('arena.st.snoreT = 999;'); });
  ok(!g.get('enemies[0].dance'), 'and stop when the song ends');
});

test('The Mosquito: hard to hit, bites, and goes SPLAT', () => {
  const g = boot('#mosquito'); g.start(); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'fishing-cabin' && g.get('kills') === 49, 'mosquito link');
  g.run('spawn = function () {}; kills = 50; enemies = [];');
  let dived = false;
  g.seconds(15, () => { if (g.get("boss && boss.kind === 'mosquito' && boss.st === 'dive'")) dived = true; });
  ok(dived, 'it should dive at you');
  g.type('sophy'); g.key('KeyJ');
  g.seconds(40, () => {});
  ok(g.saw(/^SPLAT$/), 'the mosquito was never beaten');
});

test('THE SNORE: survive until the alarm; his snores only stun', () => {
  const g = boot('#snore'); g.start(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'fishing-cabin', 'snore link');
  g.run('spawn = function () {}; kills = 100; enemies = []; hp = 10;');
  g.run('hurt = function () { hurtBy.push(1); }; var hurtBy = [];');
  let maxStun = 0, fan = false;
  g.seconds(55, () => {
    g.run('invuln = 0;');
    if (g.get('player.stunT > 0')) maxStun++;
    if (g.get("boss && boss.fanGone")) fan = true;
  });
  ok(maxStun > 0, 'the snores should stun you');
  ok(fan, 'the fan should come loose');
  ok(g.saw(/^5:00 A\.M\.$/) && !g.get('boss'), 'the alarm should end it');
  ok(g.saw(/^Morning! Slept GREAT\.$/), 'and he wakes up refreshed');
  g.seconds(4, () => {});
  ok(g.get('gunsOpen.rifle') && g.saw(/^RIFLE UNLOCKED$/), 'surviving him unlocks the rifle');
});

test('The Fishing Cabin: grab the hunting rifle off the shelf; it goes through a whole line', () => {
  const g = boot(); g.run("pickArena('fishing-cabin')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  g.seconds(1, () => {});
  g.run('arena.st.snoreT = 999; player.x = arena.RIFLE.x; player.y = 204; player.vy = 0;');
  g.step(3);
  ok(g.get('arena.st.rifle') === 5 && !g.get('arena.st.rifleOnWall') && g.saw(/^THE HUNTING RIFLE$/), 'you should have the rifle');
  g.run('player.x = 100; player.y = G; player.facing = 1; arena.st.snoreT = 999;');
  for (const x of [300, 360, 420]) g.run(`enemies.push({x: ${x}, y: G, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9});`);
  g.run('ammo = 12; fireCd = 0; arena.fireHook(0);');
  g.step(30);
  ok(g.get('kills') === 3 && g.get('arena.st.rifle') === 4, 'one shot, three stickmen: kills ' + g.get('kills'));
  g.run('arena.st.rifle = 1; arena.fireHook(0);');
  ok(g.get('arena.st.rifle') === 0 && g.get('arena.st.rifleBack') > 0, 'used up, it goes back on the shelf later');
  g.seconds(26, () => { g.run('arena.st.snoreT = 999; player.x = 100;'); });
  ok(g.get('arena.st.rifleOnWall'), 'and it should be back');
});

test('Guns: locked guns fall back to the pistol; the rifle goes through a line; the cabin keeps its shotgun', () => {
  const g = boot(); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; gunPick = "rifle";');
  g.start();
  ok(g.get('gun()') === 'pistol' && g.get('magSize()') === 12, 'a locked rifle should mean the pistol');
  g.run('gunsOpen.rifle = true;'); g.start(); g.run('spawn = function () {}; enemies = [];');
  ok(g.get('gun()') === 'rifle' && g.get('ammo') === 5, 'unlocked, you get the rifle: ' + g.get('gun()') + ' ' + g.get('ammo'));
  g.seconds(1, () => {});
  g.run('player.x = 100; player.y = G; player.vx = 0;');
  for (const x of [300, 360, 420]) g.run(`enemies.push({x: ${x}, y: G, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9});`);
  g.key('KeyJ'); g.step(4); g.key('KeyJ', false); g.step(20);
  ok(g.get('kills') === 3 && g.get('ammo') === 4, 'one rifle shot, three stickmen: kills ' + g.get('kills') + ' ammo ' + g.get('ammo'));
  g.run("pickArena('creepy-cabin')");
  ok(g.get('gun()') === 'shotgun', 'the cabin always hands you its shotgun');
});

test('The Precast Plant: shoot the chains and the load crushes what is under it, then stays as a ledge', () => {
  const g = boot(); g.run("pickArena('precast-plant')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  ok(g.get('arena.id') === 'precast-plant' && g.get("arena.bossLoop.join()") === 'giant,foreman,giant,pour', 'arena setup');
  g.seconds(1, () => {});
  ok(g.get('arena.st.crane.loaded') && g.get('PLATS.some(p => p.load)'), 'the crane should be carrying a piece');
  g.run('arena.st.foreman.x = 60; arena.st.foreman.t = 99; arena.st.foreman.vx = 0; player.x = 700; player.y = 400;');
  g.run('{ const C = arena.st.crane; enemies.push({x: C.x + 10, y: G, vx: 0, vy: 0, onGround: true, facing: 1, phase: 0, speed: 0, drop: 0, jumpCd: 9, hat: false}); bullets.push({x: C.x - 40, y: 90, vx: 1150, vy: 0, life: 0.8}); }');
  g.seconds(1, () => { g.run('player.x = 700;'); });
  ok(!g.get('arena.st.crane.loaded') && g.saw(/^CRUSHED IT$/) && g.get('kills') === 1, 'the piece should drop and crush him: kills ' + g.get('kills'));
  ok(g.get('PLATS.some(p => p.piece)'), 'and stay as a ledge');
  g.seconds(14, () => { g.run('player.x = 700; arena.st.foreman.x = 60;'); });
  ok(g.get('arena.st.crane.loaded'), 'the crane should go back for another');
});

test('The Precast Plant: hard hats, the wet slab and statues', () => {
  const g = boot(); g.run("pickArena('precast-plant')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  g.seconds(1, () => {});
  g.run('player.x = 60; player.y = 400; arena.st.foreman.x = 760; arena.st.foreman.t = 99; arena.st.foreman.vx = 0;');
  // a headshot on a hard hat knocks it off; the next one counts
  g.run('enemies.push({x: 250, y: G, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9, hat: true});');
  g.run('bullets.push({x: 200, y: G - 68, vx: 1150, vy: 0, life: 0.8});'); g.step(6);
  ok(g.get('kills') === 0 && g.get('enemies[0].hat') === false && g.saw(/^DING$/), 'the hat should come off');
  g.run('bullets.push({x: 200, y: G - 68, vx: 1150, vy: 0, life: 0.8});'); g.step(6);
  ok(g.get('kills') === 1, 'and the second headshot gets him');
  // a stickman in the slab when it sets
  g.run('enemies = [{x: 420, y: G, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9, hat: false}]; arena.st.slab.st = "wet"; arena.st.slab.t = 0.2;');
  g.seconds(1, () => { g.run('player.x = 60;'); });
  ok(g.get('enemies[0].statue') && g.get('arena.st.slab.st') === 'set', 'he should be a statue');
  g.run('kill(enemies[0], 1, 0, false);'); g.step(1);
  ok(g.saw(/^SHATTERED$/), 'shooting a statue shatters it');
  g.run('enemies = [{x: 420, y: G, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9, hat: false, statue: true}]; arena.st.slab.t = 0.2;');
  const k = g.get('kills'); g.seconds(1, () => { g.run('player.x = 60;'); });
  ok(g.get('enemies.length') === 0 && g.get('kills') === k && g.saw(/^BURIED$/), 'the next pour buries the statues, no points');
});

test('The Precast Plant: the Foreman writes you up, then turns on you and ends up on break', () => {
  const g = boot('#foreman'); g.start(); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'precast-plant' && g.get('kills') === 49, 'foreman link');
  g.run('var called = 0; spawn = function () { called++; }; enemies = [];');
  g.run('{ const F = arena.st.foreman; F.x = 500; F.vx = 0; F.t = 99; player.x = 300; player.y = G; bullets.push({x: 440, y: G - 50, vx: 1150, vy: 0, life: 0.8}); }');
  g.step(6);
  ok(g.get('arena.st.foreman.writeUps') === 1 && g.get('called') === 2, 'a write-up and two more stickmen: ' + g.get('called'));
  g.run('kills = 50;');
  g.seconds(25, () => {});
  ok(g.get("boss && boss.kind === 'foreman'") && g.get("arena.st.foreman.mode") === 'gone', 'he should be the boss now');
  g.type('sophy'); g.key('KeyJ');
  g.seconds(40, () => {});
  ok(g.saw(/^ON BREAK$/), 'the Foreman was never beaten');
  ok(g.get("arena.st.foreman.mode") === 'break', 'and he should be on his break');
});

test('THE BIG POUR: the concrete rises, hurts if you stand in it, and drains at quitting time', () => {
  const g = boot('#pour'); g.start(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'precast-plant', 'pour link');
  g.run('spawn = function () {}; kills = 100; enemies = []; hp = 5;');
  g.seconds(8, () => { g.run('player.x = 60; player.y = 210; player.vy = 0;'); });
  ok(g.get("boss && boss.kind === 'pour'") && g.get('arena.st.rise') > 5, 'the level should be rising: ' + g.get('arena.st.rise'));
  // stand in it
  g.run('boss.timer = 12;');
  g.seconds(4, () => { g.run('player.x = 400; if (player.y < 380) player.y = 400; invuln = Math.min(invuln, 0);'); });
  ok(g.get('hp') < 5, 'standing in it should cost hearts: hp ' + g.get('hp'));
  g.run('hp = 5;');
  const high = g.get('arena.st.rise');
  g.seconds(14, () => { g.run('player.x = 60; player.y = 210; player.vy = 0;'); });
  ok(high > 100 && g.saw(/^QUITTING TIME$/) && !g.get('boss') && g.get('arena.st.rise') === 0, 'the horn should end it and it drains: high ' + high);
  ok(g.get('hp') === 5, 'and up on the catwalk you are fine: hp ' + g.get('hp'));
});

test('Home for the Holidays: the paint can, the tar, the toy cars and the tree are your traps', () => {
  const g = boot(); g.run("pickArena('holiday-house')"); g.godMode(); g.run('dropCrate = function () {}; spawn = function () {}; enemies = [];');
  ok(g.get('arena.id') === 'holiday-house' && g.get("arena.bossLoop.join()") === 'giant,carolers,giant,chimney', 'arena setup');
  g.seconds(1, () => {});
  const mk = (x, y, extra = '') => g.run(`enemies.push({x: ${x}, y: ${y}, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9, santa: false${extra}});`);
  // two on the upper steps; shoot the can
  g.run('player.x = 60; player.y = G;');
  mk(596, 'arena.STEPS[3].y'); mk(560, 'arena.STEPS[2].y', ', tarred: true');
  g.run('{ const p = arena.canPos(); bullets.push({x: p.x - 40, y: p.y, vx: 1150, vy: 0, life: 0.8}); }');
  g.seconds(2.5, () => { g.run('player.x = 60;'); });
  ok(g.get('kills') === 2 && g.saw(/^PAINTED$/), 'the can should get both: kills ' + g.get('kills'));
  // tar
  g.run('enemies = [];'); mk(520, 'arena.STEPS[1].y');
  g.step(3);
  ok(g.get('enemies[0].tarred && enemies[0].stuck > 0') && g.saw(/^STUCK$/), 'he should be stuck in the tar');
  // toy cars
  g.run('enemies = [];'); mk('arena.CARS.x', 'G', ', vx: -50'); mk(300, 'G');
  g.seconds(1.2, () => { g.run('player.x = 60;'); });
  ok(g.saw(/^WHEEE$/) && g.get('kills') >= 3, 'the cars should send him flying: kills ' + g.get('kills'));
  // the tree comes down on whoever is beside it
  g.run('enemies = []; arena.st.tree.st = "up";'); mk(420, 'G');
  const k = g.get('kills');
  g.run('arena.fellTree(1);'); g.seconds(1, () => { g.run('player.x = 60;'); });
  ok(g.get('kills') === k + 1 && g.saw(/^TREED$/), 'the tree should land on him');
});

test('The Carolers: four of them, dropped one at a time, then a SILENT NIGHT', () => {
  const g = boot('#carolers'); g.start(); g.godMode(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'holiday-house' && g.get('kills') === 49, 'carolers link');
  g.run('spawn = function () {}; kills = 50; enemies = [];');
  let notes = false;
  g.seconds(10, () => { g.run('player.x = 700; player.y = G;'); if (g.get("props.some(p => p.sym)")) notes = true; });
  ok(g.get("boss && boss.kind === 'carolers'") && notes, 'they should be in and singing');
  const left = new Set();
  for (let i = 0; i < 400 && g.get('boss && !boss.dead'); i++) {
    g.run("{ const j = boss.singers.findIndex(s => s.alive); hitBoss(boss, carolerX(boss, j), boss.y - 30, 1, 0, 2); }");
    if (g.get('boss')) left.add(g.get('boss.singers.filter(s => s.alive).length'));
    g.step(2);
  }
  ok([4, 3, 2, 1].every(n => left.has(n)), 'they should drop one at a time: ' + [...left].join(','));
  g.seconds(4, () => {});
  ok(g.saw(/^SILENT NIGHT$/), 'the Carolers were never beaten');
});

test('The Man in the Chimney: coal and presents until midnight', () => {
  const g = boot('#chimney'); g.start(); g.run('dropCrate = function () {};');
  ok(g.get('arena.id') === 'holiday-house', 'chimney link');
  g.run('var hits = 0; hurt = function () { hits++; invuln = 1; }; spawn = function () {}; kills = 100; enemies = []; hp = 3;');
  let coal = false, present = false;
  g.seconds(20, () => { if (g.get("props.some(p => p.rot !== undefined && p.col === undefined && p.vx !== undefined)")) coal = true; if (g.get("props.some(p => p.glove !== undefined)")) present = true; });
  ok(g.get("boss && boss.kind === 'chimney'") && coal && present, 'coal and presents should come out: ' + coal + ' ' + present);
  // a stickman who opens a present gets the glove, and it counts
  g.run('props.forEach(p => { if (p.glove !== undefined) p.done = true; }); chimneyPresent(400, G - 30, 0, 0);');
  g.step(20);
  g.run('enemies.push({x: 400, y: G, vx: 0, vy: 0, onGround: true, facing: -1, phase: 0, speed: 0, drop: 0, jumpCd: 9, santa: false}); player.x = 700;');
  const k = g.get('kills'); g.step(4);
  ok(g.get('kills') === k + 1 && g.saw(/^POW$/), 'the glove should get him');
  g.run('boss.timer = 1;');
  g.seconds(6, () => {});
  ok(g.saw(/^MERRY CHRISTMAS$/) && !g.get('boss') && !g.get('arena.st.fireOut'), 'midnight should end it');
});

let failed = 0;
for (const [pass, name] of results) { console.log((pass ? 'PASS  ' : 'FAIL  ') + name); if (!pass) failed++; }
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
