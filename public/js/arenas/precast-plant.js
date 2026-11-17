/* Arena 10: The Precast Plant. The shop floor of a concrete precast plant: forms, stacked pipe
   and manhole sections, a forklift, dust in the light from the high windows, and a sign that
   counts the seconds since the last incident (it never gets very far).
   - The overhead crane runs back and forth with a manhole section on its chains, beeping.
     Shoot the chains and the piece drops: whatever's under it is yours ("CRUSHED IT"), and
     that includes you. The piece stays where it landed as a ledge for a while, and the crane
     goes back for another. You can ride the piece while it's hanging.
   - The wet slab: a fresh pour in the middle of the floor. Everyone wades through it slowly,
     and any stickman still in it when it sets is a statue. Shoot the statues before the next
     pour buries them. If you're in it when it sets, you're stuck for a moment.
   - Hard hats: most of the stickmen wear one, and the first headshot just knocks it off.
   - The vibrating table: every so often it switches on and bounces whoever's standing on it.
   - The Foreman wanders the floor yelling about safety. The stickmen leave him alone, the
     crane stops for him, and he soaks up bullets. Hit him and he writes you up and whistles
     in two more stickmen.
   The Foreman (50) and THE BIG POUR (100) live in bosses/foreman.js and bosses/pour.js. */

(() => {
  const SLAB = {x0: 330, x1: 520};
  const TABLE = {x: 190, y: 352, w: 110};
  const CRANE = {y: 26, min: 90, max: 748, speed: 85, loadY: 132, lw: 72, lh: 48};
  const WALK = {min: 50, max: 750};
  const YELLS = ["WHERE'S YOUR HARD HAT?", "That's not a rated lift!", 'Who signed off on this?!', 'Eyes on the load!', 'No running on the floor!',
    'That is NOT how we strip a form.', "Somebody's cleaning that up.", 'Safety glasses, people!', 'Toolbox talk in five!'];

  const st = {};
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const free = e => !e.dead && !e.launched && !e.thrown && !e.statue;
  const playing = () => state === 'play' && !player.dead;
  const box = (x, y, w, h, fill, lw = 3) => {
    ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
    ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.strokeRect(x, y, w, h);
  };
  const level = () => G - st.rise;   // the top of the concrete during THE BIG POUR

  // ---------- the crane ----------
  function loadPlat() { return PLATS.find(p => p.load); }
  function hang() {
    const C = st.crane;
    C.loaded = true;
    PLATS.push({x: C.x - CRANE.lw / 2, y: CRANE.loadY, w: CRANE.lw, gone: 0, dyn: true, load: true});
  }
  function dropLoad() {
    const C = st.crane;
    if (!C.loaded) return false;
    C.loaded = false; C.dir = 1;
    PLATS = PLATS.filter(p => !p.load);
    st.falling.push({x: C.x, y: CRANE.loadY, vy: 0});
    texts.push({x: C.x, y: CRANE.loadY - 20, s: 'SNAP', life: 0.6, big: false});
    if (typeof sfx !== 'undefined' && sfx.snap) sfx.snap();
    return true;
  }
  // the chains are a target
  const chains = {
    target: true,
    zone(x, y, pad) { const C = st.crane; return C.loaded && Math.abs(x - C.x) < 13 + pad && y > CRANE.y + 10 && y < CRANE.loadY ? 1 : 0; },
    hit(z, src, x, y) { inkPuff(x, y, 6); dropLoad(); },
  };
  function landPiece(f) {
    shake = Math.max(shake, 14); dust(f.x, f.y + CRANE.lh, 18, 40);
    if (typeof sfx !== 'undefined' && sfx.thud) sfx.thud();
    for (const e of enemies) if (!e.dead && Math.abs(e.x - f.x) < CRANE.lw / 2 + 8 && e.y > f.y - 10) {
      kill(e, rand(-200, 200), -200, false);
      texts.push({x: e.x, y: e.y - 110, s: 'CRUSHED IT', life: 0.8, big: false});
    }
    if (playing() && invuln <= 0 && rainbowT <= 0 && Math.abs(player.x - f.x) < CRANE.lw / 2 + 4 && player.y > f.y) {
      if (hp <= 1) deathTitle = 'Crushed it.';
      hurt({x: f.x + (player.x < f.x ? 30 : -30)});
    }
    // the Foreman has opinions about being under a load
    if (boss && !boss.dead && boss.kind === 'foreman' && Math.abs(boss.x - f.x) < CRANE.lw / 2 + 14 && boss.st !== 'enter') {
      hitBoss(boss, boss.x, boss.y - 90, 0, 1, 10);
      texts.push({x: boss.x, y: boss.y - 150, s: 'NOT A RATED LIFT', life: 1, big: false});
    }
    // it stays where it landed, as a ledge, until it's hauled off (two at most)
    const piece = {x: f.x - CRANE.lw / 2, y: G - CRANE.lh, w: CRANE.lw, gone: 0, dyn: true, piece: true, t: 22};
    PLATS.push(piece);
    const pieces = PLATS.filter(p => p.piece);
    if (pieces.length > 2) pieces[0].t = 0;
  }
  function updateCrane(dt) {
    const C = st.crane, F = st.foreman;
    C.beepT -= dt;
    // it stops for the Foreman
    const held = F.mode === 'walk' && Math.abs(F.x - C.x) < 34;
    if (C.wait > 0) {
      C.wait -= dt;
      if (C.wait <= 0 && !C.loaded) hang();
    } else if (!held) {
      const px = C.x;
      C.x += C.dir * CRANE.speed * (C.loaded ? 1 : 1.6) * dt;
      if (C.x >= CRANE.max) { C.x = CRANE.max; C.dir = -1; if (!C.loaded) C.wait = 1.4; }
      if (C.x <= CRANE.min) { C.x = CRANE.min; C.dir = 1; }
      const p = loadPlat();
      if (p) {
        // carry whoever's riding it
        if (player.onGround && Math.abs(player.y - p.y) < 1 && player.x > p.x && player.x < p.x + p.w) player.x += C.x - px;
        p.x = C.x - CRANE.lw / 2;
      }
      if (C.beepT <= 0) { C.beepT = 1.1; if (typeof sfx !== 'undefined' && sfx.beep) sfx.beep(); }
    }
    for (const f of st.falling) {
      f.vy += GRAV * dt; f.y += f.vy * dt;
      if (f.y >= G - CRANE.lh) { f.y = G - CRANE.lh; f.done = true; landPiece(f); }
    }
    st.falling = st.falling.filter(f => !f.done);
    for (const p of PLATS) if (p.piece) { p.t -= dt; if (p.t <= 0) { p.out = true; dust(p.x + p.w / 2, G, 12, 30); } }
    if (PLATS.some(p => p.out)) PLATS = PLATS.filter(p => !p.out);
  }

  // ---------- the slab, the table, the hats ----------
  const inSlab = e => e.onGround && e.y >= G - 1 && e.x > SLAB.x0 && e.x < SLAB.x1;
  function updateSlab(dt) {
    const S = st.slab;
    S.t -= dt;
    if (st.rise > 0) return;                       // the big pour has its own concrete
    if (S.st === 'wet' && S.t <= 0) {
      // it sets, with whoever's still standing in it
      S.st = 'set'; S.t = 7;
      for (const e of enemies) if (free(e) && inSlab(e)) { e.statue = true; e.vx = 0; e.col = '#9b9b95'; e.hat = false; texts.push({x: e.x, y: e.y - 92, s: 'SET', life: 0.7, big: false}); }
      if (playing() && inSlab(player) && stun({x: player.x - player.facing}, 0.9)) { player.vx = 0; player.vy = 0; texts.push({x: player.x, y: player.y - 112, s: 'STUCK', life: 0.8, big: false}); }
    } else if (S.st === 'set' && S.t <= 0) {
      // the next pour goes right over the top of the statues
      S.st = 'wet'; S.t = 10;
      texts.push({x: (SLAB.x0 + SLAB.x1) / 2, y: G - 40, s: 'FRESH POUR', life: 1, big: false});
      for (const e of enemies) if (e.statue && !e.dead) { e.dead = true; dust(e.x, G, 10, 14); texts.push({x: e.x, y: e.y - 60, s: 'BURIED', life: 0.7, big: false}); }
    }
    // wading
    if (S.st === 'wet') for (const e of enemies) if (free(e) && inSlab(e)) e.x -= e.vx * dt * 0.62;
  }
  function updateTable(dt) {
    const T = st.table;
    T.t -= dt;
    if (st.rise > 30) { T.on = false; return; }   // it's under concrete
    if (T.t <= 0) { T.on = !T.on; T.t = T.on ? 3 : rand(6, 9); if (T.on) texts.push({x: TABLE.x + TABLE.w / 2, y: TABLE.y - 16, s: 'BZZZZT', life: 0.8, big: false}); }
    if (!T.on) return;
    T.kick -= dt;
    if (T.kick > 0) return;
    T.kick = 0.34;
    const on = e => e.onGround && Math.abs(e.y - TABLE.y) < 1 && e.x > TABLE.x && e.x < TABLE.x + TABLE.w;
    for (const e of enemies) if (free(e) && on(e)) { e.vy = -rand(300, 440); e.onGround = false; }
    if (playing() && on(player)) { player.vy = -340; player.onGround = false; player.jumps = 1; }
  }
  // most of them wear a hard hat; the first headshot just knocks it off (see engine/update.js: shotBlock)
  function shotBlock(e, b) {
    if (!e.hat || b.y >= e.y - 58) return false;
    e.hat = false;
    debris.push({x: e.x, y: e.y - 78, ang: 0, len: 16, lw: 6, vx: b.vx * 0.12 + rand(-60, 60), vy: -rand(260, 380), va: rand(-12, 12), life: 2.5, head: false, col: '#f2c230'});
    texts.push({x: e.x, y: e.y - 100, s: 'DING', life: 0.5, big: false});
    if (typeof sfx !== 'undefined' && sfx.ding) sfx.ding();
    return true;
  }

  // ---------- the Foreman, wandering ----------
  function foremanSay(s, t = 1.8) { st.foreman.say = s; st.foreman.sayT = t; }
  function updateForeman(dt) {
    const F = st.foreman;
    F.sayT = Math.max(0, F.sayT - dt); if (F.sayT <= 0) F.say = null;
    if (F.mode === 'break') {
      F.t -= dt;
      if (F.t <= 0) { F.mode = 'walk'; F.t = 2; foremanSay('Break over. Back to work!'); }
      return;
    }
    if (F.mode !== 'walk') return;
    F.t -= dt;
    if (F.t <= 0) {
      if (F.vx) { F.vx = 0; F.t = rand(1.5, 3); if (state === 'play' && Math.random() < 0.7) foremanSay(pick(YELLS)); }
      else { F.dir = F.x < 200 ? 1 : F.x > 600 ? -1 : (Math.random() < 0.5 ? -1 : 1); F.vx = F.dir * 55; F.t = rand(2, 4.5); }
    }
    F.x = clamp(F.x + F.vx * dt, WALK.min, WALK.max);
    if (F.x <= WALK.min || F.x >= WALK.max) { F.vx = 0; }
    F.phase += dt * Math.abs(F.vx) * 0.09;
    F.hitT = Math.max(0, F.hitT - dt);
  }
  // he soaks up bullets, and every one is a write-up
  const foremanTarget = {
    target: true,
    zone(x, y, pad) { const F = st.foreman; return F.mode === 'walk' && Math.abs(x - F.x) < 13 + pad && y > G - 104 && y < G ? 1 : 0; },
    hit(z, src) {
      const F = st.foreman;
      F.hitT = 0.12; F.writeUps++;
      foremanSay(pick(["That's a write-up!", 'HEY! Write-up number ' + F.writeUps + '!', "I'm putting that in the log!", 'Incident report! INCIDENT REPORT!']));
      st.incident = 0;
      if (typeof sfx !== 'undefined' && sfx.whistle) sfx.whistle();
      // and he whistles in a couple more
      if (!boss) for (let i = 0; i < 2; i++) if (enemies.length < 12) spawn();
    },
  };

  function update(dt) {
    // the incident sign
    if (state === 'play') {
      st.incident += dt;
      if (hp < st.lastHp) st.incident = 0;
      st.lastHp = hp;
      st.record = Math.max(st.record, st.incident);
    }
    for (const e of enemies) if (e.hat === undefined) e.hat = Math.random() < 0.7;
    updateCrane(dt);
    updateSlab(dt);
    updateTable(dt);
    updateForeman(dt);
    // THE BIG POUR: wading, sinking
    if (st.rise > 0) {
      const top = level();
      for (const e of enemies) if (free(e)) {
        const d = e.y - top;
        if (d > 70) { e.dead = true; texts.push({x: e.x, y: top - 16, s: 'glub', life: 0.7, big: false}); }
        else if (d > 4) e.x -= e.vx * dt * 0.6;
      }
      const d = player.y - top;
      if (playing() && d > 30) {
        st.sinkT += dt;
        if (st.sinkT > 1.1 && invuln <= 0 && rainbowT <= 0) {
          st.sinkT = 0;
          if (hp <= 1) deathTitle = "You're part of the product now.";
          hurt({x: player.x - player.facing}); player.vy = -620;
        }
      } else st.sinkT = 0;
    }
  }

  // ---------- drawing ----------
  function drawPiece(x, y, w = CRANE.lw, h = CRANE.lh) {
    // a manhole section, side on: a concrete ring with a lifting hole
    ctx.fillStyle = '#c4c2bb'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.fillRect(x - w / 2, y, w, h); ctx.strokeRect(x - w / 2, y, w, h);
    ctx.fillStyle = '#a9a7a0'; ctx.fillRect(x - w / 2 + 3, y + h - 9, w - 6, 6);
    ctx.fillStyle = '#6f6d68'; ctx.beginPath(); ctx.arc(x, y + h / 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a9a7a0'; ctx.lineWidth = 1.5; line(x - w / 2 + 6, y + 10, x + w / 2 - 6, y + 10);
  }
  function drawPlant() {
    // corrugated steel wall, high windows, light coming down through the dust
    ctx.fillStyle = '#c9ccd0'; ctx.fillRect(0, 0, W, G);
    ctx.strokeStyle = '#b4b8bd'; ctx.lineWidth = 2; for (let x = 0; x < W; x += 16) line(x, 0, x, G);
    for (const wx of [150, 330, 510]) {
      box(wx, 64, 110, 60, '#e9f0f4', 3);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; line(wx + 55, 64, wx + 55, 124); line(wx, 94, wx + 110, 94);
      ctx.fillStyle = 'rgba(255, 250, 225, 0.22)';
      ctx.beginPath(); ctx.moveTo(wx, 124); ctx.lineTo(wx + 110, 124); ctx.lineTo(wx + 40, G); ctx.lineTo(wx - 150, G); ctx.closePath(); ctx.fill();
    }
    // columns
    for (const cx of [10, 310, 540, 782]) box(cx, 11, 14, G - 11, '#7f8791', 2.5);
    // the incident sign
    const secs = Math.floor(st.incident);
    box(354, 138, 150, 74, '#f4f1ea', 3);
    ctx.fillStyle = '#1f7a3d'; ctx.fillRect(356, 140, 146, 16);
    ctx.fillStyle = PAPER; ctx.font = '600 10px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('SAFETY FIRST', 429, 152);
    ctx.fillStyle = secs < 3 ? ACCENT : INK; ctx.font = '26px "Permanent Marker", cursive'; ctx.fillText(String(secs), 429, 182);
    ctx.fillStyle = INK; ctx.font = '600 8px "IBM Plex Mono", monospace'; ctx.fillText('DAYS SINCE LAST INCIDENT', 429, 196);
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.5; line(371, 193, 391, 193);
    ctx.fillStyle = ACCENT; ctx.font = '9px "Permanent Marker", cursive'; ctx.fillText('seconds', 381, 190);
    ctx.fillStyle = '#5f6370'; ctx.font = '600 7px "IBM Plex Mono", monospace'; ctx.fillText('RECORD: ' + Math.floor(st.record), 429, 207);

    // the catwalk on the left, and the batch plant's platform on the right
    box(0, 210, 150, 8, '#e0b21c', 2.5);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; for (let x = 8; x < 150; x += 24) line(x, 210, x, 186); line(0, 186, 150, 186);
    box(590, 190, 130, 8, '#e0b21c', 2.5);
    box(640, 60, 60, 100, '#8d949c', 3);                    // the hopper
    ctx.fillStyle = '#8d949c'; ctx.beginPath(); ctx.moveTo(640, 160); ctx.lineTo(700, 160); ctx.lineTo(680, 188); ctx.lineTo(660, 188); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '600 8px "IBM Plex Mono", monospace'; ctx.fillText('BATCH PLANT', 670, 80);
    // the crane's rails, bridge and trolley
    const C = st.crane;
    // (kept right at the top, clear of the score and the hearts)
    box(0, 3, W, 8, '#e0b21c', 2.5);
    box(C.x - 26, 11, 52, 15, '#d9574a', 2.5);
    ctx.fillStyle = INK; ctx.font = '600 7px "IBM Plex Mono", monospace'; ctx.fillText('5 TON', C.x, 21);
    ctx.strokeStyle = '#3a3d44'; ctx.lineWidth = 2.5;
    if (C.loaded) {
      const sway = Math.sin(clock * 2.2) * 2;
      line(C.x - 6, 26, C.x - 26 + sway, CRANE.loadY); line(C.x + 6, 26, C.x + 26 + sway, CRANE.loadY);
      drawPiece(C.x + sway, CRANE.loadY);
    } else { line(C.x, 26, C.x, 86); ctx.beginPath(); ctx.arc(C.x, 92, 6, -0.4, Math.PI); ctx.stroke(); }
    for (const f of st.falling) drawPiece(f.x, f.y);

    // the pipe stack on the left
    for (const [px, py] of [[62, G - 35], [118, G - 35], [90, G - 100]]) {
      ctx.fillStyle = '#c4c2bb'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6f6d68'; ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // the vibrating table
    const j = st.table.on ? Math.sin(clock * 90) * 1.5 : 0;
    box(TABLE.x, TABLE.y + j, TABLE.w, 10, '#5d8fbf', 3);
    for (const lx of [TABLE.x + 10, TABLE.x + TABLE.w - 16]) {
      box(lx, TABLE.y + 10 + j, 6, G - TABLE.y - 10 - j, '#7f8791', 2);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; for (let y = TABLE.y + 16; y < G - 4; y += 7) line(lx - 3, y + j, lx + 9, y + 3 + j);
    }
    // the forklift
    box(598, 316, 84, 8, '#e08a1c', 3);                      // roof
    ctx.strokeStyle = INK; ctx.lineWidth = 3; line(604, 324, 604, 372); line(676, 324, 676, 372);
    box(600, 362, 80, 26, '#e08a1c', 3);
    box(578, 330, 8, 62, '#3a3d44', 2); box(560, 388, 30, 5, '#3a3d44', 2);   // mast and forks
    for (const wx of [616, 664]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wx, G - 10, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8d949c'; ctx.beginPath(); ctx.arc(wx, G - 10, 4, 0, Math.PI * 2); ctx.fill(); }
    // the stack of manhole sections on the right
    drawPiece(748, G - 57, 84, 57); drawPiece(748, G - 114, 84, 57);
    // pieces the crane dropped
    for (const p of PLATS) if (p.piece) drawPiece(p.x + p.w / 2, p.y);

    // the floor
    ctx.fillStyle = '#a7a59e'; ctx.fillRect(0, G, W, H - G);
    ctx.strokeStyle = '#8f8d86'; ctx.lineWidth = 1.5; for (let x = 40; x < W; x += 120) line(x, G, x - 30, H);
    ctx.strokeStyle = INK; ctx.lineWidth = 4; line(0, G, W, G);
    ctx.fillStyle = '#e0b21c'; for (let x = 0; x < W; x += 30) ctx.fillRect(x, G + 30, 16, 4);   // a safety line
    // the slab: a wooden form, wet or set
    const S = st.slab, wet = S.st === 'wet';
    box(SLAB.x0 - 6, G - 10, 6, 14, '#b98b58', 2); box(SLAB.x1, G - 10, 6, 14, '#b98b58', 2);
    ctx.fillStyle = wet ? '#8d8b86' : '#b9b7b0'; ctx.fillRect(SLAB.x0, G - 6, SLAB.x1 - SLAB.x0, 9);
    if (wet) {
      ctx.strokeStyle = '#75736e'; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = SLAB.x0; x <= SLAB.x1; x += 10) ctx.lineTo(x, G - 6 + Math.sin(clock * 3 + x * 0.2) * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#5f6370'; ctx.font = '600 8px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(S.t < 3 ? 'SETTING...' : 'WET', (SLAB.x0 + SLAB.x1) / 2, G + 18);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
    drawNPC();
  }
  function drawNPC() {
    const F = st.foreman;
    if (F.mode === 'gone' || typeof drawForeman !== 'function') return;
    if (F.mode === 'break') {
      // on an upturned bucket, with a coffee
      box(F.x - 12, G - 22, 24, 22, '#f4f1ea', 2.5);
      drawForeman(F.x, G - 20, F.dir, {s: 1, sit: true, coffee: true});
    } else drawForeman(F.x, G, F.vx ? Math.sign(F.vx) : F.dir, {s: 1, phase: F.phase, hit: F.hitT > 0, mouth: !!F.say, clip: true});
    if (F.say) { ctx.fillStyle = INK; ctx.font = '13px "Permanent Marker", cursive'; ctx.textAlign = 'center'; ctx.fillText(F.say, clamp(F.x, 130, W - 130), G - 122); }
  }

  // in front of everyone: the hard hats, and the concrete when it's rising
  function drawFront() {
    for (const e of enemies) if (e.hat && !e.dead && !e.launched && !e.thrown) {
      ctx.fillStyle = '#f2c230'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(e.x, e.y - 70, 10.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      line(e.x - 13 + e.facing * 3, e.y - 70, e.x + 13 + e.facing * 3, e.y - 70);
    }
    if (st.rise > 0) {
      const top = level();
      ctx.fillStyle = 'rgba(141, 139, 134, 0.94)';
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, top + Math.sin(clock * 2.4 + x * 0.05) * 2.5);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5f5d58'; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, top + Math.sin(clock * 2.4 + x * 0.05) * 2.5);
      ctx.stroke();
      // the chute, still going
      if (st.pouring) {
        ctx.fillStyle = '#8d8b86'; ctx.fillRect(664 + Math.sin(clock * 30), 188, 12, Math.max(0, top - 188));
        dust(670, top, 1, 14);
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
    }
  }

  ARENAS['precast-plant'] = {
    id: 'precast-plant', number: 10, name: 'The Precast Plant',
    plats: [
      {x: 40, y: G - 134, w: 100},     // the top of the pipe stack
      {x: 0, y: 210, w: 150},          // the catwalk
      {x: TABLE.x, y: TABLE.y, w: TABLE.w},   // the vibrating table
      {x: 598, y: 316, w: 84},         // the forklift's roof
      {x: 706, y: G - 114, w: 84},     // the stack of manhole sections
      {x: 590, y: 190, w: 130},        // the batch plant's platform
    ],
    bossLoop: ['giant', 'foreman', 'giant', 'pour'],
    st, SLAB, TABLE, CRANE, dropLoad, shotBlock, foremanSay,
    // in the side doors, or down off the catwalk; from above when the floor's filling up
    spawnPoint() {
      if (st.rise > 0) return {x: rand(60, W - 60), y: -20, air: true};
      const r = Math.random();
      if (r < 0.42) return {x: -15, y: G, air: false};
      if (r < 0.84) return {x: W + 15, y: G, air: false};
      return {x: rand(20, 130), y: 200, air: true, vx: rand(40, 120), vy: -200};
    },
    // statues stand where they set
    holdEnemy(e) { if (e.statue) { e.vx = 0; return true; } return false; },
    onKill(e) { st.incident = 0; if (e.statue) texts.push({x: e.x, y: e.y - 112, s: 'SHATTERED', life: 0.7, big: false}); },
    // walking through wet concrete is slow (see engine/update.js: slowAt)
    drawStage: drawPlant,
    setup() {
      Object.assign(st, {incident: 0, record: 0, lastHp: 99, rise: 0, sinkT: 0, pouring: false, falling: [],
        crane: {x: 300, dir: 1, loaded: false, wait: 0, beepT: 0},
        slab: {st: 'wet', t: 9},
        table: {on: false, t: rand(5, 8), kick: 0},
        foreman: {x: 600, vx: 0, dir: -1, t: 1.5, phase: 0, mode: 'walk', say: null, sayT: 0, hitT: 0, writeUps: 0}});
      PLATS = PLATS.filter(p => !p.dyn);
      hang();
      props.push({update, slowAt: (x, y) => (st.rise > 0 ? y - level() > 4 : st.slab.st === 'wet' && y >= G - 1 && x > SLAB.x0 && x < SLAB.x1) ? 0.42 : 1},
        chains, foremanTarget, {draw: drawFront, front: true});
    },
  };
})();
