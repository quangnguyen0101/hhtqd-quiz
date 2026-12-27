/* ==========================================================================
   HHTQD · Ôn tập — app.js
   Ứng dụng tĩnh, không phụ thuộc thư viện ngoài. Dữ liệu nằm trong assets/data/.
   ========================================================================== */
(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Hằng số & tiện ích
  // ---------------------------------------------------------------------------
  const STORE_KEY = 'hhtqd:store:v1';
  const SESSION_KEY = 'hhtqd:session:v1';
  const RESULT_KEY = 'hhtqd:result:v1';
  const PASS_DEFAULT = 70;
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];
  const DIFF_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };
  const MODE_LABELS = { practice: 'Luyện tập', exam: 'Thi thử' };
  const ROUTES = ['home', 'practice', 'exam', 'quiz', 'result', 'handbook', 'progress'];
  const SOURCE_LABELS = {
    all: 'Tất cả câu hỏi',
    unmastered: 'Câu chưa nắm',
    wrong: 'Câu sai gần nhất',
    bookmarked: 'Câu đã đánh dấu',
  };
  const ICONS = {
    check: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.6Z"/></svg>',
    starFill: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.6Z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>',
  };

  // ---------------------------------------------------------------------------
  // Bộ nhớ dữ liệu & trạng thái
  // ---------------------------------------------------------------------------
  const DATA = {
    chapters: [],
    available: [],
    questions: [],
    byId: new Map(),
    byChapter: new Map(),
    handbook: new Map(),
    blueprint: null,
    blueprintItems: new Map(),
    totalQuestions: 0,
  };

  let session = loadJson(sessionStorage, SESSION_KEY);
  if (!session || !Array.isArray(session.qids)) session = null;
  let lastResult = loadJson(sessionStorage, RESULT_KEY);
  if (!lastResult || !Array.isArray(lastResult.items)) lastResult = null;

  let setupStates = { practice: null, exam: null };
  let currentRoute = null;
  let renderedRoute = null;
  let enterTimer = null;
  let timerId = null;
  let toastTimer = null;
  let handbookTab = null;
  let handbookQuery = '';
  let resultFilter = 'all';
  let paletteOpen = false;
  let modalResolve = null;

  // ---------------------------------------------------------------------------
  // Lưu trữ cục bộ
  // ---------------------------------------------------------------------------
  const DEFAULT_SETTINGS = {
    theme: 'auto',
    sound: true,
    music: true,
    sfxVolume: 0.8,
    musicVolume: 0.16,
  };

  function clampVolume(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback;
  }

  function normalizeSettings(raw) {
    const merged = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
    return {
      theme: merged.theme === 'light' || merged.theme === 'dark' ? merged.theme : 'auto',
      sound: merged.sound !== false,
      music: merged.music !== false,
      sfxVolume: clampVolume(merged.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      musicVolume: clampVolume(merged.musicVolume, DEFAULT_SETTINGS.musicVolume),
    };
  }

  function defaultStore() {
    return { progress: {}, bookmarks: {}, attempts: [], settings: { ...DEFAULT_SETTINGS } };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultStore();
      const parsed = JSON.parse(raw);
      return {
        ...defaultStore(),
        ...parsed,
        progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
        bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
        attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
        settings: normalizeSettings(parsed.settings),
      };
    } catch (err) {
      return defaultStore();
    }
  }

  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (err) { /* bỏ qua */ }
  }

  let store = loadStore();

  function loadJson(storage, key) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function saveSession() {
    try {
      if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (err) { /* bỏ qua */ }
  }

  function saveResult() {
    try {
      if (lastResult) sessionStorage.setItem(RESULT_KEY, JSON.stringify(lastResult));
      else sessionStorage.removeItem(RESULT_KEY);
    } catch (err) { /* bỏ qua */ }
  }

  // ---------------------------------------------------------------------------
  // Tiện ích chung
  // ---------------------------------------------------------------------------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function pct(part, whole) {
    return whole ? Math.round((part / whole) * 100) : 0;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatClock(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0 ? `${h}:${pad2(m)}:${pad2(sec)}` : `${pad2(m)}:${pad2(sec)}`;
  }

  function formatCountdown(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
  }

  function formatDuration(totalSec) {
    if (totalSec == null) return '—';
    if (totalSec < 60) return `${totalSec} giây`;
    return formatClock(totalSec);
  }

  function formatDateTime(iso) {
    try {
      return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
      }).format(new Date(iso));
    } catch (err) {
      return String(iso);
    }
  }

  function normalizeText(str) {
    return String(str).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }

  function chapterById(id) {
    return DATA.chapters.find((c) => c.id === id);
  }

  function chapterName(id) {
    const ch = chapterById(id);
    return ch ? `Chương ${ch.number}` : `Chương ${id}`;
  }

  function chapterFullName(id) {
    const ch = chapterById(id);
    return ch ? `Chương ${ch.number} — ${ch.title}` : `Chương ${id}`;
  }

  function assessedBlueprintItems() {
    return Array.from(DATA.blueprintItems.values()).filter((it) => it.assessed !== false && (it.count || 0) > 0);
  }

  function isFinalAttempt(a) {
    return !!(a && (a.final || (a.mode === 'exam' && a.total === DATA.blueprint?.totalQuestions && a.threshold === DATA.blueprint?.passThreshold && (a.chapters || []).length >= 6)));
  }

  function modeLabelFor(a) {
    if (!a) return '';
    if (a.final) return 'Thi cuối kỳ';
    return MODE_LABELS[a.mode] || a.mode;
  }

  function correctIndices(q) {
    return (q.type === 'multi' ? q.answer.slice() : [q.answer]).sort((a, b) => a - b);
  }

  function isCorrectSelection(q, selected) {
    const correct = correctIndices(q);
    const chosen = Array.from(new Set(selected)).sort((a, b) => a - b);
    return correct.length === chosen.length && correct.every((v, i) => v === chosen[i]);
  }

  function formatCorrectAnswer(q) {
    return correctIndices(q).map((i) => `${LETTERS[i]}. ${q.options[i]}`).join(' · ');
  }

  function lettersOf(indices) {
    return indices.length ? indices.map((i) => LETTERS[i]).join(', ') : '—';
  }

  // ---------------------------------------------------------------------------
  // Theme
  // ---------------------------------------------------------------------------
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function resolveTheme() {
    const pref = store.settings.theme || 'auto';
    if (pref === 'dark') return 'dark';
    if (pref === 'light') return 'light';
    return darkQuery.matches ? 'dark' : 'light';
  }

  function applyTheme() {
    const theme = resolveTheme();
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1522' : '#f3eee3');
  }

  function toggleTheme() {
    store.settings.theme = resolveTheme() === 'dark' ? 'light' : 'dark';
    saveStore();
    applyTheme();
  }

  // ---------------------------------------------------------------------------
  // Âm thanh (tổng hợp bằng Web Audio API trong assets/js/sound.js)
  // ---------------------------------------------------------------------------
  function isSoundOn() {
    return store.settings.sound !== false;
  }

  function isMusicOn() {
    return store.settings.music !== false;
  }

  function sfxVolumeValue() {
    return clampVolume(store.settings.sfxVolume, DEFAULT_SETTINGS.sfxVolume);
  }

  function musicVolumeValue() {
    return clampVolume(store.settings.musicVolume, DEFAULT_SETTINGS.musicVolume);
  }

  function pushAudioToEngine() {
    const qs = window.QuizSound;
    if (!qs) return;
    if (typeof qs.setSfxEnabled === 'function') qs.setSfxEnabled(isSoundOn());
    else if (typeof qs.setEnabled === 'function') qs.setEnabled(isSoundOn());
    if (typeof qs.setSfxVolume === 'function') qs.setSfxVolume(sfxVolumeValue());
    if (typeof qs.setMusicEnabled === 'function') qs.setMusicEnabled(isMusicOn());
    if (typeof qs.setMusicVolume === 'function') qs.setMusicVolume(musicVolumeValue());
  }

  function updateAudioUi() {
    const sfxOn = isSoundOn();
    const musicOn = isMusicOn();
    const sfxPct = Math.round(sfxVolumeValue() * 100);
    const musicPct = Math.round(musicVolumeValue() * 100);

    const soundBtn = $('#sound-toggle');
    if (soundBtn) {
      soundBtn.classList.toggle('is-off', !sfxOn);
      soundBtn.setAttribute('aria-pressed', sfxOn ? 'true' : 'false');
      soundBtn.setAttribute('aria-label', sfxOn ? 'Tắt âm thanh' : 'Bật âm thanh');
      soundBtn.title = sfxOn ? 'Tắt âm thanh (S)' : 'Bật âm thanh (S)';
    }

    const musicBtn = $('#music-toggle');
    if (musicBtn) {
      musicBtn.classList.toggle('is-off', !musicOn);
      musicBtn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
      musicBtn.setAttribute('aria-label', musicOn ? 'Tắt nhạc nền' : 'Bật nhạc nền');
      musicBtn.title = musicOn ? 'Tắt nhạc nền (N)' : 'Bật nhạc nền (N)';
    }

    const sfxRange = $('#sfx-volume');
    if (sfxRange) sfxRange.value = String(sfxPct);
    const musicRange = $('#music-volume');
    if (musicRange) musicRange.value = String(musicPct);
    const sfxLabel = $('#sfx-volume-label');
    if (sfxLabel) sfxLabel.textContent = `Hiệu ứng · ${sfxPct}%`;
    const musicLabel = $('#music-volume-label');
    if (musicLabel) musicLabel.textContent = `Nhạc nền · ${musicPct}%`;
    const sfxState = $('#sfx-state');
    if (sfxState) {
      sfxState.textContent = sfxOn ? 'Đang bật' : 'Đang tắt';
      sfxState.classList.toggle('is-off', !sfxOn);
    }
    const musicState = $('#music-state');
    if (musicState) {
      musicState.textContent = musicOn ? 'Đang bật' : 'Đang tắt';
      musicState.classList.toggle('is-off', !musicOn);
    }
    $('#sfx-control')?.classList.toggle('is-off', !sfxOn);
    $('#music-control')?.classList.toggle('is-off', !musicOn);
  }

  function applyAudioSettings() {
    pushAudioToEngine();
    updateAudioUi();
  }

  function playSound(name) {
    if (!isSoundOn() || !window.QuizSound) return;
    window.QuizSound.play(name);
  }

  function toggleSound() {
    const next = !isSoundOn();
    store.settings.sound = next;
    saveStore();
    applyAudioSettings();
    if (next) playSound('bookmark');
    showToast(next ? 'Đã bật âm thanh' : 'Đã tắt âm thanh');
  }

  function toggleMusic() {
    const next = !isMusicOn();
    store.settings.music = next;
    saveStore();
    applyAudioSettings();
    showToast(next ? 'Đã bật nhạc nền' : 'Đã tắt nhạc nền');
  }

  let lastVolumePreview = 0;
  function setChannelVolume(kind, value, preview = false) {
    const fallback = kind === 'sfx' ? DEFAULT_SETTINGS.sfxVolume : DEFAULT_SETTINGS.musicVolume;
    const next = clampVolume(value, fallback);
    if (kind === 'sfx') {
      store.settings.sfxVolume = next;
      if (window.QuizSound && typeof window.QuizSound.setSfxVolume === 'function') window.QuizSound.setSfxVolume(next);
      if (preview && isSoundOn()) {
        const now = Date.now();
        if (now - lastVolumePreview > 110) {
          lastVolumePreview = now;
          playSound('select');
        }
      }
    } else {
      store.settings.musicVolume = next;
      if (window.QuizSound && typeof window.QuizSound.setMusicVolume === 'function') window.QuizSound.setMusicVolume(next);
    }
    saveStore();
    updateAudioUi();
  }

  function setAudioPanel(open) {
    const panel = $('#audio-panel');
    const btn = $('#audio-settings-toggle');
    if (!panel || !btn) return;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.classList.toggle('is-active', open);
    if (open) updateAudioUi();
  }

  function closeAudioPanel() {
    const panel = $('#audio-panel');
    if (panel && !panel.hidden) setAudioPanel(false);
  }

  darkQuery.addEventListener('change', () => {
    if ((store.settings.theme || 'auto') === 'auto') applyTheme();
  });

  // ---------------------------------------------------------------------------
  // Tải dữ liệu
  // ---------------------------------------------------------------------------
  async function fetchJson(url) {
    let res;
    // Thêm tem thời gian + no-store để trình duyệt/CDN không trả bản JSON cũ sau khi cập nhật dữ liệu.
    const bust = `${url}${url.includes('?') ? '&' : '?'}_=${Date.now()}`;
    try {
      res = await fetch(bust, { cache: 'no-store' });
    } catch (err) {
      throw new Error(`Không đọc được ${url} (${err.message})`);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} khi tải ${url}`);
    return res.json();
  }

  async function loadData() {
    const [manifest, blueprint] = await Promise.all([
      fetchJson('assets/data/chapters.json'),
      fetchJson('assets/data/blueprint.json'),
    ]);
    if (!manifest || !Array.isArray(manifest.chapters)) throw new Error('chapters.json không đúng định dạng.');
    if (!blueprint || !Array.isArray(blueprint.groups)) throw new Error('blueprint.json không đúng định dạng.');
    DATA.chapters = manifest.chapters;
    DATA.available = DATA.chapters.filter((c) => c.status === 'available');
    DATA.blueprint = blueprint;
    DATA.blueprintItems = new Map();
    for (const group of blueprint.groups) {
      for (const item of group.items || []) DATA.blueprintItems.set(item.code, { ...item, groupCode: group.code, groupShort: group.short, groupTitle: group.title });
    }

    await Promise.all(DATA.available.map(async (ch) => {
      const [qFile, hFile] = await Promise.all([
        fetchJson(ch.questionsFile),
        fetchJson(ch.handbookFile),
      ]);
      const questions = (qFile.questions || []).map((q) => ({ ...q, chapter: ch.id }));
      ch.questionCount = questions.length;
      DATA.byChapter.set(ch.id, questions);
      for (const q of questions) DATA.byId.set(q.id, q);
      DATA.handbook.set(ch.id, hFile);
    }));

    for (const ch of DATA.chapters) {
      if (ch.status !== 'available') ch.questionCount = 0;
    }
    DATA.questions = Array.from(DATA.byId.values());
    DATA.totalQuestions = DATA.questions.length;
  }

  // ---------------------------------------------------------------------------
  // Bộ câu hỏi & tiến độ
  // ---------------------------------------------------------------------------
  function progressOf(qid) {
    return store.progress[qid] || null;
  }

  function isMastered(qid) {
    const p = progressOf(qid);
    return !!p && p.last === 'correct';
  }

  function isBookmarked(qid) {
    return !!store.bookmarks[qid];
  }

  function chapterStats(chapterId) {
    const list = DATA.byChapter.get(chapterId) || [];
    const mastered = list.filter((q) => isMastered(q.id)).length;
    return { total: list.length, mastered, pct: pct(mastered, list.length) };
  }

  function overallStats() {
    let mastered = 0;
    let answered = 0;
    let seen = 0;
    let correct = 0;
    let wrong = 0;
    for (const q of DATA.questions) {
      const p = progressOf(q.id);
      if (!p) continue;
      answered += 1;
      seen += p.seen || 0;
      correct += p.correct || 0;
      wrong += p.wrong || 0;
      if (p.last === 'correct') mastered += 1;
    }
    return {
      total: DATA.totalQuestions,
      answered,
      mastered,
      seen,
      correct,
      wrong,
      accuracy: seen ? Math.round((correct / seen) * 100) : null,
      bookmarks: DATA.questions.filter((q) => isBookmarked(q.id)).length,
      wrongLast: DATA.questions.filter((q) => progressOf(q.id)?.last === 'wrong').length,
      attempts: store.attempts.length,
    };
  }

  function recordAnswer(qid, correct) {
    const prev = progressOf(qid) || { seen: 0, correct: 0, wrong: 0, last: null, lastAt: null };
    prev.seen += 1;
    if (correct) prev.correct += 1;
    else prev.wrong += 1;
    prev.last = correct ? 'correct' : 'wrong';
    prev.lastAt = new Date().toISOString();
    store.progress[qid] = prev;
    saveStore();
  }

  function sourceMatch(q, source) {
    const p = progressOf(q.id);
    switch (source) {
      case 'unmastered': return !p || p.last !== 'correct';
      case 'wrong': return !!p && p.last === 'wrong';
      case 'bookmarked': return isBookmarked(q.id);
      default: return true;
    }
  }

  // ---------------------------------------------------------------------------
  // Điều hướng
  // ---------------------------------------------------------------------------
  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, '').split('?')[0] || 'home';
    return ROUTES.includes(raw) ? raw : 'home';
  }

  function navigate(route) {
    const target = `#/${route}`;
    if (location.hash === target) handleRoute();
    else location.hash = target;
  }

  function handleRoute() {
    closeAudioPanel();
    const route = parseRoute();
    if (route === 'quiz' && !session) { location.replace('#/home'); return; }
    if (route === 'result' && !lastResult) { location.replace('#/home'); return; }
    if (route !== 'quiz') stopTimer();

    currentRoute = route;
    if (route !== 'quiz') {
      paletteOpen = false;
      document.body.classList.remove('palette-open');
    }
    document.body.dataset.route = route;
    const routeChanged = renderedRoute !== route;
    renderedRoute = route;
    $$('.view').forEach((v) => {
      v.hidden = true;
      v.classList.remove('is-active', 'is-entering');
    });
    const view = document.getElementById(`view-${route}`);
    if (view) {
      view.hidden = false;
      view.classList.add('is-active');
      if (routeChanged) {
        view.classList.add('is-entering');
        clearTimeout(enterTimer);
        enterTimer = setTimeout(() => view.classList.remove('is-entering'), 420);
      }
    }

    $$('.main-nav a').forEach((a) => {
      const nav = a.dataset.nav;
      const active = nav === route
        || (route === 'quiz' && session && nav === session.mode)
        || (route === 'result' && lastResult && nav === lastResult.mode);
      a.classList.toggle('is-active', !!active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    switch (route) {
      case 'home': renderHome(); break;
      case 'practice': renderSetup('practice'); break;
      case 'exam': renderSetup('exam'); break;
      case 'quiz': renderQuiz(); break;
      case 'result': renderResult(); break;
      case 'handbook': renderHandbook(); break;
      case 'progress': renderProgress(); break;
      default: renderHome();
    }
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (err) { window.scrollTo(0, 0); }
  }

  // ---------------------------------------------------------------------------
  // Modal & toast
  // ---------------------------------------------------------------------------
  function confirmDialog({ title, body, confirmLabel = 'Đồng ý', cancelLabel = 'Hủy', danger = false }) {
    return new Promise((resolve) => {
      const dlg = $('#modal');
      if (!dlg || typeof dlg.showModal !== 'function') {
        resolve(window.confirm(`${title}\n\n${body}`));
        return;
      }
      $('#modal-title').textContent = title;
      $('#modal-body').textContent = body;
      const okBtn = $('#modal-confirm');
      const cancelBtn = $('#modal-cancel');
      okBtn.textContent = confirmLabel;
      cancelBtn.textContent = cancelLabel;
      okBtn.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
      cancelBtn.className = 'btn btn-ghost';
      modalResolve = resolve;
      dlg.returnValue = '';
      dlg.showModal();
    });
  }

  function bindModal() {
    const dlg = $('#modal');
    if (!dlg) return;
    $('#modal-confirm').addEventListener('click', () => dlg.close('confirm'));
    $('#modal-cancel').addEventListener('click', () => dlg.close('cancel'));
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close('cancel');
    });
    dlg.addEventListener('close', () => {
      const resolver = modalResolve;
      modalResolve = null;
      if (resolver) resolver(dlg.returnValue === 'confirm');
    });
  }

  function showToast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  // ---------------------------------------------------------------------------
  // Banner phiên làm dở
  // ---------------------------------------------------------------------------
  function resumeBannerHtml() {
    if (!session) return '';
    const total = session.qids.length;
    const answered = session.qids.filter((id) => (session.entries[id]?.selected?.length || 0) > 0).length;
    const isExam = session.mode === 'exam';
    return `
      <div class="resume-banner">
        <p>Bạn có bài ${isExam ? 'thi thử' : 'luyện tập'} đang làm dở — đã trả lời ${answered}/${total} câu.</p>
        <div class="resume-actions">
          <button type="button" class="btn btn-primary btn-sm" data-action="resume-session">Tiếp tục làm bài</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="discard-session">Bỏ bài này</button>
        </div>
      </div>`;
  }

  async function handleBannerAction(action) {
    if (action === 'resume-session') {
      navigate('quiz');
      return true;
    }
    if (action === 'discard-session') {
      const ok = await confirmDialog({
        title: 'Bỏ bài đang làm dở?',
        body: 'Tiến độ của bài làm hiện tại sẽ bị xóa và không thể khôi phục.',
        confirmLabel: 'Bỏ bài',
        cancelLabel: 'Làm tiếp',
        danger: true,
      });
      if (ok) {
        stopTimer();
        session = null;
        saveSession();
        showToast('Đã bỏ bài đang làm dở.');
        handleRoute();
      }
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Trang chủ
  // ---------------------------------------------------------------------------
  function renderChapterCard(ch) {
    if (ch.status === 'available') {
      const stats = chapterStats(ch.id);
      return `
        <article class="chapter-card">
          <div class="chapter-card-top">
            <div>
              <div class="chapter-num">${pad2(Number(ch.number) || ch.id)}</div>
              <p class="chapter-kicker">Chương ${esc(ch.number)} · ${ch.questionCount} câu hỏi</p>
            </div>
            <span class="badge badge-available">Đã mở</span>
          </div>
          <h3 class="chapter-title">${esc(ch.title)}</h3>
          <p class="chapter-desc">${esc(ch.description)}</p>
          <div class="chapter-progress">
            <div class="bar"><span style="width:${stats.pct}%"></span></div>
            <div class="chapter-progress-meta"><span>Đã nắm ${stats.mastered}/${stats.total} câu</span><span>${stats.pct}%</span></div>
          </div>
          <div class="chapter-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="practice-chapter" data-chapter="${ch.id}">Luyện chương này</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="exam-chapter" data-chapter="${ch.id}">Thi thử</button>
          </div>
        </article>`;
    }
    return `
      <article class="chapter-card is-planned">
        <div class="chapter-card-top">
          <div>
            <div class="chapter-num">${pad2(Number(ch.number) || ch.id)}</div>
            <p class="chapter-kicker">Chương ${esc(ch.number)} · Sắp biên soạn</p>
          </div>
          <span class="badge badge-planned">Đang biên soạn</span>
        </div>
        <h3 class="chapter-title">${esc(ch.title)}</h3>
        <p class="chapter-desc">${esc(ch.description)}</p>
        <div class="chapter-actions">
          <a class="btn btn-ghost btn-sm" href="${esc(ch.pdf)}" target="_blank" rel="noopener">Đọc PDF gốc ↗</a>
        </div>
      </article>`;
  }

  function blueprintMatrixHtml() {
    if (!DATA.blueprint) return '';
    return `<div class="blueprint-grid">${DATA.blueprint.groups.map((group) => {
      const rows = (group.items || []).map((item) => {
        const bank = DATA.questions.filter((q) => q.lo === item.code).length;
        const assessed = item.assessed !== false && (item.count || 0) > 0;
        return `<li class="bp-row ${assessed ? '' : 'is-off'}">
          <div class="bp-row-main"><span class="bp-code">${esc(item.code)}</span><span>${esc(item.short || item.title)}</span></div>
          <span class="bp-count">${assessed ? `${item.count} câu` : '0 câu'}<small> · kho ${bank}</small></span>
        </li>`;
      }).join('');
      const shortTitle = (group.short || '').replace(/^LO\.\d+\s*·\s*/, '') || group.title;
      return `<article class="bp-card">
        <div class="bp-card-head"><span class="bp-group-code">${esc(group.code)}</span><span class="bp-total">${group.count} câu</span></div>
        <h3 class="bp-title">${esc(shortTitle)}</h3>
        <ul class="bp-rows">${rows}</ul>
      </article>`;
    }).join('')}</div>`;
  }

  function renderHome() {
    const view = $('#view-home');
    const stats = overallStats();
    const acc = stats.accuracy == null ? '—' : `${stats.accuracy}%`;
    const accHint = stats.seen ? `${stats.correct}/${stats.seen} lượt trả lời đúng` : 'Chưa có dữ liệu';
    const recent = store.attempts.slice(0, 4);
    const bp = DATA.blueprint;
    const totalQuestions = DATA.totalQuestions;

    const recentHtml = recent.length
      ? `<div class="recent-list">${recent.map((a) => {
          const good = a.passed != null ? a.passed : a.scorePct >= 70;
          return `<div class="recent-item">
            <div class="recent-main">
              <strong>${esc(modeLabelFor(a))} · ${a.correct}/${a.total} câu đúng</strong>
              <small>${formatDateTime(a.date)} · ${(a.chapters || []).map((id) => chapterName(id)).join(', ') || 'Nhiều chương'}</small>
            </div>
            <span class="recent-score ${good ? 'is-good' : 'is-bad'}">${a.scorePct}%</span>
          </div>`;
        }).join('')}</div>`
      : '<p class="empty-state">Chưa có lượt làm bài nào. Hãy bắt đầu với một bộ luyện tập ngắn hoặc bài thi cuối kỳ mô phỏng để xem tiến độ tại đây.</p>';

    view.innerHTML = `
      <div class="view-inner">
        <section class="hero">
          <div class="hero-copy">
            <p class="eyebrow">Hệ hỗ trợ quyết định &amp; Trí tuệ kinh doanh</p>
            <h1 id="home-title">Học có hệ thống.<br><em>Nhớ đến từng khái niệm.</em></h1>
            <p class="lead">Ngân hàng <strong>${totalQuestions} câu hỏi trắc nghiệm</strong> bám sát đề cương môn <strong>Hệ hỗ trợ quyết định và trí tuệ kinh doanh</strong>, phủ trọn 7 chương (1–6, 11) theo đúng ma trận chuẩn đầu ra. Luyện theo chương, ôn câu sai, tra sổ tay và mô phỏng <strong>bài thi cuối kỳ ${bp ? bp.totalQuestions : 60} câu / ${bp ? bp.durationMin : 70} phút</strong>.</p>
            <div class="hero-actions">
              <button type="button" class="btn btn-primary btn-lg" data-action="go" data-route="exam">Thi cuối kỳ mô phỏng →</button>
              <button type="button" class="btn btn-ghost btn-lg" data-action="go" data-route="practice">Luyện theo chương</button>
            </div>
            <div class="hero-meta">
              <span>${totalQuestions} câu · ${DATA.chapters.length} chương</span>
              <span>Đề thi cuối kỳ ${bp ? bp.totalQuestions : 60} câu / ${bp ? bp.durationMin : 70} phút</span>
              <span>Giải thích chi tiết, lưu tiến độ trên thiết bị</span>
            </div>
          </div>
          <div class="soar-wrap" aria-hidden="true">
            <div class="soar-card">
              <div class="soar-head">
                <span>Khung phân tích</span>
                <span class="badge badge-neutral">Mô hình SOAR</span>
              </div>
              <ol class="soar-steps">
                <li><span class="soar-letter">S</span><div><strong>Specify the question</strong><small>Xác định câu hỏi kinh doanh</small></div><span class="soar-chapter">Ch.1</span></li>
                <li><span class="soar-letter">O</span><div><strong>Obtain the data</strong><small>Thu thập &amp; đánh giá dữ liệu</small></div><span class="soar-chapter">Ch.2–3</span></li>
                <li><span class="soar-letter">A</span><div><strong>Analyze the data</strong><small>Thống kê &amp; phân tích</small></div><span class="soar-chapter">Ch.4–5</span></li>
                <li><span class="soar-letter">R</span><div><strong>Report the results</strong><small>Trực quan hóa &amp; báo cáo</small></div><span class="soar-chapter">Ch.6</span></li>
              </ol>
              <p class="soar-foot">Chu trình đệ quy — mỗi câu trả lời lại mở ra câu hỏi mới.</p>
            </div>
            <div class="soar-chip"><b>${totalQuestions}</b> câu · ${DATA.chapters.length} chương</div>
          </div>
        </section>

        <section class="stats-strip" aria-label="Thống kê học tập của bạn">
          <div class="stat-card">
            <div class="stat-value">${totalQuestions}<small> câu</small></div>
            <div class="stat-label">Ngân hàng câu hỏi</div>
            <div class="stat-hint">${DATA.available.length}/${DATA.chapters.length} chương đã mở</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${stats.mastered}<small>/${totalQuestions}</small></div>
            <div class="stat-label">Câu đã nắm</div>
            <div class="stat-hint">Trả lời đúng ở lần làm gần nhất</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${acc}</div>
            <div class="stat-label">Độ chính xác</div>
            <div class="stat-hint">${accHint}</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${stats.attempts}<small> lượt</small></div>
            <div class="stat-label">Bài đã hoàn thành</div>
            <div class="stat-hint">Luyện tập, thi thử &amp; thi cuối kỳ</div>
          </div>
        </section>

        ${resumeBannerHtml()}

        <section class="section">
          <div class="section-head">
            <div>
              <p class="eyebrow" style="margin-bottom:6px">Blueprint ôn thi</p>
              <h2 class="section-title">Ma trận đề thi cuối kỳ</h2>
              <p class="section-sub">${esc(bp ? bp.examFormat : '')} Đề mô phỏng bốc ngẫu nhiên đúng số câu mỗi ô từ ngân hàng ${totalQuestions} câu, bảo đảm bao quát mọi phần của đề cương.</p>
            </div>
            <button type="button" class="btn btn-accent" data-action="go" data-route="exam">Vào thi cuối kỳ →</button>
          </div>
          ${blueprintMatrixHtml()}
        </section>

        <section class="section">
          <div class="section-head">
            <div>
              <h2 class="section-title">Chương học</h2>
              <p class="section-sub">7 chương theo tài liệu gốc (Chương 1–6 và Chương 11). Mỗi chương có ngân hàng câu hỏi riêng, thanh tiến độ “đã nắm” và lối tắt luyện tập / thi thử.</p>
            </div>
            <a class="section-link" href="#/handbook">Mở sổ tay 7 chương →</a>
          </div>
          <div class="chapter-grid">${DATA.chapters.map(renderChapterCard).join('')}</div>
        </section>

        <section class="section home-lower">
          <div>
            <div class="section-head">
              <div>
                <h2 class="section-title">Ôn nhanh</h2>
                <p class="section-sub">Các lối tắt dựa trên tiến độ học của bạn.</p>
              </div>
            </div>
            <div class="quick-grid">
              <button type="button" class="quick-card" data-action="quick-wrong" ${stats.wrongLast ? '' : 'disabled'}>
                <span><strong>Ôn câu làm sai</strong><small>${stats.wrongLast ? 'Làm lại các câu trả lời sai ở lần gần nhất' : 'Chưa có câu nào sai — hãy luyện một bộ trước nhé'}</small></span>
                <span class="quick-count">${stats.wrongLast}</span>
              </button>
              <button type="button" class="quick-card" data-action="quick-bookmarks" ${stats.bookmarks ? '' : 'disabled'}>
                <span><strong>Câu đã đánh dấu</strong><small>${stats.bookmarks ? 'Ôn lại những câu bạn đã gắn cờ ★' : 'Đánh dấu câu hỏi khi làm bài để xem lại sau'}</small></span>
                <span class="quick-count">${stats.bookmarks}</span>
              </button>
              <button type="button" class="quick-card" data-action="go" data-route="handbook">
                <span><strong>Sổ tay ôn tập</strong><small>Tóm tắt ý chính, quy tắc nhanh và thuật ngữ của cả 7 chương</small></span>
                <span class="quick-count">↗</span>
              </button>
            </div>
          </div>
          <div>
            <div class="section-head">
              <div>
                <h2 class="section-title">Lượt làm gần đây</h2>
                <p class="section-sub">Lịch sử được lưu trên trình duyệt này.</p>
              </div>
              <a class="section-link" href="#/progress">Xem tất cả →</a>
            </div>
            ${recentHtml}
          </div>
        </section>
      </div>`;
  }

  function quickPracticeFromPool(pool, source) {
    if (!pool.length) {
      showToast('Không có câu hỏi phù hợp.');
      return;
    }
    const qids = shuffle(pool.map((q) => q.id));
    const chapters = Array.from(new Set(qids.map((id) => DATA.byId.get(id).chapter))).sort((a, b) => a - b);
    beginNewSession(buildSession('practice', qids, {
      chapters, source: source || 'all', difficulty: 'all', threshold: PASS_DEFAULT, timeLimitSec: null,
    }));
  }

  async function handleHomeAction(action, btn) {
    if (await handleBannerAction(action)) return;
    if (action === 'go') {
      navigate(btn.dataset.route);
      return;
    }
    if (action === 'practice-chapter') {
      const chId = Number(btn.dataset.chapter);
      const pool = (DATA.byChapter.get(chId) || []).slice();
      quickPracticeFromPool(pool, 'all');
      return;
    }
    if (action === 'exam-chapter') {
      const chId = Number(btn.dataset.chapter);
      const pool = shuffle((DATA.byChapter.get(chId) || []).slice());
      const picked = pool.slice(0, Math.min(30, pool.length));
      if (!picked.length) return;
      const qids = picked.map((q) => q.id);
      beginNewSession(buildSession('exam', qids, {
        chapters: [chId], source: 'all', difficulty: 'all', threshold: PASS_DEFAULT, timeLimitSec: qids.length * 60,
      }));
      return;
    }
    if (action === 'quick-wrong') {
      const pool = DATA.questions.filter((q) => progressOf(q.id)?.last === 'wrong');
      quickPracticeFromPool(pool, 'wrong');
      return;
    }
    if (action === 'quick-bookmarks') {
      const pool = DATA.questions.filter((q) => isBookmarked(q.id));
      quickPracticeFromPool(pool, 'bookmarked');
    }
  }

  // ---------------------------------------------------------------------------
  // Thiết lập luyện tập / thi thử
  // ---------------------------------------------------------------------------
  const COUNT_CHOICES = {
    practice: [10, 20, 30, 50, 'all'],
    exam: [20, 30, 40, 60, 'all'],
  };
  const TIME_CHOICES = [
    { value: 'auto', label: 'Tự động' },
    { value: '15', label: '15 phút' },
    { value: '30', label: '30 phút' },
    { value: '45', label: '45 phút' },
    { value: '60', label: '60 phút' },
    { value: 'none', label: 'Không giới hạn' },
  ];
  const THRESHOLD_CHOICES = [60, 70, 80];
  const SOURCES = ['all', 'unmastered', 'wrong', 'bookmarked'];
  const DIFFICULTIES = ['all', 'easy', 'medium', 'hard'];

  function setupState(mode) {
    if (!setupStates[mode]) {
      setupStates[mode] = {
        source: 'all',
        chapters: new Set(DATA.available.map((c) => c.id)),
        difficulty: 'all',
        count: mode === 'practice' ? 20 : 30,
        time: 'auto',
        threshold: PASS_DEFAULT,
        shuffle: true,
      };
    }
    const st = setupStates[mode];
    for (const id of Array.from(st.chapters)) {
      if (!DATA.available.some((c) => c.id === id)) st.chapters.delete(id);
    }
    return st;
  }

  function baseFilter(st, overrides = {}) {
    const source = overrides.source ?? st.source;
    const difficulty = overrides.difficulty ?? st.difficulty;
    const chapters = overrides.chapters ?? st.chapters;
    return DATA.questions.filter((q) => {
      if (!chapters.has(q.chapter)) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      return sourceMatch(q, source);
    });
  }

  function countFor(setKey, value, st) {
    if (setKey === 'source') return baseFilter(st, { source: value }).length;
    if (setKey === 'difficulty') return baseFilter(st, { difficulty: value }).length;
    return 0;
  }

  function finalExamCardHtml() {
    const bp = DATA.blueprint;
    if (!bp) return '';
    const items = assessedBlueprintItems();
    return `<section class="final-card" aria-labelledby="final-card-title">
      <div class="final-card-main">
        <p class="eyebrow">Đề chuẩn · Thi cuối kỳ</p>
        <h2 id="final-card-title" class="final-card-title">Thi cuối kỳ mô phỏng: ${bp.totalQuestions} câu / ${bp.durationMin} phút</h2>
        <p class="final-card-desc">${esc(bp.examFormat)}</p>
        <div class="final-facts">
          <span class="fact"><b>${bp.totalQuestions}</b> câu hỏi</span>
          <span class="fact"><b>${bp.durationMin}</b> phút</span>
          <span class="fact"><b>${items.length}</b> ô kiến thức LO</span>
          <span class="fact">Rút từ <b>${DATA.totalQuestions}</b> câu trong ngân hàng</span>
        </div>
        <div class="final-actions">
          <button type="button" class="btn btn-accent btn-lg" data-action="start-final">Bắt đầu thi cuối kỳ →</button>
          <span class="final-note">Đồng hồ ${bp.durationMin}:00 chạy ngay khi bắt đầu; hết giờ tự động nộp bài. Trong lúc làm không hiện đáp án.</span>
        </div>
      </div>
      <div class="final-card-side" aria-hidden="true">
        <div class="final-big">${bp.totalQuestions}<small> câu</small></div>
        <div class="final-time">${pad2(bp.durationMin)}:00</div>
        <p>${esc(items.map((it) => `${it.code} ×${it.count}`).join(' · '))}</p>
      </div>
    </section>`;
  }

  function renderSetup(mode) {
    const view = document.getElementById(`view-${mode}`);
    const isPractice = mode === 'practice';
    view.innerHTML = `
      <div class="view-inner">
        <header class="page-head">
          <p class="eyebrow">${isPractice ? 'Luyện tập' : 'Thi thử'}</p>
          <h1 id="${mode}-title" class="page-title">${isPractice ? 'Thiết kế buổi luyện tập' : 'Thi cuối kỳ &amp; thi thử'}</h1>
          <p class="page-lead">${isPractice
            ? `Chọn nguồn câu hỏi, chương và độ khó từ ngân hàng ${DATA.totalQuestions} câu. Ở chế độ luyện tập, mỗi câu được chấm ngay kèm đáp án đúng và giải thích chi tiết.`
            : `Mô phỏng bài thi cuối kỳ theo đúng ma trận chuẩn đầu ra (${DATA.blueprint ? DATA.blueprint.totalQuestions : 60} câu / ${DATA.blueprint ? DATA.blueprint.durationMin : 70} phút), hoặc tự thiết kế một bài thi thử với số câu, chương và thời gian tùy chọn.`}</p>
        </header>
        ${resumeBannerHtml()}
        ${isPractice ? '' : `${finalExamCardHtml()}
        <div class="setup-divider"><span>Tự thiết kế bài thi thử khác</span></div>`}
        <div class="setup-layout">
          <div class="setup-main" id="setup-form-${mode}"></div>
          <aside class="summary-card" id="setup-summary-${mode}" aria-live="polite"></aside>
        </div>
        <div class="setup-bar" id="setup-bar-${mode}" aria-live="polite"></div>
      </div>`;
    renderSetupForm(mode);
  }

  function chip(label, active, attrs, extra = '') {
    return `<button type="button" class="chip ${active ? 'is-active' : ''}" aria-pressed="${active}" ${attrs}>${label}${extra ? ` <span class="chip-count">${extra}</span>` : ''}</button>`;
  }

  function renderSetupForm(mode) {
    const st = setupState(mode);
    const isPractice = mode === 'practice';
    const form = document.getElementById(`setup-form-${mode}`);
    const summaryEl = document.getElementById(`setup-summary-${mode}`);
    if (!form || !summaryEl) return;

    const sourceChips = SOURCES.map((s) => chip(esc(SOURCE_LABELS[s]), st.source === s,
      `data-set="source" data-value="${s}"`, countFor('source', s, st))).join('');

    const chapterChips = DATA.available.map((ch) => chip(
      `Chương ${esc(ch.number)} · ${esc(ch.title)}`, st.chapters.has(ch.id),
      `data-set="chapter" data-value="${ch.id}"`, (DATA.byChapter.get(ch.id) || []).length,
    )).join('');

    const difficultyChips = DIFFICULTIES.map((d) => chip(
      d === 'all' ? 'Tất cả' : DIFF_LABELS[d], st.difficulty === d,
      `data-set="difficulty" data-value="${d}"`, countFor('difficulty', d, st),
    )).join('');

    const countChips = COUNT_CHOICES[mode].map((c) => chip(
      c === 'all' ? 'Tất cả' : `${c} câu`, st.count === c,
      `data-set="count" data-value="${c}"`,
    )).join('');

    const timeChips = TIME_CHOICES.map((t) => chip(esc(t.label), st.time === t.value,
      `data-set="time" data-value="${t.value}"`)).join('');

    const thresholdChips = THRESHOLD_CHOICES.map((v) => chip(`${v}%`, st.threshold === v,
      `data-set="threshold" data-value="${v}"`)).join('');

    const planned = DATA.chapters.filter((c) => c.status !== 'available');

    form.innerHTML = `
      <section class="form-block">
        <h2 class="form-label"><span class="form-label-left"><span class="step-num">1</span>Nguồn câu hỏi</span></h2>
        <p class="form-help">Ưu tiên ôn lại những câu bạn chưa nắm hoặc hay làm sai.</p>
        <div class="chip-row">${sourceChips}</div>
      </section>

      <section class="form-block">
        <h2 class="form-label"><span class="form-label-left"><span class="step-num">2</span>Chương học</span></h2>
        <p class="form-help">${planned.length ? `${planned.map((c) => `Chương ${esc(c.number)}`).join(', ')} chưa có ngân hàng câu hỏi và sẽ xuất hiện khi được biên soạn xong.` : `Chọn một hoặc nhiều chương trong ${DATA.available.length} chương đã mở.`}</p>
        <div class="chip-row">
          ${chapterChips}
          <button type="button" class="chip chip-util" data-set="chapters-all">Chọn tất cả</button>
          <button type="button" class="chip chip-util" data-set="chapters-none">Bỏ chọn</button>
        </div>
      </section>

      <section class="form-block">
        <h2 class="form-label"><span class="form-label-left"><span class="step-num">3</span>Độ khó</span></h2>
        <p class="form-help">Lọc câu hỏi theo mức độ: dễ, trung bình hoặc khó.</p>
        <div class="chip-row">${difficultyChips}</div>
      </section>

      <section class="form-block">
        <h2 class="form-label"><span class="form-label-left"><span class="step-num">4</span>Số câu hỏi</span></h2>
        <p class="form-help">Nếu số câu chọn nhiều hơn số câu phù hợp, hệ thống sẽ dùng toàn bộ số câu hiện có.</p>
        <div class="chip-row">${countChips}</div>
        ${isPractice ? '' : `
          <h2 class="form-label" style="margin-top:18px"><span class="form-label-left"><span class="step-num">5</span>Thời gian làm bài</span></h2>
          <p class="form-help">“Tự động” tương ứng 1 phút cho mỗi câu hỏi.</p>
          <div class="chip-row">${timeChips}</div>
          <h2 class="form-label" style="margin-top:18px"><span class="form-label-left"><span class="step-num">6</span>Ngưỡng đạt</span></h2>
          <p class="form-help">Bài thi được xem là đạt khi tỷ lệ câu đúng đạt ngưỡng này.</p>
          <div class="chip-row">${thresholdChips}</div>`}
        <label class="switch-row" for="shuffle-toggle-${mode}">
          <span>Trộn thứ tự câu hỏi</span>
          <input type="checkbox" class="shuffle-toggle" id="shuffle-toggle-${mode}" ${st.shuffle ? 'checked' : ''}>
          <span class="switch" aria-hidden="true"></span>
        </label>
      </section>`;

    renderSetupSummary(mode);
  }

  function renderSetupSummary(mode) {
    const st = setupState(mode);
    const isPractice = mode === 'practice';
    const summary = document.getElementById(`setup-summary-${mode}`);
    if (!summary) return;

    const pool = baseFilter(st);
    const actual = st.count === 'all' ? pool.length : Math.min(st.count, pool.length);
    const chapterText = st.chapters.size
      ? DATA.chapters.filter((c) => st.chapters.has(c.id)).map((c) => c.number).join(', ')
      : 'Chưa chọn';

    let timeText = '';
    if (!isPractice) {
      const limit = st.time === 'auto' ? actual * 60 : st.time === 'none' ? null : Number(st.time) * 60;
      timeText = limit == null ? 'Không giới hạn' : formatCountdown(limit);
    }

    const body = actual
      ? `<ul class="summary-list">
          <li><span>Chương</span><b>${esc(chapterText)}</b></li>
          <li><span>Nguồn câu</span><b>${esc(SOURCE_LABELS[st.source])}</b></li>
          <li><span>Độ khó</span><b>${st.difficulty === 'all' ? 'Tất cả' : DIFF_LABELS[st.difficulty]}</b></li>
          <li><span>Rút từ</span><b>${pool.length} câu phù hợp</b></li>
          ${isPractice ? '' : `<li><span>Thời gian</span><b>${esc(timeText)}</b></li>
          <li><span>Ngưỡng đạt</span><b>${st.threshold}%</b></li>`}
        </ul>
        <button type="button" class="btn btn-accent btn-lg btn-block" data-action="start-quiz">${isPractice ? 'Bắt đầu luyện tập →' : 'Bắt đầu thi →'}</button>
        <p class="setup-note">${isPractice
          ? 'Mỗi câu được chấm ngay sau khi bạn chọn đáp án. Bạn có thể đánh dấu ★ câu hỏi để xem lại sau.'
          : 'Trong lúc làm bài sẽ không hiện đáp án. Hết giờ hệ thống tự động nộp bài; kết quả và giải thích hiện sau khi nộp.'}</p>`
      : `<p class="empty-state">Không có câu hỏi nào khớp bộ lọc hiện tại. Hãy thử chọn nguồn “Tất cả câu hỏi”, bỏ lọc độ khó hoặc chọn thêm chương.</p>
        <button type="button" class="btn btn-accent btn-lg btn-block" data-action="start-quiz" disabled>${isPractice ? 'Bắt đầu luyện tập' : 'Bắt đầu thi'}</button>`;

    summary.innerHTML = `
      <p class="eyebrow">Sẵn sàng</p>
      <div class="summary-num">${actual}<small>/${pool.length} câu</small></div>
      <p class="summary-sub">${actual ? `${MODE_LABELS[mode]} · ${st.shuffle ? 'câu hỏi được trộn ngẫu nhiên' : 'giữ nguyên thứ tự giáo trình'}` : 'Chưa có câu hỏi phù hợp'}</p>
      ${body}`;

    const bar = document.getElementById(`setup-bar-${mode}`);
    if (bar) {
      bar.innerHTML = `
        <div class="setup-bar-info">
          <span>Sẵn sàng</span>
          <strong>${actual}<small>/${pool.length} câu</small></strong>
        </div>
        <button type="button" class="btn btn-accent" data-action="start-quiz" ${actual ? '' : 'disabled'}>${isPractice ? 'Bắt đầu luyện tập →' : 'Bắt đầu thi →'}</button>`;
    }
  }

  async function handleSetupAction(mode, action, btn) {
    if (await handleBannerAction(action)) return;
    const st = setupState(mode);
    if (action === 'start-quiz') {
      startFromSetup(mode);
    } else if (action === 'start-final') {
      startFinalExam();
    } else if (action === 'reset-filters') {
      setupStates[mode] = null;
      renderSetup(mode);
    }
    void st;
  }

  function bindSetupEvents(mode) {
    const view = document.getElementById(`view-${mode}`);
    view.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-set], [data-action]');
      if (!btn || btn.disabled) return;
      const st = setupState(mode);
      if (btn.dataset.set) {
        const { set, value } = btn.dataset;
        if (set === 'source') st.source = value;
        else if (set === 'difficulty') st.difficulty = value;
        else if (set === 'count') st.count = value === 'all' ? 'all' : Number(value);
        else if (set === 'time') st.time = value;
        else if (set === 'threshold') st.threshold = Number(value);
        else if (set === 'chapter') {
          const id = Number(value);
          if (st.chapters.has(id)) st.chapters.delete(id);
          else st.chapters.add(id);
        } else if (set === 'chapters-all') {
          st.chapters = new Set(DATA.available.map((c) => c.id));
        } else if (set === 'chapters-none') {
          st.chapters = new Set();
        }
        renderSetupForm(mode);
        return;
      }
      handleSetupAction(mode, btn.dataset.action, btn);
    });
    view.addEventListener('change', (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('shuffle-toggle')) {
        setupState(mode).shuffle = e.target.checked;
        renderSetupSummary(mode);
      }
    });
  }

  function startFromSetup(mode) {
    const st = setupState(mode);
    const pool = baseFilter(st);
    if (!pool.length) return;
    let arr = st.shuffle ? shuffle(pool) : pool.slice();
    if (st.count !== 'all') arr = arr.slice(0, st.count);
    const qids = arr.map((q) => q.id);
    const chapters = Array.from(new Set(qids.map((id) => DATA.byId.get(id).chapter))).sort((a, b) => a - b);

    if (mode === 'practice') {
      beginNewSession(buildSession('practice', qids, {
        chapters, source: st.source, difficulty: st.difficulty, threshold: PASS_DEFAULT, timeLimitSec: null,
      }));
    } else {
      const timeLimitSec = st.time === 'auto' ? qids.length * 60 : st.time === 'none' ? null : Number(st.time) * 60;
      beginNewSession(buildSession('exam', qids, {
        chapters, source: st.source, difficulty: st.difficulty, threshold: st.threshold, timeLimitSec,
      }));
    }
  }

  // ---------------------------------------------------------------------------
  // Phiên làm bài
  // ---------------------------------------------------------------------------
  function startFinalExam() {
    const bp = DATA.blueprint;
    if (!bp) { showToast('Chưa tải được ma trận đề thi.'); return; }
    const picked = [];
    for (const item of assessedBlueprintItems()) {
      const pool = DATA.questions.filter((q) => q.lo === item.code);
      if (pool.length < item.count) {
        showToast(`Ngân hàng chưa đủ câu cho ${item.code} (${pool.length}/${item.count}).`);
        return;
      }
      picked.push(...shuffle(pool).slice(0, item.count).map((q) => q.id));
    }
    const qids = shuffle(picked);
    const chapters = Array.from(new Set(qids.map((id) => DATA.byId.get(id).chapter))).sort((a, b) => a - b);
    beginNewSession(buildSession('exam', qids, {
      chapters,
      source: 'blueprint',
      difficulty: 'all',
      threshold: bp.passThreshold ?? PASS_DEFAULT,
      timeLimitSec: bp.durationMin * 60,
      final: true,
    }));
  }

  function buildSession(mode, qids, cfg) {
    const now = Date.now();
    const timeLimitSec = cfg.timeLimitSec ?? null;
    const final = !!cfg.final;
    const threshold = cfg.threshold ?? PASS_DEFAULT;
    return {
      id: `s${now}${Math.random().toString(36).slice(2, 6)}`,
      mode,
      createdAt: now,
      startedAt: now,
      deadlineAt: timeLimitSec ? now + timeLimitSec * 1000 : null,
      qids,
      index: 0,
      entries: {},
      lastTickSec: null,
      config: {
        chapters: cfg.chapters || [],
        source: cfg.source || 'all',
        difficulty: cfg.difficulty || 'all',
        threshold,
        timeLimitSec,
        final,
        finalTotal: final ? qids.length : null,
        finalThreshold: final ? threshold : null,
        finalChapters: final ? (cfg.chapters || []).slice() : null,
      },
    };
  }

  function activateSession(newSession) {
    session = newSession;
    saveSession();
    if (parseRoute() === 'quiz') handleRoute();
    else location.hash = '#/quiz';
  }

  async function beginNewSession(newSession) {
    if (session) {
      const ok = await confirmDialog({
        title: 'Thay thế bài đang làm dở?',
        body: 'Bạn có một bài làm dở chưa hoàn thành. Bắt đầu bài mới sẽ xóa tiến độ của bài cũ.',
        confirmLabel: 'Bắt đầu bài mới',
        cancelLabel: 'Giữ bài cũ',
      });
      if (!ok) return;
    }
    activateSession(newSession);
  }

  function getEntry(qid) {
    if (!session) return null;
    if (!session.entries[qid]) session.entries[qid] = { selected: [], checked: false, correct: null };
    return session.entries[qid];
  }

  function currentQuestion() {
    if (!session) return null;
    return DATA.byId.get(session.qids[session.index]) || null;
  }

  function sessionCounts() {
    if (!session) return { answered: 0, correct: 0, wrong: 0, checked: 0 };
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    let checked = 0;
    for (const id of session.qids) {
      const e = session.entries[id];
      if (!e) continue;
      if (e.selected && e.selected.length) answered += 1;
      if (e.checked) {
        checked += 1;
        if (e.correct) correct += 1;
        else wrong += 1;
      }
    }
    return { answered, correct, wrong, checked };
  }

  // ---------------------------------------------------------------------------
  // Hiển thị câu hỏi
  // ---------------------------------------------------------------------------
  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function startQuizTimer() {
    stopTimer();
    if (!session || session.mode !== 'exam') return;
    const update = () => {
      if (!session || currentRoute !== 'quiz') return;
      const el = document.getElementById('quiz-timer');
      if (!el) return;
      if (session.deadlineAt != null) {
        const remaining = Math.max(0, Math.ceil((session.deadlineAt - Date.now()) / 1000));
        const text = el.querySelector('.timer-text');
        if (text) text.textContent = formatCountdown(remaining);
        el.classList.toggle('is-low', remaining <= 60);
        if (session.lastTickSec !== remaining && remaining <= 10 && remaining > 0) {
          session.lastTickSec = remaining;
          playSound(remaining <= 3 ? 'tickUrgent' : 'tick');
        }
        if (remaining <= 0) finishSession(true);
      } else {
        const elapsed = Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000));
        const text = el.querySelector('.timer-text');
        if (text) text.textContent = formatCountdown(elapsed);
      }
    };
    update();
    if (session) timerId = setInterval(update, 500);
  }

  function renderQuiz() {
    if (!session) { navigate('home'); return; }
    const total = session.qids.length;
    if (!total) { navigate('home'); return; }
    session.index = Math.min(Math.max(0, session.index), total - 1);

    const view = $('#view-quiz');
    const q = currentQuestion();
    const entry = getEntry(q.id);
    const chapter = chapterById(q.chapter);
    const isPractice = session.mode === 'practice';
    const checked = isPractice && entry.checked;
    const isMulti = q.type === 'multi';
    const total2 = sessionCounts();

    const selectedSet = new Set(entry.selected);
    const correctSet = new Set(correctIndices(q));

    const optionsHtml = q.options.map((text, i) => {
      let cls = 'option';
      let mark = '';
      if (checked) {
        if (correctSet.has(i)) { cls += ' is-correct'; mark = '✓'; }
        else if (selectedSet.has(i)) { cls += ' is-wrong'; mark = '✕'; }
        else cls += ' is-dim';
      } else if (selectedSet.has(i)) {
        cls += ' is-selected';
      }
      const pressed = selectedSet.has(i) ? 'true' : 'false';
      return `<button type="button" class="${cls}" data-action="select-option" data-index="${i}" ${checked ? 'disabled' : ''} aria-pressed="${pressed}">
        <span class="option-key" aria-hidden="true">${LETTERS[i]}</span>
        <span class="option-text">${esc(text)}</span>
        ${mark ? `<span class="option-mark" aria-hidden="true">${mark}</span>` : ''}
      </button>`;
    }).join('');

    let feedbackHtml = '';
    if (checked) {
      feedbackHtml = `<div class="feedback ${entry.correct ? 'is-correct' : 'is-wrong'}" role="status">
        <div class="feedback-head"><span class="feedback-icon" aria-hidden="true">${entry.correct ? ICONS.check : ICONS.x}</span>${entry.correct ? 'Chính xác!' : 'Chưa đúng'}</div>
        <p class="feedback-answer">Đáp án đúng: ${esc(formatCorrectAnswer(q))}</p>
        <p class="feedback-explain"><strong>Giải thích:</strong> ${esc(q.explanation)}</p>
      </div>`;
    }

    const prevBtn = session.index > 0
      ? '<button type="button" class="btn btn-ghost" data-action="prev-question">← Câu trước</button>'
      : '';
    let primaryBtn = '';
    let hint = '';
    if (isPractice) {
      if (checked) {
        if (session.index < total - 1) primaryBtn = '<button type="button" class="btn btn-primary" data-action="next-question">Câu tiếp theo →</button>';
        else primaryBtn = '<button type="button" class="btn btn-accent" data-action="finish-session">Xem kết quả →</button>';
        hint = 'Phím tắt: Enter để tiếp tục · M để đánh dấu ★';
      } else if (isMulti) {
        primaryBtn = `<button type="button" class="btn btn-primary" data-action="check-answer" ${entry.selected.length ? '' : 'disabled'}>Kiểm tra</button>`;
        hint = 'Chọn tất cả đáp án đúng rồi nhấn Kiểm tra (Enter) · M để đánh dấu ★';
      } else {
        hint = 'Nhấn A–D hoặc phím 1–4 để chọn đáp án · M để đánh dấu ★';
      }
    } else {
      if (session.index < total - 1) primaryBtn = '<button type="button" class="btn btn-primary" data-action="next-question">Câu tiếp theo →</button>';
      else primaryBtn = '<button type="button" class="btn btn-accent" data-action="submit-exam">Nộp bài</button>';
      hint = 'Phím tắt: A–D để chọn · Enter cho câu tiếp theo · M để đánh dấu ★';
    }

    const barPrimary = primaryBtn || '<span class="quiz-bar-hint">Chọn đáp án</span>';

    const paletteHtml = session.qids.map((id, i) => {
      const e = session.entries[id];
      let cls = 'pal-btn';
      let state = 'chưa trả lời';
      if (i === session.index) cls += ' is-current';
      if (isPractice) {
        if (e && e.checked) {
          cls += e.correct ? ' is-correct' : ' is-wrong';
          state = e.correct ? 'đúng' : 'sai';
        }
      } else if (e && e.selected.length) {
        cls += ' is-answered';
        state = 'đã trả lời';
      }
      if (isBookmarked(id)) cls += ' is-flagged';
      const flagged = isBookmarked(id) ? ', đã đánh dấu' : '';
      return `<button type="button" class="${cls}" data-action="jump" data-index="${i}" aria-label="Câu ${i + 1}, ${state}${flagged}" ${i === session.index ? 'aria-current="true"' : ''}>${i + 1}</button>`;
    }).join('');

    const timerHtml = !isPractice
      ? `<span class="quiz-timer" id="quiz-timer" title="${session.config.final ? 'Thời gian làm bài thi cuối kỳ' : session.deadlineAt != null ? 'Thời gian còn lại' : 'Thời gian đã làm'}">${ICONS.clock}<span class="timer-text">${session.deadlineAt != null ? formatCountdown(Math.max(0, Math.ceil((session.deadlineAt - Date.now()) / 1000))) : formatCountdown(Math.floor((Date.now() - session.startedAt) / 1000))}</span></span>`
      : '';

    const legendHtml = isPractice
      ? `<div class="pal-legend">
          <span><i class="legend-dot dot-current"></i>Hiện tại</span>
          <span><i class="legend-dot dot-correct"></i>Đúng</span>
          <span><i class="legend-dot dot-wrong"></i>Sai</span>
          <span>★ Đánh dấu</span>
        </div>`
      : `<div class="pal-legend">
          <span><i class="legend-dot dot-current"></i>Hiện tại</span>
          <span><i class="legend-dot dot-answered"></i>Đã trả lời</span>
          <span>★ Đánh dấu</span>
        </div>`;

    const paletteActions = isPractice
      ? `<div class="palette-actions"><button type="button" class="btn btn-ghost btn-sm btn-block" data-action="end-early">Kết thúc &amp; xem kết quả</button></div>`
      : `<div class="palette-actions"><button type="button" class="btn btn-accent btn-sm btn-block" data-action="submit-exam">Nộp bài thi</button></div>`;

    view.innerHTML = `
      <div class="view-inner quiz-shell">
        <div class="quiz-head">
          <div class="quiz-head-left">
            <span class="badge ${isPractice ? 'badge-mode-practice' : 'badge-mode-exam'}">${session.config.final ? 'Thi cuối kỳ' : MODE_LABELS[session.mode]}</span>
            <span class="quiz-count">Câu ${session.index + 1} / ${total}</span>
            ${timerHtml}
          </div>
          <div class="quiz-head-right">
            <button type="button" class="icon-btn quiz-bookmark ${isBookmarked(q.id) ? 'is-on' : ''}" data-action="toggle-bookmark" aria-pressed="${isBookmarked(q.id)}" title="Đánh dấu câu hỏi (M)" aria-label="${isBookmarked(q.id) ? 'Bỏ đánh dấu câu hỏi' : 'Đánh dấu câu hỏi'}">${isBookmarked(q.id) ? ICONS.starFill : ICONS.star}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="exit-quiz">Thoát</button>
          </div>
        </div>

        <div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${total2.answered}" aria-label="Số câu đã trả lời">
          <div class="bar"><span style="width:${pct(total2.answered, total)}%"></span></div>
        </div>
        <div class="quiz-status">
          <span>Đã trả lời ${total2.answered}/${total}</span>
          ${isPractice
            ? `<span><span class="ok">Đúng ${total2.correct}</span> · <span class="no">Sai ${total2.wrong}</span></span>`
            : `<span>Còn ${total - total2.answered} câu chưa trả lời</span>`}
        </div>

        <div class="quiz-layout">
          <article class="question-card">
            <div class="q-tags">
              <span class="tag tag-chapter">Chương ${esc(chapter ? chapter.number : q.chapter)} · ${esc(chapter ? chapter.title : '')}</span>
              <span class="tag tag-topic">${esc(q.topic)}</span>
              <span class="tag tag-${esc(q.difficulty)}">${DIFF_LABELS[q.difficulty] || q.difficulty}</span>
              ${isMulti ? '<span class="tag tag-multi">Chọn nhiều đáp án</span>' : ''}
            </div>
            <h1 class="q-text" id="quiz-title">${esc(q.prompt)}</h1>
            <div class="options" role="${isMulti ? 'group' : 'radiogroup'}" aria-label="Các lựa chọn đáp án">
              ${optionsHtml}
            </div>
            ${feedbackHtml}
            <div class="q-footer">
              <p class="q-hint">${esc(hint)}</p>
              <div class="q-actions">
                ${prevBtn}
                ${primaryBtn}
              </div>
            </div>
          </article>

          <aside class="palette ${paletteOpen ? 'is-open' : ''}" id="quiz-palette" aria-label="Bảng câu hỏi">
            <div class="palette-handle" aria-hidden="true"></div>
            <div class="palette-head">
              <h2 class="palette-title"><span>Bảng câu hỏi</span><span>${total2.answered}/${total}</span></h2>
              <button type="button" class="icon-btn palette-close" data-action="close-palette" aria-label="Đóng bảng câu hỏi">${ICONS.x}</button>
            </div>
            <div class="palette-grid">${paletteHtml}</div>
            ${legendHtml}
            ${paletteActions}
          </aside>
        </div>

        <button type="button" class="palette-backdrop ${paletteOpen ? 'is-open' : ''}" data-action="close-palette" tabindex="-1" aria-hidden="true"></button>

        <div class="quiz-bar" role="group" aria-label="Thao tác nhanh">
          <button type="button" class="icon-btn quiz-bar-prev" data-action="prev-question" aria-label="Câu trước" ${session.index === 0 ? 'disabled' : ''}>${ICONS.arrowLeft}</button>
          <button type="button" class="quiz-bar-palette" data-action="toggle-palette" aria-expanded="${paletteOpen}" aria-controls="quiz-palette">
            ${ICONS.grid}<span class="quiz-bar-palette-label">Bảng câu</span><b>${total2.answered}/${total}</b>
          </button>
          <div class="quiz-bar-primary">${barPrimary}</div>
        </div>
      </div>`;

    document.body.classList.toggle('palette-open', paletteOpen);
    startQuizTimer();
  }

  // ---------------------------------------------------------------------------
  // Thao tác trong bài làm
  // ---------------------------------------------------------------------------
  function selectOption(index) {
    if (!session) return;
    const q = currentQuestion();
    if (!q || index < 0 || index >= q.options.length) return;
    const entry = getEntry(q.id);
    if (session.mode === 'practice' && entry.checked) return;

    if (q.type === 'multi') {
      const pos = entry.selected.indexOf(index);
      if (pos >= 0) entry.selected.splice(pos, 1);
      else entry.selected.push(index);
    } else {
      entry.selected = [index];
    }

    if (session.mode === 'practice' && q.type === 'single') {
      entry.correct = isCorrectSelection(q, entry.selected);
      entry.checked = true;
      recordAnswer(q.id, entry.correct);
      playSound(entry.correct ? 'correct' : 'wrong');
    } else {
      playSound('select');
    }
    saveSession();
    renderQuiz();
  }

  function checkCurrentMulti() {
    if (!session || session.mode !== 'practice') return;
    const q = currentQuestion();
    const entry = getEntry(q.id);
    if (entry.checked || !entry.selected.length) return;
    entry.correct = isCorrectSelection(q, entry.selected);
    entry.checked = true;
    recordAnswer(q.id, entry.correct);
    playSound(entry.correct ? 'correct' : 'wrong');
    saveSession();
    renderQuiz();
  }

  function toggleBookmarkCurrent() {
    const q = currentQuestion();
    if (!q) return;
    if (store.bookmarks[q.id]) {
      delete store.bookmarks[q.id];
      playSound('select');
    } else {
      store.bookmarks[q.id] = true;
      playSound('bookmark');
    }
    saveStore();
    renderQuiz();
  }

  function moveQuestion(delta) {
    if (!session) return;
    const next = session.index + delta;
    if (next < 0 || next >= session.qids.length) return;
    session.index = next;
    paletteOpen = false;
    saveSession();
    renderQuiz();
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (err) { window.scrollTo(0, 0); }
  }

  function jumpToQuestion(index) {
    if (!session) return;
    if (index < 0 || index >= session.qids.length) return;
    session.index = index;
    paletteOpen = false;
    saveSession();
    renderQuiz();
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (err) { window.scrollTo(0, 0); }
  }

  function finishSession(autoSubmitted = false) {
    if (!session) return;
    stopTimer();

    const items = session.qids.map((qid) => {
      const q = DATA.byId.get(qid);
      const e = session.entries[qid] || { selected: [], checked: false, correct: null };
      const selected = Array.from(new Set(e.selected)).sort((a, b) => a - b);
      const blank = selected.length === 0;
      let correct = null;
      if (!blank) {
        correct = isCorrectSelection(q, selected);
        if (session.mode === 'exam') recordAnswer(qid, correct);
      }
      return { qid, selected, correct, blank };
    });

    const total = items.length;
    const correctCount = items.filter((it) => it.correct === true).length;
    const blankCount = items.filter((it) => it.blank).length;
    const wrongCount = total - correctCount - blankCount;
    const scorePct = total ? Math.round((correctCount / total) * 100) : 0;
    const threshold = session.config.threshold ?? PASS_DEFAULT;
    const passed = session.mode === 'exam' ? scorePct >= threshold : null;
    const durationSec = Math.max(0, Math.round((Date.now() - session.startedAt) / 1000));

    const isFinal = !!session.config.final;
    const result = {
      id: session.id,
      mode: session.mode,
      final: isFinal,
      date: new Date().toISOString(),
      chapters: session.config.chapters,
      total,
      correct: correctCount,
      wrong: wrongCount,
      blank: blankCount,
      scorePct,
      threshold,
      passed,
      durationSec,
      autoSubmitted: !!autoSubmitted,
      source: session.config.source,
      items,
    };

    store.attempts.unshift({
      id: result.id, mode: result.mode, final: isFinal, date: result.date, chapters: result.chapters,
      total, correct: correctCount, scorePct, durationSec, passed, threshold,
    });
    store.attempts = store.attempts.slice(0, 80);
    saveStore();

    lastResult = result;
    saveResult();
    if (session.mode === 'exam') playSound(passed ? 'pass' : 'fail');
    else playSound(scorePct >= 80 ? 'pass' : 'complete');
    session = null;
    saveSession();
    paletteOpen = false;
    document.body.classList.remove('palette-open');
    const stalePalette = document.getElementById('quiz-palette');
    if (stalePalette) stalePalette.classList.remove('is-open');
    const staleBackdrop = document.querySelector('.palette-backdrop');
    if (staleBackdrop) staleBackdrop.classList.remove('is-open');
    resultFilter = 'all';
    if (parseRoute() === 'result') handleRoute();
    else location.hash = '#/result';
  }

  async function confirmSubmitExam() {
    if (!session) return;
    const total = session.qids.length;
    const counts = sessionCounts();
    const blank = total - counts.answered;
    if (session.deadlineAt != null && Date.now() >= session.deadlineAt) {
      finishSession(true);
      return;
    }
    const ok = await confirmDialog({
      title: session.config.final ? 'Nộp bài thi cuối kỳ?' : 'Nộp bài thi?',
      body: blank > 0
        ? `Bạn còn ${blank} câu chưa trả lời. Các câu bỏ trống được tính là chưa đúng. Bạn có chắc muốn nộp bài?`
        : `Bạn đã trả lời đủ ${total} câu. Nộp bài để xem kết quả và giải thích chi tiết?`,
      confirmLabel: 'Nộp bài',
      cancelLabel: 'Làm tiếp',
    });
    if (ok) finishSession(false);
  }

  async function handleQuizAction(action, btn) {
    if (!session) return;
    if (action === 'select-option') selectOption(Number(btn.dataset.index));
    else if (action === 'check-answer') checkCurrentMulti();
    else if (action === 'next-question') moveQuestion(1);
    else if (action === 'prev-question') moveQuestion(-1);
    else if (action === 'jump') jumpToQuestion(Number(btn.dataset.index));
    else if (action === 'toggle-bookmark') toggleBookmarkCurrent();
    else if (action === 'toggle-palette') { paletteOpen = !paletteOpen; renderQuiz(); }
    else if (action === 'close-palette') { paletteOpen = false; renderQuiz(); }
    else if (action === 'finish-session') finishSession(false);
    else if (action === 'submit-exam') confirmSubmitExam();
    else if (action === 'end-early') {
      const total = session.qids.length;
      const blank = total - sessionCounts().checked;
      const ok = await confirmDialog({
        title: 'Kết thúc buổi luyện tập?',
        body: blank > 0 ? `Còn ${blank} câu chưa hoàn thành. Những câu này sẽ tính là chưa đúng trong kết quả.` : 'Tất cả câu đã hoàn thành — xem kết quả ngay nhé.',
        confirmLabel: 'Xem kết quả',
        cancelLabel: 'Làm tiếp',
      });
      if (ok) finishSession(false);
    } else if (action === 'exit-quiz') {
      const ok = await confirmDialog({
        title: 'Thoát khỏi bài làm?',
        body: session.mode === 'exam'
          ? `Bài thi vẫn được lưu và đồng hồ${session.deadlineAt != null ? ' tiếp tục chạy' : ''} cho đến khi bạn quay lại hoặc hết giờ. Bạn có muốn thoát?`
          : 'Tiến độ bài luyện tập sẽ được lưu để bạn tiếp tục sau. Bạn có muốn thoát?',
        confirmLabel: 'Lưu & thoát',
        cancelLabel: 'Ở lại làm tiếp',
      });
      if (ok) navigate('home');
    }
  }

  function bindQuizEvents() {
    $('#view-quiz').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.disabled) return;
      handleQuizAction(btn.dataset.action, btn);
    });
  }

  function bindKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (currentRoute !== 'quiz' || !session) return;
      const dlg = $('#modal');
      if (dlg && dlg.open) return;
      if (paletteOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          paletteOpen = false;
          renderQuiz();
        }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName ? e.target.tagName : '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;

      const q = currentQuestion();
      if (!q) return;
      const entry = getEntry(q.id);
      const checked = session.mode === 'practice' && entry.checked;

      if (e.key === 'Enter') {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        if (session.mode === 'practice') {
          if (!checked) {
            if (q.type === 'multi') checkCurrentMulti();
            return;
          }
          if (session.index < session.qids.length - 1) moveQuestion(1);
          else finishSession(false);
        } else if (session.index < session.qids.length - 1) {
          moveQuestion(1);
        } else {
          confirmSubmitExam();
        }
        return;
      }

      const key = e.key.toLowerCase();
      let idx = -1;
      if (key >= '1' && key <= '5') idx = Number(key) - 1;
      else if (key >= 'a' && key <= 'e') idx = key.charCodeAt(0) - 97;
      if (idx >= 0 && idx < q.options.length) {
        if (e.target.closest && e.target.closest('button, a')) return;
        e.preventDefault();
        if (!checked) selectOption(idx);
        return;
      }
      if (key === 'm') {
        e.preventDefault();
        toggleBookmarkCurrent();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Kết quả
  // ---------------------------------------------------------------------------
  function resultItemByIdx(result, idx) {
    return result.items[idx];
  }

  function reviewItemHtml(result, it, number) {
    const q = DATA.byId.get(it.qid);
    if (!q) return '';
    const ch = chapterById(q.chapter);
    const correctSet = new Set(correctIndices(q));
    const selectedSet = new Set(it.selected);
    const isCorrect = it.correct === true;
    const isBlank = it.blank;
    const statusCls = isCorrect ? 'st-good' : isBlank ? 'st-blank' : 'st-bad';
    const statusIcon = isCorrect ? '✓' : isBlank ? '–' : '✕';
    const statusText = isCorrect ? 'Đúng' : isBlank ? 'Bỏ trống' : 'Sai';
    const chosenText = isBlank ? 'Bỏ trống' : lettersOf(it.selected);

    const optionsHtml = q.options.map((text, i) => {
      const isAns = correctSet.has(i);
      const isChosen = selectedSet.has(i);
      let cls = 'review-opt';
      let note = '';
      if (isAns) { cls += ' is-correct'; note = 'Đáp án đúng'; }
      if (isChosen && !isAns) { cls += ' is-wrong'; note = 'Bạn chọn'; }
      else if (isChosen && isAns && q.type === 'multi') note = 'Bạn chọn · Đúng';
      else if (isChosen && isAns) note = 'Bạn chọn · Đúng';
      return `<div class="${cls}"><b>${LETTERS[i]}.</b><span>${esc(text)}</span>${note ? `<span class="review-opt-note">${note}</span>` : ''}</div>`;
    }).join('');

    return `<details class="review-item" ${isCorrect ? '' : 'open'}>
      <summary class="review-summary">
        <span class="review-status ${statusCls}" aria-hidden="true">${statusIcon}</span>
        <span class="review-summary-text">Câu ${number} · ${esc(q.prompt)}<small>Chương ${esc(ch ? ch.number : q.chapter)} · ${esc(q.topic)} · ${statusText} · Bạn chọn: ${chosenText}</small></span>
        <span class="review-chevron">${ICONS.chevron}</span>
      </summary>
      <div class="review-body">
        <p class="review-prompt">${esc(q.prompt)}</p>
        <div class="review-options">${optionsHtml}</div>
        <p class="review-answer-line">Đáp án đúng: ${esc(formatCorrectAnswer(q))}${isBlank ? ' · Bạn đã bỏ trống câu này.' : ''}</p>
        <p class="review-explain"><strong>Giải thích:</strong> ${esc(q.explanation)}</p>
      </div>
    </details>`;
  }

  function renderResult() {
    if (!lastResult) { navigate('home'); return; }
    const r = lastResult;
    const view = $('#view-result');
    const isExam = r.mode === 'exam';
    const isFinal = !!r.final;
    const pass = r.passed === true;
    const circumference = 2 * Math.PI * 62;
    const dash = circumference * (1 - Math.max(0, Math.min(100, r.scorePct)) / 100);

    let title = 'Hoàn thành bài luyện tập!';
    let sub = `Bạn trả lời đúng ${r.correct}/${r.total} câu. Xem lại phần giải thích bên dưới để củng cố kiến thức nhé.`;
    if (isExam) {
      title = pass ? 'Đạt yêu cầu!' : 'Chưa đạt — thử lại nhé!';
      const examName = isFinal ? 'bài thi cuối kỳ mô phỏng' : 'bài thi thử';
      sub = pass
        ? `Bạn đạt ${r.scorePct}%, vượt ngưỡng ${r.threshold}% của ${examName}.`
        : `Bạn đạt ${r.scorePct}%, dưới ngưỡng ${r.threshold}% của ${examName}. Xem kỹ các câu sai và thử lại sau khi ôn tập.`;
      if (r.autoSubmitted) sub += ' Bài được nộp tự động vì hết giờ.';
    } else if (r.scorePct >= 80) {
      title = 'Rất tốt!';
    } else if (r.scorePct >= 60) {
      title = 'Khá tốt!';
    } else {
      title = 'Cần ôn thêm một chút!';
    }

    let breakdownHtml = '';
    let breakdownTitle = 'Theo chương';
    if (isFinal) {
      breakdownTitle = 'Theo mục tiêu học tập (LO)';
      breakdownHtml = assessedBlueprintItems().map((item) => {
        const subset = r.items.filter((it) => DATA.byId.get(it.qid)?.lo === item.code);
        const good = subset.filter((it) => it.correct === true).length;
        return `<div class="breakdown-row">
          <div class="breakdown-row-top"><span><strong>${esc(item.code)}</strong> · ${esc(item.short || item.title)}</span><span>${good}/${subset.length} · ${pct(good, subset.length)}%</span></div>
          <div class="bar"><span style="width:${pct(good, subset.length)}%"></span></div>
        </div>`;
      }).join('');
    } else {
      const chapterIds = Array.from(new Set(r.items.map((it) => DATA.byId.get(it.qid)?.chapter).filter(Boolean))).sort((a, b) => a - b);
      breakdownHtml = chapterIds.map((chId) => {
        const subset = r.items.filter((it) => DATA.byId.get(it.qid)?.chapter === chId);
        const good = subset.filter((it) => it.correct === true).length;
        return `<div class="breakdown-row">
          <div class="breakdown-row-top"><span>${esc(chapterFullName(chId))}</span><span>${good}/${subset.length} · ${pct(good, subset.length)}%</span></div>
          <div class="bar"><span style="width:${pct(good, subset.length)}%"></span></div>
        </div>`;
      }).join('');
    }

    const incorrectCount = r.items.filter((it) => it.correct !== true).length;
    const correctCount = r.total - incorrectCount;

    const filterDefs = [
      { key: 'all', label: `Tất cả (${r.total})` },
      { key: 'incorrect', label: `Sai / bỏ trống (${incorrectCount})` },
      { key: 'correct', label: `Đúng (${correctCount})` },
    ];
    const filterChips = filterDefs.map((f) => chip(esc(f.label), resultFilter === f.key, `data-filter="${f.key}"`)).join('');

    let filtered = r.items.map((it, i) => ({ it, number: i + 1 }));
    if (resultFilter === 'incorrect') filtered = filtered.filter((x) => x.it.correct !== true);
    if (resultFilter === 'correct') filtered = filtered.filter((x) => x.it.correct === true);
    const reviewHtml = filtered.length
      ? filtered.map((x) => reviewItemHtml(r, x.it, x.number)).join('')
      : '<p class="empty-state">Không có câu hỏi nào trong nhóm này.</p>';

    const badges = [];
    badges.push(`<span class="badge ${isExam ? 'badge-mode-exam' : 'badge-mode-practice'}">${isFinal ? 'Thi cuối kỳ' : MODE_LABELS[r.mode]}</span>`);
    if (isExam) badges.push(`<span class="badge ${pass ? 'badge-good' : 'badge-bad'}">${pass ? 'Đạt' : 'Chưa đạt'} · ngưỡng ${r.threshold}%</span>`);
    if (isFinal) badges.push(`<span class="badge badge-neutral">${r.total} câu · ${Math.round((DATA.blueprint?.durationMin || 70))} phút</span>`);
    if (r.autoSubmitted) badges.push('<span class="badge badge-neutral">Hết giờ — tự động nộp</span>');
    badges.push(`<span class="badge badge-neutral">${esc(formatDateTime(r.date))}</span>`);

    view.innerHTML = `
      <div class="view-inner">
        <header class="page-head">
          <p class="eyebrow">${isFinal ? 'Kết quả thi cuối kỳ mô phỏng' : `Kết quả ${MODE_LABELS[r.mode].toLowerCase()}`}</p>
          <h1 id="result-title" class="page-title">${esc(isFinal ? 'Kết quả thi cuối kỳ' : isExam ? 'Kết quả bài thi thử' : 'Kết quả luyện tập')}</h1>
        </header>

        <section class="result-hero">
          <div class="ring-wrap" role="img" aria-label="Điểm số ${r.scorePct} phần trăm">
            <svg viewBox="0 0 150 150" width="150" height="150" aria-hidden="true">
              <circle class="ring-track" cx="75" cy="75" r="62" fill="none" stroke-width="11"/>
              <circle class="ring-value ${pass ? 'is-pass' : ''}" cx="75" cy="75" r="62" fill="none" stroke-width="11" stroke-linecap="round" stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="${dash.toFixed(1)}"/>
            </svg>
            <div class="ring-label"><strong>${r.scorePct}%</strong><small>${r.correct}/${r.total} đúng</small></div>
          </div>
          <div class="result-main">
            <h2 class="result-title">${esc(title)}</h2>
            <p class="result-sub">${esc(sub)}</p>
            <div class="result-badges">${badges.join('')}</div>
          </div>
        </section>

        <div class="result-stats">
          <div class="result-stat is-good"><b>${r.correct}</b><span>Đúng</span></div>
          <div class="result-stat ${r.wrong ? 'is-bad' : ''}"><b>${r.wrong}</b><span>Sai</span></div>
          <div class="result-stat"><b>${r.blank}</b><span>Bỏ trống</span></div>
          <div class="result-stat"><b>${esc(formatClock(r.durationSec))}</b><span>Thời gian</span></div>
        </div>

        <div class="result-cols">
          <section class="panel">
            <h2 class="panel-title">${breakdownTitle}</h2>
            <div class="breakdown">${breakdownHtml}</div>
          </section>
          <section class="panel">
            <h2 class="panel-title">Làm gì tiếp theo?</h2>
            <p class="muted" style="margin:0 0 12px;font-size:.92rem">${incorrectCount
              ? `Bạn còn ${incorrectCount} câu chưa đúng. Luyện lại ngay các câu này, hoặc ${isFinal ? 'làm một đề thi cuối kỳ mới' : 'làm một bộ mới'} để kiểm tra lại kiến thức.`
              : `Bạn đã trả lời đúng toàn bộ ${r.total} câu trong bài này. Hãy thử ${isFinal ? 'một đề thi cuối kỳ mới' : 'một bộ câu hỏi mới hoặc chế độ thi thử có tính giờ'}.`}</p>
            <div class="result-actions" style="margin-top:0">
              ${incorrectCount ? `<button type="button" class="btn btn-primary" data-action="retry-wrong">Luyện lại câu sai (${incorrectCount})</button>` : ''}
              ${isFinal ? `<button type="button" class="btn ${incorrectCount ? 'btn-ghost' : 'btn-primary'}" data-action="retry-final">Thi đề cuối kỳ mới</button>` : `<button type="button" class="btn ${incorrectCount ? 'btn-ghost' : 'btn-primary'}" data-action="go" data-route="practice">Luyện bộ mới</button>
              <button type="button" class="btn btn-ghost" data-action="go" data-route="exam">Thi thử</button>`}
              <button type="button" class="btn btn-ghost" data-action="go" data-route="home">Về trang chủ</button>
            </div>
          </section>
        </div>

        <div class="review-head">
          <div>
            <h2 class="section-title" style="font-size:1.5rem">Xem lại bài làm</h2>
            <p class="section-sub" style="margin-top:4px">Nhấn vào từng câu để mở/đóng phần giải thích. Câu sai được mở sẵn.</p>
          </div>
          <div class="filter-row" role="group" aria-label="Lọc câu hỏi xem lại">${filterChips}</div>
        </div>
        <div class="review-list">${reviewHtml}</div>
      </div>`;
  }

  function bindResultEvents() {
    const view = $('#view-result');
    view.addEventListener('click', async (e) => {
      const filterBtn = e.target.closest('[data-filter]');
      if (filterBtn) {
        resultFilter = filterBtn.dataset.filter;
        renderResult();
        return;
      }
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'go') { navigate(btn.dataset.route); return; }
      if (action === 'retry-final') { startFinalExam(); return; }
      if (action === 'retry-wrong' && lastResult) {
        const wrongItems = lastResult.items.filter((it) => it.correct !== true);
        if (!wrongItems.length) return;
        const qids = shuffle(wrongItems.map((it) => it.qid));
        const chapters = Array.from(new Set(qids.map((id) => DATA.byId.get(id).chapter))).sort((a, b) => a - b);
        beginNewSession(buildSession('practice', qids, {
          chapters, source: 'wrong', difficulty: 'all', threshold: PASS_DEFAULT, timeLimitSec: null,
        }));
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Sổ tay
  // ---------------------------------------------------------------------------
  function glossaryMatches(item, query) {
    if (!query) return true;
    const q = normalizeText(query);
    return normalizeText(item.term).includes(q) || normalizeText(item.definition).includes(q);
  }

  function renderHandbook() {
    const view = $('#view-handbook');
    const availableIds = DATA.available.map((c) => c.id);
    if (handbookTab == null || !availableIds.includes(handbookTab)) {
      handbookTab = availableIds[0] ?? null;
      handbookQuery = '';
    }
    const activeChapter = DATA.available.find((c) => c.id === handbookTab) || null;
    const hb = activeChapter ? DATA.handbook.get(activeChapter.id) : null;

    const tabsHtml = DATA.chapters.map((ch) => {
      const isAvailable = ch.status === 'available';
      if (!isAvailable) {
        return `<button type="button" class="tab-btn" disabled title="Chương này sẽ được biên soạn sau">Chương ${esc(ch.number)} · ${esc(ch.title)} <span class="tab-lock">sắp có</span></button>`;
      }
      return `<button type="button" class="tab-btn ${ch.id === handbookTab ? 'is-active' : ''}" data-hb-tab="${ch.id}" aria-pressed="${ch.id === handbookTab}">Chương ${esc(ch.number)} · ${esc(ch.title)}</button>`;
    }).join('');

    let contentHtml = '';
    if (activeChapter && hb) {
      const summaryHtml = (hb.summary || []).map((line) => `<li>${esc(line)}</li>`).join('');
      const rulesHtml = (hb.quickRules || []).map((rule) => `
        <div class="rule-card">
          <h3 class="rule-title">${esc(rule.title)}</h3>
          <ul class="rule-items">${(rule.items || []).map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        </div>`).join('');
      const glossary = hb.glossary || [];
      const filtered = glossary.filter((g) => glossaryMatches(g, handbookQuery));
      const glossaryHtml = filtered.length
        ? filtered.map((g) => `<div class="glossary-item"><span class="glossary-term">${esc(g.term)}</span><p class="glossary-def">${esc(g.definition)}</p></div>`).join('')
        : '<p class="empty-state glossary-empty">Không tìm thấy thuật ngữ nào khớp với “' + esc(handbookQuery) + '”.</p>';

      const pdfLinks = DATA.chapters.map((ch) => `<a class="pdf-link ${ch.id === activeChapter.id ? 'is-current' : ''}" href="${esc(ch.pdf)}" target="_blank" rel="noopener">Chương ${esc(ch.number)} · ${esc(ch.title)} ↗</a>`).join('');

      contentHtml = `
        <article class="handbook-card">
          <div class="hb-head">
            <div>
              <p class="eyebrow" style="margin-bottom:8px">Sổ tay chương ${esc(activeChapter.number)}</p>
              <h2>${esc(hb.title || activeChapter.title)}</h2>
              <p>${esc(activeChapter.fullTitle || '')}</p>
            </div>
            <a class="btn btn-ghost btn-sm" href="${esc(activeChapter.pdf)}" target="_blank" rel="noopener">Mở PDF gốc ↗</a>
          </div>

          <section class="hb-section">
            <h3 class="hb-section-title">Ý chính cần nhớ</h3>
            <ul class="summary-list-hb">${summaryHtml}</ul>
          </section>

          <section class="hb-section">
            <h3 class="hb-section-title">Quy tắc &amp; mô hình</h3>
            <div class="rules-grid">${rulesHtml}</div>
          </section>

          <section class="hb-section">
            <h3 class="hb-section-title">Thuật ngữ</h3>
            <div class="glossary-tools">
              <label class="sr-only" for="glossary-search">Tìm thuật ngữ</label>
              <input class="input" id="glossary-search" type="search" placeholder="Tìm thuật ngữ hoặc định nghĩa…" value="${esc(handbookQuery)}" autocomplete="off">
              <span class="muted" id="glossary-count" style="font-size:.84rem">Hiển thị ${filtered.length}/${glossary.length} thuật ngữ</span>
            </div>
            <div class="glossary-grid" id="glossary-grid">${glossaryHtml}</div>
          </section>

          <section class="hb-section">
            <h3 class="hb-section-title">Tài liệu PDF gốc</h3>
            <div class="pdf-list">${pdfLinks}</div>
          </section>
        </article>`;
    } else {
      contentHtml = '<p class="empty-state">Chưa có sổ tay cho chương nào. Hãy quay lại sau nhé.</p>';
    }

    view.innerHTML = `
      <div class="view-inner">
        <header class="page-head">
          <p class="eyebrow">Sổ tay ôn tập</p>
          <h1 id="handbook-title" class="page-title">Lý thuyết cô đọng, tra cứu nhanh</h1>
          <p class="page-lead">Tóm tắt ý chính, quy tắc – mô hình và thuật ngữ của cả 7 chương (1–6, 11), kèm liên kết tới file PDF gốc để tra cứu khi làm bài thi được dùng tài liệu giấy. Nội dung sổ tay được lưu trong <code>assets/data/handbook/</code>.</p>
        </header>
        <div class="tab-row" role="group" aria-label="Chọn chương">${tabsHtml}</div>
        ${contentHtml}
      </div>`;
  }

  function updateGlossary() {
    if (!handbookTab) return;
    const hb = DATA.handbook.get(handbookTab);
    if (!hb) return;
    const glossary = hb.glossary || [];
    const filtered = glossary.filter((g) => glossaryMatches(g, handbookQuery));
    const grid = $('#glossary-grid');
    const count = $('#glossary-count');
    if (grid) {
      grid.innerHTML = filtered.length
        ? filtered.map((g) => `<div class="glossary-item"><span class="glossary-term">${esc(g.term)}</span><p class="glossary-def">${esc(g.definition)}</p></div>`).join('')
        : '<p class="empty-state glossary-empty">Không tìm thấy thuật ngữ nào khớp với “' + esc(handbookQuery) + '”.</p>';
    }
    if (count) count.textContent = `Hiển thị ${filtered.length}/${glossary.length} thuật ngữ`;
  }

  function bindHandbookEvents() {
    const view = $('#view-handbook');
    view.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-hb-tab]');
      if (!tab || tab.disabled) return;
      handbookTab = Number(tab.dataset.hbTab);
      handbookQuery = '';
      renderHandbook();
    });
    view.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'glossary-search') {
        handbookQuery = e.target.value;
        updateGlossary();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Tiến độ
  // ---------------------------------------------------------------------------
  function renderProgress() {
    const view = $('#view-progress');
    const stats = overallStats();
    const acc = stats.accuracy == null ? '—' : `${stats.accuracy}%`;

    const masteryHtml = DATA.available.map((ch) => {
      const s = chapterStats(ch.id);
      return `<div class="mastery-row">
        <div class="mastery-row-top"><span>Chương ${esc(ch.number)} · ${esc(ch.title)}</span><span>${s.mastered}/${s.total} câu · ${s.pct}%</span></div>
        <div class="bar"><span style="width:${s.pct}%"></span></div>
      </div>`;
    }).join('');

    const attempts = store.attempts.slice(0, 15);
    const attemptsHtml = attempts.length
      ? `<div class="table-wrap"><table class="history-table">
          <thead><tr><th>Thời gian</th><th>Chế độ</th><th>Chương</th><th>Điểm</th><th>Thời lượng</th></tr></thead>
          <tbody>${attempts.map((a) => {
            const passBadge = a.mode === 'exam'
              ? ` <span class="badge ${a.passed ? 'badge-good' : 'badge-bad'}">${a.passed ? 'Đạt' : 'Chưa đạt'}</span>`
              : '';
            return `<tr>
              <td class="num" data-label="Thời gian">${esc(formatDateTime(a.date))}</td>
              <td data-label="Chế độ">${esc(modeLabelFor(a))}</td>
              <td data-label="Chương">${esc((a.chapters || []).map((id) => chapterName(id)).join(', '))}</td>
              <td class="num" data-label="Điểm"><span><strong>${a.scorePct}%</strong> (${a.correct}/${a.total})${passBadge}</span></td>
              <td class="num" data-label="Thời lượng">${esc(formatClock(a.durationSec || 0))}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>`
      : '<p class="empty-state">Chưa có lượt làm bài nào được ghi lại.</p>';

    const bookmarked = DATA.questions.filter((q) => isBookmarked(q.id));
    const bookmarkHtml = bookmarked.length
      ? `<div class="bookmark-list">${bookmarked.map((q) => `
          <div class="bookmark-item">
            <div><p>${esc(q.prompt)}</p><small>${esc(chapterFullName(q.chapter))} · ${esc(q.topic)}</small></div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="remove-bookmark" data-qid="${esc(q.id)}">Bỏ đánh dấu</button>
          </div>`).join('')}</div>
        <div class="result-actions"><button type="button" class="btn btn-primary" data-action="practice-bookmarks">Luyện các câu đã đánh dấu (${bookmarked.length})</button></div>`
      : '<p class="empty-state">Bạn chưa đánh dấu câu hỏi nào. Trong lúc làm bài, nhấn nút ★ hoặc phím M để đánh dấu những câu cần xem lại.</p>';

    view.innerHTML = `
      <div class="view-inner">
        <header class="page-head">
          <p class="eyebrow">Tiến độ học tập</p>
          <h1 id="progress-title" class="page-title">Bạn đang tiến bộ đến đâu?</h1>
          <p class="page-lead">Toàn bộ số liệu bên dưới được lưu cục bộ trên trình duyệt này — không gửi đi đâu cả. Dùng nút “Xóa dữ liệu học tập” ở cuối trang nếu muốn bắt đầu lại từ đầu.</p>
        </header>

        <section class="stats-strip" style="margin-top:0" aria-label="Tổng quan tiến độ">
          <div class="stat-card">
            <div class="stat-value">${stats.answered}<small>/${stats.total}</small></div>
            <div class="stat-label">Câu đã làm</div>
            <div class="stat-hint">Số câu hỏi khác nhau bạn đã từng trả lời</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${stats.mastered}<small>/${stats.total}</small></div>
            <div class="stat-label">Câu đã nắm</div>
            <div class="stat-hint">Đúng ở lần làm gần nhất</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${acc}</div>
            <div class="stat-label">Độ chính xác</div>
            <div class="stat-hint">${stats.seen ? `${stats.correct}/${stats.seen} lượt trả lời đúng` : 'Chưa có dữ liệu'}</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${stats.attempts}<small> lượt</small></div>
            <div class="stat-label">Bài đã hoàn thành</div>
            <div class="stat-hint">${stats.bookmarks} câu đang đánh dấu</div>
          </div>
        </section>

        <div class="progress-grid" style="margin-top:18px">
          <section class="panel">
            <h2 class="panel-title">Mức độ nắm theo chương</h2>
            <div class="mastery-list">${masteryHtml}</div>
            <p class="setup-note">“Đã nắm” = câu hỏi được trả lời đúng ở lần làm gần nhất. Thi cuối kỳ mô phỏng lấy ngẫu nhiên 60 câu theo ma trận LO; kết quả từng lần được lưu trong Lịch sử làm bài.</p>
          </section>
          <section class="panel">
            <h2 class="panel-title">Lịch sử làm bài</h2>
            ${attemptsHtml}
          </section>
        </div>

        <section class="panel" style="margin-top:18px">
          <h2 class="panel-title">Câu đã đánh dấu <span class="muted" style="font-family:var(--font-body);font-size:.85rem;font-weight:600">(${bookmarked.length})</span></h2>
          ${bookmarkHtml}
        </section>

        <div class="danger-zone">
          <div>
            <strong>Xóa toàn bộ dữ liệu học tập</strong>
            <small>Xóa tiến độ từng câu, câu đánh dấu, lịch sử làm bài và bài đang làm dở. Không thể hoàn tác.</small>
          </div>
          <button type="button" class="btn btn-danger btn-sm" data-action="reset-data">Xóa dữ liệu học tập</button>
        </div>
      </div>`;
  }

  function bindProgressEvents() {
    const view = $('#view-progress');
    view.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'remove-bookmark') {
        delete store.bookmarks[btn.dataset.qid];
        saveStore();
        renderProgress();
        showToast('Đã bỏ đánh dấu câu hỏi.');
      } else if (action === 'practice-bookmarks') {
        const pool = DATA.questions.filter((q) => isBookmarked(q.id));
        quickPracticeFromPool(pool, 'bookmarked');
      } else if (action === 'reset-data') {
        const ok = await confirmDialog({
          title: 'Xóa toàn bộ dữ liệu học tập?',
          body: 'Toàn bộ tiến độ, câu đánh dấu, lịch sử làm bài và bài đang làm dở sẽ bị xóa vĩnh viễn. Bạn có chắc chắn?',
          confirmLabel: 'Xóa tất cả',
          cancelLabel: 'Hủy',
          danger: true,
        });
        if (!ok) return;
        const savedSettings = normalizeSettings(store.settings);
        store = defaultStore();
        store.settings = savedSettings;
        saveStore();
        applyTheme();
        applyAudioSettings();
        session = null;
        saveSession();
        lastResult = null;
        saveResult();
        stopTimer();
        showToast('Đã xóa toàn bộ dữ liệu học tập.');
        renderProgress();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Gắn sự kiện & khởi động
  // ---------------------------------------------------------------------------
  function bindShellEvents() {
    $('#theme-toggle').addEventListener('click', toggleTheme);
    const soundBtn = $('#sound-toggle');
    if (soundBtn) soundBtn.addEventListener('click', toggleSound);
    const musicBtn = $('#music-toggle');
    if (musicBtn) musicBtn.addEventListener('click', toggleMusic);

    const audioToggle = $('#audio-settings-toggle');
    if (audioToggle) {
      audioToggle.addEventListener('click', () => {
        const panel = $('#audio-panel');
        setAudioPanel(!!(panel && panel.hidden));
      });
    }
    const audioClose = $('#audio-panel-close');
    if (audioClose) {
      audioClose.addEventListener('click', () => {
        setAudioPanel(false);
        audioToggle?.focus();
      });
    }
    const sfxRange = $('#sfx-volume');
    if (sfxRange) sfxRange.addEventListener('input', () => setChannelVolume('sfx', Number(sfxRange.value) / 100, true));
    const musicRange = $('#music-volume');
    if (musicRange) musicRange.addEventListener('input', () => setChannelVolume('music', Number(musicRange.value) / 100));

    document.addEventListener('pointerdown', (e) => {
      const panel = $('#audio-panel');
      if (!panel || panel.hidden) return;
      if (panel.contains(e.target) || audioToggle?.contains(e.target)) return;
      setAudioPanel(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const panel = $('#audio-panel');
      if (e.key === 'Escape' && panel && !panel.hidden) {
        setAudioPanel(false);
        audioToggle?.focus();
        return;
      }
      const dlg = $('#modal');
      if (dlg && dlg.open) return;
      const tag = (e.target && e.target.tagName ? e.target.tagName : '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;
      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        toggleSound();
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        toggleMusic();
      }
    });
    bindModal();
    bindSetupEvents('practice');
    bindSetupEvents('exam');
    bindQuizEvents();
    bindResultEvents();
    bindHandbookEvents();
    bindProgressEvents();
    bindKeyboard();

    $('#view-home').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.disabled) return;
      handleHomeAction(btn.dataset.action, btn);
    });
  }

  function renderLoadError(err) {
    const loading = $('#app-loading');
    if (!loading) return;
    loading.innerHTML = `
      <div class="load-error">
        <p class="eyebrow">Lỗi tải dữ liệu</p>
        <h1>Không đọc được ngân hàng câu hỏi</h1>
        <p>Trang web cần được chạy qua một web server tĩnh (HTTP/HTTPS) để tải các file JSON trong <code>assets/data/</code>. Nếu bạn mở trực tiếp file <code>index.html</code> bằng <code>file://</code>, trình duyệt sẽ chặn thao tác đọc JSON.</p>
        <p>Hãy chạy lệnh sau tại thư mục gốc của dự án rồi mở <code>http://localhost:8000</code>:</p>
        <pre>python3 -m http.server 8000</pre>
        <p class="muted">Chi tiết kỹ thuật: <code>${esc(String((err && err.message) || err))}</code></p>
      </div>`;
  }

  async function init() {
    applyTheme();
    bindShellEvents();
    applyAudioSettings();
    try {
      await loadData();
    } catch (err) {
      renderLoadError(err);
      return;
    }

    if (session && session.qids.some((id) => !DATA.byId.has(id))) {
      session = null;
      saveSession();
    }
    if (lastResult && lastResult.items.some((it) => !DATA.byId.has(it.qid))) {
      lastResult = null;
      saveResult();
    }

    const loading = $('#app-loading');
    if (loading) loading.hidden = true;

    window.addEventListener('hashchange', handleRoute);
    if (!location.hash) location.replace('#/home');
    else handleRoute();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
