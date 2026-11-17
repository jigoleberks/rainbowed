/* THE BIG POUR: the Precast Plant finale. The batch plant won't shut off and the whole floor
   starts filling with concrete. It can't be hurt. The level rises the whole time, so climb:
   the pipe stack, the forklift, the catwalk, the crane's load. Wading is slow, and standing in
   it past your knees costs a heart every second or so. The stickmen come down from above and
   wade after you (the deep ones go under). Survive until the quitting-time horn.
   The rising level itself (wading, sinking, drawing) lives in arenas/precast-plant.js. */

const POUR_TIME = 45;

function updatePour(b, dt, fighting) {
  const A = arena.st || {};
  switch (b.st) {
    case 'start':
      // a clunk from the batch plant, and it starts coming
      b.t -= dt;
      if (b.t <= 0) {
        b.st = 'pour'; A.pouring = true;
        if (A.foreman && A.foreman.mode === 'walk') { A.foreman.mode = 'gone'; b.sentHome = true; }
        texts.push({x: 600, y: 150, s: 'EVERYBODY OUT!', life: 1.6, big: false});
        banner = {title: 'THE BIG POUR', sub: "The batch plant won't shut off. Climb. Survive until quitting time.", life: 3.2};
      }
      return;
    case 'horn':
      // quitting time: the plant shuts down and it all drains off through the floor
      b.t -= dt;
      A.rise = Math.max(0, A.rise - b.top / 2.6 * dt);
      if (b.t <= 0) {
        const pts = 4000 * (b.level + 1);
        A.rise = 0; A.pouring = false;
        if (b.sentHome && A.foreman) { A.foreman.mode = 'walk'; A.foreman.t = 1; A.foreman.say = 'Who is cleaning this up?!'; A.foreman.sayT = 2.5; }
        if (deathTitle === "You're part of the product now.") deathTitle = null;
        score += pts; hp = Math.min(maxHp(), hp + 1);
        nextBossAt += 25; spawnT = 1.8; boss = null;
        banner = {title: 'QUITTING TIME', sub: 'Survived   ·   +' + pts + '   ·   +1 life', life: 3.4};
      }
      return;
  }
  if (!fighting) return;
  b.timer -= dt;
  if (b.timer <= 0) {
    b.st = 'horn'; b.t = 2.8; b.top = A.rise; A.pouring = false;
    texts.push({x: W / 2, y: 110, s: 'HOOOOOONK', life: 2, big: false});
    if (typeof sfx !== 'undefined' && sfx.horn) sfx.horn();
    return;
  }
  // up it comes
  A.rise = Math.min(b.max, b.max * (1 - b.timer / POUR_TIME) + 6);
  // the stickmen keep coming, from above
  b.spawnT -= dt;
  if (b.spawnT <= 0) { b.spawnT = rand(1.5, 2.4) - b.level * 0.25; if (enemies.length < 6) spawn(); }
}

BOSSES.pour = {
  name: 'THE BIG POUR', pts: 0, koZoom: 2,
  warning: "The batch plant won't shut off...",
  spawn(level) {
    return {x: 670, y: 190, scale: 1, hp: 1, st: 'start', t: 1.8, timer: POUR_TIME, spawnT: 2, max: Math.min(200, 170 + level * 15),
      top: 0, hitT: 0, sentHome: false, name: 'THE BIG POUR'};
  },
  update(b, dt, fighting) { updatePour(b, dt, fighting); },
  draw() {},
  // there's nothing to shoot
  zone() { return 0; },
  onHit() { return 0; },
  aimPoint() { return null; },
};
