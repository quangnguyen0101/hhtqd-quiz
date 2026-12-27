/* ==========================================================================
   HHTQD · Ôn tập — sound.js
   Hiệu ứng âm thanh tổng hợp trực tiếp bằng Web Audio API (không cần file mp3).
   Phong cách: gõ gỗ / marimba ấm, âm lượng nhỏ, không gây chói tai.
   Phơi ra: window.QuizSound = { play(name), setEnabled(bool), isEnabled(), supported }
   ========================================================================== */
(() => {
  'use strict';

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;
  let enabled = true;
  let unlocked = false;

  function ensureContext() {
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = 0.9;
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
      } catch (err) {
        ctx = null;
        master = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Một nốt đơn với đường bao ADSR đơn giản (attack nhanh, tắt dần theo hàm mũ)
  function tone(opt) {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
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
    g.connect(master);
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
    // Chọn / bỏ chọn đáp án trong đề thi hoặc câu nhiều đáp án: tiếng gõ rất khẽ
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
    // Hoàn thành bài luyện tập (mức khá): hai nốt ấm G4 → C5 kèm họa âm
    complete() {
      pluck(392, 0, 0.075, 0.32);
      pluck(523.25, 0.13, 0.09, 0.55);
      tone({ freq: 659.25, start: 0.13, dur: 0.5, gain: 0.024, type: 'sine' });
    },
    // Đạt yêu cầu / điểm cao: hợp âm rải C5 – E5 – G5 – C6 rồi giữ hợp âm ấm
    pass() {
      pluck(523.25, 0, 0.085, 0.32);
      pluck(659.25, 0.11, 0.085, 0.32);
      pluck(783.99, 0.22, 0.085, 0.34);
      pluck(1046.5, 0.33, 0.1, 0.75);
      tone({ freq: 659.25, start: 0.33, dur: 0.75, gain: 0.034, type: 'sine' });
      tone({ freq: 783.99, start: 0.33, dur: 0.75, gain: 0.03, type: 'sine' });
      tone({ freq: 1568, start: 0.55, dur: 0.5, gain: 0.016, type: 'sine' });
    },
    // Chưa đạt ngưỡng thi: ba nốt đi xuống nhẹ nhàng, mang tính động viên
    fail() {
      pluck(392, 0, 0.075, 0.32);
      pluck(329.63, 0.15, 0.075, 0.34);
      pluck(261.63, 0.3, 0.085, 0.6);
      tone({ freq: 130.81, start: 0.3, dur: 0.6, gain: 0.032, type: 'sine' });
    },
  };

  function play(name) {
    if (!enabled) return;
    const fn = sounds[name];
    if (!fn) return;
    try {
      fn();
    } catch (err) {
      // Thiết bị/trình duyệt không cho phát âm thanh → bỏ qua, không làm gián đoạn quiz
    }
  }

  function setEnabled(next) {
    enabled = !!next;
    // Chỉ tạo AudioContext sau tương tác đầu tiên để tránh cảnh báo autoplay của trình duyệt
    if (enabled && unlocked) ensureContext();
  }

  function isEnabled() {
    return enabled;
  }

  // Trình duyệt chỉ cho phép phát âm thanh sau tương tác đầu tiên của người dùng
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (enabled) ensureContext();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  window.QuizSound = {
    play,
    setEnabled,
    isEnabled,
    unlock,
    supported: !!AudioCtx,
  };
})();
