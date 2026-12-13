/* Particle effects (sunlit dust, sparkles, butterflies of light) and torn-paper edges. */
(function () {
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);

  // one pre-drawn glow, reused for every sparkle of light: far cheaper than drawing each from scratch, so there can be many
  const SPARK = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 255, 252, 1)'); g.addColorStop(.1, 'rgba(255, 250, 236, .95)'); g.addColorStop(.25, 'rgba(255, 242, 214, .55)');
    g.addColorStop(.5, 'rgba(255, 234, 198, .18)'); g.addColorStop(1, 'rgba(255, 228, 190, 0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return c;
  })();

  function System(canvas, kinds) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, raf = 0, running = false, last = 0;
    const parts = [];
    let veil = 1, avoid = null;                                        // avoid: a box the butterflies fly out of, to clear the way                                                     // fades every sparkle, butterfly and speck of dust together

    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const make = {
      mote: (init) => ({ k: 'mote', x: rand(0, w), y: init ? rand(0, h) : rand(0, h), r: rand(.5, 1.8), vx: rand(.03, .2), vy: rand(-.12, .06), ph: rand(0, TAU), tw: rand(.008, .025), life: 1, fade: init ? 1 : 0 }),
    };

    function seed() {
      parts.length = 0;
      kinds.forEach(([kind, n]) => { for (let i = 0; i < n; i++) parts.push(make[kind](true)); });
    }

    /** Gold dust left hanging in the air (the heart's trail). */
    function dust(x, y, n) {
      for (let i = 0; i < n; i++) parts.push({ k: 'trail', x: x + rand(-3, 3), y: y + rand(-3, 3), vx: rand(-.15, .15), vy: rand(-.1, .25), r: rand(.6, 1.9), life: rand(.85, 1), decay: rand(.0017, .0034), ph: rand(0, TAU), tw: rand(.1, .25) });
      if (!running) start();
    }

    /** One sparkle drifting free (the heart dissolving). */
    function sparkle(x, y, vx, vy, drag, decay) {
      parts.push({ k: 'trail', bright: true, drag, x, y, vx, vy, r: rand(1.3, 3.6), life: rand(.8, 1), decay: decay || rand(.006, .013), ph: rand(0, TAU), tw: rand(.12, .3) });
      if (!running) start();
    }

    /** A butterfly of light: bursts out, slows, then flutters upward and fades. */
    function butterfly(x, y, vx, vy, decay) {
      parts.push({ k: 'fly', x, y, vx, vy, s: rand(10, 17) * (w < 600 ? .8 : 1), ph: rand(0, TAU), fs: rand(.32, .48), wob: rand(0, TAU), life: 1, decay: decay || rand(.0032, .0048), age: 0 });
      if (!running) start();
    }
    function drawFly(p, a) {
      const s = p.s, open = .2 + .8 * Math.abs(Math.cos(p.ph));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.max(-.6, Math.min(.6, p.vx * .25)) + Math.sin(p.wob) * .15);
      ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter';
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.4);                 // the soft light it gives off
      halo.addColorStop(0, 'rgba(255, 244, 218, .32)'); halo.addColorStop(.5, 'rgba(255, 236, 200, .1)'); halo.addColorStop(1, 'rgba(255, 232, 195, 0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, s * 2.4, 0, TAU); ctx.fill();
      ctx.shadowColor = 'rgba(236, 196, 120, .9)'; ctx.shadowBlur = 9;
      for (const side of [-1, 1]) {                                                 // wings of light: bright at the body, melting to nothing at the tips
        ctx.save(); ctx.scale(side * open, 1);
        const g = ctx.createRadialGradient(s * .1, 0, 0, s * .1, 0, s * 1.35);
        g.addColorStop(0, 'rgba(255, 255, 250, 1)'); g.addColorStop(.5, 'rgba(255, 242, 214, .7)'); g.addColorStop(1, 'rgba(240, 204, 140, .45)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -s * .1);
        ctx.bezierCurveTo(s * .25, -s * 1.15, s * 1.25, -s * 1.25, s * 1.1, -s * .35);
        ctx.bezierCurveTo(s * 1.0, -s * .05, s * .45, -s * .02, 0, 0);
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(s * .85, s * .05, s * .95, s * .85, s * .4, s * .85);
        ctx.bezierCurveTo(s * .15, s * .8, s * .02, s * .35, 0, s * .1);
        ctx.fill();
        ctx.restore();
      }
      ctx.shadowBlur = 6; ctx.fillStyle = 'rgba(255, 255, 252, .95)';
      ctx.beginPath(); ctx.ellipse(0, s * .15, s * .06, s * .5, 0, 0, TAU); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
    }

    function burst(x, y, n) {
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), sp = rand(2, 13);
        parts.push({ k: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .8, r: rand(.8, 2.6), life: 1, decay: rand(.006, .016), ph: rand(0, TAU) });
      }
      if (!running) start();
    }

    function step(t) {
      if (!running) return;
      const dt = Math.min(3, (t - last) / 16.7 || 1); last = t;
      ctx.clearRect(0, 0, w, h);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.ph += (p.tw || .03) * dt;
        if (p.k === 'mote') {
          p.fade = Math.min(1, (p.fade || 0) + .01 * dt);
          p.x += (p.vx + Math.sin(p.ph) * .12) * dt; p.y += (p.vy + Math.cos(p.ph * .7) * .08) * dt;
          glow(p.x, p.y, p.r * 3, `255,240,205`, (.25 + (Math.sin(p.ph * 2) + 1) * .3) * p.fade);
          if (p.x > w + 10 || p.y < -10 || p.y > h + 10) parts[i] = make.mote(false);
        } else if (p.k === 'trail') {
          if (p.drag) { const f = Math.pow(p.drag, dt); p.vx *= f; p.vy = p.vy * f - .012 * dt; }   // a pop: fast, then drifting up
          p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.decay * dt;
          if (p.life <= 0) { parts.splice(i, 1); continue; }
          const o = Math.min(1, p.life * 1.4) * (.75 + Math.sin(p.ph) * .25) * veil;
          if (o < .004) continue;
          if (p.bright) {                                               // a sparkle of light, glowing brighter where they overlap
            const R = p.r * 6;
            ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, o);
            ctx.drawImage(SPARK, p.x - R, p.y - R, R * 2, R * 2);
            if (p.r > 2.4) {                                            // the biggest ones twinkle with a soft four-point glint
              const L = p.r * 4.5 * (.7 + .3 * Math.sin(p.ph * 1.3));
              ctx.strokeStyle = 'rgba(255, 252, 240, .8)'; ctx.lineWidth = .9; ctx.beginPath();
              ctx.moveTo(p.x - L, p.y); ctx.lineTo(p.x + L, p.y); ctx.moveTo(p.x, p.y - L); ctx.lineTo(p.x, p.y + L); ctx.stroke();
            }
            ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          } else {
            glow(p.x, p.y, p.r * 5, '200,140,40', o * .6);
            glow(p.x, p.y, p.r * 2, '245,200,110', o);
            ctx.globalAlpha = o; ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .55, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
          }
        } else if (p.k === 'fly') {
          p.age += dt; p.ph += p.fs * dt; p.wob += .03 * dt;
          const f = Math.pow(.985, dt); p.vx *= f; p.vy = p.vy * f - .006 * dt;   // slows from the burst, then drifts upward
          if (avoid && avoid.s > 0) {                                   // inside (or near) the box: drift gently out of it
            const pad = 28;
            if (p.x > avoid.left - pad && p.x < avoid.right + pad && p.y > avoid.top - pad && p.y < avoid.bottom + pad) {
              const dx = p.x - (avoid.left + avoid.right) / 2, dy = p.y - (avoid.top + avoid.bottom) / 2, d = Math.hypot(dx, dy) || 1;
              p.vx += dx / d * .07 * avoid.s * dt; p.vy += dy / d * .07 * avoid.s * dt;
            }
          }
          p.x += (p.vx + Math.sin(p.wob) * .5) * dt; p.y += (p.vy + Math.cos(p.ph) * .3) * dt;
          p.life -= p.decay * dt;
          if (p.life <= 0) { parts.splice(i, 1); continue; }
          const fa = Math.min(1, p.age / 18) * Math.min(1, p.life * 2.5) * Math.pow(veil, 1.5);
          if (fa > .004) drawFly(p, fa);
        } else if (p.k === 'spark') {
          p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .965; p.vy = p.vy * .965 + .05 * dt; p.life -= p.decay * dt;
          if (p.life <= 0) { parts.splice(i, 1); continue; }
          if (p.life * veil > .004) glow(p.x, p.y, p.r * 4, `255,226,160`, p.life * veil);
        }
      }
      ctx.globalAlpha = 1;
      if (!parts.length) { running = false; return; }               // nothing left to draw: rest until something is added
      raf = requestAnimationFrame(step);
    }

    function glow(x, y, r, rgb, a) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.35, `rgba(${rgb},${a * .45})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }

    /** Fade every sparkle, butterfly and speck of dust together (1 = fully visible); at 0 they're cleared away. */
    function setVeil(v) {
      veil = Math.max(0, Math.min(1, v));
      if (veil > 0) return;
      avoid = null;
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].k !== 'mote') parts.splice(i, 1);
      veil = 1;
    }

    function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(step); }
    function stop() { running = false; cancelAnimationFrame(raf); }

    resize(); seed();
    const onResize = () => resize();
    window.addEventListener('resize', onResize);
    if (kinds.length) start();
    return { start, stop, burst, dust, sparkle, butterfly, veil: setVeil, avoid: (box, s) => { avoid = box ? { left: box.left, right: box.right, top: box.top, bottom: box.bottom, s } : null; }, destroy() { stop(); window.removeEventListener('resize', onResize); ctx.clearRect(0, 0, w, h); } };
  }

  /** Deckled (torn, hand-made) paper edge as a CSS polygon: irregular spacing and depth. */
  function deckle(points, jitter, seed) {
    let s = seed || 1;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1, rough] = points[i], [x2, y2] = points[i + 1];
      out.push(`${x1}% ${y1}%`);
      if (!rough) continue;
      const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
      let t = 0, drift = 0;
      while (true) {
        t += (.5 + r() * 1.6) / L;
        if (t >= 1) break;
        drift = drift * .6 + (r() - .5) * .8;                     // slow wander + fine tooth
        const amp = jitter * (drift + (r() - .5) * (r() < .2 ? 1.8 : .7));
        out.push(`${(x1 + (x2 - x1) * t + nx * amp).toFixed(2)}% ${(y1 + (y2 - y1) * t + ny * amp).toFixed(2)}%`);
      }
    }
    const [lx, ly] = points[points.length - 1];
    out.push(`${lx}% ${ly}%`);
    return `polygon(${out.join(', ')})`;
  }

  window.FX = { System, deckle };
})();
