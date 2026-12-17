/* The Carolers: the Home for the Holidays sub-boss. Four stickmen in scarves come in the front
   door singing and will not stop. They move as a line, and the notes they sing float at you.
   Each one you drop, the song gets more out of tune (the notes get faster and wobblier).
   Damage goes to whichever caroler you hit. Drop the last one for a SILENT NIGHT. */

const CAROL_GAP = 36;
const CAROL_LINES = [
  ['FA LA LA LA LA', 'LA LA LA LAAA', 'TIS THE SEASON'],
  ['FA LA LA... LA?', 'LA LA LA LA (flat)', 'TIS THE... UH'],
  ['FA LA BLAH', 'la LA la', 'WE ARE FINE'],
  ['la.', 'fa?', '...la la'],
];

function carolerX(b, i) { return b.x + (i - 1.5) * CAROL_GAP; }

function drawCaroler(x, y, f, o = {}) {
  ctx.save(); ctx.translate(x, y + (o.bob || 0)); ctx.scale(f, 1);
  ctx.lineCap = 'round'; ctx.strokeStyle = o.hit ? ACCENT : INK; ctx.lineWidth = 3.5;
  const step = Math.sin(o.phase || 0) * 6;
  line(0, -30, -6 + step, 0); line(0, -30, 6 - step, 0); line(0, -30, 0, -57);
  line(0, -52, 10, -44); line(0, -52, 9, -40);
  // the song book
  ctx.fillStyle = PAPER; ctx.lineWidth = 2; ctx.fillRect(7, -50, 11, 13); ctx.strokeRect(7, -50, 11, 13);
  // head, singing
  ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, -67, 9, 0, Math.PI * 2); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1d1b22'; ctx.beginPath(); ctx.ellipse(4, -64, 2.6, 2 + Math.abs(Math.sin(clock * 7 + x)) * 3, 0, 0, Math.PI * 2); ctx.fill();
  // scarf and bobble hat
  ctx.strokeStyle = o.col; ctx.lineWidth = 5; line(-6, -57, 6, -57); line(-5, -57, -9, -44);
  ctx.fillStyle = o.col; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -70, 9.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(0, -81, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// a sung note: floats at where you were, wobbling; worse singers, wobblier notes
function carolNote(x, y, flat) {
  const a = Math.atan2(player.y - 50 - y, player.x - x), sp = 125 + flat * 28 + rand(0, flat * 30);
  const n = {x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 4.5, amp: 10 + flat * 12, ph: rand(0, 6), sym: flat > 1 && Math.random() < 0.5 ? '\u266d' : Math.random() < 0.5 ? '\u266a' : '\u266b'};
  n.update = dt => {
    n.t += dt; n.life -= dt; n.x += n.vx * dt; n.y += n.vy * dt;
    n.oy = Math.sin(n.t * 6 + n.ph) * n.amp;
    if (n.life <= 0 || n.x < -30 || n.x > W + 30) { n.done = true; return; }
    if (state === 'play' && !player.dead && invuln <= 0 && rainbowT <= 0 && Math.abs(player.x - n.x) < 13 && n.y + n.oy > player.y - 80 && n.y + n.oy < player.y + 4) {
      if (hp <= 1) deathTitle = 'Caroled.';
      hurt(n); n.done = true;
    }
  };
  n.draw = () => { ctx.fillStyle = ACCENT; ctx.font = '24px "Permanent Marker", cursive'; ctx.textAlign = 'center'; ctx.fillText(n.sym, n.x, n.y + n.oy + 8); };
  n.front = true;
  props.push(n);
}

function updateCarolers(b, dt, fighting) {
  const alive = b.singers.filter(s => s.alive), flat = 4 - alive.length;
  b.sayT = Math.max(0, b.sayT - dt);
  if (b.st === 'enter') {
    b.vx = 70; b.x += b.vx * dt; b.phase += dt * 7; b.facing = 1;
    if (b.x > 130) { b.st = 'sing'; b.cd = 1; banner = {title: 'THE CAROLERS', sub: 'They will not stop. Dodge the notes.', life: 3}; }
    return;
  }
  if (!fighting) return;
  // shuffle toward you as a line, and keep their distance
  const dx = player.x - b.x;
  b.facing = Math.sign(dx) || b.facing;
  const want = Math.abs(dx) > 240 ? b.facing * (42 + b.level * 10) : Math.abs(dx) < 150 ? -b.facing * 30 : 0;
  b.vx += (want - b.vx) * Math.min(1, dt * 3);
  b.x = clamp(b.x + b.vx * dt, 70, W - 70);
  b.phase += dt * Math.abs(b.vx) * 0.12;
  b.cd -= dt;
  if (b.cd <= 0) {
    const i = b.singers.indexOf(alive[Math.floor(Math.random() * alive.length)]);
    carolNote(carolerX(b, i) + b.facing * 6, b.y - 64, flat);
    b.cd = Math.max(0.5, 1.15 - flat * 0.17 - b.level * 0.1) * rand(0.8, 1.2);
    b.sung = (b.sung || 0) + 1;
    if (b.sung % 4 === 1) { b.say = CAROL_LINES[flat][Math.floor(Math.random() * 3)]; b.sayT = 1.8; if (typeof sfx !== 'undefined' && sfx.carol) sfx.carol(flat); }
  }
  // walking into them
  if (state === 'play' && invuln <= 0 && rainbowT <= 0 && player.kickT <= 0)
    for (let i = 0; i < 4; i++) if (b.singers[i].alive && Math.abs(player.x - carolerX(b, i)) < 17 && Math.abs(player.y - b.y) < 46) { if (hp <= 1) deathTitle = 'Caroled.'; hurt({x: carolerX(b, i)}); break; }
}

BOSSES.carolers = {
  name: 'THE CAROLERS', ko: 'SILENT NIGHT', koSub: 'All is calm.', koCaption: 'For now.', pts: 7500, koZoom: 2.2,
  warning: 'Is that... singing?',
  spawn(level) {
    const hp = 11 + level * 4, cols = ['#e8384f', '#2f7a44', '#4f9be0', '#f6d36a'];
    return {x: -90, y: G, vx: 0, facing: 1, phase: 0, scale: 1, hp: hp * 4, st: 'enter', cd: 1, hitT: 0, say: null, sayT: 0,
      singers: cols.map(col => ({hp, alive: true, col, hitT: 0})), name: 'THE CAROLERS'};
  },
  update(b, dt, fighting) { for (const s of b.singers) s.hitT = Math.max(0, s.hitT - dt); updateCarolers(b, dt, fighting); },
  // the hit goes to the nearest caroler still singing
  onHit(b, dmg, x) {
    let best = -1, bd = Infinity;
    b.singers.forEach((s, i) => { const d = Math.abs(carolerX(b, i) - x); if (s.alive && d < bd) { bd = d; best = i; } });
    const s = b.singers[best], d = Math.min(dmg, s.hp);
    s.hp -= d; s.hitT = 0.08;
    if (s.hp <= 0 && b.singers.filter(o => o.alive).length > 1) {
      s.alive = false;
      const sx = carolerX(b, best);
      burst(sx, b.y - 44, 0, -260, 60); limbs({x: sx, y: b.y, facing: b.facing}, 0, -260);
      shake = Math.max(shake, 9);
      texts.push({x: sx, y: b.y - 100, s: ['A little flat now', 'Down to a duet', 'A solo, then'][3 - b.singers.filter(o => o.alive).length] || 'flat', life: 1.2, big: false});
    }
    return d;
  },
  draw(b) {
    if (b.exploded) return;
    b.singers.forEach((s, i) => { if (s.alive) drawCaroler(carolerX(b, i), b.y, b.facing, {phase: b.phase + i, col: s.col, hit: s.hitT > 0, bob: Math.sin(clock * 5 + i * 1.6) * 2}); });
    if (b.sayT > 0 && b.say) { ctx.fillStyle = INK; ctx.font = '15px "Permanent Marker", cursive'; ctx.textAlign = 'center'; ctx.fillText('\u266a ' + b.say + ' \u266a', clamp(b.x, 130, W - 130), b.y - 104); }
  },
  zone(b, x, y, pad) {
    if (b.st === 'enter') return 0;
    for (let i = 0; i < 4; i++) if (b.singers[i].alive && Math.abs(x - carolerX(b, i)) < 11 + pad && y > b.y - 84 && y < b.y + 4) return y < b.y - 58 ? 2 : 1;
    return 0;
  },
  aimPoint(b) {
    if (b.st === 'enter') return null;
    let best = null;
    b.singers.forEach((s, i) => { if (!s.alive) return; const x = carolerX(b, i), d = Math.hypot(x - player.x, (b.y - player.y) * 1.3); if (!best || d < best.d) best = {x, y: b.y - 46, d}; });
    return best;
  },
  koY(b) { return b.y - 44; },
  explode(b) {
    b.exploded = true;
    const i = b.singers.findIndex(s => s.alive), x = carolerX(b, Math.max(0, i));
    burst(x, b.y - 44, 0, -300, 110); limbs({x, y: b.y, facing: b.facing}, 0, -260);
    shake = 16;
    for (let k = 0; k < 3; k++) rings.push({x, y: b.y - 44, r: 6 + k * 26, life: 0.35 + k * 0.1});
  },
};
