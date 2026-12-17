/* Arena 11: Home for the Holidays. Christmas Eve in a big decorated house that somebody rigged
   with slapstick booby traps before the stickmen broke in. Unlike the Woods, the traps here
   are YOURS: a stickman a trap gets counts for you. They get you too.
   - The paint can: hangs at the top of the stairs. Shoot it (or trip the wire on the top
     step) and it swings down the staircase and bowls over everyone on it ("PAINTED").
   - Tar on two of the steps: stickmen stick, then carry on slowly without their shoes. The
     fan on the landing covers tarred ones in feathers, and they stop to look at themselves.
   - Toy cars at the foot of the stairs: whoever steps on them goes flying across the floor
     (a kicked stickman, so it chains).
   - Glass ornaments under the window: they hop about going OW OW OW.
   - The iron: comes down the laundry chute under the landing onto whoever's below.
   - The tree: kick a stickman into it and it falls over on the lot of them ("TIMBER").
   The Carolers (50) and the Man in the Chimney (100) live in bosses/carolers.js and
   bosses/chimney.js. */

(() => {
  const STEPS = [0, 1, 2, 3, 4].map(i => ({x: 470 + i * 36, y: G - 30 * (i + 1), w: 36}));
  const LAND = {x: 650, y: 220, w: 175};   // runs out past the right edge, to the bedroom door
  const TAR = [1, 2];
  const CAN = {px: 590, py: 10, len: 215, rest: 0.95};
  const CARS = {x: 440};
  const ORN = {x0: 212, x1: 290};
  const IRON = {x: 722, top: 232};
  const TREE = {x: 345, h: 170, reach: 150};
  const FAN = {x: 720};
  const FIREPLACE = {x: 140, y: G - 30};
  const OWN = 'You walked into your own trap.';

  const st = {};
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const busy = e => e.stuck > 0 || e.preen > 0 || e.ow > 0;
  const free = e => !e.dead && !e.launched && !e.thrown && !busy(e);
  const onFloor = e => e.onGround && e.y >= G - 1;
  const playing = () => state === 'play' && !player.dead;
  const safe = () => invuln > 0 || rainbowT > 0;
  const onStairs = e => e.onGround && e.y < G - 5 && e.y >= LAND.y - 1 && e.x >= 470 && e.x < 700;
  const box = (x, y, w, h, fill, lw = 3) => {
    ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
    ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.strokeRect(x, y, w, h);
  };
  function trapHurt(from) {
    if (!playing() || safe()) return false;
    if (hp <= 1) deathTitle = OWN;
    hurt(from);
    return true;
  }
  const said = (e, s) => texts.push({x: e.x, y: e.y - 108, s, life: 0.8, big: false});

  // ---------- the paint can ----------
  const canPos = (a = st.can.a) => ({x: CAN.px + Math.sin(a) * CAN.len, y: CAN.py + Math.cos(a) * CAN.len});
  function releaseCan() {
    const C = st.can;
    if (C.st !== 'tied') return false;
    C.st = 'swing'; C.va = 0; C.t = 3.6; C.hit = new Set(); C.hue = rand(0, 360);
    texts.push({x: 700, y: 110, s: 'LOOK OUT BELOW', life: 0.9, big: false});
    if (typeof sfx !== 'undefined' && sfx.snap) sfx.snap();
    return true;
  }
  const canTarget = {
    target: true,
    zone(x, y, pad) { if (st.can.st !== 'tied') return 0; const p = canPos(); return Math.abs(x - p.x) < 15 + pad && Math.abs(y - p.y) < 17 + pad ? 1 : 0; },
    hit(z, src, x, y) { inkPuff(x, y, 6); releaseCan(); },
  };
  function updateCan(dt) {
    const C = st.can;
    if (C.st === 'tied') {
      // the tripwire on the top step
      const top = STEPS[4];
      const on = e => e.onGround && Math.abs(e.y - top.y) < 1 && e.x > top.x && e.x < top.x + top.w;
      if (enemies.some(e => free(e) && on(e)) || (playing() && on(player))) releaseCan();
      return;
    }
    if (C.st === 'haul') {
      C.a += (CAN.rest - C.a) * Math.min(1, dt * 1.6);
      C.t -= dt;
      if (C.t <= 0) { C.a = CAN.rest; C.st = 'tied'; }
      return;
    }
    C.va += -(GRAV / CAN.len) * Math.sin(C.a) * dt; C.va *= 1 - dt * 0.12; C.a += C.va * dt;
    C.t -= dt;
    const p = canPos(), dir = Math.sign(C.va) || -1;
    if (Math.abs(C.va) > 0.5) {
      for (const e of enemies) {
        if (e.dead || C.hit.has(e)) continue;
        if ((onStairs(e) && Math.abs(e.x - p.x) < 24) || (Math.abs(e.x - p.x) < 26 && Math.abs(e.y - 44 - p.y) < 50)) {
          C.hit.add(e); kill(e, dir * 500, -300, false); said(e, 'PAINTED');
          for (let i = 0; i < 14; i++) parts.push({x: e.x, y: e.y - 50, vx: rand(-200, 200), vy: -rand(80, 380), h: C.hue, r: rand(2, 4), life: 3, spark: false});
        }
      }
      if (playing() && Math.abs(player.x - p.x) < 24 && Math.abs(player.y - 44 - p.y) < 46 && trapHurt({x: p.x - dir * 30})) player.vx = dir * 480;
    }
    if (C.t <= 0) { C.st = 'haul'; C.t = 3; }
  }

  // ---------- tar and feathers, toy cars, ornaments, the iron ----------
  function updateFloorTraps(dt) {
    // tar
    for (const e of enemies) if (free(e) && !e.tarred && e.onGround) for (const i of TAR) {
      const s = STEPS[i];
      if (Math.abs(e.y - s.y) < 1 && e.x > s.x && e.x < s.x + s.w) { e.tarred = true; e.stuck = 1.3; e.speed *= 0.5; said(e, 'STUCK'); }
    }
    // the fan on the landing: tarred AND feathered
    for (const e of enemies) if (free(e) && e.tarred && !e.feathered && e.onGround && Math.abs(e.y - LAND.y) < 1 && Math.abs(e.x - FAN.x) < 40) {
      e.feathered = true; e.preen = 2.8; said(e, 'TARRED AND FEATHERED');
      for (let i = 0; i < 12; i++) parts.push({x: FAN.x + 30, y: LAND.y - rand(20, 70), vx: -rand(60, 240), vy: rand(-60, 20), h: 0, r: rand(1.5, 2.6), life: 0.8, spark: true, ink: true, col: PAPER});
    }
    // toy cars
    const K = st.cars;
    if (K.t > 0) { K.t -= dt; K.roll += dt * 260; }
    else {
      const e = enemies.find(e => free(e) && onFloor(e) && Math.abs(e.x - CARS.x) < 13);
      const me = playing() && onFloor(player) && Math.abs(player.x - CARS.x) < 13 && player.kickT <= 0;
      if (e || me) {
        K.t = 5; K.roll = 0; K.dir = (e ? Math.sign(e.vx) : Math.sign(player.vx)) || 1;
        if (e) { launch(e, K.dir, 1); said(e, 'WHEEE'); }
        else if (stun({x: player.x - K.dir}, 0.5)) { player.vx = K.dir * 560; texts.push({x: player.x, y: player.y - 112, s: 'WHOOPS', life: 0.7, big: false}); }
      }
    }
    // ornaments
    for (const e of enemies) {
      if (e.owCd > 0) e.owCd -= dt;
      if (free(e) && onFloor(e) && e.x > ORN.x0 && e.x < ORN.x1 && !(e.owCd > 0)) { e.ow = 1.5; e.owCd = 4; said(e, 'OW OW OW'); }
    }
    if (playing() && onFloor(player) && player.x > ORN.x0 && player.x < ORN.x1 && stun({x: player.x - player.facing}, 0.3)) texts.push({x: player.x, y: player.y - 112, s: 'CRUNCH', life: 0.6, big: false});
    // the iron
    const I = st.iron;
    if (I.st === 'armed') {
      const under = e => e.y > G - 60 && Math.abs(e.x - IRON.x) < 15;
      if (enemies.some(e => free(e) && under(e)) || (playing() && under(player))) { I.st = 'warn'; I.t = 0.4; texts.push({x: IRON.x, y: IRON.top + 26, s: 'clunk', life: 0.5, big: false}); }
    } else if (I.st === 'warn') { I.t -= dt; if (I.t <= 0) { I.st = 'fall'; I.y = IRON.top; I.vy = 0; } }
    else if (I.st === 'fall') {
      I.vy += GRAV * dt; I.y += I.vy * dt;
      for (const e of enemies) if (!e.dead && Math.abs(e.x - IRON.x) < 18 && I.y > e.y - 80 && I.y < e.y) { kill(e, 0, 300, true); said(e, 'IRONED'); }
      if (playing() && Math.abs(player.x - IRON.x) < 16 && I.y > player.y - 80 && I.y < player.y) trapHurt({x: IRON.x + (player.x < IRON.x ? 20 : -20)});
      if (I.y >= G - 8) { I.y = G - 8; I.st = 'down'; I.t = 5; dust(IRON.x, G, 6, 8); if (typeof sfx !== 'undefined' && sfx.thud) sfx.thud(); }
    } else { I.t -= dt; if (I.t <= 0) I.st = 'armed'; }
  }

  // ---------- the tree ----------
  function fellTree(dir) {
    const T = st.tree;
    if (T.st !== 'up') return false;
    T.st = 'fall'; T.dir = dir; T.t = 0;
    texts.push({x: TREE.x, y: G - TREE.h - 20, s: 'TIMBER', life: 1, big: false});
    return true;
  }
  function updateTree(dt) {
    const T = st.tree;
    if (T.st === 'up') {
      // a kicked stickman going through it
      const e = enemies.find(e => e.launched && !e.dead && Math.abs(e.x - TREE.x) < 22 && e.y > G - TREE.h);
      if (e) fellTree(Math.sign(e.vx) || 1);
      T.a = 0;
    } else if (T.st === 'fall') {
      T.t += dt; T.a = Math.min(1, (T.t / 0.45) ** 2) * (Math.PI / 2) * T.dir;
      if (T.t >= 0.45) {
        T.st = 'down'; T.t = 5; shake = Math.max(shake, 12);
        const x0 = Math.min(TREE.x, TREE.x + T.dir * TREE.reach), x1 = Math.max(TREE.x, TREE.x + T.dir * TREE.reach);
        dust((x0 + x1) / 2, G, 16, 60);
        if (typeof sfx !== 'undefined' && sfx.thud) sfx.thud();
        for (let i = 0; i < 16; i++) parts.push({x: rand(x0, x1), y: G - 10, vx: rand(-160, 160), vy: -rand(120, 360), h: rand(0, 360), r: rand(2, 3.5), life: 2, spark: false});
        for (const e of enemies) if (!e.dead && e.x > x0 - 8 && e.x < x1 + 8 && e.y > G - 50) { kill(e, T.dir * 200, -300, false); said(e, 'TREED'); }
        if (playing() && player.x > x0 && player.x < x1 && player.y > G - 50) trapHurt({x: TREE.x});
      }
    } else if (T.st === 'down') { T.t -= dt; if (T.t <= 0) { T.st = 'rise'; T.t = 0; } }
    else { T.t += dt; T.a = (1 - Math.min(1, T.t / 0.6)) * (Math.PI / 2) * T.dir; if (T.t >= 0.6) T.st = 'up'; }
  }

  function update(dt) {
    for (const e of enemies) if (e.santa === undefined) e.santa = Math.random() < 0.4;
    updateCan(dt); updateFloorTraps(dt); updateTree(dt);
  }

  function holdEnemy(e, dt) {
    if (e.stuck > 0) { e.stuck -= dt; e.vx = 0; return true; }
    if (e.preen > 0) { e.preen -= dt; e.vx = 0; e.pose = e.preen > 0 ? 'beckon' : null; e.facing = Math.floor(clock * 3) % 2 ? 1 : -1; return true; }
    if (e.ow > 0) {
      e.ow -= dt; e.vx = Math.sin(clock * 9 + e.phase) * 70;
      if (e.onGround) e.vy = -250;
      return true;
    }
    return false;
  }

  // ---------- drawing ----------
  function drawTree() {
    const T = st.tree;
    ctx.save(); ctx.translate(TREE.x, G); ctx.rotate(T.a || 0);
    box(-7, -22, 14, 22, '#7a5230', 2.5);
    ctx.fillStyle = '#2f7a44'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const y0 = -20 - k * 46, w = 56 - k * 13;
      ctx.beginPath(); ctx.moveTo(-w, y0); ctx.lineTo(0, y0 - 64); ctx.lineTo(w, y0); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // lights and baubles
    const lit = Math.floor(clock * 2) % 2;
    for (let i = 0; i < 12; i++) {
      const y = -30 - i * 10.5, w = (56 - (i * 10.5) / 46 * 13) * 0.6, x = Math.sin(i * 2.4) * w;
      ctx.fillStyle = (i + lit) % 2 ? ['#e8384f', '#f6d36a', '#4f9be0'][i % 3] : '#f4f1ea';
      ctx.beginPath(); ctx.arc(x, y, i % 3 ? 3 : 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f6d36a'; ctx.font = '22px "Permanent Marker", cursive'; ctx.textAlign = 'center'; ctx.fillText('\u2605', 0, -TREE.h + 2);
    ctx.restore();
  }
  function drawHouse() {
    // wallpaper, wainscot, fairy lights
    ctx.fillStyle = '#efe3cf'; ctx.fillRect(0, 0, W, G);
    ctx.fillStyle = '#e4d3b8'; for (let x = 0; x < W; x += 40) ctx.fillRect(x, 0, 18, G);
    box(0, 330, W, 70, '#b98b58', 3);
    ctx.strokeStyle = '#3a6b3a'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, 22 + Math.sin(x * 0.045) * 9);
    ctx.stroke();
    for (let x = 14, i = 0; x < W; x += 34, i++) {
      const on = (i + Math.floor(clock * 1.5)) % 3;
      ctx.fillStyle = on ? ['#e8384f', '#f6d36a', '#4f9be0', '#5cb85c'][i % 4] : '#c9bca6';
      ctx.beginPath(); ctx.arc(x, 27 + Math.sin(x * 0.045) * 9, 4, 0, Math.PI * 2); ctx.fill();
    }
    // the front door, with a wreath
    box(0, 250, 46, 150, '#8f2f28', 3);
    ctx.strokeStyle = '#2f7a44'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(23, 300, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e8384f'; ctx.beginPath(); ctx.arc(23, 313, 4, 0, Math.PI * 2); ctx.fill();
    // the window: snow coming down outside
    box(205, 140, 100, 112, '#1c2340', 3);
    ctx.fillStyle = '#f4f1ea';
    for (let i = 0; i < 16; i++) { const sx = 209 + (i * 37 + Math.sin(clock + i) * 6) % 92, sy = 144 + (clock * (18 + i % 5 * 6) + i * 29) % 104; ctx.fillRect(sx, sy, 2.5, 2.5); }
    ctx.strokeStyle = INK; ctx.lineWidth = 3; line(255, 140, 255, 252); line(205, 196, 305, 196);
    box(198, 252, 114, 8, '#f4f1ea', 2.5);
    // the fireplace and the stockings
    box(84, 300, 112, 100, '#a9583d', 3);
    ctx.strokeStyle = '#8a4530'; ctx.lineWidth = 1.5; for (let y = 316; y < G; y += 16) line(86, y, 194, y);
    box(104, 330, 72, 70, '#1d1b22', 3);
    box(76, 292, 128, 10, '#f4f1ea', 3);
    box(110, 30, 60, 262, '#a9583d', 3);                        // the chimney breast
    for (const [sx, c] of [[98, '#e8384f'], [128, '#2f7a44'], [158, '#e8384f']]) {
      ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx, 302); ctx.lineTo(sx + 12, 302); ctx.lineTo(sx + 12, 318); ctx.lineTo(sx + 20, 322); ctx.lineTo(sx + 18, 328); ctx.lineTo(sx, 326); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PAPER; ctx.fillRect(sx - 1, 301, 14, 5);
    }
    if (!st.fireOut) for (let i = 0; i < 4; i++) {
      const fx = 122 + i * 12, fh = 20 + Math.sin(clock * 10 + i * 1.7) * 7;
      ctx.fillStyle = ['#e8384f', '#f39a1f', '#f6d36a', '#f39a1f'][i];
      ctx.beginPath(); ctx.moveTo(fx - 8, G - 3); ctx.quadraticCurveTo(fx, G - 3 - fh * 1.6, fx + 8, G - 3); ctx.fill();
    }
    // the landing: posts, the upstairs door, the fan, the laundry chute, the door underneath
    box(762, 250, 38, 150, '#8f2f28', 3);
    box(LAND.x, LAND.y, LAND.w, 12, '#7a5230', 3);
    box(LAND.x + 4, LAND.y + 12, 10, G - LAND.y - 12, '#7a5230', 2.5);
    box(754, 118, 46, 102, '#6b4a2c', 3);
    box(IRON.x - 14, LAND.y + 12, 28, 12, '#8d949c', 2.5);
    ctx.fillStyle = INK; ctx.font = '600 6px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('LAUNDRY', IRON.x, LAND.y + 21);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; line(FAN.x + 34, LAND.y, FAN.x + 34, LAND.y - 30);
    ctx.fillStyle = '#c9ccd4'; ctx.beginPath(); ctx.arc(FAN.x + 34, LAND.y - 38, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let k = 0; k < 3; k++) { const a = clock * 14 + k * 2.09; line(FAN.x + 34, LAND.y - 38, FAN.x + 34 + Math.cos(a) * 10, LAND.y - 38 + Math.sin(a) * 10); }
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.ellipse(FAN.x + 34, LAND.y - 6, 9, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();   // a pillow, split open
    // the stairs, with tar on two of them, a banister and garland
    for (let i = 0; i < STEPS.length; i++) {
      const s = STEPS[i];
      box(s.x, s.y, s.w, G - s.y, '#9c7a52', 2.5);
      ctx.fillStyle = TAR.includes(i) ? '#17151a' : '#8f2f28'; ctx.fillRect(s.x + 1, s.y, s.w - 2, TAR.includes(i) ? 7 : 5);
      if (TAR.includes(i)) { ctx.beginPath(); ctx.ellipse(s.x + 10, s.y + 8, 3, 6, 0, 0, Math.PI * 2); ctx.ellipse(s.x + 26, s.y + 7, 2.5, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 4; line(474, G - 62, 650, LAND.y - 32); line(650, LAND.y - 32, W, LAND.y - 32);
    ctx.lineWidth = 2.5; for (const s of STEPS) line(s.x + 18, s.y, s.x + 18, s.y - 32 - 13); for (let x = 668; x < 760; x += 28) line(x, LAND.y, x, LAND.y - 32);
    ctx.strokeStyle = '#2f7a44'; ctx.lineWidth = 5; ctx.beginPath();
    for (let k = 0; k <= 10; k++) { const x = 474 + k * 17.6, y = G - 62 + (LAND.y - 32 - (G - 62)) * k / 10 + Math.sin(k * Math.PI) * 0 + (k % 2 ? 7 : 0); ctx.lineTo(x, y); }
    ctx.stroke();
    // the floor and a rug
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(0, G, W, H - G);
    ctx.strokeStyle = '#6f4728'; ctx.lineWidth = 1.5; for (let x = 0; x < W; x += 56) line(x, G, x, H);
    ctx.fillStyle = '#8f2f28'; ctx.beginPath(); ctx.ellipse(300, G + 20, 130, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; line(0, G, W, G);
    // presents under the tree, the ornaments, the toy cars
    box(372, G - 18, 24, 18, '#4f9be0', 2.5); box(296, G - 14, 20, 14, '#e8384f', 2.5);
    ctx.strokeStyle = '#f6d36a'; ctx.lineWidth = 2.5; line(384, G - 18, 384, G); line(306, G - 14, 306, G);
    for (let x = ORN.x0 + 6, i = 0; x < ORN.x1; x += 12, i++) {
      ctx.fillStyle = ['#e8384f', '#f6d36a', '#4f9be0', '#5cb85c'][i % 4]; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, G - 5, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    const K = st.cars;
    for (const [dx, c] of [[-9, '#e8384f'], [9, '#4f9be0']]) {
      const x = CARS.x + dx + (K.t > 0 ? K.dir * K.roll : 0);
      if (x < -20 || x > W + 20) continue;
      ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.fillRect(x - 7, G - 9, 14, 5); ctx.strokeRect(x - 7, G - 9, 14, 5); ctx.fillRect(x - 4, G - 13, 8, 4);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x - 4, G - 3, 2.5, 0, Math.PI * 2); ctx.arc(x + 4, G - 3, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    drawTree();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  }

  // in front: the paint can, the iron, Santa hats, tar and feathers, and the warm light
  function drawFront() {
    const C = st.can, p = canPos();
    ctx.strokeStyle = '#d9c9a0'; ctx.lineWidth = 2.5; line(CAN.px, CAN.py, p.x, p.y - 12);
    if (C.st === 'tied') line(p.x + 8, p.y, 796, 150);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-C.a * 0.5);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -8, 9, Math.PI, 0); ctx.stroke();
    box(-11, -8, 22, 24, '#c9ccd4', 2.5);
    ctx.fillStyle = '#4f9be0'; ctx.fillRect(-10, -1, 20, 9);
    ctx.fillStyle = INK; ctx.font = '600 6px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('PAINT', 0, 6);
    ctx.restore();
    const I = st.iron;
    if (I.st === 'fall' || I.st === 'down') {
      ctx.fillStyle = '#8d949c'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(IRON.x - 12, I.y + 8); ctx.lineTo(IRON.x + 12, I.y + 8); ctx.lineTo(IRON.x + 8, I.y - 4); ctx.lineTo(IRON.x - 8, I.y - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(IRON.x, I.y - 4, 6, Math.PI, 0); ctx.stroke();
    }
    for (const e of enemies) {
      if (e.dead || e.launched || e.thrown) continue;
      if (e.santa) {
        ctx.fillStyle = '#e8384f'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(e.x - 10, e.y - 73); ctx.lineTo(e.x - e.facing * 12, e.y - 94); ctx.lineTo(e.x + 10, e.y - 73); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = PAPER; ctx.fillRect(e.x - 11, e.y - 76, 22, 5); ctx.strokeRect(e.x - 11, e.y - 76, 22, 5);
        ctx.beginPath(); ctx.arc(e.x - e.facing * 12, e.y - 94, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      if (e.tarred) { ctx.fillStyle = '#17151a'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 2, 11, 4, 0, 0, Math.PI * 2); ctx.fill(); }
      if (e.feathered) { ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(e.x + Math.sin(i * 2.3) * 9, e.y - 12 - i * 7, 4, 2, i, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, r, c] of [[TREE.x, G - 90, 150, '255, 200, 90'], [FIREPLACE.x, G - 30, st.fireOut ? 0 : 140, '255, 130, 40']]) {
      if (!r) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${c}, ${0.16 + Math.sin(clock * 9) * 0.02})`); g.addColorStop(1, `rgba(${c}, 0)`);
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  }

  ARENAS['holiday-house'] = {
    id: 'holiday-house', number: 11, name: 'Home for the Holidays',
    plats: [
      {x: 76, y: 292, w: 128},                 // the mantel
      {x: 198, y: 252, w: 114},                // the window sill
      ...STEPS.map(s => ({x: s.x, y: s.y, w: s.w})),
      {x: LAND.x, y: LAND.y, w: LAND.w},       // the landing
    ],
    bossLoop: ['giant', 'carolers', 'giant', 'chimney'],
    st, STEPS, LAND, CAN, CARS, ORN, IRON, TREE, FAN, FIREPLACE, releaseCan, fellTree, canPos,
    // in the front door, the door under the landing, or out of the bedroom upstairs
    spawnPoint() {
      const r = Math.random();
      if (r < 0.4) return {x: -15, y: G, air: false};
      if (r < 0.7) return {x: W + 15, y: G, air: false};
      return {x: W + 15, y: LAND.y, air: false};
    },
    holdEnemy,
    drawStage: drawHouse,
    setup() {
      Object.assign(st, {fireOut: false,
        can: {st: 'tied', a: CAN.rest, va: 0, t: 0, hit: new Set(), hue: 0},
        cars: {t: 0, roll: 0, dir: 1},
        iron: {st: 'armed', t: 0, y: IRON.top, vy: 0},
        tree: {st: 'up', a: 0, dir: 1, t: 0}});
      const tar = (x, y) => TAR.some(i => Math.abs(y - STEPS[i].y) < 1 && x > STEPS[i].x && x < STEPS[i].x + STEPS[i].w);
      props.push({update, slowAt: (x, y) => tar(x, y) ? 0.3 : 1}, canTarget, {draw: drawFront, front: true});
    },
  };
})();
