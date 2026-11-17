/* The Foreman: the Precast Plant sub-boss. He's been wandering the floor yelling about safety
   all shift (arenas/precast-plant.js), and now he's had enough. He throws traffic cones and
   his clipboard, whistles in a crew, and runs over to slap a lockout tag on your gun (it won't
   fire for a couple of seconds). Dropping the crane's load on him does a lot. Beaten, he goes
   on break: "That's it. I'm taking my fifteen." */

const FOREMAN_S = 1.25;

function drawForeman(x, y, f, o = {}) {
  const s = o.s || FOREMAN_S, step = o.sit ? 0 : Math.sin(o.phase || 0) * 7;
  ctx.save(); ctx.translate(x, y); ctx.scale((f || 1) * s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const ink = o.hit ? ACCENT : INK;
  ctx.strokeStyle = ink; ctx.lineWidth = 4;
  // legs
  if (o.sit) { line(0, -38, 14, -36); line(14, -36, 16, -18); line(0, -38, 10, -32); line(10, -32, 11, -18); }
  else { line(0, -38, -6 + step, 0); line(0, -38, 6 - step, 0); }
  // body and the hi-vis vest
  line(0, -38, 0, -74);
  ctx.fillStyle = '#f08a1c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-9, -73); ctx.lineTo(9, -73); ctx.lineTo(10, -44); ctx.lineTo(-10, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#f6e04a'; ctx.lineWidth = 2.5; line(-9, -52, 9, -52); line(-5, -72, -6, -45); line(5, -72, 6, -45);
  // arms: one for pointing (or the whistle, or a coffee), one for the clipboard
  ctx.strokeStyle = ink; ctx.lineWidth = 4;
  if (o.arm === 'up') { line(0, -70, 12, -84); line(12, -84, 16, -100); }
  else if (o.arm === 'whistle' || o.coffee) { line(0, -70, 10, -66); line(10, -66, 9, -80); }
  else if (o.mouth) { line(0, -70, 14, -72); line(14, -72, 26, -78); }
  else { line(0, -70, 9, -58); line(9, -58, 12, -46); }
  line(0, -70, -9, -58); line(-9, -58, -4, -50);
  if (o.clip) { ctx.fillStyle = '#b98b58'; ctx.lineWidth = 2; ctx.fillRect(-10, -58, 12, 15); ctx.strokeRect(-10, -58, 12, 15); ctx.fillStyle = PAPER; ctx.fillRect(-8, -55, 8, 10); }
  if (o.coffee) { ctx.fillStyle = PAPER; ctx.lineWidth = 2; ctx.fillRect(6, -88, 7, 9); ctx.strokeRect(6, -88, 7, 9); }
  // head, moustache, angry eyebrow
  ctx.fillStyle = PAPER; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -86, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(5, -88, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2; line(1, -93, 8, -91);
  ctx.lineWidth = 3; ctx.strokeStyle = '#5a4128'; line(2, -82, 10, -82);
  if (o.mouth) { ctx.fillStyle = '#1d1b22'; ctx.beginPath(); ctx.ellipse(6, -79, 3, 2 + Math.abs(Math.sin(clock * 20)) * 1.5, 0, 0, Math.PI * 2); ctx.fill(); }
  if (o.arm === 'whistle') { ctx.fillStyle = '#c9ccd4'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.fillRect(8, -83, 7, 4); ctx.strokeRect(8, -83, 7, 4); }
  // white hard hat
  ctx.fillStyle = '#f4f1ea'; ctx.strokeStyle = ink; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, -90, 11.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  line(-12, -90, 16, -90);
  ctx.restore();
}

// a traffic cone, thrown in an arc; or his clipboard, thrown flat and fast
function foremanThrow(kind, x, y, vx, vy) {
  const t = {x, y, vx, vy, kind, rot: 0, life: kind === 'cone' ? 9 : 1.7, landed: false};
  t.update = dt => {
    t.life -= dt;
    if (t.life <= 0) { t.done = true; return; }
    if (t.landed) return;
    const py = t.y;
    if (kind === 'cone') t.vy += GRAV * 0.8 * dt;
    t.x += t.vx * dt; t.y += t.vy * dt; t.rot += dt * (kind === 'cone' ? 9 : 22);
    if (state === 'play' && !player.dead && invuln <= 0 && rainbowT <= 0 && Math.abs(player.x - t.x) < 15 && t.y > player.y - 80 && t.y < player.y + 2) {
      if (hp <= 1) deathTitle = 'Written up.';
      hurt(t); t.done = true; return;
    }
    if (kind === 'cone' && t.vy > 0) { const ly = landY(t.x, py, t.y); if (ly !== null) { t.y = ly; t.landed = true; t.life = 4; t.rot = 0; dust(t.x, ly, 4, 6); } }
    if (t.x < -30 || t.x > W + 30 || t.y > G + 10) t.done = true;
  };
  t.draw = () => {
    ctx.save(); ctx.translate(t.x, t.y - (t.landed ? 0 : 8)); ctx.rotate(t.rot); ctx.strokeStyle = INK; ctx.lineWidth = 2;
    if (kind === 'cone') {
      ctx.fillStyle = '#f08a1c'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, -20); ctx.lineTo(8, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PAPER; ctx.fillRect(-5, -10, 10, 4); ctx.fillStyle = '#f08a1c'; ctx.fillRect(-11, -1, 22, 3); ctx.strokeRect(-11, -1, 22, 3);
    } else {
      ctx.fillStyle = '#b98b58'; ctx.fillRect(-8, -10, 16, 20); ctx.strokeRect(-8, -10, 16, 20); ctx.fillStyle = PAPER; ctx.fillRect(-6, -6, 12, 13);
    }
    ctx.restore();
  };
  props.push(t);
}

function foremanBossSay(b, s, t = 1.7) { b.say = s; b.sayT = t; }

function updateForemanBoss(b, dt, fighting) {
  const S = FOREMAN_S, dx = player.x - b.x, dy = player.y - b.y;
  b.sayT = Math.max(0, b.sayT - dt); if (b.sayT <= 0) b.say = null;
  b.phase += dt * Math.abs(b.vx) * 0.07;
  switch (b.st) {
    case 'enter':
      // he stops, takes a breath, and loses it
      b.t -= dt; b.vx = 0; b.facing = Math.sign(dx) || b.facing;
      if (b.t <= 0) { b.st = 'walk'; b.cd = 1.2; banner = {title: 'THE FOREMAN', sub: "He's had enough. Mind the lockout tag.", life: 3}; }
      return;
    case 'walk': {
      if (!fighting) { b.vx = 0; return; }
      b.facing = Math.sign(dx) || b.facing;
      const want = Math.abs(dx) > 190 ? b.facing * (90 + b.level * 20) : (Math.abs(dx) < 90 ? -b.facing * 70 : 0);
      b.vx += (want - b.vx) * Math.min(1, dt * 4);
      b.x = clamp(b.x + b.vx * dt, 30, W - 30);
      b.cd -= dt;
      if (b.cd <= 0) {
        const r = Math.random();
        b.vx = 0;
        if (r < 0.34) { b.st = 'cone'; b.t = 0.5; }
        else if (r < 0.6) { b.st = 'clip'; b.t = 0.45; }
        else if (r < 0.8) { b.st = 'tagWind'; b.t = 0.5; }
        else { b.st = 'whistle'; b.t = 0.7; if (typeof sfx !== 'undefined' && sfx.whistle) sfx.whistle(); foremanBossSay(b, 'CREW! Get in here!'); }
      }
      break;
    }
    case 'cone':
      b.t -= dt;
      if (b.t <= 0) {
        const n = 2 + (b.level > 0 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const hx = b.x + b.facing * 14 * S, hy = b.y - 100 * S, T = 0.8 + i * 0.22;
          const tx = clamp(player.x + (i ? rand(-110, 110) : 0), 20, W - 20), ty = i ? G : player.y;
          foremanThrow('cone', hx, hy, (tx - hx) / T, ((ty - hy) - 0.5 * GRAV * 0.8 * T * T) / T);
        }
        if (Math.random() < 0.6) foremanBossSay(b, ['This area is CLOSED.', 'Cone it off!', 'Do you SEE the cones?'][Math.floor(Math.random() * 3)]);
        b.st = 'recover'; b.t = 0.5;
      }
      break;
    case 'clip':
      b.t -= dt;
      if (b.t <= 0) {
        const hx = b.x + b.facing * 14 * S, hy = b.y - 60 * S, a = Math.atan2(player.y - 44 - hy, player.x - hx);
        foremanThrow('clip', hx, hy, Math.cos(a) * 470, Math.sin(a) * 470);
        foremanBossSay(b, ['READ the procedure!', 'Sign HERE.', "It's all in the binder!"][Math.floor(Math.random() * 3)]);
        b.st = 'recover'; b.t = 0.6;
      }
      break;
    case 'whistle':
      b.t -= dt;
      if (b.t <= 0) { for (let i = 0; i < 2 + b.level; i++) if (enemies.length < 5) spawn(); b.st = 'recover'; b.t = 0.6; }
      break;
    case 'tagWind':
      b.t -= dt; b.facing = Math.sign(dx) || b.facing;
      if (b.t <= 0) { b.st = 'tag'; b.t = 0.75; b.vx = b.facing * 430; }
      break;
    case 'tag':
      // runs over and slaps a lockout tag on your gun
      b.t -= dt; b.x = clamp(b.x + b.vx * dt, 30, W - 30);
      if (state === 'play' && Math.abs(dx) < 34 && Math.abs(dy) < 70 && rainbowT <= 0) {
        fireCd = 2.2; b.tagT = 2.2;
        texts.push({x: player.x, y: player.y - 112, s: 'LOCKED OUT', life: 1.2, big: false});
        foremanBossSay(b, 'Lockout, tagout!');
        b.st = 'recover'; b.t = 0.7; b.vx = 0;
      } else if (b.t <= 0) { b.st = 'recover'; b.t = 0.5; b.vx = 0; }
      break;
    case 'recover':
      b.t -= dt;
      if (b.t <= 0) { b.st = 'walk'; b.cd = rand(1.2, 2) - b.level * 0.3; }
      break;
  }
  b.tagT = Math.max(0, (b.tagT || 0) - dt);
  // bumping into him
  if (state === 'play' && b.st !== 'tag' && invuln <= 0 && rainbowT <= 0 && player.kickT <= 0 && Math.abs(dx) < 17 * S && player.y > b.y - 100 * S && player.y - 70 < b.y) {
    if (hp <= 1) deathTitle = 'Written up.';
    hurt(b);
  }
}

BOSSES.foreman = {
  name: 'THE FOREMAN', ko: 'ON BREAK', koSub: "That's it. I'm taking my fifteen.", koCaption: 'He is not coming back early.', pts: 7500, koZoom: 2.2,
  warning: 'The Foreman has had enough.',
  spawn(level) {
    // he's already on the floor: the wandering Foreman turns on you
    const F = arena.st && arena.st.foreman, x = F ? F.x : W - 120;
    if (F) { F.mode = 'gone'; F.say = null; }
    return {x, y: G, vx: 0, facing: -1, phase: 0, scale: FOREMAN_S, hp: 46 + level * 12, st: 'enter', t: 1.6, cd: 1.2,
      hitT: 0, say: "THAT'S IT. THAT IS IT.", sayT: 1.8, tagT: 0, name: 'THE FOREMAN'};
  },
  update(b, dt, fighting) { updateForemanBoss(b, dt, fighting); },
  draw(b) {
    if (b.exploded) return;
    const arm = b.st === 'cone' || b.st === 'clip' ? 'up' : b.st === 'whistle' ? 'whistle' : null;
    drawForeman(b.x, b.y, b.facing, {phase: b.phase, hit: b.hitT > 0, mouth: !!b.say && arm !== 'whistle', arm, clip: b.st !== 'clip' && b.st !== 'recover'});
    if (b.st === 'cone' || b.st === 'clip' || b.st === 'tagWind') { ctx.font = '26px "Permanent Marker", cursive'; ctx.textAlign = 'center'; ctx.fillStyle = ACCENT; ctx.fillText('!', b.x, b.y - 146); }
    if (b.say) { ctx.fillStyle = INK; ctx.font = '15px "Permanent Marker", cursive'; ctx.textAlign = 'center'; ctx.fillText(b.say, clamp(b.x, 150, W - 150), b.y - 152 - (b.st === 'cone' || b.st === 'clip' || b.st === 'tagWind' ? 22 : 0)); }
    // the lockout tag on your gun
    if (b.tagT > 0 && !player.dead) {
      ctx.save(); ctx.translate(player.x + player.facing * 18, player.y - 46); ctx.rotate(Math.sin(clock * 9) * 0.3);
      ctx.fillStyle = ACCENT; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.fillRect(-5, 0, 10, 15); ctx.strokeRect(-5, 0, 10, 15);
      ctx.fillStyle = PAPER; ctx.font = '600 5px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('DO', 0, 7); ctx.fillText('NOT', 0, 12);
      ctx.restore();
    }
  },
  zone(b, x, y, pad) {
    if (b.st === 'enter') return 0;
    const S = FOREMAN_S;
    if (Math.abs(x - b.x) < 14 * S + pad && y > b.y - 102 * S && y < b.y + 4) return y < b.y - 76 * S ? 2 : 1;
    return 0;
  },
  aimPoint(b) {
    if (b.st === 'enter') return null;
    return {x: b.x, y: b.y - 60 * FOREMAN_S, d: Math.hypot(b.x - player.x, (b.y - player.y) * 1.3)};
  },
  koY(b) { return b.y - 60 * FOREMAN_S; },
  // no explosion: he throws his clipboard down and goes on break
  explode(b) {
    b.exploded = true;
    shake = 10;
    debris.push({x: b.x, y: b.y - 60, ang: 0, len: 16, lw: 6, vx: rand(-80, 80), vy: -420, va: 14, life: 3, head: false});
    for (let i = 0; i < 3; i++) rings.push({x: b.x, y: b.y - 60, r: 6 + i * 26, life: 0.35 + i * 0.1});
    const F = arena.st && arena.st.foreman;
    if (F) { F.mode = 'break'; F.x = clamp(b.x, 60, W - 60); F.dir = b.facing; F.vx = 0; F.t = 40; F.say = "I'm on break."; F.sayT = 2.5; }
  },
};
