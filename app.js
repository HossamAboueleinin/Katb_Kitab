(function () {
  const C = window.CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 120) : ms));
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  /* ───────── dates ───────── */
  const [Y, M, D] = C.date.split('-').map(Number);
  const start = new Date(`${C.date}T${C.time}:00${C.utcOffset}`);
  const end = new Date(start.getTime() + C.durationHours * 3600e3);
  const noon = new Date(Date.UTC(Y, M - 1, D, 12));
  const fmt = (o, loc = 'en-US') => new Intl.DateTimeFormat(loc, { timeZone: 'UTC', ...o }).format(noon);
  const weekday = fmt({ weekday: 'long' }), month = fmt({ month: 'long' });
  const DATES = {
    short: `${weekday} · ${month} ${D}${[, 'st', 'nd', 'rd'][(D % 100 >> 3 ^ 1) && D % 10] || 'th'} ${Y}`,
    weekday, daynum: String(D), monthyear: `${month} ${Y}`,
    year: String(Y),
    plain: fmt({ month: 'long', day: 'numeric', year: 'numeric' }),
  };

  /* ───────── bind config ───────── */
  const get = (p) => p.split('.').reduce((o, k) => (o ? o[k] : ''), C);
  $$('[data-bind]').forEach((n) => { n.textContent = get(n.dataset.bind); });
  $$('[data-bind-date]').forEach((n) => { n.textContent = DATES[n.dataset.bindDate]; });
  document.title = `${C.groom.en} & ${C.bride.en} · Katb Kitab`;
  let hijriAr = '';
  try {
    const en = fmt({ day: 'numeric', month: 'long', year: 'numeric' }, 'en-u-ca-islamic-umalqura').replace(/\s*AH$/, ' AH');
    hijriAr = fmt({ day: 'numeric', month: 'long', year: 'numeric' }, 'ar-SA-u-ca-islamic-umalqura');
    $$('.hijri-en').forEach((n) => (n.textContent = en));
    $$('.hijri-ar').forEach((n) => (n.textContent = hijriAr));
  } catch (e) { $$('.hijri-line').forEach((n) => n.remove()); }
  if (!C.sheetUrl) $$('.preview-note').forEach((n) => (n.hidden = false));
  // hand-lettered calligraphy for the Arabic names
  if (C.calligraphy) $$('.callig').forEach((n) => {
    const alt = `${C.groom.ar} و ${C.bride.ar}`;
    n.classList.remove('gilt');
    n.innerHTML = `<img src="${C.calligraphy}" alt="${alt}" draggable="false" />`;
  });

  /* ───────── hand-made paper edges ───────── */
  const R = true, root = document.documentElement.style;
  root.setProperty('--pocket-clip', FX.deckle([[.5, .5, R], [50, 51, R], [99.5, .5], [99.5, 99.5], [.5, 99.5], [.5, .5]], .5, 7));
  root.setProperty('--env-edge', FX.deckle([[0, 0, R], [100, 0, R], [100, 100, R], [0, 100, R], [0, 0]], .28, 5));
  root.setProperty('--flap-clip', FX.deckle([[0, 0], [100, 0, R], [52.5, 95.5], [50, 99.6], [47.5, 95.5, R], [0, 0]], .55, 11));
  $('#replyCard').style.setProperty('--deckle', FX.deckle([[0, 0, R], [100, 0, R], [100, 100, R], [0, 100, R], [0, 0]], .22, 31));

  /* ───────── save the date and directions ───────── */
  const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const title = `Katb Kitab · ${C.groom.en} & ${C.bride.en}`;
  const details = `You are warmly invited to the Katb Kitab of ${C.groom.en} & ${C.bride.en}.\n${location.href.split('#')[0]}`;
  const esc = (s) => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KatbKitab//Invite//EN', 'BEGIN:VEVENT',
    `UID:${stamp(start)}-katbkitab@invite`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(title)}`, `LOCATION:${esc(C.venue.name + ', ' + C.venue.address)}`, `DESCRIPTION:${esc(details)}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Katb Kitab tomorrow', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  $('#icsLink').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
  $('#gcalLink').href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${stamp(start)}/${stamp(end)}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(C.venue.name + ', ' + C.venue.address)}`;
  const calBtn = $('#calBtn'), calPop = $('#calPop');
  const setCal = (open) => { calPop.hidden = !open; calBtn.setAttribute('aria-expanded', String(open)); };
  calBtn.addEventListener('click', (e) => { e.stopPropagation(); setCal(calPop.hidden); });
  calPop.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => setCal(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setCal(false); });

  const q = encodeURIComponent(C.venue.mapsQuery || `${C.venue.name}, ${C.venue.address}`);
  $('#dirLink').href = `https://www.google.com/maps/dir/?api=1&destination=${q}`;

  /* ───────── sound ───────── */
  // Every sound (and its file, volume and looping) is set in sounds/sound-settings.js.
  // Browsers only allow sound after a tap, which is why the invitation opens with "Tap to open".
  const sounds = new SoundBoard(window.SOUND_SETTINGS, 'sounds/');
  const soundBtn = $('#soundBtn');
  let soundOn = true, musicCue = false;                           // musicCue: the opening has begun, so the music may play
  const showSound = () => {
    soundBtn.classList.toggle('muted', !soundOn);
    soundBtn.classList.toggle('idle', soundOn && !sounds.on);    // sound on, but the music hasn't started yet
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.setAttribute('aria-label', soundOn ? 'Mute sound' : 'Turn sound on');
  };
  const playMusic = () => { if (soundOn && musicCue && !sounds.on) sounds.start(); showSound(); };
  soundBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    soundOn = !soundOn;
    if (soundOn) { sounds.unlock(); sounds.mute(false); playMusic(); } else { sounds.mute(true); sounds.stop(); }
    showSound();
  });
  const firstTouch = () => { if (soundOn) { sounds.unlock(); playMusic(); } };
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => document.addEventListener(ev, firstTouch, { passive: true }));
  ['pointerup', 'touchend', 'click'].forEach((ev) => document.addEventListener(ev, () => sounds.nudge(), { passive: true }));
  showSound();
  document.addEventListener('visibilitychange', () => {
    if (sounds.muted) return;
    document.hidden ? sounds.sleep() : sounds.wake();
  });

  /* ═══════════════ 1 · a shooting star draws a heart ═══════════════ */
  const intro = $('#intro'), stage = $('#envStage'), env = $('#env'), flap = $('#flap'), card = $('#card');
  const hint = $('#hint'), hintEn = $('#hintEn'), hintAr = $('#hintAr'), star = $('#star'), star2 = $('#star2'), site = $('#site');
  const embers = FX.System($('#embers'), reduced ? [] : [['mote', 36]]);
  const glitter = FX.System($('#glitter'), []);
  const setStage = (o) => { for (const k in o) stage.style.setProperty('--' + k, o[k]); };
  const setStarOn = (el, o) => { for (const k in o) el.style.setProperty('--' + k, o[k]); };
  const setStar = (o) => { setStarOn(star, o); setStarOn(star2, o); };
  let landed = false, focused = false, opened = false;

  function setHint(en, ar) {
    hint.classList.add('swap');
    setTimeout(() => { hintEn.textContent = en; hintAr.textContent = ar; hint.classList.remove('swap'); hint.classList.add('show'); }, 450);
  }

  // the heart is drawn by two stars, one up each side, as smooth glowing gold lines with tapering comet tails
  const heart = (t) => ({ x: 16 * Math.pow(Math.sin(t), 3), y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) });
  const tc = $('#trail'), tx = tc.getContext('2d');
  let paths = [[], []], lineAlpha = 1, dpr = 1;
  function sizeTrail() { dpr = Math.min(2, devicePixelRatio || 1); tc.width = innerWidth * dpr; tc.height = innerHeight * dpr; tx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  sizeTrail(); addEventListener('resize', sizeTrail);
  function smoothPath(list, c = tx) {
    c.beginPath(); c.moveTo(list[0].x, list[0].y);
    for (let i = 1; i < list.length - 1; i++) { const m = { x: (list[i].x + list[i + 1].x) / 2, y: (list[i].y + list[i + 1].y) / 2 }; c.quadraticCurveTo(list[i].x, list[i].y, m.x, m.y); }
    const l = list[list.length - 1]; c.lineTo(l.x, l.y);
  }
  // fx: the heart as a source of light. inner: how far the light has spread inside it (0–1); outline: the drawn gold line;
  // light: how bright it burns (0–1+); glow; rays + wash: sunlight spreading over the scene; flash: the light at the pop
  let fx = { inner: 0, see: 1, outline: 1, light: 0, glow: 0, rays: 0, wash: 0, flash: 0, scale: 1, ox: 0, oy: 0 };
  const hash = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t)))).join(', ');
  // how far the heart's outline is from its centre in each direction (in heart units), so the light can keep its shape
  const HEART_R = (() => {
    const N = 180, r = new Array(N).fill(0);
    for (let i = 0; i < 3000; i++) {
      const p = heart(i / 3000 * Math.PI * 2), x = p.x, y = p.y - 2.5, b = ((Math.round(Math.atan2(y, x) / (Math.PI * 2) * N)) % N + N) % N;
      r[b] = Math.max(r[b], Math.hypot(x, y));
    }
    for (let i = 0; i < N; i++) if (!r[i]) r[i] = (r[(i + N - 1) % N] + r[(i + 1) % N]) / 2 || 15;
    return r;
  })();
  const heartR = (th) => { const N = HEART_R.length, f = ((th / (Math.PI * 2)) * N % N + N) % N, i = Math.floor(f), u = f - i; return HEART_R[i] * (1 - u) + HEART_R[(i + 1) % N] * u; };
  function heartShape(c, cx, cy, s) {                                 // the heart outline, scaled about its centre
    c.beginPath();
    for (let i = 0; i <= 72; i++) { const p = heart(-Math.PI + i * Math.PI / 36), x = cx + p.x * s, y = cy + (p.y - 2.5) * s; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.closePath();
  }
  // the light is drawn small and scaled up, which softens its edges the way real light looks through air
  const RS = 3, rayBuf = document.createElement('canvas'), rayCtx = rayBuf.getContext('2d');
  function drawBehind(c) {                                            // the scene filling with light, and a heart of light and rays around the heart
    const W = innerWidth, H = innerHeight, size = heartSize(), diag = Math.hypot(W, H), now = performance.now() / 1000;
    if (fx.wash > 0) {
      const w = Math.min(1, fx.wash), g = c.createRadialGradient(fx.ox, fx.oy, 0, fx.ox, fx.oy, diag * .85);
      g.addColorStop(0, `rgba(255, 250, 238, ${(w * .75).toFixed(3)})`); g.addColorStop(.3, `rgba(255, 250, 242, ${(w * .45).toFixed(3)})`); g.addColorStop(1, `rgba(253, 248, 238, ${(w * .22).toFixed(3)})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    const a = fx.rays;
    if (a <= 0) return;
    const bw = Math.ceil(W / RS), bh = Math.ceil(H / RS);
    if (rayBuf.width !== bw || rayBuf.height !== bh) { rayBuf.width = bw; rayBuf.height = bh; }
    const r = rayCtx, A = Math.min(1, a), over = ss((a - 1) / 1.6), ox = fx.ox / RS, oy = fx.oy / RS, s = size * fx.scale / RS;
    r.setTransform(1, 0, 0, 1, 0, 0); r.clearRect(0, 0, bw, bh); r.globalCompositeOperation = 'lighter';
    // layers of heart-shaped light, each a little larger and fainter, spreading further as it brightens
    const step = .2 + .32 * over;
    for (let j = 1; j <= 11; j++) {
      heartShape(r, ox, oy, s * (1 + j * step));
      r.fillStyle = `rgba(255, 251, 244, ${(.15 * A * Math.pow(1 - j / 12, .8)).toFixed(3)})`; r.fill();
    }
    // rays, each reaching out in proportion to the heart's outline in its direction, so their tips trace a bigger heart
    const reach = 1.1 + A * (1 + 3.2 * over);
    for (let i = 0; i < 96; i++) {
      const th = i * Math.PI / 48 + (hash(i, 1) - .5) * .05 + .015 * Math.sin(now * .6 + i);
      const strength = (.3 + .7 * hash(i, 7) * hash(i, 7)) * (.75 + .25 * Math.sin(now * (.5 + hash(i, 8)) + i * 2.1));
      const len = heartR(th) * s * reach * (.75 + .25 * hash(i, 2)), w = .006 + .02 * hash(i, 3), o = A * strength;
      const g = r.createRadialGradient(ox, oy, 0, ox, oy, len);
      g.addColorStop(0, `rgba(255, 250, 238, ${(.6 * o).toFixed(3)})`); g.addColorStop(.3, `rgba(255, 250, 240, ${(.42 * o).toFixed(3)})`);
      g.addColorStop(.65, `rgba(255, 246, 232, ${(.16 * o).toFixed(3)})`); g.addColorStop(1, 'rgba(255, 242, 226, 0)');
      r.fillStyle = g; r.beginPath(); r.moveTo(ox, oy); r.arc(ox, oy, len, th - w, th + w); r.closePath(); r.fill();
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(rayBuf, 0, 0, bw, bh, 0, 0, bw * RS, bh * RS); c.restore();
  }
  function drawBloom(c) {                                             // the glare at its heart: a white-hot core fading through warm light
    const L = fx.light;
    if (L <= 0) return;
    const size = heartSize();
    const disc = (r, stops) => { const g = c.createRadialGradient(fx.ox, fx.oy, 0, fx.ox, fx.oy, r); stops.forEach(([at, rgb, o]) => g.addColorStop(at, `rgba(${rgb}, ${Math.max(0, Math.min(1, o)).toFixed(3)})`)); c.fillStyle = g; c.fillRect(fx.ox - r, fx.oy - r, r * 2, r * 2); };
    c.save(); c.globalCompositeOperation = 'lighter';
    disc(9 * size * (1 + L), [[0, '255, 255, 252', .15 + .85 * L], [.3, '255, 252, 245', .55 * L], [1, '255, 248, 236', 0]]);
    disc(16 * size * (1 + .5 * L), [[0, '255, 251, 243', .35 * L], [.5, '255, 246, 232', .12 * L], [1, '255, 242, 226', 0]]);
    c.restore();
  }
  function drawFlash(c) {                                             // the burst of light as it pops, briefly filling the screen
    if (fx.flash <= 0) return;
    const f = Math.min(1, fx.flash), g = c.createRadialGradient(fx.ox, fx.oy, 0, fx.ox, fx.oy, Math.hypot(innerWidth, innerHeight) * .9);
    g.addColorStop(0, `rgba(255, 254, 248, ${f.toFixed(3)})`); g.addColorStop(.3, `rgba(255, 248, 230, ${(.85 * f).toFixed(3)})`); g.addColorStop(1, `rgba(255, 242, 218, ${(.55 * f).toFixed(3)})`);
    c.fillStyle = g; c.fillRect(0, 0, innerWidth, innerHeight);
  }
  // the lit heart and its halo are painted on their own layer, then revealed (light spreading from the centre)
  // or faded as one picture; fading the stacked layers one by one would look harsh
  const heartBuf = document.createElement('canvas'), heartCtx = heartBuf.getContext('2d');
  function paintHeart() {
    if (heartBuf.width !== tc.width || heartBuf.height !== tc.height) { heartBuf.width = tc.width; heartBuf.height = tc.height; }
    const c = heartCtx, size = heartSize(), L = fx.light; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
    c.globalCompositeOperation = 'source-over';
    heartPath(c);
    const halo = mix([255, 247, 236], [255, 252, 247], L);              // soft white light, barely warm
    c.fillStyle = `rgb(${halo})`;
    if (fx.glow > 0) {                                                // a soft halo that grows with the light and blurs the heart's edge
      const g = Math.min(1, fx.glow);
      c.shadowColor = `rgba(${halo}, ${(g * .75).toFixed(3)})`; c.shadowBlur = 18 + 30 * fx.glow; c.fill();
      c.shadowColor = `rgba(${halo}, ${(g * .8).toFixed(3)})`; c.shadowBlur = 60 * fx.glow; c.fill();
      c.shadowColor = `rgba(${halo}, ${(g * .8).toFixed(3)})`; c.shadowBlur = 120 * fx.glow; c.fill();
      if (fx.glow > 1) { c.shadowColor = `rgba(255, 248, 234, ${Math.min(1, fx.glow - 1).toFixed(3)})`; c.shadowBlur = 220 * fx.glow; c.fill(); }
      c.shadowBlur = 0;
    }
    const inner = c.createRadialGradient(fx.ox, fx.oy - size, 0, fx.ox, fx.oy - size, 19 * size);   // brightest at the centre
    inner.addColorStop(0, 'rgb(255, 254, 249)');
    inner.addColorStop(.55, `rgb(${mix([255, 250, 242], [255, 253, 249], L)})`);
    inner.addColorStop(1, `rgb(${mix([253, 245, 233], [255, 251, 245], L)})`);
    c.fillStyle = inner; c.fill();
    if (fx.inner < 1) {                                               // the light spreads out from the centre with a wide, soft edge
      const soft = 16 * size, r = Math.max(1, (2 + fx.inner * 36) * size), A = ss(fx.inner / .35);
      const m = c.createRadialGradient(fx.ox, fx.oy, 0, fx.ox, fx.oy, r);
      m.addColorStop(0, `rgba(0, 0, 0, ${A.toFixed(3)})`); m.addColorStop(Math.max(0, 1 - soft / r), `rgba(0, 0, 0, ${A.toFixed(3)})`); m.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = m; c.fillRect(0, 0, innerWidth, innerHeight);
      c.globalCompositeOperation = 'source-over';
    }
  }
  function heartPath(c) {
    c.beginPath();
    paths[0].forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    for (let i = paths[1].length - 1; i >= 0; i--) c.lineTo(paths[1][i].x, paths[1][i].y);
    c.closePath();
  }
  function drawHeartLayer(c, tailOn) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (fx.scale !== 1) { c.translate(fx.ox, fx.oy); c.scale(fx.scale, fx.scale); c.translate(-fx.ox, -fx.oy); }
    if (fx.inner > 0 && paths[0].length > 2) { paintHeart(); c.globalAlpha = fx.see; c.drawImage(heartBuf, 0, 0, innerWidth, innerHeight); c.globalAlpha = 1; }
    c.globalAlpha = fx.outline;                                       // the gold line fades as the light takes over
    if (fx.outline > 0) for (const pts of paths) {
      if (pts.length < 2) continue;
      smoothPath(pts, c);
      const melt = 1 - fx.outline;                                    // as it fades the line softens, melting into the light
      c.shadowColor = 'rgba(226, 184, 100, .9)'; c.shadowBlur = 16 + 14 * melt; c.strokeStyle = 'rgba(222, 186, 112, .28)'; c.lineWidth = 7 + 4 * melt; c.stroke();
      c.shadowBlur = 6 + 8 * melt; c.strokeStyle = 'rgba(184, 140, 62, .95)'; c.lineWidth = 1.7; c.stroke();
      c.shadowBlur = 0; c.strokeStyle = 'rgba(255, 246, 220, .7)'; c.lineWidth = .6; c.stroke();
      if (tailOn) {                                                   // the comet's bright tail, tapering behind the star
        const N = Math.min(40, pts.length - 1);
        for (let i = pts.length - N; i < pts.length - 1; i++) {
          const f = (i - (pts.length - N)) / N;
          c.beginPath(); c.moveTo(pts[i].x, pts[i].y); c.lineTo(pts[i + 1].x, pts[i + 1].y);
          c.shadowColor = 'rgba(240, 200, 120, .9)'; c.shadowBlur = 12 * f;
          c.strokeStyle = `rgba(255, 250, 232, ${(.25 + f * .75).toFixed(3)})`; c.lineWidth = .8 + f * 4.2; c.stroke();
        }
      }
    }
    c.restore();
  }
  // light behind, the heart (faded as one picture when it dissolves), the glare over it, then the flash on top
  const fadeBuf = document.createElement('canvas'), fadeCtx = fadeBuf.getContext('2d');
  function drawTrail(tailOn) {
    tx.clearRect(0, 0, innerWidth, innerHeight);
    drawBehind(tx);
    if (lineAlpha >= 1) drawHeartLayer(tx, tailOn);
    else if (lineAlpha > 0) {
      if (fadeBuf.width !== tc.width || fadeBuf.height !== tc.height) { fadeBuf.width = tc.width; fadeBuf.height = tc.height; }
      fadeCtx.setTransform(dpr, 0, 0, dpr, 0, 0); fadeCtx.clearRect(0, 0, innerWidth, innerHeight);
      drawHeartLayer(fadeCtx, tailOn);
      tx.save(); tx.globalAlpha = lineAlpha; tx.drawImage(fadeBuf, 0, 0, innerWidth, innerHeight); tx.restore();
    }
    drawBloom(tx);
    drawFlash(tx);
  }
  const tween = (ms, fn) => new Promise((done) => {
    const t0 = performance.now();
    const f = (now) => { const k = Math.min(1, (now - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(f); else done(); };
    requestAnimationFrame(f);
  });
  // The heart is drawn inside the rug's calm central field. These are that field's edges in each background photo,
  // measured row by row ([y, left, right] as fractions of the photo), so the heart is sized and placed to fit it on any screen.
  const ARCH = {
    p: { w: 1080, h: 1935, rows: [[0.150,0.215,0.785],[0.160,0.215,0.785],[0.170,0.215,0.785],[0.180,0.215,0.785],[0.190,0.215,0.785],[0.200,0.215,0.785],[0.210,0.215,0.785],[0.220,0.215,0.785],[0.230,0.215,0.785],[0.240,0.215,0.785],[0.250,0.215,0.785],[0.260,0.215,0.785],[0.270,0.215,0.785],[0.280,0.215,0.785],[0.290,0.215,0.785],[0.300,0.215,0.785],[0.310,0.215,0.785],[0.320,0.215,0.785],[0.330,0.215,0.785],[0.340,0.215,0.785],[0.350,0.215,0.785],[0.360,0.215,0.785],[0.370,0.215,0.785],[0.380,0.215,0.785],[0.390,0.215,0.785],[0.400,0.215,0.785],[0.410,0.215,0.785],[0.420,0.215,0.785],[0.430,0.215,0.785],[0.440,0.215,0.785],[0.450,0.215,0.785],[0.460,0.215,0.785],[0.470,0.215,0.785],[0.480,0.215,0.785],[0.490,0.215,0.785],[0.500,0.215,0.785],[0.510,0.215,0.785],[0.520,0.215,0.785],[0.530,0.215,0.785],[0.540,0.215,0.785],[0.550,0.215,0.785],[0.560,0.215,0.785],[0.570,0.215,0.785],[0.580,0.215,0.785],[0.590,0.215,0.785],[0.600,0.215,0.785],[0.610,0.215,0.785],[0.620,0.215,0.785],[0.630,0.215,0.785],[0.640,0.215,0.785],[0.650,0.215,0.785],[0.660,0.215,0.785],[0.670,0.215,0.785],[0.680,0.215,0.785],[0.690,0.215,0.785],[0.700,0.215,0.785],[0.710,0.215,0.785],[0.720,0.215,0.785],[0.730,0.215,0.785],[0.740,0.215,0.785],[0.750,0.215,0.785],[0.760,0.215,0.785],[0.770,0.215,0.785],[0.780,0.215,0.785],[0.790,0.215,0.785],[0.800,0.215,0.785],[0.810,0.215,0.785],[0.820,0.215,0.785],[0.830,0.215,0.785],[0.840,0.215,0.785],[0.850,0.215,0.785]] },
    l: { w: 2200, h: 1228, rows: [[0.190,0.147,0.853],[0.200,0.147,0.853],[0.210,0.147,0.853],[0.220,0.147,0.853],[0.230,0.147,0.853],[0.240,0.147,0.853],[0.250,0.147,0.853],[0.260,0.147,0.853],[0.270,0.147,0.853],[0.280,0.147,0.853],[0.290,0.147,0.853],[0.300,0.147,0.853],[0.310,0.147,0.853],[0.320,0.147,0.853],[0.330,0.147,0.853],[0.340,0.147,0.853],[0.350,0.147,0.853],[0.360,0.147,0.853],[0.370,0.147,0.853],[0.380,0.147,0.853],[0.390,0.147,0.853],[0.400,0.147,0.853],[0.410,0.147,0.853],[0.420,0.147,0.853],[0.430,0.147,0.853],[0.440,0.147,0.853],[0.450,0.147,0.853],[0.460,0.147,0.853],[0.470,0.147,0.853],[0.480,0.147,0.853],[0.490,0.147,0.853],[0.500,0.147,0.853],[0.510,0.147,0.853],[0.520,0.147,0.853],[0.530,0.147,0.853],[0.540,0.147,0.853],[0.550,0.147,0.853],[0.560,0.147,0.853],[0.570,0.147,0.853],[0.580,0.147,0.853],[0.590,0.147,0.853],[0.600,0.147,0.853],[0.610,0.147,0.853],[0.620,0.147,0.853],[0.630,0.147,0.853],[0.640,0.147,0.853],[0.650,0.147,0.853],[0.660,0.147,0.853],[0.670,0.147,0.853],[0.680,0.147,0.853],[0.690,0.147,0.853],[0.700,0.147,0.853],[0.710,0.147,0.853],[0.720,0.147,0.853],[0.730,0.147,0.853],[0.740,0.147,0.853],[0.750,0.147,0.853],[0.760,0.147,0.853],[0.770,0.147,0.853],[0.780,0.147,0.853],[0.790,0.147,0.853],[0.800,0.147,0.853],[0.810,0.147,0.853]] },
  };
  const HEART_PTS = Array.from({ length: 96 }, (_, i) => heart(-Math.PI + i * Math.PI / 48));
  let heartFit = null, fitKey = '';
  function fitHeart() {
    const W = innerWidth, H = innerHeight, key = W + 'x' + H;
    if (heartFit && fitKey === key) return heartFit;
    fitKey = key;
    const A = W > H ? ARCH.l : ARCH.p;                                  // the same photo the <picture> shows (landscape vs portrait)
    const sc = Math.max(W / A.w, H / A.h) * 1.04, iw = A.w * sc, ih = A.h * sc, ox = (W - iw) / 2, oy = (H - ih) / 2;   // object-fit: cover, scaled 1.04
    const rows = A.rows.map(([y, l, r]) => [oy + y * ih, ox + l * iw, ox + r * iw]);
    const span = (Y) => {                                                // the opening's left and right edges at height Y (null outside it)
      for (let i = 1; i < rows.length; i++) if (rows[i][0] >= Y) {
        const a = rows[i - 1], b = rows[i];
        return Y < a[0] || b[0] - a[0] > ih * .025 ? null : [Math.max(a[1], b[1]), Math.min(a[2], b[2])];
      }
      return null;
    };
    const fits = (s, y) => HEART_PTS.every((p) => {
      const X = W / 2 + p.x * s * 1.04, Y = y + (p.y - 2.5) * s * 1.04 + 2.5 * s, e = span(Y);
      return e && X > e[0] + 1.6 * s && X < e[1] - 1.6 * s && span(Y - 2 * s) && span(Y + 2 * s);
    });
    const s0 = Math.min(W * .024, H * .02);
    for (let s = s0; s > s0 * .4; s *= .97)                             // as large as it can be, as close to its usual height as it can be
      for (let k = 0; k < 15; k++) { const y = H * (.47 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .01); if (fits(s, y)) return (heartFit = { size: s, y }); }
    return (heartFit = { size: s0 * .4, y: H * .47 });
  }
  const heartSize = () => fitHeart().size;
  const heartY = () => fitHeart().y;

  function flyHeart() {
    return new Promise((resolve) => {
      if (reduced) return resolve();
      sounds.play('heartDraw');                                      // sound 2: the stars draw the heart
      const cx = innerWidth / 2, cy = heartY();
      const size = heartSize();
      const T = 3200, t0 = performance.now();
      const ease = (x) => -(Math.cos(Math.PI * x) - 1) / 2;          // easeInOutSine: no jolts
      const tip = { x: cx, y: cy + heart(Math.PI).y * size };
      paths = [[tip], [{ ...tip }]];                                   // both lines are anchored at the bottom tip
      const step = (now) => {
        const k = Math.min(1, (now - t0) / T);
        const t = Math.PI - ease(k) * Math.PI;                         // both start at the bottom tip and meet at the top centre
        const p = heart(t), y = cy + p.y * size, so = Math.min(1, k * 6).toFixed(2);
        [[star, 1], [star2, -1]].forEach(([el, side], i) => {        // right half and its mirror on the left
          const x = cx + side * p.x * size;
          paths[i].push({ x, y });
          setStarOn(el, { sx: x.toFixed(1) + 'px', sy: y.toFixed(1) + 'px', so, ss: 1 });
          if (Math.random() < .4) glitter.dust(x, y, 1);
        });
        drawTrail(true);
        if (k < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  async function land() {
    if (reduced) {
      setStage({ tx: '0px', ty: '0px', tr: '-1deg', ts: 1, to: 1 });
      env.style.setProperty('--lift', '1'); env.style.setProperty('--contact', '1');
    } else {
      const hx = innerWidth / 2, hy = heartY(), size = heartSize();
      fx.ox = hx; fx.oy = hy + 2.5 * size;                           // the heart's visual centre
      // the two points meet: the stars melt into a little spark
      star.style.transition = star2.style.transition = 'opacity .45s ease, transform .45s ease';
      setStar({ so: 0, ss: 1.8 });
      glitter.burst(hx, hy - 5 * size, 16);
      const smooth = (a, b, k) => ss((k - a) / (b - a));
      const edgeSparkle = (sp) => {
        const p = heart(Math.random() * Math.PI * 2 - Math.PI), ox = p.x, oy = p.y - 2.5, d = Math.hypot(ox, oy) || 1;
        glitter.sparkle(hx + p.x * size * fx.scale, hy + p.y * size * fx.scale, ox / d * sp + (Math.random() - .5) * .3, oy / d * sp - .2 - Math.random() * .3, undefined, .01 + Math.random() * .004);
      };
      // as soon as it's drawn the heart lights up from its centre, and keeps growing brighter and brighter:
      // the gold line fades into the light, and the glow and rays spread outward, keeping the shape of a heart
      let placed = false;
      sounds.play('heartGlow');                                      // sound 3: the heart fills with light
      await tween(3200, (k) => {
        fx.inner = ss(k / .32);
        fx.outline = 1 - Math.pow(k, 1.5);                             // the gold line fades steadily as the light builds, gone just as it peaks
        fx.light = Math.pow(k, 1.5);
        fx.glow = .25 + 2.1 * Math.pow(k, 1.4);
        fx.rays = 2.6 * Math.pow(smooth(.08, 1, k), 1.2);
        fx.wash = .6 * Math.pow(k, 2.3);
        fx.scale = 1 + .1 * Math.pow(smooth(.85, 1, k), 2);
        // about two seconds before it pops, the heart's light thins and the envelope it's been hiding shows through
        fx.see = 1 - .5 * smooth(.35, .75, k);
        if (!placed) {
          // the envelope waits underneath it: small enough to sit inside the heart
          // (the largest envelope-shaped box inside this heart is ~17 heart-units wide, centred 1 unit below its middle)
          placed = true;
          env.style.setProperty('--lift', '.6'); env.style.setProperty('--contact', '1');
          stage.style.transition = 'none';
          setStage({ tx: '0px', ty: (hy + 1.05 * size - innerHeight / 2).toFixed(1) + 'px', tr: '0deg', ts: (15.5 * size / stage.offsetWidth).toFixed(4), to: 0 });
        }
        setStage({ to: smooth(.3, .5, k).toFixed(3) });
        for (let i = 0, n = 1 + Math.floor(k * 4); i < n; i++) if (Math.random() < .6 * k) edgeSparkle(.3 + 1.2 * k);
        drawTrail(false);
      });
      stage.style.transition = 'none';
      // …at the height of the light it pops, and everything that follows is there to reveal the invitation: the heart
      // bursts into sparkles and butterflies of light that fly outward, uncovering the envelope that was waiting
      // underneath; the light clears quickly so it's seen clearly, and as it grows the sparkles and butterflies fade
      // together, until it's alone on the screen
      const poly = [];                                               // spread evenly over the whole heart, not bunched down the middle
      for (let i = 0; i < 120; i++) poly.push(heart(-Math.PI + i * Math.PI / 60));
      const inHeart = (x, y) => { let n = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) n = !n; } return n; };
      const seeds = [];
      while (seeds.length < 1300) { const u = (Math.random() - .5) * 34, v = Math.random() * 30 - 13; if (inHeart(u, v)) seeds.push([u, v]); }
      const S = size * 1.1;                                          // the heart has swelled by now
      const release = (u, v) => {
        const ox = u, oy = v - 2.5, d = Math.hypot(ox, oy) || 1, sp = 3 + Math.random() * 4.5;
        glitter.sparkle(hx + u * S, hy + v * S, ox / d * sp + (Math.random() - .5) * .8, oy / d * sp * .8 - .3 - Math.random() * .8, .962, .0002);
      };
      // …and more out along the rays, as far as their ends, so the light scatters across the whole screen
      const W = innerWidth, H = innerHeight;
      const toEdge = (th) => { const cx = Math.cos(th), cy = Math.sin(th); let m = 1e9; if (cx > 0) m = Math.min(m, (W - fx.ox) / cx); if (cx < 0) m = Math.min(m, -fx.ox / cx); if (cy > 0) m = Math.min(m, (H - fx.oy) / cy); if (cy < 0) m = Math.min(m, -fx.oy / cy); return m; };
      const onRay = (lo, hi) => {
        const th = Math.random() * Math.PI * 2, d = Math.min(heartR(th) * S * (lo + (hi - lo) * Math.pow(Math.random(), .8)), toEdge(th) - 12);
        return { th, x: fx.ox + Math.cos(th) * d, y: fx.oy + Math.sin(th) * d };
      };
      const rayBits = Array.from({ length: 600 }, () => ({ ...onRay(1.2, 4.5), at: .04 + Math.random() * .4 })).sort((a, b) => a.at - b.at);
      const rayFlies = Array.from({ length: 16 }, () => ({ ...onRay(1.3, 3), at: .05 + Math.random() * .3, out: false }));
      let rayDone = 0;
      const flies = seeds.slice(0, 45).map(([u, v]) => ({ u, v, at: .01 + Math.random() * .2, out: false }));
      // the envelope starts where it waited, hidden inside the heart, and ends close up and centred
      const s0 = 15.5 * size / stage.offsetWidth, ty0 = hy + 1.05 * size - innerHeight / 2;
      const big = Math.min(1.15, (innerHeight * .62) / stage.offsetHeight, (innerWidth * .95) / stage.offsetWidth);
      const T = 4600, P = 1600 / T;
      let released = 0;
      sounds.play('heartBurst');                                     // sound 4: it bursts into sparkles and butterflies
      await tween(T, (k) => {
        const p = Math.min(1, k / P);                                  // the pop itself
        const f = smooth(0, .22, p);                                   // how much of the heart has turned to sparkles (~⅓ s)
        lineAlpha = 1 - f;
        fx.flash = .25 * (p < .04 ? ss(p / .04) : 1 - smooth(.04, .22, p));
        fx.light = (1 + .3 * ss(p / .06)) * (1 - smooth(.05, .38, p));
        fx.wash = .5 * (1 - smooth(.03, .4, p));
        fx.rays = (2.6 + .9 * ss(p / .15)) * (1 - smooth(.08, .42, p));
        fx.scale = 1.1 + .1 * (1 - Math.pow(1 - p, 3));
        for (const upto = Math.floor(seeds.length * Math.min(1, f * 1.05)); released < upto; released++) release(...seeds[released]);
        for (const b of flies) if (!b.out && p >= b.at) {
          b.out = true;
          const ox = b.u, oy = b.v - 2.5, d = Math.hypot(ox, oy) || 1, sp = 2 + Math.random() * 2.6;
          glitter.butterfly(hx + b.u * S, hy + b.v * S, ox / d * sp, oy / d * sp * .7 - .8 - Math.random() * .8, .0002);
        }
        while (rayDone < rayBits.length && p >= rayBits[rayDone].at) {
          const b = rayBits[rayDone++], sp = .8 + Math.random() * 2.6;
          glitter.sparkle(b.x, b.y, Math.cos(b.th) * sp + (Math.random() - .5) * .6, Math.sin(b.th) * sp * .8 - .2 - Math.random() * .6, .962, .0002);
        }
        for (const b of rayFlies) if (!b.out && p >= b.at) {
          b.out = true;
          const sp = 1 + Math.random() * 2;
          glitter.butterfly(b.x, b.y, Math.cos(b.th) * sp, Math.sin(b.th) * sp * .7 - .6 - Math.random() * .6, .0002);
        }
        const g = -(Math.cos(Math.PI * k) - 1) / 2;                    // the envelope, appearing and growing
        setStage({ ts: (s0 + (big - s0) * g).toFixed(4), ty: (ty0 * (1 - g)).toFixed(1) + 'px', tr: '0deg', to: 1 });
        env.style.setProperty('--lift', (.6 + 1.2 * g).toFixed(3)); env.style.setProperty('--contact', (1 - g).toFixed(3));
        glitter.veil(1 - smooth(.2, .95, k));                          // every sparkle and butterfly fades together as it grows
        if (k > .45) glitter.avoid(stage.getBoundingClientRect(), smooth(.45, .75, k));   // the butterflies flutter aside, clearing the way for the envelope
        drawTrail(false);
      });
      glitter.veil(0);
      fx.rays = fx.wash = fx.flash = fx.light = 0;
      tx.clearRect(0, 0, innerWidth, innerHeight);
      stage.style.transition = '';
      // with the envelope alone on the screen, its words appear; it's given a moment to be read before the seal glows
      $('.intro-copy.top').classList.add('show');
      sealDelay = 1900;
    }
    landed = true;
    intro.classList.add('landed');
    env.setAttribute('aria-label', 'Open the invitation');
    $('.intro-copy.top').classList.add('show');
    if (reduced) setTimeout(bringClose, 200); else bringClose();  // it grows and opens in one motion
  }

  const introImg = $('.intro-photo img');
  let begun = false;
  // the music plays all through the opening: quiet as the heart starts to form, rising steadily until it's at full
  // volume, and the only sound, as the invitation card comes to the front (about 18 seconds after the tap)
  const OPENING_SECS = reduced ? 5.2 : 17.9;
  const begin = () => {
    if (begun) return; begun = true;
    sounds.rise(OPENING_SECS); musicCue = true; playMusic();
    wait(500).then(flyHeart).then(land);
  };
  // "Tap to open": shown once the scene has loaded; the tap starts the heart (and lets the sound play)
  const tapToOpen = $('#begin');
  const ready = () => tapToOpen.classList.add('ready');
  if (introImg.complete) ready(); else { introImg.addEventListener('load', ready, { once: true }); setTimeout(ready, 3000); }
  tapToOpen.addEventListener('click', () => {
    if (begun) return;
    if (soundOn) { sounds.play('tap'); sounds.unlock(); }         // sound 1: the tap (and every other sound may now play)
    tapToOpen.classList.add('gone');
    setTimeout(() => tapToOpen.remove(), 1200);
    begin();
  });

  /* ═══════════════ 2 · one tap: it comes to you and opens by itself ═══════════════ */
  let raf = 0, sealDelay = 500;                                  // how long the seal waits before it warms
  function bringClose() {
    if (!landed || focused) return;
    focused = true;
    intro.classList.add('focused');
    hint.classList.remove('show');
    stage.classList.add('glide', 'slow');
    const big = Math.min(1.15, (innerHeight * .62) / stage.offsetHeight, (innerWidth * .95) / stage.offsetWidth);
    setStage({ ts: big.toFixed(3), tr: '0deg', ty: '0px' });
    env.style.setProperty('--lift', '1.8'); env.style.setProperty('--contact', '0');
    setTimeout(() => stage.classList.remove('glide', 'slow'), 2450);
    // the seal warms by itself as the letter arrives, then gives way
    const t0 = performance.now() + sealDelay;
    const warm = (t) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 800)), heat = k * k * (3 - 2 * k);
      env.style.setProperty('--heat', heat.toFixed(3));
      env.style.setProperty('--squash', (1 + Math.sin(heat * Math.PI) * .02).toFixed(3));
      if (heat >= 1) { openLetter(); return; }
      raf = requestAnimationFrame(warm);
    };
    raf = requestAnimationFrame(warm);
  }
  env.addEventListener('click', bringClose);
  env.addEventListener('contextmenu', (e) => e.preventDefault());
  env.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); bringClose(); } });
  intro.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || opened || !landed) return;
    env.style.setProperty('--ry', ((e.clientX / innerWidth - .5) * 8).toFixed(2) + 'deg');
    env.style.setProperty('--rx', ((e.clientY / innerHeight - .5) * -6).toFixed(2) + 'deg');
  });

  /* ═══════════════ 3 · the invitation card comes out ═══════════════ */
  const layer = $('#cardLayer');
  // the card's contents are laid out at their final width from the start and only scaled inside the envelope,
  // so the words never re-flow or change size when the card comes out
  const cardAR = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--card-ar')) || 1.5;
  const cardWidth = () => { const ar = cardAR(); return Math.min(innerWidth * (innerWidth < 600 ? .96 : .9), innerHeight * .72 * ar, 547 * ar); };
  function fitCard() {
    const cw = cardWidth();
    card.style.setProperty('--cw', cw + 'px');
    card.style.setProperty('--k', ((card.offsetWidth || cw) / cw).toFixed(5));
  }
  fitCard(); addEventListener('resize', fitCard);
  // a small puff of light rises from the seal as it melts away
  function sealSparkles() {
    if (reduced) return;
    const r = $('#seal').getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r.width * .4;
      glitter.sparkle(cx + Math.cos(a) * d, cy + Math.sin(a) * d, Math.cos(a) * .6 + (Math.random() - .5) * .6, -.4 - Math.random() * 1.1, .96, .011 + Math.random() * .006);
    }
  }
  async function openLetter() {
    if (opened) return;
    opened = true;
    cancelAnimationFrame(raf);
    env.style.setProperty('--rx', '0deg'); env.style.setProperty('--ry', '0deg');
    const failsafe = setTimeout(() => settleCard(true), 14000);
    try {
      intro.classList.add('opening');
      env.classList.add('cracked');                                  // the seal lifts and melts into light
      sounds.play('sealBreak');                                      // sound 5: the seal breaks
      sealSparkles();
      hint.classList.remove('show');
      await wait(650);                                               // let the seal be seen melting before the flap lifts
      flap.classList.add('open');                                    // the flap lifts…
      setTimeout(() => flap.classList.add('flipped'), 790);          // …showing its lining exactly as it passes 90°
      await wait(1350);
      flap.classList.add('behind');
      // the card is drawn fully clear of the pocket while the envelope sinks away beneath it, all in one motion
      const S = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
      const cr = card.getBoundingClientRect(), clear = cr.height * 1.04;
      const up = Math.max(0, Math.min(clear * .5, cr.top + cr.height / 2 - innerHeight * .485)), down = clear - up;
      card.classList.add('rise');
      if (card.animate) {
        card.style.transformOrigin = '50% 100%';
        riseAnim = card.animate([
          { transform: 'perspective(1100px) translateY(0px) rotateX(0deg) scale(1)' },
          { transform: `perspective(1100px) translateY(${(-clear * .45 / S).toFixed(1)}px) rotateX(4deg) scale(1.02)`, offset: .45 },
          { transform: `perspective(1100px) translateY(${(-clear / S).toFixed(1)}px) rotateX(0deg) scale(1.06)` },
        ], { duration: 1900, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'forwards' });
      } else card.classList.add('rise-fallback');
      const ty0 = parseFloat(stage.style.getPropertyValue('--ty')) || 0;
      stage.style.transition = 'transform 1.9s cubic-bezier(.5, 0, .3, 1)';
      setStage({ ty: (ty0 + down).toFixed(1) + 'px' });
      setTimeout(() => env.classList.add('out'), 1300);              // the envelope dissolves as one piece
      await wait(1700);
      settleCard(false);
    } catch (e) { console.error(e); settleCard(true); }
    finally { clearTimeout(failsafe); }
  }

  let settled = false, riseAnim = null;
  function settleCard(instant) {
    if (settled) return;
    settled = true;
    sounds.full();                                                // the music is at full volume as the card comes to the front
    // FLIP: lift the card out of the envelope into its own layer at full size, so the text stays crisp
    const r0 = card.getBoundingClientRect();
    const cw = cardWidth();
    card.style.transition = 'none';
    card.style.transformOrigin = '';
    card.classList.remove('rise-fallback');
    card.style.setProperty('--cw', cw + 'px');
    layer.appendChild(card);
    if (riseAnim) { riseAnim.cancel(); riseAnim = null; }
    fitCard();
    const r1 = card.getBoundingClientRect();
    const dx = (r0.left + r0.width / 2) - (r1.left + r1.width / 2), dy = (r0.top + r0.height / 2) - (r1.top + r1.height / 2);
    if (!instant && r0.width) card.style.transform = `translate(${dx}px, ${dy}px) scale(${r0.width / r1.width})`;
    void card.offsetWidth;
    card.style.transition = '';
    card.style.transform = 'none';
    env.classList.add('out');
    // the card's buttons become real buttons now that it's free of the envelope
    $$('[data-act]', card).forEach((sp) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = sp.className; b.innerHTML = sp.innerHTML; b.dataset.act = sp.dataset.act;
      b.addEventListener('click', () => openReply(b.dataset.act === 'no'));
      sp.replaceWith(b);
    });
    card.classList.add('live');
    setTimeout(stageReply, instant ? 0 : 900);                    // get the reply page ready early, while the card settles
    setTimeout(() => { intro.classList.add('dim'); const b = $('.ic-rsvp', card); if (b) b.focus({ preventScroll: true }); }, instant ? 0 : 1900);
  }

  /* ═══════════════ 4 · RSVP: the card dissolves into the full page ═══════════════ */
  let staged = false;
  function stageReply() {
    if (staged) return;
    staged = true;
    site.classList.add('opening');                                // laid out and painted now, invisible, ready to fade in
    const img = $('.banner-photo img');
    if (img && img.decode) img.decode().catch(() => {});
  }
  let toReply = false;
  async function openReply(declining) {
    if (toReply) return;
    toReply = true;
    embers.stop(); glitter.stop();                                // nothing left to animate behind the card; free the browser for the reveal
    sounds.nudge();
    setAttending(!declining);
    stageReply();
    site.inert = false;
    await nextFrame();
    document.body.classList.add('revealed');
    armCue();                                                     // the "scroll down" arrow appears with the page
    site.classList.add('in');                                     // the page drifts into focus…
    card.classList.add('fade');                                   // …as the card swells softly and melts away
    intro.classList.add('gone');
    await wait(1500);
    site.style.transition = 'none';
    site.classList.remove('opening', 'in');
    document.body.classList.remove('locked');
    window.scrollTo(0, 0);
    layer.remove(); intro.remove(); embers.destroy(); glitter.destroy();
    const saved = showSaved();
    if (saved) {
      await wait(250);
      $('#replyCard').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    } else if (declining) {
      await wait(250);
      $('#replyCard').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      setTimeout(() => $('#rsvpForm').elements.name.focus({ preventScroll: true }), 900);
    }
    setTimeout(settleCue, saved || declining ? 1000 : 0);    // once the page has settled where it's going
  }

  /* ── "scroll down": a small arrow at the foot of the reply page, until the guest scrolls on ── */
  const cue = $('#scrollCue');
  let cueOn = false, cueAuto = false, cueFrom = 0;              // cueAuto: the page is still moving by itself, so stay visible
  const updateCue = () => {
    if (!cueOn) return;
    if (cueAuto) { cueFrom = scrollY; cue.classList.add('show'); return; }
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    cue.classList.toggle('show', left > 140 && scrollY - cueFrom < 60);
  };
  function armCue() { cueOn = true; cueAuto = true; updateCue(); }
  function settleCue() { cueAuto = false; cueFrom = scrollY; updateCue(); }
  addEventListener('scroll', updateCue, { passive: true });
  addEventListener('resize', updateCue);
  cue.addEventListener('click', () => scrollBy({ top: innerHeight * .7, behavior: reduced ? 'auto' : 'smooth' }));

  /* ═══════════════ the reply form ═══════════════ */
  // A reply is remembered on this device, so guests can see and change it when they come back. It carries an ID,
  // so the sheet updates their existing row instead of adding a new one (from another device it's matched by name).
  const STORE = 'katb-kitab-rsvp';
  const loadReply = () => { try { return JSON.parse(localStorage.getItem(STORE)) || null; } catch (e) { return null; } };
  const keepReply = (r) => { try { localStorage.setItem(STORE, JSON.stringify(r)); } catch (e) {} };
  const newId = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  let replyId = (loadReply() || {}).id || null, editing = false;
  const summary = (r) => r.attending === 'Yes'
    ? `Attending, ${+r.guests === 1 ? 'just you' : `a party of ${r.guests}`}${r.guestNames ? ` (with ${r.guestNames})` : ''}.`
    : 'Unable to attend.';
  function showSaved() {                                          // true if this device has already replied
    const r = loadReply();
    if (!r) return false;
    setAttending(r.attending === 'Yes');
    $('#savedTitle').textContent = `You've already replied, ${r.name.split(/\s+/)[0]}`;
    $('#savedMsg').textContent = `${summary(r)} Need to change something? You can update your reply below.`;
    rsvp.hidden = true; $('#rsvpThanks').hidden = true; $('#rsvpSaved').hidden = false;
    return true;
  }
  async function send(data) {
    if (!C.sheetUrl) {
      console.warn('[RSVP] config.js sheetUrl is empty, so this response was not saved:', data);
      await new Promise((r) => setTimeout(r, 600));
      return;
    }
    await fetch(C.sheetUrl, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(data) });
  }
  const formError = (form, msg) => { $('.form-error', form).textContent = msg || ''; };
  const busy = (btn, on, label) => { btn.disabled = on; btn.textContent = on ? 'Sending…' : label; };

  const rsvp = $('#rsvpForm'), ifYes = $('#ifYes'), guests = rsvp.elements.guests, guestNamesField = $('#guestNamesField');
  guests.max = C.maxGuests;
  function setAttending(yes) {
    document.body.classList.toggle('declining', !yes);              // a short, gentle page for those who can't come
    rsvp.elements.attending.value = yes ? 'Yes' : 'No';
    ifYes.hidden = !yes;
    $('#rcTitle').textContent = yes ? 'Kindly Reply' : "We'll Miss You";
    $('#rcLede').innerHTML = yes
      ? `We're so happy you can join us. Kindly reply by ${C.rsvpBy}.`
      : "Thank you for letting us know. Leave your full name below and we'll keep you in our du'as.";
    $('#sendBtn').textContent = editing ? 'Update my reply' : yes ? 'Seal & Send' : 'Send';
    $('#switchBtn').textContent = yes ? "Can't make it after all?" : "Actually, I can come";
  }
  $('#switchBtn').addEventListener('click', () => setAttending(rsvp.elements.attending.value !== 'Yes'));
  const setGuests = (n) => { n = Math.max(1, Math.min(C.maxGuests, Math.round(n) || 1)); guests.value = n; guestNamesField.hidden = n < 2; };
  $$('.stepper button', rsvp).forEach((b) => b.addEventListener('click', () => setGuests(+guests.value + +b.dataset.step)));
  guests.addEventListener('change', () => setGuests(+guests.value));

  rsvp.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = rsvp.elements, name = f.name.value.trim();
    const attending = f.attending.value, yes = attending === 'Yes';
    f.name.classList.toggle('invalid', !name);
    if (!name) { f.name.focus(); return formError(rsvp, 'Please tell us your full name.'); }
    formError(rsvp);
    const btn = $('#sendBtn'), label = btn.textContent;
    if (btn.disabled) return;
    busy(btn, true);
    try {
      const id = replyId || newId();
      const reply = { id, name, attending, guests: yes ? guests.value : '0', guestNames: yes && +guests.value > 1 ? f.guestNames.value.trim() : '' };
      await send(reply);
      keepReply(reply); replyId = id;
      const first = name.split(/\s+/)[0], updated = editing;
      editing = false;
      $('#rsvpThanksTitle').textContent = yes ? `We can't wait to see you, ${first}` : `We'll miss you, ${first}`;
      $('#rsvpThanksMsg').textContent = (updated ? 'Your reply has been updated. ' : '') + (yes
        ? `Your reply for ${guests.value} ${+guests.value === 1 ? 'guest' : 'guests'} has been sealed and sent. See you on ${DATES.plain}, in shaa Allah.`
        : "Thank you for letting us know. Please keep us in your du'as.");
      rsvp.hidden = true; $('#rsvpSaved').hidden = true;
      const t = $('#rsvpThanks'); t.hidden = false; t.focus({ preventScroll: true });
      const rc = $('#replyCard');
      rc.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      setTimeout(() => { rc.classList.remove('thump'); void rc.offsetWidth; rc.classList.add('thump'); }, 420);
    } catch (err) { formError(rsvp, 'Something went wrong. Please check your connection and try again.'); }
    finally { busy(btn, false, label); }
  });

  $$('[data-reset]').forEach((b) => b.addEventListener('click', () => {   // a reply for someone else: a new row in the sheet
    const was = rsvp.elements.attending.value === 'Yes';
    replyId = null; editing = false;
    rsvp.reset(); setAttending(was); setGuests(1);
    rsvp.hidden = false; $('#rsvpThanks').hidden = true; $('#rsvpSaved').hidden = true;
    $('input[name="name"]', rsvp).focus();
  }));
  $$('[data-change]').forEach((b) => b.addEventListener('click', () => {  // change the reply this device sent: the form, filled in
    const r = loadReply();
    if (!r) return;
    replyId = r.id; editing = true;
    rsvp.reset();
    rsvp.elements.name.value = r.name;
    setAttending(r.attending === 'Yes'); setGuests(+r.guests || 1);
    rsvp.elements.guestNames.value = r.guestNames || '';
    rsvp.hidden = false; $('#rsvpThanks').hidden = true; $('#rsvpSaved').hidden = true;
    $('#replyCard').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  }));

  // While editing: #skip plays the whole opening by itself; #reply jumps straight to the reply page.
  if (location.hash === '#skip') {
    tapToOpen.remove(); begin();
    (async () => { while (!landed) await wait(100); bringClose(); })();
  } else if (location.hash === '#reply') {
    tapToOpen.remove(); musicCue = true;
    landed = focused = opened = true;
    settleCard(true);
    openReply(false);
  }
})();
