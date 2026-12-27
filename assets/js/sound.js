/* ==========================================================================
   HHTQD · Ôn tập — sound.js
   - Hiệu ứng âm thanh ngắn (gõ gỗ / marimba) khi làm bài.
   - Nhạc nền ambient rất nhỏ: vòng hợp âm ấm Cmaj7 – Am7 – Fmaj7 – G6,
     pad chậm + bass nhẹ + giai điệu marimba thưa, có echo mờ.
   Tất cả được tổng hợp trực tiếp bằng Web Audio API (không cần file mp3),
   với 2 bus âm lượng độc lập: hiệu ứng (sfx) và nhạc nền (music).
   Phơi ra: window.QuizSound = {
     play(name), setSfxEnabled(bool), setSfxVolume(0..1), setMusicEnabled(bool),
     setMusicVolume(0..1), isSfxEnabled(), isMusicEnabled(), getSfxVolume(),
     getMusicVolume(), unlock(), supported
   }
   ========================================================================== */
(() => {
  'use strict';

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;
  let sfxBus = null;
  let musicBus = null;

  let unlocked = false;
  let sfxEnabled = true;
  let musicEnabled = true;
  let sfxVolume = 0.8;
  let musicVolume = 0.16;

  const clamp01 = (v) => Math.min(1, Math.max(0, Number.isFinite(Number(v)) ? Number(v) : 0));

  // ---------------------------------------------------------------------------
  // Khởi tạo AudioContext + các bus
  // ---------------------------------------------------------------------------
  function ensureContext() {
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = 0.9;

        sfxBus = ctx.createGain();
        sfxBus.gain.value = sfxVolume;
        sfxBus.connect(master);

        musicBus = ctx.createGain();
        musicBus.gain.value = 0; // sẽ fade-in khi bật nhạc

        // Nén nhẹ để nhiều nốt vang cùng lúc không bị vỡ tiếng
        if (typeof ctx.createDynamicsCompressor === 'function') {
          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -18;
          comp.knee.value = 18;
          comp.ratio.value = 6;
          comp.attack.value = 0.004;
          comp.release.value = 0.2;
          master.connect(comp);
          comp.connect(ctx.destination);
        } else {
          master.connect(ctx.destination);
        }

        // Bus nhạc nền: đường khô + delay mờ tạo không gian nhẹ
        musicBus.connect(master);
        if (typeof ctx.createDelay === 'function') {
          const delay = ctx.createDelay(1.0);
          delay.delayTime.value = 0.42;
          const feedback = ctx.createGain();
          feedback.gain.value = 0.26;
          const wet = ctx.createGain();
          wet.gain.value = 0.22;
          const tone = ctx.createBiquadFilter();
          tone.type = 'lowpass';
          tone.frequency.value = 1600;
          musicBus.connect(tone);
          tone.connect(delay);
          delay.connect(feedback);
          feedback.connect(delay);
          delay.connect(wet);
          wet.connect(master);
        }
      } catch (err) {
        ctx = null; master = null; sfxBus = null; musicBus = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function fadeParam(param, target, timeConstant) {
    if (!ctx || !param) return;
    const now = ctx.currentTime;
    try {
      param.cancelScheduledValues(now);
      param.setTargetAtTime(target, now, Math.max(0.02, timeConstant));
    } catch (err) {
      param.value = target;
    }
  }

  // ---------------------------------------------------------------------------
  // Hiệu ứng âm thanh ngắn (bus sfx)
  // ---------------------------------------------------------------------------
  function tone(opt) {
    if (!sfxEnabled) return;
    const c = ensureContext();
    if (!c || !sfxBus) return;
    const {
      freq,
      start = 0,
      dur = 0.2,
      type = 'sine',
      gain = 0.08,
      endFreq = null,
      attack = 0.006,
    } = opt;
    const t0 = c.currentTime + Math.max(0, start);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
    osc.onended = () => {
      try { osc.disconnect(); g.disconnect(); } catch (err) { /* bỏ qua */ }
    };
  }

  // Nốt kiểu marimba/gõ gỗ: âm cơ bản + họa âm bậc 2, 4 tắt nhanh
  function pluck(freq, start, gain = 0.085, dur = 0.34) {
    tone({ freq, start, dur, gain, type: 'sine' });
    tone({ freq: freq * 2, start, dur: dur * 0.42, gain: gain * 0.22, type: 'triangle' });
    tone({ freq: freq * 4, start, dur: dur * 0.22, gain: gain * 0.08, type: 'sine' });
  }

  const sounds = {
    // Chọn / bỏ chọn đáp án: tiếng gõ rất khẽ
    select() {
      tone({ freq: 620, endFreq: 540, dur: 0.06, gain: 0.045, type: 'triangle' });
    },
    // Đánh dấu câu hỏi: tiếng "ting" hai nốt trong trẻo
    bookmark() {
      tone({ freq: 1046.5, dur: 0.22, gain: 0.052, type: 'sine' });
      tone({ freq: 1568, start: 0.055, dur: 0.3, gain: 0.042, type: 'sine' });
    },
    // Trả lời đúng: ba nốt đi lên C5 – E5 – G5 (marimba)
    correct() {
      pluck(523.25, 0, 0.085, 0.3);
      pluck(659.25, 0.075, 0.085, 0.3);
      pluck(783.99, 0.15, 0.095, 0.46);
      tone({ freq: 1046.5, start: 0.24, dur: 0.32, gain: 0.02, type: 'sine' });
    },
    // Trả lời sai: hai nốt trầm nhẹ đi xuống, không chói
    wrong() {
      tone({ freq: 349.23, dur: 0.2, gain: 0.06, type: 'triangle' });
      tone({ freq: 277.18, start: 0.11, dur: 0.28, gain: 0.06, type: 'triangle' });
      tone({ freq: 138.59, start: 0.11, dur: 0.28, gain: 0.038, type: 'sine' });
    },
    // Đếm ngược 10 giây cuối
    tick() {
      tone({ freq: 880, dur: 0.035, gain: 0.03, type: 'triangle' });
    },
    tickUrgent() {
      tone({ freq: 1046.5, dur: 0.045, gain: 0.045, type: 'triangle' });
    },
    // Hoàn thành bài luyện tập (mức khá): G4 → C5 ấm
    complete() {
      pluck(392, 0, 0.075, 0.32);
      pluck(523.25, 0.13, 0.09, 0.55);
      tone({ freq: 659.25, start: 0.13, dur: 0.5, gain: 0.024, type: 'sine' });
    },
    // Đạt yêu cầu / điểm cao: hợp âm rải C5 – E5 – G5 – C6
    pass() {
      pluck(523.25, 0, 0.085, 0.32);
      pluck(659.25, 0.11, 0.085, 0.32);
      pluck(783.99, 0.22, 0.085, 0.34);
      pluck(1046.5, 0.33, 0.1, 0.75);
      tone({ freq: 659.25, start: 0.33, dur: 0.75, gain: 0.034, type: 'sine' });
      tone({ freq: 783.99, start: 0.33, dur: 0.75, gain: 0.03, type: 'sine' });
      tone({ freq: 1568, start: 0.55, dur: 0.5, gain: 0.016, type: 'sine' });
    },
    // Chưa đạt ngưỡng thi: ba nốt đi xuống nhẹ nhàng, động viên
    fail() {
      pluck(392, 0, 0.075, 0.32);
      pluck(329.63, 0.15, 0.075, 0.34);
      pluck(261.63, 0.3, 0.085, 0.6);
      tone({ freq: 130.81, start: 0.3, dur: 0.6, gain: 0.032, type: 'sine' });
    },
  };

  // ---------------------------------------------------------------------------
  // Nhạc nền: vòng hợp âm ấm, chậm, không lời
  // ---------------------------------------------------------------------------
  const BPM = 72;
  const BEAT = 60 / BPM;
  const CHORD_BEATS = 8;
  const MUSIC_CHORDS = [
    {
      // Cmaj7
      pad: [130.81, 196.0, 246.94, 329.63],
      bass: 65.41,
      melody: [[0.5, 659.25], [2.5, 783.99], [4.5, 523.25], [6.5, 587.33]],
    },
    {
      // Am7
      pad: [110.0, 164.81, 196.0, 261.63],
      bass: 55.0,
      melody: [[0.5, 523.25], [2.5, 659.25], [4.5, 440.0], [6.5, 392.0]],
    },
    {
      // Fmaj7
      pad: [174.61, 220.0, 261.63, 329.63],
      bass: 87.31,
      melody: [[0.5, 440.0], [2.5, 523.25], [4.5, 659.25], [6.5, 523.25]],
    },
    {
      // G6
      pad: [196.0, 246.94, 293.66, 329.63],
      bass: 98.0,
      melody: [[0.5, 493.88], [2.5, 587.33], [4.5, 392.0], [6.5, 587.33]],
    },
  ];

  let musicTimer = null;
  let musicNextTime = 0;
  let musicChordIndex = 0;

  function musicPad(freq, t0, dur, gain) {
    const c = ctx;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 1.5);
    env.gain.setValueAtTime(gain, t0 + Math.max(1.5, dur - 2.0));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    env.connect(musicBus);
    const layers = [
      { type: 'sine', detune: 3, gain: 1 },
      { type: 'triangle', detune: -4, gain: 0.42 },
    ];
    layers.forEach((layer) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = layer.type;
      osc.frequency.setValueAtTime(freq, t0);
      if (osc.detune) osc.detune.setValueAtTime(layer.detune, t0);
      g.gain.value = layer.gain;
      osc.connect(g);
      g.connect(env);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
      osc.onended = () => {
        try { osc.disconnect(); g.disconnect(); } catch (err) { /* bỏ qua */ }
      };
    });
    setTimeout(() => {
      try { env.disconnect(); } catch (err) { /* bỏ qua */ }
    }, Math.max(0, (t0 + dur + 0.2 - c.currentTime) * 1000));
  }

  function musicBass(freq, t0, dur, gain) {
    const c = ctx;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.6);
    g.gain.setValueAtTime(gain, t0 + Math.max(0.6, dur - 1.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(musicBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    osc.onended = () => {
      try { osc.disconnect(); g.disconnect(); } catch (err) { /* bỏ qua */ }
    };
  }

  function musicPluck(freq, t0, gain = 0.032, dur = 1.35) {
    const c = ctx;
    const notes = [
      { f: freq, type: 'sine', g: gain, d: dur },
      { f: freq * 2, type: 'triangle', g: gain * 0.16, d: dur * 0.45 },
    ];
    notes.forEach((n) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.f, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, n.g), t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.d);
      osc.connect(g);
      g.connect(musicBus);
      osc.start(t0);
      osc.stop(t0 + n.d + 0.05);
      osc.onended = () => {
        try { osc.disconnect(); g.disconnect(); } catch (err) { /* bỏ qua */ }
      };
    });
  }

  function scheduleChord(index, t0) {
    const chord = MUSIC_CHORDS[index % MUSIC_CHORDS.length];
    const chordDur = CHORD_BEATS * BEAT;
    chord.pad.forEach((f) => musicPad(f, t0, chordDur + 2.0, 0.021));
    musicBass(chord.bass, t0, chordDur + 1.2, 0.03);
    chord.melody.forEach(([beat, f]) => musicPluck(f, t0 + beat * BEAT, 0.032, 1.35));
  }

  function musicTick() {
    if (!ctx || !musicBus || !musicEnabled || !unlocked || document.hidden) return;
    const now = ctx.currentTime;
    if (musicNextTime < now - 0.15) musicNextTime = now + 0.08;
    let guard = 0;
    while (musicNextTime < now + 1.4 && guard < 4) {
      scheduleChord(musicChordIndex, musicNextTime);
      musicChordIndex = (musicChordIndex + 1) % MUSIC_CHORDS.length;
      musicNextTime += CHORD_BEATS * BEAT;
      guard += 1;
    }
  }

  function startMusic() {
    if (!musicEnabled || !unlocked) return;
    const c = ensureContext();
    if (!c || !musicBus) return;
    if (musicTimer) return;
    musicNextTime = c.currentTime + 0.08;
    musicChordIndex = 0;
    fadeParam(musicBus.gain, musicVolume, 0.18); // fade-in nhẹ ~0.5 giây
    musicTick();
    musicTimer = setInterval(musicTick, 500);
  }

  function stopMusic(quick = false) {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    if (ctx && musicBus) fadeParam(musicBus.gain, 0, quick ? 0.04 : 0.12);
  }

  // Tạm dừng khi chuyển tab, tự phát lại khi quay lại
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
        if (ctx && musicBus) fadeParam(musicBus.gain, 0, 0.05);
      } else if (musicEnabled && unlocked && ctx) {
        startMusic();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // API công khai
  // ---------------------------------------------------------------------------
  function play(name) {
    if (!sfxEnabled) return;
    const fn = sounds[name];
    if (!fn) return;
    try {
      fn();
    } catch (err) {
      // Thiết bị/trình duyệt không cho phát âm thanh → bỏ qua, không làm gián đoạn quiz
    }
  }

  function setSfxEnabled(next) {
    sfxEnabled = !!next;
    if (sfxEnabled && unlocked) ensureContext();
  }

  function setSfxVolume(v) {
    sfxVolume = clamp01(v);
    if (ctx && sfxBus) fadeParam(sfxBus.gain, sfxVolume, 0.04);
  }

  function setMusicEnabled(next) {
    next = !!next;
    if (musicEnabled === next) {
      if (next && unlocked) startMusic();
      return;
    }
    musicEnabled = next;
    if (musicEnabled) {
      if (unlocked) {
        ensureContext();
        startMusic();
      }
    } else {
      stopMusic();
    }
  }

  function setMusicVolume(v) {
    musicVolume = clamp01(v);
    if (ctx && musicBus && musicEnabled && unlocked && !document.hidden) {
      fadeParam(musicBus.gain, musicVolume, 0.06);
    }
  }

  function isSfxEnabled() { return sfxEnabled; }
  function isMusicEnabled() { return musicEnabled; }

  // Trình duyệt chỉ cho phép phát âm thanh sau tương tác đầu tiên của người dùng
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (!sfxEnabled && !musicEnabled) return;
    ensureContext();
    if (musicEnabled) startMusic();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  window.QuizSound = {
    play,
    setSfxEnabled,
    setSfxVolume,
    setMusicEnabled,
    setMusicVolume,
    isSfxEnabled,
    isMusicEnabled,
    getSfxVolume: () => sfxVolume,
    getMusicVolume: () => musicVolume,
    // tương thích ngược với tên cũ
    setEnabled: setSfxEnabled,
    isEnabled: isSfxEnabled,
    unlock,
    supported: !!AudioCtx,
  };
})();
