/* The Man in the Chimney: the Home for the Holidays finale. Something big in a red suit is
   stuck halfway down the chimney, boots kicking. He can't be hurt (shooting him is NAUGHTY).
   Everything he was carrying comes out of the fireplace: lumps of coal (they hurt) and badly
   wrapped presents. A present is a gamble: a heart, a second gun, or a boxing glove on a
   spring. Stickmen who open one always get the glove, and that counts for you.
   Survive until the clock strikes midnight and he pops free, back up the chimney. */

const CHIMNEY_TIME = 45;

function chimneyCoal(x, y, vx, vy) {
  const c = {x, y, vx, vy, rot: 0};
  c.update = dt => {
    const py = c.y;
    c.vy += GRAV * 0.75 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 10;
    if (state === 'play' && !player.dead && invuln <= 0 && rainbowT <= 0 && Math.abs(player.x - c.x) < 14 && c.y > player.y - 80 && c.y < player.y + 2) {
      if (hp <= 1) deathTitle = 'Coal for you.';
      hurt(c); c.done = true; return;
    }
    if (c.vy > 0 && landY(c.x, py, c.y) !== null) { c.done = true; inkPuff(c.x, c.y - 2, 7); }
    if (c.x < -20 || c.x > W + 20) c.done = true;
  };
  c.draw = () => {
    ctx.save(); ctx.translate(c.x, c.y - 6); ctx.rotate(c.rot); ctx.fillStyle = '#1d1b22'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-2, -8); ctx.lineTo(7, -5); ctx.lineTo(8, 4); ctx.lineTo(0, 8); ctx.lineTo(-7, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  props.push(c);
}

function chimneyPresent(x, y, vx, vy) {
  const p = {x, y, vx, vy, landed: false, life: 7, col: ['#e8384f', '#4f9be0', '#5cb85c', '#b06fd8'][Math.floor(Math.random() * 4)], rot: 0, glove: 0};
  p.update = dt => {
    if (p.glove > 0) { p.glove -= dt; if (p.glove <= 0) p.done = true; return; }
    if (!p.landed) {
      const py = p.y;
      p.vy += GRAV * 0.75 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 6;
      p.x = clamp(p.x, 16, W - 16);
      if (p.vy > 0) { const ly = landY(p.x, py, p.y); if (ly !== null) { p.y = ly; p.landed = true; p.rot = 0; dust(p.x, ly, 4, 6); } }
      return;
    }
    p.life -= dt;
    if (p.life <= 0) { p.done = true; dust(p.x, p.y, 5, 6); return; }
    const pow = () => { p.glove = 0.5; if (typeof sfx !== 'undefined' && sfx.thud) sfx.thud(); };
    // a stickman opens it: always the glove
    for (const e of enemies) if (!e.dead && !e.launched && Math.abs(e.x - p.x) < 14 && Math.abs(e.y - p.y) < 20) {
      pow(); kill(e, (Math.sign(e.x - p.x) || 1) * 300, -500, true);
      texts.push({x: e.x, y: e.y - 110, s: 'POW', life: 0.7, big: false});
      return;
    }
    // you open it: a gamble
    if (p.life < 6.5 && state === 'play' && !player.dead && Math.abs(player.x - p.x) < 16 && Math.abs(player.y - p.y) < 20) {
      const r = Math.random();
      if (r < 0.4) {
        hp = Math.min(maxHp(), hp + 1); p.done = true; burst(p.x, p.y - 10, 0, -200, 24);
        texts.push({x: p.x, y: p.y - 40, s: 'A HEART! +1 life', life: 1.1, big: false});
      } else if (r < 0.6 && !dual) {
        p.done = true; pickups.push({x: p.x, y: p.y - 20, vy: -260, life: 9, kind: 'gun'});
        texts.push({x: p.x, y: p.y - 40, s: 'JUST WHAT YOU WANTED', life: 1.1, big: false});
      } else {
        pow();
        if (stun({x: p.x}, 0.6)) { player.vy = -420; texts.push({x: player.x, y: player.y - 112, s: 'POW', life: 0.7, big: false}); }
      }
    }
  };
  p.draw = () => {
    ctx.save(); ctx.translate(p.x, p.y - 9); ctx.rotate(p.rot); ctx.strokeStyle = INK; ctx.lineWidth = 2;
    if (p.glove > 0) {
      // the lid's off and the glove's out
      const up = Math.sin((0.5 - p.glove) / 0.5 * Math.PI) * 34;
      ctx.fillStyle = p.col; ctx.fillRect(-10, -9, 20, 18); ctx.strokeRect(-10, -9, 20, 18);
      ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k <= 6; k++) ctx.lineTo(k % 2 ? 5 : -5, -9 - up * k / 6); ctx.stroke();
      ctx.fillStyle = '#e8384f'; ctx.beginPath(); ctx.arc(0, -14 - up, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      // wrapped by someone in a hurry
      ctx.fillStyle = p.col; ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(9, -10); ctx.lineTo(11, 9); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#f6d36a'; ctx.lineWidth = 3; line(0, -9, 1, 9); line(-10, 0, 10, -1);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.fillStyle = '#f6d36a'; ctx.beginPath(); ctx.ellipse(-4, -12, 5, 3, -0.5, 0, Math.PI * 2); ctx.ellipse(5, -12, 5, 3, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (p.landed && p.life < 2 && Math.floor(clock * 8) % 2) { ctx.globalAlpha = 0.4; ctx.fillStyle = PAPER; ctx.fillRect(-11, -10, 22, 20); ctx.globalAlpha = 1; }
    }
    ctx.restore();
  };
  props.push(p);
}

function updateChimney(b, dt, fighting) {
  const A = arena.st || {};
  b.sayT = Math.max(0, b.sayT - dt); if (b.sayT <= 0) b.say = null;
  switch (b.st) {
    case 'drop':
      // soot, a thump, and a pair of boots
      b.t -= dt; A.fireOut = true;
      b.dy += (0 - b.dy) * Math.min(1, dt * 5);
      if (Math.random() < dt * 30) parts.push({x: b.x + rand(-30, 30), y: b.y + rand(-20, 20), vx: rand(-60, 60), vy: rand(-20, 60), h: 0, r: rand(1.5, 3), life: 0.6, spark: true, ink: true});
      if (b.t <= 0) {
        b.st = 'stuck'; b.say = 'Ho ho... oh. Oh no.'; b.sayT = 2.4;
        banner = {title: 'THE MAN IN THE CHIMNEY', sub: "He's stuck. Dodge the coal, gamble on the presents, last until midnight.", life: 3.4};
      }
      return;
    case 'bong':
      // midnight: twelve bongs is too many, so three, and up he goes
      b.t -= dt;
      if (b.t < 1.6) b.dy -= 520 * dt;
      if (b.t <= 0) {
        const pts = 4000 * (b.level + 1);
        A.fireOut = false;
        if (deathTitle === 'Coal for you.') deathTitle = null;
        score += pts; hp = Math.min(maxHp(), hp + 1);
        nextBossAt += 25; spawnT = 1.8; boss = null;
        pickups.push({x: b.x + 60, y: 120, vy: 0, life: 12});   // one last present down the chimney: Rainbow Mode
        banner = {title: 'MERRY CHRISTMAS', sub: 'Survived   ·   +' + pts + '   ·   +1 life', life: 3.6};
        texts.push({x: b.x, y: 200, s: 'HO HO HOOOooo...', life: 2, big: false});
      }
      return;
  }
  if (!fighting) return;
  b.timer -= dt;
  if (b.timer <= 0) {
    b.st = 'bong'; b.t = 3;
    texts.push({x: W / 2, y: 110, s: 'BONG   BONG   BONG', life: 2.4, big: false});
    if (typeof sfx !== 'undefined' && sfx.bong) sfx.bong();
    return;
  }
  const prog = 1 - b.timer / CHIMNEY_TIME;
  // kicking shakes things loose
  b.cd -= dt;
  if (b.cd <= 0) {
    b.kick = 0.3; shake = Math.max(shake, 4);
    const n = 1 + (prog > 0.5 ? 1 : 0) + (Math.random() < 0.3 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const T = rand(0.8, 1.3), tx = i === 0 ? clamp(player.x + rand(-30, 30), 30, W - 30) : rand(200, W - 30), ty = i === 0 ? player.y : G;
      const vx = (tx - b.x) / T, vy = ((ty - b.y) - 0.5 * GRAV * 0.75 * T * T) / T;
      if (Math.random() < 0.3) chimneyPresent(b.x, b.y, vx, vy); else chimneyCoal(b.x, b.y, vx, vy);
    }
    inkPuff(b.x, b.y, 8);
    b.cd = Math.max(0.75, 1.5 - prog * 0.6 - b.level * 0.15) * rand(0.8, 1.2);
    if (Math.random() < 0.22) { b.say = ['A little help?', 'Mind the coal!', 'This never happens.', 'Was that the good one?', 'Too many cookies.'][Math.floor(Math.random() * 5)]; b.sayT = 1.8; }
  }
  b.kick = Math.max(0, (b.kick || 0) - dt);
  // and the stickmen keep coming
  b.spawnT -= dt;
  if (b.spawnT <= 0) { b.spawnT = rand(1.6, 2.5) - b.level * 0.25; if (enemies.length < 6) spawn(); }
  if (hp <= 1 && !deathTitle) deathTitle = 'Coal for you.';
}

BOSSES.chimney = {
  name: 'THE MAN IN THE CHIMNEY', pts: 0, koZoom: 2,
  warning: 'Something is on the roof.',
  spawn(level) {
    const f = arena.FIREPLACE || {x: 140, y: G - 30};
    return {x: f.x, y: f.y - 14, dy: -80, scale: 1, hp: 1, st: 'drop', t: 1.6, timer: CHIMNEY_TIME, cd: 1.2, spawnT: 2, kick: 0,
      say: null, sayT: 0, hitT: 0, name: 'THE MAN IN THE CHIMNEY'};
  },
  update(b, dt, fighting) { updateChimney(b, dt, fighting); },
  // his legs, hanging in the fireplace
  draw(b) {
    const y = b.y + b.dy, k = b.kick > 0 ? Math.sin(b.kick * 40) * 7 : Math.sin(clock * 3) * 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(b.x - 36, G - 70, 72, 70); ctx.clip();   // only what shows in the opening
    for (const [dx, sw] of [[-12, k], [12, -k]]) {
      ctx.strokeStyle = '#e8384f'; ctx.lineWidth = 14; ctx.lineCap = 'butt'; line(b.x + dx, y - 44, b.x + dx + sw, y - 4);
      ctx.strokeStyle = PAPER; ctx.lineWidth = 15; line(b.x + dx + sw * 0.85, y - 9, b.x + dx + sw, y - 3);
      ctx.fillStyle = '#1d1b22'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(b.x + dx + sw + 4, y + 4, 12, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    ctx.lineCap = 'round';
    if (b.say) { ctx.fillStyle = INK; ctx.font = '14px "Permanent Marker", cursive'; ctx.textAlign = 'center'; ctx.fillText(b.say, clamp(b.x + 30, 120, W - 120), G - 124); }
  },
  zone(b, x, y, pad) { return b.st === 'stuck' && Math.abs(x - b.x) < 30 + pad && y > G - 66 && y < G ? 1 : 0; },
  onHit(b) {
    if (Math.random() < 0.3) texts.push({x: b.x, y: G - 84, s: ['NAUGHTY', 'Ow! Naughty list.', 'I felt that!'][Math.floor(Math.random() * 3)], life: 0.8, big: false});
    return 0;
  },
  aimPoint() { return null; },
};
