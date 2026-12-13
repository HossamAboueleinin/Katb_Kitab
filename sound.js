/* Plays the invitation's sounds, as set in sounds/sound-settings.js.
   Every sound is loaded as the page opens, so it plays the instant it's needed.
   On a published site the sounds are decoded for the Web Audio engine (no delay, and volume works on iPhones too);
   opened straight from a computer's folder, where browsers don't allow that, the browser's own audio player is used instead. */
(function () {
  const clamp = (v) => Math.max(0, Math.min(1, Number.isFinite(+v) ? +v : 1));

  class SoundBoard {
    constructor(settings, folder) {
      this.s = settings || {};
      this.muted = false; this.on = false;                         // on: the music is playing
      this.buffers = {}; this.els = {}; this.live = new Set(); this.primed = false;
      this.ctx = null; this.master = null; this.music = null;
      // iPhones silence web audio when the phone is on silent; 'playback' makes the invitation play like music or a video does
      this.playbackSession();
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { try { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); } catch (e) { this.ctx = null; } }
      const web = this.ctx && /^https?:$/.test(location.protocol);
      for (const [name, o] of Object.entries(this.s)) {
        if (!o || !o.file) continue;
        const url = folder + encodeURIComponent(o.file);
        const el = new Audio(); el.preload = 'auto'; el.src = url;      // always ready as a fallback
        el.addEventListener('ended', () => { if (name !== 'music' || !this.on) this.live.delete(name); });
        el.addEventListener('error', () => console.warn(`[sound] couldn't load sounds/${o.file} (check the file name in sounds/sound-settings.js)`));
        this.els[name] = el;
        if (web) fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
          .then((ab) => new Promise((ok, no) => this.ctx.decodeAudioData(ab, ok, no)))
          .then((buf) => { this.buffers[name] = buf; }).catch(() => {});
      }
    }

    playbackSession() { try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {} }

    // call during a tap: browsers only allow sound after the guest has touched the page
    unlock() {
      this.playbackSession();
      if (this.ctx) {
        if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
        if (!this.woken) {                                         // phones: a moment of silence played during the tap opens the audio for good
          this.woken = true;
          try { const b = this.ctx.createBuffer(1, 1, 22050), src = this.ctx.createBufferSource(); src.buffer = b; src.connect(this.ctx.destination); src.start(0); } catch (e) {}
        }
      }
      if (!this.primed) {                                          // iPhones: wake each sound once so it may play later by itself
        this.primed = true;
        for (const [name, el] of Object.entries(this.els)) {
          if (this.live.has(name) || this.buffers[name]) continue;
          el.muted = true;
          const p = el.play();
          const done = () => { el.muted = this.muted; if (!this.live.has(name)) { el.pause(); el.currentTime = 0; } };
          if (p && p.then) p.then(done, done); else done();
        }
      }
      return true;
    }
    nudge() { if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed' && !this.muted) this.ctx.resume().catch(() => {}); }   // 'interrupted' too, e.g. after a phone call

    // a one-off sound effect
    play(name) {
      const o = this.s[name];
      if (this.muted || !o || !o.file) return;
      const vol = clamp(o.volume);
      if (this.buffers[name] && this.ctx) {
        this.nudge();
        const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
        src.buffer = this.buffers[name]; g.gain.value = vol; src.connect(g); g.connect(this.master);
        src.start();
        return;
      }
      const el = this.els[name];
      if (!el) return;
      this.live.add(name);
      el.muted = false; el.volume = vol;
      try { el.currentTime = 0; } catch (e) {}
      const p = el.play(); if (p && p.catch) p.catch(() => this.live.delete(name));
    }

    // the music: starts `startAt` seconds into its file, and each repeat goes back to that same point
    musicLevel() {                                                 // its volume right now, and seconds left until it's full
      const o = this.s.music || {}, top = clamp(o.volume), r = this.ramp;
      if (!r) return { v: top, left: 0 };
      const k = Math.min(1, (performance.now() - r.t0) / 1000 / r.dur);
      return { v: r.from + (top - r.from) * k, left: (1 - k) * r.dur };
    }
    // the music rises in a straight line from its quiet starting volume to full, over `secs` seconds from now
    rise(secs) {
      const o = this.s.music || {}, top = clamp(o.volume);
      const from = Math.min(top, o.startVolume === undefined ? top : clamp(o.startVolume));
      this.ramp = { t0: performance.now(), dur: Math.max(.1, +secs || 0), from };
      this.applyLevel();
    }
    // bring it the rest of the way to full within `secs` (if the opening ran slower than expected)
    full(secs = 1.2) {
      if (!this.ramp) return;
      const { v, left } = this.musicLevel();
      if (left <= secs) return;
      this.ramp = { t0: performance.now(), dur: secs, from: v };
      this.applyLevel();
    }
    applyLevel(soften = 0) {                                       // soften: seconds to ease in from silence when it first starts
      const { v, left } = this.musicLevel(), top = clamp((this.s.music || {}).volume);
      if (this.music && this.ctx) {
        const g = this.music.g.gain, t = this.ctx.currentTime;
        g.cancelScheduledValues(t);
        if (soften) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + soften); }
        else g.setValueAtTime(v, t);
        if (left > soften) g.linearRampToValueAtTime(top, t + left);
        return;
      }
      const el = this.els.music;
      if (!el || !this.on || this.stepping) return;
      const t0 = performance.now();
      const step = () => {
        if (!this.on) { this.stepping = false; return; }
        const now = this.musicLevel(), ease = soften ? Math.min(1, (performance.now() - t0) / 1000 / soften) : 1;
        el.volume = Math.max(0, Math.min(1, now.v * ease));
        if (now.left > 0 || ease < 1) requestAnimationFrame(step); else this.stepping = false;
      };
      this.stepping = true; step();
    }
    start() {
      const o = this.s.music;
      if (this.on || this.muted || !o || !o.file) return;
      this.on = true;
      const vol = clamp(o.volume), fade = Math.max(0, +o.fadeIn || 0), loop = o.loop !== false, at = Math.max(0, +o.startAt || 0);
      const resume = this.resumeAt; this.resumeAt = null;            // where it was paused, if the guest muted it
      if (this.buffers.music && this.ctx) {
        this.nudge();
        const buf = this.buffers.music, src = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime;
        const from = at < buf.duration ? at : 0, pos = resume != null && resume < buf.duration ? resume : from;
        src.buffer = buf; src.loop = loop; src.loopStart = from; src.loopEnd = buf.duration;
        src.connect(g); g.connect(this.master); src.start(t, pos);
        src.onended = () => { if (this.music && this.music.src === src) { this.music = null; this.on = false; } };
        this.music = { src, g, t0: t, pos, from, len: buf.duration, loop };
        if (this.ramp) this.applyLevel(resume != null ? .15 : .4);
        else { g.gain.setValueAtTime(fade ? 0.0001 : vol, t); if (fade) g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0001), t + fade); }
        return;
      }
      const el = this.els.music;
      if (!el) { this.on = false; return; }
      this.live.add('music'); el.loop = false; el.muted = false;    // repeats are handled by hand so they go back to startAt, not 0
      const seek = () => { try { el.currentTime = at < (el.duration || Infinity) ? at : 0; } catch (e) {} };
      if (resume != null) { try { el.currentTime = resume; } catch (e) {} }
      else if (el.readyState >= 1) seek(); else el.addEventListener('loadedmetadata', seek, { once: true });
      if (!this.looper) { this.looper = true; el.addEventListener('ended', () => { if (this.on && loop) { seek(); el.play().catch(() => {}); } }); }
      el.volume = this.ramp ? 0 : (fade ? 0 : vol);
      const p = el.play(); if (p && p.catch) p.catch(() => { this.on = false; this.live.delete('music'); });
      if (this.ramp) { this.applyLevel(resume != null ? .15 : .4); return; }
      if (fade) { const t0 = performance.now(), step = () => { const k = Math.min(1, (performance.now() - t0) / (fade * 1000)); el.volume = vol * k; if (k < 1 && this.on) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    }
    stop() {
      if (!this.on) return;
      this.on = false;
      // remember where it got to, so turning the sound back on carries on from there instead of starting over
      if (this.music && this.ctx) {
        const { src, g, t0, pos, from, len, loop } = this.music, t = this.ctx.currentTime;
        let at = pos + (t - t0);
        if (at >= len) at = loop && len > from ? from + ((at - from) % (len - from)) : from;
        this.resumeAt = at;
        g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t); g.gain.exponentialRampToValueAtTime(0.0001, t + .12);
        try { src.stop(t + .15); } catch (e) {}
        this.music = null;
      }
      const el = this.els.music; if (el) { if (this.resumeAt == null) this.resumeAt = el.currentTime; el.pause(); this.live.delete('music'); }
    }

    mute(m) {
      this.muted = m;
      if (this.master && this.ctx) { const t = this.ctx.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setTargetAtTime(m ? 0 : 1, t, .08); }
      for (const el of Object.values(this.els)) el.muted = m;
    }
    // when the guest switches away from the page, and back
    sleep() { if (this.ctx) this.ctx.suspend().catch(() => {}); const el = this.els.music; if (el && this.on) el.pause(); }
    wake() { if (this.muted) return; this.playbackSession(); if (this.ctx) this.ctx.resume().catch(() => {}); const el = this.els.music; if (el && this.on && !this.music) el.play().catch(() => {}); }

    // the heart's sounds, named for the moments in the story
    glow() { this.play('heartGlow'); }
    pop() { this.play('heartBurst'); }
    hum() {}
  }

  window.SoundBoard = SoundBoard;
})();
