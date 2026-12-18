/* LexiPath · 剑桥分级英语训练
   纯前端应用，学习数据保存在浏览器本地 localStorage。 */
(function () {
  'use strict';

  /* ================= 基础常量 ================= */
  const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const LEVEL_META = {
    A1: { name: '入门', en: 'Beginner', desc: '能理解并使用日常简单表达，完成基础自我介绍与简单问答。' },
    A2: { name: '基础', en: 'Elementary', desc: '能应对日常熟悉场景的简单交流，掌握高频生活词汇。' },
    B1: { name: '中级', en: 'Intermediate', desc: '能处理工作与学习中的常见话题，表达个人观点与经历。' },
    B2: { name: '中高级', en: 'Upper-Intermediate', desc: '能流畅讨论抽象话题，理解较复杂的文章与专业讨论。' },
    C1: { name: '高级', en: 'Advanced', desc: '能灵活运用语言进行学术与专业表达，理解隐含含义。' },
    C2: { name: '精通', en: 'Proficient', desc: '接近母语水平，能精确理解与表达复杂细微的意义。' }
  };
  const INTERVALS = [0, 1, 2, 4, 7, 15, 30, 60];
  /* 3 秒内答对＝特别熟：直接移出复习卡片，不再安排复习 */
  const RETIRE_MS = 3000;
  const DAY = 86400000;
  const MIN = 60000;
  const KEY = 'lexipath.state.v1';
  const SPEAK_SVG = '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';

  /* ================= 词库 ================= */
  const WORDS = [];
  const BY_ID = {};
  const BY_LEVEL = { A1: [], A2: [], B1: [], B2: [], C1: [], C2: [] };
  LEVELS.forEach((lv) => {
    (window.WORD_BANK[lv] || []).forEach((r) => {
      const id = String(r[0]).toLowerCase();
      if (BY_ID[id]) return;
      const w = { id, word: r[0], ipa: r[1], pos: r[2], topic: r[3], cn: r[4], ex: r[5], level: lv, li: LEVELS.indexOf(lv) };
      WORDS.push(w);
      BY_ID[id] = w;
      BY_LEVEL[lv].push(w);
    });
  });
  (window.COURSE_WORDS || []).forEach((r, i) => {
    const id = String(r[0]).toLowerCase();
    if (BY_ID[id]) {
      /* 主词库由 ECDICT 生成，缺例句；用课程词表里同名词的例句补全 */
      if (!BY_ID[id].ex && r[4]) BY_ID[id].ex = r[4];
      return;
    }
    const level = i % 2 === 0 ? 'A1' : 'A2';
    const w = { id: id, word: r[0], ipa: r[1], pos: r[2], topic: '高频基础', cn: r[3], ex: r[4], level: level, li: LEVELS.indexOf(level), cw: true };
    WORDS.push(w);
    BY_ID[id] = w;
    BY_LEVEL[level].push(w);
  });

  const TOPICS = [];
  WORDS.forEach((w) => { if (TOPICS.indexOf(w.topic) === -1) TOPICS.push(w.topic); });

  /* ================= 版本 ================= */
  /* 版本规则：日常改动不升版本号，所有改动都归在当前版本；
     只有在「代码备份」里点发布并成功打 tag 后，版本号才 +1（记录在本机数据里）。 */
  const APP_VERSION = '1.0.1';
  /* 构建标记：每次部署换一个，用于判断「打了 tag 之后代码是否又有改动」并刷新缓存 */
  const BUILD_ID = '20261218e';
  /* 历史版本快照：设置页只展示版本号下拉框，变更内容看 README / 代码仓 */
  const APP_VERSIONS = [
    { version: '1.0.1', path: '/versions/v1.0.1/index.html' },
    { version: '1.0.0', path: '/versions/v1.0.0/index.html' }
  ];

  /* ================= 存储 ================= */
  function defaultState() {
    return {
      v: 2, level: null, placed: false, words: {}, days: {}, streak: { count: 0, last: null },
      goal: 20, speechRate: 0.9, listenRate: 1, listenNotes: {}, exams: [], mistakes: {},
      course: { day: 1, done: {}, writing: {}, test: null, quiz: {} },
      profile: {}, profileHistory: [], focus: {}, plan: null, recentQ: [],
      gate: { ver: 1, days: {}, weeks: {}, stages: {} }, dailyLog: {},
      perf: {}, writeLog: [], speakLog: [], resume: null, metrics: {},
      meta: { version: '', lastReleased: '' },
      ai: { baseUrl: 'https://api.siliconflow.cn/v1', apiKey: '', model: 'Qwen/Qwen2.5-7B-Instruct' },
      sync: { token: '', gistId: '', user: '', lastSyncAt: 0 },
      repo: { path: '', branch: 'main', token: '', lastBackupAt: 0, taggedVersion: '', taggedBuild: '' },
      plan24: { goal: 'IELTS 7.0', months: 24, startDate: '', monthly: {} },
      updatedAt: 0
    };
  }
  let S = loadState();
  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const st = Object.assign(defaultState(), JSON.parse(raw));
        /* 兼容旧版本数据 */
        if (!st.profile || typeof st.profile !== 'object') st.profile = {};
        if (!Array.isArray(st.profileHistory)) st.profileHistory = [];
        if (!st.focus || typeof st.focus !== 'object') st.focus = {};
        if (!st.listenNotes || typeof st.listenNotes !== 'object') st.listenNotes = {};
        if (!st.listenRate) st.listenRate = 1;
        if (!Array.isArray(st.recentQ)) st.recentQ = [];
        if (!st.plan) st.plan = null;
        if (!st.gate || typeof st.gate !== 'object') st.gate = { ver: 1, days: {}, weeks: {}, stages: {} };
        if (!st.dailyLog || typeof st.dailyLog !== 'object') st.dailyLog = {};
        if (!st.ai || typeof st.ai !== 'object') st.ai = { baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', apiKey: '', model: '' };
        if (!st.sync || typeof st.sync !== 'object') st.sync = { token: '', gistId: '', user: '', lastSyncAt: 0 };
        if (!st.plan24 || typeof st.plan24 !== 'object') st.plan24 = { goal: 'IELTS 7.0', months: 24, startDate: '', monthly: {} };
        if (!st.plan24.startDate) st.plan24.startDate = todayStr();
        if (!st.plan24.monthly || typeof st.plan24.monthly !== 'object') st.plan24.monthly = {};
        if (!st.repo || typeof st.repo !== 'object') st.repo = { path: '', branch: 'main', token: '', lastBackupAt: 0 };
        if (st.repo.taggedVersion == null) st.repo.taggedVersion = '';
        if (st.repo.taggedBuild == null) st.repo.taggedBuild = '';
        /* 旧流程会在打 tag 后自动把版本号提前写成下一版；没有 taggedVersion 的记录属于旧数据，
           重置回代码版本，避免页面显示被提前抬高 */
        if (!st.repo.taggedVersion && st.meta && st.meta.version) st.meta.version = '';
        if (!st.perf || typeof st.perf !== 'object') st.perf = {};
        if (!st.meta || typeof st.meta !== 'object') st.meta = { version: '', lastReleased: '' };
        /* 版本回退：代码版本下调后（如撤销上一版），本机记录的版本号与已打 tag 不能高于代码版本，
           否则页面会一直显示旧的高版本，且无法重新为当前版本打 tag */
        if (st.meta.version && verNum(st.meta.version) > verNum(APP_VERSION)) st.meta.version = '';
        if (st.repo.taggedVersion && verNum(st.repo.taggedVersion) > verNum(APP_VERSION)) {
          st.repo.taggedVersion = '';
          st.repo.taggedBuild = '';
        }
        if (!st.words || typeof st.words !== 'object') st.words = {};
        /* 记忆系统 V2：首次加载迁移一次，迁移前保留原始备份（只备份一次，避免覆盖） */
        if (!st.wordsVer) {
          try { if (!localStorage.getItem(KEY + '.backup.v2')) localStorage.setItem(KEY + '.backup.v2', raw); } catch (e) { /* ignore */ }
          migrateWordsV2(st);
          st.wordsVer = 2;
        }
        if (!Array.isArray(st.writeLog)) st.writeLog = [];
        if (!Array.isArray(st.speakLog)) st.speakLog = [];
        if (!st.metrics || typeof st.metrics !== 'object') st.metrics = {};
        if (!('resume' in st)) st.resume = null;
        if (typeof st.updatedAt !== 'number') st.updatedAt = 0;
        return st;
      }
    } catch (e) { /* ignore */ }
    return defaultState();
  }
  function save(skipSync) {
    S.updatedAt = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
    if (!skipSync) scheduleSyncPush();
  }

  /* ================= 工具 ================= */
  function verNum(v) {
    return String(v || '').split('.').reduce((a, x) => a * 1000 + (Number(x) || 0), 0);
  }
  /* 当前工作版本：取代码版本与本机已发布版本中较大的一个 */
  function curVer() {
    const a = APP_VERSION;
    const b = (S.meta && S.meta.version) || '';
    return b && verNum(b) > verNum(a) ? b : a;
  }
  function bumpVer(v) {
    const p = String(v || '0.0.0').split('.').map((x) => Number(x) || 0);
    return p[0] + '.' + p[1] + '.' + ((p[2] || 0) + 1);
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  /* 毫秒时间戳 → 短日期，0/空返回「—」 */
  function fmtDate(ms) {
    if (!ms) return '—';
    const d = new Date(ms);
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function todayStr() { return dateStr(new Date()); }
  function fmtCN(d) { return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日'; }
  function parseDate(s) { const p = String(s || todayStr()).split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function addDaysStr(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return dateStr(d); }
  /* 课程第一周从周一开始，保证周一至周五新课、周六测验、周日休息 */
  function mondayOf(s) { const d = parseDate(s); const wd = d.getDay(); d.setDate(d.getDate() - (wd === 0 ? 6 : wd - 1)); return dateStr(d); }
  function monthStartStr(s) { const d = parseDate(s); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-01'; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function cam(word) { return 'https://dictionary.cambridge.org/dictionary/english/' + encodeURIComponent(String(word).toLowerCase()); }
  function userLi() { return S.level ? LEVELS.indexOf(S.level) : 0; }
  function dayRec(ds) {
    const k = ds || todayStr();
    if (!S.days[k]) S.days[k] = { nw: 0, rv: 0, c: 0, w: 0, xp: 0 };
    return S.days[k];
  }
  function ensureRec(w) {
    if (!S.words[w.id]) {
      S.words[w.id] = {
        box: 0, due: 0, seen: 0, correct: 0, wrong: 0, last: 0, first: Date.now(),
        state: 'learning', masteryLevel: 1, difficulty: 5, stability: 1, retrievability: 1,
        totalReviews: 0, independentRecallCount: 0, consecutiveCorrect: 0, lapses: 0,
        assistedCount: 0, fastRecallCount: 0, isFastMastered: false, masteredAt: 0, retired: 0,
        firstLearnedAt: Date.now(), lastReviewedAt: 0, nextReviewAt: 0,
        variantValidation: {}, reviewHistory: [], dayKey: '', dayCount: 0,
        familiarity: '', l4Step: 0, hardWord: false
      };
    }
    return S.words[w.id];
  }

  /* ================= 记忆系统 V2：迁移 ================= */
  /* 旧记录只有 box/due/seen/correct/wrong/last/first/retired；这里一次性映射为
     三态（learning / review / relearning）+ L1–L4，并保留全部旧字段以便回滚 */
  function migrateWordsV2(st) {
    const now = Date.now();
    const map = st.words || {};
    Object.keys(map).forEach((id) => {
      const r = map[id];
      if (!r || typeof r !== 'object') { delete map[id]; return; }
      const seen = r.seen || 0;
      const wrong = r.wrong || 0;
      let state = 'learning';
      let level = 1;
      if (r.retired) { state = 'review'; level = 4; }
      else if (wrong >= 3 && seen > 0) { state = 'relearning'; level = 1; }
      else if ((r.box || 0) >= 5) { state = 'review'; level = 3; }
      else if (seen > 0) { state = 'learning'; level = (r.box || 0) >= 3 ? 2 : 1; }
      r.state = r.state || state;
      r.masteryLevel = r.masteryLevel || level;
      r.difficulty = r.difficulty || 5;
      r.stability = r.stability || Math.max(1, r.box || 0);
      r.retrievability = r.retrievability == null ? 1 : r.retrievability;
      r.totalReviews = r.totalReviews == null ? seen : r.totalReviews;
      r.independentRecallCount = r.independentRecallCount == null ? (r.correct || 0) : r.independentRecallCount;
      r.consecutiveCorrect = r.consecutiveCorrect || 0;
      r.lapses = r.lapses == null ? wrong : r.lapses;
      r.assistedCount = r.assistedCount || 0;
      r.fastRecallCount = r.fastRecallCount || 0;
      r.isFastMastered = !!(r.isFastMastered || r.retired);
      r.masteredAt = r.masteredAt || (r.retired ? r.retired : 0);
      r.firstLearnedAt = r.firstLearnedAt || r.first || now;
      r.lastReviewedAt = r.lastReviewedAt || r.last || 0;
      if (!r.nextReviewAt) r.nextReviewAt = r.isFastMastered ? now + 60 * DAY : (r.due || 0);
      r.variantValidation = r.variantValidation || {};
      if (!Array.isArray(r.reviewHistory)) r.reviewHistory = [];
      r.dayKey = r.dayKey || '';
      r.dayCount = r.dayCount || 0;
      r.familiarity = r.familiarity || '';
      r.l4Step = r.l4Step || 0;
      r.hardWord = !!r.hardWord;
    });
  }

  /* ================= 记忆系统 V2：调度器 ================= */
  /* 所有复习排期都走这里；未来接入 FSRS 只需替换本函数 */
  const L4_STEPS = [60, 120, 240, 480];
  const L4_FIRST_DAYS = 60;
  const DAILY_RELEARN_MAX = 3;

  function masteryName(l) { return ({ 1: 'L1 初学', 2: 'L2 熟悉', 3: 'L3 熟练', 4: 'L4 精通' })[l] || 'L1 初学'; }
  function stateName(s) { return ({ learning: '新词学习', review: '长期复习', relearning: '遗忘重学' })[s] || '新词学习'; }

  function pushHistory(rec, before, ctx) {
    rec.reviewHistory = rec.reviewHistory || [];
    rec.reviewHistory.push({
      at: Date.now(),
      stateBefore: before.state, levelBefore: before.level,
      rating: ctx.rating, assisted: !!ctx.assisted, hintUsed: !!ctx.hintUsed,
      recallMs: ctx.recallMs == null ? null : Math.round(ctx.recallMs),
      totalMs: ctx.totalMs == null ? null : Math.round(ctx.totalMs),
      fast: !!ctx.fast, maintenance: !!ctx.maintenance,
      stateAfter: rec.state, levelAfter: rec.masteryLevel,
      nextReviewAt: rec.nextReviewAt
    });
    if (rec.reviewHistory.length > 30) rec.reviewHistory = rec.reviewHistory.slice(-30);
  }

  function scheduleWord(rec, rating, ctx) {
    ctx = ctx || {};
    const now = Date.now();
    const before = { state: rec.state || 'learning', level: rec.masteryLevel || 1 };
    const dk = todayStr();
    if (rec.dayKey !== dk) { rec.dayKey = dk; rec.dayCount = 0; }
    rec.dayCount = (rec.dayCount || 0) + 1;
    rec.totalReviews = (rec.totalReviews || 0) + 1;
    rec.lastReviewedAt = now;
    if (ctx.assisted) rec.assistedCount = (rec.assistedCount || 0) + 1;
    if (rating === 'again') rec.wrong = (rec.wrong || 0) + 1;
    /* 3 秒规则：独立、未看释义、≤3 秒且答对 */
    const fast = rating === 'good' && !!ctx.fast && !ctx.assisted;

    if (ctx.maintenance) {
      /* L4 熟词抽查：保持低频，只看表现调整下一次间隔 */
      const step = rec.l4Step || 1;
      if (rating === 'again') {
        rec.isFastMastered = false; rec.retired = 0; rec.masteredAt = 0;
        rec.masteryLevel = 1; rec.state = 'relearning'; rec.l4Step = 0;
        rec.lapses = (rec.lapses || 0) + 1; rec.consecutiveCorrect = 0;
        rec.nextReviewAt = now + 10 * MIN;
      } else if (fast) {
        rec.masteryLevel = 4; rec.isFastMastered = true;
        rec.consecutiveCorrect = (rec.consecutiveCorrect || 0) + 1;
        rec.fastRecallCount = (rec.fastRecallCount || 0) + 1;
        rec.independentRecallCount = (rec.independentRecallCount || 0) + 1;
        rec.correct = (rec.correct || 0) + 1;
        rec.l4Step = Math.min(L4_STEPS.length, step + 1);
        rec.nextReviewAt = now + L4_STEPS[Math.min(step, L4_STEPS.length - 1)] * DAY;
      } else {
        rec.masteryLevel = 4; rec.isFastMastered = true;
        rec.consecutiveCorrect = 0;
        rec.l4Step = Math.max(1, step - 1);
        rec.nextReviewAt = now + L4_STEPS[Math.max(0, rec.l4Step - 1)] * DAY;
      }
    } else if (fast) {
      /* 直接判定 L4 精通，退出每日队列 */
      rec.masteryLevel = 4; rec.isFastMastered = true; rec.masteredAt = now;
      rec.state = 'review'; rec.retired = now; rec.box = 8;
      rec.correct = (rec.correct || 0) + 1;
      rec.consecutiveCorrect = (rec.consecutiveCorrect || 0) + 1;
      rec.independentRecallCount = (rec.independentRecallCount || 0) + 1;
      rec.fastRecallCount = (rec.fastRecallCount || 0) + 1;
      rec.l4Step = 1;
      rec.stability = Math.max(rec.stability || 1, L4_FIRST_DAYS);
      rec.nextReviewAt = now + L4_FIRST_DAYS * DAY;
    } else if (rating === 'again') {
      rec.lapses = (rec.lapses || 0) + 1;
      rec.consecutiveCorrect = 0;
      rec.isFastMastered = false; rec.masteredAt = 0; rec.retired = 0; rec.l4Step = 0;
      rec.masteryLevel = 1; rec.state = 'relearning'; rec.box = 0;
      rec.stability = 1;
      rec.nextReviewAt = now + 10 * MIN;
      /* 当日重学超过上限：当天不再重复，进重点难词 */
      if (rec.dayCount > DAILY_RELEARN_MAX) {
        rec.nextReviewAt = now + DAY;
        rec.hardWord = true;
      }
    } else if (rating === 'hard') {
      rec.consecutiveCorrect = 0;
      const st = rec.state || 'learning';
      if (st === 'learning' || st === 'relearning') rec.nextReviewAt = now + 30 * MIN;
      else {
        const gap = Math.max(30 * MIN, (rec.nextReviewAt || now) - now);
        rec.nextReviewAt = now + Math.max(30 * MIN, gap * 0.6);
      }
      rec.retrievability = Math.min(1, (rec.retrievability || 0.8) * 0.9);
    } else {
      /* 普通 Good */
      rec.correct = (rec.correct || 0) + 1;
      rec.consecutiveCorrect = (rec.consecutiveCorrect || 0) + 1;
      if (!ctx.assisted) rec.independentRecallCount = (rec.independentRecallCount || 0) + 1;
      const st = rec.state || 'learning';
      if (st === 'learning') {
        rec.state = 'review';
        rec.masteryLevel = Math.max(2, rec.masteryLevel || 1);
        rec.nextReviewAt = now + DAY;
      } else if (st === 'relearning') {
        rec.state = 'review';
        rec.masteryLevel = Math.max(2, Math.min(3, rec.masteryLevel || 2));
        rec.nextReviewAt = now + DAY;
      } else {
        const gap = Math.max(DAY, (rec.nextReviewAt || now) - now);
        rec.nextReviewAt = now + Math.min(60 * DAY, gap * 1.8);
        if (rec.consecutiveCorrect >= 2 && (rec.masteryLevel || 1) < 3) rec.masteryLevel = 3;
        else if ((rec.masteryLevel || 1) < 2) rec.masteryLevel = 2;
      }
      rec.stability = Math.max(rec.stability || 1, Math.round(((rec.nextReviewAt - now) / DAY) * 10) / 10);
      rec.box = Math.min(7, (rec.box || 0) + 1);
    }
    rec.due = rec.nextReviewAt;
    rec.last = now;
    pushHistory(rec, before, Object.assign({}, ctx, { rating: rating, fast: fast }));
    return rec;
  }


  /* ================= 统计 ================= */
  /* 每日复习队列：排除 L4 熟词；优先级 relearning > learning > review，再按到期时间 */
  function dueWords() {
    const now = Date.now();
    const rank = (r) => (r.state === 'relearning' ? 0 : r.state === 'learning' ? 1 : 2);
    return WORDS.filter((w) => {
      const r = S.words[w.id];
      return r && (r.seen || 0) > 0 && !r.isFastMastered && (r.nextReviewAt || 0) <= now;
    }).sort((a, b) => {
      const ra = S.words[a.id]; const rb = S.words[b.id];
      const d = rank(ra) - rank(rb);
      return d !== 0 ? d : (ra.nextReviewAt || 0) - (rb.nextReviewAt || 0);
    });
  }
  /* L4 熟词维护：到抽查日才出现，不进入每日必做 */
  function maintenanceWords() {
    const now = Date.now();
    return WORDS.filter((w) => {
      const r = S.words[w.id];
      return r && r.isFastMastered && (r.nextReviewAt || 0) <= now;
    }).sort((a, b) => S.words[a.id].nextReviewAt - S.words[b.id].nextReviewAt);
  }
  function relearnWords() {
    const now = Date.now();
    return WORDS.filter((w) => {
      const r = S.words[w.id];
      return r && r.state === 'relearning' && !r.isFastMastered && (r.nextReviewAt || 0) <= now;
    });
  }
  function hardWords() {
    return WORDS.filter((w) => {
      const r = S.words[w.id];
      return r && (r.hardWord || (r.lapses || 0) >= 3);
    }).sort((a, b) => (S.words[b.id].lapses || 0) - (S.words[a.id].lapses || 0));
  }
  function masteryStats() {
    const out = { 1: 0, 2: 0, 3: 0, 4: 0, learning: 0, review: 0, relearning: 0 };
    Object.keys(S.words).forEach((id) => {
      const r = S.words[id];
      if (!r || !(r.seen || 0)) return;
      const lv = r.isFastMastered ? 4 : (r.masteryLevel || 1);
      out[lv] = (out[lv] || 0) + 1;
      if (r.state) out[r.state] = (out[r.state] || 0) + 1;
    });
    return out;
  }
  function masteredCount() {
    return Object.keys(S.words).filter((id) => S.words[id].isFastMastered || S.words[id].masteryLevel >= 4 || S.words[id].box >= 5).length;
  }
  function accStats() {
    let c = 0; let t = 0;
    Object.keys(S.words).forEach((id) => {
      const r = S.words[id];
      c += r.correct || 0;
      t += (r.correct || 0) + (r.wrong || 0);
    });
    return { pct: t ? Math.round((c / t) * 100) : 0, total: t };
  }
  function touchStreak() {
    const t = todayStr();
    if (S.streak.last === t) return;
    const y = dateStr(new Date(Date.now() - DAY));
    S.streak.count = S.streak.last === y ? (S.streak.count || 0) + 1 : 1;
    S.streak.last = t;
  }

  /* ================= 错题本 v2 ================= */
  /* 记忆曲线：基础间隔 1 / 2 / 4 / 7 / 15 天。
     连续答错会缩短间隔，连续答对 2 次以上会延长间隔；
     必须连续答对 3 次且达到第 5 轮才算掌握，不再靠一次答对。 */
  const MISTAKE_INTERVALS = [0, 1, 2, 4, 7, 15];

  /* 连续答对 5 次后进入「已掌握」，之后按 7 / 30 / 60 天低频抽查 */
  function isMastered(m) { return !!m.mastered || ((m.box || 0) >= 5 && (m.streak || 0) >= 5); }
  /* 单题掌握度 0–100：间隔轮次 55 + 连对 25 + 变式验证 20
     掌握度用于区分「完成任务/点过一遍」和「真正掌握」。 */
  function mistakeMastery(m) {
    if (!m) return 0;
    if (isMastered(m)) return 100;
    const box = Math.min(5, m.box || 0) / 5 * 55;
    const streak = Math.min(5, m.streak || 0) / 5 * 25;
    const ver = m.verified ? 20 : 0;
    return Math.round(box + streak + ver);
  }
  function mistakeList() {
    if (!S.mistakes) S.mistakes = {};
    return Object.keys(S.mistakes).map((k) => S.mistakes[k]);
  }
  function mistakeDue() {
    const now = Date.now();
    /* 已掌握的错题也会在 7 / 30 / 60 天到期时回来抽查 */
    return mistakeList().filter((m) => (m.due || 0) <= now)
      .sort((a, b) => (a.due || 0) - (b.due || 0));
  }
  function addMistake(e) {
    if (!S.mistakes) S.mistakes = {};
    const old = S.mistakes[e.key];
    logWrongEvent(e, !!old);
    const now = Date.now();
    if (old) {
      old.box = 0;
      old.due = now;
      old.last = now;
      old.wrong = (old.wrong || 0) + 1;
      old.wrongStreak = (old.wrongStreak || 0) + 1;
      old.streak = 0;
      /* 已掌握的题一旦又答错，立刻退回错题本 */
      old.mastered = false;
      old.masterStage = 0;
      old.verified = false;
      old.needVariant = false;
      Object.assign(old, e);
    } else {
      S.mistakes[e.key] = Object.assign({ box: 0, due: now, last: now, wrong: 1, right: 0, streak: 0, wrongStreak: 1, verified: false, needVariant: false, variants: 0 }, e);
    }
    /* 新错题先并入专项判断，再统一保存 */
    autoSyncFocus(true);
    S.planDirty = true;
    save();
  }
  function mistakeResult(key, ok, opt) {
    const m = S.mistakes && S.mistakes[key];
    if (!m) return;
    logReviewEvent(ok);
    recordPractice(m.skill || 'grammar', m.topic, ok);
    m.last = Date.now();
    /* 变式题答对才算真正理解：原题答对只算「记住答案」，隔天还要用新题验证 */
    if (ok && opt && opt.variant) {
      m.verified = true;
      m.verifiedAt = Date.now();
      m.variants = (m.variants || 0) + 1;
      m.needVariant = false;
    }
    if (ok) {
      m.right = (m.right || 0) + 1;
      m.streak = (m.streak || 0) + 1;
      m.wrongStreak = 0;
      if (isMastered(m)) {
        /* 已掌握：答对一次进入下一档低频抽查 */
        m.masterStage = Math.min(3, (m.masterStage || 1) + 1);
        m.due = Date.now() + (m.masterStage === 2 ? 30 : m.masterStage >= 3 ? 60 : 7) * DAY;
      } else {
        m.box = Math.min(5, (m.box || 0) + 1);
        /* 原题答对但还没用变式验证过：第二天必须用同知识点新题确认 */
        if (!opt || !opt.variant) {
          m.needVariant = !m.verified;
        }
        if (m.box >= 5 && m.streak >= 5) {
          m.mastered = true;
          m.masterStage = 1;
          m.due = Date.now() + 7 * DAY;
        } else {
          const base = MISTAKE_INTERVALS[Math.min(m.box, MISTAKE_INTERVALS.length - 1)];
          const f = m.streak >= 2 ? 1.5 : 1;
          const days = m.needVariant ? Math.min(1, base || 1) : Math.max(1, Math.round(base * f));
          m.due = Date.now() + Math.max(1, days) * DAY;
        }
      }
    } else {
      m.wrong = (m.wrong || 0) + 1;
      m.wrongStreak = (m.wrongStreak || 0) + 1;
      m.streak = 0;
      m.box = 0;
      m.mastered = false;
      m.masterStage = 0;
      m.verified = false;
      m.needVariant = false;
      m.due = Date.now();
    }
  }
  /* 错误原因分类：时态 / 词形 / 介词 / 拼写 / 理解 / 结构 / 表达 */
  const ERROR_RULES = [
    [/拼写|spell/i, '拼写'],
    [/时态|过去时|完成时|进行时|将来时|现在时|过去完成/, '时态'],
    [/介词|since|for \+|in on at/i, '介词'],
    [/名词|代词|形容词|副词|词形|复数|比较级|最高级|构词|单数/, '词形'],
    [/阅读|理解|推理|主旨|词义|态度|语气|作者/, '理解'],
    [/听力|听到|音频/, '听力'],
    [/搭配|句型|从句|语态|情态|主谓|倒装|虚拟|非谓语/, '结构']
  ];
  function classifyError(topic, why, kind, type) {
    if (kind === 'w' && type === 'spell') return '拼写';
    if (kind === 'r') return '理解';
    if (kind === 'l') return '听力';
    const text = String(topic || '') + ' ' + String(why || '');
    for (let i = 0; i < ERROR_RULES.length; i++) if (ERROR_RULES[i][0].test(text)) return ERROR_RULES[i][1];
    return kind === 't' ? '表达' : '结构';
  }
  function recordWordMistake(w, type) {
    addMistake({
      key: 'w:' + w.id + ':' + type, kind: 'w', wordId: w.id, type: type,
      skill: 'vocab', topic: '词汇 · ' + (w.topic || '基础'),
      errType: type === 'spell' ? '拼写' : '词义',
      reason: w.word + ' — ' + w.cn, level: w.level
    });
  }
  /* 语法 / 阅读 / 听力共用：通过 meta 传入技能与知识点，修复阅读、听力被误归为语法的问题 */
  function recordGrammarMistake(it, meta) {
    meta = meta || {};
    const skill = meta.skill || 'grammar';
    const kind = skill === 'reading' ? 'r' : skill === 'listening' ? 'l' : 'g';
    const topic = meta.topic || (kind === 'r' ? '阅读理解' : kind === 'l' ? '听力理解' : '综合语法');
    addMistake({
      key: kind + ':' + String(it[0]).slice(0, 80), kind: kind, skill: skill,
      topic: topic, errType: classifyError(topic, it[3], kind), reason: it[3] || '',
      q: it[0], opts: it[1].slice(), ans: it[2], why: it[3],
      level: meta.level || null, diff: meta.diff || null,
      audio: meta.audio || (it && it.audio) || (Array.isArray(it) && typeof it[4] === 'string' ? it[4] : null)
    });
    checkFocus(skill, topic, meta.level);
  }
  function recordTransMistake(it) {
    addMistake({
      key: 't:' + String(it[0]).slice(0, 80), kind: 't', skill: 'writing',
      topic: '中译英', errType: '表达', reason: it[1] || '',
      q: it[0], en: it[1], keys: it[2].slice()
    });
  }

  /* ================= 语音 ================= */
  let warnedSpeech = false;
  let lastAudio = null;
  function englishVoice() {
    const vs = ('speechSynthesis' in window && speechSynthesis.getVoices()) || [];
    /* 优先选择吐字清晰的语音，避免系统 SAPI 吞掉词首的 /s/ 等辅音 */
    const prefer = [
      /Google US English/i,
      /Microsoft (Aria|Jenny|Guy|Ana|Christopher|Eric)/i,
      /Samantha/i,
      /Google UK English/i,
      /en[-_]US/i,
      /en[-_]GB/i
    ];
    for (let i = 0; i < prefer.length; i++) {
      const v = vs.find((x) => prefer[i].test(x.name) || prefer[i].test(x.lang));
      if (v) return v;
    }
    return vs.find((x) => /^en/i.test(x.lang)) || null;
  }
  function isSingleWord(t) {
    return /^[A-Za-z][A-Za-z'’\-]*$/.test(String(t || '').trim());
  }
  /* 单个单词优先用在线发音：音频文件完整，不会像系统 TTS 那样吞掉词首辅音 */
  function speakWordOnline(word, rate, done) {
    try {
      if (speakStartTimer) { clearTimeout(speakStartTimer); speakStartTimer = null; }
      try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
      if (lastAudio) { try { lastAudio.pause(); } catch (e) { /* ignore */ } }
      const enc = encodeURIComponent(word);
      /* 英音、美音两条在线音源依次尝试，都不行再退回系统语音，尽量不吞词首辅音 */
      const srcs = [
        'https://dict.youdao.com/dictvoice?type=2&audio=' + enc,
        'https://dict.youdao.com/dictvoice?type=1&audio=' + enc
      ];
      let idx = 0;
      let doneCalled = false;
      const finish = function () {
        if (doneCalled) return;
        doneCalled = true;
        if (typeof done === 'function') done();
      };
      const next = function () {
        if (idx >= srcs.length) { ttsSpeak(word, rate, done); return; }
        const a = new Audio(srcs[idx++]);
        a.preload = 'auto';
        lastAudio = a;
        let moved = false;
        a.onended = finish;
        a.onerror = function () { if (!moved) next(); };
        try { a.playbackRate = Math.max(0.6, Math.min(1.3, Number(rate) || 1)); } catch (e) { /* ignore */ }
        const p = a.play();
        if (p && p.catch) p.catch(function () { if (!moved) next(); });
        setTimeout(function () {
          if (moved || doneCalled) return;
          if (a.paused || a.currentTime === 0) { moved = true; next(); }
        }, 1800);
      };
      next();
    } catch (e) {
      ttsSpeak(word, rate, done);
    }
  }
  /* 浏览器语音不可用时，用在线发音兜底，保证听力训练一定有声音 */
  function speakFallback(text, done) {
    try {
      try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
      if (lastAudio) { try { lastAudio.pause(); } catch (e) { /* ignore */ } }
      const url = 'https://dict.youdao.com/dictvoice?type=2&audio=' + encodeURIComponent(String(text));
      const a = new Audio(url);
      lastAudio = a;
      a.onended = typeof done === 'function' ? done : null;
      const p = a.play();
      if (p && p.catch) p.catch(() => {
        if (!warnedSpeech) { toast('发音播放被浏览器拦截，请先点击页面再试'); warnedSpeech = true; }
      });
    } catch (e) { /* ignore */ }
  }
  let speakTimer = null;
  let speakStartTimer = null;
  let lastSpeak = { text: '', at: 0 };
  function ttsSpeak(text, rate, done) {
    if (!text) return;
    const t = String(text);
    if (!('speechSynthesis' in window)) { speakFallback(t, done); return; }
    if (speakTimer) { clearTimeout(speakTimer); speakTimer = null; }
    try {
      const v = englishVoice();
      if (!v) { speakFallback(t, done); return; }
      const u = new SpeechSynthesisUtterance(t);
      u.lang = 'en-GB';
      u.rate = Math.min(rate || S.speechRate || 0.9, isSingleWord(t) ? 0.9 : 1.2);
      u.volume = 1;
      u.pitch = 1;
      u.voice = v;
      let started = false;
      let ended = false;
      u.onstart = function () {
        started = true;
        if (speakTimer) { clearTimeout(speakTimer); speakTimer = null; }
      };
      u.onend = function () {
        ended = true;
        if (typeof done === 'function') done();
      };
      u.onerror = function () { if (!started) speakFallback(t, done); };
      speechSynthesis.cancel();
      /* 取消后立刻 speak 会截掉词首辅音（如 smile 的 /s/）；部分浏览器 cancel 后会停在暂停态，先 resume 再留缓冲 */
      try { if (speechSynthesis.paused) speechSynthesis.resume(); } catch (e) { /* ignore */ }
      if (speakStartTimer) clearTimeout(speakStartTimer);
      speakStartTimer = setTimeout(function () {
        speakStartTimer = null;
        try {
          if (speechSynthesis.paused) speechSynthesis.resume();
          speechSynthesis.speak(u);
        } catch (e) { speakFallback(t, done); }
      }, 170);
      /* 仅当 3 秒内既没开始也没结束时才判定为静默失败，避免读到一半被在线发音打断造成重复 */
      speakTimer = setTimeout(function () {
        speakTimer = null;
        if (!started && !ended) speakFallback(t, done);
      }, 3000);
    } catch (e) {
      speakFallback(t, done);
    }
  }
  function speak(text, rate, done) {
    if (!text) return;
    const t = String(text);
    const now = Date.now();
    /* 400ms 内重复请求同一内容只朗读一次，避免多处触发叠加成重复播报 */
    if (lastSpeak.text === t && now - lastSpeak.at < 400) return;
    lastSpeak = { text: t, at: now };
    if (speakStartTimer) { clearTimeout(speakStartTimer); speakStartTimer = null; }
    /* 单个单词走在线音频，词首辅音更完整；失败自动退回系统语音 */
    if (isSingleWord(t)) { speakWordOnline(t.trim(), rate, done); return; }
    ttsSpeak(t, rate, done);
  }

  /* ================= 听力播放（倍速 / 单句循环 / 在线兜底） ================= */
  let listenTimer = null;
  let listenAudio = null;
  function listenRate() { return Number(S.listenRate) || 1; }
  function listenStop() {
    if (STUDY) STUDY.listenLoop = -1;
    if (speakStartTimer) { clearTimeout(speakStartTimer); speakStartTimer = null; }
    if (listenTimer) { clearTimeout(listenTimer); listenTimer = null; }
    if (listenAudio) { try { listenAudio.pause(); } catch (e) { /* ignore */ } listenAudio = null; }
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
  /*
   * 播放一句听力原文。单句播放与六维测评共用同一条 speak() 通路，
   * 避免两套播放器行为不一致；repeat=true 时按 STUDY.listenLoop 循环。
   */
  function playListen(text, i, repeat) {
    const t = String(text || '');
    if (!t) { toast('这句还没有音频文本'); return; }
    if (listenTimer) { clearTimeout(listenTimer); listenTimer = null; }
    const again = function () {
      if (!repeat || !STUDY || STUDY.listenLoop !== i) return;
      listenTimer = setTimeout(function () {
        if (STUDY && STUDY.listenLoop === i) playListen(t, i, true);
      }, 700);
    };
    speak(t, listenRate(), again);
  }
  function listenRateHint() {
    const acc = perfAccuracy('listening', 14);
    const lv = skillTargetLevel('listening');
    if (acc == null) return '听力档位 ' + lv + '；先从 0.8× 精听，听清每个词再提速';
    if (acc >= 85) return '听力档位 ' + lv + '，最近正确率 ' + acc + '%，可以试 1.2×';
    if (acc < 60) return '听力档位 ' + lv + '，最近正确率 ' + acc + '%，建议 0.6×/0.8× 逐句精听';
    return '听力档位 ' + lv + '，最近正确率 ' + acc + '%，建议 0.8×–1.0×';
  }
  function listenRateHtml() {
    const cur = listenRate();
    return '<div class="listen-speed"><span>播放速度</span><div class="seg small">' +
      [0.6, 0.8, 1, 1.2].map((r) => '<button data-act="listen-rate" data-v="' + r + '" class="' + (cur === r ? 'on' : '') + '">' + (r === 1 ? '1.0×' : r + '×') + '</button>').join('') +
      '</div><span class="hint">' + esc(listenRateHint()) + '</span></div>';
  }
  /* 错题强化里的倍速控制：与听力训练共用同一个播放速度 */
  function mkRateHtml() {
    const cur = listenRate();
    return '<div class="seg small mk-rate">' +
      [0.6, 0.8, 1, 1.2].map((r) => '<button data-act="mk-rate" data-v="' + r + '" class="' + (cur === r ? 'on' : '') + '">' + (r === 1 ? '1.0×' : r + '×') + '</button>').join('') +
      '</div>';
  }
  function listenToolsHtml(i, hasZh) {
    return '<div class="listen-tools">' +
      '<button class="btn btn-ghost btn-sm" data-act="listen-transcript" data-i="' + i + '">查看原文</button>' +
      (hasZh ? '<button class="btn btn-ghost btn-sm" data-act="reveal-s" data-i="' + i + '">中文</button>' : '') +
      '<button class="btn btn-ghost btn-sm" data-act="listen-loop" data-i="' + i + '">单句循环</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="listen-note" data-i="' + i + '">没听懂？记下来</button></div>';
  }
  function listenNoteHtml(i) {
    return '<div class="listen-note" id="lenote' + i + '" hidden>' +
      '<div class="ln-label">没听懂的原因（可多选一个主要原因）</div>' +
      '<div class="ln-chips">' + ['生词多', '连读弱', '语速快', '只听到部分'].map((r) =>
        '<button class="ln-chip" data-act="listen-reason" data-i="' + i + '" data-v="' + r + '">' + r + '</button>').join('') + '</div>' +
      '<input class="ln-words" id="lewords' + i + '" placeholder="没听懂的词，用逗号分隔（可留空）" />' +
      '<div class="ln-acts"><button class="btn btn-primary btn-sm" data-act="listen-save-note" data-i="' + i + '">保存到复习计划</button>' +
      '<span class="hint" id="lenote-msg' + i + '"></span></div></div>';
  }

  function testSound() {
    const v = englishVoice();
    speak('Hello, this is your English listening test. Listen carefully.', 0.9);
    toast(v ? '正在使用系统语音：' + v.name : '系统未安装英文语音，已切换到在线发音');
  }

  /* ================= 限时计时器 ================= */
  const CLOCK = { id: null, end: 0, el: null, onEnd: null };
  const TIME_LIMIT = { mcq: 60, vocab: 30, spell: 45, cloze: 45, listen: 45, flash: 30 };

  function fmtClock(sec) {
    const s = Math.max(0, Math.round(sec));
    return Math.floor(s / 60) + ':' + pad(s % 60);
  }
  function clockStart(seconds, elId, onEnd) {
    clockStop();
    const el = document.getElementById(elId);
    CLOCK.el = el;
    CLOCK.onEnd = onEnd;
    CLOCK.end = Date.now() + seconds * 1000;
    if (el) { el.hidden = false; el.classList.remove('warn'); }
    const tick = function () {
      const left = Math.max(0, Math.ceil((CLOCK.end - Date.now()) / 1000));
      if (el) {
        el.textContent = fmtClock(left);
        if (left <= 10) el.classList.add('warn');
      }
      if (left <= 0) {
        const fn = CLOCK.onEnd;
        clockStop();
        if (fn) fn();
      }
    };
    tick();
    CLOCK.id = setInterval(tick, 250);
  }
  function clockStop() {
    if (CLOCK.id) clearInterval(CLOCK.id);
    CLOCK.id = null;
    CLOCK.onEnd = null;
    if (CLOCK.el) CLOCK.el.hidden = true;
    CLOCK.el = null;
  }
  function clockUsed(startAt) {
    return startAt ? Math.max(1, Math.round((Date.now() - startAt) / 1000)) : 0;
  }

  /* ================= 回忆计时（3 秒规则用） ================= */
  /* 只统计「独立回忆」时间：查看释义期间暂停累计，看过释义后本题不再算独立回忆 */
  function resetRecallClock() {
    SESS.qStart = Date.now();
    SESS.pausedMs = 0;
    SESS.pauseAt = 0;
    SESS.assisted = false;
  }
  function pauseRecall() {
    if (SESS.pauseAt) return;
    SESS.pauseAt = Date.now();
    SESS.assisted = true;
  }
  function resumeRecall() {
    if (!SESS.pauseAt) return;
    SESS.pausedMs = (SESS.pausedMs || 0) + (Date.now() - SESS.pauseAt);
    SESS.pauseAt = 0;
  }
  function recallMs() {
    if (!SESS.qStart) return 99999;
    const end = SESS.pauseAt || Date.now();
    return Math.max(0, end - SESS.qStart - (SESS.pausedMs || 0));
  }

  /* ================= 真实学习时长 ================= */
  const TRACK = { active: false, last: 0, id: null, act: Date.now() };
  document.addEventListener('pointerdown', function () { TRACK.act = Date.now(); }, true);
  document.addEventListener('keydown', function () { TRACK.act = Date.now(); }, true);

  function trackFlush() {
    if (!TRACK.active) return;
    const now = Date.now();
    const gap = Math.min(30000, now - TRACK.last);
    TRACK.last = now;
    if (gap <= 0) return;
    if (document.visibilityState !== 'visible') return;
    if (now - TRACK.act > 120000) return; /* 超过 2 分钟无操作，不累计 */
    const r = dayRec(todayStr());
    r.sec = (r.sec || 0) + Math.round(gap / 1000);
    save();
    const el = document.getElementById('todayMin');
    if (el) el.textContent = Math.round((r.sec || 0) / 60);
  }
  function trackStart() {
    if (TRACK.active) return;
    TRACK.active = true;
    TRACK.last = Date.now();
    TRACK.act = Date.now();
    TRACK.id = setInterval(trackFlush, 10000);
  }
  function trackStop() {
    if (!TRACK.active) return;
    trackFlush();
    TRACK.active = false;
    clearInterval(TRACK.id);
    TRACK.id = null;
  }
  function todayMinutes() {
    const r = dayRec(todayStr());
    return Math.round((r.sec || 0) / 60);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') trackFlush();
    else { TRACK.last = Date.now(); TRACK.act = Date.now(); }
  });

  /* ================= 视图定义 ================= */
  const ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M13 3 5 14h6l-1 7 8-11h-6l1-7z"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9a5 5 0 0 1 5-5h8l-3-3M20 15a5 5 0 0 1-5 5H7l3 3"/></svg>',
    mistakes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 4v6l2-1.6L12 10V4"/><path d="M9 15l5 3M14 15l-5 3"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5z"/><path d="M8 7h8M8 11h6"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="4" width="16" height="17" rx="3"/><path d="M8 3v4M16 3v4M8 11h8M8 15h5"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
  };

  const VIEWS = [
    { id: 'goal', name: '两年总目标', sub: '雅思 7.0 · 24 个月路线 · 当前阶段与长期进度', icon: 'target' },
    { id: 'course', name: '当月课程', sub: '本月目标、课程安排与月度测试', icon: 'plan' },
    { id: 'dashboard', name: '今日必学', sub: '今天要做什么、到期复习与完成情况', icon: 'dashboard' },
    { id: 'train', name: '训练中心', sub: '自主选择知识点和能力专项训练', icon: 'bolt' },
    { id: 'review', name: '复习计划', sub: '到期复习与间隔记忆', icon: 'repeat' },
    { id: 'mistakes', name: '错题本', sub: '错题记录、高频错因与自动专项训练', icon: 'mistakes' },
    { id: 'words', name: '词汇库', sub: '词汇查询、学习与记忆', icon: 'book' },
    { id: 'test', name: '分级测试', sub: '初始诊断与阶段能力评估', icon: 'target' },
    { id: 'gate', name: '学习审核', sub: '检查任务完成质量和知识掌握程度', icon: 'target' },
    { id: 'profile', name: '学习档案', sub: '学习历史与个人能力档案', icon: 'chart' },
    { id: 'report', name: '学习报告', sub: '周报、月报与长期能力趋势', icon: 'chart' },
    { id: 'ai', name: 'AI 助手', sub: '答疑、语法讲解、翻译纠错与学习辅助', icon: 'bolt' },
    { id: 'settings', name: '设置', sub: '学习目标、AI 接口与发音设置', icon: 'gear' }
  ];

  const MODES = [
    { id: 'flash', tag: 'FLASHCARD', ch: '词', name: '新词学习', desc: '卡片记忆：看词回忆释义，按记忆程度安排下次复习。', bg: '#eef1ff', fg: '#3b5bdb' },
    { id: 'quiz', tag: 'QUIZ', ch: '测', name: '词义速测', desc: '中英双向四选一，快速检验词义掌握情况。', bg: '#e6fcf5', fg: '#0ca678' },
    { id: 'spell', tag: 'SPELLING', ch: '拼', name: '拼写挑战', desc: '根据中文释义与首字母提示，完整拼写单词。', bg: '#fff4e0', fg: '#b97700' },
    { id: 'listen', tag: 'LISTENING', ch: '听', name: '听音辨词', desc: '听发音选单词，强化音形对应与听力辨识。', bg: '#f3efff', fg: '#6741d9' },
    { id: 'cloze', tag: 'CLOZE', ch: '填', name: '例句填空', desc: '在真实例句中选出正确单词，理解语境用法。', bg: '#ffefe6', fg: '#c2410c' },
    { id: 'review', tag: 'REVIEW', ch: '复', name: '混合复习', desc: '间隔重复队列，多种题型混合巩固到期单词。', bg: '#e7f5ff', fg: '#1971c2' },
    { id: 'daily', tag: 'DAILY', ch: '日', name: '今日词汇', desc: '课程配套：10 个新词 + 到期复习。', bg: '#eef1ff', fg: '#3b5bdb' }
  ];
  function modeMeta(id) {
    const m = MODES.find((x) => x.id === id);
    if (m) return m;
    /* 复习页里的两个附加训练：不出现在训练中心卡片里 */
    if (id === 'maintenance') return { id: id, tag: 'MAINTENANCE', name: '熟词抽查', desc: 'L4 精通词低频抽查' };
    if (id === 'relearn') return { id: id, tag: 'RELEARN', name: '遗忘恢复', desc: '遗忘单词重新学习' };
    return MODES[0];
  }

  /* ================= 多维能力模型 ================= */
  /* 六项能力各自独立记录分数、等级与知识点，不再只有一个总等级 */
  const SKILLS = [
    { id: 'vocab', name: '词汇', short: '词', desc: '词义、拼写与语境用法', mode: 'flash' },
    { id: 'grammar', name: '语法', short: '语', desc: '时态、句型与语法结构', mode: 'grammar' },
    { id: 'listening', name: '听力', short: '听', desc: '音形对应与听力理解', mode: 'listen' },
    { id: 'reading', name: '阅读', short: '读', desc: '细节、推断与主旨理解', mode: 'reading' },
    { id: 'writing', name: '写作', short: '写', desc: '句子输出与篇章组织', mode: 'writing' },
    { id: 'speaking', name: '口语', short: '说', desc: '流利度与表达完整度', mode: 'speaking' }
  ];
  const SKILL_BY_ID = {};
  SKILLS.forEach((s) => { SKILL_BY_ID[s.id] = s; });

  function levelFromPercent(p) {
    return LEVELS[p >= 85 ? 5 : p >= 70 ? 4 : p >= 55 ? 3 : p >= 40 ? 2 : p >= 25 ? 1 : 0];
  }
  function monthKey(d) {
    const dt = d || new Date();
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1);
  }
  function ensureProfile(id) {
    if (!S.profile) S.profile = {};
    if (!S.profile[id]) S.profile[id] = { score: 0, level: null, attempts: 0, last: 0, topics: {} };
    const p = S.profile[id];
    if (!p.topics) p.topics = {};
    return p;
  }
  /* 记录一次能力测评：更新分数、等级、知识点正确率，并写入本月快照 */
  function recordSkill(id, res) {
    const p = ensureProfile(id);
    const lv = res.level || levelFromPercent(res.score || 0);
    p.score = Math.round(res.score || 0);
    p.level = lv;
    p.ability = res.ability != null ? res.ability : LEVELS.indexOf(lv);
    p.attempts = (p.attempts || 0) + 1;
    p.last = Date.now();
    const topics = res.topics || {};
    Object.keys(topics).forEach((t) => {
      const s = p.topics[t] || { right: 0, total: 0 };
      s.right += topics[t].right || 0;
      s.total += topics[t].total || 0;
      p.topics[t] = s;
    });
    S.exams = S.exams || [];
    S.exams.unshift({ date: Date.now(), skill: id, score: p.score, level: lv, correct: res.correct || 0, total: res.total || 0 });
    S.exams = S.exams.slice(0, 20);
    syncOverallLevel();
    snapshotMonth();
    S.planDirty = true;
    save();
    updateShell();
  }
  function syncOverallLevel() {
    const arr = SKILLS.map((s) => (S.profile && S.profile[s.id] && S.profile[s.id].level ? LEVELS.indexOf(S.profile[s.id].level) : null))
      .filter((x) => x !== null);
    if (!arr.length) return;
    const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
    S.level = LEVELS[clamp(Math.round(avg), 0, 5)];
    S.placed = true;
  }
  function snapshotMonth() {
    if (!Array.isArray(S.profileHistory)) S.profileHistory = [];
    const m = monthKey();
    let h = S.profileHistory.find((x) => x.month === m);
    if (!h) { h = { month: m, skills: {} }; S.profileHistory.push(h); }
    SKILLS.forEach((sk) => {
      const p = S.profile && S.profile[sk.id];
      if (p && p.level) h.skills[sk.id] = { score: p.score, level: p.level };
    });
    S.profileHistory.sort((a, b) => (a.month < b.month ? -1 : 1));
    S.profileHistory = S.profileHistory.slice(-12);
  }
  function skillLevel(id) {
    const p = S.profile && S.profile[id];
    return p && p.level ? p.level : null;
  }
  /* 汇总所有能力的薄弱知识点，分数越低越靠前 */
  function weakTopics(n) {
    const out = [];
    SKILLS.forEach((sk) => {
      const p = S.profile && S.profile[sk.id];
      if (!p || !p.topics) return;
      Object.keys(p.topics).forEach((t) => {
        const o = p.topics[t];
        if (!o.total) return;
        const pct = Math.round((o.right / o.total) * 100);
        if (pct < 75) out.push({ skill: sk.id, skillName: sk.name, topic: t, pct: pct, right: o.right, total: o.total });
      });
    });
    return out.sort((a, b) => a.pct - b.pct || b.total - a.total).slice(0, n || 6);
  }

  /* ================= 六维能力引擎 ================= */
  /* 每项能力同时保留两条证据：测评分数（低频、标准化）和日常练习正确率（高频、真实）。
     两者分开记录，合成后才作为「这项能力到底怎么样」的判断依据。 */
  function perfOf(id) {
    if (!S.perf || typeof S.perf !== 'object') S.perf = {};
    if (!S.perf[id]) S.perf[id] = { right: 0, total: 0, topics: {}, daily: {} };
    const p = S.perf[id];
    if (!p.topics) p.topics = {};
    if (!p.daily) p.daily = {};
    return p;
  }
  /* 每次真实作答都会调用：记录分项正确率、知识点正确率与每日趋势 */
  function recordPractice(skill, topic, ok) {
    if (!skill || !SKILL_BY_ID[skill]) return;
    const p = perfOf(skill);
    p.right += ok ? 1 : 0;
    p.total += 1;
    const t = topic || '综合练习';
    const o = p.topics[t] || (p.topics[t] = { right: 0, total: 0 });
    o.right += ok ? 1 : 0;
    o.total += 1;
    const ds = todayStr();
    const d = p.daily[ds] || (p.daily[ds] = { right: 0, total: 0 });
    d.right += ok ? 1 : 0;
    d.total += 1;
    const keys = Object.keys(p.daily).sort();
    if (keys.length > 30) keys.slice(0, keys.length - 30).forEach((k) => { delete p.daily[k]; });
  }
  function perfAccuracy(id, days) {
    const p = S.perf && S.perf[id];
    if (!p || !p.total) return null;
    if (!days) return Math.round((p.right / p.total) * 100);
    const cut = addDaysStr(todayStr(), -days + 1);
    let r = 0; let t = 0;
    Object.keys(p.daily || {}).forEach((k) => { if (k >= cut) { r += p.daily[k].right; t += p.daily[k].total; } });
    return t ? Math.round((r / t) * 100) : null;
  }
  /* 最近 7 天与再往前 7 天的正确率差，用于能力趋势 */
  function perfTrend(id) {
    const p = S.perf && S.perf[id];
    if (!p || !p.daily) return null;
    const cur = addDaysStr(todayStr(), -6);
    const prev = addDaysStr(todayStr(), -13);
    let a = 0; let at = 0; let b = 0; let bt = 0;
    Object.keys(p.daily).forEach((k) => {
      if (k >= cur) { a += p.daily[k].right; at += p.daily[k].total; }
      else if (k >= prev) { b += p.daily[k].right; bt += p.daily[k].total; }
    });
    if (!at || !bt) return null;
    return Math.round((a / at) * 100) - Math.round((b / bt) * 100);
  }
  /* 综合掌握度：测评 60% + 日常 40%；只有其中一项时直接使用该项 */
  function skillComposite(id) {
    const p = S.profile && S.profile[id];
    const pa = perfAccuracy(id);
    const ps = p && p.level ? p.score : null;
    if (ps == null && pa == null) return null;
    if (ps == null) return pa;
    if (pa == null) return ps;
    return Math.round(ps * 0.6 + pa * 0.4);
  }
  function skillCompositeLevel(id) {
    const c = skillComposite(id);
    return c == null ? null : levelFromPercent(c);
  }
  /* 动态难度：最近正确率高就上调一档，低就下调一档，避免一直做太简单或太难的题 */
  function skillTargetLevel(id) {
    let idx = 0;
    const p = S.profile && S.profile[id];
    if (p && p.level) idx = LEVELS.indexOf(p.level);
    else if (S.level) idx = LEVELS.indexOf(S.level);
    const acc = perfAccuracy(id, 14);
    const n = (S.perf && S.perf[id] && S.perf[id].total) || 0;
    if (acc != null && n >= 12) {
      if (acc >= 85) idx += 1;
      else if (acc < 55) idx -= 1;
    }
    return LEVELS[clamp(idx, 0, 5)];
  }
  function skillTargetDiff(id) { return clamp(LEVELS.indexOf(skillTargetLevel(id)) + 1, 1, 6); }
  /* 自适应抽题：目标档 70%、低一档 20%、高一档 10%，不足时用相近难度补齐 */
  function pickAdaptive(pool, targetDiff, n, diffOf) {
    const d = diffOf || ((x) => (x && x.diff != null ? x.diff : 3));
    const groups = { near: [], low: [], high: [] };
    (pool || []).forEach((x) => {
      const v = d(x);
      if (v === targetDiff) groups.near.push(x);
      else if (v < targetDiff) groups.low.push(x);
      else groups.high.push(x);
    });
    const nNear = Math.max(1, Math.round(n * 0.7));
    const nLow = Math.round(n * 0.2);
    const out = [];
    const take = (arr, k) => {
      shuffle(arr).forEach((x) => { if (out.length < n && k > 0 && out.indexOf(x) === -1) { out.push(x); k--; } });
    };
    take(groups.near, nNear);
    take(groups.low, nLow);
    take(groups.high, n - out.length);
    if (out.length < n) take(groups.near.concat(groups.low, groups.high), n - out.length);
    return out.slice(0, n);
  }
  /* 单项诊断：等级、测评/日常两条证据、趋势、建议难度、最弱知识点 */
  function skillDiagnosis(id) {
    const sk = SKILL_BY_ID[id];
    const p = S.profile && S.profile[id];
    const perf = S.perf && S.perf[id];
    const topics = [];
    const merge = (obj) => Object.keys(obj || {}).forEach((t) => {
      const o = obj[t];
      if (!o || !o.total || o.total < 2) return;
      const ex = topics.find((x) => x.topic === t);
      if (ex) { ex.right += o.right; ex.total += o.total; }
      else topics.push({ topic: t, right: o.right, total: o.total });
    });
    merge(p && p.topics);
    merge(perf && perf.topics);
    const weak = topics.map((x) => ({ topic: x.topic, pct: Math.round((x.right / x.total) * 100), total: x.total }))
      .filter((x) => x.pct < 80).sort((a, b) => a.pct - b.pct || b.total - a.total).slice(0, 3);
    const score = skillComposite(id);
    return {
      id: id, name: sk.name, score: score, level: skillCompositeLevel(id),
      assessed: !!(p && p.level), assessScore: p && p.level ? p.score : null,
      practice: perfAccuracy(id), practiceN: perf ? perf.total : 0, trend: perfTrend(id),
      targetLevel: skillTargetLevel(id), targetDiff: skillTargetDiff(id), weak: weak
    };
  }
  function abilityReport() {
    const list = SKILLS.map((s) => skillDiagnosis(s.id));
    const scored = list.filter((x) => x.score != null);
    return {
      list: list, assessed: list.filter((x) => x.assessed).length,
      weakest: scored.slice().sort((a, b) => (a.score || 0) - (b.score || 0))[0] || null,
      strongest: scored.slice().sort((a, b) => (b.score || 0) - (a.score || 0))[0] || null
    };
  }

  /* ================= 近期题目去重 ================= */
  /* 同一道题 3 天内不重复出现；变式题从同知识点其他题目中抽取 */
  const RECENT_DAYS = 3;
  function qKey(text) { return String(text == null ? '' : text).trim().slice(0, 70); }
  function isFresh(key) {
    const now = Date.now();
    const list = S.recentQ || [];
    for (let i = 0; i < list.length; i++) if (list[i].k === key && now - list[i].t < RECENT_DAYS * DAY) return false;
    return true;
  }
  function markAsked(key) {
    if (!key) return;
    if (!Array.isArray(S.recentQ)) S.recentQ = [];
    S.recentQ.push({ k: key, t: Date.now() });
    const cut = Date.now() - 30 * DAY;
    S.recentQ = S.recentQ.filter((x) => x.t > cut).slice(-400);
  }
  /* 优先取近期没出现过的题，数量不够时再用旧题补齐 */
  function pickFresh(pool, n) {
    if (!n || n <= 0) return [];
    const fresh = [];
    const stale = [];
    (pool || []).forEach((x) => { (isFresh(qKey(x[0])) ? fresh : stale).push(x); });
    return fresh.concat(stale).slice(0, n);
  }
  function pickFill(pool, n) {
    return pickFresh(pool, n);
  }

  /* ================= 专项训练（同一知识点连续出错触发） ================= */
  function activeFocus() {
    if (!S.focus) S.focus = {};
    const keys = Object.keys(S.focus).filter((k) => !S.focus[k].done);
    if (!keys.length) return null;
    keys.sort((a, b) => (S.focus[a].createdAt || 0) - (S.focus[b].createdAt || 0));
    return Object.assign({ key: keys[0] }, S.focus[keys[0]]);
  }
  /* 当前最弱且题库里有足够练习的知识点 */
  function weakestTopic() {
    const list = weakTopics(10);
    for (let i = 0; i < list.length; i++) {
      if (list[i].skill === 'vocab') continue;
      if (grammarIndex().filter((x) => x.topic === list[i].topic).length >= 3) return list[i];
    }
    return null;
  }
  function startWeakFocus(topic, skill) {
    if (!S.focus) S.focus = {};
    const key = 'weak:' + topic;
    S.focus[key] = { skill: skill || 'grammar', topic: topic, level: S.level || 'A2', wrong: 0, createdAt: Date.now(), done: false };
    save();
    openFocus(key);
  }
  function checkFocus(skill, topic, level) {
    if (!topic || skill === 'vocab') return;
    /* 只有题库里有足够同知识点练习时才安排专项，避免只讲一道题 */
    if (grammarIndex().filter((x) => x.topic === topic).length < 3) return;
    if (!S.focus) S.focus = {};
    const key = skill + ':' + topic;
    const exist = S.focus[key];
    if (exist && !exist.done) return;
    const related = mistakeList().filter((m) => m.topic === topic);
    const total = related.reduce((s, m) => s + (m.wrong || 0), 0);
    if (total < 3) return;
    S.focus[key] = { skill: skill, topic: topic, level: level || 'A2', wrong: total, createdAt: Date.now(), done: false };
    S.planDirty = true;
    save();
    toast('「' + topic + '」反复出错，已自动安排专项训练');
  }
  /* 按知识点查找已有专项（兼容 weak: 前缀，避免同一知识点重复建任务） */
  function focusForTopic(skill, topic) {
    if (!S.focus || !topic) return null;
    const keys = Object.keys(S.focus);
    for (let i = 0; i < keys.length; i++) {
      const f = S.focus[keys[i]];
      if (f && f.topic === topic && (f.skill || 'grammar') === (skill || 'grammar')) return { key: keys[i], item: f };
    }
    return null;
  }
  /* 高频错因与薄弱知识点自动并入专项训练：每次记录错题、启动应用时执行 */
  function autoSyncFocus(noSave) {
    if (!S.focus) S.focus = {};
    let added = 0;
    const stamp = Date.now();

    /* 1. 高频错因：同一技能下同类错因累计 ≥3 次，取出现最多的知识点 */
    const groups = {};
    mistakeList().forEach((m) => {
      const tag = m.aiTag || m.errType;
      if (!tag) return;
      const skill = m.skill || 'grammar';
      const gk = skill + '::' + tag;
      const g = groups[gk] || (groups[gk] = { skill: skill, tag: tag, count: 0, tmap: {} });
      g.count++;
      if (m.topic) g.tmap[m.topic] = (g.tmap[m.topic] || 0) + 1;
    });
    Object.keys(groups).forEach((gk) => {
      const g = groups[gk];
      if (g.count < 3) return;
      const topics = Object.keys(g.tmap).sort((a, b) => g.tmap[b] - g.tmap[a]);
      const topic = topics[0];
      if (!topic) return;
      const hit = focusForTopic(g.skill, topic);
      /* 已有未完成专项：只更新累计次数 */
      if (hit && !hit.item.done) {
        if (g.count > (hit.item.wrong || 0)) { hit.item.wrong = g.count; S.planDirty = true; }
        return;
      }
      /* 已完成过的专项，只有同类错因继续增加才重新打开 */
      if (hit && hit.item.done && g.count <= (hit.item.wrong || 0)) return;
      const key = hit ? hit.key : (g.skill + ':' + topic);
      S.focus[key] = {
        skill: g.skill, topic: topic, level: (hit && hit.item.level) || S.level || 'A2',
        wrong: g.count, createdAt: stamp, done: false, errTag: g.tag, auto: 'err'
      };
      added++;
    });

    /* 2. 薄弱知识点：历史正确率 < 75% 且已练过 ≥3 题，最多自动并入 3 个 */
    weakTopics(6).filter((w) => w.skill !== 'vocab' && w.total >= 3).slice(0, 3).forEach((w) => {
      if (focusForTopic(w.skill, w.topic)) return;
      /* 语法题或真实错题至少要有 3 道，保证专项能凑够一组练习 */
      const pool = Math.max(
        grammarIndex().filter((x) => x.topic === w.topic).length,
        mistakeList().filter((m) => m.topic === w.topic).length
      );
      if (pool < 3) return;
      S.focus[w.skill + ':' + w.topic] = {
        skill: w.skill, topic: w.topic, level: S.level || 'A2',
        wrong: 0, createdAt: stamp, done: false, auto: 'weak'
      };
      added++;
    });

    if (added) S.planDirty = true;
    if (added && !noSave) save();
    return added;
  }

  /* ================= 每日学习计划 ================= */
  const PLAN_TOTAL_MIN = 45;
  const BUSY_MIN = 30;
  const PLAN_VERSION = 11;
  const DAILY_MIN_REQUIRED = 45; /* 每日有效学习时长硬门槛：普通模式 45 分钟，忙碌模式 30 分钟 */

  /* 每日 45 分钟模板：主线 18 + 词汇 8 + 听力 8 + 巩固 11；写作按天隔日插入 */
  const MODULE_META = {
    g: { name: '主线课程', min: 18, desc: '当天知识点讲解 + 核心练习' },
    v: { name: '词汇', min: 8, desc: '新词 + 旧词复习' },
    l: { name: '听力', min: 8, desc: '短音频精听 + 理解题' },
    p: { name: '巩固练习', min: 11, desc: '改错 / 造句 / 翻译 / 短文' }
  };
  const MODULE_ORDER = ['g', 'v', 'l', 'p'];

  /* 当天需要拆成独立步骤的课程模块；周测 / 休息 / 月末 / 复盘日不拆 */
  function dayBlocks(d) {
    const k = planOf(d).k;
    if (k === 'l') return MODULE_ORDER.slice();
    if (k === 'v') return ['g'];
    return [];
  }
  /* 待完成的薄弱专项任务（按知识点去重，避免同一知识点重复出现） */
  function pendingFocusTasks() {
    if (!S.focus) return [];
    const seen = {};
    const out = [];
    Object.keys(S.focus).forEach((k) => {
      const f = S.focus[k];
      if (!f || f.done || seen[f.topic]) return;
      seen[f.topic] = 1;
      out.push(Object.assign({ key: k }, f));
    });
    out.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return out;
  }

  function nextBlockOf(d) {
    const p = planOf(d);
    if (p.k === 't') return 'test';
    if (p.k === 'r') return 'rest';
    if (p.k === 'q') return 'qz';
    if (p.k === 'v') return 'g';
    const b = blockState(d);
    for (let i = 0; i < MODULE_ORDER.length; i++) if (!b[MODULE_ORDER[i]]) return MODULE_ORDER[i];
    return MODULE_ORDER[0];
  }

  /* 核心任务（课程模块 / 到期复习 / 本周复习 / 测验）不允许跳过，是当天达标的底线 */
  const CORE_TASK_TYPES = { module: 1, course: 1, quiz: 1, mk: 1, word: 1, review: 1, write: 1 };
  function planTaskIsCore(t) { return !!(t && CORE_TASK_TYPES[t.type]); }
  /* 任务是否已处理完（完成或主动跳过），用于进度统计与顺序解锁 */
  function planTaskResolved(t) { return !!(t && (t.skipped || planTaskIsDone(t))); }

  /* 实时判断某条今日必学任务是否已完成（不依赖手动 t.done，避免状态不同步） */
  function planTaskIsDone(t) {
    if (!t) return false;
    if (t.type === 'module') return !!blockState(t.ref || currentDay())[t.block];
    if (t.type === 'quiz') {
      const r = gateDayRec(t.ref || currentDay());
      return !!(r && r.quizOk);
    }
    if (t.type === 'focus') {
      if (t.weak) return !!t.done;
      const f = (S.focus || {})[t.ref];
      return !!(f && f.done);
    }
    if (t.type === 'mk') return !!t.done || mistakeDue().length === 0;
    if (t.type === 'write') {
      const today = todayStr();
      return !!t.done || (Array.isArray(S.writeLog) && S.writeLog.some((x) => dateStr(new Date(x.date)) === today));
    }
    if (t.type === 'word') return !!t.done || dueWords().length === 0;
    if (t.type === 'review') return !!t.done || (weekNewWords().length === 0 && weekMistakes().length === 0 && hasWeekWriting());
    return !!t.done;
  }
  /* 本周范围（周一 00:00 起） */
  function weekRange() {
    const mon = parseDate(mondayOf(todayStr()));
    return [mon.getTime(), mon.getTime() + 7 * DAY];
  }
  function weekNewWords() {
    const r = weekRange();
    return WORDS.filter((w) => {
      const x = S.words[w.id];
      if (!x || !x.seen) return false;
      const t = x.first || x.last || 0;
      return t >= r[0] && t < r[1];
    });
  }
  function weekMistakes() {
    const r = weekRange();
    return Object.keys(S.mistakes || {}).map((k) => S.mistakes[k]).filter((m) => (m.last || 0) >= r[0] && (m.last || 0) < r[1]);
  }

  /* 今日必学清单顺序：到期复习 → 薄弱专项 → 词汇 → 语法 → 听力 → 阅读写作 → 今日测验
     没有到期内容就不安排，不凑数；薄弱的模块会自动加量。 */
  function buildPlanTasks(busy) {
    const tasks = [];
    const mk = mistakeDue().length;
    const wd = dueWords().length;
    const cd = currentDay();
    const p = planOf(cd);
    const blocks = dayBlocks(cd);
    const focusTasks = pendingFocusTasks();
    const weak = focusTasks.length ? null : weakestTopic();

    /* 1. 到期复习：先错题，再单词 */
    if (mk) tasks.push({ id: 'mk', type: 'mk', title: '复习到期错题', sub: mk + ' 道 · 按记忆曲线到期', min: busy ? 6 : 8, act: 'mk' });
    if (wd) tasks.push({ id: 'word', type: 'word', title: '复习到期单词', sub: wd + ' 个', min: busy ? 5 : 5, act: 'word' });

    /* 2. 薄弱专项：同一知识点只列一次 */
    const focusCut = busy ? 1 : 3;
    focusTasks.slice(0, focusCut).forEach((f) => {
      tasks.push({ id: 'focus-' + f.key, type: 'focus', title: '专项训练：' + f.topic, sub: '高频错因 / 薄弱点 · 同知识点变式练习', min: busy ? 6 : 15, act: 'focus', ref: f.key });
    });
    if (!focusTasks.length && weak) {
      tasks.push({ id: 'weak', type: 'focus', title: '薄弱点：' + weak.topic, sub: '历史正确率 ' + weak.pct + '% · 5 题专项', min: busy ? 6 : 15, act: 'weak', weak: true, topic: weak.topic, skill: weak.skill });
    }

    /* 2.5 周六：先复习本周新词与错题，再进入周测，二者都不可跳过 */
    if (p.k === 'q') {
      tasks.push({
        id: 'week-review', type: 'review', title: '本周复习',
        sub: '本周新词 ' + weekNewWords().length + ' 个 + 本周错题 ' + weekMistakes().length + ' 道 · 不可跳过',
        min: 10, act: 'week-review'
      });
    }

    /* 3. 今日课程模块（按科学顺序拆成独立步骤） */
    if (blocks.length) {
      const busyMinMap = { g: 9, v: 5, l: 5, p: 6 };
      blocks.forEach((bl) => {
        const m = MODULE_META[bl] || { name: '学习模块', min: 15, desc: '' };
        tasks.push({ id: 'module-' + bl, type: 'module', block: bl, title: m.name, sub: '第 ' + cd + ' 天 · ' + m.desc, min: busy ? (busyMinMap[bl] || 5) : m.min, act: 'module', ref: cd });
      });
      /* 写作不能长期缺失：学习日自动插入写作输出任务 */
      const wroteToday = Array.isArray(S.writeLog) && S.writeLog.some((x) => dateStr(new Date(x.date)) === todayStr());
      tasks.push({
        id: 'write', type: 'write', title: '写作输出',
        sub: wroteToday ? '今天已完成一次写作' : '写 3–5 句 / 一段短文 · 语法、词汇、结构反馈',
        min: busy ? 5 : 8, act: 'write'
      });
    } else {
      /* 周测验 / 休息日 / 月末测试 / 复盘日：保留单一课程任务 */
      const bl = nextBlockOf(cd);
      const sub = p.k === 'q' ? '本周综合测验 · 20 题（语法 12 + 词汇 8）' : p.k === 'r' ? '今天只休息，不补课' : p.k === 't' ? '月末综合测试 · 100 分制' : p.k === 'v' ? '复盘与下月计划' : '按模块推进';
      const singleMin = p.k === 'q' ? 30 : p.k === 'r' ? 5 : p.k === 't' ? 60 : 30;
      tasks.push({ id: 'course', type: 'course', title: '今日课程 · ' + (dayTitle(cd) || '学习'), sub: sub, min: busy ? Math.min(25, singleMin) : singleMin, act: 'course', ref: cd, block: bl, carry: true });
    }

    /* 4. 不再安排每日综合测验：巩固交给周六周测，日常只保留 4 个 30 分钟模块 */
    return tasks;
  }

  function ensureTodayPlan() {
    const t = todayStr();
    const dirty = !!S.planDirty || S.planV !== PLAN_VERSION;
    if (!S.plan || S.plan.date !== t || dirty) {
      const old = (S.plan && S.plan.tasks) || [];
      const busy = !!(S.plan && S.plan.busy);
      /* 只有“同一天内重建”才保留手动完成/跳过状态；
         跨天一律重新按实时记录判定，避免昨天的完成把今天全部标成已完成 */
      const sameDay = !!(S.plan && S.plan.date === t && S.planV === PLAN_VERSION);
      const doneType = {};
      const skipIds = {};
      if (sameDay) {
        old.forEach((x) => { if (x.done && x.type !== 'focus' && x.type !== 'module' && x.type !== 'quiz') doneType[x.type] = true; });
        old.forEach((x) => { if (x.skipped) skipIds[x.id] = true; });
      }
      const fresh = buildPlanTasks(busy);
      /* 未完成的新课不再硬塞进周测/休息日：周一到周五会按顺序自动顺延，
         周六优先周测、周日优先休息，避免计划断档或重复 */
      fresh.forEach((x) => { if (doneType[x.type]) x.done = true; });
      fresh.forEach((x) => { if (skipIds[x.id]) x.skipped = true; });
      S.plan = { date: t, busy: busy, tasks: fresh };
      S.planDirty = false;
      S.planV = PLAN_VERSION;
      save();
    }
    if (!S.plan.tasks) S.plan.tasks = [];
    return S.plan;
  }
  function planStats() {
    const p = ensureTodayPlan();
    let total = 0;
    let done = 0;
    let finished = 0;
    let skipped = 0;
    p.tasks.forEach((t) => {
      total += t.min || 0;
      if (planTaskIsDone(t)) { done += t.min || 0; finished++; }
      else if (t.skipped) { skipped++; finished++; }
    });
    return { total: total, done: done, all: p.tasks.length, finished: finished, skipped: skipped };
  }
  function completePlanTask(type) {
    const p = ensureTodayPlan();
    const t = p.tasks.find((x) => x.type === type && !x.done);
    if (t) { t.done = true; save(); }
  }
  function toggleBusy() {
    const p = ensureTodayPlan();
    const doneType = {};
    const skipIds = {};
    p.tasks.forEach((t) => {
      if (t.done && t.type !== 'module' && t.type !== 'quiz' && t.type !== 'focus') doneType[t.type] = true;
      if (t.skipped) skipIds[t.id] = true;
    });
    const busy = !p.busy;
    const tasks = buildPlanTasks(busy);
    tasks.forEach((t) => { if (doneType[t.type]) t.done = true; });
    tasks.forEach((t) => { if (skipIds[t.id]) t.skipped = true; });
    S.plan = { date: todayStr(), busy: busy, tasks: tasks };
    save();
    renderDashboard();
    toast(busy ? '已切换到 30 分钟忙碌模式：新课、词汇、听力、写作与到期复习都保留，只压缩单项时长' : '已恢复 45 分钟完整计划');
  }
  /* 开始第一项未处理的今日必学任务（hero “开始今日必学” 按钮） */
  function startNextPlanTask() {
    const p = ensureTodayPlan();
    const t = p.tasks.find((x) => !planTaskResolved(x));
    if (t) { startPlanTask(t.id); return; }
    toast('今天的必学任务都处理完了，去提交今日审核吧');
    switchView('gate');
  }
  /* 跳过非核心任务（复习 / 薄弱专项），核心任务与今日测验不可跳过 */
  function skipPlanTask(id) {
    const p = ensureTodayPlan();
    const t = p.tasks.find((x) => x.id === id);
    if (!t) return;
    if (planTaskIsCore(t)) { toast('核心任务不能跳过，完成它才能达标'); return; }
    if (planTaskIsDone(t)) { toast('这项已经完成了，无需跳过'); return; }
    t.skipped = true;
    save();
    renderDashboard();
    toast('已跳过：' + t.title + '，可随时恢复');
  }
  function unskipPlanTask(id) {
    const p = ensureTodayPlan();
    const t = p.tasks.find((x) => x.id === id);
    if (!t) return;
    t.skipped = false;
    save();
    renderDashboard();
    toast('已恢复：' + t.title);
  }
  function startPlanTask(id) {
    const p = ensureTodayPlan();
    const tasks = p.tasks;
    const idx = tasks.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const t = tasks[idx];
    if (planTaskIsDone(t)) { toast('这项今天已经完成了'); return; }
    if (t.skipped) { toast('这项已跳过，点「恢复」后才能开始'); return; }
    /* 按顺序学习：前面还有未处理项时，不能跳过 */
    for (let i = 0; i < idx; i++) {
      if (!planTaskResolved(tasks[i])) { toast('请按顺序先完成：' + tasks[i].title); return; }
    }
    if (t.type === 'mk') startMistakePractice();
    else if (t.type === 'word') openSession('review');
    else if (t.type === 'write') openWriteTrain();
    else if (t.type === 'review') openWeekReview();
    else if (t.type === 'focus') {
      if (t.weak) startWeakFocus(t.topic, t.skill);
      else openFocus(t.ref);
    } else if (t.type === 'module') {
      openStudy(t.ref, t.block);
    } else if (t.type === 'course') {
      if (t.block === 'test') openMonthTest();
      else openStudy(t.ref, t.block || 'g');
    } else if (t.type === 'quiz') {
      openGateTest('day', t.ref);
    } else openSession('flash');
  }

  /* ================= 外壳 ================= */
  let currentView = 'dashboard';

  function buildNav() {
    document.getElementById('nav').innerHTML = VIEWS.map((v) =>
      `<button class="nav-item ${v.id === 'dashboard' ? 'active' : ''}" data-act="nav" data-view="${v.id}">${ICONS[v.icon]}<span>${v.name}</span></button>`
    ).join('');
  }

  function updateShell() {
    const lv = S.level;
    document.getElementById('sideLevel').textContent = lv || '未测评';
    const ps = SKILLS.filter((s) => skillLevel(s.id)).map((s) => s.short + skillLevel(s.id)).join(' ');
    document.getElementById('sideSub').textContent = ps || (lv ? LEVEL_META[lv].name + ' · ' + LEVEL_META[lv].en : '先完成六维测评');
    document.getElementById('levelChip').textContent = lv ? '综合 ' + lv : '未分级';
    document.getElementById('streakChip').textContent = '连续 ' + (S.streak.count || 0) + ' 天';
    const rc = document.getElementById('roleChip');
    if (rc) {
      const admin = isAdmin();
      rc.textContent = !isAuthed() ? '只读' : admin ? '管理员' : '普通成员';
      rc.className = 'chip' + (admin ? ' chip-admin' : '');
      rc.title = admin ? '管理员：可上传代码并打 tag' : (isAuthed() ? '普通成员：不能上传代码' : '未登录');
    }
    document.getElementById('sideTest').textContent = lv ? '重新测评' : '前往测评';
    const av = document.getElementById('appVer');
    if (av) av.textContent = 'v' + curVer();
    const vc = document.getElementById('verChip');
    if (vc) vc.textContent = 'v' + curVer();
  }

  function switchView(name) {
    if (!VIEWS.some((v) => v.id === name)) name = 'dashboard';
    currentView = name;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
    const meta = VIEWS.find((v) => v.id === name);
    document.getElementById('pageTitle').textContent = meta.name;
    document.getElementById('pageSub').textContent = meta.sub;
    RENDER[name]();
    window.scrollTo({ top: 0 });
  }

  const RENDER = {
    goal: renderGoal,
    dashboard: renderDashboard,
    course: renderCourse,
    gate: renderGate,
    test: renderTest,
    profile: renderProfile,
    train: renderTrain,
    ai: renderAI,
    review: renderReview,
    mistakes: renderMistakes,
    words: renderWords,
    report: renderReport,
    settings: renderSettings
  };

  /* ================= 错题解析中心 ================= */
  function openWrongReview(title, rows) {
    const old = document.getElementById('wrongReviewMask');
    if (old) old.remove();
    rows = rows || [];
    const mask = document.createElement('div');
    mask.className = 'mask';
    mask.id = 'wrongReviewMask';
    mask.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" style="max-width:760px;width:100%">' +
        '<button class="icon-btn modal-close" data-act="review-close" aria-label="关闭">&#10005;</button>' +
        '<div class="card-head" style="margin-bottom:12px"><h3>' + esc(title) + '</h3>' +
          '<span class="hint">' + (rows.length ? '共 ' + rows.length + ' 道错题 · 已收录进错题本' : '全部答对，没有错题') + '</span></div>' +
        '<div class="review-list">' +
          (rows.length ? rows.map((r, i) =>
            '<div class="review-item">' +
              '<div class="ri-q">' + (i + 1) + '. ' + esc(r.stem) + '</div>' +
              '<div class="ri-row"><span class="ri-bad">你的答案：' + esc(r.your || '未作答') + '</span>' +
                '<span class="ri-ok">正确答案：' + esc(r.right) + '</span></div>' +
              (r.why ? '<div class="ri-why">' + esc(r.why) + '</div>' : '') +
            '</div>').join('') : '<p class="hint" style="padding:18px 0">这次没有错题，保持住。</p>') +
        '</div>' +
        '<div class="done-actions" style="justify-content:flex-end">' +
          '<button class="btn btn-soft" data-act="review-close">关闭</button>' +
          '<button class="btn btn-primary" data-act="review-mistakes">去错题本</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(mask);
    document.body.style.overflow = 'hidden';
  }
  function closeWrongReview() {
    const m = document.getElementById('wrongReviewMask');
    if (m) m.remove();
    document.body.style.overflow = '';
  }
  function toast(msg) {
    const box = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 1800);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2200);
  }

  /* 显示可关闭的错误信息 */
  function showError(title, message, details) {
    const overlay = document.createElement('div');
    overlay.className = 'error-overlay';
    overlay.innerHTML = `
      <div class="error-modal">
        <div class="error-header">
          <h3>${esc(title)}</h3>
          <button class="error-close" data-act="close-error">×</button>
        </div>
        <div class="error-body">
          <p>${esc(message)}</p>
          ${details ? `<div class="error-details"><pre>${esc(details)}</pre></div>` : ''}
        </div>
        <div class="error-footer">
          <button class="btn btn-primary" data-act="close-error">关闭</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    
    // 添加点击关闭事件
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay || e.target.dataset.act === 'close-error') {
        document.body.removeChild(overlay);
      }
    });
  }

  /* ================= 仪表盘 ================= */
  function statCard(label, value, unit, foot) {
    return `<div class="stat"><div class="stat-label">${label}</div><div class="stat-value">${value}${unit ? '<small>' + unit + '</small>' : ''}</div><div class="stat-foot">${foot}</div></div>`;
  }

  function taskRow(title, cur, target, cls) {
    const pct = target ? Math.min(100, Math.round((cur / target) * 100)) : 0;
    return `<div class="task-row">
      <div class="task-icon ${cls}">${title.slice(0, 1)}</div>
      <div class="task-body">
        <div class="task-title"><span>${title}</span><span>${cur} / ${target}</span></div>
        <div class="bar"><div class="bar-fill ${cls === 'green' ? 'green' : ''}" style="width:${pct}%"></div></div>
      </div>
    </div>`;
  }

  function activityChart(n) {
    const arr = [];
    for (let i = n - 1; i >= 0; i--) {
      const dt = new Date(Date.now() - i * DAY);
      const r = S.days[dateStr(dt)];
      arr.push({ label: (dt.getMonth() + 1) + '/' + dt.getDate(), v: r ? r.nw + r.rv : 0, today: i === 0, show: i % 2 === 0 || i === 0 });
    }
    const max = Math.max(6, Math.max.apply(null, arr.map((a) => a.v)));
    return '<div class="chart">' + arr.map((a) =>
      `<div class="chart-col ${a.today ? 'today' : ''}" title="${a.label} · ${a.v} 词">
        <div class="chart-bar" style="height:${Math.max(3, Math.round((a.v / max) * 100))}%"></div>
        <div class="chart-x">${a.show ? a.label : ''}</div>
      </div>`).join('') + '</div>';
  }

  function masteryBlock() {
    return LEVELS.map((lv) => {
      const list = BY_LEVEL[lv];
      let done = 0; let learn = 0;
      list.forEach((w) => {
        const r = S.words[w.id];
        if (r && r.seen > 0) { if (r.box >= 5) done++; else learn++; }
      });
      const p1 = (done / list.length) * 100;
      const p2 = (learn / list.length) * 100;
      return `<div class="mastery-row">
        <span class="lv-pill lv-${lv}">${lv}</span>
        <div class="mastery-bar"><i class="m-done" style="width:${p1}%"></i><i class="m-learn" style="width:${p2}%"></i></div>
        <span class="mastery-num">${done}/${list.length}</span>
      </div>`;
    }).join('');
  }

  function recommendBlock(due) {
    const items = [];
    if (due > 0) items.push({ ch: '复', bg: '#e6fcf5', fg: '#0ca678', name: '到期复习', sub: due + ' 个词已到复习时间', mode: 'review' });
    items.push({ ch: '词', bg: '#eef1ff', fg: '#3b5bdb', name: '新词学习', sub: '按 ' + (S.level || 'A1') + ' 级词表推进', mode: 'flash' });
    items.push({ ch: '听', bg: '#f3efff', fg: '#6741d9', name: '听音辨词', sub: '巩固音形对应，提升听力', mode: 'listen' });
    return items.map((it) => `<div class="list-row">
      <div style="display:flex;align-items:center;gap:12px">
        <div class="task-icon" style="background:${it.bg};color:${it.fg}">${it.ch}</div>
        <div><div style="font-weight:600">${it.name}</div><div class="muted" style="font-size:12px">${it.sub}</div></div>
      </div>
      <button class="btn btn-soft btn-sm" data-act="start" data-mode="${it.mode}">开始</button>
    </div>`).join('');
  }

  function planTaskRow(t, i) {
    const done = planTaskIsDone(t);
    const skipped = !done && !!t.skipped;
    const core = planTaskIsCore(t);
    let acts;
    if (done) {
      acts = '<button class="btn btn-sm btn-ghost" disabled>已完成</button>';
    } else if (skipped) {
      acts = '<button class="btn btn-sm btn-ghost" data-act="plan-unskip" data-id="' + t.id + '">恢复</button>';
    } else {
      acts = '<button class="btn btn-sm btn-soft" data-act="plan-start" data-id="' + t.id + '">开始</button>';
      if (!core) acts += '<button class="btn btn-sm btn-ghost" data-act="plan-skip" data-id="' + t.id + '">跳过</button>';
    }
    const tag = skipped ? '<em class="plan-tag skip">已跳过</em>' : '';
    return `<div class="plan-task ${done ? 'done' : ''} ${skipped ? 'skipped' : ''}">
      <span class="plan-task-idx">${done ? '✓' : skipped ? '–' : i + 1}</span>
      <div class="plan-task-main">
        <div class="plan-task-title">${esc(t.title)}${t.carryLabel ? '<em>' + esc(t.carryLabel) + '</em>' : ''}${tag}</div>
        <div class="plan-task-sub">${esc(t.sub || '')} · 约 ${t.min} 分钟${core ? '' : ' · 可跳过'}</div>
      </div>
      <div class="plan-task-acts">${acts}</div>
    </div>`;
  }

  /* 最近 14 天反复出错的知识点（>=3 次），且尚未在专项队列里 */
  function recentErrorPatterns() {
    const map = {};
    Object.keys(S.dailyLog || {}).forEach((ds) => {
      const log = S.dailyLog[ds];
      if (!log || !log.wrong) return;
      log.wrong.forEach((w) => {
        if (!w || !w.topic || w.skill === 'vocab') return;
        const skill = w.skill || 'grammar';
        const key = skill + ':' + w.topic;
        if (!map[key]) map[key] = { topic: w.topic, skill: skill, count: 0 };
        map[key].count++;
      });
    });
    return Object.keys(map).map((k) => map[k])
      .filter((x) => x.count >= 3 && !focusForTopic(x.skill, x.topic))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }
  function abilityRows() {
    const rep = abilityReport();
    return rep.list.map((d) => {
      const lv = d.level;
      const score = d.score || 0;
      return `<div class="ability-row">
        <span class="ability-name">${d.name}</span>
        ${lv ? '<span class="lv-pill lv-' + lv + '">' + lv + '</span>' : '<span class="ability-none">未测</span>'}
        <div class="bar"><div class="bar-fill" style="width:${Math.min(100, score)}%"></div></div>
        <span class="ability-score">${lv ? score : '—'}</span>
        <span class="ability-target" title="自适应练习的目标难度">${d.score != null ? '练 ' + d.targetLevel : ''}</span>
      </div>`;
    }).join('');
  }

  /* 首页：AI 学情提醒（连续出错的点主动推送） */
  function coachBannerHtml() {
    const pats = recentErrorPatterns();
    if (!pats.length) return '';
    const first = pats[0];
    return `<div class="card coach-banner">
      <div class="cb-left">
        <span class="cb-tag coach">学情提醒</span>
        <h3>发现你在「${esc(first.topic)}」反复出错${pats.length > 1 ? '，另有 ' + (pats.length - 1) + ' 个薄弱点' : ''}</h3>
        <p class="muted">最近记录里这个知识点错误 ${first.count} 次。系统已把它排进专项，建议先看讲解再做同知识点变式题，最后用新题验证是否真正理解。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary" data-act="suggest-focus" data-topic="${esc(first.topic)}" data-skill="${esc(first.skill)}">开始专项</button>
        <button class="btn btn-soft" data-act="ai-tutor">AI 学情诊断</button>
      </div>
    </div>`;
  }
  /* 断点续学：今天离开时停在哪个模块，回来一键继续 */
  function resumeBannerHtml() {
    const r = S.resume;
    if (!r || r.date !== todayStr()) return '';
    const name = MODULE_META[r.block] ? MODULE_META[r.block].name : (r.block === 'l' ? '听力' : r.block === 'p' ? '巩固练习' : '课程');
    const done = blockState(r.day)[r.block];
    if (done) return '';
    return `<div class="card resume-banner">
      <div class="cb-left">
        <span class="cb-tag resume">断点续学</span>
        <h3>上次停在第 ${r.day} 天 · ${esc(name)}</h3>
        <p class="muted">不用从头开始，继续上次的位置即可；任务按天重建，昨天没做完的内容不会堆到今天。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary" data-act="resume">继续上次</button>
        <button class="btn btn-ghost" data-act="go" data-view="dashboard">回到今日必学</button>
      </div>
    </div>`;
  }

  /* ================= 两年总目标 ================= */
  const PLAN24_STAGES = [
    { id: 1, name: '英语基础重建', from: 1, to: 6, desc: '基础词汇、语法、句子结构和基础听读能力', target: 'A2–B1' },
    { id: 2, name: '综合能力提升', from: 7, to: 12, desc: '四科综合训练，扩大阅读与听力输入', target: 'B1–B2' },
    { id: 3, name: '中高级能力训练', from: 13, to: 18, desc: '长难句、学术阅读、写作结构与口语表达', target: 'B2–C1' },
    { id: 4, name: '雅思专项备考', from: 19, to: 24, desc: '听说读写四项题型与模考冲刺', target: 'IELTS 7.0' }
  ];
  function plan24MonthNo() {
    const start = parseDate((S.plan24 && S.plan24.startDate) || todayStr());
    const now = new Date();
    const m = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth()) + 1;
    return clamp(m, 1, 24);
  }
  function plan24Stage(month) {
    return PLAN24_STAGES.find((s) => month >= s.from && month <= s.to) || PLAN24_STAGES[0];
  }
  function monthMinutes() {
    const prefix = todayStr().slice(0, 7);
    return Object.keys(S.days || {}).filter((k) => k.slice(0, 7) === prefix)
      .reduce((s, k) => s + Math.round((S.days[k].sec || 0) / 60), 0);
  }
  function renderGoal() {
    const p24 = S.plan24 || {};
    const month = plan24MonthNo();
    const stage = plan24Stage(month);
    const lessonNodes = [];
    for (let d = 1; d <= 30; d++) if (planOf(d).k === 'l') lessonNodes.push(d);
    const lessonsDone = lessonNodes.filter(dayComplete).length;
    const quizDone = [6, 13, 20, 27].filter(dayComplete).length;
    const testScore = CS().test ? CS().test.score : null;
    const monthMin = monthMinutes();
    const hist = (S.profileHistory || []).slice();
    const curM = monthKey();
    const cur = hist.find((h) => h.month === curM);
    const prev = hist.filter((h) => h.month < curM).sort((a, b) => (a.month < b.month ? -1 : 1)).pop();
    const skillsHtml = SKILLS.map((sk) => {
      const now = (cur && cur.skills[sk.id]) ||
        (S.profile[sk.id] && S.profile[sk.id].level ? { level: S.profile[sk.id].level, score: S.profile[sk.id].score } : null);
      const before = prev && prev.skills ? prev.skills[sk.id] : null;
      const lv = now ? now.level : null;
      const diff = now && before ? (LEVELS.indexOf(now.level) - LEVELS.indexOf(before.level)) : 0;
      return '<div class="list-row"><div style="display:flex;align-items:center;gap:10px"><b>' + sk.name + '</b>' +
        (lv ? '<span class="lv-pill lv-' + lv + '">' + lv + '</span>' : '<span class="ability-none">未测</span>') +
        '</div><span class="muted" style="font-size:12px">' +
        (diff > 0 ? '较上月 ↑' + diff + ' 级' : diff < 0 ? '较上月 ↓' + Math.abs(diff) + ' 级' : (now ? '与上月持平' : '完成测评后记录')) +
        '</span></div>';
    }).join('');
    const weak = weakTopics(3);
    const stageHtml = PLAN24_STAGES.map((s) => {
      const state = month > s.to ? '已完成' : (month >= s.from ? '进行中' : '未开始');
      return '<div class="list-row' + (month >= s.from && month <= s.to ? ' wait-audit' : '') + '">' +
        '<div><b>第 ' + s.from + '–' + s.to + ' 个月 · ' + s.name + '</b>' +
        '<div class="muted">' + s.desc + ' · 目标 ' + s.target + '</div></div>' +
        '<span class="mr-tag">' + state + '</span></div>';
    }).join('');
    const nextDir = weak.length
      ? '下个月优先补：' + weak.map((w) => w.topic).join('、') + '；其余按当前周节奏推进。'
      : '先完成本月测评，系统会根据薄弱点给出下个月重点。';
    const evalRec = (p24.monthly || {})[curM];
    const evalHtml = evalRec
      ? '<div class="card" style="margin-top:18px"><div class="card-head"><h3>本月评估与下月方向</h3><span class="hint">' + esc(evalRec.date || '') + '</span></div>' +
        '<div class="grid-3">' +
          statCard('月度测试', evalRec.score + ' 分', '', evalRec.score >= 80 ? '基础良好' : '需要巩固') +
          statCard('课程完成', evalRec.lessonsDone + ' / ' + evalRec.totalLessons, '节', '') +
          statCard('本月时长', evalRec.minutes, '分钟', '') +
        '</div>' +
        '<p class="hint" style="margin-top:12px"><b>下月建议：</b>' + esc(evalRec.advice) + '</p>' +
        (evalRec.weak && evalRec.weak.length ? '<p class="hint">薄弱点：' + esc(evalRec.weak.join('、')) + '（已进入薄弱专项与错题本）</p>' : '') +
        '</div>'
      : '';
    document.getElementById('view-goal').innerHTML =
      '<div class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><h3>' + esc(p24.goal || 'IELTS 7.0') + ' · 24 个月路线</h3><span class="hint">第 ' + month + ' / 24 个月</span></div>' +
        '<div class="grid-3" style="margin-top:14px">' +
          statCard('当前阶段', '阶段 ' + stage.id, '', stage.name) +
          statCard('本月学习时长', monthMin, '分钟', '从学习记录实时统计') +
          statCard('本月测试', testScore != null ? testScore + ' 分' : '未测', '', testScore != null ? (testScore >= 80 ? '基础掌握良好' : testScore >= 60 ? '基础已建立' : '需要再巩固') : '月末最后一个周末进行') +
        '</div>' +
        '<p class="hint" style="margin-top:12px">进度全部来自实际学习记录，不预填完成率。课程与时长分开记录：新课 ' + lessonsDone + ' / ' + lessonNodes.length + ' 节，周测 ' + quizDone + ' / 4 次。</p>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card"><div class="card-head"><h3>24 个月阶段</h3><span class="hint">长期方向</span></div>' + stageHtml + '</div>' +
        '<div class="card"><div class="card-head"><h3>本月目标与完成情况</h3><span class="hint">' + todayStr().slice(0, 7) + '</span></div>' +
          '<div class="list-row"><div><b>完成基础重建课程</b><div class="muted">20 节新课 + 4 次周测 + 1 次月测</div></div><b>' + lessonsDone + ' / ' + lessonNodes.length + ' 节</b></div>' +
          '<div class="list-row"><div><b>保持每天 45 分钟</b><div class="muted">可拆成早中晚，时长如实记录</div></div><b>' + monthMin + ' 分钟</b></div>' +
          '<div class="list-row"><div><b>六项能力</b><div class="muted">每月保留一次快照用于对比</div></div><b>' + SKILLS.filter((s) => skillLevel(s.id)).length + ' / 6 已测</b></div>' +
          '<p class="hint" style="margin-top:12px">' + esc(nextDir) + '</p></div>' +
      '</div>' + evalHtml +
      '<div class="card" style="margin-top:18px"><div class="card-head"><h3>六项能力变化</h3><span class="hint">与上月对比</span></div>' +
        skillsHtml + '<div style="margin-top:12px"><button class="btn btn-soft btn-sm" data-act="go" data-view="profile">查看完整档案</button></div></div>';
  }

  function renderDashboard() {
    const goal = S.goal || 20;
    const d = dayRec();
    const done = d.nw + d.rv;
    const due = dueWords().length;
    const seenCount = Object.keys(S.words).length;
    const mastered = masteredCount();
    const acc = accStats();
    const C = 2 * Math.PI * 52;
    const cd = currentDay();
    const cdone = courseDoneDays();
    const mAll = mistakeList();
    const mDue = mistakeDue().length;
    const mMastered = mAll.filter(isMastered).length;
    const plan = ensureTodayPlan();
    const ps = planStats();
    const coreMin = plan.tasks.filter(planTaskIsCore).reduce((s, t) => s + (t.min || 0), 0);
    const pct = ps.total ? Math.min(100, Math.round((ps.done / ps.total) * 100)) : 0;
    const focusPending = Object.keys(S.focus || {}).filter((k) => !S.focus[k].done).length;
    const assessed = SKILLS.filter((s) => skillLevel(s.id)).length;
    const weak = weakTopics(3);

    const hour = new Date().getHours();
    const greet = hour < 6 ? '夜深了' : hour < 12 ? '早上好' : hour < 18 ? '下午好' : '晚上好';
    const a = dayAudit(cd);
    const min = todayMinutes();
    const firstUndone = plan.tasks.find((t) => !planTaskResolved(t));
    const allDone = plan.tasks.length > 0 && !firstUndone;
    const title = S.level ? greet + '，按顺序完成今日必学即可达标' : greet + '，先做一次六维测评吧';
    const desc = S.level
      ? '综合等级 ' + S.level + '，已测 ' + assessed + ' / 6 项能力。今日按 45 分钟模板排好：主线 18 + 词汇 8 + 听力 8 + 巩固 11，并自动插入写作输出，可拆成早中晚完成。'
      : '词汇、语法、听力、阅读、写作、口语分别测评，系统会告诉你具体弱在哪，而不是只给一个总等级。';

    const html = `
    <div class="hero">
      <div>
        <div class="eyebrow">Today · ${fmtCN(new Date())}</div>
        <h3>${title}</h3>
        <p>${desc}</p>
        <div class="hero-actions">
          ${assessed < 6
            ? '<button class="btn btn-primary btn-lg" data-act="go" data-view="test">开始六维测评</button>'
            : (allDone
                ? '<button class="btn btn-primary btn-lg" data-act="go" data-view="gate">' + (a.passed ? '今日已达标，去审核' : '去提交今日审核') + '</button>'
                : '<button class="btn btn-primary btn-lg" data-act="plan-next">开始今日必学</button>')}
          <button class="btn btn-ghost-light" data-act="go" data-view="train">训练中心</button>
        </div>
      </div>
      <div class="ring-wrap">
        <div class="ring">
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="9"/>
            <circle cx="60" cy="60" r="52" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round"
              stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pct / 100)).toFixed(1)}"/>
          </svg>
          <div class="ring-center">
            <div class="ring-num">${pct}%</div>
            <div class="ring-label">今日目标</div>
          </div>
        </div>
      </div>
    </div>

    ${gateBannerHtml()}
    ${resumeBannerHtml()}
    ${coachBannerHtml()}

    <div class="card course-banner">
      <div class="cb-left">
        <span class="cb-tag">30 天基础课</span>
        <h3>第 ${cd} 天 · ${esc(dayTitle(cd))}</h3>
        <p class="muted">已完成 ${cdone} / 30 天 · 今日已学 <b id="todayMin">${todayMinutes()}</b> / ${DAILY_MIN_REQUIRED} 分钟（达标线）</p>
        <div class="bar" style="margin-top:10px"><div class="bar-fill" style="width:${Math.round((cdone / 30) * 100)}%"></div></div>
        <div class="bar" style="margin-top:6px"><div class="bar-fill alt" style="width:${Math.min(100, Math.round(todayMinutes() / DAILY_MIN_REQUIRED * 100))}%"></div></div>
        <p class="hint" style="margin-top:6px">上条是课程完成进度（按模块算），下条是今日有效学习时长（含训练中心）；有效学习 ≥ ${DAILY_MIN_REQUIRED} 分钟才算达标</p>
      </div>
      <button class="btn btn-primary" data-act="go" data-view="course">继续学习</button>
    </div>

    <div class="card mistake-banner">
      <div class="mb-left">
        <span class="cb-tag mk">错题本</span>
        <h3>${mDue} 道错题待强化${focusPending ? ' · ' + focusPending + ' 个专项训练' : ''}</h3>
        <p class="muted">${mAll.length ? '共 ' + mAll.length + ' 道错题，已掌握 ' + mMastered + ' 道。错题按知识点分类，薄弱点和高频错因会自动进入专项训练。' : '做错的题会自动收进来，并按知识点分类；薄弱点会自动进入专项训练。'}</p>
      </div>
      <button class="btn btn-soft" data-act="go" data-view="mistakes">去错题本</button>
    </div>

    <div class="grid-4" style="margin-top:18px">
      ${statCard('掌握词汇', mastered, '个', '复习轮次 ≥ 5')}
      ${statCard('已学词汇', seenCount, '/ ' + WORDS.length, '覆盖 ' + (S.level || 'A1') + ' 及以下')}
      ${statCard('整体正确率', acc.pct + '%', '', '累计作答 ' + acc.total + ' 次')}
      ${statCard('连续学习', S.streak.count || 0, '天', S.streak.last === todayStr() ? '今日已打卡' : '今天还没开始')}
    </div>

    <div class="grid-2" style="margin-top:18px">
      <div class="card plan-card">
        <div class="card-head"><h3>今日必学 · 第 ${cd} 天</h3><span class="hint">${ps.finished} / ${ps.all} 项${ps.skipped ? ' · 已跳过 ' + ps.skipped + ' 项' : ''} · 必做约 ${coreMin} 分钟${coreMin > 30 && planOf(cd).k === 'l' ? '（含到期复习）' : ''}</span></div>
        <p class="plan-note">每天约 45 分钟：主线 18 + 词汇 8 + 听力 8 + 巩固 11 + 写作输出，可以拆成早中晚几段完成。到期错题、到期单词、写作和周六的本周复习都必须完成，不能跳过；薄弱专项可以跳过。周六先复习本周新词与错题，再做周测。${plan.busy ? '当前是 30 分钟忙碌模式。' : ''}</p>
        ${plan.tasks.length ? plan.tasks.map(planTaskRow).join('') : '<div class="empty" style="padding:24px"><p>今天暂时没有必学任务，去训练中心自由练习吧（时长仍计入今日学习）。</p></div>'}
        <div class="pass-checks">
          <div class="pass-check-title">今日达标条件 <span class="hint">满足以下条件，才解锁下一天</span></div>
          ${gateCheckRow('学习时长（记录）', min + ' 分钟 · 建议 ' + DAILY_MIN_REQUIRED + ' 分钟', true)}
          ${gateCheckRow('今日必学任务（含复习）', a.tasksDone + ' / ' + a.tasksTotal + ' 项', a.tasksOk)}
          ${planOf(cd).k === 'q'
            ? gateCheckRow('周测 ≥ ' + GATE_PASS + '%', a.quizPct != null ? a.quizPct + '%' : '未测验', a.quizOk)
            : gateCheckRow('周测（周六进行）', '今日无需周测', true)}
          <div class="pass-submit">
            <button class="btn btn-primary" data-act="gate-day">${a.passed ? '今日已达标 · 查看审核' : '提交今日审核'}</button>
            <span class="hint">${a.passed ? '第 ' + Math.min(30, cd + 1) + ' 天已解锁' : (a.busy ? '保底学习已记录，切回完整计划完成课程后才解锁' : '未达标项已标红，完成后再提交')}</span>
          </div>
          <p class="hint" style="margin:8px 0 0">进度与时长分开记录：完成任务即算课程完成，时长如实记录、不用于凑进度。${plan.busy ? '当前是 30 分钟忙碌模式，只记录学习，不解锁下一天。' : ''}模块正确率 ≥ ${GATE_PASS}% 可提前结束，95% 为优秀。</p>
        </div>
        <div class="plan-foot">
          <button class="btn btn-ghost btn-sm" data-act="plan-busy">${plan.busy ? '恢复完整计划' : '今天很忙（30 分钟版）'}</button>
          ${due ? '<button class="btn btn-soft btn-sm" data-act="start" data-mode="review">复习 ' + due + ' 词</button>' : ''}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>能力档案</h3><span class="hint">已测 ${assessed} / 6 项</span></div>
        ${abilityRows()}
        ${weak.length ? '<div class="weak-mini"><b>最弱知识点</b>' + weak.map((w) => '<span class="weak-chip">' + esc(w.topic) + ' · ' + w.pct + '%</span>').join('') + '</div>' : '<p class="hint" style="margin-top:12px">完成测评后，这里会显示你的薄弱知识点。</p>'}
        <div style="margin-top:14px"><button class="btn btn-soft btn-block btn-sm" data-act="go" data-view="profile">查看完整能力档案</button></div>
      </div>
    </div>

    <div class="grid-2" style="margin-top:18px">
      <div class="card">
        <div class="card-head"><h3>近 14 天学习量</h3><span class="hint">单位：词</span></div>
        ${activityChart(14)}
      </div>
      <div class="card">
        <div class="card-head"><h3>等级掌握度</h3><span class="hint">绿=已掌握 · 蓝=学习中</span></div>
        ${masteryBlock()}
      </div>
    </div>`;
    document.getElementById('view-dashboard').innerHTML = html;
  }

  /* ================= 训练中心 ================= */
  function availableCount(mode) {
    const uli = userLi();
    const now = Date.now();
    const elig = WORDS.filter((w) => w.li <= uli);
    const seenTotal = elig.filter((w) => S.words[w.id] && S.words[w.id].seen > 0).length;
    let n = 0;
    if (mode === 'cloze') return elig.filter((w) => clozeOf(w)).length;
    elig.forEach((w) => {
      const r = S.words[w.id];
      if (mode === 'review') { if (r && r.seen > 0 && !r.isFastMastered && (r.nextReviewAt || 0) <= now) n++; }
      else if (mode === 'maintenance') { if (r && r.isFastMastered && (r.nextReviewAt || 0) <= now) n++; }
      else if (mode === 'relearn') { if (r && r.state === 'relearning' && !r.isFastMastered && (r.nextReviewAt || 0) <= now) n++; }
      else if (mode === 'quiz') n++;
      else if (mode === 'flash') { if (!r || (r.state !== 'review' && !r.isFastMastered && (r.nextReviewAt || 0) <= now)) n++; }
      else if (r && r.seen > 0 && !r.isFastMastered) n++;
    });
    if ((mode === 'spell' || mode === 'listen' || mode === 'cloze') && seenTotal === 0) return elig.length;
    return n;
  }

  function renderTrain() {
    const due = dueWords().length;
    const cards = MODES.filter((m) => m.id !== 'daily').map((m) => {
      const n = availableCount(m.id);
      return `<div class="mode-card">
        <div class="mode-icon" style="background:${m.bg};color:${m.fg}">${m.ch}</div>
        <h4>${m.name}</h4>
        <p>${m.desc}</p>
        <div class="mode-meta"><span>可练 ${n} 词</span><span>${m.tag}</span></div>
        <button class="btn btn-soft btn-block btn-sm" data-act="start" data-mode="${m.id}" ${n ? '' : 'disabled'}>开始训练</button>
      </div>`;
    }).join('');
    document.getElementById('view-train').innerHTML = `
      <div class="card" style="margin-bottom:18px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
          <div>
            <h3 style="font-size:16px;margin-bottom:6px">训练中心 · 自主加强</h3>
            <p class="muted">这里是你自己选练的地方：想反复练某个语法点、专项听力、单词拼写或英文造句，都从这里进。<b>所有有效训练时长都计入今日学习（帮你凑满 ${DAILY_MIN_REQUIRED} 分钟），但不能代替「今日必学」的四个模块。</b></p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary" data-act="go" data-view="dashboard">去今日必学</button>
            <button class="btn btn-soft" data-act="daily">快速词汇训练（10 词）</button>
          </div>
        </div>
        <p class="hint" style="margin-top:8px">当前范围：${S.level ? S.level + ' 及以下' : 'A1（未测评）'} · 共 ${WORDS.filter((w) => w.li <= userLi()).length} 个词 · ${due} 个词已到复习时间 · 每种训练默认 8–10 题</p>
      </div>
      <div class="grid-3">${cards}</div>
      <div class="card" style="margin-top:18px">
        <div class="card-head"><h3>训练方法建议</h3></div>
        <div class="list-row"><div><b>1. 先测后练</b><div class="muted">完成分级测评后，训练范围会自动锁定在你的等级及以下。</div></div></div>
        <div class="list-row"><div><b>2. 用于加强薄弱项</b><div class="muted">哪个知识点正确率低，就在这里反复练；已掌握的不必重复刷，把时间留给未掌握的。</div></div></div>
        <div class="list-row"><div><b>3. 五维交替</b><div class="muted">词义、拼写、听力、例句交替训练，建立完整记忆。</div></div></div>
        <div class="list-row"><div><b>4. 时长有效才计入</b><div class="muted">只有实际答题、听音等有效活动才计时；长时间无操作会自动暂停，不刷虚假时长。</div></div></div>
      </div>
      <div class="card" style="margin-top:18px">
        <div class="card-head"><h3>输出训练</h3><span class="hint">不能只做选择题</span></div>
        <p class="muted">写作要真正写出句子并获得语法、词汇、表达与结构反馈；口语要开口录音并复述。系统会把这些输出计入对应能力的日常表现。</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
          <button class="btn btn-primary" data-act="write-open">写作训练</button>
          <button class="btn btn-soft" data-act="speak-open">口语复述</button>
          <button class="btn btn-soft" data-act="dict-open">听力听写</button>
          <button class="btn btn-ghost" data-act="go" data-view="profile">按能力自适应练习</button>
        </div>
      </div>`;
  }

  /* ================= 自适应单项练习 ================= */
  function openSkillDrill(skill) {
    if (skill === 'vocab') { openSession('quiz'); return; }
    if (skill === 'writing') { openWriteTrain(); return; }
    if (skill === 'speaking') { openSpeakTrain(); return; }
    if (skill === 'listening') { openStudy(currentDay(), 'l'); return; }
    const bank = ((window.SKILL_BANK && window.SKILL_BANK[skill]) || []).slice();
    if (!bank.length) { toast('该能力题库不足，先去完成测评'); return; }
    const targetDiff = skillTargetDiff(skill);
    const picked = pickAdaptive(bank, targetDiff, 5, (x) => x.diff);
    if (!picked.length) { toast('该难度暂无题目'); return; }
    trackStart();
    STUDY.open = true;
    STUDY.day = 0;
    STUDY.block = 'skill';
    STUDY.skillDrill = skill;
    STUDY.skillItems = picked;
    STUDY.quizPrefix = 'sd';
    STUDY.quizItems = picked.map((x) => [x.q, x.opts.slice(), x.ans, (x.why || '') + (x.level ? '（' + x.level + '）' : '')]);
    STUDY.quizLocked = false;
    document.getElementById('studyTag').textContent = 'ADAPTIVE · 自适应 ' + SKILL_BY_ID[skill].name;
    document.getElementById('studyTitle').textContent = SKILL_BY_ID[skill].name + ' · 目标 ' + skillTargetLevel(skill) + ' · 5 题';
    document.getElementById('studyMask').hidden = false;
    document.body.style.overflow = 'hidden';
    renderSkillDrill();
  }
  function renderSkillDrill() {
    const items = STUDY.skillItems || [];
    const body = document.getElementById('studyBody');
    const passages = {};
    items.forEach((x) => { if (x.passage && !passages[x.passage]) passages[x.passage] = 1; });
    body.innerHTML = '<p class="study-goal">按「' + SKILL_BY_ID[STUDY.skillDrill].name + '」当前档位抽题：70% 当前难度 + 20% 巩固 + 10% 拔高。做完会根据结果自动升降档。</p>' +
      '<div class="quiz-form">' + items.map((x, i) =>
        (x.passage ? '<div class="g-ex-item" style="margin-bottom:8px"><div class="g-ex-en">' + esc(x.passage) + '</div></div>' : '') +
        quizItemHtml(STUDY.quizItems[i], i, 'sd')).join('') + '</div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="skill-drill-submit">提交练习</button>';
    body.scrollTop = 0;
  }
  function submitSkillDrill() {
    if (STUDY.quizLocked) return;
    STUDY.quizLocked = true;
    const items = STUDY.quizItems || [];
    const picked = STUDY.skillItems || [];
    const skill = STUDY.skillDrill;
    const topic = picked[0] ? picked[0].topic : '综合';
    const ok = gradeQuiz('sd', items, { skill: skill, topic: topic, level: skillTargetLevel(skill), diff: skillTargetDiff(skill) });
    save();
    const pct = Math.round((ok / Math.max(1, items.length)) * 100);
    const d = skillDiagnosis(skill);
    const body = document.getElementById('studyBody');
    body.innerHTML = '<div class="done"><div class="done-ring" style="--p:' + pct + '%"><span>' + ok + '/' + items.length + '</span></div>' +
      '<h3>' + (pct >= 80 ? '达标，难度将上调' : pct >= 60 ? '接近达标，保持当前档位' : '基础需巩固，难度将下调') + '</h3>' +
      '<p>本次正确率 ' + pct + '%。系统按最近表现把「' + SKILL_BY_ID[skill].name + '」的目标难度调整为 <b>' + d.targetLevel + '</b>。</p>' +
      '<div class="done-actions"><button class="btn btn-primary" data-act="close-study">返回</button>' +
      '<button class="btn btn-soft" data-act="skill-drill" data-skill="' + skill + '">再练一组</button></div></div>';
    document.getElementById('studyFoot').innerHTML = '';
    body.scrollTop = 0;
  }

  /* ================= 口语复述训练 ================= */
  const SPEAK = { rec: null, chunks: [], url: '', sec: 0, timer: null, item: null };
  function speakBankItem() {
    const bank = ((window.SKILL_BANK && window.SKILL_BANK.speaking) || []).slice();
    if (!bank.length) return null;
    const want = skillTargetLevel('speaking');
    const same = bank.filter((x) => x.level === want);
    const pool = same.length ? same : bank;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function openSpeakTrain() {
    const it = speakBankItem();
    if (!it) { toast('口语题库未加载'); return; }
    SPEAK.item = it;
    SPEAK.url = '';
    const old = document.getElementById('speakMask');
    if (old) old.remove();
    const mask = document.createElement('div');
    mask.className = 'mask';
    mask.id = 'speakMask';
    mask.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" style="max-width:720px;width:100%">' +
        '<button class="icon-btn modal-close" data-act="speak-close" aria-label="关闭">&#10005;</button>' +
        '<div class="card-head"><h3>口语复述</h3><span class="hint">' + esc(it.level || '') + ' · ' + esc(it.topic || '') + '</span></div>' +
        '<div class="g-task" style="margin-bottom:10px"><b>任务</b><p>' + esc(it.prompt || '') + '</p></div>' +
        '<ul class="g-points">' + (it.tips || []).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
        '<div class="speak-acts">' +
          '<button class="btn btn-soft btn-sm" data-act="speak-demo">听示范</button>' +
          '<button class="btn btn-primary btn-sm" data-act="speak-record">开始录音</button>' +
          '<button class="btn btn-ghost btn-sm" data-act="speak-play">回放我的录音</button>' +
          '<button class="btn btn-ghost btn-sm" data-act="speak-sample">查看参考表达</button>' +
        '</div>' +
        '<p class="hint" id="speakStatus">先听示范，再按住思路说 30–60 秒；录完回放，自己判断流利度。</p>' +
        '<div class="listen-transcript" id="speakSample" hidden>' + esc(it.sample || '') + '</div>' +
        '<div class="speak-self" id="speakSelf" hidden>' +
          '<div class="ln-label">这次说得怎么样？</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button class="btn btn-soft btn-sm" data-act="speak-rate" data-v="good">流利，基本说完整</button>' +
            '<button class="btn btn-soft btn-sm" data-act="speak-rate" data-v="ok">能说，但中断较多</button>' +
            '<button class="btn btn-ghost btn-sm" data-act="speak-rate" data-v="hard">很难开口</button>' +
          '</div></div>' +
      '</div>';
    document.body.appendChild(mask);
    document.body.style.overflow = 'hidden';
    trackStart();
  }
  function closeSpeakTrain() {
    if (SPEAK.rec && SPEAK.rec.state === 'recording') { try { SPEAK.rec.stop(); } catch (e) { } }
    if (SPEAK.timer) { clearInterval(SPEAK.timer); SPEAK.timer = null; }
    if (SPEAK.url) { URL.revokeObjectURL(SPEAK.url); SPEAK.url = ''; }
    const m = document.getElementById('speakMask');
    if (m) m.remove();
    document.body.style.overflow = '';
    trackStop();
    if (currentView === 'train') renderTrain();
  }
  async function speakRecord() {
    const st = document.getElementById('speakStatus');
    if (SPEAK.rec && SPEAK.rec.state === 'recording') {
      SPEAK.rec.stop();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      if (st) st.textContent = '当前浏览器不支持录音，请用 Chrome / Edge 打开；也可以直接大声复述并自评。';
      const self = document.getElementById('speakSelf');
      if (self) self.hidden = false;
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      SPEAK.chunks = [];
      SPEAK.rec = rec;
      rec.ondataavailable = (e) => { if (e.data && e.data.size) SPEAK.chunks.push(e.data); };
      rec.onstop = function () {
        stream.getTracks().forEach((t) => t.stop());
        if (SPEAK.url) URL.revokeObjectURL(SPEAK.url);
        const blob = new Blob(SPEAK.chunks, { type: 'audio/webm' });
        SPEAK.url = URL.createObjectURL(blob);
        if (SPEAK.timer) { clearInterval(SPEAK.timer); SPEAK.timer = null; }
        const self = document.getElementById('speakSelf');
        if (self) self.hidden = false;
        if (st) st.textContent = '录音完成（约 ' + SPEAK.sec + ' 秒）。点「回放我的录音」听一遍再自评。';
      };
      SPEAK.sec = 0;
      rec.start();
      if (st) st.textContent = '正在录音…再说一次就停止。';
      SPEAK.timer = setInterval(function () {
        SPEAK.sec++;
        if (st) st.textContent = '正在录音 ' + SPEAK.sec + ' 秒…点「停止录音」结束';
      }, 1000);
    } catch (e) {
      if (st) st.textContent = '无法访问麦克风：' + (e && e.message ? e.message : e) + '。请允许麦克风权限后重试。';
    }
  }
  function speakRate(v) {
    const it = SPEAK.item || {};
    const ok = v !== 'hard';
    recordPractice('speaking', it.topic || '口语复述', ok);
    if (!Array.isArray(S.speakLog)) S.speakLog = [];
    S.speakLog.unshift({ date: Date.now(), level: it.level, topic: it.topic, prompt: it.prompt, sec: SPEAK.sec, rate: v });
    S.speakLog = S.speakLog.slice(0, 60);
    save();
    toast(ok ? '已记录：口语复述完成' : '已记录：建议放慢速度、先跟读一遍');
    closeSpeakTrain();
    if (currentView === 'profile') renderProfile();
  }

  /* ================= AI 助手（OpenAI 兼容接口） ================= */
  const AI = { mode: 'chat', messages: [], busy: false, listening: false, rec: null, writeItem: null };

  /* 免费额度够日常英语练习、且浏览器可直连（已验证 CORS）的服务商预设 */
  const AI_PRESETS = [
    { id: 'siliconflow', name: '硅基流动 · 国内免费模型', base: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct', note: '国内直连快，注册送免费额度，Qwen2.5-7B 长期免费' },
    { id: 'openrouter', name: 'OpenRouter · 免费模型', base: 'https://openrouter.ai/api/v1', model: 'meta-llama/llama-3.3-70b-instruct:free', note: '邮箱即可注册，选带 :free 的模型，额度适合日常' },
    { id: 'gemini', name: 'Google Gemini · 免费额度', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.0-flash', note: '每天免费额度较大，国内访问需要网络代理' },
    { id: 'groq', name: 'Groq · 免费快速', base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', note: '免费层速度快，有每分钟请求上限，国内需代理' },
    { id: 'ark', name: '火山方舟 / 豆包', base: 'https://ark.cn-beijing.volces.com/api/v3', model: '', note: '需要火山方舟控制台的接入点 ID（ep-xxxx）' }
  ];

  function aiConfigured() {
    const c = S.ai || {};
    return !!(c.apiKey && c.model);
  }
  /* 从设置页输入框读取并保存 AI 配置；模型为空时按地址自动补全预设模型 */
  function readAIConfig() {
    const b = document.getElementById('aiBase');
    const k = document.getElementById('aiKey');
    const m = document.getElementById('aiModel');
    if (!b && !k && !m) return false;
    let base = (b && b.value.trim()) || 'https://api.siliconflow.cn/v1';
    let model = (m && m.value.trim()) || '';
    if (!model) {
      const p = AI_PRESETS.find((x) => x.model && base.indexOf(x.base) === 0);
      if (p) { model = p.model; if (m) m.value = model; }
    }
    S.ai = { baseUrl: base, apiKey: (k && k.value.trim()) || '', model: model };
    save();
    const st = document.getElementById('aiStatus');
    if (st) st.textContent = aiConfigured() ? '已配置' : '未配置';
    return true;
  }
  async function aiTest(btn) {
    if (!aiConfigured()) { toast('请先配置并保存 AI 接口'); return; }
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = '测试中…';
    try {
      const out = await aiChat([{ role: 'user', content: '只回复四个字：连接成功' }]);
      toast('连接成功：' + String(out || '').slice(0, 30));
    } catch (e) {
      toast('连接失败：' + aiErrText(e));
    }
    btn.disabled = false;
    btn.textContent = old;
  }
  function aiErrText(e) {
    const m = e && e.message ? e.message : String(e);
    if (m === 'NO_CONFIG') return '尚未配置 AI 接口，请到「设置」填写 API Key 与模型。';
    if (/Failed to fetch|NetworkError|CORS|Load failed/i.test(m)) return '网络请求失败：可能是跨域限制、Key 无效或网络不可用。';
    return m;
  }
  async function aiChat(messages) {
    const c = S.ai || {};
    if (!c.apiKey || !c.model) throw new Error('NO_CONFIG');
    const base = (c.baseUrl || 'https://ark.cn-beijing.volces.com/api/v3').replace(/\/+$/, '');
    const res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + c.apiKey },
      body: JSON.stringify({ model: c.model, messages: messages, temperature: 0.7 })
    });
    if (!res.ok) {
      let detail = '';
      try { const j = await res.json(); detail = (j.error && (j.error.message || j.error.code)) || ''; } catch (e) { }
      throw new Error('HTTP ' + res.status + (detail ? ' · ' + detail : ''));
    }
    const data = await res.json();
    const msg = data && data.choices && data.choices[0] && data.choices[0].message;
    return (msg && msg.content) || '';
  }
  /* 学情摘要：让 AI 不只是回答问题，而是能看到能力档案、错题与课程进度 */
  function learningDigest() {
    const rep = abilityReport();
    const parts = [];
    parts.push('综合等级：' + (S.level || '未定级') + '；课程第 ' + currentDay() + ' 天《' + (dayTitle(currentDay()) || '') + '》');
    parts.push('六项能力：' + rep.list.map((d) => d.name + ' ' + (d.level || '未测') + (d.score != null ? '（' + d.score + '分）' : '')).join('；'));
    const weak = weakTopics(5);
    if (weak.length) parts.push('薄弱知识点：' + weak.map((w) => w.skillName + '·' + w.topic + ' ' + w.pct + '%').join('；'));
    const pats = recentErrorPatterns();
    if (pats.length) parts.push('最近反复出错：' + pats.map((p) => p.topic + ' ' + p.count + ' 次').join('；'));
    const mk = mistakeList();
    if (mk.length) parts.push('错题本：共 ' + mk.length + ' 道，待强化 ' + mk.filter((m) => !isMastered(m)).length + ' 道');
    return parts.join('\n');
  }
  async function aiTutorRun() {
    if (!aiConfigured()) { toast('请先在设置里配置 AI 接口'); switchView('settings'); return; }
    if (AI.busy) return;
    AI.mode = 'chat';
    AI.messages = [{ role: 'user', content: '请根据我的学习记录做一次学情诊断：1) 我最该优先补的 2 个点是什么；2) 今天可以直接执行的练习安排（具体到题型和题量）；3) 给我一句能坚持的提醒。用中文回答。' }];
    switchView('ai');
    AI.busy = true;
    renderAI();
    try {
      const reply = await aiChat([
        { role: 'system', content: aiSystemPrompt() + '\n\n学生当前学情：\n' + learningDigest() + '\n请只针对这些真实薄弱点给建议，不要泛泛而谈。' }
      ].concat(AI.messages));
      AI.messages.push({ role: 'assistant', content: reply || '（AI 没有返回内容）' });
    } catch (e) {
      AI.messages.push({ role: 'assistant', content: '调用失败：' + aiErrText(e) });
    }
    AI.busy = false;
    renderAI();
  }
  function aiSystemPrompt() {
    if (AI.mode === 'correct') {
      return '你是一位严格的英语写作与语法老师。用户会发来英文句子或段落。请：1) 逐条列出错误，格式为「原句 → 修改 → 中文原因」；2) 给出修改后的完整英文版本；3) 用中文简要说明主要问题；4) 最后给出 1-5 星评分。不要使用 Markdown 表格。';
    }
    return '你是一位耐心的英语口语陪练。请用自然、简短的英文回复，并主动提一个后续问题引导用户继续说。如果用户的英文有语法或用词错误，先用一行中文指出（格式：纠错：...），再继续英文对话。';
  }
  function aiBuildMessages() {
    const msgs = [{ role: 'system', content: aiSystemPrompt() + '\n\n学生当前学情（可据此点名具体薄弱点，但不要一次灌输太多）：\n' + learningDigest() }];
    AI.messages.slice(-12).forEach((m) => msgs.push({ role: m.role, content: m.content }));
    return msgs;
  }
  async function aiSend(text) {
    const box = document.getElementById('aiInput');
    const content = (text != null ? text : (box ? box.value : '')).trim();
    if (!content || AI.busy) return;
    if (!aiConfigured()) { toast('请先到「设置」填写豆包 API Key 与模型 ID'); return; }
    if (box) box.value = '';
    AI.messages.push({ role: 'user', content: content });
    AI.busy = true;
    renderAI();
    try {
      const reply = await aiChat(aiBuildMessages());
      AI.messages.push({ role: 'assistant', content: reply || '（豆包没有返回内容）' });
    } catch (e) {
      AI.messages.push({ role: 'assistant', content: '调用失败：' + aiErrText(e) });
    }
    AI.busy = false;
    renderAI();
  }
  function aiVoiceInput() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('当前浏览器不支持语音识别，请用 Chrome 或直接输入'); return; }
    if (AI.listening && AI.rec) { try { AI.rec.stop(); } catch (e) { } return; }
    const rec = new SR();
    AI.rec = rec;
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = function () { AI.listening = true; renderAI(); };
    rec.onerror = function () { AI.listening = false; renderAI(); toast('语音识别失败，请检查麦克风权限'); };
    rec.onend = function () { AI.listening = false; renderAI(); };
    rec.onresult = function (ev) {
      const txt = (ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
      if (txt) aiSend(txt);
    };
    try { rec.start(); } catch (e) { AI.listening = false; }
  }
  function renderAI() {
    const configured = aiConfigured();
    const msgs = AI.messages.map((m, i) =>
      '<div class="ai-msg ' + (m.role === 'user' ? 'me' : 'bot') + '">' +
        '<div class="ai-bubble">' + esc(m.content).replace(/\n/g, '<br>') + '</div>' +
        (m.role === 'assistant' ? '<button class="ai-say" data-act="ai-say" data-i="' + i + '">朗读</button>' : '') +
      '</div>').join('');
    document.getElementById('view-ai').innerHTML = `
      <div class="card ai-card">
        <div class="card-head">
          <h3>AI 助手</h3>
          <div class="seg small">
            <button data-act="ai-mode" data-v="chat" class="${AI.mode === 'chat' ? 'on' : ''}">口语对话</button>
            <button data-act="ai-mode" data-v="correct" class="${AI.mode === 'correct' ? 'on' : ''}">写作纠错</button>
          </div>
        </div>
        <p class="hint">${configured
          ? (AI.mode === 'chat' ? '用英文和豆包实时对话；点「语音」可以直接说英语。' : '把英文句子或段落发给豆包，它会逐条指出错误并给出修改版。')
          : '还没有配置 AI 接口。请到「设置」选择服务商并填写 API Key。'}</p>
        ${configured ? '' : '<button class="btn btn-soft btn-sm" data-act="go" data-view="settings">去设置</button>'}
        ${configured ? '<div style="margin:10px 0"><button class="btn btn-soft btn-sm" data-act="ai-tutor">AI 学情诊断（读取我的能力档案与错题）</button><span class="hint" style="margin-left:8px">会把六维等级、薄弱点和错题摘要发给 AI</span></div>' : ''}
        <div class="ai-thread" id="aiThread">
          ${msgs || '<div class="ai-empty">开始说点什么吧，例如：Hi, can we talk about travel?</div>'}
          ${AI.busy ? '<div class="ai-msg bot"><div class="ai-bubble">豆包正在输入…</div></div>' : ''}
        </div>
        <div class="ai-input-row">
          <textarea id="aiInput" rows="2" placeholder="${AI.mode === 'chat' ? '输入英文，或点语音说英语…' : '粘贴或输入要检查的英文句子…'}"></textarea>
          <div class="ai-input-acts">
            <button class="btn btn-ghost btn-sm" data-act="ai-voice">${AI.listening ? '停止' : '语音'}</button>
            <button class="btn btn-primary btn-sm" data-act="ai-send" ${AI.busy ? 'disabled' : ''}>发送</button>
            <button class="btn btn-ghost btn-sm" data-act="ai-clear">清空</button>
          </div>
        </div>
      </div>`;
    const th = document.getElementById('aiThread');
    if (th) th.scrollTop = th.scrollHeight;
  }

  /* ================= 写作训练 ================= */
  function writeBankItem() {
    const bank = (window.SKILL_BANK && window.SKILL_BANK.writing) || [];
    if (!bank.length) return null;
    const uli = userLi();
    const same = bank.filter((x) => LEVELS.indexOf(x.level) === uli);
    const pool = same.length ? same : bank;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function openWriteTrain() {
    const it = writeBankItem();
    if (!it) { toast('写作题库未加载'); return; }
    AI.writeItem = it;
    const old = document.getElementById('writeTrainMask');
    if (old) old.remove();
    const mask = document.createElement('div');
    mask.className = 'mask';
    mask.id = 'writeTrainMask';
    mask.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" style="max-width:780px;width:100%">' +
        '<button class="icon-btn modal-close" data-act="write-close" aria-label="关闭">&#10005;</button>' +
        '<div class="card-head"><h3>写作训练</h3><span class="hint">' + esc(it.level || '') + ' · 至少 ' + (it.min || 60) + ' 词</span></div>' +
        '<div class="g-task" style="margin-bottom:12px"><b>写作任务</b><p>' + esc(it.prompt || '') + '</p>' +
          (it.checks && it.checks.length ? '<ul class="g-points" style="margin-top:8px">' + it.checks.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '</div>' +
        '<textarea id="writeTrainBox" class="write-box" style="min-height:170px" placeholder="用英文完成这篇写作..."></textarea>' +
        '<div class="write-acts">' +
          '<button class="btn btn-primary" data-act="write-ai">AI 批改并评分</button>' +
          '<button class="btn btn-ghost" data-act="write-close">关闭</button>' +
        '</div>' +
        '<p class="hint" style="margin-top:8px">写作分数只由 AI 给出；未配置 AI 时无法计分，也不会记为完成。</p>' +
        '<div id="writeFeedback" class="write-feedback"></div>' +
      '</div>';
    document.body.appendChild(mask);
    document.body.style.overflow = 'hidden';
    trackStart();
  }
  function closeWriteTrain() {
    const m = document.getElementById('writeTrainMask');
    if (m) m.remove();
    document.body.style.overflow = '';
    trackStop();
    if (currentView === 'train') renderTrain();
  }
  function recordWriting(it, text, score) {
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    if (!Array.isArray(S.writeLog)) S.writeLog = [];
    S.writeLog.unshift({ date: Date.now(), level: it.level, topic: it.topic, words: words, score: score });
    S.writeLog = S.writeLog.slice(0, 60);
    recordPractice('writing', it.topic || '写作任务', score >= 60);
    const p = ensureTodayPlan();
    const t = (p.tasks || []).find((x) => x.type === 'write');
    if (t) t.done = true;
    save();
  }
  /* 从 AI 批改结果里解析百分制分数：优先 SCORE 行，其次雅思总分换算 */
  function parseAiWriteScore(out) {
    const s = String(out || '');
    let m = s.match(/SCORE\s*[:：]\s*(\d{1,3})/i);
    if (m) return Math.max(0, Math.min(100, Number(m[1])));
    m = s.match(/(?:总分|总评|Score|得分)[^\d]{0,8}(\d+(?:\.\d+)?)/i);
    if (m) {
      const v = Number(m[1]);
      if (v <= 9) return Math.round(v * 10);
      return Math.max(0, Math.min(100, Math.round(v)));
    }
    return null;
  }
  async function aiWriteReview() {
    const box = document.getElementById('writeTrainBox');
    const text = box ? box.value.trim() : '';
    const it = AI.writeItem || {};
    if (!text) { toast('请先写点内容'); return; }
    const fb = document.getElementById('writeFeedback');
    if (!aiConfigured()) {
      if (fb) fb.innerHTML = '<div class="wf-card"><b>尚未配置 AI</b><p>写作评分只使用 AI。请到「设置」填写豆包 API Key 与模型 ID 后再批改。</p></div>';
      return;
    }
    if (fb) fb.innerHTML = '<div class="wf-card">豆包正在批改…</div>';
    const messages = [
      { role: 'system', content: '你是一位严格的英语写作老师，按雅思写作标准批改。请输出：1) 总分（满分 9，保留一位小数）；2) 四项分项（任务完成、连贯衔接、词汇资源、语法多样与准确）；3) 逐句错误（原句 → 修改 → 中文原因）；4) 一篇改写后的完整范文；5) 3 条中文改进建议。不要使用 Markdown 表格。最后必须单独一行输出：SCORE: 百分制整数分数（0-100），例如 SCORE: 72。' },
      { role: 'user', content: '题目：' + (it.prompt || '') + '\n要求至少 ' + (it.min || 60) + ' 词。\n\n我的作文：\n' + text }
    ];
    try {
      const out = await aiChat(messages);
      const score = parseAiWriteScore(out);
      if (score == null) {
        if (fb) fb.innerHTML = '<div class="wf-card"><b>AI 批改</b><p>' + esc(out).replace(/\n/g, '<br>') + '</p>' +
          '<p class="hint" style="color:#e03131">未能从批改结果里解析出分数，本次不计分；请再点一次「AI 批改并评分」。</p></div>';
        return;
      }
      recordWriting(it, text, score);
      if (fb) fb.innerHTML = '<div class="wf-card"><b>AI 评分：' + score + ' 分</b><p>' + esc(out).replace(/\n/g, '<br>') + '</p>' +
        '<p class="hint">本次写作已按 AI 分数计入「写作」能力日常表现。</p></div>';
    } catch (e) {
      if (fb) fb.innerHTML = '<div class="wf-card"><b>批改失败</b><p>' + esc(aiErrText(e)) + '</p></div>';
    }
  }

  /* ================= 复习计划 ================= */
  function renderReview() {
    const due = dueWords();
    const maint = maintenanceWords();
    const relearn = relearnWords();
    const hardList = hardWords();
    const ms = masteryStats();
    const listHtml = due.slice(0, 12).map((w) => {
      const r = S.words[w.id];
      return `<div class="list-row"><div style="display:flex;align-items:center;gap:10px"><span class="lv-pill lv-${w.level}">${w.level}</span><div><b>${esc(w.word)}</b> <span class="muted">${esc(w.cn)}</span><div class="muted" style="font-size:12px">${esc(masteryName(r.masteryLevel))} · ${esc(stateName(r.state))}</div></div></div><span class="muted" style="font-size:12px">${r.state === 'relearning' ? '待重学' : '到期'}</span></div>`;
    }).join('');
    const lnDue = Object.keys(S.listenNotes || {}).map((k) => S.listenNotes[k])
      .filter((n) => (n.due || 0) <= Date.now()).sort((a, b) => (a.due || 0) - (b.due || 0));
    const lnHtml = lnDue.length ? lnDue.slice(0, 8).map((n) =>
      '<div class="list-row"><div><b>' + esc(n.en) + '</b><div class="muted">' +
      esc(n.reason || '没听懂') + (n.words && n.words.length ? ' · 生词：' + esc(n.words.join('、')) : '') +
      '</div></div><div style="display:flex;gap:6px">' +
      '<button class="btn btn-soft btn-sm" data-act="ln-play" data-key="' + esc(n.key) + '">再听</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="ln-done" data-key="' + esc(n.key) + '">已复习</button></div></div>').join('')
      : '<div class="empty" style="padding:18px"><p>听力模块里点「没听懂？记下来」，句子、原因和生词会出现在这里。</p></div>';
    document.getElementById('view-review').innerHTML = `
      <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;margin-bottom:18px">
        <div>
          <div class="stat-label">今日到期</div>
          <div class="stat-value" style="margin:6px 0 2px">${due.length} <small>个词</small></div>
          <p class="muted">复习完成后，系统会按记忆强度自动安排下一次出现时间。</p>
        </div>
        <button class="btn btn-primary btn-lg" data-act="start" data-mode="review" ${due.length ? '' : 'disabled'}>开始复习</button>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h3>到期单词</h3><span class="hint">按到期时间排序</span></div>
          ${due.length ? listHtml : '<div class="empty"><h4>暂时没有到期单词</h4><p>去训练中心学习新词，之后会在这里按计划出现。</p></div>'}
        </div>
        <div class="card">
          <div class="card-head"><h3>间隔重复与状态规则</h3></div>
          <div class="list-row"><div>新词学习 Again<div class="muted">完全想不起来</div></div><b>10 分钟后</b></div>
          <div class="list-row"><div>新词学习 Hard<div class="muted">想得慢 / 不确定</div></div><b>30 分钟后</b></div>
          <div class="list-row"><div>新词学习 Good<div class="muted">独立回忆成功</div></div><b>次日验证</b></div>
          <div class="list-row"><div>复习 Again<div class="muted">退出复习，进入遗忘重学</div></div><b>10 分钟后</b></div>
          <div class="list-row"><div>复习 Hard<div class="muted">缩短原间隔</div></div><b>×0.6</b></div>
          <div class="list-row"><div>复习 Good<div class="muted">延长原间隔</div></div><b>×1.8，上限 60 天</b></div>
          <div class="list-row"><div>3 秒内独立答对<div class="muted">直接判定 L4 精通，退出每日队列</div></div><b>60 天后抽查</b></div>
          <p class="muted" style="margin-top:10px;line-height:1.7">查看释义或使用提示后答对，不算独立回忆，也不会触发 3 秒规则。L4 只做低频抽查：抽查又快又准就继续拉长到 120/240 天，答错则退出 L4 进入遗忘重学。</p>
        </div>
      </div>
      <div class="grid-3" style="margin-top:18px">
        <div class="card">
          <div class="card-head"><h3>等级分布</h3><span class="hint">共 ${Object.keys(S.words).length} 条记录</span></div>
          <div class="list-row"><div>L1 初学</div><b>${ms[1] || 0}</b></div>
          <div class="list-row"><div>L2 熟悉</div><b>${ms[2] || 0}</b></div>
          <div class="list-row"><div>L3 熟练</div><b>${ms[3] || 0}</b></div>
          <div class="list-row"><div>L4 精通</div><b>${ms[4] || 0}</b></div>
        </div>
        <div class="card">
          <div class="card-head"><h3>熟词维护</h3><span class="hint">L4 低频抽查 · 到期 ${maint.length}</span></div>
          ${maint.length ? maint.slice(0, 6).map((w) => '<div class="list-row"><div><b>' + esc(w.word) + '</b> <span class="muted">' + esc(w.cn) + '</span></div><span class="muted" style="font-size:12px">抽查</span></div>').join('') + '<button class="btn btn-soft btn-block btn-sm" style="margin-top:10px" data-act="start" data-mode="maintenance">开始抽查</button>'
            : '<div class="empty" style="padding:16px"><p>暂未到抽查日。L4 精通词每 60 天起抽查一次，表现稳定会继续拉长间隔。</p></div>'}
        </div>
        <div class="card">
          <div class="card-head"><h3>遗忘恢复 / 重点难词</h3><span class="hint">重学 ${relearn.length} · 难词 ${hardList.length}</span></div>
          ${relearn.length ? relearn.slice(0, 4).map((w) => '<div class="list-row"><div><b>' + esc(w.word) + '</b> <span class="muted">' + esc(w.cn) + '</span></div><span class="muted" style="font-size:12px">待重学</span></div>').join('') : '<p class="muted">暂无需要重学的单词。</p>'}
          ${hardList.length ? '<p class="muted" style="margin-top:10px">重点难词：' + esc(hardList.slice(0, 6).map((w) => w.word).join('、')) + '</p>' : ''}
          ${relearn.length ? '<button class="btn btn-ghost btn-block btn-sm" style="margin-top:10px" data-act="start" data-mode="relearn">开始遗忘恢复</button>' : ''}
        </div>
      </div>
      <div class="card" style="margin-top:18px">
        <div class="card-head"><h3>听力复习</h3><span class="hint">没听懂的句子与生词 · 到期 ${lnDue.length} 条</span></div>
        ${lnHtml}
      </div>`;
  }

  /* ================= 错题本 ================= */
  let MK_FILT = 'pending';

  function mistakeKindName(k) {
    return { g: '语法', r: '阅读', l: '听力', t: '翻译', w: '单词' }[k] || '其他';
  }
  function mistakeTitle(m) {
    if (m.kind === 'w') {
      const w = BY_ID[m.wordId];
      return w ? w.word + ' · ' + w.cn : (m.wordId || '单词错题');
    }
    if (m.kind === 't') return '中译英：' + m.q;
    return m.q;
  }
  function mistakeSub(m) {
    const base = m.kind === 'w'
      ? (m.type === 'spell' ? '拼写' : '词义 / 听辨') + ' · 已错 ' + (m.wrong || 0) + ' 次'
      : '已错 ' + (m.wrong || 0) + ' 次 · 答对 ' + (m.right || 0) + ' 次';
    return (m.topic ? m.topic + ' · ' : '') + (m.errType ? m.errType + ' · ' : '') + base;
  }
  function mistakeDueText(m) {
    const diff = Math.floor((Date.now() - (m.due || 0)) / DAY);
    if (isMastered(m)) {
      if (diff >= 0) return '已掌握 · 今天抽查';
      return '已掌握 · ' + Math.ceil(-diff) + ' 天后抽查';
    }
    if (diff >= 0) return diff === 0 ? '今天到期' : '已到期 ' + diff + ' 天';
    return Math.ceil(-diff) + ' 天后';
  }

  /* 还原“填上正确答案后的完整句子”，用于展示与翻译 */
  function mistakeCorrectSentence(m) {
    if (!m) return '';
    if (m.kind === 't') return m.en || m.answer || '';
    if (m.kind === 'w') return '';
    const ans = m.opts && m.ans != null ? m.opts[m.ans] : (m.answer || '');
    const q = m.q || '';
    if (!q) return ans || '';
    if (/_{2,}/.test(q)) return q.replace(/_{2,}/, ans);
    /* 纯中文题干（如“选出 child 的正确复数形式”）没有可还原的句子，只显示答案 */
    if (/[\u4e00-\u9fa5]/.test(q)) return ans || '';
    return q;
  }
  function mistakeZh(m) {
    if (!m) return '';
    if (m.kind === 't') return m.q || '';
    return m.zh || '';
  }
  async function aiMistakeTranslation(key, btn) {
    const m = S.mistakes && S.mistakes[key];
    if (!m) return;
    if (!aiConfigured()) { toast('请先在设置里配置 AI 接口'); return; }
    const sentence = mistakeCorrectSentence(m);
    if (!sentence) { toast('这道题没有可翻译的英文句子'); return; }
    const old = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '翻译中…'; }
    try {
      const text = await aiChat([
        { role: 'system', content: '你是英语老师。把用户给出的英文句子翻译成自然、准确的中文，只输出译文，不要解释。' },
        { role: 'user', content: sentence }
      ]);
      m.zh = String(text || '').trim().slice(0, 240);
      save();
      /* 就地更新，避免重新渲染把折叠面板关掉 */
      const holder = btn && btn.parentElement;
      if (holder) holder.textContent = m.zh;
      else renderMistakes();
      toast('中文翻译已生成');
    } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = old; }
      toast('翻译失败：' + aiErrText(e));
    }
  }

  function renderMistakes() {
    const all = mistakeList();
    const due = mistakeDue();
    const pending = all.filter((m) => !isMastered(m));
    const mastered = all.filter(isMastered);
    let list = MK_FILT === 'mastered' ? mastered : (MK_FILT === 'all' ? all : pending);
    list = list.slice().sort((a, b) => {
      const am = isMastered(a);
      const bm = isMastered(b);
      if (am !== bm) return am ? 1 : -1;
      return (a.due || 0) - (b.due || 0);
    });
    const mistakeRowHtml = (m) => {
      const w = m.wordId ? BY_ID[m.wordId] : null;
      const prompt = m.kind === 'w' ? (w ? w.word : m.wordId || '') : (m.q || '');
      const answer = m.opts && m.ans != null ? m.opts[m.ans] : (w ? w.word + ' — ' + w.cn : (m.en || m.reason || ''));
      const why = m.why || (m.kind !== 'w' ? m.reason : '') || '';
      const sentence = mistakeCorrectSentence(m);
      const zh = mistakeZh(m);
      const k = esc(m.key || '');
      return `<div class="mistake-row">
      <div class="mr-main">
        <div class="mr-top"><span class="mr-badge k-${m.kind}">${mistakeKindName(m.kind)}</span>
        ${m.errType ? '<span class="mr-tag">' + esc(m.errType) + '</span>' : ''}
        ${m.aiTag ? '<span class="mr-tag mk-ai">AI：' + esc(m.aiTag) + '</span>' : ''}
        ${(m.wrongStreak || 0) >= 3 ? '<span class="mr-tag mk-warn">连错 ' + (m.wrongStreak || 0) + ' 次</span>' : ''}
        ${m.topic ? '<span class="mr-tag">' + esc(m.topic) + '</span>' : ''}
        <span class="mr-box">第 ${(m.box || 0)} 轮 / 5 · 连对 ${(m.streak || 0)} · 掌握度 ${mistakeMastery(m)}%</span>
        ${m.verified ? '<span class="mr-tag ok-tag">变式已验证</span>' : (m.needVariant ? '<span class="mr-tag mk-warn">待变式验证</span>' : '')}</div>
        <div class="mr-title">${esc(mistakeTitle(m))}</div>
        <div class="mr-sub">${esc(mistakeSub(m))} · ${esc(mistakeDueText(m))}${m.lastWrong ? ' · 上次误选：' + esc(String(m.lastWrong).slice(0, 40)) : ''}</div>
      </div>
      ${isMastered(m) ? '<span class="mr-due ok">已掌握</span>' : '<span class="mr-due">待强化</span>'}
    </div>
    <details class="mk-detail">
      <summary>答案与讲解 · 填写错因</summary>
      <div class="mk-detail-body">
        ${prompt && m.kind !== 'w' ? '<div class="mk-line"><b>题目</b><span>' + esc(prompt) + '</span></div>' : ''}
        ${m.lastWrong ? '<div class="mk-line"><b>你的答案</b><span class="mk-wrong">' + esc(String(m.lastWrong).slice(0, 140)) + '</span></div>' : ''}
        <div class="mk-line"><b>正确答案</b><span class="mk-answer">${esc(answer || '—')}</span></div>
        ${why ? '<div class="mk-line"><b>解析</b><span>' + esc(why) + '</span></div>' : ''}
        ${sentence ? '<div class="mk-line"><b>正确句子</b><span class="mk-answer">' + esc(sentence) + '</span></div>' : ''}
        ${sentence ? '<div class="mk-line"><b>中文翻译</b><span>' + (zh
          ? esc(zh)
          : '<button class="btn btn-ghost btn-sm" data-act="mk-translate" data-key="' + k + '">用 AI 翻译正确句子</button>') + '</span></div>' : ''}
        <div class="mk-reason-wrap">
          <label>我当时是怎么想的（错因）</label>
          <textarea class="mk-reason" data-key="${k}" placeholder="例如：把 past 看成 passed，没注意时态…">${esc(m.userReason || '')}</textarea>
          <div class="mk-acts">
            <button class="btn btn-soft btn-sm" data-act="mk-save-reason" data-key="${k}">保存错因</button>
            <button class="btn btn-ghost btn-sm" data-act="mk-ai-reason" data-key="${k}">AI 识别错因</button>
            ${(m.wrongStreak || 0) >= 3 ? '<button class="btn btn-primary btn-sm" data-act="mk-intensive" data-key="' + k + '">进入同类型强化</button>' : ''}
            ${m.aiTag ? '<span class="mr-tag mk-ai">AI 判定：' + esc(m.aiTag) + '</span>' : ''}
          </div>
        </div>
      </div>
    </details>`;
    };
    /* 按错误类型分组，默认只展开今天到期的组，避免列表过长 */
    const picked = list.slice(0, 60);
    const groups = {};
    picked.forEach((m) => {
      const tag = m.aiTag || m.errType || '未分类';
      const gk = (m.skill || 'grammar') + '::' + tag;
      if (!groups[gk]) groups[gk] = { skill: m.skill || 'grammar', tag: tag, items: [] };
      groups[gk].items.push(m);
    });
    const groupArr = Object.keys(groups).map((k) => groups[k]).sort((a, b) => b.items.length - a.items.length);
    const skillCode = { grammar: 'g', reading: 'r', listening: 'l', writing: 't', vocab: 'w' };
    const rows = groupArr.map((g) => {
      const pendN = g.items.filter((m) => !isMastered(m)).length;
      const dueN = g.items.filter((m) => (m.due || 0) <= Date.now()).length;
      return '<details class="mk-group"' + (dueN ? ' open' : '') + '><summary>' +
        '<b>' + esc(g.tag) + '</b>' +
        '<span class="mk-group-meta">' + mistakeKindName(skillCode[g.skill] || 'g') + ' · ' + g.items.length + ' 道' +
        (pendN ? ' · 待强化 ' + pendN : '') + (dueN ? ' · 今天到期 ' + dueN : '') + '</span>' +
        '<span class="mk-group-arrow">展开 / 收起</span></summary>' +
        '<div class="mk-group-body">' + g.items.map(mistakeRowHtml).join('') + '</div></details>';
    }).join('');

    const tabs = [['pending', '待强化', pending.length], ['mastered', '已掌握', mastered.length], ['all', '全部', all.length]].map((x) =>
      `<button data-act="mk-filter" data-f="${x[0]}" class="${MK_FILT === x[0] ? 'on' : ''}">${x[1]} ${x[2]}</button>`).join('');

    /* 统计重复错误最多的知识点 */
    const topicMap = {};
    all.forEach((m) => {
      if (!m.topic) return;
      const o = topicMap[m.topic] || (topicMap[m.topic] = { topic: m.topic, wrong: 0, count: 0 });
      o.wrong += m.wrong || 0;
      o.count++;
    });
    const top = Object.keys(topicMap).map((k) => topicMap[k]).sort((a, b) => b.wrong - a.wrong).slice(0, 5);
    /* 按错误原因聚合并合并：同类原因 ≥3 次提示并入薄弱点 */
    const errMap = {};
    all.forEach((m) => {
      const tag = m.aiTag || m.errType;
      if (!tag) return;
      const gk = (m.skill || 'grammar') + '::' + tag;
      if (!errMap[gk]) errMap[gk] = { skill: m.skill || 'grammar', tag: tag, count: 0, topic: '', inFocus: false };
      errMap[gk].count++;
      if (!errMap[gk].topic && m.topic) errMap[gk].topic = m.topic;
    });
    const hotErr = Object.keys(errMap).map((k) => errMap[k]).filter((g) => g.count >= 3).sort((a, b) => b.count - a.count);
    hotErr.forEach((g) => {
      const hit = focusForTopic(g.skill, g.topic);
      g.inFocus = !!(hit && !hit.item.done);
      g.focusDone = !!(hit && hit.item.done);
    });
    /* 专项训练：高频错因与薄弱点自动进入，统一放在错题本里发起 */
    const focusKeys = Object.keys(S.focus || {}).filter((k) => !S.focus[k].done);
    const focusDone = Object.keys(S.focus || {}).filter((k) => S.focus[k].done).length;
    const focusList = focusKeys.map((k) => Object.assign({ key: k }, S.focus[k]));
    focusList.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    const focusSrc = (f) => f.auto === 'weak' ? '薄弱点' : f.auto === 'err' ? '高频错因' : '反复出错';
    const focusHtml = '<div class="card focus-box" style="margin-bottom:18px">' +
      '<div class="card-head"><h3>专项训练</h3><span class="hint">薄弱点与高频错因自动进入 · 待练 ' + focusList.length + ' 个' + (focusDone ? ' · 已完成 ' + focusDone + ' 个' : '') + '</span></div>' +
      (focusList.length
        ? focusList.map((f) => '<div class="list-row"><div><b>' + esc(f.topic) + '</b>' +
          '<div class="muted">' + esc(focusSrc(f)) + (f.errTag ? ' · ' + esc(f.errTag) : '') + (f.wrong ? ' · 累计 ' + f.wrong + ' 次' : ' · 正确率偏低') + '</div></div>' +
          '<button class="btn btn-soft btn-sm" data-act="focus-start" data-key="' + esc(f.key) + '">开始专项</button></div>').join('')
        : '<div class="empty" style="padding:18px"><p>暂时没有需要专项训练的知识点。同一知识点累计错 3 次、或同类错因累计 3 次，会自动出现在这里。</p></div>') +
      '</div>';
    const hotErrHtml = hotErr.length ? '<div class="card hot-err" style="margin-bottom:18px">' +
      '<div class="card-head"><h3>高频错因</h3><span class="hint">同类原因 ≥3 次，自动并入专项训练</span></div>' +
      hotErr.map((g) => '<div class="list-row"><div><b>' + esc(g.tag) + '</b>' +
        '<div class="muted">' + mistakeKindName({ grammar: 'g', reading: 'r', listening: 'l', writing: 't', vocab: 'w' }[g.skill] || 'g') +
        ' · 共 ' + g.count + ' 次' + (g.topic ? ' · 主要知识点：' + esc(g.topic) : '') + '</div></div>' +
        (g.inFocus
          ? '<span class="mr-tag mk-ai">已在专项训练</span>'
          : g.focusDone
            ? '<span class="mr-tag">专项已完成</span>'
            : '<button class="btn btn-soft btn-sm" data-act="mk-merge-err" data-skill="' + esc(g.skill) + '" data-tag="' + esc(g.tag) + '" data-topic="' + esc(g.topic || '') + '">并入专项训练</button>') +
        '</div>').join('') +
      '</div>' : '';
    const topicHtml = top.length ? top.map((t, i) => `<div class="list-row">
      <div style="display:flex;align-items:center;gap:10px"><span class="rank">${i + 1}</span><b>${esc(t.topic)}</b></div>
      <span class="muted" style="font-size:12px">${t.count} 道题 · 累计错 ${t.wrong} 次</span>
    </div>`).join('') : '<div class="empty" style="padding:22px"><p>还没有重复错误的知识点。</p></div>';

    document.getElementById('view-mistakes').innerHTML = `
      <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;margin-bottom:18px">
        <div>
          <div class="stat-label">今日待强化</div>
          <div class="stat-value" style="margin:6px 0 2px">${due.length} <small>道错题</small></div>
          <p class="muted" style="max-width:680px;line-height:1.7">错题按“技能 + 知识点 + 错误类型”分类；答错缩短间隔，答对延长间隔；连续答对 3 次且到第 5 轮才算掌握。同一知识点累计错 3 次、或同类错因累计 3 次，都会自动并入专项训练。</p>
        </div>
        <button class="btn btn-primary btn-lg" data-act="mk-practice" ${due.length ? '' : 'disabled'}>开始强化（最多 10 题）</button>
      </div>
      <div class="grid-3" style="margin-bottom:18px">
        ${statCard('错题总数', all.length, '道', '自动收集并按知识点归档')}
        ${statCard('待强化', pending.length, '道', '到期后会在这里提醒')}
        ${statCard('已掌握', mastered.length, '道', '连对 5 次后转 7/30/60 天抽查')}
      </div>
      ${focusHtml}
      ${hotErrHtml}
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h3>错题列表</h3><div class="seg small">${tabs}</div></div>
          ${rows || '<div class="empty"><h4>还没有错题</h4><p>做课程自测、周测验、训练或月末测试时，答错的题会自动出现在这里。</p></div>'}
        </div>
        <div class="card">
          <div class="card-head"><h3>重复错误最多的知识点</h3><span class="hint">优先补这些</span></div>
          ${topicHtml}
          <div class="card-head" style="margin-top:18px"><h3>复习节奏</h3></div>
          <div class="list-row"><div>原题巩固<div class="muted">第 1 次：当天重做，立刻纠正</div></div><b>当天</b></div>
          <div class="list-row"><div>变式复习<div class="muted">第 2 次：同知识点新题</div></div><b>1–2 天</b></div>
          <div class="list-row"><div>独立输出<div class="muted">第 3 次：自己造一个句子</div></div><b>2–4 天</b></div>
          <div class="list-row"><div>长期巩固<div class="muted">连对 5 次后标记掌握，再按 7 / 30 / 60 天抽查</div></div><b>7–15 天</b></div>
        </div>
      </div>`;
  }

  /* AI 错因识别：同类错因累计 ≥3 次时并入薄弱点专项 */
  function syncErrorFocus(skill, tag, topicFallback) {
    if (!tag) return 0;
    const all = mistakeList();
    const same = all.filter((m) => (m.skill || 'grammar') === skill && (m.aiTag || m.errType) === tag);
    if (same.length < 3) return 0;
    const tmap = {};
    same.forEach((m) => { if (m.topic) tmap[m.topic] = (tmap[m.topic] || 0) + 1; });
    const topic = Object.keys(tmap).sort((a, b) => tmap[b] - tmap[a])[0] || topicFallback;
    if (!topic) return 0;
    if (!S.focus) S.focus = {};
    const fk = skill + ':' + topic;
    const prev = S.focus[fk];
    if (prev && !prev.done) return 0;
    /* 已完成过的专项，只有又新增错题才重新打开，避免每次打开错题本就重复生成 */
    if (prev && prev.done && same.length <= (prev.wrong || 0)) return 0;
    S.focus[fk] = { skill: skill, topic: topic, level: (prev && prev.level) || 'A2', wrong: same.length, createdAt: Date.now(), done: false, errTag: tag };
    S.planDirty = true;
    save();
    return same.length;
  }
  async function aiMistakeReason(key, btn) {
    const m = S.mistakes && S.mistakes[key];
    if (!m) return;
    if (!aiConfigured()) { toast('请先在设置里配置 AI 接口'); return; }
    const det = btn ? btn.closest('details') : null;
    const ta = det ? det.querySelector('.mk-reason') : null;
    if (ta) m.userReason = ta.value.trim();
    const w = m.wordId ? BY_ID[m.wordId] : null;
    const prompt = [
      '题目：' + (m.q || (w ? w.word : '') || '（未记录题干）'),
      '正确答案：' + (m.opts && m.ans != null ? m.opts[m.ans] : (w ? w.word + ' — ' + w.cn : (m.en || m.reason || ''))),
      m.lastWrong ? '学生误选：' + m.lastWrong : '',
      m.userReason ? '学生自述：' + m.userReason : '',
      '已有分类：' + (m.errType || '无')
    ].filter(Boolean).join('\n');
    const messages = [
      { role: 'system', content: '你是英语错题归因助手。根据题目、正确答案、学生误选和学生自述，判断根本错误原因。只输出一个不超过 8 个汉字的中文标签，例如：时态错误、介词搭配、词义混淆、拼写错误、主谓一致、从句结构、阅读理解偏差、粗心。不要输出任何其他文字。' },
      { role: 'user', content: prompt }
    ];
    if (btn) { btn.textContent = '识别中…'; btn.disabled = true; }
    try {
      const out = await aiChat(messages);
      const tag = String(out || '').replace(/[\s。，,.;；:：]/g, '').slice(0, 12) || '未判定';
      m.aiTag = tag;
      save();
      const n = syncErrorFocus(m.skill || 'grammar', tag, m.topic);
      renderMistakes();
      toast('AI 判定错因：' + tag + (n ? '，同类已满 ' + n + ' 次，已并入薄弱点' : ''));
    } catch (e) {
      if (btn) { btn.textContent = 'AI 识别错因'; btn.disabled = false; }
      toast('识别失败：' + aiErrText(e));
    }
  }

  /* ---------- 语法考点识别与造句检测 ---------- */
  const GRAMMAR_HINTS = [
    { name: '倒装', re: /\b(never|seldom|hardly|rarely|little|not only|no sooner|neither|nor|here comes|there goes|only (when|after|then|if))\b/i, rule: '否定词或 only 置于句首时助动词提前（Never have I…）；或地点/方向状语前置＋完全倒装（Here comes the bus.)', example: 'Never have I seen such a beautiful city.' },
    { name: '虚拟语气', re: /\b(if i were|would have|would|could have|had known|were to)\b/i, rule: '与现在事实相反：If + 过去式(were), would/could + 动词原形；与过去相反：If + had done, would have done', example: 'If I were you, I would take that offer.' },
    { name: '定语从句', re: /\b(who|whom|whose|which|that|where|when)\b[^.]{0,40}\b(is|are|was|were|has|have|can|will)\b/i, rule: '先行词 + 关系词(who/which/that/whose/where/when) + 从句', example: 'The book that you lent me is really useful.' },
    { name: '宾语从句', re: /\b(asked|know|wonder|believe|think|said|told|whether|if)\b[^.]{0,30}\b(that|if|whether|what|when|where|why|how)\b/i, rule: '主句 + that/if/whether/疑问词 + 陈述语序（从句不倒装）', example: 'She asked me whether I had finished the report.' },
    { name: '主语从句', re: /\b(what|whether|that)\b[^.]{0,25}\b(is|was|makes|surprised|matters)\b/i, rule: 'What / That / Whether 引导的从句作主语，谓语用单数', example: 'What he said surprised everyone.' },
    { name: '状语从句', re: /\b(when|while|because|although|though|if|unless|as soon as|so that|even if)\b/i, rule: '从属连词(when/if/because/although/while…) + 从句，注意主将从现', example: 'Although it was raining, we went out for a walk.' },
    { name: '非谓语动词', re: /\b(having (done|finished|seen)|to (be|do|go|make|learn|improve)|-ing\b)/i, rule: 'to do / doing / done 作主语、宾语、定语或状语（一个句子里不能有两个谓语）', example: 'Having finished the work, she went home.' },
    { name: '主谓一致', re: /\b(the number of|a number of|either|neither|each of|everyone|nobody)\b/i, rule: '主语与谓语在人称和数上保持一致（The number of… 用单数）', example: 'The number of students has increased this year.' },
    { name: '强调句', re: /\bit (is|was)\b[^.]{0,40}\bthat\b/i, rule: 'It is/was + 被强调部分 + that/who + 其余部分', example: 'It was in 2019 that we first met.' },
    { name: 'there be', re: /\bthere (is|are|was|were)\b/i, rule: 'There is/are + 名词 + 地点或时间（就近原则）', example: 'There are two books on the desk.' },
    { name: '反义疑问句', re: /\b(don't|doesn't|didn't|isn't|aren't|wasn't|weren't|won't|can't)\s+(you|he|she|it|they|we)\b/i, rule: '陈述句 + 简短问句：前肯后否、前否后肯，助动词与主语一致', example: 'You like coffee, don\'t you?' },
    { name: '感叹句', re: /^(what|how)\b/i, rule: 'What + (a/an) + 形容词 + 名词 + 主谓！／ How + 形容词/副词 + 主谓！', example: 'What a lovely day it is!' },
    { name: '祈使句', re: /^(please\b|don't\b|let's\b)/i, rule: '动词原形开头，否定用 Don\'t + 动词原形', example: 'Please close the window before you leave.' },
    { name: '现在完成进行时', re: /\b(have|has)\s+been\s+\w+ing\b/i, rule: 'have/has been + 动词-ing', example: 'She has been reading for two hours.' },
    { name: '现在完成时', re: /\b(have|has)\s+(\w+ed|been|gone|done|seen|made|taken|written|eaten|read|known|spoken|kept)\b/i, rule: 'have/has + 过去分词', example: 'They have finished their homework.' },
    { name: '现在进行时', re: /\b(am|is|are)\s+\w+ing\b/i, rule: 'be（am/is/are）+ 动词-ing', example: 'They are playing football now.' },
    { name: '一般将来时', re: /\b(will|be going to|is going to|are going to|am going to)\b/i, rule: 'will + 动词原形 / be going to + 动词原形', example: 'I will call you tomorrow.' },
    { name: '被动语态', re: /\b(am|is|are|was|were|be|been)\s+\w+(ed|en)\b/i, rule: 'be + 过去分词', example: 'The room is cleaned every day.' },
    { name: '一般过去时', re: /\b(was|were|did)\b|\b(yesterday|last\s+(night|week|month|year))\b|\b\w+ed\b/i, rule: '动词过去式 / was/were / did', example: 'He watched TV last night.' },
    { name: '情态动词', re: /\b(can|could|must|should|may|might|have to|has to)\b/i, rule: '情态动词 + 动词原形', example: 'You should drink more water.' },
    { name: '比较级', re: /\b\w+er\s+than\b|\bmore\s+\w+\s+than\b/i, rule: '形容词比较级 + than', example: 'This book is easier than that one.' },
    { name: '一般现在时', re: /\b(every day|every week|usually|often|always|sometimes|never)\b/i, rule: '主语 + 动词原形（第三人称单数加 s）', example: 'She goes to school every day.' }
  ];
  const VAGUE_POINTS = /^(语法|语法基础|语法点|本题语法点|英语语法|时态|综合|综合练习|待补充|unknown|other)$/i;
  function cleanPointName(x) {
    const s = String(x == null ? '' : x).trim();
    if (!s || VAGUE_POINTS.test(s)) return '';
    return s;
  }
  /* 还原常见缩写，便于识别 I'm working / you're playing / he's reading */
  function normEn(s) {
    return String(s == null ? '' : s).replace(/[’]/g, "'")
      .replace(/\bI'm\b/gi, 'I am')
      .replace(/\b(you|we|they)'re\b/gi, '$1 are')
      .replace(/\b(he|she|it)'s\b/gi, '$1 is');
  }
  /* 从原题、正确选项和解析里推断真实考点，避免显示“语法基础” */
  function inferGrammarPoint(m) {
    const own = cleanPointName(m.topic) || cleanPointName(m.errType);
    if (own) return own;
    const opts = (m.opts || []).join(' ');
    const correct = (m.opts && m.ans != null && m.opts[m.ans]) ? m.opts[m.ans] : '';
    const text = normEn([m.q, correct, opts, m.why].join(' '));
    for (let i = 0; i < GRAMMAR_HINTS.length; i++) {
      if (GRAMMAR_HINTS[i].re.test(text)) return GRAMMAR_HINTS[i].name;
    }
    return '本题语法点';
  }

  /* 变式复习：原题 → 同知识点新题 → 独立造句 */
  function altQuestion(m) {
    const kp = cleanPointName(m.topic) || inferGrammarPoint(m);
    const list = grammarIndex().filter((x) => x.topic === kp && qKey(x.q[0]) !== qKey(m.q));
    if (!list.length) return null;
    const fresh = list.filter((x) => isFresh('g:' + qKey(x.q[0])));
    return (fresh.length ? fresh : list)[0].q;
  }

  function prepareMistake(m) {
    const base = { m: m, key: m.key, variant: m.variant || 0 };
    if (m.kind === 'g' || m.kind === 'r' || m.kind === 'l') {
      if (m.kind === 'g' && ((m.variant || 0) === 1 || m.needVariant)) {
        const alt = altQuestion(m);
        if (alt) {
          return Object.assign(base, { mode: 'choice', head: alt[0], options: alt[1], ans: alt[1][alt[2]], why: alt[3], label: '同知识点变式', isVariant: true });
        }
      }
      if (m.kind === 'g' && (m.variant || 0) === 2) {
        /* 造句题：给结构规则 + 通用示例句，要求用规则自己造句，不要求复现原句 */
        const kp = inferGrammarPoint(m);
        const hint = GRAMMAR_HINTS.find((x) => x.name === kp);
        const sample = (hint && hint.example) || mistakeCorrectSentence(m) || '';
        const ruleTxt = hint ? hint.rule : '句中必须真正出现该语法结构（换词改写不算）';
        return Object.assign(base, {
          mode: 'self',
          head: '用「' + kp + '」自己造一个句子',
          sub: '必须符合：' + ruleTxt + '。' +
            (sample ? '示例句只作示范，照抄示例或只替换个别名词不算通过；' : '') +
            '写完点「AI 批改」，由 AI 按规则判定。',
          ref: sample, isVariant: true
        });
      }
      const opts = m.opts || [];
      return Object.assign(base, {
        mode: 'choice', head: m.q, options: opts,
        ans: opts[m.ans], why: m.why || '', listen: m.kind === 'l', audio: m.audio || listenAudioFor(m.q)
      });
    }
    if (m.kind === 't') return Object.assign(base, { mode: 'input', head: '中译英：' + m.q, keys: m.keys || [], ref: m.en || '' });
    const w = BY_ID[m.wordId];
    if (!w) return null;
    const type = (m.type === 'spell' || m.type === 'c2w' || m.type === 'cloze' || m.type === 'listen') ? m.type : 'w2c';
    if (type === 'spell') return Object.assign(base, { mode: 'spell', head: w.cn, w: w });
    if (type === 'c2w') {
      return Object.assign(base, { mode: 'choice', head: w.cn, sub: '选择对应的英文单词', options: wordOptions(w), ans: w.word, why: w.word + ' — ' + w.cn, w: w });
    }
    if (type === 'listen') {
      return Object.assign(base, { mode: 'choice', head: '点击播放，选出你听到的单词', options: wordOptions(w), ans: w.word, why: w.word + ' — ' + w.cn, listen: true, w: w });
    }
    if (type === 'cloze' && clozeOf(w)) {
      return Object.assign(base, { mode: 'choice', head: clozeOf(w), sub: '选择最合适的单词填空', options: clozeOptions(w), ans: w.word, why: w.word + ' — ' + w.cn, w: w });
    }
    return Object.assign(base, { mode: 'choice', head: w.word, sub: w.ipa + ' · 选择正确释义', options: cnOptions(w), ans: w.cn, why: w.word + ' — ' + w.cn, w: w });
  }

  /* 连续答错 3 次以上：从同知识点题库抽不同题目做强化 */
  function intensivePool(m) {
    const out = [];
    const seen = {};
    if (m.kind === 'w') {
      const w = BY_ID[m.wordId];
      const topic = w ? w.topic : '';
      /* 保持与原题同一题型，避免「拼写错」却练成简单的词义选择 */
      const want = (m.type === 'spell' || m.type === 'c2w' || m.type === 'cloze' || m.type === 'listen') ? m.type : 'w2c';
      const cand = shuffle(WORDS.filter((x) => x.id !== m.wordId && x.li <= userLi() && (!topic || x.topic === topic)));
      cand.slice(0, 5).forEach((x) => {
        let t = want;
        if (t === 'cloze' && !clozeOf(x)) t = 'c2w';
        out.push({ key: 'int:' + x.id, kind: 'w', type: t, wordId: x.id, skill: 'vocab', topic: x.topic, level: x.level, wrong: 0 });
      });
      return out;
    }
    const target = (m.topic || '').trim();
    const add = function (x) {
      const prompt = x.q[0];
      const k = qKey(prompt);
      if (seen[k] || (m.q && k === qKey(m.q))) return;
      seen[k] = 1;
      out.push({ key: 'int:' + k, kind: 'g', skill: x.skill || 'grammar', topic: x.topic, level: x.level, q: prompt, opts: x.q[1].slice(), ans: x.q[2], why: x.q[3], wrong: 0 });
    };
    shuffle(grammarIndex()).forEach((x) => { if (target && x.topic === target) add(x); });
    /* 同知识点题目不足时，用同等级的其他题打乱补足，避免每次都抽到最简单的那几道 */
    if (out.length < 3) {
      const filler = shuffle(grammarIndex().filter((x) => (!target || x.topic !== target) && (!m.level || x.level === m.level)));
      filler.forEach((x) => { if (out.length < 5) add(x); });
      if (out.length < 5) shuffle(grammarIndex()).forEach((x) => { if (out.length < 5 && (!target || x.topic !== target)) add(x); });
    }
    return out.slice(0, 5);
  }
  function startIntensive(key) {
    const m = S.mistakes && S.mistakes[key];
    if (!m) return;
    const pool = intensivePool(m);
    if (pool.length < 3) { toast('同类型题目不足 3 道，先复习原题与解析'); return; }
    const items = pool.map(prepareMistake).filter(Boolean);
    if (!items.length) { toast('强化题目生成失败'); return; }
    trackStart();
    STUDY.open = true;
    STUDY.day = 0;
    STUDY.block = 'm';
    STUDY.mItems = items;
    STUDY.mIndex = 0;
    STUDY.mDone = {};
    STUDY.timerStarted = false;
    STUDY.selfOk = {};
    STUDY.quizLocked = false;
    STUDY.focusKey = null;
    STUDY.intensiveKey = key;
    document.getElementById('studyTag').textContent = 'INTENSIVE · 同类型强化';
    document.getElementById('studyTitle').textContent = '强化训练 · ' + items.length + ' 题';
    document.getElementById('studyMask').hidden = false;
    document.body.style.overflow = 'hidden';
    renderMistakePractice();
  }

  function startMistakePractice() {
    const due = shuffle(mistakeDue());
    if (!due.length) { toast('今天没有到期错题，明天再来巩固'); return; }
    trackStart();
    const items = due.slice(0, 10).map(prepareMistake).filter(Boolean);
    if (!items.length) { toast('错题数据需要重新生成'); return; }
    /* 同一单词只保留一道题（拼写优先），避免词义题先把单词露出来 */
    const byWord = {};
    const uniq = [];
    items.forEach((it) => {
      const wid = it.w ? it.w.id : (it.m && it.m.wordId);
      if (!wid) { uniq.push(it); return; }
      if (!byWord[wid]) { byWord[wid] = it; uniq.push(it); return; }
      if (it.mode === 'spell' && byWord[wid].mode !== 'spell') {
        const idx = uniq.indexOf(byWord[wid]);
        if (idx >= 0) uniq[idx] = it;
        byWord[wid] = it;
      }
    });
    STUDY.open = true;
    STUDY.day = 0;
    STUDY.block = 'm';
    STUDY.mItems = uniq;
    STUDY.mIndex = 0;
    STUDY.mDone = {};
    STUDY.timerStarted = false;
    STUDY.selfOk = {};
    STUDY.quizLocked = false;
    STUDY.focusKey = null;
    document.getElementById('studyTag').textContent = 'MISTAKE · 强化训练';
    document.getElementById('studyTitle').textContent = '错题强化 · ' + uniq.length + ' 题';
    document.getElementById('studyMask').hidden = false;
    document.body.style.overflow = 'hidden';
    renderMistakePractice();
  }

  /* 错题练习逐题展示：做完当前题才出现下一题，避免前一题泄露后一题答案 */
  function renderMistakePractice() {
    const items = STUDY.mItems || [];
    const body = document.getElementById('studyBody');
    const foot = document.getElementById('studyFoot');
    if (!items.length) { toast('没有可练习的题目'); return; }
    if (!STUDY.mDone) STUDY.mDone = {};
    if (typeof STUDY.mIndex !== 'number' || STUDY.mIndex < 0) STUDY.mIndex = 0;
    if (STUDY.mIndex >= items.length) STUDY.mIndex = items.length - 1;
    const i = STUDY.mIndex;
    const it = items[i];
    const m = it.m || {};
    const res = STUDY.mDone[i];
    const tags = '<div class="mk-tags">' +
      '<span class="mr-badge k-' + (m.kind || 'g') + '">' + mistakeKindName(m.kind) + '</span>' +
      '<span class="mr-tag">考点：' + esc(inferGrammarPoint(m)) + '</span>' +
      (m.topic && m.topic !== inferGrammarPoint(m) ? '<span class="mr-tag">' + esc(m.topic) + '</span>' : '') +
      (m.errType ? '<span class="mr-tag">' + esc(m.errType) + '</span>' : '') +
      '<span class="mr-tag">' + (STUDY.intensiveKey ? '同类型变式' : (it.label || '原题复现')) + '</span></div>';
    const whyCls = 'q-why' + (res ? ' show ' + (res.ok ? 'ok' : 'no') : '');
    let html = '';
    if (it.mode === 'choice') {
      html = '<div class="q-item" id="mebox' + i + '">' + tags +
        '<div class="q-item-title">' + esc(it.head) + '</div>' +
        (it.sub ? '<div class="q-sub" style="margin-bottom:8px">' + esc(it.sub) + '</div>' : '') +
        (it.listen ? '<div style="margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn btn-soft btn-sm" data-act="mk-say" data-i="' + i + '">播放发音</button>' + mkRateHtml() + '</div>' : '') +
        '<div class="q-opts">' + it.options.map((o, j) => {
          const cls = res ? (o === it.ans ? ' ok' : (res.chosen === o ? ' no' : '')) : '';
          return '<label class="q-opt' + cls + '"><input type="radio" name="meq' + i + '" value="' + j + '"' + (res ? ' disabled' : '') + ' /><span>' + 'ABCD'[j] + '. ' + esc(o) + '</span></label>';
        }).join('') +
        '</div><div class="' + whyCls + '" id="mewhy' + i + '">' + (res ? mistakeFeedbackText(it, res) : '') + '</div></div>';
    } else if (it.mode === 'spell') {
      html = '<div class="q-item" id="mebox' + i + '">' + tags +
        '<div class="q-item-title">' + esc(it.head) + ' · ' + esc(it.w.ipa) + '</div>' +
        '<div style="margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn btn-soft btn-sm" data-act="mk-say" data-i="' + i + '">播放单词</button>' + mkRateHtml() + '</div>' +
        '<input class="spell-input' + (res ? (res.ok ? ' good' : ' bad') : '') + '" id="mein' + i + '" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入英文单词" value="' + (res ? esc(res.chosen) : '') + '"' + (res ? ' disabled' : '') + ' />' +
        '<div class="' + whyCls + '" id="mewhy' + i + '">' + (res ? mistakeFeedbackText(it, res) : '') + '</div></div>';
    } else if (it.mode === 'self') {
      html = '<div class="q-item" id="mebox' + i + '">' + tags +
        '<div class="q-item-title">' + esc(it.head) + '</div>' +
        '<div class="q-sub" style="margin-bottom:8px">' + esc(it.sub) + '</div>' +
        '<textarea class="write-box" id="meself' + i + '" placeholder="按上面的规则自己造一句（不要照抄示例）..."' + (res ? ' disabled' : '') + '>' + (res ? esc(res.chosen) : '') + '</textarea>' +
        (res ? '' : '<div class="self-acts">' +
          (aiConfigured()
            ? '<button class="btn btn-primary btn-sm" data-act="mk-ai-check" data-i="' + i + '">AI 批改</button>'
            : '<span class="hint">未配置 AI，无法判定是否通过；请到设置填写 AI 接口</span>') +
          (it.ref ? '<button class="btn btn-ghost btn-sm" data-act="mk-giveup" data-i="' + i + '">不会写，看示例句</button>' : '') +
          '</div><div class="hint" id="meai' + i + '" style="margin-top:6px"></div>') +
        '<div class="' + whyCls + '" id="mewhy' + i + '">' + (res ? mistakeFeedbackText(it, res) : '') + '</div></div>';
    } else {
      html = '<div class="q-item" id="mebox' + i + '">' + tags +
        '<div class="q-item-title">' + esc(it.head) + '</div>' +
        '<input class="tr-input' + (res ? (res.ok ? ' ok' : ' no') : '') + '" id="mein' + i + '" placeholder="输入英文翻译" value="' + (res ? esc(res.chosen) : '') + '"' + (res ? ' disabled' : '') + ' />' +
        '<div class="' + whyCls + '" id="mewhy' + i + '">' + (res ? mistakeFeedbackText(it, res) : '') + '</div>' +
        (res && aiConfigured() ? '<div class="self-acts"><button class="btn btn-ghost btn-sm" data-act="mk-ai-check" data-i="' + i + '">AI 审查我的翻译</button></div><div class="hint" id="meai' + i + '" style="margin-top:6px"></div>' : '') +
        '</div>';
    }
    body.innerHTML = '<div class="study-plan-row"><span>第 ' + (i + 1) + ' / ' + items.length + ' 题</span><span>' +
      (STUDY.intensiveKey ? '同类型强化 · 逐题作答' : '错题复习 · 逐题作答') + '</span></div>' +
      '<p class="study-goal">' + (STUDY.intensiveKey
        ? '这道题已连续答错 3 次以上，进入同知识点强化。下面是同类型的其他题目，完成本组后才会解除强化标记。'
        : '这些题来自你之前的错误，会按“原题 → 同知识点变式 → 独立造句”三轮复习。答对会升级，答错会缩短间隔重新排队。') + '</p>' +
      '<div class="quiz-form">' + html + '</div>';
    if (res) {
      foot.innerHTML = i < items.length - 1
        ? '<button class="btn btn-primary btn-block btn-lg" data-act="mk-next">下一题</button>'
        : '<button class="btn btn-primary btn-block btn-lg" data-act="mk-submit">' + (STUDY.intensiveKey ? '提交强化训练' : '提交并更新记忆曲线') + '</button>';
    } else {
      foot.innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="mk-grade">' + (i < items.length - 1 ? '提交，进入下一题' : '提交这题') + '</button>';
    }
    body.scrollTop = 0;
    if (!STUDY.timerStarted) {
      STUDY.timerStarted = true;
      STUDY.startedAt = Date.now();
      clockStart(items.length * TIME_LIMIT.mcq, 'studyTimer', function () { submitMistakePractice(true); });
    }
  }

  /* 单题反馈文案：给出可核对的具体答案，造句/翻译题给参考句子而不是解析 */
  function mistakeFeedbackText(it, res) {
    const m = it.m || {};
    const model = mistakeCorrectSentence(m);
    let answerText = '';
    if (it.mode === 'self') answerText = model || it.ref || '';
    else if (it.mode === 'input') answerText = it.ref || model;
    else if (it.mode === 'spell') answerText = it.w.word;
    else answerText = it.ans;
    const zh = (it.mode === 'self' || it.mode === 'input') ? mistakeZh(m) : '';
    const why = it.why || m.why || '';
    if (res && res.ok) return '正确。' + why;
    const dot = /[.!?。？！]$/.test(String(answerText || '')) ? '' : '。';
    if (it.mode === 'self' || it.mode === 'input') {
      return '示例句（供参考，不需要照抄）：' + (answerText || '—') + (zh ? '（' + zh + '）' : '') + dot +
        (why ? '解析：' + why : '');
    }
    return '正确答案：' + (answerText || '—') + dot + why;
  }

  /* 造句 / 中译英：配置 AI 后可以审查学生写的英文 */
  async function aiCheckSelf(i, btn) {
    const it = (STUDY.mItems || [])[i];
    if (!it) return;
    if (!aiConfigured()) { toast('请先在设置里配置 AI 接口'); return; }
    const isSelf = it.mode === 'self';
    const el = document.getElementById((isSelf ? 'meself' : 'mein') + i);
    const text = el ? String(el.value || '').trim() : '';
    /* 翻译题在判分后输入框会被禁用，仍可读取已保存的作答 */
    const answered = text || ((STUDY.mDone && STUDY.mDone[i] && STUDY.mDone[i].chosen) || '');
    if (!answered) { toast(isSelf ? '先写出你的句子，再让 AI 批改' : '先写出你的翻译，再让 AI 审查'); return; }
    const ref = mistakeCorrectSentence(it.m || {}) || it.ref || '';
    /* 造句题不允许照抄示例：与示例逐词相同直接拦下，不浪费一次 AI 批改 */
    if (isSelf && ref) {
      const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z' ]/g, '').replace(/\s+/g, ' ').trim();
      if (norm(answered) === norm(ref)) {
        const box0 = document.getElementById('meai' + i);
        if (box0) box0.textContent = '这句和示例句完全一样，请自己换一个说法（示例只是示范，不是标准答案）。';
        return;
      }
    }
    const box = document.getElementById('meai' + i);
    if (btn) { btn.disabled = true; btn.textContent = '批改中…'; }
    if (box) box.textContent = 'AI 正在批改…';
    try {
      const sys = isSelf
        ? '你是严格的英语老师。学生要按给定规则自己造一个句子，这不是翻译，也不要求与原句一致。请只做三件事：1) 判断语法是否正确；2) 判断是否真正满足规则（时态/结构/必须用词）；3) 判断是否照抄示例：与示例逐词相同、或只替换了个别名词/人名，视为不合格。只指出真实存在的错误，不要臆造（例如句子已有主语就不要说缺主语），也不要因为与示例不同就判错。总字数不超过 150 字。最后必须另起一行只输出评分结论：RESULT: PASS 或 RESULT: FAIL（语法正确、满足规则、且不是照抄示例才 PASS）。'
        : '你是严格的英语老师。审查学生的中译英：1) 是否准确表达中文原意；2) 语法、时态、用词是否错误；3) 给出更自然的英文和中文原因。只指出真实存在的错误，不要臆造。总字数不超过 150 字，直接给结论。';
      const kpName = isSelf ? inferGrammarPoint(it.m || {}) : '';
      const hint = isSelf ? GRAMMAR_HINTS.find((x) => x.name === kpName) : null;
      const user = isSelf
        ? '语法规则：' + kpName + (hint ? '（' + hint.rule + '）' : '（按该语法点最常见的标准结构判定）') +
          (ref ? '；示例句（仅供示范，学生照抄即判不通过）：' + ref : '') +
          '；学生自己造的句子：' + answered +
          '；请判断：语法是否正确、是否满足上述规则、是否明显照抄示例。'
        : '中文原句：' + ((it.m && it.m.q) || it.head || '') + '；参考答案：' + ref + '；学生翻译：' + answered;
      const out = await aiChat([
        { role: 'system', content: sys },
        { role: 'user', content: user }
      ]);
      const raw = String(out || '').trim();
      if (isSelf) {
        /* 造句题只认 AI 结论：解析 RESULT 行，写入本机判定，提交时据此记录通过与否 */
        const hit = raw.match(/RESULT\s*[:：]\s*(PASS|FAIL|通过|不通过|正确|错误)/i);
        if (!hit) {
          if (box) box.textContent = 'AI 没有给出明确结论，请再批改一次。原文：' + raw.slice(0, 300);
          if (btn) { btn.disabled = false; btn.textContent = 'AI 批改'; }
          return;
        }
        const pass = /PASS|通过|正确/i.test(hit[1]);
        if (!STUDY.selfOk) STUDY.selfOk = {};
        STUDY.selfOk[i] = pass;
        if (box) {
          /* 去掉 RESULT 行与「评分结论：」这类残留标签，只留干净的中文点评 */
          const clean = raw
            .replace(/\bRESULT\s*[:：][^\n]*/gi, '')
            .replace(/(评分结论|最终结论|判定结果|结论)\s*[:：]\s*/g, '')
            .replace(/[ \t]+$/gm, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
          box.innerHTML = '<b style="color:' + (pass ? '#0ca678' : '#e8590c') + '">AI 判定：' + (pass ? '通过' : '不通过') + '</b><br>' + esc(clean);
        }
        if (btn) { btn.disabled = false; btn.textContent = '重新批改'; }
        return;
      }
      if (box) box.textContent = raw.slice(0, 500);
    } catch (e) {
      if (box) box.textContent = '审查失败：' + aiErrText(e);
    }
    if (btn) { btn.disabled = false; btn.textContent = isSelf ? 'AI 批改' : 'AI 审查我的翻译'; }
  }

  /* 判定当前这一题，记录结果但不结束本组 */
  function gradeMistakeItem(i) {
    const it = (STUDY.mItems || [])[i];
    if (!it) return null;
    if (!STUDY.mDone) STUDY.mDone = {};
    if (STUDY.mDone[i]) return STUDY.mDone[i];
    let right = false;
    let chosen = '';
    if (it.mode === 'choice') {
      const sel = document.querySelector('input[name="meq' + i + '"]:checked');
      right = !!sel && it.options[Number(sel.value)] === it.ans;
      if (sel) chosen = it.options[Number(sel.value)];
    } else if (it.mode === 'spell') {
      const inp = document.getElementById('mein' + i);
      chosen = inp ? inp.value : '';
      right = !!inp && inp.value.trim().toLowerCase() === it.w.word.toLowerCase();
    } else if (it.mode === 'self') {
      right = !!(STUDY.selfOk && STUDY.selfOk[i]);
      const ta = document.getElementById('meself' + i);
      chosen = ta ? ta.value : '';
    } else {
      const inp = document.getElementById('mein' + i);
      const val = (inp && inp.value ? inp.value : '').toLowerCase();
      chosen = inp ? inp.value : '';
      right = val.trim().length > 0 && (it.keys || []).every((k) => val.indexOf(String(k).toLowerCase()) !== -1);
    }
    STUDY.mDone[i] = { ok: right, chosen: String(chosen) };
    if (!STUDY.intensiveKey) {
      mistakeResult(it.key, right, { variant: !!it.isVariant });
      const m = S.mistakes && S.mistakes[it.key];
      if (m) {
        if (right) m.variant = ((m.variant || 0) + 1) % 3;
        else {
          m.lastWrong = String(chosen).slice(0, 120);
          checkFocus(m.skill || 'grammar', m.topic, m.level);
        }
      }
    }
    return STUDY.mDone[i];
  }

  function submitMistakePractice(auto) {
    if (STUDY.quizLocked) return;
    STUDY.quizLocked = true;
    clockStop();
    /* 若当前题还没判定（例如时间到自动交卷），先判当前这题，已答过的题不再重复计分 */
    if (!STUDY.mDone) STUDY.mDone = {};
    const cur = Math.min(Math.max(0, STUDY.mIndex || 0), (STUDY.mItems || []).length - 1);
    const curIt = (STUDY.mItems || [])[cur];
    if (curIt && curIt.mode === 'self' && !STUDY.mDone[cur]) {
      const ta = document.getElementById('meself' + cur);
      if (!ta || !String(ta.value || '').trim()) { STUDY.quizLocked = false; toast('先写出你的句子再提交'); return; }
      if (!STUDY.selfOk || STUDY.selfOk[cur] == null) { STUDY.quizLocked = false; toast('请先点「AI 批改」，由 AI 判定是否通过'); return; }
    }
    if (cur >= 0 && !STUDY.mDone[cur]) gradeMistakeItem(cur);
    let ok = 0;
    let answered = 0;
    (STUDY.mItems || []).forEach((it, i) => {
      if (!STUDY.mDone[i]) return;
      answered++;
      if (STUDY.mDone[i].ok) ok++;
    });
    dayRec().mkDone = true;
    completePlanTask('mk');
    if (STUDY.focusKey) {
      const f = S.focus && S.focus[STUDY.focusKey];
      if (f) f.done = true;
      completePlanTask('focus');
    }
    /* 本轮答错会让同类错因累计增加，重新并入专项 */
    autoSyncFocus(true);
    save();
    const total = answered;
    const used = clockUsed(STUDY.startedAt);
    const resultHead = '<div class="mk-result">' + (auto ? '时间到，已自动提交。' : '') + '本次答对 ' + ok + ' / ' + total + '，用时 ' + fmtClock(used) + '。</div>';
    const intensiveKey = STUDY.intensiveKey;
    if (intensiveKey) {
      const m = S.mistakes && S.mistakes[intensiveKey];
      const pct = total ? ok / total : 0;
      if (m) {
        if (pct >= 0.6) { m.wrongStreak = 0; m.due = Date.now() + DAY; }
        else { m.due = Date.now(); }
      }
      STUDY.intensiveKey = null;
      save();
      document.getElementById('studyFoot').innerHTML = resultHead +
        '<p class="hint" style="margin-top:6px">' + (pct >= 0.6 ? '同类型强化完成，连续错误标记已解除。' : '正确率不足 60%，建议再练一组同类型题目。') + '</p>' +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px">' +
        '<button class="btn btn-primary" data-act="mk-intensive" data-key="' + esc(intensiveKey) + '">再练一组</button>' +
        '<button class="btn btn-ghost" data-act="close-study">完成</button></div>';
    } else {
      const needMap = {};
      (STUDY.mItems || []).forEach((it) => {
        const m = S.mistakes && S.mistakes[it.key];
        if (m && (m.wrongStreak || 0) >= 3 && !isMastered(m)) needMap[it.key] = inferGrammarPoint(m);
      });
      const needKeys = Object.keys(needMap);
      if (needKeys.length) {
        document.getElementById('studyFoot').innerHTML = resultHead +
          '<p class="hint" style="margin-top:6px;color:#e8590c">以下知识点已连续答错 3 次以上，必须完成同类型强化：' + esc(needKeys.map((k) => needMap[k]).join('、')) + '</p>' +
          '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px">' +
          '<button class="btn btn-primary" data-act="mk-intensive" data-key="' + esc(needKeys[0]) + '">进入同类型强化（5 题）</button>' +
          '<button class="btn btn-soft" data-act="study-to-mistakes">去错题本补错因</button></div>';
      } else {
        document.getElementById('studyFoot').innerHTML = resultHead +
          '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px">' +
          '<button class="btn btn-primary" data-act="mk-again">换一组再练</button>' +
          '<button class="btn btn-soft" data-act="study-to-mistakes">去错题本补错因</button>' +
          '<button class="btn btn-ghost" data-act="close-study">完成</button></div>';
      }
    }
    if (currentView === 'mistakes') renderMistakes();
    else if (currentView === 'dashboard') renderDashboard();
  }

  /* ================= 词汇库 ================= */
  const FILT = { q: '', lv: 'ALL', topic: 'ALL' };

  function wordStatus(w) {
    const r = S.words[w.id];
    if (!r || !r.seen) return { cls: 's-new', text: '未学' };
    if (r.isFastMastered || r.masteryLevel >= 4) return { cls: 's-done', text: 'L4 精通' };
    if (r.state === 'relearning') return { cls: 's-learn', text: '遗忘重学' };
    return { cls: 's-learn', text: masteryName(r.masteryLevel || 1) };
  }

  function renderWordList() {
    const q = FILT.q.trim().toLowerCase();
    const rows = WORDS.filter((w) => {
      if (FILT.lv !== 'ALL' && w.level !== FILT.lv) return false;
      if (FILT.topic !== 'ALL' && w.topic !== FILT.topic) return false;
      if (q && w.word.toLowerCase().indexOf(q) === -1 && w.cn.indexOf(q) === -1) return false;
      return true;
    });
    const box = document.getElementById('wordList');
    if (!box) return;
    if (!rows.length) {
      box.innerHTML = '<div class="empty"><h4>没有匹配的单词</h4><p>试试更换等级筛选或搜索其他关键词。</p></div>';
      return;
    }
    const shown = rows.slice(0, 200);
    box.innerHTML = shown.map((w) => {
      const st = wordStatus(w);
      const r = S.words[w.id];
      const meta = r && r.seen ? (stateName(r.state) + ' · 上次 ' + fmtDate(r.lastReviewedAt) + ' · 下次 ' + fmtDate(r.nextReviewAt)) : '';
      return `<button class="word-row" data-act="word" data-id="${w.id}">
        <span class="word-main">${esc(w.word)} <em>${esc(w.ipa)}</em>${meta ? '<i class="muted" style="font-size:12px;font-style:normal;display:block">' + esc(meta) + '</i>' : ''}</span>
        <span class="word-cn">${esc(w.cn)}</span>
        <span class="lv-pill lv-${w.level}">${w.level}</span>
        <span class="status ${st.cls}">${st.text}</span>
      </button>`;
    }).join('') + (rows.length > 200 ? '<div class="empty" style="padding:14px"><p>仅显示前 200 个，共 ' + rows.length + ' 个。用搜索或等级筛选可精确定位。</p></div>' : '');
    const count = document.getElementById('wordCount');
    if (count) count.textContent = rows.length + ' 个结果';
  }

  function renderWords() {
    const lvBtns = ['ALL'].concat(LEVELS).map((lv) =>
      `<button data-act="filter-lv" data-v="${lv}" class="${FILT.lv === lv ? 'on' : ''}">${lv === 'ALL' ? '全部' : lv}</button>`).join('');
    const topicBtns = ['ALL'].concat(TOPICS).map((t) =>
      `<button data-act="filter-topic" data-v="${t}" class="${FILT.topic === t ? 'on' : ''}">${t === 'ALL' ? '全部主题' : t}</button>`).join('');
    document.getElementById('view-words').innerHTML = `
      <div class="filters">
        <div class="search">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#94a3b8" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input id="wordSearch" placeholder="搜索单词或中文释义" value="${esc(FILT.q)}" />
        </div>
        <span class="hint muted" id="wordCount"></span>
      </div>
      <div class="filters"><div class="seg">${lvBtns}</div></div>
      <div class="filters"><div class="seg">${topicBtns}</div></div>
      <div class="word-list" id="wordList"></div>`;
    renderWordList();
  }

  /* ================= 学习报告 ================= */
  /* 完成任务 ≠ 掌握知识：两条指标分开算，避免「点完按钮就以为学会了」 */
  function taskVsMasteryHtml() {
    const ps = planStats();
    const taskPct = ps.total ? Math.round((ps.done / ps.total) * 100) : 0;
    const mastery = knowledgeMastery();
    const mk = mistakeList();
    const mkMastery = mk.length ? Math.round(mk.reduce((s, m) => s + mistakeMastery(m), 0) / mk.length) : 0;
    const seen = Object.keys(S.words).length;
    const wordMastery = seen ? Math.round((masteredCount() / seen) * 100) : 0;
    const row = (label, pct, hint) => '<div class="report-metric"><div class="rm-top"><span>' + label + '</span><b>' + pct + '%</b></div>' +
      '<div class="bar" style="margin:6px 0 4px"><div class="bar-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="hint">' + hint + '</div></div>';
    return '<div class="card" style="margin-top:18px"><div class="card-head"><h3>完成任务 vs 掌握知识</h3><span class="hint">两项分别统计，不互相替代</span></div>' +
      '<div class="grid-2"><div>' +
        '<h4 style="margin-bottom:8px">任务完成率</h4>' +
        row('今日计划任务', taskPct, '只代表今天的任务点了完成，不代表已经学会') +
      '</div><div>' +
        '<h4 style="margin-bottom:8px">知识掌握率</h4>' +
        row('知识点正确率', mastery, '按历史作答正确率计算') +
        row('单词掌握', wordMastery, '已掌握 ' + masteredCount() + ' / 已学 ' + seen) +
        row('错题掌握度', mkMastery, '按间隔轮次、连对与变式验证合成') +
      '</div></div></div>';
  }
  /* 六项能力最近 7 天趋势 */
  function skillTrendHtml() {
    const rep = abilityReport();
    const rows = rep.list.map((d) => {
      const acc = d.practice;
      const trend = d.trend;
      const cls = trend == null ? 'delta-flat' : trend > 0 ? 'delta-up' : trend < 0 ? 'delta-down' : 'delta-flat';
      const txt = trend == null ? (acc == null ? '未开始' : acc + '%') : (trend > 0 ? '↑' + trend + '%' : trend < 0 ? '↓' + Math.abs(trend) + '%' : '持平');
      return '<div class="list-row"><div style="display:flex;align-items:center;gap:8px"><b>' + d.name + '</b>' +
        (d.level ? '<span class="lv-pill lv-' + d.level + '">' + d.level + '</span>' : '<span class="ability-none">未测</span>') +
        '<span class="hint">练 ' + d.targetLevel + '</span></div>' +
        '<span class="' + cls + '">' + txt + '</span></div>';
    }).join('');
    return '<div class="card" style="margin-top:18px"><div class="card-head"><h3>六项能力趋势</h3><span class="hint">最近 7 天 vs 前 7 天</span></div>' + rows +
      '<p class="hint" style="margin-top:8px">趋势只看真实作答，不看是否点过完成。连续下降的能力会自动进入专项。</p></div>';
  }
  /* 本周总结：学习天数、时长、错题变化、六维变化 */
  function weekSummaryHtml() {
    const mon = mondayOf(todayStr());
    let days = 0; let min = 0; let wrong = 0; let reviews = 0; let reviewOk = 0;
    for (let i = 0; i < 7; i++) {
      const ds = addDaysStr(mon, i);
      const r = S.days && S.days[ds];
      if (r && (r.sec || 0) > 60) days++;
      if (r) min += Math.round((r.sec || 0) / 60);
      const log = S.dailyLog && S.dailyLog[ds];
      if (log) {
        wrong += (log.wrong || []).length;
        (log.reviews || []).forEach((x) => { reviews++; if (x.ok) reviewOk++; });
      }
    }
    const mk = weekMistakes();
    const mkMastered = mk.filter(isMastered).length;
    const rvPct = reviews ? Math.round((reviewOk / reviews) * 100) : null;
    return '<div class="card" style="margin-top:18px"><div class="card-head"><h3>本周总结</h3><span class="hint">' + mon + ' 起</span></div>' +
      '<div class="grid-4">' +
        statCard('学习天数', days, '/ 7 天', '有效学习超过 1 分钟') +
        statCard('有效时长', min, '分钟', '普通 45 / 忙碌 30') +
        statCard('本周错题', wrong, '道', '已掌握 ' + mkMastered + ' 道') +
        statCard('错题复习正确率', rvPct != null ? rvPct + '%' : '—', '', reviews ? '复习 ' + reviews + ' 次' : '本周还没有复习记录') +
      '</div></div>';
  }

  /* 词汇掌握等级分布（L1–L4 + 三态计数） */
  function reportLevelHtml() {
    const m = masteryStats();
    const total = (m[1] || 0) + (m[2] || 0) + (m[3] || 0) + (m[4] || 0);
    const pct = (n) => total ? Math.round((n / total) * 100) : 0;
    return `<div class="card" style="margin-top:18px">
      <div class="card-head"><h3>词汇掌握等级</h3><span class="hint">共 ${total} 个已学词 · 新词学习 ${m.learning || 0} · 长期复习 ${m.review || 0} · 遗忘重学 ${m.relearning || 0}</span></div>
      <div class="list-row"><div>L1 初学<div class="muted">刚接触，尚不能稳定回忆</div></div><b>${m[1] || 0} · ${pct(m[1] || 0)}%</b></div>
      <div class="list-row"><div>L2 熟悉<div class="muted">知道意思，但容易犹豫</div></div><b>${m[2] || 0} · ${pct(m[2] || 0)}%</b></div>
      <div class="list-row"><div>L3 熟练<div class="muted">多次独立回忆成功</div></div><b>${m[3] || 0} · ${pct(m[3] || 0)}%</b></div>
      <div class="list-row"><div>L4 精通<div class="muted">3 秒内快速回忆，仅低频抽查</div></div><b>${m[4] || 0} · ${pct(m[4] || 0)}%</b></div>
      <p class="muted" style="margin-top:10px;line-height:1.7">目标是 L4 占比逐步上升：L4 不进入每日复习，只在 60 天起的抽查里出现；抽查答错会退回遗忘重学。</p>
    </div>`;
  }

  function renderReport() {
    const acc = accStats();
    const seenCount = Object.keys(S.words).length;
    const mastered = masteredCount();
    const learning = seenCount - mastered;
    const totalXp = Object.keys(S.days).reduce((s, k) => s + (S.days[k].xp || 0), 0);
    const weak = Object.keys(S.words)
      .map((id) => ({ w: BY_ID[id], r: S.words[id] }))
      .filter((x) => x.w && x.r.wrong > 0)
      .sort((a, b) => (b.r.wrong / (b.r.correct + b.r.wrong)) - (a.r.wrong / (a.r.correct + a.r.wrong)) || b.r.wrong - a.r.wrong)
      .slice(0, 8);

    const weakHtml = weak.length
      ? weak.map((x) => `<div class="list-row">
          <div style="display:flex;align-items:center;gap:10px"><span class="lv-pill lv-${x.w.level}">${x.w.level}</span>
          <div><b>${esc(x.w.word)}</b> <span class="muted">${esc(x.w.cn)}</span></div></div>
          <span class="muted" style="font-size:12px">错 ${x.r.wrong} / 对 ${x.r.correct}</span></div>`).join('')
      : '<div class="empty" style="padding:26px"><p>还没有错题记录，继续保持。</p></div>';

    const exams = (S.exams || []).slice(0, 5);
    const examHtml = exams.length
      ? exams.map((e) => {
        const dt = new Date(e.date);
        return `<div class="list-row"><div><b>${e.level}</b> <span class="muted">${LEVEL_META[e.level] ? LEVEL_META[e.level].name : ''}</span></div>
          <span class="muted" style="font-size:12px">${dt.getFullYear()}/${dt.getMonth() + 1}/${dt.getDate()} · 答对 ${e.correct}/${e.total}</span></div>`;
      }).join('')
      : '<div class="empty" style="padding:26px"><p>还没有测评记录。</p></div>';

    document.getElementById('view-report').innerHTML = `
      <div class="grid-4">
        ${statCard('已学词汇', seenCount, '个', '其中已掌握 ' + mastered + ' 个')}
        ${statCard('学习中', learning, '个', '继续复习可转为掌握')}
        ${statCard('正确率', acc.pct + '%', '', '累计 ' + acc.total + ' 次作答')}
        ${statCard('累计经验', totalXp, 'XP', '每日坚持可获得更多')}
      </div>
      ${taskVsMasteryHtml()}
      ${skillTrendHtml()}
      ${weekSummaryHtml()}
      ${reportLevelHtml()}
      <div class="grid-2" style="margin-top:18px">
        <div class="card">
          <div class="card-head"><h3>近 14 天学习量</h3><span class="hint">新学 + 复习</span></div>
          ${activityChart(14)}
        </div>
        <div class="card">
          <div class="card-head"><h3>等级掌握度</h3><span class="hint">已掌握词数 / 该级总词数</span></div>
          ${masteryBlock()}
        </div>
      </div>
      <div class="grid-2" style="margin-top:18px">
        <div class="card">
          <div class="card-head"><h3>易错单词</h3><span class="hint">建议优先复习</span></div>
          ${weakHtml}
        </div>
        <div class="card">
          <div class="card-head"><h3>测评记录</h3><span class="hint">最近 5 次</span></div>
          ${examHtml}
          <div style="margin-top:16px"><button class="btn btn-soft btn-block" data-act="retest">重新测评</button></div>
        </div>
      </div>`;
  }

  /* ================= 能力档案 ================= */
  function skillWeakTopics(p, n) {
    const arr = [];
    Object.keys(p.topics || {}).forEach((t) => {
      const o = p.topics[t];
      if (!o.total) return;
      const pct = Math.round((o.right / o.total) * 100);
      if (pct < 80) arr.push({ topic: t, pct: pct });
    });
    return arr.sort((a, b) => a.pct - b.pct).slice(0, n || 3);
  }

  function renderProfile() {
    const report = abilityReport();
    const assessed = report.list.filter((x) => x.assessed);
    const avg = assessed.length
      ? Math.round(assessed.reduce((a, s) => a + s.score, 0) / assessed.length)
      : 0;
    const weak = weakTopics(8);
    const cs = monthKey();
    const hist = (S.profileHistory || []).slice();
    const cur = hist.find((h) => h.month === cs);
    const prev = hist.filter((h) => h.month < cs).sort((a, b) => (a.month < b.month ? -1 : 1)).pop();

    const cards = report.list.map((d) => {
      const sk = SKILL_BY_ID[d.id];
      const lv = d.level;
      const trend = d.trend == null ? '' : d.trend > 0 ? '<span class="delta-up">↑' + d.trend + '%</span>' : d.trend < 0 ? '<span class="delta-down">↓' + Math.abs(d.trend) + '%</span>' : '<span class="delta-flat">持平</span>';
      const facts = [];
      if (d.assessScore != null) facts.push('测评 ' + d.assessScore + ' 分');
      if (d.practice != null) facts.push('日常 ' + d.practice + '%（' + d.practiceN + ' 题）');
      return `<div class="profile-card">
        <div class="profile-card-head">
          <div class="mode-icon" style="background:#eef1ff;color:#3b5bdb">${sk.short}</div>
          <div class="profile-card-title"><h4>${sk.name}</h4><p>${sk.desc}</p></div>
          ${lv ? '<span class="lv-pill lv-' + lv + '">' + lv + '</span>' : '<span class="ability-none">未测</span>'}
        </div>
        <div class="profile-score"><b>${d.score != null ? d.score : '—'}</b><span>分</span><div class="bar"><div class="bar-fill" style="width:${d.score != null ? Math.min(100, d.score) : 0}%"></div></div></div>
        <div class="profile-facts">${facts.length ? facts.join(' · ') + ' ' + trend : '完成测评或做几道题后开始记录'}</div>
        <div class="profile-target">建议难度：<b>${d.targetLevel}</b> · 抽题按 70% 当前档 + 20% 巩固 + 10% 拔高</div>
        ${d.weak.length ? '<div class="weak-mini"><b>薄弱</b>' + d.weak.map((w) => '<span class="weak-chip">' + esc(w.topic) + ' · ' + w.pct + '%</span>').join('') + '</div>' : (d.score != null ? '<p class="hint">暂无薄弱知识点</p>' : '<p class="hint">还没有测评记录</p>')}
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="btn btn-soft btn-sm" style="flex:1" data-act="assess" data-skill="${sk.id}">${d.assessed ? '重新测评' : '去测评'}</button>
          <button class="btn btn-ghost btn-sm" style="flex:1" data-act="skill-drill" data-skill="${sk.id}">自适应练习</button>
        </div>
      </div>`;
    }).join('');

    const prescription = report.list.filter((x) => x.score != null).sort((a, b) => a.score - b.score).slice(0, 3);
    const rxHtml = prescription.length
      ? prescription.map((d, i) => `<div class="list-row">
          <div><div style="display:flex;align-items:center;gap:8px"><span class="rank">${i + 1}</span><b>${esc(d.name)}</b>
          ${d.level ? '<span class="lv-pill lv-' + d.level + '">' + d.level + '</span>' : ''}</div>
          <div class="muted">${d.weak.length ? '最弱：' + d.weak.map((w) => esc(w.topic) + ' ' + w.pct + '%').join('、') : '当前无明显薄弱点，建议提高一档难度'}</div></div>
          ${d.weak.length
            ? '<button class="btn btn-soft btn-sm" data-act="suggest-focus" data-topic="' + esc(d.weak[0].topic) + '" data-skill="' + d.id + '">开始专项</button>'
            : '<button class="btn btn-soft btn-sm" data-act="skill-drill" data-skill="' + d.id + '">拔高练习</button>'}
        </div>`).join('')
      : '<div class="empty" style="padding:24px"><p>先完成六维测评，系统会按最弱项给出每日处方。</p></div>';

    const weakHtml = weak.length
      ? weak.map((w, i) => `<div class="list-row">
          <div style="display:flex;align-items:center;gap:10px"><span class="rank">${i + 1}</span><b>${esc(w.topic)}</b><span class="mr-tag">${w.skillName}</span></div>
          <span class="muted" style="font-size:12px">正确率 ${w.pct}% · ${w.right}/${w.total}</span>
        </div>`).join('')
      : '<div class="empty" style="padding:24px"><p>完成测评后，这里会按正确率排出你的薄弱知识点。</p></div>';

    let monthHtml;
    if (!prev) {
      monthHtml = '<div class="empty" style="padding:24px"><p>本月是第一次记录。下个月起，这里会显示本月与上月的能力变化。</p></div>';
    } else {
      monthHtml = SKILLS.map((sk) => {
        const a = prev.skills[sk.id];
        const b = cur && cur.skills ? cur.skills[sk.id] : (S.profile[sk.id] && S.profile[sk.id].level ? { score: S.profile[sk.id].score, level: S.profile[sk.id].level } : null);
        if (!a && !b) return '';
        const as = a ? a.score : 0;
        const bs = b ? b.score : 0;
        const diff = bs - as;
        const cls = diff > 0 ? 'delta-up' : diff < 0 ? 'delta-down' : 'delta-flat';
        const sign = diff > 0 ? '+' + diff : diff === 0 ? '持平' : '' + diff;
        return `<div class="list-row">
          <div style="display:flex;align-items:center;gap:10px"><b>${sk.name}</b>
            ${a ? '<span class="lv-pill lv-' + a.level + '">' + a.level + '</span>' : '<span class="ability-none">未测</span>'}
            <span class="muted">→</span>
            ${b ? '<span class="lv-pill lv-' + b.level + '">' + b.level + '</span>' : '<span class="ability-none">未测</span>'}
          </div>
          <span class="${cls}">${b ? bs + ' 分 · ' + sign : '本月未测'}</span>
        </div>`;
      }).join('') || '<div class="empty" style="padding:24px"><p>上月没有可对比的记录。</p></div>';
    }

    document.getElementById('view-profile').innerHTML = `
      <div class="card profile-hero">
        <div>
          <span class="test-badge">ABILITY PROFILE</span>
          <h3>综合 ${S.level || '未定级'} · 六维平均 ${avg} 分</h3>
          <p class="muted">六项能力各自独立评分：测评分数（低频）与日常练习正确率（高频）分开记录再合成，所以系统能指出你具体弱在哪，而不只是一个总分。</p>
          <div class="profile-hero-tags">${assessed.length ? assessed.map((d) => '<span class="weak-chip">' + SKILL_BY_ID[d.id].name + ' ' + d.level + '</span>').join('') : '<span class="weak-chip">还没有完成任何测评</span>'}</div>
        </div>
        <div class="profile-hero-actions">
          <button class="btn btn-primary" data-act="go" data-view="test">去测评</button>
          <span class="hint">已测 ${assessed.length} / 6 项 · 数据保存在本机</span>
        </div>
      </div>
      <div class="grid-3" style="margin-top:18px">${cards}</div>
      <div class="grid-2" style="margin-top:18px">
        <div class="card">
          <div class="card-head"><h3>今日能力处方</h3><span class="hint">按最弱项排序</span></div>
          ${rxHtml}
        </div>
        <div class="card">
          <div class="card-head"><h3>薄弱知识点 TOP</h3><span class="hint">按正确率排序</span></div>
          ${weakHtml}
        </div>
      </div>
      <div class="card" style="margin-top:18px">
        <div class="card-head"><h3>本月 vs 上月</h3><span class="hint">${prev ? prev.month + ' → ' + cs : cs}</span></div>
        ${monthHtml}
      </div>`;
  }

  /* ================= 本地账号（只读门禁） ================= */
  const AUTH_KEY = 'lexipath.auth.v1';
  const SESSION_KEY = 'lexipath.auth.session';
  const ADMIN_ID = '17671755271';
  const MEMBERS_FILE = 'members.json';
  const MEMBERS_REPO_FALLBACK = 'xuyunhao3/lexipath';
  const BANS_CACHE_KEY = 'lexipath.bans.v1';
  const AUTH = { account: null, accounts: [], reg: false };
  /* 未登录时仍可切换页面查看，但不能执行任何功能按钮 */
  const AUTH_FREE_ACTS = { nav: 1, go: 1, 'auth-open': 1, 'auth-register': 1, 'auth-close': 1, 'auth-submit': 1 };
  /* 本地多账号：第一个注册的账号是本机管理员，后续添加的成员默认非管理员。
     只有管理员能看到并使用「发布中心」（代码备份 + 打 tag）。 */
  function loadAuth() {
    AUTH.accounts = [];
    AUTH.account = null;
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch (e) { raw = null; }
    if (!raw) return;
    if (Array.isArray(raw.accounts)) {
      AUTH.accounts = raw.accounts;
    } else if (raw.identifier) {
      /* 旧版单账号迁移：本机原账号视为管理员 */
      raw.role = raw.role || 'admin';
      AUTH.accounts = [raw];
      saveAuth();
    }
    let sid = '';
    try { const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); sid = s && s.id; } catch (e) { sid = ''; }
    /* 管理员固定为 ADMIN_ID，其余账号一律普通成员，不能提升 */
    let roleChanged = false;
    AUTH.accounts.forEach((a) => {
      const want = a.identifier === ADMIN_ID ? 'admin' : 'member';
      if (a.role !== want) { a.role = want; roleChanged = true; }
    });
    if (roleChanged) saveAuth();
    AUTH.account = AUTH.accounts.find((a) => a.id === sid) || AUTH.accounts[0] || null;
  }
  function saveAuth() {
    localStorage.setItem(AUTH_KEY, JSON.stringify({ ver: 2, accounts: AUTH.accounts }));
  }
  /* ---------- 成员名单（GitHub 公共名单） ---------- */
  function maskId(id) {
    const s = String(id || '');
    if (/^1\d{10}$/.test(s)) return s.slice(0, 3) + '****' + s.slice(-4);
    if (s.indexOf('@') > 0) { const p = s.split('@'); return p[0].slice(0, 2) + '***@' + p[1]; }
    return s.length > 4 ? s.slice(0, 2) + '***' + s.slice(-2) : s;
  }
  async function memberHash(id) {
    if (!(window.crypto && crypto.subtle)) return '';
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lexipath:' + String(id || '').trim().toLowerCase()));
    return Array.prototype.map.call(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
  }
  function membersRepo() {
    return (S.repo && S.repo.path) || MEMBERS_REPO_FALLBACK;
  }
  function membersBranch() {
    return (S.repo && S.repo.branch) || 'main';
  }
  async function fetchWithTimeout(url, ms) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms || 5000) : null;
    try {
      return await fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  async function remoteMembers() {
    try {
      const url = 'https://raw.githubusercontent.com/' + membersRepo() + '/' + membersBranch() + '/' + MEMBERS_FILE + '?t=' + Date.now();
      const res = await fetchWithTimeout(url, 5000);
      if (!res.ok) return null;
      const j = await res.json();
      return Array.isArray(j.members) ? j.members : null;
    } catch (e) { return null; }
  }
  async function bannedHashes() {
    let cache = null;
    try { cache = JSON.parse(localStorage.getItem(BANS_CACHE_KEY) || 'null'); } catch (e) { cache = null; }
    if (cache && Array.isArray(cache.hashes) && Date.now() - (cache.at || 0) < 10 * 60 * 1000) return cache.hashes;
    const list = await remoteMembers();
    if (!list) return cache && Array.isArray(cache.hashes) ? cache.hashes : [];
    const hashes = list.filter((m) => m && m.banned && m.hash).map((m) => m.hash);
    try { localStorage.setItem(BANS_CACHE_KEY, JSON.stringify({ at: Date.now(), hashes: hashes })); } catch (e) { /* ignore */ }
    return hashes;
  }
  async function isBannedIdentifier(id) {
    const h = await memberHash(id);
    if (!h) return false;
    const arr = await bannedHashes();
    return arr.indexOf(h) >= 0;
  }
  async function buildMembersPayload() {
    const members = [];
    for (let i = 0; i < AUTH.accounts.length; i++) {
      const a = AUTH.accounts[i];
      members.push({
        hash: await memberHash(a.identifier),
        mask: maskId(a.identifier),
        role: a.identifier === ADMIN_ID ? 'admin' : 'member',
        createdAt: a.createdAt || 0,
        banned: !!a.banned
      });
    }
    const map = {};
    (await remoteMembers() || []).forEach((m) => { if (m && m.hash) map[m.hash] = m; });
    members.forEach((m) => { if (m.hash) map[m.hash] = m; });
    return { updatedAt: Date.now(), members: Object.keys(map).map((k) => map[k]) };
  }
  async function syncMembers(silent) {
    if (!isAdmin()) { if (!silent) toast('只有管理员可以同步成员名单'); return false; }
    const repo = (S.repo && S.repo.path) || '';
    const token = (S.repo && S.repo.token) || '';
    if (!repo || !token) { if (!silent) toast('先在「代码备份」里配置仓库与 Token'); return false; }
    try {
      const payload = await buildMembersPayload();
      await repoPutFile(repo, membersBranch(), token, MEMBERS_FILE, JSON.stringify(payload, null, 2));
      S.repo.membersSyncAt = Date.now();
      save(true);
      try {
        localStorage.setItem(BANS_CACHE_KEY, JSON.stringify({ at: Date.now(), hashes: payload.members.filter((m) => m.banned).map((m) => m.hash) }));
      } catch (e) { /* ignore */ }
      if (!silent) toast('成员名单已同步到 GitHub');
      return true;
    } catch (e) {
      if (!silent) toast('同步成员名单失败：' + e.message);
      return false;
    }
  }
  let memberSyncTimer = null;
  function scheduleMemberSync() {
    if (!isAdmin() || !S.repo || !S.repo.token) return;
    if (memberSyncTimer) clearTimeout(memberSyncTimer);
    memberSyncTimer = setTimeout(() => { memberSyncTimer = null; syncMembers(true); }, 800);
  }
  function isAdmin() {
    return !!(isAuthed() && AUTH.account && AUTH.account.role === 'admin');
  }
  function isAuthed() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      return !!(s && AUTH.account && s.id === AUTH.account.id);
    } catch (e) { return false; }
  }
  function authSalt() {
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    return btoa(String.fromCharCode.apply(null, b));
  }
  async function authHash(pw, saltB64) {
    if (!(window.crypto && crypto.subtle)) throw new Error('当前环境不支持安全加密，请用 https 打开');
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    const salt = Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0));
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
    return btoa(String.fromCharCode.apply(null, new Uint8Array(bits)));
  }
  function openAuth(msg) {
    if (isAuthed()) return;
    let el = document.getElementById('authMask');
    if (!el) {
      el = document.createElement('div');
      el.id = 'authMask';
      el.className = 'auth-mask';
      document.body.appendChild(el);
    }
    const reg = AUTH.reg || !AUTH.accounts.length;
    const only = !reg && AUTH.accounts.length === 1 ? AUTH.accounts[0].identifier : '';
    el.innerHTML = '<div class="auth-card">' +
      '<div class="auth-head"><h3>' + (reg ? '注册账号' : '登录') + '</h3><button class="auth-x" data-act="auth-close">×</button></div>' +
      '<p class="auth-note">' + (reg
        ? '账号只保存在本机浏览器。管理员固定为 ' + ADMIN_ID + '，用该账号注册即为管理员；其他账号注册后均为普通成员，只能学习，不能上传代码。密码加密保存，忘记后无法找回。'
        : '本机已有 ' + AUTH.accounts.length + ' 个账号。输入账号名与密码登录；忘记密码只能清空本机数据重新注册。') + '</p>' +
      (msg ? '<p class="auth-err" style="color:#1971c2">' + esc(msg) + '</p>' : '') +
      '<label class="auth-field">手机号 / 邮箱 / 用户名<input id="authId" autocomplete="username" value="' + esc(only) + '" placeholder="例如 138xxxxxxxx、you@mail.com 或 yourname" /></label>' +
      '<label class="auth-field">密码<input id="authPw" type="password" autocomplete="' + (reg ? 'new-password' : 'current-password') + '" placeholder="至少 6 位" /></label>' +
      (reg ? '<label class="auth-field">确认密码<input id="authPw2" type="password" autocomplete="new-password" placeholder="再输入一次" /></label>' : '') +
      '<p class="auth-err" id="authErr"></p>' +
      '<button class="btn btn-primary btn-block" data-act="auth-submit">' + (reg ? '注册并登录' : '登录') + '</button>' +
      (!reg ? '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="auth-register">没有账号？注册成员账号</button>' : '') +
      '</div>';
    const pw = document.getElementById('authPw');
    if (pw) pw.focus();
  }
  function closeAuth() { const el = document.getElementById('authMask'); if (el) el.remove(); }
  function updateAuthUI() {
    const bar = document.getElementById('authBar');
    if (isAuthed()) {
      document.body.classList.remove('auth-locked');
      if (bar) bar.remove();
      return;
    }
    document.body.classList.add('auth-locked');
    if (!bar) {
      const el = document.createElement('div');
      el.id = 'authBar';
      el.className = 'auth-bar';
      el.innerHTML = '<span>只读模式 · 登录后解锁全部功能</span><button class="btn btn-primary btn-sm" data-act="auth-open">登录 / 注册</button>';
      document.body.appendChild(el);
    }
  }
  async function authSubmit() {
    const idEl = document.getElementById('authId');
    const pwEl = document.getElementById('authPw');
    const pw2El = document.getElementById('authPw2');
    const err = document.getElementById('authErr');
    const id = idEl ? idEl.value.trim() : '';
    const pw = pwEl ? pwEl.value : '';
    const pw2 = pw2El ? pw2El.value : '';
    try {
      const reg = AUTH.reg || !AUTH.accounts.length;
      if (reg) {
        const okPhone = /^1[3-9]\d{9}$/.test(id);
        const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id);
        const okName = /^[\w\u4e00-\u9fa5.\-]{2,20}$/.test(id);
        if (!okPhone && !okEmail && !okName) throw new Error('请输入手机号、邮箱或 2–20 位用户名');
        if (pw.length < 6) throw new Error('密码至少 6 位');
        if (pw !== pw2) throw new Error('两次输入的密码不一致');
        if (AUTH.accounts.some((a) => a.identifier === id)) throw new Error('这个账号名已存在');
        if (await isBannedIdentifier(id)) throw new Error('该账号已被管理员拉黑，无法注册或登录');
        const salt = authSalt();
        const hash = await authHash(pw, salt);
        const acc = { id: 'a' + Date.now(), identifier: id, salt: salt, hash: hash, role: id === ADMIN_ID ? 'admin' : 'member', banned: false, createdAt: Date.now() };
        AUTH.accounts.push(acc);
        AUTH.account = acc;
        AUTH.reg = false;
        saveAuth();
        localStorage.setItem(SESSION_KEY, JSON.stringify({ id: acc.id, at: Date.now() }));
      } else {
        const acc = AUTH.accounts.find((a) => a.identifier === id);
        if (!acc) throw new Error('账号或密码不正确');
        const hash = await authHash(pw, acc.salt);
        if (hash !== acc.hash) throw new Error('账号或密码不正确');
        if (acc.banned) throw new Error('该账号已被管理员拉黑，无法登录');
        if (await isBannedIdentifier(acc.identifier)) {
          acc.banned = true;
          saveAuth();
          throw new Error('该账号已被管理员拉黑，无法登录');
        }
        AUTH.account = acc;
        localStorage.setItem(SESSION_KEY, JSON.stringify({ id: acc.id, at: Date.now() }));
      }
      closeAuth();
      updateAuthUI();
      switchView(currentView);
      toast(AUTH.account && AUTH.account.role === 'admin' ? '已登录（管理员）' : '已登录');
      if (isAdmin()) scheduleMemberSync();
      if (!localStorage.getItem(SYNC_INIT_KEY) && !hasLocalProgress() && !syncOn()) setTimeout(showRestorePrompt, 600);
    } catch (e) {
      if (err) err.textContent = e.message;
    }
  }
  function authLogout() {
    if (!window.confirm('退出后进入只读模式，所有功能需要重新登录才能使用。确定退出吗？')) return;
    localStorage.removeItem(SESSION_KEY);
    location.reload();
  }

  /* ---------- 管理员：成员管理 ---------- */
  function memberBan(id) {
    if (!isAdmin()) { toast('只有管理员可以管理成员'); return; }
    const a = AUTH.accounts.find((x) => x.id === id);
    if (!a) return;
    if (a.identifier === ADMIN_ID) { toast('不能拉黑管理员账号'); return; }
    a.banned = !a.banned;
    saveAuth();
    renderSettings();
    toast(a.banned ? '已拉黑 ' + maskId(a.identifier) + '，该账号将无法登录' : '已解除拉黑 ' + maskId(a.identifier));
    syncMembers(true);
  }
  async function renderCloudMembers() {
    const box = document.getElementById('cloudMembers');
    if (!box) return;
    const list = await remoteMembers();
    if (!list) {
      box.innerHTML = '<p class="hint">读取云端名单失败：仓库需为公开仓库才能被成员端读取，或当前网络不可用。</p>';
      return;
    }
    box.innerHTML = list.length
      ? list.map((m) => '<div class="list-row"><div><b>' + esc(m.mask || '成员') + '</b>' +
          '<div class="muted">' + (m.role === 'admin' ? '管理员' : '普通成员') + ' · ' + (m.banned ? '已拉黑' : '正常') +
          (m.createdAt ? ' · ' + fmtCN(new Date(m.createdAt)) : '') + '</div></div></div>').join('')
      : '<p class="hint">云端还没有成员记录。管理员登录后会自动同步本机成员。</p>';
  }
  /* 发布：备份代码并按当前工作版本打 tag；成功后版本号自动 +1 */

  /* ================= 设置 ================= */
  /* 配置区默认只读，点「配置」才展开输入框，保存后才生效，避免误改 */
  const CFG_EDIT = { ai: false, sync: false, repo: false };
  function renderSettings() {
    const goals = [10, 20, 30, 50];
    const rates = [{ v: 0.7, t: '慢' }, { v: 0.9, t: '标准' }, { v: 1.1, t: '快' }];
    document.getElementById('view-settings').innerHTML = `
      <div class="card" style="max-width:760px">
        <div class="card-head"><h3>账号与身份</h3>
          ${isAuthed() ? '<span class="role-badge ' + (isAdmin() ? 'admin' : 'member') + '">' + (isAdmin() ? '管理员' : '普通成员') + '</span>' : '<span class="role-badge guest">未登录</span>'}
        </div>
        ${isAuthed()
          ? '<p class="hint" style="margin-bottom:10px">当前账号：<b>' + esc(AUTH.account.identifier) + '</b> · 身份：<b>' + (isAdmin() ? '管理员（可上传代码、打 tag、管理成员）' : '普通成员（只能学习，不能上传代码）') + '</b>。登录状态会保持，直到你主动退出。</p><button class="btn btn-ghost btn-sm" data-act="auth-logout">退出登录</button>'
          : '<p class="hint" style="margin-bottom:10px">未登录，所有功能只读。登录后可正常使用，账号只保存在本机。</p><button class="btn btn-primary btn-sm" data-act="auth-open">登录 / 注册</button>'}
      </div>
      ${isAdmin() ? `<div class="card" style="max-width:760px;margin-top:18px">
        <div class="card-head"><h3>成员账号</h3><span class="hint">本机共 ${AUTH.accounts.length} 个</span></div>
        <p class="hint" style="margin-bottom:10px">管理员固定为 <b>${ADMIN_ID}</b>，不能新增或提升其他管理员。成员请自行在登录框注册；拉黑后该账号将无法登录。</p>
        ${AUTH.accounts.map((a) => '<div class="list-row"><div><b>' + esc(a.identifier) + '</b>' +
          '<div class="muted">' + (a.role === 'admin' ? '管理员' : '普通成员') +
          (a.createdAt ? ' · 注册于 ' + fmtCN(new Date(a.createdAt)) : '') +
          (a.banned ? ' · <span style="color:#e03131">已拉黑</span>' : '') +
          (a.id === (AUTH.account && AUTH.account.id) ? ' · 当前登录' : '') + '</div></div>' +
          (a.role === 'admin' ? '' : '<div style="display:flex;gap:6px"><button class="btn ' + (a.banned ? 'btn-soft' : 'btn-ghost') + ' btn-sm" data-act="member-ban" data-id="' + a.id + '">' +
          (a.banned ? '解除拉黑' : '拉黑') + '</button></div>') + '</div>').join('')}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button class="btn btn-soft btn-sm" data-act="members-sync">同步成员名单到 GitHub</button>
          <button class="btn btn-ghost btn-sm" data-act="members-refresh">刷新云端成员</button>
        </div>
        <div id="cloudMembers" style="margin-top:8px"></div>
      </div>` : ''}
      <div class="card" style="max-width:760px;margin-top:18px">
        <div class="card-head"><h3>学习设置</h3></div>
        <div class="settings-row">
          <div><h4>每日目标</h4><p>每天计划完成的新学 + 复习词数</p></div>
          <div class="seg small">${goals.map((g) => `<button data-act="goal" data-v="${g}" class="${S.goal === g ? 'on' : ''}">${g} 词</button>`).join('')}</div>
        </div>
        <div class="settings-row">
          <div><h4>发音语速</h4><p>听力训练与发音按钮使用的语速</p></div>
          <div class="seg small">${rates.map((r) => `<button data-act="speech" data-v="${r.v}" class="${S.speechRate === r.v ? 'on' : ''}">${r.t}</button>`).join('')}</div>
        </div>
        <div class="settings-row">
          <div><h4>发音测试</h4><p>如果听力没有声音，点这里检测；系统语音不可用时会自动切换到在线发音</p></div>
          <button class="btn btn-soft btn-sm" data-act="test-sound">测试发音</button>
        </div>
        <div class="settings-row">
          <div><h4>分级测评</h4><p>${S.level ? '当前等级 ' + S.level + ' · ' + LEVEL_META[S.level].name : '尚未完成测评'}</p></div>
          <button class="btn btn-ghost btn-sm" data-act="retest">重新测评</button>
        </div>
        <div class="settings-row">
          <div><h4>学习数据备份</h4><p>导出为 JSON 文件；在新电脑上导入即可继续学习</p></div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-ghost btn-sm" data-act="export">导出</button>
            <button class="btn btn-soft btn-sm" data-act="import">导入</button>
          </div>
        </div>
        <input type="file" id="importFile" accept="application/json,.json" hidden />
        <div class="settings-row">
          <div><h4>跨设备同步码</h4><p>不用注册账号：复制这段码，到另一台设备粘贴导入即可继续学习（是当前进度的快照，不是实时同步）</p></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-soft btn-sm" data-act="sync-copy">复制同步码</button>
            <button class="btn btn-ghost btn-sm" data-act="sync-paste">粘贴同步码</button>
          </div>
        </div>
        <div class="settings-row">
          <div><h4>清空学习数据</h4><p>删除全部学习记录、等级与报告，无法恢复</p></div>
          <button class="btn btn-ghost btn-sm" data-act="reset">清空</button>
        </div>
      </div>
      <div class="card" style="max-width:760px;margin-top:18px">
        <div class="card-head"><h3>GitHub Gist 自动同步</h3><span class="hint">${syncOn() ? '已连接' + (S.sync.user ? ' · ' + esc(S.sync.user) : '') : '未连接'}</span></div>
        ${CFG_EDIT.sync ? `
          <p class="hint" style="margin-bottom:10px">粘贴勾选 <b>gist</b> 权限的 Token。点保存会先验证再连接，不会直接生效。</p>
          <div class="ai-config">
            <label>GitHub Token<input id="ghToken" type="password" value="${esc((S.sync && S.sync.token) || '')}" placeholder="ghp_... 或 github_pat_..." /></label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary btn-sm" data-act="gh-connect">保存并连接</button>
            <button class="btn btn-ghost btn-sm" data-act="cfg-cancel" data-cfg="sync">取消</button>
          </div>
        ` : `
          <p class="hint" style="margin-bottom:10px">${syncOn() ? '已连接私有 Gist，学习记录会自动上传与拉取。' : '未连接。连接后每次学习自动上传到私有 Gist，换设备可恢复。'}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-soft btn-sm" data-act="cfg-edit" data-cfg="sync">${syncOn() ? '修改配置' : '配置同步'}</button>
            <button class="btn btn-soft btn-sm" data-act="restore-open">从云端恢复</button>
            ${syncOn() ? '<button class="btn btn-soft btn-sm" data-act="gh-sync">立即同步</button><button class="btn btn-ghost btn-sm" data-act="gh-disconnect">断开</button>' : ''}
          </div>
          ${syncOn() ? '<p class="hint" style="margin-top:8px">上次同步：' + (S.sync.lastSyncAt ? fmtCN(new Date(S.sync.lastSyncAt)) : '尚未同步') + '</p>' : ''}
        `}
        <p class="hint" id="ghStatus" style="margin-top:8px"></p>
      </div>
      <div class="card" style="max-width:760px;margin-top:18px">
        <div class="card-head"><h3>代码备份到 GitHub 仓库</h3><span class="hint">${(S.repo && S.repo.path) ? '已配置' : '可选'}</span></div>
        ${CFG_EDIT.repo ? `
          <p class="hint" style="margin-bottom:10px">Token 需要 repo 权限（细粒度 Token 需 Contents 读写权限）。可先点「检查仓库」确认权限与分支，再保存。Token 仅保存在本机，不会上传到 Gist。</p>
          <div class="ai-config">
            <label>仓库（owner/repo，可直接粘贴仓库网址）<input id="repoPath" value="${esc((S.repo && S.repo.path) || '')}" placeholder="例如 xuyunhao/lexipath" /></label>
            <label>分支<input id="repoBranch" value="${esc((S.repo && S.repo.branch) || 'main')}" placeholder="main" /></label>
            <label>GitHub Token<input id="repoToken" type="password" value="${esc((S.repo && S.repo.token) || '')}" placeholder="ghp_... 或 github_pat_..." /></label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary btn-sm" data-act="repo-save">保存配置</button>
            <button class="btn btn-soft btn-sm" data-act="repo-check">检查仓库</button>
            <button class="btn btn-ghost btn-sm" data-act="cfg-cancel" data-cfg="repo">取消</button>
          </div>
          <p class="hint" id="repoEditStatus" style="margin-top:8px"></p>
        ` : `
          <p class="hint" style="margin-bottom:10px">${(S.repo && S.repo.path)
            ? '仓库：' + esc(S.repo.path) + ' · 分支 ' + esc(S.repo.branch || 'main') + (S.repo.token ? ' · Token 已保存' : ' · Token 未保存，需重新配置')
            : '未配置。把网页源文件提交到你的仓库，用于版本备份；不会自动更新线上站点。'}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${isAdmin() ? '<button class="btn btn-soft btn-sm" data-act="cfg-edit" data-cfg="repo">' + ((S.repo && S.repo.path) ? '修改配置' : '配置仓库') + '</button>' : '<span class="hint">仓库配置与发布仅管理员可用</span>'}
            ${(S.repo && S.repo.path) ? (isAdmin()
              ? '<button class="btn btn-ghost btn-sm" data-act="repo-backup">仅更新代码</button>' +
                '<button class="btn btn-primary btn-sm" data-act="publish-run"' + (S.repo.taggedVersion === curVer() ? ' disabled' : '') + '>打 tag v' + curVer() + '</button>' +
                (S.repo.taggedVersion ? '<button class="btn btn-soft btn-sm" data-act="ver-bump"' + (S.repo.taggedVersion === curVer() && S.repo.taggedBuild !== BUILD_ID ? '' : ' disabled') + '>更新版本号</button>' : '')
              : '<span class="hint">仅管理员可发布</span>') : ''}
          </div>
          ${(S.repo && S.repo.path) ? '<p class="hint" style="margin-top:8px">' +
            (S.repo.taggedVersion === curVer()
              ? (S.repo.taggedBuild !== BUILD_ID
                ? 'v' + esc(curVer()) + ' 已打 tag，且检测到 tag 之后代码有更新，可以点「更新版本号」。'
                : 'v' + esc(curVer()) + ' 已打 tag，按钮已锁定；代码再次更新并部署后才能更新版本号。')
              : '先点「仅更新代码」上传，再点「打 tag v' + esc(curVer()) + '」；打 tag 不会自动改版本号。') + '</p>' : ''}
          ${(S.repo && S.repo.lastPublish) ? '<p class="hint" style="margin-top:8px">上次打 tag：v' + esc(S.repo.lastPublish.version) + ' · ' + fmtCN(new Date(S.repo.lastPublish.at)) + '</p>' : ((S.repo && S.repo.lastBackupAt) ? '<p class="hint" style="margin-top:8px">上次更新代码：' + fmtCN(new Date(S.repo.lastBackupAt)) + '</p>' : '')}
        `}
        <p class="hint" id="repoStatus" style="margin-top:8px"></p>
      </div>
      <div class="card" style="max-width:760px;margin-top:18px">
        <div class="card-head"><h3>AI 接口（错因识别 / 助手 / 批改）</h3><span class="hint" id="aiStatus">${aiConfigured() ? '已配置' : '未配置'}</span></div>
        ${CFG_EDIT.ai ? `
          <p class="hint" style="margin-bottom:10px">选择服务商会只填入地址和模型，仍需填写 API Key 并点「保存配置」才会生效。</p>
          <div class="ai-preset">
            ${AI_PRESETS.map((p) => '<button class="btn btn-ghost btn-sm" data-act="ai-preset" data-id="' + p.id + '">' + esc(p.name) + '</button>').join('')}
          </div>
          <p class="hint" id="aiPresetNote" style="margin:8px 0 12px">推荐：国内使用选「硅基流动」；能访问 Google 选「Gemini」（免费额度最大）。</p>
          <div class="ai-config">
            <label>API 地址<input id="aiBase" value="${esc((S.ai && S.ai.baseUrl) || 'https://api.siliconflow.cn/v1')}" placeholder="https://api.siliconflow.cn/v1" /></label>
            <label>API Key<input id="aiKey" type="password" value="${esc((S.ai && S.ai.apiKey) || '')}" placeholder="填入你的 API Key" /></label>
            <label>模型 / 接入点 ID<input id="aiModel" value="${esc((S.ai && S.ai.model) || '')}" placeholder="例如 Qwen/Qwen2.5-7B-Instruct" /></label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary btn-sm" data-act="ai-save">保存配置</button>
            <button class="btn btn-ghost btn-sm" data-act="cfg-cancel" data-cfg="ai">取消</button>
          </div>
        ` : `
          <p class="hint" style="margin-bottom:10px">${aiConfigured()
            ? '模型：' + esc(S.ai.model) + '<br>地址：' + esc(S.ai.baseUrl) + '<br>Key 已保存'
            : '未配置。用于错题 AI 错因识别、AI 助手口语对话与写作批改。'}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-soft btn-sm" data-act="cfg-edit" data-cfg="ai">${aiConfigured() ? '修改配置' : '配置接口'}</button>
            ${aiConfigured() ? '<button class="btn btn-soft btn-sm" data-act="ai-test">测试连接</button>' : ''}
          </div>
        `}
        <p class="hint" id="aiEditStatus" style="margin-top:8px"></p>
      </div>
      <div class="card" style="max-width:760px;margin-top:18px">
        <div class="card-head"><h3>版本切换</h3><span class="hint">当前 v${curVer()}</span></div>
        <div class="settings-row">
          <div><h4>选择版本</h4><p>切换后页面重新加载，学习数据不会丢失</p></div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select id="verSelect" class="ver-select">
              <option value="">v${curVer()}（当前）</option>
              ${APP_VERSIONS.map((v) => '<option value="' + esc(v.path) + '">v' + esc(v.version) + '</option>').join('')}
            </select>
            <button class="btn btn-soft btn-sm" data-act="ver-switch">切换</button>
          </div>
        </div>
        <p class="hint">变更内容请查看代码仓 README 与提交记录。</p>
      </div>
      <div class="card" style="max-width:760px;margin-top:18px">
        <div class="card-head"><h3>关于</h3></div>
        <p class="muted" style="line-height:1.9">
          LexiPath 是一个纯本地运行的英语学习工具，词汇按剑桥英语 CEFR 等级（A1–C2）整理，共 ${WORDS.length} 个精选词，
          覆盖 ${TOPICS.length} 个主题。单词详情页可直接跳转剑桥词典查看完整释义与发音。<br>
          学习数据仅保存在当前浏览器中，不会上传到任何服务器。
        </p>
      </div>`;
    if (isAdmin()) renderCloudMembers();
  }

  /* ================= 分级测评 ================= */
  const TEST = { phase: 'idle', i: 0, total: 24, theta: 0.5, correct: 0, asked: {}, cur: null, locked: false, level: null, byLevel: {} };

  function startTest() {
    TEST.phase = 'run';
    TEST.i = 0;
    TEST.theta = 0.5;
    TEST.correct = 0;
    TEST.asked = {};
    TEST.byLevel = {};
    TEST.log = [];
    TEST.locked = false;
    TEST.cur = null;
    TEST.level = null;
    nextTestQ();
  }

  function nextTestQ() {
    if (TEST.i >= TEST.total) { finishTest(); return; }
    let d = clamp(Math.round(TEST.theta), 0, 5);
    let cand = BY_LEVEL[LEVELS[d]].filter((w) => !TEST.asked[w.id]);
    let guard = 0;
    while (!cand.length && guard < 6) {
      d = clamp(d + 1, 0, 5);
      cand = BY_LEVEL[LEVELS[d]].filter((w) => !TEST.asked[w.id]);
      guard++;
    }
    if (!cand.length) { finishTest(); return; }
    const w = cand[Math.floor(Math.random() * Math.min(cand.length, 10))];
    TEST.asked[w.id] = 1;
    TEST.cur = { w, d, options: cnOptions(w) };
    TEST.locked = false;
    renderTest();
    // 词汇测试自动朗读一次完整单词，用户可点「播放」重听
    setTimeout(() => { if (TEST.phase === 'run' && TEST.cur && TEST.cur.w) speak(TEST.cur.w.word); }, 300);
  }

  function answerTest(idx) {
    if (TEST.phase !== 'run' || TEST.locked || !TEST.cur) return;
    TEST.locked = true;
    const q = TEST.cur;
    const ok = idx < q.options.length && q.options[idx] === q.w.cn;
    document.querySelectorAll('#testOpts .opt').forEach((b, i) => {
      b.disabled = true;
      if (i < q.options.length && q.options[i] === q.w.cn) b.classList.add('correct');
      else if (i === idx) b.classList.add('wrong');
    });
    if (ok) TEST.correct++;
    if (TEST.log) TEST.log.push({
      stem: q.w.word + ' ' + (q.w.ipa || ''),
      your: idx >= 0 && q.options[idx] ? q.options[idx] : '未作答',
      right: q.w.cn,
      why: q.w.word + ' ' + (q.w.ipa || '') + ' — ' + q.w.cn,
      ok: ok
    });
    if (!ok) recordWordMistake(q.w, 'test');
    const lv = LEVELS[q.d];
    if (!TEST.byLevel[lv]) TEST.byLevel[lv] = { right: 0, total: 0 };
    TEST.byLevel[lv].total++;
    if (ok) TEST.byLevel[lv].right++;
    /* 按四选一猜测概率修正：蒙对不再被当作完全掌握 */
    const pKnow = 1 / (1 + Math.exp(-(TEST.theta - q.d)));
    const pCorrect = 0.25 + 0.75 * pKnow;
    TEST.theta = clamp(TEST.theta + 0.95 * ((ok ? 1 : 0) - pCorrect), 0, 5);
    TEST.i++;
    setTimeout(() => { if (TEST.phase === 'run') nextTestQ(); }, ok ? 750 : 1150);
  }

  function finishTest() {
    TEST.phase = 'done';
    /* 严格阶梯定级：逐级正确率需达 2/3 才升一级，证据不足即停 */
    let passed = -1;
    for (let li = 0; li < LEVELS.length; li++) {
      const s = TEST.byLevel[LEVELS[li]];
      if (!s || s.total < 2) break;
      if (s.right / s.total >= 2 / 3) passed = li;
      else break;
    }
    const lv = LEVELS[clamp(passed < 0 ? 0 : passed, 0, 5)];
    TEST.level = lv;
    const topics = {};
    Object.keys(TEST.byLevel || {}).forEach((l) => { topics['词汇 ' + l] = TEST.byLevel[l]; });
    recordSkill('vocab', {
      score: Math.round((TEST.correct / Math.max(1, TEST.i)) * 100),
      level: lv, ability: LEVELS.indexOf(lv), correct: TEST.correct, total: TEST.i, topics: topics
    });
    renderTest();
    const wrong = (TEST.log || []).filter((x) => !x.ok);
    if (wrong.length) openWrongReview('词汇测评 · 错题解析', wrong);
  }

  /* ================= 六维能力测评 ================= */
  const ASSESS = { on: false, skill: null, items: [], startedAt: 0, locked: false, result: null, transcript: '' };

  function startAssessment(skill) {
    if (skill === 'vocab') { ASSESS.on = false; ASSESS.result = null; switchView('test'); startTest(); return; }
    const bank = (window.SKILL_BANK && window.SKILL_BANK[skill]) || [];
    if (!bank.length) { toast('题库还没有加载'); return; }
    ASSESS.on = true;
    ASSESS.skill = skill;
    ASSESS.result = null;
    ASSESS.locked = false;
    ASSESS.transcript = '';
    ASSESS.startedAt = Date.now();
    ASSESS.items = (skill === 'writing' || skill === 'speaking') ? pickSingleSkillItem(skill, bank) : pickSkillItems(skill, bank);
    switchView('test');
  }

  /* 每项能力独立定位：已测过就用该项等级，否则用综合等级起步 */
  function assessBase(skill) {
    const p = S.profile && S.profile[skill];
    if (p && p.level) return LEVELS.indexOf(p.level);
    /* 未测过从 A2 起步，不再沿用可能虚高的综合等级 */
    return 1;
  }

  /* 写作与口语：取当前等级的一道任务题 */
  function pickSingleSkillItem(skill, bank) {
    const base = assessBase(skill);
    let item = bank.filter((x) => x.level === LEVELS[base])[0];
    if (!item) item = bank[Math.min(base, bank.length - 1)];
    return item ? [item] : [];
  }

  /* 选择题按 A1 → C2 逐级排列，每个等级最多 3 题（锚定题优先），用于阶梯式定级 */
  function pickSkillItems(skill, bank) {
    const out = [];
    LEVELS.forEach((lv) => {
      const group = bank.filter((x) => x.level === lv);
      if (!group.length) return;
      const sorted = group.slice().sort((a, b) =>
        ((b.anchor ? 1 : 0) - (a.anchor ? 1 : 0)) || ((a.diff || 0) - (b.diff || 0)));
      sorted.slice(0, 3).forEach((x) => out.push(x));
    });
    return out.length ? out : bank.slice(0, 6);
  }

  /* 严格阶梯定级：从 A1 起逐级检验，某级正确率不足 2/3 立即停止，
     定级在已通过的最后一个等级；答对率不再直接换算等级。 */
  function analyzeChoiceItems(items, answers, prior) {
    let correct = 0;
    const topics = {};
    const byLevel = {};
    items.forEach((it, i) => {
      const lv = LEVELS.indexOf(it.level);
      const ok = answers[i] === it.ans;
      if (ok) correct++;
      const t = it.topic || '综合';
      if (!topics[t]) topics[t] = { right: 0, total: 0 };
      topics[t].total++;
      if (ok) topics[t].right++;
      if (!byLevel[lv]) byLevel[lv] = { right: 0, total: 0 };
      byLevel[lv].total++;
      if (ok) byLevel[lv].right++;
    });
    let passed = -1;
    for (let li = 0; li < LEVELS.length; li++) {
      const s = byLevel[li];
      if (!s || !s.total) break;
      if (s.right / s.total >= 2 / 3) passed = li;
      else break;
    }
    const levelIdx = clamp(passed < 0 ? 0 : passed, 0, 5);
    return {
      correct: correct, total: items.length, topics: topics, ability: levelIdx,
      score: Math.round((correct / Math.max(1, items.length)) * 100),
      level: LEVELS[levelIdx], byLevel: byLevel
    };
  }
  function weakFromTopics(topics) {
    const out = [];
    Object.keys(topics || {}).forEach((t) => {
      const o = topics[t];
      if (!o.total) return;
      const pct = Math.round((o.right / o.total) * 100);
      if (pct < 75) out.push({ topic: t, pct: pct });
    });
    return out.sort((a, b) => a.pct - b.pct).slice(0, 4);
  }

  function assessCard(sk) {
    const p = S.profile && S.profile[sk.id];
    const lv = p && p.level ? p.level : null;
    const last = p && p.last ? new Date(p.last) : null;
    return `<div class="assess-card">
      <div class="assess-card-top">
        <div class="mode-icon" style="background:#eef1ff;color:#3b5bdb">${sk.short}</div>
        <div><h4>${sk.name}</h4><p>${sk.desc}</p></div>
      </div>
      <div class="assess-card-mid">
        ${lv ? `<span class="lv-pill lv-${lv}">${lv}</span><b>${p.score}</b><span class="muted">分 · 已测 ${p.attempts} 次</span>`
          : '<span class="ability-none">未测</span><span class="muted">约 5 分钟</span>'}
      </div>
      <div class="assess-card-foot">
        <span class="hint">${last ? '上次 ' + last.getMonth() + 1 + '/' + last.getDate() : '还没有测评记录'}</span>
        <button class="btn btn-soft btn-sm" data-act="assess" data-skill="${sk.id}">${lv ? '重新测评' : '开始测评'}</button>
      </div>
    </div>`;
  }

  function renderTest() {
    const box = document.getElementById('view-test');
    if (ASSESS.on) { renderAssess(box); return; }

    if (TEST.phase === 'run' && TEST.cur) {
      const q = TEST.cur;
      box.innerHTML = `
        <div class="card" style="max-width:720px">
          <div class="test-progress">
            <span class="muted" style="white-space:nowrap">词汇测评 · 第 ${TEST.i + 1} / ${TEST.total} 题</span>
            <div class="bar"><div class="bar-fill" style="width:${Math.round((TEST.i / TEST.total) * 100)}%"></div></div>
            <span class="lv-pill lv-${LEVELS[q.d]}">${LEVELS[q.d]}</span>
          </div>
          <div class="q-prompt">${esc(q.w.word)} <button class="btn btn-ghost btn-sm" data-act="test-say" aria-label="播放发音">播放</button></div>
          <div class="q-sub">${esc(q.w.ipa)} · ${esc(q.w.pos)} · 选择正确释义</div>
          <div class="options" id="testOpts">
            ${q.options.map((o, i) => `<button class="opt" data-act="test-opt" data-idx="${i}"><span class="idx">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('')}
            <button class="opt opt-unknown" data-act="test-opt" data-idx="${q.options.length}"><span class="idx">?</span><span>我不认识这个词</span></button>
          </div>
          <p class="hint" style="margin-top:10px">不确定就选「不认识」，不要靠猜。这里测的是真实水平，不是运气。</p>
        </div>`;
      return;
    }

    if (TEST.phase === 'done' && TEST.level) {
      const acc = Math.round((TEST.correct / Math.max(1, TEST.i)) * 100);
      const li = LEVELS.indexOf(TEST.level);
      const nextLv = LEVELS[Math.min(5, li + 1)];
      box.innerHTML = `
        <div class="card result-card">
          <span class="test-badge">词汇测评完成</span>
          <div class="result-lv" style="color:${li >= 4 ? '#c2410c' : li >= 2 ? '#6741d9' : '#3b5bdb'}">${TEST.level}</div>
          <div class="result-title">${TEST.level} · ${LEVEL_META[TEST.level].name} ${LEVEL_META[TEST.level].en}</div>
          <p class="result-desc">${LEVEL_META[TEST.level].desc}</p>
          <div class="result-stats">
            <div><b>${acc}%</b><span>正确率</span></div>
            <div><b>${TEST.correct}/${TEST.i}</b><span>答对题数</span></div>
            <div><b>${nextLv}</b><span>下个目标</span></div>
          </div>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <button class="btn btn-primary btn-lg" data-act="go" data-view="profile">查看能力档案</button>
            <button class="btn btn-soft" data-act="test-home">返回六维测评</button>
          </div>
          <p class="muted" style="margin-top:18px">词汇等级已写入能力档案，其它五项可以分别测评。</p>
        </div>`;
      return;
    }

    const assessed = SKILLS.filter((s) => skillLevel(s.id)).length;
    box.innerHTML = `
      <div class="card test-intro" style="max-width:820px;margin-bottom:18px">
        <span class="test-badge">MULTI-SKILL ASSESSMENT</span>
        <h3>六项能力分开测，系统知道你到底弱在哪</h3>
        <p>词汇、语法、听力、阅读、写作、口语各自独立评分与定级，不再用一个总等级概括全部。每次测评都包含固定锚定题和同难度替换题：锚定题保证不同月份的分数可比较，替换题避免短期内反复做同一道题。</p>
        <ul class="steps">
          <li><i>1</i><span>选择一项能力单独测评，通常 5–8 分钟，可以随时退出。</span></li>
          <li><i>2</i><span>词汇用自适应出题；其余各项按你的当前水平抽取低 / 中 / 高三档题目。</span></li>
          <li><i>3</i><span>结果写入能力档案，并生成薄弱知识点；每月自动保留快照用于对比。</span></li>
        </ul>
        <p class="muted" style="margin-top:12px">已测 ${assessed} / 6 项${S.level ? ' · 综合等级 ' + S.level : ''}</p>
      </div>
      <div class="assess-grid">${SKILLS.map(assessCard).join('')}</div>`;
  }

  function renderAssess(box) {
    const sk = SKILL_BY_ID[ASSESS.skill];
    const items = ASSESS.items;
    if (!items.length) { box.innerHTML = '<div class="empty"><h4>题库还没有加载</h4><p>请刷新页面后重试。</p></div>'; return; }
    if (ASSESS.result) { renderAssessResult(box, sk); return; }
    if (ASSESS.skill === 'writing') { renderWritingAssess(box, sk, items[0]); return; }
    if (ASSESS.skill === 'speaking') { renderSpeakingAssess(box, sk, items[0]); return; }

    let lastPid = null;
    let body = '';
    items.forEach((it, i) => {
      if (it.pid && it.pid !== lastPid) { body += '<div class="assess-passage">' + esc(it.passage) + '</div>'; lastPid = it.pid; }
      body += '<div class="assess-q" id="asbox' + i + '">' +
        '<div class="q-item-title">' + (i + 1) + '. ' + esc(it.q) + '</div>' +
        (ASSESS.skill === 'listening' ? '<div style="margin-bottom:8px"><button class="btn btn-soft btn-sm" data-act="assess-say" data-i="' + i + '">播放音频</button></div>' : '') +
        '<div class="q-opts">' + it.opts.map((o, j) =>
          '<label class="q-opt"><input type="radio" name="asq' + i + '" value="' + j + '" /><span>' + 'ABCD'[j] + '. ' + esc(o) + '</span></label>').join('') +
        '</div><div class="q-why" id="aswhy' + i + '"></div></div>';
    });

    box.innerHTML = `<div class="card assess-box">
      <div class="assess-head">
        <button class="btn btn-ghost btn-sm" data-act="assess-back">返回</button>
        <div><span class="test-badge">${sk.name}测评</span><h3>${items.length} 道题 · 约 ${Math.max(4, Math.ceil(items.length * 0.8))} 分钟</h3></div>
      </div>
      <p class="hint" style="margin-bottom:14px">题目从 A1 到 C2 逐级排列，每个等级约 3 道。必须在该等级答对 2/3 以上才能进入下一级，否则定级停在上一等级——请凭真实判断作答，不确定不要猜。</p>
      ${body}
      <div style="margin-top:20px"><button class="btn btn-primary btn-block btn-lg" data-act="assess-submit">提交测评</button></div>
    </div>`;
    box.scrollTop = 0;
  }

  function renderWritingAssess(box, sk, it) {
    box.innerHTML = `<div class="card assess-box">
      <div class="assess-head">
        <button class="btn btn-ghost btn-sm" data-act="assess-back">返回</button>
        <div><span class="test-badge">${sk.name}测评</span><h3>写作任务 · 约 10 分钟</h3></div>
      </div>
      <div class="g-task"><b>写作任务</b><p>${esc(it.prompt)}</p></div>
      <p class="hint" style="margin:10px 0">至少 ${it.min} 词。系统按字数（50%）、关键词覆盖（25%）与自检项（25%）评分。</p>
      <textarea id="asWrite" class="write-box" style="min-height:190px" placeholder="用英文完成写作..."></textarea>
      <div class="checks">${it.checks.map((c, i) =>
        '<label class="check"><input type="checkbox" class="asCheck" id="asc' + i + '" /><span>' + esc(c) + '</span></label>').join('')}</div>
      <div style="margin-top:20px"><button class="btn btn-primary btn-block btn-lg" data-act="assess-submit">提交写作</button></div>
    </div>`;
  }

  function renderSpeakingAssess(box, sk, it) {
    box.innerHTML = `<div class="card assess-box">
      <div class="assess-head">
        <button class="btn btn-ghost btn-sm" data-act="assess-back">返回</button>
        <div><span class="test-badge">${sk.name}测评</span><h3>口语任务 · 约 6 分钟</h3></div>
      </div>
      <div class="g-task"><b>口语任务</b><p>${esc(it.prompt)}</p></div>
      <ul class="g-points" style="margin:12px 0">${it.tips.map((t) => '<li>' + esc(t) + '</li>').join('')}</ul>
      <div class="listen-item" style="margin-bottom:12px">
        <button class="btn btn-soft btn-sm" data-act="assess-record">开始录音</button>
        <div class="listen-text"><div class="listen-en">录音会转成文字，帮助你判断流利度</div>
          <div class="listen-zh">浏览器不支持或未授权时，可以直接在下面输入关键词并自评。</div></div>
      </div>
      <textarea id="asTranscript" class="write-box" placeholder="录音识别结果，或手动写下你说的关键词..."></textarea>
      <div class="checks">${it.checks.map((c, i) =>
        '<label class="check"><input type="checkbox" class="asCheck" id="asc' + i + '" /><span>' + esc(c) + '</span></label>').join('')}</div>
      <div class="rate-row" style="grid-template-columns:repeat(5,1fr);margin-top:16px">
        ${[1, 2, 3, 4, 5].map((r) => '<label class="q-opt" style="justify-content:center"><input type="radio" name="asRate" value="' + r + '" /><span>' + r + '</span></label>').join('')}
      </div>
      <p class="hint" style="margin-top:8px">1 = 基本说不出，5 = 表达流畅完整。请按真实情况自评。</p>
      <details style="margin-top:12px"><summary class="hint" style="cursor:pointer">测完再看参考表达</summary>
        <div class="assess-sample">${esc(it.sample)}</div></details>
      <div style="margin-top:20px"><button class="btn btn-primary btn-block btn-lg" data-act="assess-submit">提交口语测评</button></div>
    </div>`;
  }

  /* 口语录音：浏览器支持语音识别时自动转写，否则退化为自评 */
  let AS_RECOG = null;
  function startAssessRecord() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('当前浏览器不支持语音识别，请在下方输入关键词并自评'); return; }
    try {
      if (AS_RECOG) { try { AS_RECOG.stop(); } catch (e) { /* ignore */ } }
      const r = new SR();
      r.lang = 'en-US';
      r.interimResults = false;
      r.maxAlternatives = 1;
      r.onresult = function (e) {
        let text = '';
        for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript + ' ';
        ASSESS.transcript = text.trim();
        const el = document.getElementById('asTranscript');
        if (el) el.value = ASSESS.transcript;
      };
      r.onerror = function () { toast('录音失败或未授权，可以直接输入关键词并自评'); };
      AS_RECOG = r;
      r.start();
      toast('请开始说英语，说完后再提交');
    } catch (e) {
      toast('录音不可用，请在下方输入关键词并自评');
    }
  }

  function submitAssessment() {
    if (ASSESS.locked) return;
    const skill = ASSESS.skill;
    if (skill === 'writing') { submitWriting(); return; }
    if (skill === 'speaking') { submitSpeaking(); return; }
    const items = ASSESS.items;
    const answers = items.map((_, i) => {
      const sel = document.querySelector('input[name="asq' + i + '"]:checked');
      return sel ? Number(sel.value) : -1;
    });
    const p0 = S.profile && S.profile[skill];
    const st = analyzeChoiceItems(items, answers, p0 && p0.ability != null ? p0.ability : 1);
    const wrongRows = [];
    items.forEach((it, i) => {
      const ok = answers[i] === it.ans;
      const box = document.getElementById('asbox' + i);
      if (box) {
        box.querySelectorAll('.q-opt').forEach((lab, j) => {
          lab.classList.toggle('ok', j === it.ans);
          const inp = lab.querySelector('input');
          if (inp && inp.checked && !ok) lab.classList.add('no');
          if (inp) inp.disabled = true;
        });
      }
      const why = document.getElementById('aswhy' + i);
      if (why) {
        why.className = 'q-why show ' + (ok ? 'ok' : 'no');
        why.textContent = (ok ? '正确。' : '正确答案：' + 'ABCD'[it.ans] + '。') + it.why;
      }
      if (!ok) {
        recordGrammarMistake([it.q, it.opts, it.ans, it.why], { skill: skill, topic: it.topic, level: it.level, diff: it.diff, audio: it.audio });
        wrongRows.push({
          stem: it.q,
          your: answers[i] >= 0 && it.opts[answers[i]] ? it.opts[answers[i]] : '未作答',
          right: it.opts[it.ans],
          why: it.why
        });
      }
    });
    ASSESS.locked = true;
    ASSESS.result = {
      skill: skill, score: st.score, level: st.level, correct: st.correct, total: st.total,
      weak: weakFromTopics(st.topics), detail: ''
    };
    recordSkill(skill, st);
    renderTest();
    if (wrongRows.length) {
      const sk = SKILLS.find((x) => x.id === skill);
      openWrongReview((sk ? sk.name : '能力') + '测评 · 错题解析', wrongRows);
    }
  }

  function submitWriting() {
    const it = ASSESS.items[0];
    const box = document.getElementById('asWrite');
    const text = box ? box.value.trim() : '';
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const lower = text.toLowerCase();
    const keys = it.keys || [];
    const hit = keys.filter((k) => lower.indexOf(String(k).toLowerCase()) !== -1).length;
    const checkEls = document.querySelectorAll('input.asCheck');
    let checks = 0;
    checkEls.forEach((x) => { if (x.checked) checks++; });
    const wordPct = clamp(words / (it.min || 60), 0, 1);
    const keyPct = keys.length ? hit / keys.length : 1;
    const checkPct = checkEls.length ? checks / checkEls.length : 1;
    const score = Math.round(wordPct * 50 + keyPct * 25 + checkPct * 25);
    /* 写作等级上限由任务难度决定，避免低难度任务拿满分就判 C2 */
    const cap = LEVELS.indexOf(it.level);
    const lv = LEVELS[Math.min(cap, LEVELS.indexOf(levelFromPercent(score)))];
    const topics = {};
    topics[it.topic] = { right: score >= 60 ? 1 : 0, total: 1 };
    ASSESS.locked = true;
    ASSESS.result = {
      skill: 'writing', score: score, level: lv, correct: score >= 60 ? 1 : 0, total: 1,
      weak: score >= 75 ? [] : [{ topic: it.topic, pct: score }],
      detail: '写了 ' + words + ' 词 · 关键词 ' + hit + '/' + keys.length + ' · 自检 ' + checks + '/' + checkEls.length
    };
    recordSkill('writing', { score: score, level: lv, correct: score >= 60 ? 1 : 0, total: 1, topics: topics });
    renderTest();
  }

  function submitSpeaking() {
    const it = ASSESS.items[0];
    const ta = document.getElementById('asTranscript');
    const transcript = ta ? ta.value.trim() : '';
    ASSESS.transcript = transcript;
    const sel = document.querySelector('input[name="asRate"]:checked');
    const rating = sel ? Number(sel.value) : 0;
    const checkEls = document.querySelectorAll('input.asCheck');
    let checks = 0;
    checkEls.forEach((x) => { if (x.checked) checks++; });
    const checkPct = checkEls.length ? checks / checkEls.length : 0;
    const words = transcript ? transcript.split(/\s+/).filter(Boolean).length : 0;
    const wordBonus = transcript ? clamp(words / (it.min || 50), 0, 1) * 10 : 0;
    const score = Math.round((rating / 5) * 70 + checkPct * 20 + wordBonus);
    const cap = LEVELS.indexOf(it.level);
    const lv = LEVELS[Math.min(cap, LEVELS.indexOf(levelFromPercent(score)))];
    const topics = {};
    topics[it.topic] = { right: score >= 60 ? 1 : 0, total: 1 };
    ASSESS.locked = true;
    ASSESS.result = {
      skill: 'speaking', score: score, level: lv, correct: score >= 60 ? 1 : 0, total: 1,
      weak: score >= 75 ? [] : [{ topic: it.topic, pct: score }],
      detail: (rating ? '自评 ' + rating + '/5' : '未自评') + ' · 自检 ' + checks + '/' + checkEls.length + (transcript ? ' · 识别 ' + words + ' 词' : '')
    };
    recordSkill('speaking', { score: score, level: lv, correct: score >= 60 ? 1 : 0, total: 1, topics: topics });
    renderTest();
  }

  function renderAssessResult(box, sk) {
    const r = ASSESS.result;
    const li = LEVELS.indexOf(r.level);
    const weakHtml = r.weak && r.weak.length
      ? r.weak.map((w) => '<span class="weak-chip">' + esc(w.topic) + ' · ' + w.pct + '%</span>').join('')
      : '<span class="weak-chip good">本次没有明显薄弱点</span>';
    box.innerHTML = `<div class="card result-card">
      <span class="test-badge">${sk.name}测评完成</span>
      <div class="result-lv" style="color:${li >= 4 ? '#c2410c' : li >= 2 ? '#6741d9' : '#3b5bdb'}">${r.level}</div>
      <div class="result-title">${sk.name} ${r.level} · 得分 ${r.score}</div>
      <div class="result-stats">
        <div><b>${r.score}</b><span>分数</span></div>
        ${r.total > 1 ? '<div><b>' + r.correct + '/' + r.total + '</b><span>答对</span></div>' : ''}
        <div><b>${r.level}</b><span>能力等级</span></div>
      </div>
      ${r.detail ? '<p class="result-desc">' + esc(r.detail) + '</p>' : ''}
      <div class="weak-mini" style="justify-content:center;margin-top:14px"><b>薄弱知识点</b>${weakHtml}</div>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:18px">
        <button class="btn btn-primary" data-act="assess-retest">再测一次</button>
        <button class="btn btn-soft" data-act="assess-back">返回六维测评</button>
        <button class="btn btn-ghost" data-act="go" data-view="profile">能力档案</button>
      </div>
    </div>`;
  }

  /* ================= 题目生成 ================= */
  function cnOptions(w) {
    const pool = shuffle(BY_LEVEL[w.level].filter((x) => x.id !== w.id && x.cn !== w.cn));
    const out = [w.cn];
    pool.forEach((x) => { if (out.length < 4 && out.indexOf(x.cn) === -1) out.push(x.cn); });
    return shuffle(out);
  }

  function wordOptions(w) {
    const pool = shuffle(BY_LEVEL[w.level].filter((x) => x.id !== w.id));
    const out = [w.word];
    pool.forEach((x) => { if (out.length < 4 && out.indexOf(x.word) === -1) out.push(x.word); });
    return shuffle(out);
  }

  /* 词条最核心的中文义项：去掉词性缩写与括号说明，只留第一个义项 */
  function cueOf(w) {
    const raw = String(w.cn || '')
      .replace(/\b(?:n|v|vt|vi|adj|adv|a|ad|prep|conj|pron|num|art|aux|int|pl|abbr)\./gi, ' ')
      .replace(/[（(][^）)]*[）)]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const parts = raw.split(/[；;、,，/]+/);
    for (let i = 0; i < parts.length; i++) {
      const s = parts[i].trim();
      if (s) return s;
    }
    return '';
  }

  /* 例句挖空处直接带中文提示：同一个句子换个近义名词也通顺（My son / My sister likes reading.），
     不给提示会出现多个正确答案；提示取该词第一个义项，保证只有一个选项成立 */
  function clozeOf(w) {
    const safe = w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('\\b' + safe + '\\b', 'i');
    if (!re.test(w.ex)) return null;
    const cue = cueOf(w);
    return w.ex.replace(re, cue ? '______（' + cue + '）' : '______');
  }

  /* 例句填空的干扰项：同词性 + 中文义项不同，避免两个选项都能填 */
  function clozeOptions(w) {
    const cue = cueOf(w);
    const usable = (x) => x.id !== w.id && x.word !== w.word && cueOf(x) && cueOf(x) !== cue;
    const out = [w.word];
    const add = (x) => { if (out.length < 4 && out.indexOf(x.word) === -1) out.push(x.word); };
    shuffle(BY_LEVEL[w.level].filter((x) => usable(x) && x.pos === w.pos)).forEach(add);
    if (out.length < 4) shuffle(BY_LEVEL[w.level].filter(usable)).forEach(add);
    if (out.length < 4) shuffle(WORDS.filter(usable)).forEach(add);
    return shuffle(out);
  }

  /* ================= 训练会话 ================= */
  const SESS = { active: false, mode: null, q: [], types: [], i: 0, ok: 0, answered: 0, locked: false, cur: null, timer: null, day: null, qStart: 0, pausedMs: 0, pauseAt: 0, assisted: false, maintenance: false };

  function buildQueue(mode, count) {
    const uli = userLi();
    const now = Date.now();
    const rec = (w) => S.words[w.id];
    /* L4 精通词不进每日队列，只在「熟词维护」抽查里出现 */
    const live = (w) => !(rec(w) && rec(w).isFastMastered);
    const elig = WORDS.filter((w) => w.li <= uli);
    if (mode === 'cloze') return shuffle(WORDS.filter((w) => w.li <= uli && clozeOf(w))).slice(0, count);
    /* 熟词维护：只取到期的 L4 词 */
    if (mode === 'maintenance') return maintenanceWords().slice(0, count);
    /* 遗忘恢复：只取到期的 Relearning 词 */
    if (mode === 'relearn') return relearnWords().slice(0, count);

    const dueLive = () => WORDS.filter((w) => rec(w) && (rec(w).seen || 0) > 0 && !rec(w).isFastMastered && (rec(w).nextReviewAt || 0) <= now)
      .sort((a, b) => {
        const rank = (r) => (r.state === 'relearning' ? 0 : r.state === 'learning' ? 1 : 2);
        const d = rank(rec(a)) - rank(rec(b));
        return d !== 0 ? d : (rec(a).nextReviewAt || 0) - (rec(b).nextReviewAt || 0);
      });

    if (mode === 'daily') {
      const dueAll = dueLive();
      const freshCourse = WORDS.filter((w) => w.cw && !rec(w));
      const out = [];
      const used = {};
      dueAll.slice(0, 6).concat(freshCourse).forEach((w) => {
        if (!used[w.id] && out.length < count) { used[w.id] = 1; out.push(w); }
      });
      if (out.length < count) {
        const rest = shuffle(WORDS.filter((w) => w.li <= uli && !used[w.id] && live(w) && !rec(w)));
        for (let i = 0; i < rest.length && out.length < count; i++) { used[rest[i].id] = 1; out.push(rest[i]); }
      }
      return out;
    }

    const due = dueLive();
    if (mode === 'review' && !due.length) return [];
    const fresh = elig.filter((w) => !rec(w)).sort((a, b) => b.li - a.li);
    const seen = elig.filter((w) => rec(w) && (rec(w).seen || 0) > 0 && live(w)).sort(() => Math.random() - 0.5);

    let pool;
    if (mode === 'review') pool = due;
    else if (mode === 'flash') pool = due.filter((w) => rec(w).state !== 'review').concat(fresh);
    else pool = due.concat(seen.slice(0, 50), fresh);

    const out = [];
    const used = {};
    pool.forEach((w) => {
      if (!used[w.id] && out.length < count) { used[w.id] = 1; out.push(w); }
    });
    if (out.length < count) {
      const rest = shuffle(elig.filter((w) => !used[w.id] && live(w)));
      for (let i = 0; i < rest.length && out.length < count; i++) {
        used[rest[i].id] = 1;
        out.push(rest[i]);
      }
    }
    return out;
  }

  function typesFor(mode, q) {
    if (mode === 'quiz') return q.map((_, i) => (i % 2 === 0 ? 'w2c' : 'c2w'));
    if (mode === 'review' || mode === 'daily' || mode === 'maintenance' || mode === 'relearn') {
      return q.map((w, i) => {
        let t = ['w2c', 'c2w', 'cloze', 'listen'][i % 4];
        /* 没有例句的词不冒充「例句填空」，改用其它题型 */
        if (t === 'cloze' && !clozeOf(w)) t = ['c2w', 'listen', 'spell'][i % 3];
        return t;
      });
    }
    return q.map(() => mode);
  }

  function openSession(mode, fromPlan) {
    SESS.fromPlan = !!fromPlan;
    const meta = modeMeta(mode);
    const dueCount = dueWords().length;
    const count = mode === 'review' ? Math.min(20, dueCount)
      : mode === 'maintenance' ? Math.min(10, maintenanceWords().length)
        : mode === 'relearn' ? Math.min(10, relearnWords().length)
          : (mode === 'quiz' ? 12 : (mode === 'daily' ? 8 : 10));
    const q = buildQueue(mode, count);
    if (!q.length) {
      toast(mode === 'review' ? '暂无到期单词，先去学新词吧'
        : mode === 'maintenance' ? '暂无到抽查日的熟词'
          : mode === 'relearn' ? '暂无需要重学的单词'
            : '暂无可训练的单词');
      return;
    }
    launchSession(mode, q, meta);
  }

  /* 休息日的轻复习：只取学过的词，最多 10 个，不引入新词 */
  function openLightReview() {
    const seen = WORDS.filter((w) => S.words[w.id] && S.words[w.id].seen > 0);
    if (!seen.length) { toast('还没有学过的单词，今天安心休息'); return; }
    launchSession('review', shuffle(seen).slice(0, 10));
  }

  function launchSession(mode, q, meta) {
    clockStop();
    trackStart();
    meta = meta || modeMeta(mode);
    SESS.active = true;
    SESS.mode = mode;
    SESS.maintenance = mode === 'maintenance';
    SESS.q = q;
    SESS.types = typesFor(mode, q);
    SESS.snaps = {};
    SESS.i = 0;
    SESS.ok = 0;
    SESS.answered = 0;
    SESS.locked = false;
    SESS.cur = null;
    document.getElementById('sessionTag').textContent = meta.tag;
    document.getElementById('sessionTitle').textContent = meta.name;
    document.getElementById('sessionMask').hidden = false;
    document.body.style.overflow = 'hidden';
    renderQ();
  }

  function closeSession() {
    SESS.active = false;
    const fromPlan = !!SESS.fromPlan;
    SESS.fromPlan = false;
    clockStop();
    trackStop();
    clearTimeout(SESS.timer);
    SESS.timer = null;
    document.getElementById('sessionMask').hidden = true;
    document.body.style.overflow = '';
    updateShell();
    /* 从今日必学进入的训练，结束后一定回到今日必学，避免停留在其他页面以为卡住 */
    if (fromPlan) switchView('dashboard');
    else RENDER[currentView]();
  }

  function renderQ() {
    if (!SESS.active) return;
    if (SESS.i >= SESS.q.length) return finishSession();

    const w = SESS.q[SESS.i];
    let type = SESS.types[SESS.i] || 'w2c';
    if (type === 'cloze' && !clozeOf(w)) type = 'w2c';
    SESS.locked = false;
    /* 记录本题出现时间：3 秒内独立答对即判定 L4 精通 */
    resetRecallClock();

    const body = document.getElementById('sessionBody');
    const foot = document.getElementById('sessionFoot');
    foot.innerHTML = '';
    document.getElementById('sessBar').style.width = Math.round((SESS.i / SESS.q.length) * 100) + '%';
    document.getElementById('sessCount').textContent = (SESS.i + 1) + ' / ' + SESS.q.length;

    /* 回看已答过的题：只展示结果，不重复计分 */
    const snap = SESS.snaps && SESS.snaps[SESS.i];
    if (snap) { SESS.locked = true; renderSnap(w, snap, body, foot); return; }

    if (type === 'flash') { renderFlash(w, body, foot); clockStart(TIME_LIMIT.flash, 'sessTimer', onSessTimeout); return; }
    if (type === 'spell') { renderSpell(w, body, foot); clockStart(TIME_LIMIT.spell, 'sessTimer', onSessTimeout); return; }

    let head = '';
    let options;
    let answer;

    if (type === 'listen') {
      options = wordOptions(w);
      answer = w.word;
      head = `<div style="text-align:center"><button class="speak-big" data-act="say">${SPEAK_SVG}</button></div>
        <div class="q-sub">点击喇叭重听，选出你听到的单词</div>`;
      setTimeout(() => { if (SESS.active) speak(w.word); }, 260);
    } else if (type === 'cloze') {
      options = clozeOptions(w);
      answer = w.word;
      const sentence = esc(clozeOf(w)).replace('______', '<b>______</b>');
      head = `<div class="q-sentence">${sentence}</div>
        <div class="q-sub">选择最合适的单词填空 · ${esc(w.pos)} · ${esc(w.topic)}</div>`;
    } else if (type === 'c2w') {
      options = wordOptions(w);
      answer = w.word;
      head = `<div class="q-prompt">${esc(w.cn)}</div>
        <div class="q-sub">选择对应的英文单词</div>`;
    } else {
      options = cnOptions(w);
      answer = w.cn;
      head = `<div class="q-prompt">${esc(w.word)} <button class="btn btn-ghost btn-sm" data-act="say" aria-label="播放发音">播放</button></div>
        <div class="q-sub">${esc(w.ipa)} · ${esc(w.pos)} · 选择正确释义</div>`;
    }

    SESS.cur = { w, type, options, answer, head };
    body.innerHTML = head +
      `<div class="options">${options.map((o, i) => `<button class="opt" data-act="opt" data-idx="${i}"><span class="idx">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>
       <div class="fb" id="fb"></div>`;
    clockStart(type === 'listen' || type === 'cloze' ? TIME_LIMIT.listen : TIME_LIMIT.vocab, 'sessTimer', onSessTimeout);
  }

  /* 单题超时：按答错处理，自动进入下一题 */
  function onSessTimeout() {
    if (!SESS.active || SESS.locked || !SESS.cur) return;
    const q = SESS.cur;
    if (q.type === 'flash') { rateFlash('again'); return; }
    if (q.type === 'spell') {
      SESS.locked = true;
      const w = q.w;
      const input = document.getElementById('spellInput');
      if (input) { input.disabled = true; input.classList.add('bad'); }
      applyResult(w, 'again');
      recordWordMistake(w, 'spell');
      const fb = document.getElementById('fb');
      if (fb) {
        fb.className = 'fb show no';
        fb.innerHTML = '时间到。正确拼写是 <b>' + esc(w.word) + '</b> — ' + esc(w.cn);
      }
      SESS.snaps[SESS.i] = { type: 'spell', ok: false, answer: w.word };
      document.getElementById('sessionFoot').innerHTML = '<button class="btn btn-primary btn-block" data-act="next">继续</button>';
      SESS.timer = setTimeout(nextQ, 1800);
      return;
    }
    answerChoice(-1);
  }

  function renderFlash(w, body, foot) {
    SESS.cur = { w, type: 'flash' };
    const r = S.words[w.id];
    const badge = (r && r.seen)
      ? '<div class="hint" style="margin-top:6px">' + esc(masteryName(r.isFastMastered ? 4 : r.masteryLevel)) + ' · ' + esc(stateName(r.state)) + '</div>'
      : '';
    body.innerHTML = `
      <div class="flash-card">
        <div class="flash-top">
          <span class="lv-pill lv-${w.level}">${w.level}</span>
          <span class="tag">${esc(w.topic)}</span>
        </div>
        <div class="flash-word">${esc(w.word)}</div>
        <div class="flash-ipa">${esc(w.ipa)} <span class="pos">${esc(w.pos)}</span></div>
        <div style="margin-top:16px"><button class="btn btn-ghost btn-sm" data-act="say">发音</button></div>
        ${badge}
        <div class="flash-reveal" id="reveal" hidden>
          <div class="flash-cn">${esc(w.cn)}</div>
          <div class="flash-ex">${esc(w.ex)}</div>
          <a class="flash-link" href="${cam(w.word)}" target="_blank" rel="noopener">在剑桥词典中查看完整释义 →</a>
        </div>
      </div>
      <div class="rate-row" id="rateRow">
        <button class="rate-btn r-again" data-act="rate" data-r="again">忘记<small>10 分钟后</small></button>
        <button class="rate-btn r-hard" data-act="rate" data-r="hard">模糊<small>30 分钟后</small></button>
        <button class="rate-btn r-good" data-act="rate" data-r="good">记住<small>3 秒内＝精通</small></button>
      </div>
      <div class="fb" id="fb"></div>`;
    foot.innerHTML = '<button class="btn btn-ghost btn-block" data-act="reveal">显示释义</button>';
  }

  function renderSpell(w, body, foot) {
    SESS.cur = { w, type: 'spell', answer: w.word };
    const masked = w.word.replace(/[a-zA-Z]/g, (c, i) => (i === 0 ? c : '_'));
    body.innerHTML = `
      <div class="spell-box">
        <div class="spell-cn">${esc(w.cn)}</div>
        <div class="spell-hint">${esc(masked)} · ${w.word.length} 个字母</div>
        <input class="spell-input" id="spellInput" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入英文单词" />
        <div class="fb" id="fb"></div>
      </div>`;
    foot.innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="spell-submit">提交答案</button>';
    const input = document.getElementById('spellInput');
    if (input) {
      input.focus();
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitSpell(); });
    }
  }

  function revealFlash() {
    const reveal = document.getElementById('reveal');
    const row = document.getElementById('rateRow');
    if (reveal) reveal.hidden = false;
    if (row) row.hidden = false;
    /* 看释义属于辅助回忆：暂停回忆计时，并取消本题的 3 秒资格 */
    pauseRecall();
    clockStop();
    document.getElementById('sessionFoot').innerHTML = '';
    if (SESS.cur && SESS.cur.w) speak(SESS.cur.w.word);
  }

  function applyResult(w, result, fast) {
    const rec = ensureRec(w);
    const wasNew = rec.seen === 0;
    rec.seen++;
    /* 全部排期交给调度器：三态 + L1–L4 + 3 秒规则
       第三个参数既支持旧的布尔 fast，也支持新的上下文对象 */
    const ctx = (fast && typeof fast === 'object') ? fast : { rating: result, fast: fast === true };
    if (!ctx.rating) ctx.rating = result;
    scheduleWord(rec, ctx.rating, ctx);

    const d = dayRec();
    if (wasNew) d.nw++; else d.rv++;
    if (ctx.rating === 'again') d.w++; else d.c++;
    d.xp += ctx.rating === 'good' ? 10 : ctx.rating === 'hard' ? 6 : 3;

    SESS.answered++;
    if (ctx.rating !== 'again') SESS.ok++;
    touchStreak();
    save();
  }

  function rateFlash(r) {
    if (!SESS.active || SESS.locked || !SESS.cur) return;
    SESS.locked = true;
    clockStop();
    const w = SESS.cur.w;
    /* 三个评分按钮与单词同时出现：3 秒内独立点「记住」即判定 L4 精通 */
    const ms = recallMs();
    const fast = r === 'good' && !SESS.assisted && ms <= RETIRE_MS;
    /* 首次作答即视为熟悉度自评：3 秒内记住＝非常熟悉（直接 L4） */
    const rec0 = ensureRec(w);
    if (!rec0.familiarity) rec0.familiarity = r === 'good' ? 'auto' : r === 'hard' ? 'vague' : 'new';
    applyResult(w, r, { fast: fast, assisted: !!SESS.assisted, recallMs: ms, maintenance: !!SESS.maintenance });
    recordPractice('vocab', w.topic, r !== 'again');
    const fb = document.getElementById('fb');
    if (fb) {
      fb.className = 'fb show ok';
      const rec = S.words[w.id] || {};
      const nextTxt = rec.nextReviewAt ? '下次：' + fmtDate(rec.nextReviewAt) : '';
      if (fast) {
        fb.innerHTML = SESS.maintenance
          ? `抽查通过：<b>${esc(w.word)}</b> 3 秒内快速回忆成功，保持 L4 精通，${nextTxt} 再抽查`
          : `3 秒内快速回忆成功，<b>${esc(w.word)}</b> 已判定为精通（L4），已退出每日复习队列。${nextTxt} 做一次低频抽查 <button class="btn btn-ghost btn-sm" data-act="unretire" data-id="${esc(w.id)}">撤销</button>`;
      } else {
        fb.innerHTML = r === 'good'
          ? `已记录：<b>${esc(w.word)}</b> 独立回忆成功，${nextTxt} 复习`
          : r === 'hard'
            ? `已记录：<b>${esc(w.word)}</b> 模糊，约 30 分钟后再练一次`
            : `已记录：<b>${esc(w.word)}</b> 忘记，已进入遗忘重学，约 10 分钟后再出现`;
      }
    }
    const row = document.getElementById('rateRow');
    if (row) row.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    SESS.snaps[SESS.i] = { type: 'flash', ok: r !== 'again', answer: w.word };
    SESS.timer = setTimeout(nextQ, 700);
  }

  /* 3 秒规则命中后的统一提示（普通队列 / 熟词抽查两种情况） */
  function fastNote(w) {
    const rec = S.words[w.id] || {};
    const next = rec.nextReviewAt ? '下次 ' + fmtDate(rec.nextReviewAt) + ' 抽查' : '';
    if (SESS.maintenance) {
      return '<div class="hint retire-note">抽查通过：3 秒内快速回忆成功，保持 L4 精通，' + next + '</div>';
    }
    return '<div class="hint retire-note">3 秒内快速回忆成功，已判定为精通（L4），已退出每日复习队列，' + next +
      ' <button class="btn btn-ghost btn-sm" data-act="unretire" data-id="' + esc(w.id) + '">撤销</button></div>';
  }

  function answerChoice(idx) {
    if (!SESS.active || SESS.locked || !SESS.cur) return;
    SESS.locked = true;
    clockStop();
    const q = SESS.cur;
    const ok = q.options[idx] === q.answer;
    const ms = recallMs();
    const fast = ok && !SESS.assisted && ms <= RETIRE_MS;
    document.querySelectorAll('#sessionBody .opt').forEach((b, i) => {
      b.disabled = true;
      if (q.options[i] === q.answer) b.classList.add('correct');
      else if (i === idx) b.classList.add('wrong');
    });
    applyResult(q.w, ok ? 'good' : 'again', { fast: fast, assisted: !!SESS.assisted, recallMs: ms, maintenance: !!SESS.maintenance });
    recordPractice('vocab', q.w.topic, ok);
    if (!ok && q.type !== 'flash') recordWordMistake(q.w, q.type);
    const fb = document.getElementById('fb');
    if (fb) {
      fb.className = 'fb show ' + (ok ? 'ok' : 'no');
      fb.innerHTML = (ok
        ? `正确！<b>${esc(q.w.word)}</b> ${esc(q.w.ipa)} — ${esc(q.w.cn)}<br>${esc(q.w.ex)}`
        : `正确答案：<b>${esc(q.w.word)}</b> — ${esc(q.w.cn)}<br>${esc(q.w.ex)}`) +
        (fast ? fastNote(q.w) : '');
    }
    SESS.snaps[SESS.i] = { type: q.type, ok: ok, chosen: idx, options: q.options, answer: q.answer, head: q.head };
    document.getElementById('sessionFoot').innerHTML = navFoot();
  }

  function submitSpell() {
    if (!SESS.active || SESS.locked || !SESS.cur) return;
    const input = document.getElementById('spellInput');
    const val = (input && input.value ? input.value : '').trim().toLowerCase();
    if (!val) { toast('请先输入答案'); return; }
    SESS.locked = true;
    clockStop();
    const w = SESS.cur.w;
    const ok = val === w.word.toLowerCase();
    const ms = recallMs();
    const fast = ok && !SESS.assisted && ms <= RETIRE_MS;
    input.disabled = true;
    input.classList.add(ok ? 'good' : 'bad');
    applyResult(w, ok ? 'good' : 'again', { fast: fast, assisted: !!SESS.assisted, recallMs: ms, maintenance: !!SESS.maintenance });
    recordPractice('vocab', w.topic, ok);
    if (!ok) recordWordMistake(w, 'spell');
    const fb = document.getElementById('fb');
    if (fb) {
      fb.className = 'fb show ' + (ok ? 'ok' : 'no');
      fb.innerHTML = (ok
        ? `拼写正确！<b>${esc(w.word)}</b> ${esc(w.ipa)} — ${esc(w.cn)}`
        : `正确拼写是 <b>${esc(w.word)}</b> — ${esc(w.cn)}`) +
        (fast ? fastNote(w) : '');
    }
    SESS.snaps[SESS.i] = { type: 'spell', ok: ok, answer: w.word };
    document.getElementById('sessionFoot').innerHTML = navFoot();
  }

  /* 答题后 / 回看时的上一题、下一题导航 */
  function navFoot() {
    const prevOn = SESS.i > 0;
    const last = SESS.i >= SESS.q.length - 1;
    return '<div class="sess-nav">' +
      '<button class="btn btn-ghost" data-act="sess-prev"' + (prevOn ? '' : ' disabled') + '>← 上一题</button>' +
      '<button class="btn btn-primary" data-act="sess-next">' + (last ? '完成本组' : '下一题 →') + '</button></div>';
  }
  function renderSnap(w, snap, body, foot) {
    /* 回看时同步当前题，保证「播放」读的是这道题的单词 */
    SESS.cur = { w: w, type: snap.type, options: snap.options, answer: snap.answer, head: snap.head };
    if (snap.type === 'flash') {
      body.innerHTML = '<div class="flash-card">' +
        '<div class="flash-word">' + esc(w.word) + '</div>' +
        '<div class="flash-ipa">' + esc(w.ipa) + ' <span class="pos">' + esc(w.pos) + '</span></div>' +
        '<div class="flash-cn">' + esc(w.cn) + '</div>' +
        '<div class="fb show ok">已记录：' + (snap.ok ? '记得' : '需要再练') + '</div></div>';
    } else if (snap.type === 'spell') {
      body.innerHTML = '<div class="spell-box">' +
        '<div class="spell-cn">' + esc(w.cn) + '</div>' +
        '<div class="spell-hint">' + esc(w.word) + ' · ' + w.word.length + ' 个字母</div>' +
        '<div class="fb show ' + (snap.ok ? 'ok' : 'no') + '">' +
        (snap.ok ? '拼写正确：<b>' + esc(w.word) + '</b>' : '正确拼写：<b>' + esc(w.word) + '</b> — ' + esc(w.cn)) + '</div></div>';
    } else {
      const opts = (snap.options || []).map((o, i) => {
        const cls = o === snap.answer ? ' correct' : (i === snap.chosen ? ' wrong' : '');
        return '<button class="opt' + cls + '" disabled><span class="idx">' + 'ABCD'[i] + '</span><span>' + esc(o) + '</span></button>';
      }).join('');
      body.innerHTML = (snap.head || '') + '<div class="options">' + opts + '</div>' +
        '<div class="fb show ' + (snap.ok ? 'ok' : 'no') + '">' +
        (snap.ok ? '回答正确：<b>' + esc(w.word) + '</b> — ' + esc(w.cn) : '正确答案：<b>' + esc(snap.answer) + '</b> — ' + esc(w.cn)) + '</div>';
    }
    foot.innerHTML = navFoot();
  }
  function sessPrev() {
    if (!SESS.active || SESS.i <= 0) return;
    clearTimeout(SESS.timer);
    SESS.timer = null;
    clockStop();
    SESS.i--;
    renderQ();
  }
  function sessNext() {
    if (!SESS.active) return;
    if (!SESS.snaps || !SESS.snaps[SESS.i]) { toast('请先作答，或点「上一题」回看'); return; }
    clearTimeout(SESS.timer);
    SESS.timer = null;
    clockStop();
    if (SESS.i >= SESS.q.length - 1) { finishSession(); return; }
    SESS.i++;
    renderQ();
  }

  function nextQ() {
    clockStop();
    clearTimeout(SESS.timer);
    SESS.timer = null;
    if (!SESS.active) return;
    SESS.i++;
    if (SESS.i >= SESS.q.length) { finishSession(); return; }
    renderQ();
  }

  function finishSession() {
    SESS.active = false;
    clockStop();
    trackStop();
    clearTimeout(SESS.timer);
    if (SESS.mode === 'daily' && SESS.day) {
      const c = CS();
      if (!c.done[SESS.day]) c.done[SESS.day] = {};
      c.done[SESS.day].v = true;
      save();
    }
    if (SESS.mode === 'review') completePlanTask('word');
    else if (SESS.mode === 'flash') completePlanTask('new');
    else if (SESS.mode === 'daily') completePlanTask('course');
    const total = SESS.answered || SESS.q.length;
    const acc = Math.round((SESS.ok / Math.max(1, total)) * 100);
    const body = document.getElementById('sessionBody');
    document.getElementById('sessBar').style.width = '100%';
    document.getElementById('sessionFoot').innerHTML =
      '<button class="btn btn-primary btn-block btn-lg" data-act="close-session">返回今日必学</button>';
    document.getElementById('sessCount').textContent = total + ' / ' + SESS.q.length;
    body.innerHTML = `
      <div class="done">
        <div class="done-ring" style="--p:${acc}%"><span>${acc}%</span></div>
        <h3>本组训练完成</h3>
        <p>共 ${total} 题，答对 ${SESS.ok} 题${SESS.mode === 'review' ? '，到期单词已重新排期' : ''}。<br>坚持每天一组，记忆会更牢固。</p>
        <div class="done-actions">
          <button class="btn btn-primary" data-act="again">换一组再练</button>
          <button class="btn btn-soft" data-act="sess-to-mistakes">去错题本补错因</button>
          <button class="btn btn-ghost" data-act="close-session">返回今日必学</button>
        </div>
      </div>`;
    updateShell();
    RENDER[currentView]();
  }

  /* ================= 单词详情 ================= */
  function openWord(id) {
    const w = BY_ID[id];
    if (!w) return;
    const r = S.words[id];
    const statusText = !r || !r.seen ? '未学习' : (r.isFastMastered || r.masteryLevel >= 4) ? 'L4 精通' : (r.state === 'relearning' ? '遗忘重学' : masteryName(r.masteryLevel || 1));
    document.getElementById('wordModalBody').innerHTML = `
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span class="lv-pill lv-${w.level}">${w.level}</span>
        <span class="tag">${esc(w.topic)}</span>
        <span class="tag">${esc(w.pos)}</span>
      </div>
      <div class="wm-word">${esc(w.word)}</div>
      <div class="wm-ipa">${esc(w.ipa)}</div>
      <div class="wm-cn">${esc(w.cn)}</div>
      ${w.ex ? '<div class="wm-ex">' + esc(w.ex) + '</div>' : ''}
      <div class="wm-stat">
        <div><b>${statusText}</b>掌握</div>
        <div><b>${r ? r.correct || 0 : 0}</b>答对</div>
        <div><b>${r ? r.wrong || 0 : 0}</b>答错</div>
        <div><b>${r && r.seen ? esc(stateName(r.state)) : '—'}</b>状态</div>
      </div>
      <div class="wm-stat">
        <div><b>${r ? fmtDate(r.lastReviewedAt) : '—'}</b>上次复习</div>
        <div><b>${r ? fmtDate(r.nextReviewAt) : '—'}</b>下次复习</div>
        <div><b>${r ? (r.fastRecallCount || 0) : 0}</b>快速回忆</div>
        <div><b>${r ? (r.lapses || 0) : 0}</b>遗忘次数</div>
      </div>
      <div class="wm-foot">
        <button class="btn btn-soft" data-act="say-word" data-id="${w.id}">播放发音</button>
        <a class="btn btn-ghost" href="${cam(w.word)}" target="_blank" rel="noopener">剑桥词典</a>
      </div>`;
    document.getElementById('wordMask').hidden = false;
  }

  function closeWord() {
    document.getElementById('wordMask').hidden = true;
  }

  /* ================= 设置操作 ================= */
  function setGoal(v) {
    S.goal = v;
    save();
    RENDER.settings();
    toast('每日目标已设为 ' + v + ' 词');
  }

  function setSpeech(v) {
    S.speechRate = v;
    save();
    RENDER.settings();
    speak('This is your new voice speed.');
  }

  /* ---------- GitHub Gist 自动同步 ---------- */
  const SYNC = { timer: null, pushing: false, pulling: false };
  const GH_GIST_DESC = 'LexiPath 学习进度自动同步（私有）';
  const GH_FILE = 'lexipath.json';
  const SYNC_INIT_KEY = 'lexipath.sync.init';

  function syncOn() { return !!(S.sync && S.sync.token && S.sync.gistId); }
  function ghHeaders() {
    return {
      'Authorization': 'Bearer ' + S.sync.token,
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };
  }
  /* 上传内容不包含 Token 本身 */
  function syncPayload() {
    const copy = JSON.parse(JSON.stringify(S));
    if (copy.sync) copy.sync.token = '';
    /* 仓库备份 Token 也不上传到 Gist */
    if (copy.repo) copy.repo.token = '';
    return JSON.stringify(copy);
  }
  function scheduleSyncPush() {
    if (!syncOn()) return;
    clearTimeout(SYNC.timer);
    SYNC.timer = setTimeout(function () { syncPush(true); }, 5000);
  }
  async function syncPush(silent) {
    if (!syncOn() || SYNC.pushing) return;
    SYNC.pushing = true;
    try {
      const res = await fetch('https://api.github.com/gists/' + S.sync.gistId, {
        method: 'PATCH',
        headers: ghHeaders(),
        body: JSON.stringify({ files: { 'lexipath.json': { content: syncPayload() } } })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      S.sync.lastSyncAt = Date.now();
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
      if (!silent) toast('已同步到云端');
    } catch (e) {
      if (!silent) toast('同步失败：' + e.message);
    }
    SYNC.pushing = false;
  }
  async function syncPull(force) {
    if (!syncOn() || SYNC.pulling) return false;
    let applied = false;
    SYNC.pulling = true;
    try {
      const res = await fetch('https://api.github.com/gists/' + S.sync.gistId, { headers: ghHeaders() });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      const f = j.files && j.files[GH_FILE];
      if (!f) return;
      let content = f.content || '';
      if (f.truncated && f.raw_url) {
        const r2 = await fetch(f.raw_url);
        content = await r2.text();
      }
      const remote = JSON.parse(content);
      if (!remote || typeof remote !== 'object') return false;
      if (force || (remote.updatedAt || 0) > (S.updatedAt || 0) + 1500) {
        if (force || window.confirm('云端有更新的学习进度（可能来自另一台设备），是否用云端覆盖本机？')) {
          if (remote.sync) remote.sync.token = S.sync.token;
          localStorage.setItem(KEY, JSON.stringify(Object.assign(defaultState(), remote)));
          applied = true;
          if (!force) location.reload();
        }
      }
    } catch (e) { /* 静默失败，不打断学习 */ }
    SYNC.pulling = false;
    return applied;
  }
  async function syncConnectToken(token, status, keepTime) {
    if (!token) throw new Error('请先填写 GitHub Token');
    S.sync = S.sync || {};
    S.sync.token = token;
    /* 恢复云端数据时不要刷新本地 updatedAt，否则会被误判为“本地较新” */
    const persist = function () {
      if (keepTime) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
      else save(true);
    };
    persist();
    if (status) status.textContent = '正在验证 Token…';
    const check = await fetch('https://api.github.com/user', { headers: ghHeaders() });
    if (!check.ok) throw new Error('Token 无效或没有 gist 权限（HTTP ' + check.status + '）');
    const info = await check.json();
    let gid = S.sync.gistId || '';
    if (!gid) {
      const list = await fetch('https://api.github.com/gists?per_page=100', { headers: ghHeaders() });
      if (list.ok) {
        const arr = await list.json();
        const found = arr.find((g) => g.description === GH_GIST_DESC && g.files && g.files[GH_FILE]);
        if (found) gid = found.id;
      }
    }
    if (!gid) {
      const created = await fetch('https://api.github.com/gists', {
        method: 'POST',
        headers: ghHeaders(),
        body: JSON.stringify({
          description: GH_GIST_DESC,
          public: false,
          files: { 'lexipath.json': { content: syncPayload() } }
        })
      });
      if (!created.ok) throw new Error('创建 Gist 失败 HTTP ' + created.status);
      const cj = await created.json();
      gid = cj.id;
    }
    S.sync.gistId = gid;
    S.sync.user = info.login || '';
    persist();
    localStorage.setItem(SYNC_INIT_KEY, '1');
    if (status) status.textContent = '已连接：' + (info.login || '') + '，正在同步…';
    if (keepTime) {
      /* 新设备恢复：无条件用云端覆盖本机，且不能用本机空数据反向上传 */
      await syncPull(true);
    } else {
      await syncPull();
      await syncPush(true);
    }
    return info;
  }
  async function syncConnect() {
    const inp = document.getElementById('ghToken');
    const token = inp ? inp.value.trim() : '';
    if (!token) { toast('请先填写 GitHub Token'); return; }
    try {
      const info = await syncConnectToken(token, document.getElementById('ghStatus'));
      CFG_EDIT.sync = false;
      renderSettings();
      const st2 = document.getElementById('ghStatus');
      if (st2) st2.textContent = '已连接：' + (info.login || '') + '，正在同步…';
      toast('已连接 GitHub：' + (info.login || '') + '，正在同步');
    } catch (e) {
      const st3 = document.getElementById('ghStatus');
      if (st3) st3.textContent = '连接失败：' + e.message;
      toast('连接失败：' + e.message);
    }
  }
  function syncDisconnect() {
    if (!window.confirm('断开后本机不再自动同步到 GitHub（不会删除已有 Gist），确定吗？')) return;
    S.sync = { token: '', gistId: '', user: '', lastSyncAt: 0 };
    save(true);
    renderSettings();
    toast('已断开 GitHub 同步');
  }

  /* ---------- 新设备恢复引导 ---------- */
  function hasLocalProgress() {
    return !!(Object.keys(S.words || {}).length ||
      Object.keys((S.course && S.course.done) || {}).length ||
      Object.keys(S.mistakes || {}).length ||
      Object.keys(S.days || {}).length);
  }
  function showRestorePrompt() {
    if (!isAuthed()) { openAuth('登录后可恢复云端学习数据'); return; }
    if (document.getElementById('restoreMask')) return;
    const el = document.createElement('div');
    el.id = 'restoreMask';
    el.style.cssText = 'position:fixed;inset:0;z-index:130;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:20px';
    el.innerHTML = '<div class="card" style="max-width:460px;width:100%">' +
      '<div class="card-head"><h3>检测到新设备</h3></div>' +
      '<p class="muted" style="line-height:1.8">是否从云端下载学习数据？如果本机还没有 Token，可以先点「先不用」，之后在设置里随时恢复。</p>' +
      '<label style="display:block;margin:14px 0 6px;font-size:12.5px;color:#6b7280">GitHub Token（gist 权限）</label>' +
      '<input id="restoreToken" type="password" placeholder="ghp_... 或 github_pat_..." style="width:100%;padding:9px 11px;border:1px solid #dee2e6;border-radius:9px" />' +
      '<p class="hint" id="restoreStatus" style="margin-top:8px"></p>' +
      '<div style="display:flex;gap:8px;margin-top:14px">' +
      '<button class="btn btn-primary" style="flex:1" data-act="restore-yes">从云端恢复</button>' +
      '<button class="btn btn-soft" style="flex:1" data-act="restore-no">先不用</button></div></div>';
    document.body.appendChild(el);
  }
  function closeRestorePrompt() { const el = document.getElementById('restoreMask'); if (el) el.remove(); }
  async function restoreFromCloud() {
    const tokEl = document.getElementById('restoreToken');
    const st = document.getElementById('restoreStatus');
    const token = tokEl ? tokEl.value.trim() : '';
    if (!token) {
      toast('请先填写 Token，或去设置页粘贴后再恢复');
      closeRestorePrompt();
      switchView('settings');
      return;
    }
    if (st) st.textContent = '正在连接并下载云端数据…';
    try {
      await syncConnectToken(token, st, true);
      localStorage.setItem(SYNC_INIT_KEY, '1');
      if (st) st.textContent = '已恢复，正在重新加载…';
      toast('云端数据已恢复');
      setTimeout(function () { location.reload(); }, 700);
    } catch (e) {
      if (st) st.textContent = '恢复失败：' + e.message;
    }
  }

  /* ---------- 代码备份到 GitHub 仓库 ---------- */
  const CODE_FILES = ['index.html', 'app.js', 'styles.css', 'data.js', 'course-1.js', 'course-2.js', 'course-drills.js', 'course-plan.js', 'course-words.js', 'assessment-bank.js', 'README.md', 'CHANGELOG.md'];
  function utf8ToB64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(bin);
  }
  async function repoEnsure(repo, branch, token) {
    const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
    const r = await fetch('https://api.github.com/repos/' + repo, { headers: headers });
    if (!r.ok) {
      if (r.status === 401) throw new Error('Token 无效或已过期（HTTP 401）');
      if (r.status === 403) throw new Error('Token 权限不足（HTTP 403），需要 Contents 读写权限');
      if (r.status === 404) throw new Error('找不到仓库，或 Token 没有该仓库权限（HTTP 404）');
      throw new Error('仓库不可访问（HTTP ' + r.status + '）');
    }
    const info = await r.json();
    const b = await fetch('https://api.github.com/repos/' + repo + '/branches/' + encodeURIComponent(branch || 'main'), { headers: headers });
    if (!b.ok) throw new Error('分支 ' + (branch || 'main') + ' 不存在，仓库默认分支是 ' + (info.default_branch || 'main'));
    return info;
  }
  async function repoPutFile(repo, branch, token, path, text) {
    const url = 'https://api.github.com/repos/' + repo + '/contents/' + path;
    const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
    let sha = '';
    const g = await fetch(url + '?ref=' + encodeURIComponent(branch), { headers: headers });
    if (g.ok) { const j = await g.json(); sha = j.sha; }
    else if (g.status !== 404) throw new Error('读取 ' + path + ' 失败（HTTP ' + g.status + '）');
    const body = { message: 'LexiPath 代码备份 ' + todayStr(), content: utf8ToB64(text), branch: branch };
    if (sha) body.sha = sha;
    let p = await fetch(url, { method: 'PUT', headers: headers, body: JSON.stringify(body) });
    if (p.status === 409) {
      const g2 = await fetch(url + '?ref=' + encodeURIComponent(branch), { headers: headers });
      if (g2.ok) { const j2 = await g2.json(); body.sha = j2.sha; p = await fetch(url, { method: 'PUT', headers: headers, body: JSON.stringify(body) }); }
    }
    if (!p.ok) {
      let msg = '';
      try { const e = await p.json(); msg = e.message || ''; } catch (e2) { /* ignore */ }
      throw new Error('写入 ' + path + ' 失败（HTTP ' + p.status + (msg ? '：' + msg : '') + '）');
    }
  }
  function normRepo(v) {
    return String(v || '').trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/^github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/\/+$/, '');
  }
  function saveRepoConfig() {
    if (!isAdmin()) { toast('只有管理员可以配置代码仓库'); return; }
    const pathEl = document.getElementById('repoPath');
    const brEl = document.getElementById('repoBranch');
    const tokEl = document.getElementById('repoToken');
    const repo = normRepo(pathEl ? pathEl.value : '');
    const branch = (brEl && brEl.value.trim()) || 'main';
    const token = tokEl ? tokEl.value.trim() : '';
    if (!/^[^\/\s]+\/[^\/\s]+$/.test(repo)) { toast('仓库格式应为 owner/repo'); return; }
    if (!token) { toast('请填写有 repo 权限的 Token'); return; }
    S.repo = { path: repo, branch: branch, token: token, lastBackupAt: (S.repo && S.repo.lastBackupAt) || 0 };
    save(true);
    CFG_EDIT.repo = false;
    renderSettings();
    toast('仓库配置已保存');
  }
  async function repoCheck() {
    if (!isAdmin()) { toast('只有管理员可以检查代码仓库'); return; }
    const pathEl = document.getElementById('repoPath');
    const brEl = document.getElementById('repoBranch');
    const tokEl = document.getElementById('repoToken');
    const st = document.getElementById('repoEditStatus');
    const repo = normRepo(pathEl ? pathEl.value : '');
    const branch = (brEl && brEl.value.trim()) || 'main';
    const token = tokEl ? tokEl.value.trim() : '';
    if (!/^[^\/\s]+\/[^\/\s]+$/.test(repo)) { toast('仓库格式应为 owner/repo'); return; }
    if (!token) { toast('请填写有 repo 权限的 Token'); return; }
    if (st) st.textContent = '正在检查仓库与分支…';
    try {
      const info = await repoEnsure(repo, branch, token);
      if (st) st.textContent = '检查通过：仓库可访问，分支 ' + branch + ' 存在（默认分支 ' + (info.default_branch || 'main') + '）';
    } catch (e) {
      if (st) st.textContent = '检查失败：' + e.message;
    }
  }
  async function backupCodeToRepo(statusEl, quiet) {
    if (!isAdmin()) { toast('只有管理员账号可以上传代码'); return false; }
    const cfg = S.repo || {};
    const st = statusEl || document.getElementById('repoStatus');
    if (!cfg.path || !cfg.token) {
      toast('请先配置仓库和 Token');
      CFG_EDIT.repo = true;
      renderSettings();
      return false;
    }
    const repo = cfg.path;
    const branch = cfg.branch || 'main';
    const token = cfg.token;
    try {
      if (st) st.textContent = '正在检查仓库权限…';
      await repoEnsure(repo, branch, token);
      for (let i = 0; i < CODE_FILES.length; i++) {
        const f = CODE_FILES[i];
        if (st) st.textContent = '正在备份 ' + f + '（' + (i + 1) + ' / ' + CODE_FILES.length + '）…';
        const r = await fetch(f + '?v=' + Date.now(), { cache: 'no-store' });
        if (!r.ok) throw new Error('读取 ' + f + ' 失败（HTTP ' + r.status + '）');
        await repoPutFile(repo, branch, token, f, await r.text());
      }
      S.repo = S.repo || {};
      S.repo.lastBackupAt = Date.now();
      save(true);
      if (st) st.textContent = '备份完成：' + repo + ' · ' + branch + ' · ' + fmtCN(new Date());
      if (!quiet) toast('代码已备份到 GitHub 仓库');
      return true;
    } catch (e) {
      if (st) st.textContent = '备份失败：' + e.message;
      toast('备份失败：' + e.message);
      return false;
    }
  }
  /* 创建与版本号同步的 git tag（轻量标签，指向当前分支最新提交） */
  async function repoCreateTag(repo, branch, token, tag, notes) {
    const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
    const refRes = await fetch('https://api.github.com/repos/' + repo + '/git/ref/heads/' + encodeURIComponent(branch), { headers: headers });
    if (!refRes.ok) throw new Error('读取分支 ' + branch + ' 失败（HTTP ' + refRes.status + '）');
    const ref = await refRes.json();
    const sha = ref && ref.object && ref.object.sha;
    if (!sha) throw new Error('没有拿到分支最新提交');
    const body = { ref: 'refs/tags/' + tag, sha: sha };
    const r = await fetch('https://api.github.com/repos/' + repo + '/git/refs', {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
      body: JSON.stringify(body)
    });
    if (!r.ok) {
      let msg = '';
      try { const j = await r.json(); msg = j.message || ''; } catch (e) { /* ignore */ }
      if (r.status === 422) throw new Error('标签 ' + tag + ' 已存在，请换一个版本号');
      throw new Error('创建标签失败（HTTP ' + r.status + (msg ? '：' + msg : '') + '）');
    }
    /* 附带一段 tag 说明，方便在 GitHub 上查看这一版改了什么 */
    try {
      await fetch('https://api.github.com/repos/' + repo + '/releases', {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
        body: JSON.stringify({ tag_name: tag, name: tag, body: notes || ('LexiPath ' + tag), draft: false, prerelease: false })
      });
    } catch (e) { /* Release 失败不影响 tag 本身 */ }
  }
  /* 打 tag：只创建 tag，不上传代码、不改版本号；同一版本打过一次后按钮锁定 */
  async function publishRun() {
    if (!isAdmin()) { toast('只有管理员账号可以发布'); return; }
    const st = document.getElementById('repoStatus');
    const ver = curVer();
    const cfg = S.repo || {};
    if (S.repo && S.repo.taggedVersion === ver) { toast('v' + ver + ' 已经打过 tag，需先更新版本号'); return; }
    if (!cfg.path || !cfg.token) {
      toast('请先在上方配置仓库与 Token');
      CFG_EDIT.repo = true;
      renderSettings();
      return;
    }
    if (!window.confirm('只为当前代码创建 tag v' + ver + '，不会上传代码。\n如需同步源码，请先点「仅更新代码」。继续？')) return;
    try {
      if (st) st.textContent = '正在创建标签 v' + ver + '…';
      let existed = false;
      try {
        await repoCreateTag(cfg.path, cfg.branch || 'main', cfg.token, 'v' + ver, '');
      } catch (e) {
        /* 仓库里已有同名 tag：直接标记为已打，避免重复操作 */
        if (!/已存在/.test(e.message)) throw e;
        existed = true;
        if (st) st.textContent = '仓库里已存在 tag v' + ver + '，已标记为已打 tag。';
      }
      S.repo = S.repo || {};
      S.repo.lastPublish = { version: ver, at: Date.now() };
      S.repo.taggedVersion = ver;
      /* 已有 tag 但不知道对应哪次构建时，记为未知，允许在有新构建后更新版本号 */
      S.repo.taggedBuild = existed ? '' : BUILD_ID;
      save(true);
      if (st && !existed) st.textContent = '完成：已创建 tag v' + ver + '。版本号仍为 v' + curVer() + '。';
      toast('已创建 tag v' + ver + '，版本号保持不变');
      renderSettings();
      updateShell();
    } catch (e) {
      if (st) st.textContent = '打 tag 失败：' + e.message;
      toast('打 tag 失败：' + e.message);
    }
  }
  /* 更新版本号：仅当当前版本已打 tag，且 tag 之后代码有新的构建 */
  function verBump() {
    if (!isAdmin()) { toast('只有管理员可以更新版本号'); return; }
    const repo = S.repo || {};
    const ver = curVer();
    if (repo.taggedVersion !== ver) { toast('当前版本还没打 tag，不能更新版本号'); return; }
    if (repo.taggedBuild === BUILD_ID) { toast('tag 之后代码没有新改动，暂不能更新版本号'); return; }
    const next = bumpVer(ver);
    S.meta = S.meta || {};
    S.meta.lastReleased = ver;
    S.meta.version = next;
    save(true);
    renderSettings();
    updateShell();
    toast('版本号已更新为 v' + next + '，现在可以为新版本打 tag');
  }

  /* ---------- 跨设备同步码（无需账号） ---------- */
  function b64enc(str) { return btoa(unescape(encodeURIComponent(str))); }
  function b64dec(b64) { return decodeURIComponent(escape(atob(b64))); }
  function makeSyncCode() { return 'LXP1:' + b64enc(JSON.stringify(S)); }
  function copySyncCode() {
    const code = makeSyncCode();
    const ok = function () { toast('同步码已复制，去另一台设备粘贴导入'); };
    const fallback = function () { openSyncPanel(code); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(ok).catch(fallback);
    } else fallback();
  }
  function openSyncPanel(code) {
    const old = document.getElementById('syncMask');
    if (old) old.remove();
    const mask = document.createElement('div');
    mask.className = 'mask';
    mask.id = 'syncMask';
    mask.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" style="max-width:660px;width:100%">' +
        '<button class="icon-btn modal-close" data-act="sync-close" aria-label="关闭">&#10005;</button>' +
        '<div class="card-head"><h3>' + (code ? '复制同步码' : '粘贴同步码') + '</h3><span class="hint">跨设备迁移学习进度</span></div>' +
        '<p class="hint" style="margin-bottom:10px">' + (code
          ? '长按全选下面这段文字复制，粘贴到另一台设备的「粘贴同步码」里。'
          : '把另一台设备复制的同步码粘贴到这里。导入会覆盖当前设备的学习记录。') + '</p>' +
        '<textarea id="syncBox" class="gate-input" style="min-height:150px;font-size:12px;line-height:1.5">' + esc(code || '') + '</textarea>' +
        '<div class="write-acts">' +
          (code
            ? '<button class="btn btn-primary" data-act="sync-close">关闭</button>'
            : '<button class="btn btn-primary" data-act="sync-apply">确认导入</button><button class="btn btn-ghost" data-act="sync-close">取消</button>') +
        '</div>' +
      '</div>';
    document.body.appendChild(mask);
    document.body.style.overflow = 'hidden';
  }
  function applySyncCode() {
    const box = document.getElementById('syncBox');
    const code = box ? box.value.trim() : '';
    try {
      if (code.indexOf('LXP1:') !== 0) throw new Error('bad');
      const st = JSON.parse(b64dec(code.slice(5)));
      if (!st || typeof st !== 'object' || !st.words || !st.days) throw new Error('bad');
      if (!window.confirm('导入会覆盖当前设备的学习数据，确定继续吗？')) return;
      localStorage.setItem(KEY, JSON.stringify(Object.assign(defaultState(), st)));
      location.reload();
    } catch (e) {
      toast('同步码无效，请检查是否复制完整');
    }
  }

  function exportData() {
    const payload = { app: 'lexipath', version: 1, exportedAt: new Date().toISOString(), state: S };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const d = new Date();
    a.href = url;
    a.download = 'lexipath-progress-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('进度文件已导出，可在新电脑导入');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const obj = JSON.parse(String(reader.result));
        const st = obj && obj.state ? obj.state : obj;
        if (!st || typeof st !== 'object' || !st.words || !st.days) throw new Error('bad');
        if (!window.confirm('导入会覆盖当前浏览器中的学习数据，确定继续吗？')) return;
        S = Object.assign(defaultState(), st);
        save();
        updateShell();
        RENDER.settings();
        toast('学习数据已导入');
      } catch (e) {
        toast('文件格式不正确，导入失败');
      }
    };
    reader.onerror = function () { toast('读取文件失败'); };
    reader.readAsText(file);
  }

  function resetData() {
    if (!window.confirm('确定要清空全部学习数据吗？该操作不可恢复。')) return;
    S = defaultState();
    save();
    updateShell();
    RENDER.settings();
    toast('学习数据已清空');
  }

  function startDaily() {
    if (!S.level) { switchView('test'); return; }
    if (dueWords().length) openSession('review');
    else openSession('flash');
  }

  /* ================= 30 天课程 ================= */
  const DAYS = Object.assign({}, window.COURSE_A || {}, (window.COURSE_B && window.COURSE_B.days) || {}, window.COURSE_EXTRA || {});
  const MONTH_TEST = (window.COURSE_B && window.COURSE_B.test) || null;
  const PLAN = window.COURSE_PLAN || {};
  const WEEK_TITLES = ['认识英语句子', '掌握基础时态', '学会表达完整句子', '句子综合应用'];
  const STUDY = { open: false, day: 1, block: 'g', meta: null, quizPrefix: 'sq', quizItems: [], qzCache: null, mItems: [] };

  function CS() {
    if (!S.course) S.course = { day: 1, done: {}, writing: {}, test: null, quiz: {} };
    if (!S.course.quiz) S.course.quiz = {};
    if (!S.course.weekWriting) S.course.weekWriting = {};
    if (!S.course.startDate) S.course.startDate = mondayOf(todayStr());
    return S.course;
  }
  function weekKeyStr() { return addDaysStr(courseStartMonday(), (courseWeekNo() - 1) * 7); }
  function hasWeekWriting() { const w = CS().weekWriting || {}; return !!w[weekKeyStr()]; }
  function courseStartMonday() { return mondayOf(CS().startDate || todayStr()); }
  function courseWeekNo() {
    const diff = Math.floor((parseDate(todayStr()) - parseDate(courseStartMonday())) / DAY);
    return clamp(Math.floor(diff / 7) + 1, 1, 4);
  }
  /* 今天是否为当月最后一个周六（月测日） */
  function isLastWeekendOfMonth() {
    const t = new Date();
    if (t.getDay() !== 6) return false;
    const nxt = addDaysStr(todayStr(), 7);
    return nxt.slice(0, 7) !== todayStr().slice(0, 7);
  }
  function firstIncompleteLessonNode() {
    for (let d = 1; d <= 30; d++) {
      if (planOf(d).k !== 'l') continue;
      if (!dayComplete(d)) return d;
      if (!gateDayPassed(d)) return d;
    }
    return 0;
  }
  function courseQuizState(day) {
    const c = CS();
    if (!c.quiz[day]) c.quiz[day] = { seg: 0, scores: [] };
    return c.quiz[day];
  }
  function blockState(d) { return CS().done[d] || {}; }
  function planOf(d) { return PLAN[String(d)] || { k: 'l', ref: d }; }
  function dayTitle(d) {
    const p = planOf(d);
    if (p.k === 'l' || p.k === 'v') {
      const m = DAYS[String(p.ref || d)];
      return (m && m.t) || p.t || '';
    }
    return p.t || '';
  }
  function dayComplete(d) {
    const p = planOf(d);
    const b = blockState(d);
    if (p.k === 't') return !!CS().test;
    if (p.k === 'q') return !!b.qz;
    if (p.k === 'r') return !!b.rest;
    if (p.k === 'v') return !!b.g;
    return !!(b.g && b.v && b.l && b.p);
  }
  function courseDoneDays() {
    let n = 0;
    for (let d = 1; d <= 30; d++) if (dayComplete(d)) n++;
    return n;
  }
  /* 按真实日历推进：周一至周五新课，周六周测（月末最后一个周六为月测），周日休息；
     本月没上完的课不压缩，顺延到下个工作日继续。 */
  function currentDay() {
    const wd = new Date().getDay();
    const w = courseWeekNo();
    if (wd === 0) return clamp(w * 7, 1, 30);
    if (wd === 6) return isLastWeekendOfMonth() ? 29 : clamp(w * 7 - 1, 1, 30);
    const lesson = firstIncompleteLessonNode();
    if (lesson) return lesson;
    const q = clamp(w * 7 - 1, 1, 30);
    if (!dayComplete(q)) return q;
    for (let d = 1; d <= 30; d++) if (!dayComplete(d)) return d;
    return 30;
  }
  function weekOf(d) { return d >= 29 ? 4 : Math.min(4, Math.ceil(d / 7)); }
  function dayMeta(d) {
    const p = planOf(d);
    if (p.k === 'l' || p.k === 'v') return DAYS[String(p.ref || d)] || null;
    return p;
  }

  function courseRing(pct) {
    const C = 2 * Math.PI * 52;
    return `<div class="ring"><svg viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="9"/>
      <circle cx="60" cy="60" r="52" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"
        stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pct / 100)).toFixed(1)}"/></svg>
      <div class="ring-center"><div class="ring-num">${pct}%</div><div class="ring-label">课程进度</div></div></div>`;
  }

  function testAdvice(score) {
    if (score < 60) return '建议先重做第 1–7 天：把 be 动词、一般现在时和五大基本句型重新过一遍，再进入第二个月。';
    if (score < 80) return '基础基本建立。第二个月先补薄弱章节，同时每天加入 80–120 词的短篇阅读和跟读。';
    return '掌握良好。第二个月可以进入短篇阅读、情景对话和写作升级训练。';
  }

  function renderCourse() {
    const cur = currentDay();
    const doneDays = courseDoneDays();
    const pct = Math.round((doneDays / 30) * 100);
    const p = planOf(cur);
    const meta = dayMeta(cur) || {};
    const b = blockState(cur);
    const c = CS();
    const week = weekOf(cur);
    let head = '';
    let blocksHtml = '';

    if (p.k === 't') {
      head = `<div class="course-hero hero-test"><div>
        <div class="eyebrow">DAY 29 · MONTH TEST</div>
        <h3>月末综合测试</h3>
        <p>20 道语法选择 + 5 道中译英 + 阅读 5 题 + 听力 5 题 + 5–8 句写作，满分 100 分。答错的题会自动进入错题本。</p>
        <div class="hero-actions"><button class="btn btn-primary btn-lg" data-act="month-test">开始测试</button></div>
      </div><div class="ring-wrap">${courseRing(pct)}</div></div>`;
    } else if (p.k === 'v') {
      const t = c.test;
      head = `<div class="course-hero hero-review"><div>
        <div class="eyebrow">DAY 30 · REVIEW</div>
        <h3>复盘与第二个月计划</h3>
        <p>${t ? '你的测试成绩：' + t.score + ' 分。' + esc(testAdvice(t.score)) : '还没有完成月末测试，先去测一次再定下月计划。'}</p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-lg" data-act="study" data-day="30" data-block="g">查看复盘</button>
          ${t ? '' : '<button class="btn btn-ghost-light" data-act="month-test">去测试</button>'}
        </div>
      </div><div class="ring-wrap">${courseRing(pct)}</div></div>`;
    } else if (p.k === 'q') {
      const doneQ = !!b.qz;
      head = `<div class="course-hero hero-quiz"><div>
        <div class="eyebrow">DAY ${cur} · WEEK ${p.week || week} QUIZ</div>
        <h3>${esc(p.t || '本周测验与复习')}</h3>
        <p>${esc(p.goal || '')} · 约 30 分钟</p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-lg" data-act="study" data-day="${cur}" data-block="qz">${doneQ ? '再测一次' : '开始周测验'}</button>
          <button class="btn btn-ghost-light" data-act="go" data-view="mistakes">先看错题本</button>
        </div>
      </div><div class="ring-wrap">${courseRing(pct)}</div></div>`;
    } else if (p.k === 'r') {
      const doneR = !!b.rest;
      head = `<div class="course-hero hero-rest"><div>
        <div class="eyebrow">DAY ${cur} · REST DAY</div>
        <h3>${doneR ? '今天已经休息好了' : '今天休息，不学新内容'}</h3>
        <p>${esc(p.goal || '')}</p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-lg" data-act="rest-review">轻复习 10 个词</button>
          <button class="btn btn-ghost-light" data-act="rest-done" data-day="${cur}">${doneR ? '已休息' : '标记今天已休息'}</button>
        </div>
      </div><div class="ring-wrap">${courseRing(pct)}</div></div>`;
    } else {
      head = `<div class="course-hero"><div>
        <div class="eyebrow">DAY ${cur} · 第 ${week} 周</div>
        <h3>${esc(meta.t || '')}</h3>
        <p>${esc(meta.goal || '')} · 今天约 45 分钟（主线 18 + 词汇 8 + 听力 8 + 巩固 11 + 写作输出），可拆成几段完成</p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-lg" data-act="next-block">继续今日学习</button>
          <button class="btn btn-ghost-light" data-act="busy-mode">${(S.plan && S.plan.busy) ? '恢复完整计划（45 分钟）' : '今天很忙（30 分钟版）'}</button>
        </div>
      </div><div class="ring-wrap">${courseRing(pct)}</div></div>`;

      const blocks = [
        { id: 'g', name: '主线课程', min: '18 分钟', desc: '当天知识点讲解 + 核心练习' },
        { id: 'v', name: '词汇', min: '8 分钟', desc: '新词 + 旧词复习' },
        { id: 'l', name: '听力', min: '8 分钟', desc: '短音频精听 + 理解题' },
        { id: 'p', name: '巩固练习', min: '11 分钟', desc: '改错 / 造句 / 翻译 / 短文' }
      ];
      blocksHtml = '<div class="grid-4" style="margin-top:18px">' + blocks.map((x) =>
        `<div class="block-card ${b[x.id] ? 'done' : ''}">
          <div class="block-top"><span class="block-name">${x.name}</span><span class="block-min">${x.min}</span></div>
          <p>${esc(x.desc)}</p>
          <button class="btn ${b[x.id] ? 'btn-ghost' : 'btn-primary'} btn-block btn-sm" data-act="study" data-day="${cur}" data-block="${x.id}">${b[x.id] ? '再练一次' : '开始'}</button>
        </div>`).join('') + '</div>';
    }

    const startMon = courseStartMonday();
    const rows = [];
    for (let d = 1; d <= 30; d++) {
      const pp = planOf(d);
      const ok = dayComplete(d);
      let state;
      if (pp.k === 't') state = ok ? (gateDayPassed(d) ? '已完成' : '待审核') : '待测试';
      else if (pp.k === 'r') state = ok ? '已休息' : '休息日';
      else if (pp.k === 'q') state = ok ? (gateDayPassed(d) ? '已完成' : '待审核') : '周测验';
      else state = ok ? (gateDayPassed(d) ? '已完成' : '待审核') : (d === cur ? '进行中' : '待学习');
      const dateTxt = addDaysStr(startMon, d - 1).slice(5).replace('-', '/');
      rows.push(`<div class="plan-day ${ok ? 'ok' : ''} ${ok && pp.k !== 'r' && !gateDayPassed(d) ? 'wait-audit' : ''} ${d === cur ? 'cur' : ''} k-${pp.k}" data-act="study" data-day="${d}" data-block="g">
        <span class="plan-num">${d}</span><span class="plan-title">${esc(dayTitle(d))} <em class="muted" style="font-style:normal;font-size:11px">${dateTxt}</em></span><span class="plan-state">${state}</span></div>`);
    }
    const weeksHtml = [1, 2, 3, 4].map((w) => {
      const ws = addDaysStr(startMon, (w - 1) * 7);
      const we = addDaysStr(ws, 6);
      return `<div class="week-block"><div class="week-head"><b>第 ${w} 周</b><span>${ws.slice(5)} – ${we.slice(5)} · ${WEEK_TITLES[w - 1]}</span></div>${rows.slice((w - 1) * 7, w * 7).join('')}</div>`;
    }).join('') + `<div class="week-block"><div class="week-head"><b>收尾</b><span>月度测试与复盘</span></div>${rows.slice(28).join('')}</div>`;

    const lessonTotal = [];
    for (let d = 1; d <= 30; d++) if (planOf(d).k === 'l') lessonTotal.push(d);
    const lessonDone = lessonTotal.filter(dayComplete).length;
    const monthGoalHtml = '<div class="card" style="margin-bottom:18px">' +
      '<div class="card-head"><h3>本月目标 · 英语基础重建</h3><span class="hint">第 1 个月 · 新课 ' + lessonDone + ' / ' + lessonTotal.length + ' 节</span></div>' +
      '<div class="list-row"><div><b>完成当月课程</b><div class="muted">20 节新课 + 4 次周测 + 1 次月度综合测试</div></div><b>' + lessonDone + ' 节已完成</b></div>' +
      '<div class="list-row"><div><b>每天约 45 分钟</b><div class="muted">可拆成早中晚，时长如实记录，不用来凑进度</div></div><b>' + monthMinutes() + ' 分钟</b></div>' +
      '<p class="hint" style="margin-top:10px">周一至周五新课；周六复习测验；周日休息；每月最后一个周六做月度综合测试，替代当周普通周测。当月没上完的课顺延，不压缩。</p></div>';

    document.getElementById('view-course').innerHTML = head + blocksHtml + monthGoalHtml + `
      <div class="grid-2" style="margin-top:18px">
        <div class="card">
          <div class="card-head"><h3>当月课程安排</h3><span class="hint">已完成 ${doneDays} / 30 天 · 今日 ${todayMinutes()} 分钟</span></div>
          ${weeksHtml}
        </div>
        <div class="card">
          <div class="card-head"><h3>学习方法</h3><span class="hint">可持续的学习节奏</span></div>
          <div class="list-row"><div><b>每天约 45 分钟，可拆开完成</b><div class="muted">主线 18 + 词汇 8 + 听力 8 + 巩固 11 + 写作输出；忙碌模式压缩到 30 分钟，但新课、词汇、听力、写作与到期复习都保留</div></div></div>
          <div class="list-row"><div><b>主线课程 18 分钟怎么算</b><div class="muted">讲解 4 分钟 + 核心练习 8–10 题；写作输出单独成项，必须真正写句子</div></div></div>
          <div class="list-row"><div><b>进度怎么算</b><div class="muted">完成一个模块（讲解练习、写作、词汇、听力）才算，不按分钟虚增</div></div></div>
          <div class="list-row"><div><b>按雅思节奏限时</b><div class="muted">选择题约 60 秒/题，翻译约 90 秒/题，时间到自动收卷</div></div></div>
          <div class="list-row"><div><b>每周 5 天新课</b><div class="muted">第 6 天周测验与复习（≥80% 通过，95% 优秀），第 7 天完全休息</div></div></div>
          <div class="list-row"><div><b>错题自动强化</b><div class="muted">答错的题进入错题本，按 1 / 2 / 4 / 7 / 15 天再出现</div></div></div>
          <div class="list-row"><div><b>最忙也不断档</b><div class="muted">忙碌模式 30 分钟：主线 9 + 词汇 5 + 听力 5 + 巩固 6 + 写作 5；任务按天重建，不累积欠账</div></div></div>
          <div class="list-row"><div><b>休息也是计划</b><div class="muted">休息日不补课、不欠账，睡好比多刷题更有效</div></div></div>
        </div>
      </div>`;
  }

  function startNextBlock() {
    const d = currentDay();
    const p = planOf(d);
    if (p.k === 't') { openMonthTest(); return; }
    if (p.k === 'r') { openStudy(d, 'rest'); return; }
    if (p.k === 'q') { openStudy(d, 'qz'); return; }
    if (p.k === 'v') { openStudy(d, 'g'); return; }
    const b = blockState(d);
    let next = MODULE_ORDER[0];
    for (let i = 0; i < MODULE_ORDER.length; i++) { if (!b[MODULE_ORDER[i]]) { next = MODULE_ORDER[i]; break; } }
    openStudy(d, next);
  }

  function openStudy(day, block) {
    clockStop();
    listenStop();
    const p = planOf(day);
    const meta = dayMeta(day);
    if (!meta) return;
    if (p.k === 't') { openMonthTest(); return; }
    if (p.k === 'l' && block === 'v') {
      SESS.day = day;
      openSession('daily', true);
      return;
    }
    trackStart();
    STUDY.open = true;
    STUDY.day = day;
    STUDY.block = block;
    STUDY.meta = meta;
    /* 断点续学：记住上次进入的课程模块，回到首页可一键继续 */
    S.resume = { date: todayStr(), day: day, block: block, at: Date.now() };
    save(true);
    document.getElementById('studyMask').hidden = false;
    document.body.style.overflow = 'hidden';

    if (p.k === 'r') {
      document.getElementById('studyTag').textContent = 'REST · 休息日';
      document.getElementById('studyTitle').textContent = '第 ' + day + ' 天 · 休息';
      renderRest();
      return;
    }
    if (p.k === 'q') {
      document.getElementById('studyTag').textContent = 'WEEK QUIZ · 20 题';
      document.getElementById('studyTitle').textContent = '第 ' + day + ' 天 · ' + (p.t || '周测验');
      if (!STUDY.qzCache || STUDY.qzCache.day !== day) STUDY.qzCache = { day: day, items: weekQuizItems(p) };
      renderWeekQuiz();
      return;
    }

    document.getElementById('studyTag').textContent = p.k === 'v' ? 'REVIEW · 复盘' : block === 'g' ? 'GRAMMAR · 12 MIN' : block === 'l' ? 'LISTENING · 5 MIN' : 'PRACTICE · 8 MIN';
    document.getElementById('studyTitle').textContent = '第 ' + day + ' 天 · ' + meta.t;
    if (block === 'g') renderGrammar();
    else if (block === 'l') renderListen();
    else renderPractice();
  }

  /* ---------- 周六：本周复习 ---------- */
  function openWeekReview() {
    const day = currentDay();
    STUDY.open = true;
    STUDY.day = day;
    STUDY.block = 'review';
    STUDY.qzCache = null;
    const mask = document.getElementById('studyMask');
    mask.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('studyTag').textContent = 'WEEK REVIEW · 本周复习';
    document.getElementById('studyTitle').textContent = '本周新词与错题';
    const words = weekNewWords();
    const misses = weekMistakes();
    const wordsHtml = words.length
      ? words.map((w) => '<div class="list-row"><div><b>' + esc(w.word) + '</b> <span class="muted">' + esc(w.ipa || '') + ' ' + esc(w.pos || '') + '</span><div class="muted">' + esc(w.cn) + '</div></div></div>').join('')
      : '<p class="muted">本周还没有新词记录，先去完成词汇模块。</p>';
    const missHtml = misses.length
      ? misses.map((m) => '<div class="list-row"><div><b>' + esc(m.q || m.reason || m.key) + '</b><div class="muted">' + esc(m.reason || '') + '</div></div><span class="mr-tag">' + esc(m.errType || '') + '</span></div>').join('')
      : '<p class="muted">本周暂无错题，保持住。</p>';
    const savedW = (CS().weekWriting || {})[weekKeyStr()] || '';
    const writingHtml = savedW
      ? '<p class="muted">' + esc(savedW) + '</p>'
      : '<p class="muted">用本周学过的结构写 3–5 句英文。写作训练不能长期缺失，本周至少完成一次。</p><textarea id="weekWrite" class="mk-reason" placeholder="I ..."></textarea>';
    document.getElementById('studyBody').innerHTML =
      '<p class="study-goal">周六先复习本周新学的单词和错题，看一遍错因，再完成本周写作，最后进入周测。复习、写作与测验都不可跳过。</p>' +
      '<div class="study-sec"><h4>本周新词（' + words.length + '）</h4>' + wordsHtml + '</div>' +
      '<div class="study-sec" style="margin-top:16px"><h4>本周错题（' + misses.length + '）</h4>' + missHtml + '</div>' +
      '<div class="study-sec" style="margin-top:16px"><h4>本周写作' + (savedW ? '（已完成）' : '（必做）') + '</h4>' + writingHtml + '</div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="week-review-done">我已复习完，进入周测</button>';
    document.getElementById('studyBody').scrollTop = 0;
  }

  /* ---------- 周测验 ---------- */
  function vocabQuizItem(w) {
    const pool = shuffle(WORDS.filter((x) => x.id !== w.id && x.li <= userLi() && x.cn));
    const distract = [];
    for (let i = 0; i < pool.length && distract.length < 3; i++) {
      if (pool[i].cn !== w.cn && distract.indexOf(pool[i].cn) < 0) distract.push(pool[i].cn);
    }
    const opts = shuffle([w.cn].concat(distract));
    return ['“' + w.word + '” 的意思是？', opts, opts.indexOf(w.cn), w.word + ' — ' + w.cn, 'vocab', w.id];
  }
  function weekWordPool() {
    const fresh = weekNewWords().slice(0, 8);
    if (fresh.length >= 8) return fresh;
    const seen = WORDS.filter((w) => {
      const r = S.words[w.id];
      return r && r.seen > 0 && fresh.indexOf(w) < 0;
    });
    const extra = shuffle(seen).slice(0, 8 - fresh.length);
    if (fresh.length + extra.length >= 8) return fresh.concat(extra);
    /* 本周词不够时，从当前等级词库补足，保证周测覆盖 8 个词汇题 */
    const rest = shuffle(WORDS.filter((w) => w.li <= userLi() && fresh.indexOf(w) < 0 && extra.indexOf(w) < 0)).slice(0, 8 - fresh.length - extra.length);
    return fresh.concat(extra, rest);
  }
  function weekQuizItems(p) {
    const pool = [];
    const seen = {};
    (p.refs || []).forEach((r) => {
      const m = DAYS[String(r)];
      const ds = (window.COURSE_DRILLS && window.COURSE_DRILLS[String(r)]) || [];
      ((m && m.q) || []).concat(ds).forEach((it) => {
        const k = String(it[0]);
        if (seen[k]) return;
        seen[k] = 1;
        pool.push(it);
      });
    });
    /* 周测固定 12 道语法 + 8 道词汇；优先没做过的题，不够时从本周题库补足 */
    const fresh = pickFresh(pool, 12);
    const seenKeys = {};
    fresh.forEach((it) => { seenKeys[qKey(it[0])] = 1; });
    const fill = shuffle(pool.filter((it) => !seenKeys[qKey(it[0])])).slice(0, 12 - fresh.length);
    const grammar = fresh.concat(fill);
    grammar.forEach((it) => markAsked(qKey(it[0])));
    const vocab = weekWordPool().map(vocabQuizItem);
    return shuffle(grammar.concat(vocab));
  }

  function renderWeekQuiz() {
    const items = (STUDY.qzCache && STUDY.qzCache.items) || [];
    STUDY.quizPrefix = 'wq';
    STUDY.quizItems = items;
    STUDY.quizLocked = false;
    const body = document.getElementById('studyBody');
    if (!items.length) {
      body.innerHTML = '<div class="empty"><h4>本周题目还没准备好</h4><p>请先完成本周的新课，再来测验。</p></div>';
      document.getElementById('studyFoot').innerHTML = '<button class="btn btn-soft btn-block" data-act="close-study">返回课程</button>';
      return;
    }
    const limit = items.length * TIME_LIMIT.mcq;
    body.innerHTML = '<p class="study-goal">本周测验共 ' + items.length + ' 题：语法 12 题 + 本周词汇 8 题，覆盖这 5 天的新课。限时 ' + fmtClock(limit) + '，按雅思节奏约 60 秒/题；时间到自动收卷。</p>' +
      '<div class="quiz-form">' + items.map((it, i) => quizItemHtml(it, i, 'wq')).join('') + '</div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="week-submit">提交测验</button>';
    body.scrollTop = 0;
    STUDY.startedAt = Date.now();
    clockStart(limit, 'studyTimer', function () { submitWeekQuiz(true); });
  }

  function submitWeekQuiz(auto) {
    if (STUDY.quizLocked) return;
    STUDY.quizLocked = true;
    clockStop();
    const items = STUDY.quizItems || [];
    const used = clockUsed(STUDY.startedAt);
    let ok = 0;
    items.forEach((it, i) => {
      const sel = document.querySelector('input[name="wqq' + i + '"]:checked');
      const right = sel && Number(sel.value) === it[2];
      if (right) { ok++; return; }
      if (it[4] === 'vocab') {
        const w = WORDS.find((x) => x.id === it[5]);
        if (w) recordWordMistake(w, 'w2c');
      } else {
        recordGrammarMistake(it, { skill: 'grammar', topic: '周测验', level: lessonLevel(STUDY.day), diff: lessonDiff(STUDY.day) });
      }
    });
    const c = CS();
    if (!c.done[STUDY.day]) c.done[STUDY.day] = {};
    c.done[STUDY.day].qz = true;
    save();
    completePlanTask('course');
    updateShell();
    const total = items.length;
    const pct = Math.round((ok / Math.max(1, total)) * 100);
    recordGateQuizPct(STUDY.day, pct);
    const body = document.getElementById('studyBody');
    body.innerHTML = '<div class="done"><div class="done-ring" style="--p:' + pct + '%"><span>' + ok + '/' + total + '</span></div>' +
      '<h3>' + (pct >= 80 ? '本周掌握不错' : pct >= 60 ? '基础还可以，错题要补' : '这周需要再巩固') + '</h3>' +
      '<p>' + (auto ? '时间到，已自动收卷。' : '') + '答对 ' + ok + ' 题，答错 ' + (total - ok) + ' 题，用时 ' + fmtClock(used) + '。' +
      '错题已自动收进错题本，会按 1 / 2 / 4 / 7 / 15 天的节奏出现。</p>' +
      '<div class="done-actions">' +
      (total - ok > 0 ? '<button class="btn btn-primary" data-act="week-to-mistakes">去错题本强化</button>' : '') +
      '<button class="btn btn-soft" data-act="close-study">完成</button></div></div>';
    document.getElementById('studyFoot').innerHTML = '';
    body.scrollTop = 0;
    STUDY.qzCache = null;
  }

  /* ---------- 休息日 ---------- */
  function renderRest() {
    const d = STUDY.day;
    const doneR = !!blockState(d).rest;
    const body = document.getElementById('studyBody');
    body.innerHTML = '<div class="rest-block"><div class="rest-emoji">休</div>' +
      '<h4>今天只做一件事：休息</h4>' +
      '<p>学习靠的是长期连续，不是一周把自己榨干。今天不补课、不欠账，明天从第 ' + d + ' 天继续。</p>' +
      '<ul class="rest-list"><li>睡够 7–8 小时，比多刷 50 道题更有效。</li><li>散步 20 分钟，或做点拉伸。</li><li>想碰英语就听一首英文歌，不用查词。</li></ul></div>';
    document.getElementById('studyFoot').innerHTML = '<div class="rest-actions">' +
      '<button class="btn btn-soft" data-act="rest-light">轻复习 10 个词</button>' +
      '<button class="btn btn-primary" data-act="rest-done" data-day="' + d + '">' + (doneR ? '已休息，关闭' : '标记今天已休息') + '</button></div>';
    body.scrollTop = 0;
  }

  function markRestDone(d) {
    const c = CS();
    if (!c.done[d]) c.done[d] = {};
    c.done[d].rest = true;
    save();
    completePlanTask('course');
    updateShell();
    toast('已记录休息日。休息也是学习的一部分。');
    if (STUDY.open) closeStudy();
    else if (currentView === 'course') renderCourse();
  }

  function closeStudy() {
    clockStop();
    trackStop();
    listenStop();
    STUDY.open = false;
    STUDY.intensiveKey = null;
    STUDY.mIndex = 0;
    STUDY.mDone = {};
    STUDY.timerStarted = false;
    GATE.on = false;
    document.getElementById('studyMask').hidden = true;
    document.body.style.overflow = '';
    RENDER[currentView]();
    updateShell();
  }

  function completeBlock() {
    const c = CS();
    const d = STUDY.day;
    const b = STUDY.block;
    if (!c.done[d]) c.done[d] = {};
    c.done[d][b] = true;
    save();
    completePlanTask('course');
    const name = { g: '语法课', l: '听力', p: '练习', v: '词汇' }[b] || '模块';
    toast('第 ' + d + ' 天 · ' + name + ' 已完成');
    closeStudy();
  }

  function quizItemHtml(it, i, prefix) {
    return '<div class="q-item" id="' + prefix + 'box' + i + '">' +
      '<div class="q-item-title">' + (i + 1) + '. ' + esc(it[0]) + '</div>' +
      (it[4] ? '<div style="margin:2px 0 10px"><button class="btn btn-soft btn-sm" data-act="play-q" data-i="' + i + '">播放音频</button><span class="q-sub" style="margin-left:8px">可重复播放</span></div>' : '') +
      '<div class="q-opts">' + it[1].map((o, j) =>
        '<label class="q-opt"><input type="radio" name="' + prefix + 'q' + i + '" value="' + j + '" /><span>' + 'ABCD'[j] + '. ' + esc(o) + '</span></label>').join('') +
      '</div><div class="q-why" id="' + prefix + 'why' + i + '"></div></div>';
  }

  function gradeQuiz(prefix, items, meta) {
    let ok = 0;
    items.forEach((it, i) => {
      const sel = document.querySelector('input[name="' + prefix + 'q' + i + '"]:checked');
      const val = sel ? Number(sel.value) : -1;
      const right = val === it[2];
      if (meta && meta.skill) recordPractice(meta.skill, meta.topic, right);
      if (right) ok++;
      else recordGrammarMistake(it, meta);
      const box = document.getElementById(prefix + 'box' + i);
      if (box) {
        box.querySelectorAll('.q-opt').forEach((lab, j) => {
          lab.classList.toggle('ok', j === it[2]);
          if (j === val && !right) lab.classList.add('no');
          const inp = lab.querySelector('input');
          if (inp) inp.disabled = true;
        });
      }
      const why = document.getElementById(prefix + 'why' + i);
      if (why) {
        why.className = 'q-why show ' + (right ? 'ok' : 'no');
        why.textContent = (right ? '正确。' : '正确答案：' + 'ABCD'[it[2]] + '。') + it[3];
      }
    });
    return ok;
  }

  /* ---------- 题库元数据：技能 / 知识点 / CEFR / 难度 ---------- */
  function lessonLevel(d) {
    if (d === 31) return 'A2';
    if (d === 32) return 'B1';
    if (d <= 7) return 'A1';
    if (d <= 14) return 'A2';
    if (d <= 21) return 'B1';
    return 'B2';
  }
  function lessonDiff(d) { return d <= 7 ? 1 : d <= 14 ? 2 : d <= 21 ? 3 : 4; }

  let G_INDEX = null;
  function grammarIndex() {
    if (G_INDEX) return G_INDEX;
    const out = [];
    const seen = {};
    const push = function (q, topic, level, diff, skill) {
      if (!q || !q[1]) return;
      const k = (skill || 'grammar') + ':' + qKey(q[0]);
      if (seen[k]) return;
      seen[k] = 1;
      out.push({ q: q, topic: topic || '综合语法', level: level || 'A2', diff: diff || 3, skill: skill || 'grammar' });
    };
    Object.keys(DAYS).forEach((d) => {
      const m = DAYS[d];
      if (!m || !m.q) return;
      m.q.forEach((q) => push(q, m.t, lessonLevel(Number(d)), lessonDiff(Number(d))));
    });
    Object.keys(window.COURSE_DRILLS || {}).forEach((ref) => {
      if (ref === '0') {
        (window.COURSE_DRILLS[ref] || []).forEach((q) => push(q, '基础语法', 'A1', 1));
        return;
      }
      const m = DAYS[ref];
      (window.COURSE_DRILLS[ref] || []).forEach((q) => push(q, (m && m.t) || '综合语法', lessonLevel(Number(ref)), lessonDiff(Number(ref))));
    });
    const bank = (window.SKILL_BANK && window.SKILL_BANK.grammar) || [];
    bank.forEach((it) => push([it.q, it.opts, it.ans, it.why], it.topic, it.level, it.diff));
    G_INDEX = out;
    return out;
  }

  function topicHelp(topic) {
    const day = Object.keys(DAYS).map((d) => DAYS[d]).find((m) => m && m.t === topic);
    if (day) return { p: day.p || [], ex: day.ex || [], tb: day.tb || [] };
    return {
      p: [
        '先判断这个知识点在句子里起什么作用，再看时态、人称和固定搭配。',
        '把错题的正确选项代回句子，完整读一遍，确认句子通顺。',
        '自己造一个同类句子，比只记答案更有效。'
      ],
      ex: [], tb: []
    };
  }

  /* ---------- 专项训练：同知识点 5 题 ---------- */
  function openFocus(key) {
    const f = S.focus && S.focus[key];
    if (!f) { toast('这个专项任务不存在'); return; }
    trackStart();
    const help = topicHelp(f.topic);
    const topicPool = grammarIndex().filter((x) => x.topic === f.topic);
    const targetDiff = skillTargetDiff(f.skill || 'grammar');
    let drills = pickAdaptive(topicPool, targetDiff, 5, (x) => x.diff).map((x) => x.q);
    /* 词汇 / 阅读 / 听力 / 写作类错因在语法题库里没有同知识点题：直接用真实错题做专项 */
    if (topicPool.length < 3) {
      const rel = mistakeList().filter((m) => m.topic === f.topic).map(prepareMistake).filter(Boolean).slice(0, 5);
      if (rel.length) {
        STUDY.open = true;
        STUDY.day = 0;
        STUDY.block = 'm';
        STUDY.mItems = rel;
        STUDY.mIndex = 0;
        STUDY.mDone = {};
        STUDY.timerStarted = false;
        STUDY.selfOk = {};
        STUDY.quizLocked = false;
        STUDY.focusKey = key;
        document.getElementById('studyTag').textContent = 'FOCUS · 专项训练';
        document.getElementById('studyTitle').textContent = f.topic + ' · 错题专项 ' + rel.length + ' 题';
        document.getElementById('studyMask').hidden = false;
        document.body.style.overflow = 'hidden';
        renderMistakePractice();
        return;
      }
    }
    if (drills.length < 5) {
      const targetLv = skillTargetLevel(f.skill || 'grammar');
      const extra = grammarIndex().filter((x) => x.level === targetLv).map((x) => x.q);
      const used = {};
      drills.forEach((q) => { used[qKey(q[0])] = 1; });
      pickFresh(extra, 10).forEach((q) => { if (drills.length < 5 && !used[qKey(q[0])]) { used[qKey(q[0])] = 1; drills.push(q); } });
    }
    if (!drills.length) { toast('暂无可用的专项练习'); return; }
    STUDY.open = true;
    STUDY.day = 0;
    STUDY.block = 'focus';
    STUDY.meta = { t: '专项训练 · ' + f.topic };
    STUDY.focusKey = key;
    STUDY.quizItems = drills;
    STUDY.quizPrefix = 'fq';
    STUDY.quizLocked = false;
    document.getElementById('studyTag').textContent = 'FOCUS · 专项训练';
    document.getElementById('studyTitle').textContent = f.topic + ' · 讲解 + 5 题';
    document.getElementById('studyMask').hidden = false;
    document.body.style.overflow = 'hidden';
    renderFocus(f, help, drills);
  }

  function renderFocus(f, help, drills) {
    const body = document.getElementById('studyBody');
    const table = help.tb && help.tb.length
      ? '<div class="gt-table">' + help.tb.map((r) => '<div class="gt-row"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></div>').join('') + '</div>'
      : '';
    const ex = help.ex && help.ex.length
      ? '<div class="g-ex">' + help.ex.map((e) => '<div class="g-ex-item"><div class="g-ex-en">' + esc(e[0]) + '</div><div class="g-ex-zh">' + esc(e[1]) + '</div></div>').join('') + '</div>'
      : '';
    const reason = f.wrong
      ? '这个知识点你累计错了 ' + f.wrong + ' 次，系统自动安排了这次专项。'
      : '这个知识点在最近测评中正确率偏低，系统把它排进了今天的专项。';
    body.innerHTML = '<p class="study-goal">' + reason + '先花 2 分钟看讲解，再做 5 道同知识点题。</p>' +
      '<div class="study-plan-row"><span>阶段 1 · 基础讲解</span><span>约 2 分钟</span></div>' +
      '<ul class="g-points">' + help.p.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' + table + ex +
      '<div class="study-plan-row" style="margin-top:18px"><span>阶段 2 · 专项练习</span><span>5 题 · 约 4 分钟</span></div>' +
      '<div class="quiz-form">' + drills.map((it, i) => quizItemHtml(it, i, 'fq')).join('') + '</div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="focus-submit">提交专项练习</button>';
    body.scrollTop = 0;
  }

  function submitFocus() {
    if (STUDY.quizLocked) return;
    STUDY.quizLocked = true;
    const items = STUDY.quizItems || [];
    const f = S.focus && S.focus[STUDY.focusKey];
    const meta = f ? { skill: f.skill || 'grammar', topic: f.topic, level: f.level, diff: 3 } : undefined;
    const ok = gradeQuiz('fq', items, meta);
    if (f) f.done = true;
    completePlanTask('focus');
    save();
    const pct = Math.round((ok / Math.max(1, items.length)) * 100);
    const body = document.getElementById('studyBody');
    body.innerHTML = '<div class="done"><div class="done-ring" style="--p:' + pct + '%"><span>' + ok + '/' + items.length + '</span></div>' +
      '<h3>' + (pct >= 80 ? '专项通过' : pct >= 60 ? '有进步，还需要一轮' : '基础还要再看一遍') + '</h3>' +
      '<p>本次答对 ' + ok + ' / ' + items.length + '。' + (pct >= 80 ? '这个知识点已从专项队列移除。' : '错题已重新进入错题本，之后会按更短的间隔回来。') + '</p>' +
      '<div class="done-actions"><button class="btn btn-primary" data-act="close-study">返回</button></div></div>';
    document.getElementById('studyFoot').innerHTML = '';
    body.scrollTop = 0;
  }

  /* 组合练习：本课原题 + 本课强化题 + 前面课程的复习题，避免短期内反复做同一道题 */
  function buildCourseItems(day, meta, ownCount, drillCount, reviewCount, maxItems) {
    const ref = planOf(day).ref || day;
    const own = pickFresh((meta.q || []).slice(), ownCount || 99);
    const drills = pickFresh(((window.COURSE_DRILLS && window.COURSE_DRILLS[String(ref)]) || []).slice(), drillCount || 0);
    const seen = {};
    own.concat(drills).forEach((it) => { seen[qKey(it[0])] = 1; });
    const pool = [];
    ((window.COURSE_DRILLS && window.COURSE_DRILLS['0']) || []).forEach((it) => {
      const k = qKey(it[0]);
      if (!seen[k]) { seen[k] = 1; pool.push(it); }
    });
    for (let d = 1; d < day; d++) {
      const p = planOf(d);
      if (p.k !== 'l' || !p.ref) continue;
      const m = DAYS[String(p.ref)];
      const ds = (window.COURSE_DRILLS && window.COURSE_DRILLS[String(p.ref)]) || [];
      ((m && m.q) || []).concat(ds).forEach((it) => {
        const k = qKey(it[0]);
        if (!seen[k]) { seen[k] = 1; pool.push(it); }
      });
    }
    const out = own.concat(drills, pickFresh(pool, reviewCount || 0)).slice(0, maxItems || 99);
    out.forEach((it) => markAsked(qKey(it[0])));
    return out;
  }

  function stageRow(cur) {
    const stages = [['1', '讲解'], ['2', '限时练习'], ['3', '写作复盘']];
    return '<div class="stage-row">' + stages.map((s, i) =>
      `<span class="stage ${i + 1 === cur ? 'on' : (i + 1 < cur ? 'done' : '')}">${s[0]}. ${s[1]}</span>`).join('') + '</div>';
  }

  function renderGrammar() {
    const meta = STUDY.meta;
    const body = document.getElementById('studyBody');
    const foot = document.getElementById('studyFoot');
    const items = meta.q && meta.q.length ? buildCourseItems(STUDY.day, meta, 6, 2, 3, 8) : [];
    STUDY.gItems = items;
    const table = meta.tb && meta.tb.length
      ? '<div class="gt-table">' + meta.tb.map((r) => '<div class="gt-row"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></div>').join('') + '</div>'
      : '';
    const ex = meta.ex && meta.ex.length
      ? '<div class="g-ex">' + meta.ex.map((e) => '<div class="g-ex-item"><div class="g-ex-en">' + esc(e[0]) + '</div><div class="g-ex-zh">' + esc(e[1]) + '</div></div>').join('') + '</div>'
      : '';
    body.innerHTML = stageRow(1) +
      (meta.goal ? '<p class="study-goal">本节目标：' + esc(meta.goal) + '</p>' : '') +
      '<div class="study-plan-row"><span>阶段 1 · 讲解与例句</span><span>约 4 分钟</span></div>' +
      '<ul class="g-points">' + (meta.p || []).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      table + ex +
      (meta.rd ? '<div class="g-read"><h4>阅读短文</h4><p>' + esc(meta.rd) + '</p></div>' : '') +
      (meta.w ? '<div class="g-task"><b>今日写作任务</b><p>' + esc(meta.w) + '</p></div>' : '');
    if (items.length) {
      const qs = courseQuizState(STUDY.day);
      if ((qs.seg || 0) >= 1) {
        const hasW = !!CS().writing[STUDY.day];
        if ((qs.pct || 0) >= 60) {
          foot.innerHTML = '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
            '<button class="btn btn-primary" style="flex:1" data-act="study-write">' + (hasW ? '继续修改写作（4 分钟）' : '进入写作（可选 · 4 分钟）') + '</button>' +
            '<button class="btn btn-soft" style="flex:1" data-act="study-quiz">再练一组</button></div>' +
            '<div style="margin-top:8px"><button class="btn btn-ghost btn-block" data-act="study-finish">跳过写作，完成本模块</button></div>';
        } else {
          foot.innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="study-quiz">正确率不足 60%，换一组再练</button>' +
            '<div style="margin-top:8px"><button class="btn btn-ghost btn-block" data-act="study-to-mistakes">先去错题本补错因</button></div>';
        }
      } else {
        foot.innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="study-quiz">开始核心练习（' + items.length + ' 题）</button>';
      }
    } else {
      foot.innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="study-finish">完成本模块</button>';
    }
    body.scrollTop = 0;
    clockStart(4 * 60, 'studyTimer', function () { toast('讲解建议 4 分钟到了，可以开始核心练习'); });
  }

  function renderStudyQuiz() {
    const meta = STUDY.meta;
    const qs = courseQuizState(STUDY.day);
    if ((qs.seg || 0) >= 1) { qs.seg = 0; qs.scores = []; qs.time = 0; qs.pct = null; }
    if (!STUDY.gItems || !STUDY.gItems.length) STUDY.gItems = buildCourseItems(STUDY.day, meta, 6, 2, 3, 8);
    const items = STUDY.gItems;
    STUDY.quizPrefix = 'sq';
    STUDY.quizItems = items;
    STUDY.quizLocked = false;
    const limit = items.length * TIME_LIMIT.mcq;
    /* 基础阶段（A1–A2）不强制限时，优先理解与正确率；B1 起才开启限时训练 */
    const basicStage = LEVELS.indexOf(S.level || 'A1') <= 1;
    const body = document.getElementById('studyBody');
    body.innerHTML = stageRow(2) +
      '<div class="study-plan-row"><span>核心练习</span><span>' + items.length + ' 题 · ' + (basicStage ? '不限时 · 基础阶段' : '限时 ' + fmtClock(limit)) + '</span></div>' +
      '<p class="pace-tip">' + (basicStage ? '基础阶段先保证理解与正确率，不强制限时。' : '按雅思节奏约 60 秒/题。') + '答错会自动进入错题本；正确率低于 60% 时建议先补错题，再继续下一天。</p>' +
      '<div class="quiz-form">' + items.map((it, i) => quizItemHtml(it, i, 'sq')).join('') + '</div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="study-quiz-submit">提交练习</button>';
    body.scrollTop = 0;
    STUDY.startedAt = Date.now();
    if (basicStage) clockStop();
    else clockStart(limit, 'studyTimer', function () { submitStudyQuiz(true); });
  }

  function submitStudyQuiz(auto) {
    if (STUDY.quizLocked) return;
    STUDY.quizLocked = true;
    clockStop();
    const items = STUDY.quizItems || [];
    const used = clockUsed(STUDY.startedAt);
    const ok = gradeQuiz('sq', items, { skill: 'grammar', topic: (STUDY.meta && STUDY.meta.t) || '综合语法', level: lessonLevel(STUDY.day), diff: lessonDiff(STUDY.day) });
    const qs = courseQuizState(STUDY.day);
    const pct = Math.round((ok / Math.max(1, items.length)) * 100);
    qs.scores = [ok];
    qs.time = (qs.time || 0) + used;
    qs.seg = 1;
    qs.pct = pct;
    if (pct >= 60) completePlanTask('course');
    save();
    const body = document.getElementById('studyBody');
    const mastered = pct >= 60;
    body.innerHTML = '<div class="done"><div class="done-ring" style="--p:' + pct + '%"><span>' + ok + '/' + items.length + '</span></div>' +
      '<h3>' + (pct >= 80 ? '掌握不错' : pct >= 60 ? '基本掌握，错题要补' : '正确率不足 60%，先补基础') + '</h3>' +
      '<p>' + (auto ? '时间到，已自动收卷。' : '') + '答对 ' + ok + ' / ' + items.length + '，用时 ' + fmtClock(used) + '。</p>' +
      '<p class="muted">' + (mastered
        ? '可以再花 4 分钟写几句，把今天的结构用出来；也可以直接完成本模块。'
        : '按第一个月规则不强行推进：先看解析、补错题，再点「换一组再练」把这个知识点做稳。') + '</p></div>';
    document.getElementById('studyFoot').innerHTML = mastered
      ? '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
        '<button class="btn btn-primary" style="flex:1" data-act="study-write">进入写作（可选 · 4 分钟）</button>' +
        '<button class="btn btn-soft" style="flex:1" data-act="study-extra">换一组再练</button></div>' +
        '<div style="display:flex;gap:10px;margin-top:8px">' +
        '<button class="btn btn-ghost" style="flex:1" data-act="study-to-mistakes">去错题本补错因</button>' +
        '<button class="btn btn-ghost" style="flex:1" data-act="study-finish">跳过写作，完成模块</button></div>'
      : '<button class="btn btn-primary btn-block btn-lg" data-act="study-quiz">换一组再练（' + items.length + ' 题）</button>' +
        '<div style="margin-top:8px"><button class="btn btn-ghost btn-block" data-act="study-to-mistakes">去错题本补错因</button></div>';
    body.scrollTop = 0;
  }

  function STUDYTOTAL() {
    return (STUDY.gItems && STUDY.gItems.length) || 8;
  }

  /* 阶段 3：写作输出，补足 30 分钟 */
  function renderGrammarWrite() {
    clockStop();
    const meta = STUDY.meta;
    const saved = CS().writing[STUDY.day] || '';
    const body = document.getElementById('studyBody');
    body.innerHTML = stageRow(3) +
      '<div class="study-plan-row"><span>阶段 3 · 写作输出（可选）</span><span>建议 4 分钟</span></div>' +
      '<div class="write-block"><h4>写作任务</h4><p class="muted">' + esc(meta.w || '用今天学的语法写 5 个句子。') + '</p>' +
      '<textarea id="writeBox" class="write-box" placeholder="用英文完成这个任务...">' + esc(saved) + '</textarea>' +
      '<p class="pace-tip" style="margin-top:8px">写 5–8 句即可，重点是把你刚学的结构用出来。写完点保存，系统会记录字数。</p></div>';
    document.getElementById('studyFoot').innerHTML =
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button class="btn btn-primary" style="flex:1" data-act="study-save-write">保存写作并完成</button>' +
      '<button class="btn btn-ghost" data-act="study-finish">跳过</button></div>';
    body.scrollTop = 0;
    clockStart(4 * 60, 'studyTimer', function () { toast('写作建议时间到，保存后完成本模块'); });
  }

  function saveGrammarWrite() {
    clockStop();
    const box = document.getElementById('writeBox');
    const text = box ? box.value : '';
    const c = CS();
    c.writing[STUDY.day] = text;
    if (!c.done[STUDY.day]) c.done[STUDY.day] = {};
    c.done[STUDY.day].g = true;
    save();
    const words = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
    const body = document.getElementById('studyBody');
    body.innerHTML = '<div class="done"><div class="write-done">✓</div><h3>写作已保存</h3>' +
      '<p>本次写了 <b>' + words + '</b> 个词。' + (words >= 20 ? '输出量不错，继续保持。' : '先求写对，再求写长，明天可以补到 40 词。') + '</p>' +
      '<p class="muted">本模块已完成。如果还有精力，可以再练一组选择题；今天就到这里也完全没问题。</p></div>';
    document.getElementById('studyFoot').innerHTML =
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button class="btn btn-soft" style="flex:1" data-act="study-extra">再练一组</button>' +
      '<button class="btn btn-primary" style="flex:1" data-act="close-study">完成并返回</button></div>';
    body.scrollTop = 0;
  }

  /* 继续刷：从已学课程和通用基础题里重新抽 12 题 */
  function extraGrammarPractice() {
    const day = STUDY.day;
    const all = [];
    const seen = {};
    const push = function (it) {
      const k = String(it[0]);
      if (!seen[k]) { seen[k] = 1; all.push(it); }
    };
    ((window.COURSE_DRILLS && window.COURSE_DRILLS['0']) || []).forEach(push);
    for (let d = 1; d <= day; d++) {
      const p = planOf(d);
      if (p.k !== 'l' || !p.ref) continue;
      const m = DAYS[String(p.ref)];
      const ds = (window.COURSE_DRILLS && window.COURSE_DRILLS[String(p.ref)]) || [];
      ((m && m.q) || []).concat(ds).forEach(push);
    }
    const items = pickFresh(all, 8);
    if (!items.length) { toast('暂无更多题目'); return; }
    items.forEach((it) => markAsked(qKey(it[0])));
    const qs = courseQuizState(STUDY.day);
    qs.seg = 0;
    qs.scores = [];
    qs.time = 0;
    qs.pct = null;
    save();
    STUDY.gItems = items;
    renderStudyQuiz();
  }

  /* 听力训练：从听力题库按当前等级抽题，听音频作答；题量不足时回退为课程句子精听 */
  let listenAudioMap = null;
  /* 旧错题可能没存录音：按题干从听力题库找回 */
  function listenAudioFor(q) {
    if (!listenAudioMap) {
      listenAudioMap = {};
      ((window.SKILL_BANK && window.SKILL_BANK.listening) || []).forEach((x) => {
        if (x && x.q && x.audio) listenAudioMap[String(x.q).trim()] = x.audio;
      });
    }
    return listenAudioMap[String(q || '').trim()] || '';
  }
  function listenItems(n) {
    const bank = (window.SKILL_BANK && window.SKILL_BANK.listening) || [];
    if (!bank.length) return [];
    const valid = bank.filter((x) => x && x.audio && x.opts && x.opts.length && LEVELS.indexOf(x.level) >= 0);
    /* 听力按「听力」这项能力的自适应档位取题，而不是整体等级 */
    const uli = LEVELS.indexOf(skillTargetLevel('listening'));
    /* 从当前档位开始向下取题，优先练符合自己水平的难度，不足再补低一级 */
    const pick = [];
    for (let li = uli; li >= 0 && pick.length < n; li--) {
      const group = pickFresh(valid.filter((x) => LEVELS.indexOf(x.level) === li), n);
      for (let i = 0; i < group.length && pick.length < n; i++) pick.push(group[i]);
    }
    /* 目标档不够时向上补一档，保证听力弱的人也能接触到稍难材料 */
    for (let li = uli + 1; li < LEVELS.length && pick.length < n; li++) {
      pickFresh(valid.filter((x) => LEVELS.indexOf(x.level) === li), n).forEach((x) => { if (pick.length < n) pick.push(x); });
    }
    const chosen = pick.length ? pick : shuffle(valid).slice(0, n);
    chosen.forEach((x) => markAsked(qKey(x.q)));
    return chosen.map((x) => [x.q, x.opts, x.ans, (x.why || '') + (x.level ? '（' + x.level + '）' : ''), x.audio]);
  }

  function renderListen() {
    const items = listenItems(2);
    if (!items.length) { renderListenRead(); return; }
    listenStop();
    STUDY.quizPrefix = 'ls';
    STUDY.quizItems = items;
    STUDY.quizLocked = false;
    STUDY.lTexts = items.map((it) => it[4] || '');
    STUDY.lZh = items.map(() => '');
    STUDY.lnReason = {};
    const body = document.getElementById('studyBody');
    body.innerHTML = '<p class="muted" style="line-height:1.8;margin-bottom:10px">先点「播放音频」听，再选出最符合的答案。原文默认隐藏，听完再点「查看原文」核对；没听懂的句子可以记进复习计划。</p>' +
      listenRateHtml() +
      '<div class="quiz-form">' + items.map((it, i) => quizItemHtml(it, i, 'ls') +
        '<div class="listen-extra">' + listenToolsHtml(i) +
        '<div class="listen-transcript" id="letext' + i + '" hidden>' + esc(it[4] || '（这句暂无原文）') + '</div>' +
        listenNoteHtml(i) + '</div>').join('') + '</div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="listen-submit">提交并完成本模块</button>';
    body.scrollTop = 0;
    setTimeout(() => { if (STUDY.open && items[0] && items[0][4]) playListen(items[0][4], 0, false); }, 300);
  }

  function submitListen() {
    if (STUDY.quizLocked) return;
    STUDY.quizLocked = true;
    clockStop();
    const items = STUDY.quizItems || [];
    const ok = gradeQuiz('ls', items, { skill: 'listening', topic: '听力理解', level: S.level || 'B1', diff: 2 });
    const body = document.getElementById('studyBody');
    const banner = document.createElement('div');
    banner.className = 'quiz-donebar';
    banner.innerHTML = '<b>听力练习完成</b><span>答对 ' + ok + ' / ' + items.length + '</span>';
    body.insertBefore(banner, body.firstChild);
    toast('听力练习：答对 ' + ok + ' / ' + items.length);
    document.getElementById('studyFoot').innerHTML =
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button class="btn btn-soft" style="flex:1" data-act="listen-again">换一组再练</button>' +
      '<button class="btn btn-primary" style="flex:1" data-act="study-to-mistakes">去错题本补错因</button></div>' +
      '<div style="margin-top:8px"><button class="btn btn-ghost btn-block" data-act="study-finish">完成本模块</button></div>';
  }

  /* 题库不可用时的兜底：课程句子精听 */
  function renderListenRead() {
    const meta = STUDY.meta;
    const ls = (meta && meta.ls) || [];
    if (!ls.length) {
      document.getElementById('studyBody').innerHTML = '<div class="empty"><h4>暂无听力材料</h4><p>完成前面的课程模块后，再回来做精听。</p></div>';
      document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="study-finish">完成本模块</button>';
      return;
    }
    listenStop();
    STUDY.lTexts = ls.map((s) => s[0] || '');
    STUDY.lZh = ls.map((s) => s[1] || '');
    STUDY.lnReason = {};
    const body = document.getElementById('studyBody');
    body.innerHTML = '<p class="muted" style="line-height:1.8;margin-bottom:6px">先听英文并尝试复述，原文默认隐藏，听完再点「查看原文」核对。建议每句跟读 2 遍，注意重音与连读。</p>' +
      '<p class="muted" style="line-height:1.8;margin-bottom:10px">如果没有声音，请到「设置」点「测试发音」，系统会自动切换到在线发音。</p>' +
      listenRateHtml() +
      '<div class="listen-list">' + ls.map((s, i) =>
        '<div class="listen-item">' +
        '<button class="btn btn-soft btn-sm" data-act="listen-play" data-i="' + i + '">播放</button>' +
        '<div class="listen-text"><div class="listen-en" id="letext' + i + '" hidden>' + esc(s[0]) + '</div>' +
        '<div class="listen-zh" id="lzh' + i + '" hidden>' + esc(s[1]) + '</div></div></div>' +
        '<div class="listen-extra">' + listenToolsHtml(i, !!s[1]) + listenNoteHtml(i) + '</div>').join('') + '</div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="study-finish">完成本模块</button>';
    body.scrollTop = 0;
  }

  /* 记录没听懂的句子、原因与生词，纳入复习计划 */
  function saveListenNote(i) {
    const en = (STUDY.lTexts || [])[i] || '';
    const zh = (STUDY.lZh || [])[i] || '';
    if (!en) { toast('这句还没有原文，无法记录'); return; }
    const reason = (STUDY.lnReason || {})[i] || '未标注原因';
    const inp = document.getElementById('lewords' + i);
    const raw = inp ? inp.value : '';
    const words = String(raw).split(/[,，;；\s]+/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
    if (!S.listenNotes) S.listenNotes = {};
    const key = 'ln:' + qKey(en);
    const prev = S.listenNotes[key];
    const now = Date.now();
    S.listenNotes[key] = Object.assign({}, prev || {}, {
      key: key, en: en, zh: zh, reason: reason, words: words,
      day: STUDY.day || 0, wrong: ((prev && prev.wrong) || 0) + 1,
      createdAt: (prev && prev.createdAt) || now, last: now, due: now, box: 0
    });
    /* 生词加入词汇复习队列；词库里没有的词仍保留在听力记录里 */
    words.forEach((w) => {
      const id = String(w).toLowerCase().replace(/[^a-z'-]/g, '');
      if (!id) return;
      const rec = S.words[id] || (S.words[id] = { seen: 0 });
      rec.seen = Math.max(1, rec.seen || 0);
      rec.due = now;
      if (!rec.first) rec.first = now;
      rec.last = now;
      if (rec.box == null) rec.box = 0;
    });
    save();
    const msg = document.getElementById('lenote-msg' + i);
    if (msg) msg.textContent = '已加入复习计划' + (words.length ? '（' + words.length + ' 个生词）' : '');
    if (inp) inp.value = '';
  }

  /* ---------- 听写模式：从「听不懂单词」到「听懂完整句子」 ---------- */
  function openDictation() {
    const items = listenItems(3);
    if (!items.length) { toast('听力题库不足，先去完成听力测评'); return; }
    trackStart();
    STUDY.open = true;
    STUDY.day = 0;
    STUDY.block = 'dict';
    STUDY.dictItems = items;
    STUDY.dictOk = {};
    document.getElementById('studyTag').textContent = 'DICTATION · 听写';
    document.getElementById('studyTitle').textContent = '逐句听写 · ' + items.length + ' 句';
    document.getElementById('studyMask').hidden = false;
    document.body.style.overflow = 'hidden';
    renderDictation();
  }
  function dictNorm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function renderDictation() {
    const items = STUDY.dictItems || [];
    const body = document.getElementById('studyBody');
    body.innerHTML = '<p class="study-goal">听一句、写一句。先按 1.0× 听一遍，再降到 0.6×/0.8× 逐词确认；写不出来就点「查看原文」并记进听力生词。</p>' +
      listenRateHtml() +
      '<div class="quiz-form">' + items.map((it, i) =>
        '<div class="q-item"><div class="q-item-title">' + (i + 1) + '. 听写这一句</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">' +
          '<button class="btn btn-soft btn-sm" data-act="dict-play" data-i="' + i + '">播放</button>' +
          '<button class="btn btn-ghost btn-sm" data-act="dict-loop" data-i="' + i + '">单句循环</button>' +
          '<button class="btn btn-ghost btn-sm" data-act="dict-reveal" data-i="' + i + '">查看原文</button>' +
        '</div>' +
        '<div class="listen-transcript" id="dictText' + i + '" hidden>' + esc(it[4] || '（暂无原文）') + '</div>' +
        '<input class="ln-words" id="dictIn' + i + '" placeholder="把你听到的句子写在这里" />' +
        '<div style="margin-top:8px"><button class="btn btn-primary btn-sm" data-act="dict-check" data-i="' + i + '">检查</button>' +
        '<span class="hint" id="dictRes' + i + '" style="margin-left:8px"></span></div></div>').join('') + '</div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="dict-submit">完成听写</button>';
    body.scrollTop = 0;
  }
  function checkDictation(i) {
    const it = (STUDY.dictItems || [])[i];
    if (!it) return;
    const inp = document.getElementById('dictIn' + i);
    const val = inp ? inp.value : '';
    if (!String(val).trim()) { toast('先写下你听到的内容'); return; }
    const ok = dictNorm(val) === dictNorm(it[4]);
    if (!STUDY.dictOk) STUDY.dictOk = {};
    STUDY.dictOk[i] = ok;
    recordPractice('listening', '听写', ok);
    save();
    const res = document.getElementById('dictRes' + i);
    if (res) res.textContent = ok ? '完全正确' : '有出入，点「查看原文」对照，并把没听出的词记下来';
    const el = document.getElementById('dictText' + i);
    if (el && !ok) el.hidden = false;
  }
  function submitDictation() {
    const items = STUDY.dictItems || [];
    let ok = 0;
    items.forEach((it, i) => { if (STUDY.dictOk && STUDY.dictOk[i]) ok++; });
    const pct = Math.round((ok / Math.max(1, items.length)) * 100);
    const body = document.getElementById('studyBody');
    body.innerHTML = '<div class="done"><div class="done-ring" style="--p:' + pct + '%"><span>' + ok + '/' + items.length + '</span></div>' +
      '<h3>' + (pct >= 80 ? '听写达标，可以尝试提速' : '继续按 0.8× 逐句精听') + '</h3>' +
      '<p>听写结果已计入「听力」日常表现。系统会按最近正确率调整听力目标档位。</p>' +
      '<div class="done-actions"><button class="btn btn-primary" data-act="dict-open">换一组</button>' +
      '<button class="btn btn-soft" data-act="close-study">完成</button></div></div>';
    document.getElementById('studyFoot').innerHTML = '';
    body.scrollTop = 0;
  }

  function renderPractice() {
    const meta = STUDY.meta;
    const quiz = buildCourseItems(STUDY.day, meta, 2, 1, 1);
    STUDY.quizPrefix = 'pq';
    STUDY.quizItems = quiz;
    STUDY.quizLocked = false;
    const saved = CS().writing[STUDY.day] || '';
    const limit = quiz.length * TIME_LIMIT.mcq + 4 * 60;
    document.getElementById('studyBody').innerHTML = stageRow(2) +
      '<div class="study-plan-row"><span>练习 · 选择题 + 写作</span><span>' + quiz.length + ' 题 + 写作 · 限时 ' + fmtClock(limit) + '</span></div>' +
      '<div class="quiz-form">' + quiz.map((it, i) => quizItemHtml(it, i, 'pq')).join('') + '</div>' +
      '<div class="write-block"><h4>写作任务（建议 4 分钟）</h4><p class="muted">' + esc(meta.w || '') + '</p>' +
      '<textarea id="writeBox" class="write-box" placeholder="用英文完成这个任务...">' + esc(saved) + '</textarea></div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="practice-submit">提交</button>';
    document.getElementById('studyBody').scrollTop = 0;
    STUDY.startedAt = Date.now();
    clockStart(limit, 'studyTimer', function () { submitPractice(true); });
  }

  function submitPractice(auto) {
    if (STUDY.quizLocked) return;
    STUDY.quizLocked = true;
    clockStop();
    const used = clockUsed(STUDY.startedAt);
    const ok = gradeQuiz('pq', STUDY.quizItems, { skill: 'grammar', topic: (STUDY.meta && STUDY.meta.t) || '综合语法', level: lessonLevel(STUDY.day), diff: lessonDiff(STUDY.day) });
    const box = document.getElementById('writeBox');
    const c = CS();
    c.writing[STUDY.day] = box ? box.value : '';
    if (!c.done[STUDY.day]) c.done[STUDY.day] = {};
    c.done[STUDY.day].p = true;
    save();
    completePlanTask('course');
    const body = document.getElementById('studyBody');
    const banner = document.createElement('div');
    banner.className = 'quiz-donebar';
    banner.innerHTML = '<b>' + (auto ? '时间到，已自动提交' : '练习已保存') + '</b>' +
      '<span>选择题答对 ' + ok + ' / ' + STUDY.quizItems.length + ' · 用时 ' + fmtClock(used) + '</span>';
    body.insertBefore(banner, body.firstChild);
    toast('练习已保存：选择题答对 ' + ok + ' / ' + STUDY.quizItems.length);
    document.getElementById('studyFoot').innerHTML =
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button class="btn btn-soft" style="flex:1" data-act="practice-again">换一组再练</button>' +
      '<button class="btn btn-primary" style="flex:1" data-act="study-to-mistakes">去错题本补错因</button></div>' +
      '<div style="margin-top:8px"><button class="btn btn-ghost btn-block" data-act="study-finish">完成本模块</button></div>';
  }

  /* ---------- 月末测试 ---------- */
  function openMonthTest() {
    if (!MONTH_TEST) { toast('测试题库未加载'); return; }
    trackStart();
    STUDY.open = true;
    STUDY.day = 29;
    STUDY.block = 'test';
    STUDY.meta = { t: '月末综合测试' };
    document.getElementById('studyTag').textContent = 'MONTH TEST · 100 分';
    document.getElementById('studyTitle').textContent = '月末综合测试';
    document.getElementById('studyMask').hidden = false;
    document.body.style.overflow = 'hidden';
    renderMonthTest();
  }

  function renderMonthTest() {
    const T = MONTH_TEST;
    STUDY.quizLocked = false;
    const body = document.getElementById('studyBody');
    body.innerHTML =
      '<div class="test-pace"><b>限时 60 分钟</b>（参考雅思：选择题约 45–60 秒/题，翻译约 90 秒/题，写作 20 分钟）。时间到自动交卷。</div>' +
      '<div class="test-sec"><h4>一、语法选择（20 题 × 2 分 · 约 15 分钟）</h4>' + T.mcq.map((it, i) => quizItemHtml(it, i, 't1')).join('') + '</div>' +
      '<div class="test-sec"><h4>二、中译英（5 题 × 2 分 · 约 8 分钟）</h4>' + T.tr.map((it, i) =>
        '<div class="tr-item"><div class="tr-zh">' + (i + 1) + '. ' + esc(it[0]) + '</div><input class="tr-input" id="tr' + i + '" placeholder="输入英文翻译" /></div>').join('') + '</div>' +
      '<div class="test-sec"><h4>三、阅读理解（5 题 × 4 分 · 约 8 分钟）</h4><p class="read-passage">' + esc(T.read.p) + '</p>' + T.read.q.map((it, i) => quizItemHtml(it, i, 't3')).join('') + '</div>' +
      '<div class="test-sec"><h4>四、听力（5 题 × 4 分 · 约 5 分钟）</h4>' + T.listen.ls.map((s, i) =>
        '<div class="listen-item"><button class="btn btn-soft btn-sm" data-act="play-t" data-i="' + i + '">播放</button>' +
        '<div class="listen-text"><div class="listen-en">' + esc(s[0]) + '</div><div class="listen-zh" id="thz' + i + '" hidden>' + esc(s[1]) + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-act="reveal-t" data-i="' + i + '">中文</button></div>').join('') +
        T.listen.q.map((it, i) => quizItemHtml(it, i, 't4')).join('') + '</div>' +
      '<div class="test-sec"><h4>五、写作（5 个要点 × 2 分 · 建议 15 分钟）</h4><p>' + esc(T.write.prompt) + '</p>' +
      '<textarea id="testWrite" class="write-box" placeholder="请写 5–8 个英文句子（约 50 词）..."></textarea>' +
      '<div class="checks">' + T.write.checks.map((c, i) =>
        '<label class="check"><input type="checkbox" id="wc' + i + '" /><span>' + esc(c) + '</span></label>').join('') + '</div>' +
      '<p class="muted" style="margin-top:8px">提交前请勾选已完成的写作要点，每项 2 分。</p></div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="month-submit">提交试卷</button>';
    body.scrollTop = 0;
    STUDY.startedAt = Date.now();
    clockStart(60 * 60, 'studyTimer', function () { submitMonthTest(true); });
  }

  function countQuiz(prefix, items) {
    let ok = 0;
    items.forEach((it, i) => {
      const sel = document.querySelector('input[name="' + prefix + 'q' + i + '"]:checked');
      if (sel && Number(sel.value) === it[2]) ok++;
    });
    return ok;
  }

  function submitMonthTest(auto) {
    if (STUDY.quizLocked) return;
    STUDY.quizLocked = true;
    clockStop();
    const used = clockUsed(STUDY.startedAt);
    const T = MONTH_TEST;
    const mcqOk = countQuiz('t1', T.mcq);
    let trOk = 0;
    const trAnswers = [];
    T.tr.forEach((it, i) => {
      const inp = document.getElementById('tr' + i);
      const val = (inp && inp.value ? inp.value : '').toLowerCase();
      const good = it[2].every((k) => val.indexOf(String(k).toLowerCase()) !== -1);
      if (good) trOk++;
      else recordTransMistake(it);
      if (inp) inp.className = 'tr-input ' + (good ? 'ok' : 'no');
      trAnswers.push({ q: it[0], ref: it[1], user: inp ? inp.value : '' });
    });
    /* 保存翻译与写作原文，交卷后仍可供 AI 审查 */
    const writeBox = document.getElementById('testWrite');
    STUDY.examTr = trAnswers;
    STUDY.examWrite = writeBox ? writeBox.value : '';
    const readOk = countQuiz('t3', T.read.q);
    const listenOk = countQuiz('t4', T.listen.q);
    const collect = function (prefix, items, skill, topic, audioOf) {
      items.forEach((it, i) => {
        const sel = document.querySelector('input[name="' + prefix + 'q' + i + '"]:checked');
        if (!sel || Number(sel.value) !== it[2]) {
          recordGrammarMistake(it, { skill: skill, topic: topic, level: 'A2', diff: 2, audio: audioOf ? audioOf(it, i) : null });
        }
      });
    };
    /* 阅读、听力错题按各自技能归类，不再混进语法错题 */
    collect('t1', T.mcq, 'grammar', '综合语法');
    collect('t3', T.read.q, 'reading', '阅读理解');
    collect('t4', T.listen.q, 'listening', '听力理解', function (it) {
      const mm = String(it[3] || '').match(/听到：(.+)/);
      return mm ? mm[1].replace(/[。.]$/, '').trim() : null;
    });
    let checks = 0;
    T.write.checks.forEach((c, i) => { const el = document.getElementById('wc' + i); if (el && el.checked) checks++; });

    const parts = { mcq: mcqOk * 2, tr: trOk * 2, read: readOk * 4, listen: listenOk * 4, write: checks * 2 };
    const score = parts.mcq + parts.tr + parts.read + parts.listen + parts.write;
    const c = CS();
    c.test = { score: score, date: Date.now(), parts: parts };
    c.done[29] = { g: true, v: true, l: true, p: true };
    recordGateQuizPct(29, score);
    /* 月度测试替代当周普通周测，避免重复考试 */
    const weekQuiz = clamp(courseWeekNo() * 7 - 1, 1, 30);
    if (planOf(weekQuiz).k === 'q') { c.done[weekQuiz] = { qz: true }; recordGateQuizPct(weekQuiz, score); }
    /* 月末动态评估：决定下个月保持、补基础还是提升难度 */
    const lessonNodes = [];
    for (let d = 1; d <= 30; d++) if (planOf(d).k === 'l') lessonNodes.push(d);
    const doneLessons = lessonNodes.filter(dayComplete).length;
    const weak = weakTopics(3).map((w) => w.topic);
    const advice = (score < 60 || doneLessons < 15)
      ? '基础未稳：下个月先补本月薄弱点，不进入新难度'
      : (score >= 85 && doneLessons >= 19)
        ? '掌握良好：下个月可进入下一阶段难度'
        : '基本达标：下个月保持当前难度，先补薄弱点';
    S.plan24 = S.plan24 || {};
    S.plan24.monthly = S.plan24.monthly || {};
    S.plan24.monthly[monthKey()] = {
      score: score, lessonsDone: doneLessons, totalLessons: lessonNodes.length,
      minutes: monthMinutes(), weak: weak, advice: advice, date: todayStr()
    };
    save();
    /* 月末测试结果同步写入能力档案，形成月度快照 */
    const gPct = Math.round((mcqOk / Math.max(1, T.mcq.length)) * 100);
    const rPct = Math.round((readOk / Math.max(1, T.read.q.length)) * 100);
    const lPct = Math.round((listenOk / Math.max(1, T.listen.q.length)) * 100);
    const wPct = Math.round((checks / Math.max(1, T.write.checks.length)) * 100);
    recordSkill('grammar', { score: gPct, level: levelFromPercent(gPct), correct: mcqOk, total: T.mcq.length, topics: { '综合语法': { right: mcqOk, total: T.mcq.length } } });
    recordSkill('reading', { score: rPct, level: levelFromPercent(rPct), correct: readOk, total: T.read.q.length, topics: { '阅读理解': { right: readOk, total: T.read.q.length } } });
    recordSkill('listening', { score: lPct, level: levelFromPercent(lPct), correct: listenOk, total: T.listen.q.length, topics: { '听力理解': { right: listenOk, total: T.listen.q.length } } });
    recordSkill('writing', { score: wPct, level: levelFromPercent(wPct), correct: checks, total: T.write.checks.length, topics: { '写作要点': { right: checks, total: T.write.checks.length } } });
    completePlanTask('course');
    updateShell();

    document.getElementById('studyBody').innerHTML =
      '<div class="test-result">' +
      '<div class="done-ring" style="--p:' + score + '%"><span>' + score + '</span></div>' +
      '<h3>' + (score >= 80 ? '基础掌握良好' : score >= 60 ? '基础已经建立' : '还需要再巩固') + '</h3>' +
      '<div class="score-grid">' +
      '<div><b>' + parts.mcq + '/40</b><span>语法</span></div>' +
      '<div><b>' + parts.tr + '/20</b><span>中译英</span></div>' +
      '<div><b>' + parts.read + '/20</b><span>阅读</span></div>' +
      '<div><b>' + parts.listen + '/20</b><span>听力</span></div>' +
      '<div><b>' + parts.write + '/10</b><span>写作</span></div>' +
      '</div>' +
      '<p class="advice">' + esc(testAdvice(score)) + '</p>' +
      '<p class="muted" style="margin-top:12px">' + (auto ? '时间到，已自动交卷。' : '') + '本次用时 ' + fmtClock(used) + ' / 限时 60:00。答错的题已自动收进错题本，接下来会按记忆曲线安排强化。</p>' +
      '<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-soft" data-act="week-to-mistakes">去错题本强化</button>' +
      (aiConfigured() ? '<button class="btn btn-soft" data-act="exam-ai-review">AI 审查翻译与写作</button>' : '') +
      '</div><div id="examAiFb" class="write-feedback"></div></div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="close-study">返回课程</button>';
    document.getElementById('studyBody').scrollTop = 0;
  }


  /* 月末测试交卷后：AI 审查全部中译英与写作 */
  async function aiReviewExam(btn) {
    if (!aiConfigured()) { toast('请先在设置里配置 AI 接口'); return; }
    const tr = STUDY.examTr || [];
    const write = STUDY.examWrite || '';
    if (!tr.length && !write) { toast('没有可审查的翻译或写作'); return; }
    const fb = document.getElementById('examAiFb');
    if (btn) { btn.disabled = true; btn.textContent = '审查中…'; }
    if (fb) fb.innerHTML = '<div class="wf-card">AI 正在审查…</div>';
    const list = tr.map((x, i) => (i + 1) + ') 中文：' + x.q + '\n学生翻译：' + (x.user || '（空）') + '\n参考答案：' + x.ref).join('\n\n');
    try {
      const out = await aiChat([
        { role: 'system', content: '你是严格的英语老师。审查学生的中译英和写作：逐条指出语法、时态、搭配、用词错误，给出修改和中文原因；最后给写作总体评价和 3 条改进建议。总字数不超过 600 字，不要 Markdown 表格。' },
        { role: 'user', content: '【中译英】\n' + (list || '（无）') + '\n\n【写作】\n' + (write || '（空）') }
      ]);
      if (fb) fb.innerHTML = '<div class="wf-card"><b>AI 审查</b><p>' + esc(out).replace(/\n/g, '<br>') + '</p></div>';
    } catch (e) {
      if (fb) fb.innerHTML = '<div class="wf-card"><b>审查失败</b><p>' + esc(aiErrText(e)) + '</p></div>';
    }
    if (btn) { btn.disabled = false; btn.textContent = 'AI 审查翻译与写作'; }
  }

  /* ================= 三级学习审核：每日 / 每周 / 阶段 ================= */
  /* 学习进度不由日历决定，而由真实掌握程度决定：
     每日审核：四个每日模块 + 有效学习时长（45 / 忙碌 30 分钟）；周六周测 ≥80%
     每周审核：每日完成率 25% + 周测 40% + 错题复习 20% + 综合应用 15%，且全部条件达标
     阶段审核：阶段内每周审核通过 + 综合测验 ≥80% + 六项能力达到阶段要求 */
  const GATE_PASS = 80; /* 周测 / 阶段测试通过线：80%；95% 为优秀掌握 */
  const WEEK_WEIGHTS = { daily: 25, quiz: 40, mistake: 20, app: 15 };
  const STAGE_RANGES = { 1: [1, 14], 2: [15, 28] };
  const STAGE_REQ = {
    1: { name: '阶段一 · 基础语法巩固', score: 60, week: [1, 2] },
    2: { name: '阶段二 · 时态与结构进阶', score: 70, week: [3, 4] }
  };
  const GATE = { on: false, scope: null, idx: 0, items: [], locked: false, startedAt: 0 };

  function gateState() {
    if (!S.gate || typeof S.gate !== 'object') S.gate = { ver: 1, days: {}, weeks: {}, stages: {} };
    const g = S.gate;
    g.days = g.days || {}; g.weeks = g.weeks || {}; g.stages = g.stages || {};
    /* 老数据迁移：更新前已完成的课程日视为已通过，避免升级后进度被锁死 */
    if (!g.migrated) {
      for (let d = 1; d <= 30; d++) {
        if (!g.days[String(d)] && dayComplete(d)) {
          g.days[String(d)] = {
            date: 'legacy', legacy: true, passed: true, tasksOk: true, blocksOk: true,
            reviewOk: true, quizPct: null, quizOk: true, attempts: 0, at: Date.now()
          };
        }
      }
      g.migrated = true;
      save();
    }
    return g;
  }
  function gateDayRec(d) { return gateState().days[String(d)] || null; }
  function gateDayPassed(d) { const r = gateDayRec(d); return !!(r && r.passed); }
  function gateWeekRec(w) { return gateState().weeks[String(w)] || null; }
  function gateWeekPassed(w) { const r = gateWeekRec(w); return !!(r && r.passed); }
  function gateStageRec(s) { return gateState().stages[String(s)] || null; }
  function gateStagePassed(s) { const r = gateStageRec(s); return !!(r && r.passed); }
  function currentStage() { return weekOf(currentDay()) <= 2 ? 1 : 2; }
  function stageWeeks(s) { return s === 1 ? [1, 2] : [3, 4]; }
  function weekStudyDays(w) {
    const out = [];
    for (let d = (w - 1) * 7 + 1; d <= w * 7; d++) if (planOf(d).k !== 'r') out.push(d);
    return out;
  }
  /* 知识点掌握率：只看各知识点历史正确率，不等于“点过完成” */
  function knowledgeMastery() {
    let right = 0; let total = 0;
    SKILLS.forEach((sk) => {
      const p = S.profile && S.profile[sk.id];
      if (!p || !p.topics) return;
      Object.keys(p.topics).forEach((t) => { right += p.topics[t].right || 0; total += p.topics[t].total || 0; });
    });
    return total ? Math.round((right / total) * 100) : 0;
  }
  function gatePlanTaskStat() {
    const ps = planStats();
    return { total: ps.all, done: ps.finished };
  }
  function recordGateQuizPct(d, pct) {
    if (!d) return;
    const g = gateState();
    const rec = g.days[String(d)] || { attempts: 0 };
    rec.quizPct = pct;
    rec.quizOk = pct >= GATE_PASS;
    rec.quizAt = Date.now();
    g.days[String(d)] = rec;
    save();
  }
  /* 每日审核的实时状态 */
  function dayAudit(d) {
    const rec = gateDayRec(d) || {};
    const isCur = d === currentDay();
    const rest = planOf(d).k === 'r';
    /* 达标只看核心任务（4 个每日模块 / 周测），到期复习与薄弱专项为可选加强 */
    const coreTasks = isCur ? (ensureTodayPlan().tasks || []).filter(planTaskIsCore) : [];
    const coreDone = coreTasks.filter(planTaskResolved).length;
    const ps = isCur
      ? { total: coreTasks.length, done: coreDone }
      : { total: rec.tasksTotal || 0, done: rec.tasksDone || 0 };
    const tasksOk = isCur ? (coreTasks.length > 0 && coreDone === coreTasks.length) : rec.tasksOk !== false;
    const blocksOk = dayComplete(d);
    const quizPct = rec.quizPct != null ? rec.quizPct : null;
    /* 只有周六周测日需要看测验正确率；普通学习日不再强制每日测验 */
    const quizOk = planOf(d).k !== 'q' ? true : (quizPct != null && quizPct >= GATE_PASS);
    const due = mistakeDue().length;
    /* 到期错题任务若被主动跳过，视为已完成该项复习要求，不阻塞当日达标 */
    const mkSkipped = isCur && (ensureTodayPlan().tasks || []).some((t) => t.type === 'mk' && t.skipped);
    const reviewOk = isCur ? (due === 0 || mkSkipped) : rec.reviewOk !== false;
    /* 忙碌模式只算保底学习，记录时长但不解锁下一天 */
    const busyNow = isCur ? !!ensureTodayPlan().busy : !!rec.busy;
    const reqMin = busyNow ? BUSY_MIN : DAILY_MIN_REQUIRED;
    /* 每日有效学习时长门槛：普通 45 分钟 / 忙碌 30 分钟；休息日免测；
       历史已通过但未记录时长的旧数据默认达标，避免锁死进度 */
    const timeMin = isCur ? todayMinutes() : (rec.timeMin != null ? rec.timeMin : null);
    const timeOk = rest
      ? true
      : isCur
        ? timeMin >= reqMin
        : (rec.timeOk != null ? rec.timeOk : !!rec.passed);
    return {
      d: d, rest: rest, tasksTotal: ps.total, tasksDone: ps.done, tasksOk: tasksOk,
      blocksOk: blocksOk, quizPct: quizPct, quizOk: quizOk, due: due, reviewOk: reviewOk,
      timeMin: timeMin, timeOk: timeOk, reqMin: reqMin, busy: busyNow,
      /* 课程进度与学习时长分开：达标只看必学任务，时长如实记录 */
      passed: !busyNow && blocksOk && tasksOk && quizOk
    };
  }
  /* 提交每日审核：未通过则生成补习任务，通过后解锁下一天 */
  function submitDayAudit() {
    const d = currentDay();
    const a = dayAudit(d);
    const g = gateState();
    const old = g.days[String(d)] || { attempts: 0 };
    g.days[String(d)] = {
      date: todayStr(), legacy: false, passed: a.passed,
      tasksTotal: a.tasksTotal, tasksDone: a.tasksDone, tasksOk: a.tasksOk,
      blocksOk: a.blocksOk, quizPct: a.quizPct, quizOk: a.quizOk, reviewOk: a.reviewOk,
      timeMin: todayMinutes(), timeOk: a.timeOk, busy: a.busy,
      mkDue: a.rest ? 0 : a.due, mkDone: a.rest || a.reviewOk ? 0 : 0,
      attempts: (old.attempts || 0) + 1, at: Date.now()
    };
    let added = 0;
    if (a.passed) {
      /* 解锁下一天：清空今日计划，避免把已完成的旧任务状态带到新一天 */
      S.plan = null;
      S.planDirty = false;
    } else {
      const wrong = [];
      if (!a.reviewOk) {
        mistakeDue().slice(0, 3).forEach((m) => wrong.push({ topic: m.topic, skill: m.skill || 'grammar', level: m.level }));
      }
      weakTopics(3).forEach((x) => wrong.push({ topic: x.topic, skill: x.skill, level: x.level, wrong: 3 }));
      added = ensureGateFocus(wrong);
    }
    save();
    updateShell();
    if (currentView === 'gate') renderGate();
    else if (currentView === 'course') renderCourse();
    else if (currentView === 'dashboard') renderDashboard();
    toast(a.passed
      ? '今日审核通过，第 ' + Math.min(30, d + 1) + ' 天已解锁'
      : '今日审核未通过' + (added ? '，已生成 ' + added + ' 个薄弱点补习任务' : '，请完成剩余任务并重新测验'));
  }
  function gateWeakFromItems(items) {    const map = {};
    items.forEach((it) => {
      if (!it.topic || it.skill === 'vocab') return;
      const k = (it.skill || 'grammar') + ':' + it.topic;
      if (!map[k]) map[k] = { topic: it.topic, skill: it.skill || 'grammar', level: it.level, wrong: 0 };
      map[k].wrong++;
    });
    return Object.keys(map).map((k) => map[k]).sort((a, b) => b.wrong - a.wrong);
  }
  /* 审核不通过时，自动生成薄弱知识点补习任务 */
  function ensureGateFocus(list) {
    if (!S.focus) S.focus = {};
    let n = 0;
    (list || []).forEach((x) => {
      if (!x || !x.topic || x.skill === 'vocab') return;
      if (grammarIndex().filter((y) => y.topic === x.topic).length < 3) return;
      const key = (x.skill || 'grammar') + ':' + x.topic;
      if (S.focus[key] && !S.focus[key].done) return;
      S.focus[key] = {
        skill: x.skill || 'grammar', topic: x.topic, level: x.level || S.level || 'A2',
        wrong: x.wrong || 3, createdAt: Date.now(), done: false, fromGate: true
      };
      n++;
    });
    if (n) { S.planDirty = true; save(); }
    return n;
  }

  /* ---------- 审核题目：选择 / 填空 / 翻译 / 改错，全部使用变式 ---------- */
  function gateRangeDays(scope, idx) {
    if (scope === 'day') return [idx || currentDay()];
    if (scope === 'week') {
      const out = [];
      for (let d = (idx - 1) * 7 + 1; d <= idx * 7; d++) out.push(d);
      return out;
    }
    const r = STAGE_RANGES[idx] || STAGE_RANGES[1];
    const out = [];
    for (let d = r[0]; d <= r[1]; d++) out.push(d);
    return out;
  }
  function gateLessons(scope, idx) {
    const out = []; const seen = {};
    gateRangeDays(scope, idx).forEach((d) => {
      const p = planOf(d);
      if (p.k === 'r' || p.k === 't') return;
      /* 周测验日没有自己的课文，用本周 5 天新课的知识点组卷 */
      if (p.k === 'q' && p.refs) {
        p.refs.forEach((ref) => {
          const mm = DAYS[String(ref)];
          if (!mm || !mm.t || seen[mm.t]) return;
          seen[mm.t] = 1;
          out.push({ day: d, m: mm });
        });
        return;
      }
      const m = DAYS[String(p.ref || d)];
      if (!m || !m.t || seen[m.t]) return;
      seen[m.t] = 1;
      out.push({ day: d, m: m });
    });
    return out;
  }
  function gateTake(arr, n, keyFn) {
    if (!n || n <= 0 || !arr || !arr.length) return [];
    const fresh = shuffle(arr.filter((x) => isFresh(keyFn(x))));
    const stale = shuffle(arr.filter((x) => !isFresh(keyFn(x))));
    const out = fresh.slice(0, n);
    if (out.length < n) out.push.apply(out, stale.slice(0, n - out.length));
    out.forEach((x) => markAsked(keyFn(x)));
    return out;
  }
  function gateTransTokens(en) {
    return String(en || '').toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter((t) => t.length > 1);
  }
  function gateTransOk(input, answer) {
    const a = gateTransTokens(answer);
    const u = gateTransTokens(input);
    if (!a.length || !u.length) return false;
    let hit = 0;
    a.forEach((t) => { if (u.indexOf(t) !== -1) hit++; });
    return hit / a.length >= 0.8;
  }
  function buildGateItems(scope, idx) {
    const total = scope === 'day' ? 10 : 20;
    const lessons = gateLessons(scope, idx);
    const topics = {};
    lessons.forEach((l) => { topics[l.m.t] = 1; });
    const maxLi = Math.min(5, userLi() + 1);
    const items = [];
    const push = function (it) { if (it && it.q) items.push(it); };

    /* 1. 选择题：优先当天/当周/当阶段的知识点，不足时用同等级变式补齐 */
    const mcqN = scope === 'day' ? 4 : 8;
    const themed = grammarIndex().filter((x) => topics[x.topic] && LEVELS.indexOf(x.level) <= maxLi);
    const levelPool = grammarIndex().filter((x) => !topics[x.topic] && LEVELS.indexOf(x.level) <= maxLi);
    const pickG = gateTake(themed, Math.min(mcqN, themed.length), (x) => 'gq:' + qKey(x.q[0]));
    if (pickG.length < mcqN) {
      pickG.push.apply(pickG, gateTake(levelPool, mcqN - pickG.length, (x) => 'gq:' + qKey(x.q[0])));
    }
    pickG.forEach((x) => push({
      kind: 'mcq', variant: '选择', topic: x.topic, skill: x.skill, level: x.level, diff: x.diff,
      q: x.q[0], opts: x.q[1].slice(), ans: x.q[2], why: x.q[3]
    }));

    /* 2. 改错题：确认是理解而不是记住答案 */
    const fixN = scope === 'day' ? 1 : 2;
    gateTake(grammarIndex().filter((x) => x.topic === '改错'), fixN, (x) => 'gq:' + qKey(x.q[0])).forEach((x) => push({
      kind: 'mcq', variant: '改错', topic: '改错', skill: 'grammar', level: x.level, diff: x.diff,
      q: x.q[0], opts: x.q[1].slice(), ans: x.q[2], why: x.q[3]
    }));

    /* 3. 填空题：例句挖空，检验词义与语境 */
    const fillN = scope === 'day' ? 3 : 5;
    const fillPool = WORDS.filter((w) => w.li <= userLi() && clozeOf(w));
    gateTake(fillPool, fillN, (w) => 'fill:' + w.id).forEach((w) => push({
      kind: 'fill', variant: '填空', topic: '词汇 · ' + (w.topic || '基础'), skill: 'vocab',
      level: w.level, diff: 2, q: clozeOf(w), answer: w.word, why: w.cn + ' · ' + w.ex, word: w
    }));

    /* 4. 翻译题：课程例句中译英 */
    const transN = scope === 'day' ? 2 : 4;
    const transPool = [];
    /* 只从完整例句出中译英；对照表里是“可数 / a book”这类标签，不能当翻译题 */
    lessons.forEach((l) => {
      (l.m.ex || []).forEach((e) => {
        if (e[0] && e[1] && e[0].trim().split(/\s+/).length >= 3) {
          transPool.push({ zh: e[1], en: e[0], topic: l.m.t, level: lessonLevel(l.day) });
        }
      });
    });
    gateTake(transPool, transN, (x) => 'tr:' + qKey(x.zh)).forEach((x) => push({
      kind: 'trans', variant: '翻译', topic: x.topic, skill: 'writing', level: x.level, diff: 3,
      q: x.zh, answer: x.en, why: x.en
    }));

    /* 5. 综合应用：阅读 / 听力（周审核与阶段审核） */
    if (scope !== 'day') {
      const readN = scope === 'week' ? 1 : 2;
      const listenN = scope === 'week' ? 1 : 1;
      const readPool = ((window.SKILL_BANK && window.SKILL_BANK.reading) || []).filter((x) => LEVELS.indexOf(x.level) <= maxLi);
      gateTake(readPool, readN, (x) => 'bank:' + x.id).forEach((x) => push({
        kind: 'mcq', variant: '阅读', topic: x.topic, skill: 'reading', level: x.level, diff: x.diff,
        passage: x.passage, q: x.q, opts: x.opts.slice(), ans: x.ans, why: x.why
      }));
      const listenPool = ((window.SKILL_BANK && window.SKILL_BANK.listening) || []).filter((x) => LEVELS.indexOf(x.level) <= maxLi);
      gateTake(listenPool, listenN, (x) => 'bank:' + x.id).forEach((x) => push({
        kind: 'mcq', variant: '听力', topic: x.topic, skill: 'listening', level: x.level, diff: x.diff,
        audio: x.audio, q: x.q, opts: x.opts.slice(), ans: x.ans, why: x.why
      }));
    }
    return shuffle(items).slice(0, total);
  }

  /* ---------- 审核测验弹窗 ---------- */
  function gateItemHtml(it, i) {
    const top = '<div class="gate-item-top"><span class="gate-variant">' + esc(it.variant || '选择') + '</span>' +
      '<span class="q-topic">' + esc(it.topic || '') + '</span>' +
      (it.audio ? '<button class="btn btn-soft btn-sm" data-act="gate-say" data-i="' + i + '">播放音频</button>' : '') + '</div>';
    const passage = it.passage ? '<div class="gate-passage">' + esc(it.passage) + '</div>' : '';
    let body;
    if (it.kind === 'mcq') {
      body = '<div class="q-opts">' + it.opts.map((o, j) =>
        '<label class="q-opt"><input type="radio" name="gq' + i + '" value="' + j + '" /><span>' + 'ABCD'[j] + '. ' + esc(o) + '</span></label>').join('') + '</div>';
    } else {
      body = '<input class="gate-input" id="gi' + i + '" autocomplete="off" placeholder="' +
        (it.kind === 'fill' ? '填入缺失的单词' : '输入英文翻译') + '" />';
    }
    return '<div class="q-item gate-item" id="gb' + i + '">' + top + passage +
      '<div class="q-item-title">' + (i + 1) + '. ' + esc(it.q) + '</div>' + body +
      '<div class="q-why" id="gwhy' + i + '"></div></div>';
  }
  function openGateTest(scope, idx) {
    if (scope === 'stage' && !STAGE_REQ[idx]) idx = 1;
    const items = buildGateItems(scope, idx);
    if (!items.length) { toast('题库数量不足，先完成更多课程内容'); return; }
    GATE.on = true; GATE.scope = scope; GATE.idx = idx;
    GATE.items = items; GATE.locked = false; GATE.startedAt = Date.now();
    const tag = scope === 'day' ? 'DAILY REVIEW · 每日审核' : scope === 'week' ? 'WEEKLY REVIEW · 每周审核' : 'STAGE REVIEW · 阶段审核';
    const title = scope === 'day' ? '第 ' + idx + ' 天 · 每日测验（' + GATE_PASS + '% 通过）'
      : scope === 'week' ? '第 ' + idx + ' 周 · 周测验（' + GATE_PASS + '% 通过）'
        : STAGE_REQ[idx].name + ' · 阶段综合测验';
    document.getElementById('studyTag').textContent = tag;
    document.getElementById('studyTitle').textContent = title;
    document.getElementById('studyMask').hidden = false;
    document.body.style.overflow = 'hidden';
    trackStart();
    renderGateTest();
  }
  function renderGateTest() {
    const items = GATE.items;
    const limit = items.length * TIME_LIMIT.mcq;
    const body = document.getElementById('studyBody');
    body.innerHTML = '<p class="study-goal">共 ' + items.length + ' 题，限时 ' + fmtClock(limit) +
      '。题目为选择题、填空题、翻译与改错的变式组合，正确率需达到 ' + GATE_PASS + '% 才能通过，时间到自动交卷。</p>' +
      '<div class="quiz-form">' + items.map(gateItemHtml).join('') + '</div>';
    document.getElementById('studyFoot').innerHTML = '<button class="btn btn-primary btn-block btn-lg" data-act="gate-submit">提交测验</button>';
    body.scrollTop = 0;
    GATE.startedAt = Date.now();
    clockStart(limit, 'studyTimer', function () { submitGateTest(true); });
  }
  function submitGateTest(auto) {
    if (GATE.locked) return;
    GATE.locked = true;
    clockStop();
    const used = clockUsed(GATE.startedAt);
    const items = GATE.items;
    let ok = 0; let appOk = 0; let appTotal = 0;
    const bySkill = {};
    const wrong = [];
    const wrongRows = [];
    items.forEach((it, i) => {
      let right = false;
      let chosenText = '未作答';
      if (it.kind === 'mcq') {
        const sel = document.querySelector('input[name="gq' + i + '"]:checked');
        const val = sel ? Number(sel.value) : -1;
        right = val === it.ans;
        if (val >= 0 && it.opts && it.opts[val] != null) chosenText = it.opts[val];
        const box = document.getElementById('gb' + i);
        if (box) box.querySelectorAll('.q-opt').forEach((lab, j) => { if (j === it.ans) lab.classList.add('ok'); });
      } else {
        const el = document.getElementById('gi' + i);
        const val = el ? el.value : '';
        if (String(val).trim()) chosenText = String(val).trim();
        right = it.kind === 'fill'
          ? String(val).trim().toLowerCase() === String(it.answer).trim().toLowerCase()
          : gateTransOk(val, it.answer);
        if (el) el.className = 'gate-input ' + (right ? 'ok' : 'no');
      }
      const why = document.getElementById('gwhy' + i);
      if (why) why.innerHTML = (right ? '<b class="ok-text">回答正确</b>' : '<b class="no-text">正确答案：' + esc(it.answer != null ? it.answer : (it.opts ? it.opts[it.ans] : '')) + '</b>') +
        '<span> ' + esc(it.why || '') + '</span>';
      if (right) ok++;
      else {
        wrong.push(it);
        wrongRows.push({
          stem: (it.variant ? '[' + it.variant + '] ' : '') + it.q,
          your: chosenText,
          right: it.kind === 'mcq' ? (it.opts && it.opts[it.ans] != null ? it.opts[it.ans] : '') : (it.answer != null ? it.answer : ''),
          why: it.why || ''
        });
        if (it.kind === 'mcq') recordGrammarMistake([it.q, it.opts, it.ans, it.why], { skill: it.skill, topic: it.topic, level: it.level, diff: it.diff, audio: it.audio });
        else if (it.kind === 'fill' && it.word) recordWordMistake(it.word, 'cloze');
        else if (it.kind === 'trans') recordTransMistake([it.q, it.answer, gateTransTokens(it.answer)]);
      }
      const sk = it.skill || 'grammar';
      if (!bySkill[sk]) bySkill[sk] = { right: 0, total: 0, topics: {} };
      bySkill[sk].total++;
      if (right) bySkill[sk].right++;
      if (!bySkill[sk].topics[it.topic]) bySkill[sk].topics[it.topic] = { right: 0, total: 0 };
      bySkill[sk].topics[it.topic].total++;
      if (right) bySkill[sk].topics[it.topic].right++;
      if (it.variant === '阅读' || it.variant === '听力' || it.kind === 'trans') {
        appTotal++;
        if (right) appOk++;
      }
    });
    const total = items.length;
    const pct = Math.round((ok / Math.max(1, total)) * 100);
    const appPct = appTotal ? Math.round((appOk / Math.max(1, appTotal)) * 100) : pct;
    Object.keys(bySkill).forEach((sk) => {
      const b = bySkill[sk];
      recordSkill(sk, { score: Math.round((b.right / Math.max(1, b.total)) * 100), correct: b.right, total: b.total, topics: b.topics });
    });
    const passed = pct >= GATE_PASS;
    const weak = gateWeakFromItems(wrong);
    let added = 0;
    const g = gateState();
    if (GATE.scope === 'day') {
      const rec = g.days[String(GATE.idx)] || { attempts: 0 };
      rec.quizPct = pct; rec.quizOk = passed; rec.quizAt = Date.now();
      rec.attempts = (rec.attempts || 0) + 1;
      g.days[String(GATE.idx)] = rec;
      logGateQuiz(GATE.idx, pct, wrong);
      if (!passed) added = ensureGateFocus(weak);
    } else if (GATE.scope === 'week') {
      const rec = g.weeks[String(GATE.idx)] || {};
      rec.quizPct = pct; rec.appPct = appPct; rec.quizAt = Date.now();
      g.weeks[String(GATE.idx)] = rec;
      if (!passed) added = ensureGateFocus(weak);
    } else {
      const rec = g.stages[String(GATE.idx)] || {};
      rec.quizPct = pct; rec.appPct = appPct; rec.quizAt = Date.now();
      g.stages[String(GATE.idx)] = rec;
      if (!passed) added = ensureGateFocus(weak);
    }
    save();
    updateShell();
    GATE.reviewRows = wrongRows;
    const body = document.getElementById('studyBody');
    body.innerHTML = '<div class="done gate-done">' +
      '<div class="done-ring" style="--p:' + pct + '%"><span>' + pct + '%</span></div>' +
      '<h3>' + (passed ? '测验通过' : '未达到 ' + GATE_PASS + '% 标准') + '</h3>' +
      '<p>答对 ' + ok + ' / ' + total + ' 题，综合应用正确率 ' + appPct + '%，用时 ' + fmtClock(used) + '。' +
      (auto ? '时间到，已自动交卷。' : '') + '</p>' +
      (passed ? '<p class="muted">回到审核页提交本次审核，即可解锁下一步。</p>'
        : '<p class="muted">' + (added ? '已自动生成 ' + added + ' 个薄弱知识点补习任务，完成后重新测验。' : '请先完成补习任务，再重新测验。') + '</p>') +
      (weak.length ? '<div class="gate-weak-list">' + weak.slice(0, 4).map((x) =>
        '<span class="weak-chip">' + esc(x.topic) + ' · ' + x.skill + '</span>').join('') + '</div>' : '') +
      '<div class="done-actions">' +
      (wrongRows.length ? '<button class="btn btn-soft" data-act="gate-review">错题解析（' + wrongRows.length + '）</button>' : '') +
      '<button class="btn btn-soft" data-act="close-study">返回审核</button>' +
      '<button class="btn btn-primary" data-act="gate-quiz" data-scope="' + GATE.scope + '" data-idx="' + GATE.idx + '">再测一次（换题）</button>' +
      '</div></div>';
    document.getElementById('studyFoot').innerHTML = '';
    body.scrollTop = 0;
  }

  /* ---------- 每周审核 ---------- */
  function weekMetrics(w) {
    const days = weekStudyDays(w);
    const passedDays = days.filter((d) => gateDayPassed(d)).length;
    const dailyRate = days.length ? Math.round((passedDays / days.length) * 100) : 100;
    const wr = gateWeekRec(w) || {};
    const quizPct = wr.quizPct != null ? wr.quizPct : null;
    const appPct = wr.appPct != null ? wr.appPct : quizPct;
    const reviewDays = days.filter((d) => { const r = gateDayRec(d); return !!(r && r.reviewOk); }).length;
    const mistakeRate = days.length ? Math.round((reviewDays / days.length) * 100) : 100;
    const total = quizPct == null ? null : Math.round(
      dailyRate * (WEEK_WEIGHTS.daily / 100) + quizPct * (WEEK_WEIGHTS.quiz / 100) +
      mistakeRate * (WEEK_WEIGHTS.mistake / 100) + (appPct == null ? quizPct : appPct) * (WEEK_WEIGHTS.app / 100)
    );
    const passed = days.every((d) => gateDayPassed(d)) && mistakeRate === 100 &&
      quizPct != null && quizPct >= GATE_PASS && total != null && total >= GATE_PASS;
    return {
      w: w, days: days, dailyRate: dailyRate, quizPct: quizPct, appPct: appPct,
      mistakeRate: mistakeRate, total: total, passed: passed
    };
  }
  function submitWeekAudit(w) {
    const m = weekMetrics(w);
    const g = gateState();
    const old = g.weeks[String(w)] || {};
    g.weeks[String(w)] = {
      week: w, quizPct: m.quizPct, appPct: m.appPct, dailyRate: m.dailyRate, mistakeRate: m.mistakeRate,
      total: m.total, passed: m.passed, attempts: (old.attempts || 0) + 1, at: Date.now()
    };
    let added = 0;
    if (!m.passed) {
      const list = weakTopics(4).map((x) => ({ topic: x.topic, skill: x.skill, level: x.level, wrong: 3 }));
      added = ensureGateFocus(list);
    }
    save();
    updateShell();
    if (currentView === 'gate') renderGate();
    toast(m.passed ? '第 ' + w + ' 周审核通过，可以进入下一周' : '第 ' + w + ' 周审核未通过' + (added ? '，已安排 ' + added + ' 个薄弱点补习' : ''));
  }

  /* ---------- 阶段审核 ---------- */
  function stageMetrics(s) {
    const weeks = stageWeeks(s);
    const weeksOk = weeks.every((w) => gateWeekPassed(w));
    const rec = gateStageRec(s) || {};
    const testPct = rec.quizPct != null ? rec.quizPct : null;
    const req = STAGE_REQ[s];
    const skills = SKILLS.map((sk) => {
      const p = S.profile && S.profile[sk.id];
      const score = p ? (p.score || 0) : 0;
      const level = p && p.level ? p.level : null;
      return { id: sk.id, name: sk.name, score: score, level: level, ok: !!(level && score >= req.score) };
    });
    const skillsOk = skills.every((x) => x.ok);
    const avgSkill = Math.round(skills.reduce((a, x) => a + x.score, 0) / skills.length);
    const total = testPct == null ? null : Math.round(testPct * 0.6 + avgSkill * 0.4);
    const passed = weeksOk && skillsOk && testPct != null && testPct >= GATE_PASS && total != null && total >= GATE_PASS;
    return { s: s, weeks: weeks, weeksOk: weeksOk, testPct: testPct, skills: skills, skillsOk: skillsOk, avgSkill: avgSkill, total: total, passed: passed };
  }
  function submitStageAudit(s) {
    const m = stageMetrics(s);
    const g = gateState();
    g.stages[String(s)] = {
      testPct: m.testPct, avgSkill: m.avgSkill, total: m.total, passed: m.passed, at: Date.now(),
      skills: m.skills.map((x) => ({ id: x.id, score: x.score, level: x.level, ok: x.ok }))
    };
    if (!m.passed) {
      const list = weakTopics(4).map((x) => ({ topic: x.topic, skill: x.skill, level: x.level, wrong: 3 }));
      ensureGateFocus(list);
    }
    save();
    updateShell();
    if (currentView === 'gate') renderGate();
    toast(m.passed ? '阶段审核通过，已解锁下一阶段' : '阶段审核未通过，请继续巩固当前阶段');
  }

  /* ---------- 审核页面 ---------- */
  function gateCheckRow(label, value, ok) {
    return '<div class="gate-check ' + (ok ? 'ok' : 'no') + '"><span class="gc-dot"></span>' +
      '<span class="gc-label">' + label + '</span><span class="gc-value">' + value + '</span></div>';
  }
  function gateBarRow(label, pct, weight, hint) {
    const v = pct == null ? 0 : pct;
    return '<div class="gate-bar-row"><div class="gbr-top"><b>' + label + '</b>' +
      '<span>' + (pct == null ? '未测验' : pct + '%') + ' · 权重 ' + weight + '%</span></div>' +
      '<div class="bar"><div class="bar-fill ' + (v >= GATE_PASS ? '' : 'alt') + '" style="width:' + Math.min(100, v) + '%"></div></div>' +
      (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
  }
  function renderGate() {
    const d = currentDay();
    const a = dayAudit(d);
    const w = weekOf(d);
    const wm = weekMetrics(w);
    const st = currentStage();
    const sm = stageMetrics(st);
    const rec = gateDayRec(d) || {};
    const ps = gatePlanTaskStat();
    const acc = accStats();
    const mastery = knowledgeMastery();
    const assessed = SKILLS.filter((x) => skillLevel(x.id)).length;
    const focusList = Object.keys(S.focus || {}).filter((k) => !S.focus[k].done).map((k) => Object.assign({ key: k }, S.focus[k]));
    const stageLocked = !sm.passed;

    const checks = [
      gateCheckRow('每日模块', a.tasksDone + ' / ' + a.tasksTotal + ' 项', a.tasksOk),
      gateCheckRow('学习时长（记录）', a.rest ? '休息日免测' : ((a.timeMin != null ? a.timeMin : 0) + ' 分钟 · 建议 ' + DAILY_MIN_REQUIRED + ' 分钟'), true),
      gateCheckRow('课程模块', a.blocksOk ? '已完成' : '未完成', a.blocksOk),
      planOf(d).k === 'q'
        ? gateCheckRow('周测', a.quizPct != null ? a.quizPct + '%（需 ≥' + GATE_PASS + '%）' : '未测验', a.quizOk)
        : gateCheckRow('周测', '周六进行', true),
      gateCheckRow('到期错题复习', a.due ? a.due + ' 道待复习' : '已清零', a.reviewOk),
      gateCheckRow('学习记录', '已自动保存', true)
    ].join('');

    const stageSkills = sm.skills.map((x) =>
      '<div class="list-row gate-skill-row"><div><b>' + x.name + '</b><div class="muted">' +
      (x.level ? x.level + ' · ' + x.score + ' 分' : '未测评') + ' · 阶段要求 ≥ ' + STAGE_REQ[st].score + ' 分</div></div>' +
      '<span class="gate-skill-flag ' + (x.ok ? 'ok' : 'no') + '">' + (x.ok ? '达标' : '未达标') + '</span></div>').join('');

    const focusHtml = focusList.length ? '<div class="gate-focus">' +
      focusList.slice(0, 5).map((f) => '<div class="list-row"><div><b>补习：' + esc(f.topic) + '</b>' +
        '<div class="muted">' + esc(f.skill || 'grammar') + ' · 薄弱知识点专项</div></div>' +
        '<button class="btn btn-soft btn-sm" data-act="focus-start" data-key="' + esc(f.key) + '">开始补习</button></div>').join('') +
      '</div>' : '<p class="hint">暂无待补习的薄弱知识点。</p>';

    const html = `
    <div class="gate-status-card ${stageLocked ? 'locked' : 'unlocked'}">
      <div>
        <div class="eyebrow">学习进阶 · 三级审核</div>
        <h3>当前：第 ${d} 天 · 第 ${w} 周 · ${STAGE_REQ[st].name}</h3>
        <p class="muted">${a.passed ? '今日审核已通过，第 ' + Math.min(30, d + 1) + ' 天已解锁。' : '审核锁定中：完成今日必学模块并达到有效学习时长（普通 45 分钟 / 忙碌 30 分钟）后，才解锁下一天（周六还需周测 ≥80%）。'}</p>
        <div class="gate-lock-chip ${a.passed ? 'ok' : 'no'}">${a.passed ? '今日已通过' : '审核锁定中'}</div>
      </div>
      <div class="gate-rate-grid">
        <div class="gate-rate"><b>${ps.total ? Math.round((ps.done / ps.total) * 100) : 0}%</b><span>任务完成率</span></div>
        <div class="gate-rate"><b>${a.quizPct != null ? a.quizPct + '%' : acc.pct + '%'}</b><span>测验正确率</span></div>
        <div class="gate-rate"><b>${mastery}%</b><span>知识点掌握率</span></div>
      </div>
    </div>

    <div class="grid-2" style="margin-top:18px">
      <div class="card">
        <div class="card-head"><h3>每日审核</h3><span class="hint">${a.passed ? '已通过' : '未通过'}</span></div>
        <p class="plan-note">计划任务未全部完成时，即使测验 100% 也不能算当天通过；未通过会解锁补习任务，完成后重新测验。</p>
        ${checks}
        <div class="gate-actions">
          <button class="btn btn-soft" data-act="gate-quiz" data-scope="day" data-idx="${d}">${a.quizPct != null ? '再做一组巩固题（可选）' : '额外巩固测验（可选）'}</button>
          <button class="btn btn-soft" data-act="gate-day">提交今日审核</button>
        </div>
        <div class="gate-focus-wrap"><h4>薄弱点补习</h4>${focusHtml}</div>
      </div>

      <div class="card">
        <div class="card-head"><h3>第 ${w} 周审核</h3><span class="hint">${gateWeekPassed(w) ? '已通过' : '待通过'}</span></div>
        ${gateBarRow('每日学习任务达成', wm.dailyRate, WEEK_WEIGHTS.daily, '本周每一天都必须通过每日审核')}
        ${gateBarRow('本周知识点测验', wm.quizPct, WEEK_WEIGHTS.quiz, '周测正确率需 ≥ ' + GATE_PASS + '%')}
        ${gateBarRow('错题复习掌握', wm.mistakeRate, WEEK_WEIGHTS.mistake, '本周到期错题必须全部复习完成')}
        ${gateBarRow('综合应用测试', wm.appPct, WEEK_WEIGHTS.app, '阅读 / 听力 / 翻译综合表现')}
        <div class="gate-total ${wm.total != null && wm.total >= GATE_PASS ? 'ok' : 'no'}">
          综合审核分数：<b>${wm.total != null ? wm.total + '%' : '未测验'}</b>
          <span>${wm.passed ? '达标，可进入下一周' : '未达标，继续本周并调整补习内容'}</span>
        </div>
        <div class="gate-actions">
          <button class="btn btn-primary" data-act="gate-quiz" data-scope="week" data-idx="${w}">${wm.quizPct != null ? '重新周测（换题）' : '开始周测验'}</button>
          <button class="btn btn-soft" data-act="gate-week" data-w="${w}">提交周审核</button>
        </div>
      </div>
    </div>

    ${renderDailyReport()}

    <div class="grid-2" style="margin-top:18px">
      <div class="card">
        <div class="card-head"><h3>阶段审核 · ${STAGE_REQ[st].name}</h3><span class="hint">${gateStagePassed(st) ? '已通过' : '未通过'}</span></div>
        <p class="plan-note">阶段内每周审核通过 + 综合测验 ≥ ${GATE_PASS}% + 六项能力均达到阶段要求，才进入下一阶段。</p>
        <div class="gate-weeks">
          ${sm.weeks.map((x) => '<span class="gate-week-chip ' + (gateWeekPassed(x) ? 'ok' : 'no') + '">第 ' + x + ' 周' + (gateWeekPassed(x) ? ' 已通过' : ' 未通过') + '</span>').join('')}
        </div>
        <div class="gate-total ${sm.total != null && sm.total >= GATE_PASS ? 'ok' : 'no'}">
          阶段综合分：<b>${sm.total != null ? sm.total + '%' : '未测验'}</b>
          <span>综合测验 ${sm.testPct != null ? sm.testPct + '%' : '未测'} · 六项能力均分 ${sm.avgSkill}% · 已测 ${assessed} / 6 项</span>
        </div>
        ${stageSkills}
        <div class="gate-actions">
          <button class="btn btn-primary" data-act="gate-quiz" data-scope="stage" data-idx="${st}">${sm.testPct != null ? '重新阶段测验' : '开始阶段测验'}</button>
          <button class="btn btn-soft" data-act="gate-stage" data-s="${st}">提交阶段审核</button>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>审核规则</h3><span class="hint">LexiPath V2.0 核心</span></div>
        <div class="list-row"><div><b>学习进度不看日历</b><div class="muted">完成率、正确率、掌握率分别记录，点击“完成”不等于掌握。</div></div></div>
        <div class="list-row"><div><b>每日审核</b><div class="muted">主线 / 词汇 / 听力 / 巩固四个模块 + 到期错题 / 单词复习全部完成才算课程完成；周六额外要求“本周复习 + 周测 ≥ ${GATE_PASS}%”。学习时长如实记录、不用于凑进度。忙碌模式只记录保底学习，不解锁下一天。</div></div></div>
        <div class="list-row"><div><b>每周审核</b><div class="muted">周六周测：≥${GATE_PASS}% 通过；60%–79% 针对错题补一轮；低于 60% 先减少下周新课负担补基础；≥95% 为优秀掌握。</div></div></div>
        <div class="list-row"><div><b>阶段审核</b><div class="muted">每周审核 + 综合测验 ≥ ${GATE_PASS}% + 六项能力达到阶段要求。</div></div></div>
        <div class="list-row"><div><b>使用变式题</b><div class="muted">选择 → 填空 → 翻译 → 改错，避免靠记住原题通过审核；近期出现过的题会自动替换。</div></div></div>
        <div class="list-row"><div><b>未通过怎么办</b><div class="muted">保持当前阶段，自动生成薄弱知识点补习任务，完成后再用新题重测。</div></div></div>
      </div>
    </div>`;
    document.getElementById('view-gate').innerHTML = html;
  }
  /* ---------- 每日学习报告 ---------- */
  function dailyLog() {
    if (!S.dailyLog || typeof S.dailyLog !== 'object') S.dailyLog = {};
    const k = todayStr();
    if (!S.dailyLog[k]) S.dailyLog[k] = { wrong: [], reviews: [], quizzes: [] };
    const d = S.dailyLog[k];
    d.wrong = d.wrong || []; d.reviews = d.reviews || []; d.quizzes = d.quizzes || [];
    /* 只保留最近 14 天，避免本地存储无限膨胀 */
    const keys = Object.keys(S.dailyLog);
    if (keys.length > 14) {
      keys.sort();
      keys.slice(0, keys.length - 14).forEach((x) => { delete S.dailyLog[x]; });
    }
    return d;
  }
  function logWrongEvent(e, again) {
    const log = dailyLog();
    log.wrong.push({
      key: e.key, topic: e.topic || '未分类', skill: e.skill || 'grammar',
      errType: e.errType || '其他', again: !!again
    });
    save();
  }
  function logReviewEvent(ok) {
    const log = dailyLog();
    log.reviews.push({ ok: !!ok, t: Date.now() });
    save();
  }
  function logGateQuiz(day, pct, wrong) {
    const log = dailyLog();
    log.quizzes.push({
      day: day, pct: pct,
      wrong: (wrong || []).map((x) => ({ topic: x.topic, skill: x.skill }))
    });
    save();
  }
  function reportBar(label, value, hint) {
    return '<div class="report-metric"><div class="rm-top"><span>' + label + '</span><b>' + value + '</b></div>' +
      (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
  }
  /* 今日学习报告：进度 / 错题 / 薄弱点分析 */
  function renderDailyReport() {
    const d = currentDay();
    const log = dailyLog();
    const ps = planStats();
    const a = dayAudit(d);
    const b = blockState(d);
    const blocksDone = ['g', 'v', 'l', 'p'].filter((k) => b[k]).length;
    const minutes = todayMinutes();
    const taskPct = ps.all ? Math.round((ps.finished / ps.all) * 100) : 0;
    const newWrong = log.wrong.filter((x) => !x.again).length;
    const againWrong = log.wrong.filter((x) => x.again).length;
    const rvTotal = log.reviews.length;
    const rvRight = log.reviews.filter((x) => x.ok).length;
    const rvPct = rvTotal ? Math.round((rvRight / rvTotal) * 100) : null;
    const quiz = log.quizzes.length ? log.quizzes[log.quizzes.length - 1] : null;
    const errMap = {};
    log.wrong.forEach((x) => { const k = x.errType || '其他'; errMap[k] = (errMap[k] || 0) + 1; });
    const errChips = Object.keys(errMap).sort((x, y) => errMap[y] - errMap[x])
      .map((k) => '<span class="weak-chip">' + esc(k) + ' · ' + errMap[k] + '</span>').join('');
    const topicMap = {};
    log.wrong.forEach((x) => {
      const k = x.topic || '未分类';
      if (!topicMap[k]) topicMap[k] = { topic: k, skill: x.skill || 'grammar', count: 0 };
      topicMap[k].count++;
    });
    const topTopics = Object.keys(topicMap).map((k) => topicMap[k]).sort((x, y) => y.count - x.count).slice(0, 5);
    const topicRows = topTopics.length
      ? topTopics.map((x) => '<div class="list-row"><div><b>' + esc(x.topic) + '</b><div class="muted">' +
        esc(x.skill) + ' · 今日出错 ' + x.count + ' 次</div></div></div>').join('')
      : '<p class="hint">今天还没有错题记录，保持住。</p>';

    return '<div class="card daily-report" style="margin-top:18px">' +
      '<div class="card-head"><h3>今日学习报告</h3><span class="hint">' + fmtCN(new Date()) + ' · 第 ' + d + ' 天</span></div>' +
      '<div class="report-grid">' +
        '<div class="report-col">' +
          '<h4>学习进度</h4>' +
          reportBar('计划任务完成', ps.finished + ' / ' + ps.all + ' 项', '完成率 ' + taskPct + '%') +
          '<div class="bar" style="margin:2px 0 10px"><div class="bar-fill" style="width:' + taskPct + '%"></div></div>' +
          reportBar('今日学习时长', minutes + ' 分钟', minutes >= DAILY_MIN_REQUIRED ? '已达到建议时长（≥' + DAILY_MIN_REQUIRED + ' 分钟），如实记录' : '建议 ' + DAILY_MIN_REQUIRED + ' 分钟；时长只记录，不用于凑进度') +
          reportBar('课程模块', blocksDone + ' / 4', a.blocksOk ? '今日模块已完成' : '还有模块未完成') +
          reportBar('周测', planOf(d).k === 'q' ? (a.quizPct != null ? a.quizPct + '%' : '未测验') : '今日无需周测', '通过标准 ≥ ' + GATE_PASS + '%（周六进行）') +
          reportBar('今日审核', a.passed ? '已通过' : '未通过', a.passed ? '第 ' + Math.min(30, d + 1) + ' 天已解锁' : (a.busy ? '保底模式只记录学习，不解锁' : '完成四个每日模块后可提交审核')) +
        '</div>' +
        '<div class="report-col">' +
          '<h4>今日错题</h4>' +
          reportBar('新增错题', newWrong + ' 道', '首次做错，已进入错题本') +
          reportBar('再次出错', againWrong + ' 道', '同一题重复出错，间隔会缩短') +
          reportBar('错题复习', rvTotal ? rvRight + ' / ' + rvTotal + ' 道' : '未复习', rvPct != null ? '复习正确率 ' + rvPct + '%' : '到期错题请在今日任务中复习') +
          (errChips ? '<div class="weak-mini" style="margin-top:8px"><b>错误类型</b>' + errChips + '</div>' : '<p class="hint" style="margin-top:8px">今天没有错误类型记录。</p>') +
        '</div>' +
        '<div class="report-col">' +
          '<h4>薄弱点分析</h4>' +
          (quiz && quiz.wrong && quiz.wrong.length ? '<p class="hint">本次每日测验错在：' +
            quiz.wrong.map((x) => esc(x.topic)).filter((v, i, arr) => arr.indexOf(v) === i).join('、') + '</p>' : '') +
          topicRows +
        '</div>' +
      '</div>' +
      reportAdviceHtml() +
      '</div>';
  }

  /* 学习建议：根据今日错题与薄弱点自动推荐专项训练 */
  function reportAdviceHtml() {
    const log = dailyLog();
    const map = {};
    log.wrong.forEach((x) => {
      const k = (x.skill || 'grammar') + ':' + (x.topic || '未分类');
      if (!map[k]) map[k] = { topic: x.topic || '未分类', skill: x.skill || 'grammar', count: 0 };
      map[k].count++;
    });
    const today = Object.keys(map).map((k) => map[k]).sort((a, b) => b.count - a.count);
    const rows = [];
    const seen = {};
    /* 1. 审核/错题触发但尚未完成的补习任务优先 */
    Object.keys(S.focus || {}).forEach((k) => {
      const f = S.focus[k];
      if (!f || f.done || seen[f.topic]) return;
      seen[f.topic] = 1;
      rows.push({
        title: '专项：' + f.topic, reason: '待完成的薄弱知识点专项训练',
        tag: '必做', btn: { act: 'focus-start', key: k, label: '开始专项' }
      });
    });
    /* 2. 今日错题按知识点/技能推荐不同训练方式 */
    today.forEach((x) => {
      if (rows.length >= 3 || seen[x.topic]) return;
      seen[x.topic] = 1;
      const why = '今日「' + x.topic + '」出错 ' + x.count + ' 次';
      if (x.skill === 'vocab') {
        rows.push({ title: '词汇复习与拼写', reason: why + '，先巩固词义，再做拼写挑战', tag: '词汇', btn: { act: 'start', mode: 'review', label: '复习单词' } });
      } else if (x.skill === 'reading') {
        rows.push({ title: '分级阅读精练', reason: why + '，重点练细节与推断题', tag: '阅读', btn: { act: 'go', view: 'mistakes', label: '去错题本' } });
      } else if (x.skill === 'listening') {
        rows.push({ title: '精听与听写', reason: why + '，先听整句再复述，最后看中文对照', tag: '听力', btn: { act: 'go', view: 'mistakes', label: '去错题本' } });
      } else if (x.skill === 'writing') {
        rows.push({ title: '翻译与造句', reason: why + '，用同句型自己重写一遍', tag: '写作', btn: { act: 'go', view: 'mistakes', label: '去错题本' } });
      } else {
        rows.push({ title: '「' + x.topic + '」专项训练', reason: why + '，先看 2 分钟讲解，再做 5 道同知识点变式题', tag: '语法', btn: { act: 'suggest-focus', topic: x.topic, skill: x.skill, label: '开始专项' } });
      }
    });
    /* 3. 今天没有错题时，给出历史最弱知识点或保持节奏的建议 */
    if (!rows.length) {
      const weak = weakTopics(1);
      if (weak.length) {
        rows.push({
          title: '「' + weak[0].topic + '」专项训练',
          reason: '历史正确率 ' + weak[0].pct + '%，是目前最弱的知识点',
          tag: '建议',
          btn: { act: 'suggest-focus', topic: weak[0].topic, skill: weak[0].skill, label: '开始专项' }
        });
      } else {
        rows.push({
          title: '按计划推进今日任务',
          reason: '今天没有新增错题，保持“复习 → 补弱 → 新知识”的节奏',
          tag: '保持',
          btn: { act: 'go', view: 'dashboard', label: '去今日任务' }
        });
      }
    }
    const html = rows.slice(0, 3).map((r) => {
      let btn;
      if (r.btn.act === 'focus-start') {
        btn = '<button class="btn btn-soft btn-sm" data-act="focus-start" data-key="' + esc(r.btn.key) + '">' + r.btn.label + '</button>';
      } else if (r.btn.act === 'start') {
        btn = '<button class="btn btn-soft btn-sm" data-act="start" data-mode="' + r.btn.mode + '">' + r.btn.label + '</button>';
      } else if (r.btn.act === 'suggest-focus') {
        btn = '<button class="btn btn-soft btn-sm" data-act="suggest-focus" data-topic="' + esc(r.btn.topic) + '" data-skill="' + esc(r.btn.skill) + '">' + r.btn.label + '</button>';
      } else {
        btn = '<button class="btn btn-soft btn-sm" data-act="go" data-view="' + r.btn.view + '">' + r.btn.label + '</button>';
      }
      return '<div class="advice-row"><div><b>' + esc(r.title) + '</b><span class="advice-tag">' + esc(r.tag) + '</span>' +
        '<div class="muted">' + esc(r.reason) + '</div></div>' + btn + '</div>';
    }).join('');
    return '<div class="report-advice"><h4>学习建议</h4>' +
      '<p class="hint">根据今日错题与薄弱点自动推荐，建议按顺序完成，每项约 6–10 分钟。</p>' +
      html + '</div>';
  }

  /* 首页审核状态条 */
  function gateBannerHtml() {
    const d = currentDay();
    const a = dayAudit(d);
    const w = weekOf(d);
    const wm = weekMetrics(w);
    const ps = gatePlanTaskStat();
    const taskPct = ps.total ? Math.round((ps.done / ps.total) * 100) : 0;
    const mastery = knowledgeMastery();
    const acc = accStats();
    return `<div class="card gate-banner ${a.passed ? 'ok' : 'no'}">
      <div class="gb-left">
        <span class="cb-tag gate">学习审核</span>
        <h3>${a.passed ? '今日审核已通过，第 ' + Math.min(30, d + 1) + ' 天已解锁' : '审核锁定中：今天还未通过审核'}</h3>
        <p class="muted">第 ${w} 周 · 每日审核要求：学习时长 ≥ ${DAILY_MIN_REQUIRED} 分钟 + 四个每日模块完成；周六额外要求周测 ≥ ${GATE_PASS}%。${a.passed ? '' : '本周周测当前 ' + (wm.quizPct != null ? wm.quizPct + '%' : '未测') + '。'}</p>
        <div class="gb-rates">
          <span>任务完成率 <b>${taskPct}%</b></span>
          <span>今日学习 <b>${todayMinutes()} 分钟</b></span>
          <span>测验正确率 <b>${a.quizPct != null ? a.quizPct + '%' : acc.pct + '%'}</b></span>
          <span>知识点掌握率 <b>${mastery}%</b></span>
        </div>
      </div>
      <button class="btn btn-primary" data-act="go" data-view="gate">去提交审核</button>
    </div>`;
  }

  document.addEventListener('click', function (e) {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const act = t.dataset.act;
    /* 未登录：允许切页查看，但任何功能按钮都先要求登录 */
    if (!isAuthed() && !AUTH_FREE_ACTS[act]) {
      e.preventDefault();
      openAuth('登录后即可使用该功能');
      return;
    }
    switch (act) {
      case 'auth-open': openAuth(''); break;
      case 'auth-register': closeAuth(); AUTH.reg = true; openAuth(''); break;
      case 'auth-close': closeAuth(); break;
      case 'auth-submit': authSubmit(); break;
      case 'auth-logout': authLogout(); break;
      case 'nav': switchView(t.dataset.view); break;
      case 'go': switchView(t.dataset.view); break;
      case 'daily': startDaily(); break;
      case 'start': openSession(t.dataset.mode); break;
      case 'again': { const m = SESS.mode; openSession(m || 'flash'); break; }
      case 'close-session': closeSession(); break;
      case 'sess-to-mistakes': closeSession(); switchView('mistakes'); break;
      case 'reveal': revealFlash(); break;
      case 'rate': rateFlash(t.dataset.r); break;
      case 'unretire': {
        /* 撤销 3 秒判定：退回 L3 并放回复习队列 */
        const r = S.words[t.dataset.id];
        if (r) {
          r.isFastMastered = false;
          r.retired = 0;
          r.masteredAt = 0;
          r.l4Step = 0;
          r.masteryLevel = 3;
          r.state = 'review';
          r.nextReviewAt = Date.now() + DAY;
          r.due = r.nextReviewAt;
          save();
          toast('已撤销，放回复习队列');
          if (t.parentNode) t.parentNode.style.display = 'none';
        }
        break;
      }
      case 'say': if (SESS.cur && SESS.cur.w) speak(SESS.cur.w.word); break;
      case 'opt': answerChoice(Number(t.dataset.idx)); break;
      case 'spell-submit': submitSpell(); break;
      case 'next': nextQ(); break;
      case 'sess-prev': sessPrev(); break;
      case 'sess-next': sessNext(); break;
      case 'next-block': startNextBlock(); break;
      /* 课程页的「今天很忙」只切换成 30 分钟计划，不再直接开始训练 */
      case 'busy-mode': toggleBusy(); switchView('dashboard'); break;
      case 'month-test': openMonthTest(); break;
      case 'study': openStudy(Number(t.dataset.day), t.dataset.block); break;
      case 'close-study': closeStudy(); break;
      case 'study-quiz': renderStudyQuiz(); break;
      case 'study-quiz-submit': submitStudyQuiz(); break;
      case 'study-next-seg': renderStudyQuiz(); break;
      case 'study-finish': completeBlock(); break;
      case 'study-write': renderGrammarWrite(); break;
      case 'study-save-write': saveGrammarWrite(); break;
      case 'study-extra': extraGrammarPractice(); break;
      case 'study-to-mistakes': closeStudy(); switchView('mistakes'); break;
      case 'practice-submit': submitPractice(); break;
      case 'practice-again': renderPractice(); break;
      case 'month-submit':
        if (confirm('确定交卷吗？交卷后会立即评分并结束本次测试，不能再修改答案。')) submitMonthTest();
        break;
      case 'week-submit':
        if (confirm('确定交卷吗？交卷后会立即评分并结束本次测验，不能再修改答案。')) submitWeekQuiz();
        break;
      case 'week-review-done': {
        const wk = weekKeyStr();
        if (!hasWeekWriting()) {
          const ta = document.getElementById('weekWrite');
          const txt = ta ? ta.value.trim() : '';
          if (txt.length < 15) { toast('先完成本周写作：用本周结构写 3–5 句英文'); break; }
          CS().weekWriting[wk] = txt;
        }
        const p = ensureTodayPlan();
        const t = p.tasks.find((x) => x.id === 'week-review');
        if (t) t.done = true;
        save();
        closeStudy();
        renderDashboard();
        toast('本周复习已完成，可以开始周测');
        break;
      }
      case 'week-to-mistakes': closeStudy(); switchView('mistakes'); break;
      case 'exam-ai-review': aiReviewExam(t); break;
      case 'rest-review': openLightReview(); break;
      case 'rest-light': closeStudy(); openLightReview(); break;
      case 'rest-done': markRestDone(Number(t.dataset.day)); break;
      case 'mk-filter': MK_FILT = t.dataset.f; renderMistakes(); break;
      case 'mk-save-reason': {
        const det = t.closest('details');
        const ta = det ? det.querySelector('.mk-reason') : null;
        const mm = S.mistakes && S.mistakes[t.dataset.key];
        if (mm && ta) { mm.userReason = ta.value.trim(); save(); toast('错因已保存'); }
        break;
      }
      case 'mk-ai-reason': aiMistakeReason(t.dataset.key, t); break;
      case 'mk-translate': aiMistakeTranslation(t.dataset.key, t); break;
      case 'mk-intensive': startIntensive(t.dataset.key); break;
      case 'mk-merge-err': {
        const n = syncErrorFocus(t.dataset.skill, t.dataset.tag, t.dataset.topic);
        if (n) { renderMistakes(); toast('同类错因已满 ' + n + ' 次，已并入专项训练'); }
        else toast('该错因已在专项训练中');
        break;
      }
      case 'mk-practice': startMistakePractice(); break;
      case 'mk-grade': {
        const cur = (STUDY.mItems || [])[STUDY.mIndex || 0];
        if (cur && cur.mode === 'self') {
          const ta = document.getElementById('meself' + (STUDY.mIndex || 0));
          if (!ta || !ta.value.trim()) { toast('先写出你的句子；不会写可以点「不会写，看参考」'); break; }
          if (!STUDY.selfOk || STUDY.selfOk[STUDY.mIndex || 0] == null) { toast('请先点「AI 批改」，由 AI 判定是否通过'); break; }
        }
        gradeMistakeItem(STUDY.mIndex || 0);
        renderMistakePractice();
        break;
      }
      case 'mk-giveup': {
        const gi = Number(t.dataset.i);
        if (!STUDY.selfOk) STUDY.selfOk = {};
        STUDY.selfOk[gi] = false;
        gradeMistakeItem(gi);
        renderMistakePractice();
        break;
      }
      case 'mk-ai-check': aiCheckSelf(Number(t.dataset.i), t); break;
      case 'mk-next': STUDY.mIndex = (STUDY.mIndex || 0) + 1; renderMistakePractice(); break;
      case 'mk-submit': submitMistakePractice(); break;
      case 'mk-again': startMistakePractice(); break;
      case 'mk-rate': {
        S.listenRate = Number(t.dataset.v) || 1;
        save();
        if (t.parentNode) {
          Array.prototype.forEach.call(t.parentNode.querySelectorAll('button'), function (b) {
            b.classList.toggle('on', Number(b.dataset.v) === S.listenRate);
          });
        }
        break;
      }
      case 'mk-say': {
        const it = (STUDY.mItems || [])[Number(t.dataset.i)];
        const text = (it && (it.audio || (it.m && it.m.audio) || (it.m && it.m.kind === 'l' ? listenAudioFor(it.m.q) : ''))) || '';
        if (text) playListen(text, -1, false);
        else if (it && it.w) playListen(it.w.word, -1, false);
        else toast('这道题没有保存录音，去听力训练重做一次即可补上');
        break;
      }
      case 'skill-drill': openSkillDrill(t.dataset.skill); break;
      case 'skill-drill-submit': submitSkillDrill(); break;
      case 'speak-open': openSpeakTrain(); break;
      case 'speak-close': closeSpeakTrain(); break;
      case 'speak-demo': if (SPEAK.item && SPEAK.item.sample) speak(SPEAK.item.sample, 0.9); break;
      case 'speak-record': speakRecord(); break;
      case 'speak-play': {
        if (!SPEAK.url) { toast('还没有录音，先点「开始录音」'); break; }
        const a = new Audio(SPEAK.url);
        a.play();
        break;
      }
      case 'speak-sample': { const el = document.getElementById('speakSample'); if (el) el.hidden = !el.hidden; break; }
      case 'speak-rate': speakRate(t.dataset.v); break;
      case 'resume': {
        const r = S.resume;
        if (!r || r.date !== todayStr()) { toast('今天还没有可续学的记录'); break; }
        openStudy(r.day, r.block);
        break;
      }
      case 'ai-tutor': aiTutorRun(); break;
      case 'assess': startAssessment(t.dataset.skill); break;
      case 'assess-back': ASSESS.on = false; ASSESS.result = null; renderTest(); break;
      case 'assess-retest': startAssessment(ASSESS.skill); break;
      case 'assess-submit': submitAssessment(); break;
      case 'assess-say': { const it = ASSESS.items[Number(t.dataset.i)]; if (it && it.audio) speak(it.audio); break; }
      case 'assess-record': startAssessRecord(); break;
      case 'test-home': ASSESS.on = false; ASSESS.result = null; TEST.phase = 'idle'; TEST.cur = null; renderTest(); break;
      case 'plan-start': startPlanTask(t.dataset.id); break;
      case 'plan-skip': skipPlanTask(t.dataset.id); break;
      case 'plan-unskip': unskipPlanTask(t.dataset.id); break;
      case 'plan-next': startNextPlanTask(); break;
      case 'plan-busy': toggleBusy(); break;
      case 'gate-quiz': openGateTest(t.dataset.scope, Number(t.dataset.idx)); break;
      case 'gate-submit': submitGateTest(); break;
      case 'gate-day': submitDayAudit(); break;
      case 'gate-week': submitWeekAudit(Number(t.dataset.w)); break;
      case 'gate-stage': submitStageAudit(Number(t.dataset.s)); break;
      case 'suggest-focus': startWeakFocus(t.dataset.topic, t.dataset.skill); break;
      case 'gate-say': {
        const git = GATE.items[Number(t.dataset.i)];
        if (git && git.audio) speak(git.audio);
        break;
      }
      case 'focus-start': openFocus(t.dataset.key); break;
      case 'focus-submit': submitFocus(); break;
      case 'play-s': if (STUDY.meta && STUDY.meta.ls) playListen(STUDY.meta.ls[Number(t.dataset.i)][0], Number(t.dataset.i), false); break;
      case 'play-q': { const it = (STUDY.quizItems || [])[Number(t.dataset.i)]; if (it && it[4]) playListen(it[4], -1, false); break; }
      case 'dict-open': openDictation(); break;
      case 'dict-play': { const it = (STUDY.dictItems || [])[Number(t.dataset.i)]; if (it && it[4]) playListen(it[4], Number(t.dataset.i), false); break; }
      case 'dict-loop': {
        const i = Number(t.dataset.i);
        if (STUDY.listenLoop === i) { listenStop(); }
        else { listenStop(); STUDY.listenLoop = i; const it = (STUDY.dictItems || [])[i]; if (it) playListen(it[4], i, true); }
        break;
      }
      case 'dict-reveal': { const el = document.getElementById('dictText' + t.dataset.i); if (el) el.hidden = !el.hidden; break; }
      case 'dict-check': checkDictation(Number(t.dataset.i)); break;
      case 'dict-submit': submitDictation(); break;
      case 'listen-submit': listenStop(); submitListen(); break;
      case 'listen-again': renderListen(); break;
      case 'listen-rate': {
        const v = Number(t.dataset.v);
        S.listenRate = v;
        save(true);
        t.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === t));
        /* 正在单句循环时，按新速度立即重播 */
        if (STUDY.listenLoop >= 0) playListen((STUDY.lTexts || [])[STUDY.listenLoop], STUDY.listenLoop, true);
        break;
      }
      case 'listen-play': {
        const i = Number(t.dataset.i);
        if (STUDY.listenLoop === i) { listenStop(); }
        playListen((STUDY.lTexts || [])[i], i, false);
        break;
      }
      case 'listen-loop': {
        const i = Number(t.dataset.i);
        if (STUDY.listenLoop === i) {
          listenStop();
          t.classList.remove('on');
          t.textContent = '单句循环';
        } else {
          listenStop();
          STUDY.listenLoop = i;
          const box = t.parentElement;
          if (box) box.querySelectorAll('[data-act="listen-loop"]').forEach((b) => {
            b.classList.remove('on');
            b.textContent = '单句循环';
          });
          t.classList.add('on');
          t.textContent = '停止循环';
          playListen((STUDY.lTexts || [])[i], i, true);
        }
        break;
      }
      case 'listen-transcript': {
        const i = Number(t.dataset.i);
        const el = document.getElementById('letext' + i);
        if (el) { el.hidden = !el.hidden; t.textContent = el.hidden ? '查看原文' : '隐藏原文'; }
        break;
      }
      case 'listen-note': {
        const el = document.getElementById('lenote' + t.dataset.i);
        if (el) el.hidden = !el.hidden;
        break;
      }
      case 'listen-reason': {
        const i = Number(t.dataset.i);
        if (!STUDY.lnReason) STUDY.lnReason = {};
        STUDY.lnReason[i] = t.dataset.v;
        t.parentElement.querySelectorAll('.ln-chip').forEach((b) => b.classList.toggle('on', b === t));
        break;
      }
      case 'listen-save-note': saveListenNote(Number(t.dataset.i)); break;
      case 'ln-play': {
        const n = S.listenNotes && S.listenNotes[t.dataset.key];
        if (n) playListen(n.en, -1, false);
        break;
      }
      case 'ln-done': {
        const n = S.listenNotes && S.listenNotes[t.dataset.key];
        if (n) {
          const box = Math.min(5, (n.box || 0) + 1);
          const days = [1, 2, 4, 7, 15][Math.min(box - 1, 4)];
          n.box = box;
          n.due = Date.now() + days * DAY;
          save();
          toast('已安排 ' + days + ' 天后复习');
          renderReview();
        }
        break;
      }
      case 'reveal-s': { const el = document.getElementById('lzh' + t.dataset.i); if (el) el.hidden = !el.hidden; break; }
      case 'play-t': if (MONTH_TEST) speak(MONTH_TEST.listen.ls[Number(t.dataset.i)][0]); break;
      case 'reveal-t': { const el = document.getElementById('thz' + t.dataset.i); if (el) el.hidden = !el.hidden; break; }
      case 'start-test': startTest(); break;
      case 'test-opt': answerTest(Number(t.dataset.idx)); break;
      case 'test-say': if (TEST.cur && TEST.cur.w) speak(TEST.cur.w.word); break;
      case 'review-close': closeWrongReview(); break;
      case 'review-mistakes': closeWrongReview(); switchView('mistakes'); break;
      case 'gate-review': openWrongReview('本次测验 · 错题解析', GATE.reviewRows || []); break;
      case 'after-test': switchView('train'); break;
      case 'retest': ASSESS.on = false; ASSESS.result = null; switchView('test'); break;
      case 'ai-save': {
        const b = document.getElementById('aiBase');
        const k = document.getElementById('aiKey');
        const m = document.getElementById('aiModel');
        const base = (b && b.value.trim()) || '';
        const key = (k && k.value.trim()) || '';
        const model = (m && m.value.trim()) || '';
        if (!base) { toast('请填写 API 地址'); break; }
        if (!key) { toast('请填写 API Key'); break; }
        if (!model) { toast('请填写模型或接入点 ID'); break; }
        S.ai = { baseUrl: base, apiKey: key, model: model };
        save();
        CFG_EDIT.ai = false;
        renderSettings();
        toast('AI 接口已保存');
        break;
      }
      case 'ai-test': aiTest(t); break;
      case 'ver-switch': {
        const sel = document.getElementById('verSelect');
        const p = (sel ? sel.value : '') || t.dataset.path || '';
        if (!p) { toast('当前已经是 v' + curVer()); break; }
        if (confirm('切换到该版本会重新加载页面。\n\n学习数据保存在本机，不会丢失；但旧版本可能无法识别新版本的数据字段。\n\n确定继续？')) location.href = p;
        break;
      }
      case 'ver-rollback': {
        const sel = document.getElementById('verSelect');
        const p = sel ? sel.value : '';
        if (!p) break;
        if (confirm('确定回退到 ' + (sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : '该版本') + '？\n\n学习数据保存在本机；回退前建议先导出备份。')) location.href = p;
        break;
      }
      case 'cfg-edit': CFG_EDIT[t.dataset.cfg] = true; renderSettings(); break;
      case 'cfg-cancel': CFG_EDIT[t.dataset.cfg] = false; renderSettings(); break;
      case 'repo-save': saveRepoConfig(); break;
      case 'repo-check': repoCheck(); break;
      case 'ai-send': aiSend(); break;
      case 'ai-preset': {
        const p = AI_PRESETS.find((x) => x.id === t.dataset.id);
        if (p) {
          const b = document.getElementById('aiBase');
          const m = document.getElementById('aiModel');
          if (b) b.value = p.base;
          if (m) m.value = p.model;
          const note = document.getElementById('aiPresetNote');
          if (note) note.textContent = p.name + '：' + p.note + '。填入 API Key 后点「保存 AI 接口」。';
          toast('已填入 ' + p.name + ' 的地址与模型');
        }
        break;
      }
      case 'ai-mode': AI.mode = t.dataset.v || 'chat'; AI.messages = []; renderAI(); break;
      case 'ai-clear': AI.messages = []; renderAI(); break;
      case 'ai-voice': aiVoiceInput(); break;
      case 'ai-say': { const m = AI.messages[Number(t.dataset.i)]; if (m) speak(m.content); break; }
      case 'write-open': openWriteTrain(); break;
      case 'write-close': closeWriteTrain(); break;
      case 'write-ai': aiWriteReview(); break;
      case 'word': openWord(t.dataset.id); break;
      case 'close-word': closeWord(); break;
      case 'say-word': { const w = BY_ID[t.dataset.id]; if (w) speak(w.word); break; }
      case 'goal': setGoal(Number(t.dataset.v)); break;
      case 'speech': setSpeech(Number(t.dataset.v)); break;
      case 'test-sound': testSound(); break;
      case 'export': exportData(); break;
      case 'sync-copy': copySyncCode(); break;
      case 'sync-paste': openSyncPanel(''); break;
      case 'sync-apply': applySyncCode(); break;
      case 'sync-close': { const sm = document.getElementById('syncMask'); if (sm) sm.remove(); document.body.style.overflow = ''; break; }
      case 'gh-connect': syncConnect(); break;
      case 'gh-sync': syncPush(false); syncPull(); break;
      case 'gh-disconnect': syncDisconnect(); break;
      case 'repo-backup': backupCodeToRepo(); break;
      case 'publish-run': publishRun(); break;
      case 'ver-bump': verBump(); break;
      case 'member-ban': memberBan(t.dataset.id); break;
      case 'members-sync': syncMembers(false); break;
      case 'members-refresh': renderCloudMembers(); break;
      case 'restore-open': showRestorePrompt(); break;
      case 'restore-yes': restoreFromCloud(); break;
      case 'restore-no':
        closeRestorePrompt();
        localStorage.setItem(SYNC_INIT_KEY, '1');
        toast('已跳过。之后可在设置里点「从云端恢复」');
        break;
      case 'import': { const f = document.getElementById('importFile'); if (f) f.click(); break; }
      case 'reset': resetData(); break;
      case 'filter-lv': FILT.lv = t.dataset.v; renderWords(); break;
      case 'filter-topic': FILT.topic = t.dataset.v; renderWords(); break;
      default: break;
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'wordSearch') {
      FILT.q = e.target.value;
      renderWordList();
    }
  });

  /* 展开错题详情时，若已配置 AI，自动补全中文翻译（只翻译一次并缓存） */
  document.addEventListener('toggle', function (e) {
    const d = e.target;
    if (!d || !d.classList || !d.classList.contains('mk-detail') || !d.open) return;
    if (!isAuthed()) return;
    const btn = d.querySelector('[data-act="mk-translate"]');
    if (!btn || !aiConfigured()) return;
    const key = btn.getAttribute('data-key');
    const m = S.mistakes && S.mistakes[key];
    if (m && !m.zh) aiMistakeTranslation(key, btn);
  }, true);

  document.addEventListener('change', function (e) {
    const id = e.target && e.target.id;
    if (id === 'importFile' && e.target.files && e.target.files[0]) {
      if (!isAuthed()) { toast('请先登录'); e.target.value = ''; return; }
      importData(e.target.files[0]);
      e.target.value = '';
    }
  });

  document.getElementById('sideTest').addEventListener('click', function () {
    ASSESS.on = false;
    ASSESS.result = null;
    switchView('test');
  });

  document.getElementById('sessionMask').addEventListener('click', function (e) {
    if (e.target === this) closeSession();
  });

  document.getElementById('wordMask').addEventListener('click', function (e) {
    if (e.target === this) closeWord();
  });

  document.getElementById('studyMask').addEventListener('click', function (e) {
    if (e.target === this) closeStudy();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!document.getElementById('sessionMask').hidden) closeSession();
      else if (!document.getElementById('wordMask').hidden) closeWord();
      else if (!document.getElementById('studyMask').hidden) closeStudy();
      return;
    }
    if (!isAuthed()) return;
    /* 词汇训练里用 ← / → 切换上一题、下一题 */
    if (SESS.active && !document.getElementById('sessionMask').hidden) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); sessPrev(); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); sessNext(); }
    }
  });

  /* ================= 启动 ================= */
  function init() {
    loadAuth();
    /* 清理旧版把“可数/不可数”对照表当成中译英题产生的无效错题 */
    if (!S.badTransClean) {
      Object.keys(S.mistakes || {}).forEach((k) => {
        const m = S.mistakes[k];
        if (m && m.kind === 't' && (m.q === '可数' || m.q === '不可数')) delete S.mistakes[k];
      });
      S.badTransClean = 1;
      save(true);
    }
    /* 旧版听力错题没保存录音：按题干从听力题库补录，保证错题专项能播放 */
    if (!S.listenAudioFix) {
      Object.keys(S.mistakes || {}).forEach((k) => {
        const m = S.mistakes[k];
        if (m && m.kind === 'l' && !m.audio) {
          const a = listenAudioFor(m.q);
          if (a) m.audio = a;
        }
      });
      S.listenAudioFix = 1;
      save(true);
    }
    /* 旧版“连对 3 次”掌握的数据迁移到新版 7/30/60 天抽查规则 */
    if (!S.mistakeRuleV2) {
      Object.keys(S.mistakes || {}).forEach((k) => {
        const m = S.mistakes[k];
        if (!m) return;
        if (!m.mastered && (m.box || 0) >= 5 && (m.streak || 0) >= 3) {
          m.mastered = true;
          m.masterStage = 1;
          m.due = Date.now() + 7 * DAY;
        }
        if (m.mastered && !m.masterStage) m.masterStage = 1;
      });
      S.mistakeRuleV2 = 1;
      save(true);
    }
    buildNav();
    /* 启动时把已有的高频错因与薄弱知识点自动并入专项训练 */
    autoSyncFocus();
    updateAuthUI();
    updateShell();
    switchView('dashboard');
    if ('speechSynthesis' in window) {
      speechSynthesis.getVoices();
      speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); };
    }
    /* 已配置 GitHub 同步时，打开页面自动拉取云端最新进度 */
    if (syncOn()) setTimeout(syncPull, 1500);
    /* 新设备检测：没有初始化标记且本机也没有学习记录时，引导从云端恢复 */
    if (!localStorage.getItem(SYNC_INIT_KEY)) {
      if (hasLocalProgress() || syncOn()) localStorage.setItem(SYNC_INIT_KEY, '1');
      else if (isAuthed()) setTimeout(showRestorePrompt, 800);
    }
  }
  init();
})();
