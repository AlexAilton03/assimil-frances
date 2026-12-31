/* ============================================================================
 * COCKPIT MODULOS JS — PARISIEN QUOTIDIEN (V6.0.6)
 * - White-label + CEFR A0→A1 + Integração Painel Deep & Cronograma
 * - Anéis circulares de progresso na Saturação/Deep (Exercícios, Podcast, Cinema, SRS)
 * - Modal Tutor IA (sobe primeiro + Prompt Nativo FR + Abrir Gemini / Abrir Claude)
 * - Blocos 1–5: 10 exercícios em TODOS os blocos (inclusive Bloco 4: 10 pares)
 *   com trava gamificada (🔒 ≥ 85%) salva localmente no aparelho
 * - Bloco 6: Leitura Editorial (cache local, vertical FR/PT, holofote duplo, 🔁)
 * - Bloco 7: Gramática Editorial (sub-abas Explicação + Praticar tira-gosto)
 * - Pílula 9: ✍️ Treino Gramática (10 questões dinâmicas e renováveis)
 * - Pílula 10: 🔁 Padrões & Looping (2 frases da lição × 5 = 10 com looping)
 * - Pílula 11: 🔤 Pílula de Verbos (2 verbos × 4 tempos, 0.85x/1.0x, looping unificado)
 * - Bloco 8: 🎮 Desafio Interativo (8 mecânicas)
 * - SRS Geral em modo Flashcard + Frases do Cinema com cor e pílula da categoria
 * ============================================================================ */

const CM_STATE = {
  lastTutorPrompt: '',
  exBlock: 1,
  exListOpen: true,
  readingCache: {},
  readingSpot: true,
  readingShowPt: true,
  readingChoice: 'A',
  readingLoop: false,
  grammarCache: {},
  grammarSubTab: 'explain',
  grammarPractice: {},
  grammarXrayIdx: 0,
  grammarSubIdx: 0,
  drillCache: {},
  drillState: {},

  // Pílula dedicada: Padrões & Looping (2 × 5 = 10)
  patternCache: {},
  patternActiveIdx: 0,
  patternShowPt: true,
  patternSpeed: 1.0,
  patternLoop: false,
  patternMarathon: false,
  patternRepCount: 0,
  patternStatus: 'Pronto',
  patternPracticed: {},
  patternBasePlaying: false,

  // Pílula dedicada: Verbos (2 verbos × 4 tempos)
  verbsCache: {},
  verbsActiveIdx: 0,
  verbsShowPt: true,
  verbsSpeed: 1.0,
  verbsLoopAnchor: false,
  verbsLoopTenseId: '',
  verbsPlayingKey: '',

  // SRS Geral (Modo Flashcard + Cinema)
  srsGlobalFilter: 'due',
  srsFcIdx: 0,
  srsFcRevealed: false,

  boletimData: null,
  boletimTab: 'macro',
  boletimSelectedBlock: 1,

  // Blocos 1–5 Interativos (10 itens cada)
  b1: null,
  b2: null,
  b3: null,
  b4: null,
  b5: null,
  b5Rec: null,
  b5Listening: false,

  // 🎮 Desafio Interativo (Bloco 8 — 8 mecânicas)
  chTab: 'match',
  chMatch: null,
  chCloze: null,
  chBuild: null,
  chBlind: null,
  chReply: null,
  chDictation: null,
  chOrder: null,
  chIntruder: null,
  clipStopTimer: null
};

const CM_READ_AUDIO = {
  el: null,
  timer: null,
  playing: false,
  spans: [],
  idx: 0,
  token: 0,
  cache: {}
};

const CM_PAT_AUDIO = {
  el: null,
  timer: null,
  playing: false,
  token: 0
};

const CM_VERB_AUDIO = {
  el: null,
  timer: null,
  playing: false,
  token: 0
};

const CM_AUTO_NEXT = {
  timer: null,
  elapsedMs: 0,
  totalMs: 10000,
  paused: false,
  onFire: null,
  key: ''
};

const CM_FX = {
  lastX: null,
  lastY: null
};

/* ===== AUXILIAR: GARANTIR 10 EXERCÍCIOS MESMO EM LIÇÕES CURTAS ===== */
function cm_buildPoolOfN(lesson, filterFn, targetCount) {
  const own = (lesson && Array.isArray(lesson.phrases) ? lesson.phrases : []).filter(filterFn);
  const picked = cm_shuffleArray(own);
  if (picked.length >= targetCount) return picked.slice(0, targetCount);

  // Completa com frases de outras lições carregadas para evitar repetição
  const extras = [];
  (STATE.lessons || []).forEach(other => {
    if (lesson && other.code === lesson.code) return;
    (other.phrases || []).forEach(p => {
      if (filterFn(p)) extras.push(p);
    });
  });
  const extraShuffled = cm_shuffleArray(extras);
  for (let i = 0; i < extraShuffled.length && picked.length < targetCount; i++) {
    picked.push(extraShuffled[i]);
  }
  // Se ainda faltar (ex.: só 1 lição carregada), cicla as da própria lição
  let k = 0;
  while (picked.length < targetCount && own.length > 0) {
    picked.push(own[k % own.length]);
    k++;
  }
  return picked.slice(0, targetCount);
}

/* ===== MOTOR VISUAL FESTA COLORIDA (ESTRELINHAS + BALÕES + CONFETES) ===== */
function cm_ensureFxLayer() {
  let layer = document.getElementById('cmFxLayer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'cmFxLayer';
    layer.className = 'cm-fx-layer';
    document.body.appendChild(layer);
  }
  return layer;
}

function cm_fxBurstOk(x, y) {
  try {
    const layer = cm_ensureFxLayer();
    const cx = typeof x === 'number' ? x : (CM_FX.lastX !== null ? CM_FX.lastX : Math.round(window.innerWidth * 0.5));
    const cy = typeof y === 'number' ? y : (CM_FX.lastY !== null ? CM_FX.lastY : Math.round(window.innerHeight * 0.42));
    const icons = ['⭐', '✨', '🌟', '💫', '🎉'];
    const colors = ['#facc15', '#34d399', '#38bdf8', '#f472b6', '#a78bfa', '#fb923c'];

    for (let i = 0; i < 12; i++) {
      const el = document.createElement('span');
      const isChip = i >= 7;
      el.className = isChip ? 'cm-fx-chip' : 'cm-fx-star';
      if (isChip) {
        el.style.background = colors[i % colors.length];
      } else {
        el.textContent = icons[i % icons.length];
      }
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      const dist = 48 + Math.random() * 68;
      const dx = Math.round(Math.cos(angle) * dist);
      const dy = Math.round(Math.sin(angle) * dist - 26);
      const rot = Math.round((Math.random() - 0.5) * 320);

      el.style.left = cx + 'px';
      el.style.top = cy + 'px';
      el.style.setProperty('--dx', dx + 'px');
      el.style.setProperty('--dy', dy + 'px');
      el.style.setProperty('--rot', rot + 'deg');
      layer.appendChild(el);
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 920);
    }
  } catch (e) {}
}

function cm_playFanfare() {
  try {
    ensureAudioCtx();
    const ctx = STATE.audioCtx;
    if (!ctx) return;
    const playNotes = () => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const base = ctx.currentTime + 0.14;
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = base + i * 0.085;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + (i === notes.length - 1 ? 0.38 : 0.16));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.42);
      });
    };
    if (ctx.state === 'suspended') {
      ctx.resume().then(playNotes).catch(() => {});
    } else {
      playNotes();
    }
  } catch (e) {}
}

function cm_fxCelebrateBlock() {
  cm_playFanfare();
  try {
    const layer = cm_ensureFxLayer();
    const colors = ['#facc15', '#34d399', '#38bdf8', '#f472b6', '#a78bfa', '#fb923c', '#f87171'];
    const balloons = ['🎈', '🎉', '⭐', '🎊'];

    for (let i = 0; i < 34; i++) {
      const conf = document.createElement('span');
      conf.className = 'cm-fx-confetti';
      conf.style.left = (4 + Math.random() * 92) + 'vw';
      conf.style.background = colors[i % colors.length];
      conf.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
      conf.style.animationDuration = (1.45 + Math.random() * 0.9).toFixed(2) + 's';
      conf.style.setProperty('--sway', Math.round((Math.random() - 0.5) * 110) + 'px');
      layer.appendChild(conf);
      setTimeout(() => { if (conf.parentNode) conf.parentNode.removeChild(conf); }, 2500);
    }

    for (let b = 0; b < 8; b++) {
      const bal = document.createElement('span');
      bal.className = 'cm-fx-balloon';
      bal.textContent = balloons[b % balloons.length];
      bal.style.left = (8 + b * 11.5 + (Math.random() * 4 - 2)) + 'vw';
      bal.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
      bal.style.animationDuration = (1.75 + Math.random() * 0.65).toFixed(2) + 's';
      layer.appendChild(bal);
      setTimeout(() => { if (bal.parentNode) bal.parentNode.removeChild(bal); }, 2600);
    }
  } catch (e) {}
}

/* ===== MOTOR DA BARRINHA AUTOMÁTICA DE 10 SEGUNDOS ===== */
function cm_clearAutoNext() {
  if (CM_AUTO_NEXT.timer) {
    clearInterval(CM_AUTO_NEXT.timer);
    CM_AUTO_NEXT.timer = null;
  }
  CM_AUTO_NEXT.elapsedMs = 0;
  CM_AUTO_NEXT.paused = false;
  CM_AUTO_NEXT.onFire = null;
  CM_AUTO_NEXT.key = '';
}

function cm_renderAutoNextHtml(key) {
  if (!key || CM_AUTO_NEXT.key !== key) return '';
  const remSec = Math.max(0, Math.ceil((CM_AUTO_NEXT.totalMs - CM_AUTO_NEXT.elapsedMs) / 1000));
  const pct = Math.min(100, (CM_AUTO_NEXT.elapsedMs / CM_AUTO_NEXT.totalMs) * 100);
  return (
    '<div id="cmAutoNextWrap" class="auto-next-wrap' + (CM_AUTO_NEXT.paused ? ' paused' : '') + '">' +
      '<div class="auto-next-head">' +
        '<span id="cmAutoNextLabel" class="auto-next-label">' + (CM_AUTO_NEXT.paused ? '⏸ Pausado' : ('⏳ Próxima em ' + remSec + 's...')) + '</span>' +
        '<button type="button" id="cmAutoNextPause" class="ed-btn auto-next-pause" onclick="cm_toggleAutoNextPause()">' + (CM_AUTO_NEXT.paused ? '▶ Retomar' : '⏸ Pausar') + '</button>' +
      '</div>' +
      '<div class="auto-next-bar"><div id="cmAutoNextFill" class="auto-next-fill" style="width:' + pct + '%"></div></div>' +
    '</div>'
  );
}

function cm_startAutoNext(key, onFireFn) {
  cm_clearAutoNext();
  CM_AUTO_NEXT.key = key;
  CM_AUTO_NEXT.elapsedMs = 0;
  CM_AUTO_NEXT.paused = false;
  CM_AUTO_NEXT.onFire = onFireFn;

  CM_AUTO_NEXT.timer = setInterval(() => {
    if (CM_AUTO_NEXT.paused) return;
    CM_AUTO_NEXT.elapsedMs += 100;
    const pct = Math.min(100, (CM_AUTO_NEXT.elapsedMs / CM_AUTO_NEXT.totalMs) * 100);
    const remSec = Math.max(0, Math.ceil((CM_AUTO_NEXT.totalMs - CM_AUTO_NEXT.elapsedMs) / 1000));
    const fillEl = document.getElementById('cmAutoNextFill');
    const lblEl = document.getElementById('cmAutoNextLabel');
    if (fillEl) fillEl.style.width = pct + '%';
    if (lblEl) lblEl.textContent = '⏳ Próxima em ' + remSec + 's...';

    if (CM_AUTO_NEXT.elapsedMs >= CM_AUTO_NEXT.totalMs) {
      const fn = CM_AUTO_NEXT.onFire;
      cm_clearAutoNext();
      if (typeof fn === 'function') fn();
    }
  }, 100);
}

function cm_toggleAutoNextPause() {
  if (!CM_AUTO_NEXT.timer) return;
  CM_AUTO_NEXT.paused = !CM_AUTO_NEXT.paused;
  const wrapEl = document.getElementById('cmAutoNextWrap');
  const lblEl = document.getElementById('cmAutoNextLabel');
  const btnEl = document.getElementById('cmAutoNextPause');
  const remSec = Math.max(0, Math.ceil((CM_AUTO_NEXT.totalMs - CM_AUTO_NEXT.elapsedMs) / 1000));
  if (wrapEl) wrapEl.classList.toggle('paused', CM_AUTO_NEXT.paused);
  if (lblEl) lblEl.textContent = CM_AUTO_NEXT.paused ? '⏸ Pausado' : ('⏳ Próxima em ' + remSec + 's...');
  if (btnEl) btnEl.textContent = CM_AUTO_NEXT.paused ? '▶ Retomar' : '⏸ Pausar';
}

/* ===== ANÉIS CIRCULARES DE PROGRESSO NA SATURAÇÃO (0–100% → ✓ VERDE) ===== */
function cm_setCardRing(cardEl, pct, color) {
  if (!cardEl) return;
  cardEl.classList.add('sat-has-ring');
  const safePct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  const isDone = safePct >= 100;
  const radius = 14;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (safePct / 100) * circ;

  let ring = cardEl.querySelector(':scope > .sat-ring');
  if (!ring) {
    ring = document.createElement('div');
    ring.className = 'sat-ring';
    ring.innerHTML =
      '<svg viewBox="0 0 36 36">' +
        '<circle class="sat-ring-bg" cx="18" cy="18" r="' + radius + '"></circle>' +
        '<circle class="sat-ring-fg" cx="18" cy="18" r="' + radius + '" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + circ.toFixed(2) + '"></circle>' +
      '</svg>' +
      '<span class="sat-ring-txt">0%</span>';
    cardEl.appendChild(ring);
  }

  ring.style.setProperty('--ring-color', color || 'var(--accent)');
  ring.classList.toggle('done', isDone);
  const fg = ring.querySelector('.sat-ring-fg');
  const txt = ring.querySelector('.sat-ring-txt');
  if (fg) fg.setAttribute('stroke-dashoffset', offset.toFixed(2));
  if (txt) txt.textContent = isDone ? '✓' : (safePct + '%');
}

function cm_calcExercisesPct(code) {
  const prog = cm_getLocalProgress(code);
  let done = 0;
  for (let b = 1; b <= 5; b++) {
    if (prog[b] && prog[b].passed) done++;
  }
  try {
    const readAns = JSON.parse(localStorage.getItem('cm_read_gate_fr_' + code) || '{}');
    const d = CM_STATE.readingCache[code] || cm_loadReadingLocalCache(code);
    if (d) {
      const checks = cm_getReadingChecks(d, code);
      let hits = 0;
      checks.forEach((c, i) => { if (readAns[i] === c.answerIdx) hits++; });
      if (checks.length && Math.round((hits / checks.length) * 100) > 85) done++;
    }
  } catch (e) {}
  return Math.round((done / 6) * 100);
}

function cm_updateSatRings() {
  const l = typeof currentLesson === 'function' ? currentLesson() : null;
  const code = l ? l.code : 'L001';

  cm_setCardRing(document.getElementById('cardExercicios'), cm_calcExercisesPct(code), '#10b981');

  let srsTotal = 0;
  let srsDue = 0;
  (STATE.lessons || []).forEach(les => (les.phrases || []).forEach(p => {
    if (p.srs >= 1 && p.srs <= 5) {
      srsTotal++;
      if (typeof isPhraseSrsDue === 'function' && isPhraseSrsDue(p)) srsDue++;
    }
  }));
  const cinItems = typeof getCinemaSrsItems === 'function' ? getCinemaSrsItems() : [];
  cinItems.forEach(c => {
    srsTotal++;
    if ((Number(c.srs) || 1) <= 3) srsDue++;
  });
  const srsPct = srsDue === 0 ? 100 : (srsTotal > 0 ? Math.max(5, Math.round(((srsTotal - srsDue) / srsTotal) * 100)) : 0);
  cm_setCardRing(document.getElementById('cardSrsGeral'), srsPct, '#8b5cf6');

  const podCard = document.querySelector('#viewSat [onclick*="openLadoB"], #viewSat .lb-banner, #cardLadoB');
  const cinCard = document.querySelector('#viewSat [onclick*="openCinema"], #viewSat .cin-banner, #cardCinema');
  const items = (STATE && Array.isArray(STATE.ladoBItems)) ? STATE.ladoBItems : [];
  const matchItem = items.find(it => String(it.code || '').toUpperCase() === String(code || '').toUpperCase());

  if (podCard) {
    let podPct = 0;
    if (matchItem) {
      let tot = 0;
      let ok = 0;
      if (matchItem.podcastFileId) { tot++; if (matchItem.podcastHeard) ok++; }
      if (matchItem.musicFileId) { tot++; if (matchItem.musicHeard) ok++; }
      podPct = tot > 0 ? Math.round((ok / tot) * 100) : 0;
    }
    cm_setCardRing(podCard, podPct, '#d97706');
  }

  if (cinCard) {
    const cinPct = (matchItem && matchItem.videoId && matchItem.videoWatched) ? 100 : 0;
    cm_setCardRing(cinCard, cinPct, '#ec4899');
  }

  if (typeof renderDeepView === 'function') renderDeepView();
}

(function cm_bootstrap() {
  document.addEventListener('pointerdown', (e) => {
    if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      CM_FX.lastX = e.clientX;
      CM_FX.lastY = e.clientY;
    }
  }, { passive: true });

  const tutorSub = document.getElementById('tutorBannerSub');
  if (tutorSub) tutorSub.textContent = 'Gemini • Claude';

  const heroGrid = document.querySelector('#viewSat .hero-grid');
  if (heroGrid && !document.getElementById('cardExercicios')) {
    heroGrid.insertAdjacentHTML('beforeend',
      '<div id="cardExercicios" class="hero-card ex-banner" onclick="cm_openExercisesView()">' +
        '<div class="hero-head"><div class="ex-ico">🎯</div><div class="tutor-title">Exercícios</div></div>' +
        '<div class="tutor-sub">11 pílulas • 10q</div>' +
      '</div>' +
      '<div id="cardSrsGeral" class="hero-card srsg-banner" onclick="cm_openSrsGlobalView()">' +
        '<div class="hero-head"><div class="srsg-ico">🧠</div><div class="tutor-title">SRS Geral</div></div>' +
        '<div class="tutor-sub" id="srsGlobalBannerSub">Revisão global</div>' +
      '</div>' +
      '<div id="cardBoletim" class="hero-card bol-banner" onclick="cm_openBoletimView()">' +
        '<div class="hero-head"><div class="bol-ico">📊</div><div class="tutor-title">Boletim</div></div>' +
        '<div class="tutor-sub">Telemetria A0→A1</div>' +
      '</div>'
    );
  }

  const appEl = document.querySelector('.app');
  if (appEl && !document.getElementById('viewExercises')) {
    appEl.insertAdjacentHTML('beforeend',
      '<div id="viewExercises" class="view">' +
        '<div class="tutor-top">' +
          '<button class="t-back" id="btnExBack" onclick="cm_handleExBack()">← Deep</button>' +
          '<div class="ex-head-title" id="exHeadTitle">🎯 Exercícios</div>' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="t-back" id="btnExReset" onclick="cm_resetLocalBlocks()" title="Zerar progresso local dos Blocos 1–5">🔄</button>' +
            '<button class="t-back cm-theme-ico" onclick="toggleTheme()">☀️</button>' +
          '</div>' +
        '</div>' +
        '<div class="ex-blocks-strip" id="exBlocksStrip">' +
          '<button class="blk-pill active" data-b="1" onclick="cm_selectExBlock(1)"></button>' +
          '<button class="blk-pill" data-b="2" onclick="cm_selectExBlock(2)"></button>' +
          '<button class="blk-pill" data-b="3" onclick="cm_selectExBlock(3)"></button>' +
          '<button class="blk-pill" data-b="4" onclick="cm_selectExBlock(4)"></button>' +
          '<button class="blk-pill" data-b="5" onclick="cm_selectExBlock(5)"></button>' +
          '<button class="blk-pill" data-b="6" onclick="cm_selectExBlock(6)"></button>' +
          '<button class="blk-pill" data-b="7" onclick="cm_selectExBlock(7)"></button>' +
          '<button class="blk-pill drill-pill" data-b="9" onclick="cm_selectExBlock(9)"></button>' +
          '<button class="blk-pill verbs-pill" data-b="11" onclick="cm_selectExBlock(11)"></button>' +
          '<button class="blk-pill pattern-pill" data-b="10" onclick="cm_selectExBlock(10)"></button>' +
          '<button class="blk-pill challenge-pill" data-b="8" onclick="cm_selectExBlock(8)"></button>' +
        '</div>' +
        '<div id="exBody" class="ex-body"></div>' +
      '</div>' +

      '<div id="viewSrsGlobal" class="view">' +
        '<div class="tutor-top">' +
          '<button class="t-back" onclick="cm_returnHome()">← Saturação</button>' +
          '<div class="srsg-head-title">🧠 SRS Geral • Flashcard</div>' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="t-back" id="btnSrsGMode" onclick="cm_cycleSrsGlobalFilter()">🔥 Vencidas</button>' +
            '<button class="t-back cm-theme-ico" onclick="toggleTheme()">☀️</button>' +
          '</div>' +
        '</div>' +
        '<div id="srsGlobalBody" class="srsg-body"></div>' +
      '</div>' +

      '<div id="viewBoletim" class="view">' +
        '<div class="tutor-top">' +
          '<button class="t-back" onclick="cm_returnHome()">← Saturação</button>' +
          '<div class="bol-head-title">📊 Boletim Geral • A0 → A1</div>' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="t-back" onclick="cm_loadBoletimData(true)">🔄</button>' +
            '<button class="t-back cm-theme-ico" onclick="toggleTheme()">☀️</button>' +
          '</div>' +
        '</div>' +
        '<div class="bol-tabs">' +
          '<button class="bol-tab active" id="bolTabMacro" onclick="cm_setBoletimTab(\'macro\')">🌐 Jornada Macro (A0 → A1)</button>' +
          '<button class="bol-tab" id="bolTabLesson" onclick="cm_setBoletimTab(\'lesson\')">🔍 Raio-X da Lição</button>' +
        '</div>' +
        '<div id="bolBody" class="bol-body"></div>' +
      '</div>' +

      '<div id="tutorLaunchModal" class="ai-modal-backdrop" style="display:none" onclick="if(event.target===this)cm_closeTutorModal()">' +
        '<div class="ai-modal-card">' +
          '<span class="ai-modal-badge">✓ Prompt copiado!</span>' +
          '<h3 style="margin:0;font-size:18px;font-weight:900">🎙️ Tutor IA • Roleplay Nativo</h3>' +
          '<p id="tutorPromptMsg" style="margin:0;font-size:13.5px;color:var(--muted);line-height:1.5">Prompt de francês nativo pronto. Escolha a IA abaixo e cole para começar o bate-bola.</p>' +
          '<div class="ai-modal-actions">' +
            '<button type="button" class="ai-modal-btn gemini" onclick="cm_openAiExternal(\'https://gemini.google.com/app\')">🚀 Abrir Gemini</button>' +
            '<button type="button" class="ai-modal-btn claude" onclick="cm_openAiExternal(\'https://claude.ai/new\')">✨ Abrir Claude</button>' +
          '</div>' +
          '<div style="display:flex;gap:8px;justify-content:space-between;align-items:center">' +
            '<button type="button" class="ed-btn" style="flex:1;justify-content:center;min-height:42px" onclick="cm_copyLastTutorPrompt()">📋 Copiar novamente</button>' +
            '<button type="button" class="ed-btn" style="flex:1;justify-content:center;min-height:42px" onclick="cm_closeTutorModal()">Fechar</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  const origSyncTheme = window.syncThemeIcons;
  window.syncThemeIcons = function() {
    if (typeof origSyncTheme === 'function') origSyncTheme();
    const isLight = document.body.classList.contains('light');
    document.querySelectorAll('.cm-theme-ico').forEach(el => { el.textContent = isLight ? '🌙' : '☀️'; });
  };
  window.syncThemeIcons();

  const origRenderAll = window.renderAll;
  window.renderAll = function() {
    if (typeof origRenderAll === 'function') origRenderAll();
    cm_updateGlobalSrsBadge();
    cm_updateSatRings();
  };

  window.openTutorView = cm_launchTutorGemini;
  window.cm_openExercises = cm_openExercisesView;
  window.cm_openSrsGeral = cm_openSrsGlobalView;
  window.cm_openBoletim = cm_openBoletimView;
})();

/* ===== PROGRESSO LOCAL GAMIFICADO (BLOCOS 1–5) ===== */
function cm_getLocalProgKey(code) {
  return 'cm_v5_prog_fr_' + (code || 'L001');
}

function cm_getLocalProgress(code) {
  try {
    return JSON.parse(localStorage.getItem(cm_getLocalProgKey(code)) || '{}');
  } catch (e) {
    return {};
  }
}

function cm_saveBlockResult(code, blockNum, pct) {
  const prog = cm_getLocalProgress(code);
  const prevPassed = Boolean(prog[blockNum] && prog[blockNum].passed);
  const passed = pct >= 85;
  prog[blockNum] = {
    pct: Math.max(pct, (prog[blockNum] && prog[blockNum].pct) || 0),
    passed: prevPassed || passed
  };
  localStorage.setItem(cm_getLocalProgKey(code), JSON.stringify(prog));
  cm_renderExStrip();
  cm_updateSatRings();
  if (passed) {
    cm_fxCelebrateBlock();
    if (!prevPassed && blockNum < 6) {
      showToast('🔓 Parabéns! ' + pct + '% — Bloco ' + (blockNum + 1) + ' desbloqueado!');
    }
  }
}

function cm_resetLocalBlocks() {
  const l = currentLesson(), code = l ? l.code : 'L001';
  if (!confirm('Zerar o progresso local dos Blocos 1–5 de ' + code + ' para treinar do zero?')) return;
  cm_clearAutoNext();
  cm_patStop();
  cm_verbStop(false);
  localStorage.removeItem(cm_getLocalProgKey(code));
  CM_STATE.b1 = CM_STATE.b2 = CM_STATE.b3 = CM_STATE.b4 = CM_STATE.b5 = null;
  CM_STATE.exBlock = 1;
  CM_STATE.exListOpen = true;
  cm_syncExLayout();
  cm_renderExStrip();
  cm_updateSatRings();
  showToast('🔄 Blocos 1–5 de ' + code + ' zerados!');
}

/* ===== BARRA 1–10 + HISTÓRICO COMPACTO DA RODADA ===== */
function cm_renderRoundDots(items, activeIdx, onTapExpr) {
  return (
    '<div class="b-dots-bar">' +
      items.map((it, i) => {
        const answered = (it.chosen !== undefined && it.chosen !== null) ||
          (typeof it.chosenIdx === 'number' && it.chosenIdx !== -1) ||
          Boolean(it.checked) ||
          Boolean(it.spoken);
        let cls = 'b-dot';
        if (i === activeIdx) cls += ' current';
        if (answered) cls += it.ok ? ' ok' : ' err';
        const clickAttr = onTapExpr ? (' onclick="cm_clearAutoNext();' + onTapExpr.replace('__I__', String(i)) + '"') : '';
        return '<button type="button" class="' + cls + '"' + clickAttr + ' title="Item ' + (i + 1) + '">' + (i + 1) + '</button>';
      }).join('') +
    '</div>'
  );
}

function cm_renderRoundHistory(stateObj, getLabelFn) {
  if (!stateObj || !Array.isArray(stateObj.items)) return '';
  const rows = [];
  stateObj.items.forEach((it, i) => {
    const answered = (it.chosen !== undefined && it.chosen !== null) ||
      (typeof it.chosenIdx === 'number' && it.chosenIdx !== -1) ||
      Boolean(it.checked) ||
      Boolean(it.spoken);
    if (!answered || i === stateObj.idx) return;
    const ph = it.phrase || it.target;
    const sayText = ph ? getTargetText(ph) : '';
    rows.push(
      '<div class="b-hist-row ' + (it.ok ? 'ok' : 'err') + '">' +
        '<span class="b-hist-badge">' + (it.ok ? '✓' : '✕') + ' #' + (i + 1) + '</span>' +
        '<span class="b-hist-txt">' + escapeHtml(getLabelFn(it, i)) + '</span>' +
        (sayText ? '<button type="button" class="ed-btn b-hist-audio" data-say="' + escapeHtml(sayText) + '" onclick="cm_speakFromBtn(this)">🔊</button>' : '') +
      '</div>'
    );
  });
  if (!rows.length) return '';
  return (
    '<div class="b-hist-box">' +
      '<div class="b-hist-title">Histórico desta rodada</div>' +
      rows.join('') +
    '</div>'
  );
}

/* ===== UTILITÁRIOS DE SOM, ÁUDIO E FALA ===== */
function cm_playFxTone(ok) {
  if (ok) cm_fxBurstOk();
  try {
    ensureAudioCtx();
    const ctx = STATE.audioCtx;
    if (!ctx) return;
    const fire = () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = ok ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(ok ? 740 : 240, now);
      osc.frequency.exponentialRampToValueAtTime(ok ? 1040 : 175, now + (ok ? 0.08 : 0.14));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(ok ? 0.22 : 0.16, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (ok ? 0.18 : 0.22));
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.24);
    };
    if (ctx.state === 'suspended') {
      ctx.resume().then(fire).catch(() => {});
    } else {
      fire();
    }
  } catch (e) {}
}

function cm_speakQuick(text, rate) {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const clean = String(text || '').replace(/\([^)]*\)/g, '').trim();
    if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'fr-FR';
    u.rate = rate || 0.94;
    if (typeof pickBestFrenchVoice === 'function') {
      const v = pickBestFrenchVoice();
      if (v) u.voice = v;
    }
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

function cm_speakFromBtn(btn) {
  if (!btn) return;
  cm_speakQuick(btn.getAttribute('data-say') || '', Number(btn.getAttribute('data-rate')) || 0.92);
}

function cm_playPhraseClip(phrase, rate) {
  if (!phrase) return;
  clearTimeout(CM_STATE.clipStopTimer);
  const spd = rate || 1.0;

  if (STATE.audioReady && STATE.satAudioEl && typeof phrase.start === 'number' && typeof phrase.end === 'number' && phrase.end > phrase.start) {
    try {
      const el = STATE.satAudioEl;
      el.pause();
      if (typeof applyPlaybackSpeed === 'function') applyPlaybackSpeed(el, spd);
      else el.playbackRate = spd;

      const startSec = Math.max(0, phrase.start - 0.15);
      const endSec = phrase.end + 0.10;
      el.currentTime = startSec;

      const scheduleStop = () => {
        const ms = Math.max(450, ((endSec - startSec) / spd) * 1000 + 120);
        CM_STATE.clipStopTimer = setTimeout(() => {
          try { el.pause(); } catch (e) {}
        }, ms);
      };

      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(scheduleStop).catch(() => cm_speakQuick(getTargetText(phrase), spd));
      } else {
        scheduleStop();
      }
      return;
    } catch (e) {}
  }
  cm_speakQuick(getTargetText(phrase), spd === 1.0 ? 0.94 : spd);
}

function cm_shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
  }
  return copy;
}

function cm_normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cm_stopB5Mic() {
  if (CM_STATE.b5Rec) {
    try { CM_STATE.b5Rec.stop(); } catch (e) {}
    CM_STATE.b5Rec = null;
  }
  CM_STATE.b5Listening = false;
}

function cm_patStop(keepFlags) {
  CM_PAT_AUDIO.token++;
  CM_PAT_AUDIO.playing = false;
  CM_STATE.patternBasePlaying = false;
  if (CM_PAT_AUDIO.timer) {
    clearTimeout(CM_PAT_AUDIO.timer);
    CM_PAT_AUDIO.timer = null;
  }
  if (CM_PAT_AUDIO.el) {
    try {
      CM_PAT_AUDIO.el.onended = null;
      CM_PAT_AUDIO.el.onerror = null;
      CM_PAT_AUDIO.el.pause();
    } catch (e) {}
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  if (!keepFlags) {
    CM_STATE.patternLoop = false;
    CM_STATE.patternMarathon = false;
    CM_STATE.patternRepCount = 0;
    CM_STATE.patternStatus = 'Pronto';
  }
}

function cm_verbStop(keepLoopFlags) {
  CM_VERB_AUDIO.token++;
  CM_VERB_AUDIO.playing = false;
  CM_STATE.verbsPlayingKey = '';
  if (CM_VERB_AUDIO.timer) {
    clearTimeout(CM_VERB_AUDIO.timer);
    CM_VERB_AUDIO.timer = null;
  }
  if (CM_VERB_AUDIO.el) {
    try {
      CM_VERB_AUDIO.el.onended = null;
      CM_VERB_AUDIO.el.onerror = null;
      CM_VERB_AUDIO.el.pause();
    } catch (e) {}
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  if (!keepLoopFlags) {
    CM_STATE.verbsLoopAnchor = false;
    CM_STATE.verbsLoopTenseId = '';
  }
  document.querySelectorAll('#exBody .vb-row-card.playing').forEach(el => el.classList.remove('playing'));
}

function cm_stopReadingAudio(keepLoopFlag) {
  cm_clearAutoNext();
  cm_stopB5Mic();
  cm_patStop();
  cm_verbStop(false);
  CM_READ_AUDIO.token++;
  CM_READ_AUDIO.playing = false;
  if (!keepLoopFlag) CM_STATE.readingLoop = false;
  clearTimeout(CM_STATE.clipStopTimer);
  if (CM_READ_AUDIO.timer) {
    clearInterval(CM_READ_AUDIO.timer);
    clearTimeout(CM_READ_AUDIO.timer);
    CM_READ_AUDIO.timer = null;
  }
  if (CM_READ_AUDIO.el) {
    try {
      CM_READ_AUDIO.el.onended = null;
      CM_READ_AUDIO.el.onerror = null;
      CM_READ_AUDIO.el.pause();
    } catch (e) {}
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  document.querySelectorAll('#exBody .ed-span, #exBody .ed-pt-span').forEach(s => s.classList.remove('active-spot'));
  const loopBtn = document.getElementById('btnReadLoop');
  if (loopBtn && !keepLoopFlag) loopBtn.classList.remove('on');
}

function cm_highlightReadingSpan(index) {
  const frSpans = document.querySelectorAll('#exBody .ed-span');
  const ptSpans = document.querySelectorAll('#exBody .ed-pt-span');
  frSpans.forEach((s, i) => s.classList.toggle('active-spot', CM_STATE.readingSpot && i === index));
  ptSpans.forEach((s, i) => s.classList.toggle('active-spot', CM_STATE.readingSpot && i === index));
  if (frSpans[index]) {
    try { frSpans[index].scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
  }
}

function cm_pcm16ToWavUrl(base64Data, mimeType) {
  const bin = atob(base64Data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  const m = String(mimeType || '').toLowerCase();
  if (m.indexOf('pcm') === -1 && m.indexOf('l16') === -1) {
    return URL.createObjectURL(new Blob([bytes], { type: mimeType || 'audio/wav' }));
  }
  const rateMatch = m.match(/rate=(\d+)/);
  const sr = rateMatch ? Number(rateMatch[1]) : 24000;
  const buf = new ArrayBuffer(44 + bytes.length);
  const view = new DataView(buf);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + bytes.length, true);
  writeStr(8, 'WAVE'); writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sr, true); view.setUint32(28, sr * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, bytes.length, true);
  new Uint8Array(buf, 44).set(bytes);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

function cm_fetchReadingSegment(text) {
  const key = String(text || '').trim();
  if (!key) return Promise.resolve(null);

  const entry = CM_READ_AUDIO.cache[key];
  if (entry) {
    if (entry.status === 'ready') return Promise.resolve(entry.url);
    if (entry.status === 'loading') return entry.promise;
  }

  const prom = new Promise(resolve => {
    google.script.run
      .withSuccessHandler(res => {
        if (res && res.ok && res.base64) {
          const url = cm_pcm16ToWavUrl(res.base64, res.mime);
          CM_READ_AUDIO.cache[key] = { status: 'ready', url: url };
          resolve(url);
        } else {
          delete CM_READ_AUDIO.cache[key];
          resolve(null);
        }
      })
      .withFailureHandler(() => {
        delete CM_READ_AUDIO.cache[key];
        resolve(null);
      })
      .am_synthesizeGermanAudio(key);
  });

  CM_READ_AUDIO.cache[key] = { status: 'loading', promise: prom };
  return prom;
}

function cm_speakReadingFallback(text, onDone, rate) {
  if (!('speechSynthesis' in window)) {
    if (typeof onDone === 'function') onDone();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text || '').trim());
    u.lang = 'fr-FR';
    u.rate = rate || 0.94;
    if (typeof pickBestFrenchVoice === 'function') {
      const v = pickBestFrenchVoice();
      if (v) u.voice = v;
    }
    u.onend = () => { if (typeof onDone === 'function') onDone(); };
    u.onerror = () => { if (typeof onDone === 'function') onDone(); };
    window.speechSynthesis.speak(u);
  } catch (e) {
    if (typeof onDone === 'function') onDone();
  }
}

function cm_toggleReadingLoop() {
  CM_STATE.readingLoop = !CM_STATE.readingLoop;
  const btn = document.getElementById('btnReadLoop');
  if (btn) btn.classList.toggle('on', CM_STATE.readingLoop);
  if (CM_STATE.readingLoop && !CM_READ_AUDIO.playing) {
    cm_playReadingNeural(0);
  } else if (!CM_STATE.readingLoop) {
    showToast('🔁 Looping da leitura desativado');
  }
}

function cm_playReadingNeural(startIdx) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.readingCache[code];
  if (!d) return;

  const chosen = CM_STATE.readingChoice === 'B' ? d.optionB : d.optionA;
  const segments = (d.paragraphs || []).map(p => String(p.target || '').replace(/\s*\n+\s*/g, ' ').trim()).filter(Boolean);
  if (chosen && chosen.endingTarget) segments.push(String(chosen.endingTarget).replace(/\s*\n+\s*/g, ' ').trim());
  if (!segments.length) return;

  cm_stopReadingAudio(true);
  const tok = ++CM_READ_AUDIO.token;
  CM_READ_AUDIO.spans = segments;
  CM_READ_AUDIO.idx = Math.max(0, Math.min(segments.length - 1, Number(startIdx) || 0));
  CM_READ_AUDIO.playing = true;

  const statusEl = document.getElementById('readAudioStatus');
  if (statusEl) statusEl.textContent = '✨ Preparando leitura fluida...';

  for (let p = CM_READ_AUDIO.idx; p < Math.min(segments.length, CM_READ_AUDIO.idx + 3); p++) {
    cm_fetchReadingSegment(segments[p]);
  }

  const runSegment = (i) => {
    if (tok !== CM_READ_AUDIO.token || !CM_READ_AUDIO.playing) return;
    if (i >= segments.length) {
      if (CM_STATE.readingLoop) {
        CM_READ_AUDIO.timer = setTimeout(() => {
          if (tok === CM_READ_AUDIO.token && CM_READ_AUDIO.playing && CM_STATE.readingLoop) {
            runSegment(0);
          }
        }, 700);
        return;
      }
      cm_stopReadingAudio(false);
      if (statusEl) statusEl.textContent = '✅ Leitura concluída';
      return;
    }

    CM_READ_AUDIO.idx = i;
    cm_highlightReadingSpan(i);

    if (i + 1 < segments.length) cm_fetchReadingSegment(segments[i + 1]);
    if (i + 2 < segments.length) cm_fetchReadingSegment(segments[i + 2]);

    const cached = CM_READ_AUDIO.cache[String(segments[i]).trim()];
    if (statusEl) {
      statusEl.textContent = (cached && cached.status === 'ready')
        ? ('✨ Lendo (' + (i + 1) + '/' + segments.length + ')' + (CM_STATE.readingLoop ? ' 🔁' : ''))
        : ('⏳ Carregando (' + (i + 1) + '/' + segments.length + ')...');
    }

    cm_fetchReadingSegment(segments[i]).then(url => {
      if (tok !== CM_READ_AUDIO.token || !CM_READ_AUDIO.playing) return;

      if (!url) {
        if (statusEl) statusEl.textContent = '🔊 Voz local (' + (i + 1) + '/' + segments.length + ')';
        cm_speakReadingFallback(segments[i], () => {
          if (tok === CM_READ_AUDIO.token && CM_READ_AUDIO.playing) runSegment(i + 1);
        });
        return;
      }

      if (statusEl) statusEl.textContent = '✨ Lendo (' + (i + 1) + '/' + segments.length + ')' + (CM_STATE.readingLoop ? ' 🔁' : '');
      const el = CM_READ_AUDIO.el || new Audio();
      CM_READ_AUDIO.el = el;
      el.onended = () => {
        if (tok === CM_READ_AUDIO.token && CM_READ_AUDIO.playing) runSegment(i + 1);
      };
      el.onerror = () => {
        if (tok === CM_READ_AUDIO.token && CM_READ_AUDIO.playing) runSegment(i + 1);
      };
      el.src = url;
      el.play().catch(() => {
        if (tok === CM_READ_AUDIO.token && CM_READ_AUDIO.playing) runSegment(i + 1);
      });
    });
  };

  runSegment(CM_READ_AUDIO.idx);
}

function cm_returnHome() {
  cm_stopReadingAudio();
  hideAllViews();
  document.getElementById('viewSat').classList.add('active');
  syncRecButton();
  renderAll();
  cm_updateSatRings();
}

/* ===== CARD 1: TUTOR IA (MODAL PRIMEIRO + GEMINI / CLAUDE + NATIVO FR) ===== */
function cm_launchTutorGemini() {
  const l = currentLesson();
  if (!l) { showToast('Aguarde as lições carregarem.'); return; }
  const dialogos = l.phrases.map(p => '- ' + getTargetText(p)).join('\n');
  const prompt =
    'Você é um falante nativo da França (francês metropolitano/parisiense autêntico), atuando como parceiro de conversação em um roleplay interativo e dinâmico. Use exclusivamente sotaque, pronúncia, ritmo e entonação 100% nativos da França — sem nenhum sotaque estrangeiro ou brasileiro, soando como um francês falando naturalmente no dia a dia.\n\n' +
    'CONTEXTO DA LIÇÃO ATUAL:\n' +
    'Curso: Parisien Quotidien • Lição ' + l.code + '\n' +
    'Diálogos e vocabulário de referência:\n' + dialogos + '\n\n' +
    'REGRAS DO BATE-BOLA (SIGA RIGOROSAMENTE):\n' +
    '1. Idioma exclusivo: Fale APENAS em francês durante toda a conversa. Não traduza, não dê dicas de resposta e não explique gramática no meio do diálogo.\n' +
    '2. Vocabulário fechado: Baseie suas falas e perguntas estritamente nas estruturas, expressões e situações dos diálogos acima (nível compatível com a lição atual).\n' +
    '3. Fluxo contínuo (nunca deixe no vácuo): A cada resposta minha, reaja de forma natural e curta (1 a 2 frases) e emende IMEDIATAMENTE uma nova pergunta ou provocação do contexto para manter o bate-bola vivo.\n' +
    '4. Sem correções no meio: Se eu errar algo, não me corrija na hora e não quebre o personagem — apenas continue a conversa naturalmente (guarde os erros para o final).\n' +
    '5. Encerramento e Feedback: Assim que eu escrever ou disser "fim", encerre o roleplay, mude para o português e me entregue um feedback objetivo contendo:\n' +
    '   - O que eu acertei bem;\n' +
    '   - Os erros que cometi (com a forma correta e natural em francês);\n' +
    '   - Uma nota de 0 a 10 para a minha fluidez na lição.\n' +
    '   - Ao final, inclua exatamente este bloco de resumo para eu salvar no meu diário:\n' +
    '[DIARIO]\n' +
    'Nota: X.X/10\n' +
    'Acertos: resumo curto\n' +
    'Erros: resumo curto\n' +
    'Foco: principal ponto de melhoria\n' +
    '[/DIARIO]\n\n' +
    'Comece agora iniciando a cena com a primeira fala/pergunta em francês, curta e direta.';

  CM_STATE.lastTutorPrompt = prompt;
  startSessionRec(false);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(prompt).catch(() => {});
  }
  const msgEl = document.getElementById('tutorPromptMsg');
  if (msgEl) {
    msgEl.innerHTML =
      'Prompt nativo da <b>' + escapeHtml(l.code) + '</b> (' + l.phrases.length + ' frases) copiado com bloco <b>[DIARIO]</b>. Escolha sua IA abaixo e, ao terminar, volte e toque em <b>Registrar Feedback</b>.';
  }
  const modal = document.getElementById('tutorLaunchModal');
  if (modal) modal.style.display = 'flex';
}

function cm_closeTutorModal() {
  const modal = document.getElementById('tutorLaunchModal');
  if (modal) modal.style.display = 'none';
}

function cm_openAiExternal(url) {
  cm_closeTutorModal();
  try { window.open(url, '_blank', 'noopener'); } catch (e) {}
}

function cm_copyLastTutorPrompt() {
  if (!CM_STATE.lastTutorPrompt || !navigator.clipboard) return;
  navigator.clipboard.writeText(CM_STATE.lastTutorPrompt)
    .then(() => showToast('📋 Prompt copiado!'))
    .catch(() => {});
}

/* ===== CACHE LOCAL PARA LEITURA (BLOCO 6) E VERBOS (PÍLULA 11) ===== */
function cm_loadReadingLocalCache(code) {
  try {
    const raw = localStorage.getItem('cm_read_cache_fr_v57_' + code);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function cm_saveReadingLocalCache(code, data) {
  try {
    localStorage.setItem('cm_read_cache_fr_v57_' + code, JSON.stringify(data));
  } catch (e) {}
}

function cm_loadVerbsLocalCache(code) {
  try {
    const raw = localStorage.getItem('cm_verbs_cache_fr_v57_' + code);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function cm_saveVerbsLocalCache(code, data) {
  try {
    localStorage.setItem('cm_verbs_cache_fr_v57_' + code, JSON.stringify(data));
  } catch (e) {}
}

/* ===== CARD 4: EXERCÍCIOS (11 PÍLULAS EM GRADE 2×6 + 10 EXERCÍCIOS POR BLOCO) ===== */
function cm_isExBlockUnlocked(b) {
  if (b === 1 || b === 7 || b === 8 || b === 9 || b === 10 || b === 11) return true;
  const l = currentLesson(), code = l ? l.code : 'L001';
  const prog = cm_getLocalProgress(code);
  for (let prev = 1; prev < b; prev++) {
    if (!prog[prev] || !prog[prev].passed) return false;
  }
  return true;
}

function cm_syncExLayout() {
  const strip = document.getElementById('exBlocksStrip');
  const body = document.getElementById('exBody');
  const backBtn = document.getElementById('btnExBack');
  if (strip) strip.classList.toggle('collapsed', !CM_STATE.exListOpen);
  if (body) body.style.display = CM_STATE.exListOpen ? 'none' : '';
  if (backBtn) backBtn.textContent = CM_STATE.exListOpen ? '← Deep' : '← Pílulas';
}

function cm_handleExBack() {
  cm_stopReadingAudio();
  if (!CM_STATE.exListOpen) {
    CM_STATE.exListOpen = true;
    cm_syncExLayout();
    cm_renderExStrip();
    return;
  }
  if (typeof openDeepView === 'function') openDeepView();
  else cm_returnHome();
}

function cm_openExercisesView() {
  stopAudio(); pauseLadoBAudio(); clearCinemaPlayer(); startSessionRec(false);
  hideAllViews();
  document.getElementById('viewExercises').classList.add('active');
  const l = currentLesson();
  document.getElementById('exHeadTitle').textContent = '🎯 Exercícios • ' + (l ? l.code : 'L001');
  if (!cm_isExBlockUnlocked(CM_STATE.exBlock)) CM_STATE.exBlock = 1;
  CM_STATE.exListOpen = true;
  cm_syncExLayout();
  cm_renderExStrip();
}

function cm_selectExBlock(b) {
  if (!cm_isExBlockUnlocked(b)) {
    cm_playFxTone(false);
    if (b === 5) {
      showToast('🔒 Bloqueado! Complete todos os 10 pares do Bloco 4 (Memória) para desbloquear o Bloco 5.');
    } else {
      showToast('🔒 Bloqueado! Faça ≥ 85% no Bloco ' + (b - 1) + ' para desbloquear o Bloco ' + b + '.');
    }
    return;
  }
  cm_stopReadingAudio();
  CM_STATE.exBlock = b;
  CM_STATE.exListOpen = false;
  cm_syncExLayout();
  cm_renderExStrip();
  cm_loadCurrentExBlock(false);
}

function cm_renderExStrip() {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const prog = cm_getLocalProgress(code);
  const meta = {
    1:  { n: 1,  title: 'Bate-Bola Auditivo (V/F)', sub: '10q • Reflexo auditivo' },
    2:  { n: 2,  title: 'Radar de Ouvido',          sub: '10q • Palavra-alvo no áudio' },
    3:  { n: 3,  title: 'Fatiar a Fala',            sub: '10q • Separar frase grudada' },
    4:  { n: 4,  title: 'Memória Auditiva',         sub: '10 pares • Áudio ↔ PT' },
    5:  { n: 5,  title: 'Eco & Pronúncia',          sub: '10q • Shadowing FR-FR' },
    6:  { n: 6,  title: 'Leitura Editorial',        sub: 'FR/PT • Holofote duplo' },
    7:  { n: 7,  title: 'Gramática & Raio-X',       sub: 'Explicação + Praticar' },
    9:  { n: 8,  title: 'Treino Gramática',         sub: 'Bateria intensiva (10q)' },
    11: { n: 9,  title: 'Pílula de Verbos',         sub: '2 verbos × 4 tempos FR' },
    10: { n: 10, title: 'Padrões & Looping',        sub: '2 frases × 5 variações' },
    8:  { n: 11, title: 'Desafio Interativo',       sub: '8 mecânicas com áudio real' }
  };
  document.querySelectorAll('#exBlocksStrip .blk-pill').forEach(btn => {
    const b = Number(btn.dataset.b);
    const info = meta[b] || { n: b, title: 'Pílula ' + b, sub: '' };
    const unlocked = cm_isExBlockUnlocked(b);
    const passed = b <= 5 && Boolean(prog[b] && prog[b].passed);
    btn.classList.toggle('active', b === CM_STATE.exBlock && !CM_STATE.exListOpen);
    btn.classList.toggle('locked', !unlocked);
    btn.classList.toggle('passed', passed);
    const statusTxt = passed ? '✓ Concluído' : (!unlocked ? '🔒 ≥85%' : '▶ Abrir');
    btn.innerHTML =
      '<span class="blk-num-badge">' + (passed ? '✓' : info.n) + '</span>' +
      '<div class="blk-text-col">' +
        '<div class="blk-title">' + info.title + '</div>' +
        '<div class="blk-sub">' + info.sub + ' • ' + statusTxt + '</div>' +
      '</div>';
  });
}

function cm_loadCurrentExBlock(forceRefresh) {
  cm_clearAutoNext();
  cm_patStop();
  cm_verbStop(false);
  const l = currentLesson(), code = l ? l.code : 'L001', body = document.getElementById('exBody');
  if (CM_STATE.exBlock === 1) { cm_renderBlock1(l, Boolean(forceRefresh)); return; }
  if (CM_STATE.exBlock === 2) { cm_renderBlock2(l, Boolean(forceRefresh)); return; }
  if (CM_STATE.exBlock === 3) { cm_renderBlock3(l, Boolean(forceRefresh)); return; }
  if (CM_STATE.exBlock === 4) { cm_renderBlock4(l, Boolean(forceRefresh)); return; }
  if (CM_STATE.exBlock === 5) { cm_renderBlock5(l, Boolean(forceRefresh)); return; }

  if (CM_STATE.exBlock === 6) {
    if (!forceRefresh) {
      const mem = CM_STATE.readingCache[code] || cm_loadReadingLocalCache(code);
      if (mem) {
        CM_STATE.readingCache[code] = mem;
        cm_renderReadingBlock(mem, code);
        return;
      }
    }
    body.innerHTML = '<div class="lb-empty">📖 Preparando Crônica Editorial da lição ' + escapeHtml(code) + '...</div>';
    google.script.run
      .withSuccessHandler(res => {
        CM_STATE.readingCache[code] = res.data;
        cm_saveReadingLocalCache(code, res.data);
        cm_renderReadingBlock(res.data, code);
      })
      .withFailureHandler(err => {
        body.innerHTML = '<div class="lb-empty">⚠️ Erro no Bloco 6: ' + escapeHtml(err.message) + '</div>';
      })
      .am_getReadingBlock(code, Boolean(forceRefresh));
  } else if (CM_STATE.exBlock === 7) {
    if (!forceRefresh && CM_STATE.grammarCache[code]) {
      cm_renderGrammarBlock(CM_STATE.grammarCache[code], code);
      return;
    }
    body.innerHTML = '<div class="lb-empty">📘 Preparando Gramática Editorial + Tira-gosto da lição ' + escapeHtml(code) + '...</div>';
    google.script.run
      .withSuccessHandler(res => {
        CM_STATE.grammarCache[code] = res.data;
        CM_STATE.grammarXrayIdx = 0;
        CM_STATE.grammarSubIdx = 0;
        CM_STATE.grammarPractice[code] = { idx: 0, answers: {}, finished: false };
        cm_renderGrammarBlock(res.data, code);
      })
      .withFailureHandler(err => {
        body.innerHTML = '<div class="lb-empty">⚠️ Erro no Bloco 7: ' + escapeHtml(err.message) + '</div>';
      })
      .am_getGrammarBlock(code, Boolean(forceRefresh));
  } else if (CM_STATE.exBlock === 9) {
    if (!forceRefresh && CM_STATE.drillCache[code]) {
      cm_renderGrammarDrill(CM_STATE.drillCache[code], code);
      return;
    }
    body.innerHTML = '<div class="lb-empty">✍️ Montando bateria intensiva de 10 questões gramaticais da lição ' + escapeHtml(code) + '...</div>';
    google.script.run
      .withSuccessHandler(res => {
        CM_STATE.drillCache[code] = res.data;
        CM_STATE.drillState[code] = { idx: 0, answers: {}, finished: false };
        cm_renderGrammarDrill(res.data, code);
      })
      .withFailureHandler(err => {
        body.innerHTML = '<div class="lb-empty">⚠️ Erro no Treino de Gramática: ' + escapeHtml(err.message) + '</div>';
      })
      .am_getGrammarDrill(code, Boolean(forceRefresh));
  } else if (CM_STATE.exBlock === 11) {
    if (!forceRefresh) {
      const mem = CM_STATE.verbsCache[code] || cm_loadVerbsLocalCache(code);
      if (mem && Array.isArray(mem.verbs) && mem.verbs.length) {
        CM_STATE.verbsCache[code] = mem;
        cm_renderVerbsPill(mem, code);
        return;
      }
    }
    body.innerHTML = '<div class="lb-empty">🔤 Sorteando 2 verbos da lição ' + escapeHtml(code) + ' nos 4 tempos essenciais...</div>';
    google.script.run
      .withSuccessHandler(res => {
        CM_STATE.verbsCache[code] = res.data;
        CM_STATE.verbsActiveIdx = 0;
        cm_saveVerbsLocalCache(code, res.data);
        cm_renderVerbsPill(res.data, code);
      })
      .withFailureHandler(err => {
        body.innerHTML = '<div class="lb-empty">⚠️ Erro na Pílula de Verbos: ' + escapeHtml(err.message) + '</div>';
      })
      .am_getVerbsPill(code, Boolean(forceRefresh));
  } else if (CM_STATE.exBlock === 10) {
    if (!forceRefresh && CM_STATE.patternCache[code]) {
      cm_renderPatternBlock(CM_STATE.patternCache[code], code);
      return;
    }
    body.innerHTML = '<div class="lb-empty">🔁 Montando 2 padrões reais × 5 variações (10 frases) da lição ' + escapeHtml(code) + '...</div>';
    google.script.run
      .withSuccessHandler(res => {
        CM_STATE.patternCache[code] = res.data;
        CM_STATE.patternActiveIdx = 0;
        CM_STATE.patternRepCount = 0;
        CM_STATE.patternStatus = res && res.cached ? 'Pronto (cache)' : 'Pronto';
        cm_renderPatternBlock(res.data, code);
      })
      .withFailureHandler(err => {
        body.innerHTML = '<div class="lb-empty">⚠️ Erro em Padrões & Looping: ' + escapeHtml(err.message) + '</div>';
      })
      .am_getPatternDrills(code, Boolean(forceRefresh));
  } else {
    cm_renderChallengeHub(Boolean(forceRefresh));
  }
}

/* ============================================================================
 * 🔤 PÍLULA DE VERBOS (2 VERBOS × 4 TEMPOS EM GRADE 2×2 + LOOPING UNIFICADO)
 * ============================================================================ */
function cm_verbPlaySingle(text, rowKey, onDone) {
  const spd = CM_STATE.verbsSpeed || 1.0;
  const tok = CM_VERB_AUDIO.token;
  CM_STATE.verbsPlayingKey = rowKey || '';
  document.querySelectorAll('#exBody .vb-row-card').forEach(el => {
    el.classList.toggle('playing', el.getAttribute('data-vkey') === CM_STATE.verbsPlayingKey);
  });

  const finish = () => {
    if (tok !== CM_VERB_AUDIO.token) return;
    if (typeof onDone === 'function') {
      onDone();
    } else {
      CM_VERB_AUDIO.playing = false;
      CM_STATE.verbsPlayingKey = '';
      document.querySelectorAll('#exBody .vb-row-card.playing').forEach(el => el.classList.remove('playing'));
    }
  };

  cm_fetchReadingSegment(text).then(url => {
    if (tok !== CM_VERB_AUDIO.token) return;
    if (!url) {
      cm_speakReadingFallback(text, finish, spd === 1.0 ? 0.94 : spd);
      return;
    }
    const el = CM_VERB_AUDIO.el || new Audio();
    CM_VERB_AUDIO.el = el;
    el.onended = finish;
    el.onerror = () => cm_speakReadingFallback(text, finish, spd === 1.0 ? 0.94 : spd);
    el.src = url;
    try {
      if (typeof applyPlaybackSpeed === 'function') applyPlaybackSpeed(el, spd);
      else { el.playbackRate = spd; el.preservesPitch = true; }
    } catch (e) {}
    el.play().catch(() => cm_speakReadingFallback(text, finish, spd === 1.0 ? 0.94 : spd));
  });
}

function cm_verbTapRow(tenseId, rowIdx) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.verbsCache[code];
  const verb = d && d.verbs && d.verbs[CM_STATE.verbsActiveIdx];
  const tense = verb && (verb.tenses || []).find(t => t.id === tenseId);
  const row = tense && tense.rows && tense.rows[rowIdx];
  if (!row) return;
  cm_verbStop(false);
  CM_VERB_AUDIO.playing = true;
  cm_verbPlaySingle(row.spoken || (row.p + ' ' + row.form), tenseId + '_' + rowIdx);
}

function cm_verbPlayAnchor(withLoop) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.verbsCache[code];
  const verb = d && d.verbs && d.verbs[CM_STATE.verbsActiveIdx];
  if (!verb || !verb.anchorFr) return;

  if (withLoop) {
    if (CM_STATE.verbsLoopAnchor) {
      cm_verbStop(false);
      cm_renderVerbsPill(d, code);
      return;
    }
    cm_verbStop(false);
    CM_STATE.verbsLoopAnchor = true;
    cm_renderVerbsPill(d, code);
  } else {
    cm_verbStop(false);
    cm_renderVerbsPill(d, code);
  }

  const tok = ++CM_VERB_AUDIO.token;
  CM_VERB_AUDIO.playing = true;

  const run = () => {
    if (tok !== CM_VERB_AUDIO.token || !CM_VERB_AUDIO.playing) return;
    cm_verbPlaySingle(verb.anchorFr, 'anchor', () => {
      if (tok !== CM_VERB_AUDIO.token) return;
      if (CM_STATE.verbsLoopAnchor) {
        CM_VERB_AUDIO.timer = setTimeout(run, 1100);
      } else {
        CM_VERB_AUDIO.playing = false;
      }
    });
  };
  run();
}

function cm_verbPlayColumn(tenseId, toggleLoopOnly) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.verbsCache[code];
  const verb = d && d.verbs && d.verbs[CM_STATE.verbsActiveIdx];
  const tense = verb && (verb.tenses || []).find(t => t.id === tenseId);
  if (!tense || !tense.rows || !tense.rows.length) return;

  if (toggleLoopOnly) {
    if (CM_STATE.verbsLoopTenseId === tenseId) {
      cm_verbStop(false);
      cm_renderVerbsPill(d, code);
      return;
    }
    cm_verbStop(false);
    CM_STATE.verbsLoopTenseId = tenseId;
    cm_renderVerbsPill(d, code);
  } else {
    cm_verbStop(true);
    CM_STATE.verbsLoopAnchor = false;
    if (CM_STATE.verbsLoopTenseId !== tenseId) CM_STATE.verbsLoopTenseId = '';
    cm_renderVerbsPill(d, code);
  }

  const tok = ++CM_VERB_AUDIO.token;
  CM_VERB_AUDIO.playing = true;
  const rows = tense.rows;

  const runRow = (i) => {
    if (tok !== CM_VERB_AUDIO.token || !CM_VERB_AUDIO.playing) return;
    if (i >= rows.length) {
      if (CM_STATE.verbsLoopTenseId === tenseId) {
        CM_VERB_AUDIO.timer = setTimeout(() => runRow(0), 900);
      } else {
        CM_VERB_AUDIO.playing = false;
        CM_STATE.verbsPlayingKey = '';
        document.querySelectorAll('#exBody .vb-row-card.playing').forEach(el => el.classList.remove('playing'));
      }
      return;
    }
    if (i + 1 < rows.length) {
      cm_fetchReadingSegment(rows[i + 1].spoken || (rows[i + 1].p + ' ' + rows[i + 1].form));
    }
    const txt = rows[i].spoken || (rows[i].p + ' ' + rows[i].form);
    cm_verbPlaySingle(txt, tenseId + '_' + i, () => {
      if (tok !== CM_VERB_AUDIO.token || !CM_VERB_AUDIO.playing) return;
      CM_VERB_AUDIO.timer = setTimeout(() => runRow(i + 1), 650);
    });
  };
  runRow(0);
}

function cm_renderVerbsPill(d, code) {
  const body = document.getElementById('exBody');
  if (!d || !Array.isArray(d.verbs) || !d.verbs.length) {
    body.innerHTML =
      '<div class="ch-card">' +
        '<div class="lb-empty">Nenhum verbo gerado para ' + escapeHtml(code) + '.</div>' +
        '<button type="button" class="ed-btn primary" onclick="cm_loadCurrentExBlock(true)">🔄 Sortear 2 verbos</button>' +
      '</div>';
    return;
  }

  const safeIdx = Math.max(0, Math.min(d.verbs.length - 1, CM_STATE.verbsActiveIdx));
  CM_STATE.verbsActiveIdx = safeIdx;
  const verb = d.verbs[safeIdx];

  body.innerHTML =
    '<div class="vb-wrap">' +
      '<div class="vb-header-card">' +
        '<div class="vb-top-row">' +
          '<div class="vb-title-group">' +
            '<div class="vb-title-line">' +
              '<span class="vb-title">Pílula de Verbos</span>' +
              '<span class="vb-neural-badge">• Áudio Neural</span>' +
            '</div>' +
            '<div style="font-size:12.5px;color:var(--muted)">' + escapeHtml(code) + ' · Parisien Quotidien — 2 verbos sorteados no contexto do diálogo</div>' +
          '</div>' +
          '<div class="vb-controls-right">' +
            '<div class="vb-ctrl-row">' +
              '<div class="vb-speed-group">' +
                '<button type="button" class="vb-spd-btn' + (CM_STATE.verbsSpeed === 0.85 ? ' active' : '') + '" onclick="CM_STATE.verbsSpeed=0.85;cm_renderVerbsPill(CM_STATE.verbsCache[\'' + code + '\'],\'' + code + '\')">0.85x</button>' +
                '<button type="button" class="vb-spd-btn' + (CM_STATE.verbsSpeed === 1.0 ? ' active' : '') + '" onclick="CM_STATE.verbsSpeed=1.0;cm_renderVerbsPill(CM_STATE.verbsCache[\'' + code + '\'],\'' + code + '\')">1.0x</button>' +
              '</div>' +
              '<button type="button" class="ed-btn' + (CM_STATE.verbsShowPt ? ' on' : '') + '" onclick="CM_STATE.verbsShowPt=!CM_STATE.verbsShowPt;cm_renderVerbsPill(CM_STATE.verbsCache[\'' + code + '\'],\'' + code + '\')">👁 Tradução PT</button>' +
              '<button type="button" class="ed-btn" onclick="cm_verbStop(false);cm_loadCurrentExBlock(true)" title="Sortear novos verbos/âncoras">🔄</button>' +
            '</div>' +
            '<div class="vb-verb-tabs">' +
              d.verbs.map((v, i) =>
                '<button type="button" class="vb-verb-tab' + (i === safeIdx ? ' active' : '') + '" onclick="cm_verbStop(false);CM_STATE.verbsActiveIdx=' + i + ';cm_renderVerbsPill(CM_STATE.verbsCache[\'' + code + '\'],\'' + code + '\')">' + (i + 1) + '. ' + escapeHtml(v.infinitive) + '</button>'
              ).join('') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="vb-anchor-box">' +
          '<div>' +
            '<div class="vb-anchor-kicker">CONTEXTO · ' + escapeHtml(code) + ' · ' + escapeHtml(verb.infinitive.toUpperCase()) + ' (' + escapeHtml(verb.pt || '') + ')</div>' +
            '<div class="vb-anchor-fr">“' + escapeHtml(verb.anchorFr || '') + '”</div>' +
            '<div class="vb-anchor-pt' + (CM_STATE.verbsShowPt ? '' : ' hidden-pt') + '">' + escapeHtml(verb.anchorPt || '') + '</div>' +
          '</div>' +
          '<div class="vb-anchor-actions">' +
            '<button type="button" class="ed-btn primary" onclick="cm_verbPlayAnchor(false)">🔊 Ouvir âncora</button>' +
            '<button type="button" class="ed-loop-btn' + (CM_STATE.verbsLoopAnchor ? ' on' : '') + '" title="Looping da frase-âncora" onclick="cm_verbPlayAnchor(true)">🔁</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="vb-tenses-grid">' +
        (verb.tenses || []).map(t => {
          const isLoopCol = CM_STATE.verbsLoopTenseId === t.id;
          return (
            '<div class="vb-tense-col">' +
              '<div class="vb-tense-head">' +
                '<div class="vb-tense-title">' + escapeHtml(t.name) + (t.ptLabel ? (' (' + escapeHtml(t.ptLabel) + ')') : '') + '</div>' +
                '<div class="vb-tense-actions">' +
                  '<button type="button" class="ed-btn" onclick="cm_verbPlayColumn(\'' + escapeHtml(t.id) + '\', false)">▶ Ouvir coluna</button>' +
                  '<button type="button" class="ed-loop-btn' + (isLoopCol ? ' on' : '') + '" title="Looping desta coluna" onclick="cm_verbPlayColumn(\'' + escapeHtml(t.id) + '\', true)">🔁</button>' +
                '</div>' +
              '</div>' +
              '<div class="vb-rows-list">' +
                (t.rows || []).map((r, ri) => {
                  const vkey = t.id + '_' + ri;
                  return (
                    '<div class="vb-row-card' + (CM_STATE.verbsPlayingKey === vkey ? ' playing' : '') + '" data-vkey="' + escapeHtml(vkey) + '">' +
                      '<span class="vb-pron-pill">' + escapeHtml(r.p) + '</span>' +
                      '<div class="vb-row-text">' +
                        '<div class="vb-row-fr">' + escapeHtml(r.spoken || (r.p + ' ' + r.form)) + '</div>' +
                        '<div class="vb-row-pt' + (CM_STATE.verbsShowPt ? '' : ' hidden-pt') + '">' + escapeHtml(r.pt || '') + '</div>' +
                      '</div>' +
                      '<button type="button" class="vb-row-play" onclick="cm_verbTapRow(\'' + escapeHtml(t.id) + '\',' + ri + ')">🔊</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          );
        }).join('') +
      '</div>' +
    '</div>';
}

/* ============================================================================
 * BLOCO 1 • ⚡ BATE-BOLA AUDITIVO (VERDADEIRO OU FALSO — 10 EXERCÍCIOS)
 * ============================================================================ */
function cm_initBlock1(l) {
  const pool = cm_buildPoolOfN(l, p => getTargetText(p) && p.pt && p.pt !== '—', 10);
  const allValid = cm_buildPoolOfN(l, p => getTargetText(p) && p.pt && p.pt !== '—', 20);
  const items = pool.map(p => {
    const isTrue = allValid.length < 2 ? true : (Math.random() < 0.5);
    let shownPt = p.pt;
    if (!isTrue) {
      const others = allValid.filter(x => x.pt !== p.pt);
      if (others.length) shownPt = others[Math.floor(Math.random() * others.length)].pt;
    }
    return { phrase: p, shownPt: shownPt, isTrue: shownPt === p.pt, chosen: null, ok: false };
  });
  CM_STATE.b1 = { code: l.code, items: items, idx: 0, finished: false };
}

function cm_renderBlock1(l, forceNew) {
  const body = document.getElementById('exBody');
  if (!l || !l.phrases || l.phrases.length < 2) {
    body.innerHTML = '<div class="lb-empty">Carregue uma lição com pelo menos 2 falas para iniciar o Bloco 1.</div>';
    return;
  }
  if (forceNew) cm_clearAutoNext();
  if (forceNew || !CM_STATE.b1 || CM_STATE.b1.code !== l.code) cm_initBlock1(l);
  const st = CM_STATE.b1;
  const total = st.items.length;
  const hits = st.items.filter(x => x.ok).length;
  const answered = st.items.filter(x => x.chosen !== null).length;
  const pct = total ? Math.round((hits / total) * 100) : 0;
  const curr = st.items[st.idx];
  const autoKey = 'b1_' + l.code + '_' + st.idx;

  if (st.finished) {
    const passed = pct >= 85;
    body.innerHTML =
      '<div class="ch-card">' +
        '<div class="ch-head"><div><span class="ed-kicker">⚡ BLOCO 1 CONCLUÍDO • ' + escapeHtml(l.code) + '</span><div class="ed-title">Resultado: ' + hits + '/' + total + ' (' + pct + '%)</div></div>' +
        '<span class="chip ' + (passed ? 'done-tag' : '') + '">' + (passed ? '🔓 Bloco 2 Liberado!' : '🔒 Meta ≥ 85%') + '</span></div>' +
        '<div class="ex-exp">' + (passed ? 'Excelente reflexo auditivo! Você já pode avançar para o Bloco 2 ou sortear uma nova rodada.' : 'Quase lá! Faça pelo menos 85% (9/10) para destravar o Bloco 2.') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="ed-btn" onclick="cm_renderBlock1(currentLesson(), true)">🔀 Nova rodada (10)</button>' +
          (passed ? '<button class="ed-btn primary" onclick="cm_selectExBlock(2)">➡️ Ir para Bloco 2</button>' : '') +
        '</div>' +
      '</div>';
    return;
  }

  body.innerHTML =
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">⚡ BLOCO 1 • BATE-BOLA AUDITIVO (' + (st.idx + 1) + '/' + total + ')</span><div style="font-size:15px;font-weight:800">Ouça o áudio sem texto e diga se a tradução abaixo bate</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center">' +
          '<span class="chip">' + hits + '/' + answered + ' acertos</span>' +
          '<button class="ed-btn" onclick="cm_renderBlock1(currentLesson(), true)">🔀 Nova rodada</button>' +
        '</div>' +
      '</div>' +
      '<div class="ch-blind-box">' +
        '<button class="ch-blind-play" onclick="cm_playPhraseClip(CM_STATE.b1.items[CM_STATE.b1.idx].phrase, 1.0)">🔊 Ouvir fala (1.0x)</button>' +
        '<button class="ed-btn" onclick="cm_playPhraseClip(CM_STATE.b1.items[CM_STATE.b1.idx].phrase, 0.8)">🐢 Mais devagar (0.8x)</button>' +
      '</div>' +
      '<div class="ch-cue-box"><span class="ed-kicker">🇧🇷 TRADUÇÃO EXIBIDA</span><div style="font-size:16px;font-weight:800;margin-top:4px">"' + escapeHtml(curr.shownPt) + '"</div></div>' +
      '<div class="b1-vf-row">' +
        '<button class="b1-vf-btn ' + (curr.chosen === true ? (curr.ok ? 'chosen-ok' : 'chosen-err') : '') + '" ' + (curr.chosen !== null ? 'disabled' : '') + ' onclick="cm_b1Answer(true)">✅ Bate (Verdadeiro)</button>' +
        '<button class="b1-vf-btn ' + (curr.chosen === false ? (curr.ok ? 'chosen-ok' : 'chosen-err') : '') + '" ' + (curr.chosen !== null ? 'disabled' : '') + ' onclick="cm_b1Answer(false)">❌ Falso (Pegadinha)</button>' +
      '</div>' +
      (curr.chosen !== null ? (
        '<div class="ex-exp" style="display:flex;flex-direction:column;gap:8px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<div><b>' + (curr.ok ? '✅ Acertou!' : '❌ Errou!') + '</b> — Áudio: <b>' + escapeHtml(getTargetText(curr.phrase)) + '</b> (' + escapeHtml(curr.phrase.pt) + ')</div>' +
            '<button class="ed-btn primary" onclick="cm_b1Next()">' + (st.idx + 1 < total ? 'Próxima ▶' : 'Ver resultado 🏁') + '</button>' +
          '</div>' +
          cm_renderAutoNextHtml(autoKey) +
        '</div>'
      ) : '') +
      cm_renderRoundDots(st.items, st.idx, 'CM_STATE.b1.idx=__I__;cm_renderBlock1(currentLesson(),false)') +
      cm_renderRoundHistory(st, it => getTargetText(it.phrase) + ' — ' + (it.phrase.pt || '')) +
    '</div>';
}

function cm_b1Answer(val) {
  const l = currentLesson(), st = CM_STATE.b1;
  if (!l || !st) return;
  const curr = st.items[st.idx];
  if (curr.chosen !== null) return;
  curr.chosen = val;
  curr.ok = (val === curr.isTrue);
  cm_playFxTone(curr.ok);
  const autoKey = 'b1_' + l.code + '_' + st.idx;
  CM_STATE.exBlock = 1;
  CM_AUTO_NEXT.key = autoKey;
  cm_renderBlock1(l, false);
  cm_startAutoNext(autoKey, cm_b1Next);
}

function cm_b1Next() {
  cm_clearAutoNext();
  const l = currentLesson(), st = CM_STATE.b1;
  if (!l || !st) return;
  if (st.idx + 1 < st.items.length) {
    st.idx++;
    cm_renderBlock1(l, false);
    cm_playPhraseClip(st.items[st.idx].phrase, 1.0);
  } else {
    st.finished = true;
    const hits = st.items.filter(x => x.ok).length;
    const pct = Math.round((hits / st.items.length) * 100);
    cm_saveBlockResult(l.code, 1, pct);
    cm_renderBlock1(l, false);
  }
}

/* ============================================================================
 * BLOCO 2 • 🎯 RADAR DE OUVIDO (QUAL ÁUDIO TEM A PALAVRA? — 10 EXERCÍCIOS)
 * ============================================================================ */
function cm_initBlock2(l) {
  const pool = cm_buildPoolOfN(l, p => Boolean(getTargetText(p)), 10);
  const allValid = cm_buildPoolOfN(l, p => Boolean(getTargetText(p)), 20);
  const items = pool.map(target => {
    const words = (getTargetText(target).match(/[A-Za-zÀ-ÿœŒæÆ'-]{3,}/g) || []);
    const sorted = words.slice().sort((a, b) => b.length - a.length);
    const keyword = sorted.length ? sorted[Math.floor(Math.random() * Math.min(3, sorted.length))] : getTargetText(target);
    const others = cm_shuffleArray(allValid.filter(p => p.row !== target.row && getTargetText(p).toLowerCase().indexOf(keyword.toLowerCase()) === -1)).slice(0, 2);
    const opts = cm_shuffleArray([target].concat(others));
    return { target: target, keyword: keyword, opts: opts, chosenIdx: -1, ok: false };
  });
  CM_STATE.b2 = { code: l.code, items: items, idx: 0, finished: false };
}

function cm_renderBlock2(l, forceNew) {
  const body = document.getElementById('exBody');
  if (!l || !l.phrases || l.phrases.length < 3) {
    body.innerHTML = '<div class="lb-empty">Carregue uma lição com pelo menos 3 falas para iniciar o Bloco 2.</div>';
    return;
  }
  if (forceNew) cm_clearAutoNext();
  if (forceNew || !CM_STATE.b2 || CM_STATE.b2.code !== l.code) cm_initBlock2(l);
  const st = CM_STATE.b2;
  const total = st.items.length;
  const hits = st.items.filter(x => x.ok).length;
  const answered = st.items.filter(x => x.chosenIdx !== -1).length;
  const pct = total ? Math.round((hits / total) * 100) : 0;
  const curr = st.items[st.idx];
  const letters = ['A', 'B', 'C'];
  const autoKey = 'b2_' + l.code + '_' + st.idx;

  if (st.finished) {
    const passed = pct >= 85;
    body.innerHTML =
      '<div class="ch-card">' +
        '<div class="ch-head"><div><span class="ed-kicker">🎯 BLOCO 2 CONCLUÍDO • ' + escapeHtml(l.code) + '</span><div class="ed-title">Resultado: ' + hits + '/' + total + ' (' + pct + '%)</div></div>' +
        '<span class="chip ' + (passed ? 'done-tag' : '') + '">' + (passed ? '🔓 Bloco 3 Liberado!' : '🔒 Meta ≥ 85%') + '</span></div>' +
        '<div class="ex-exp">' + (passed ? 'Ouvido cirúrgico! Bloco 3 (Fatiar a Fala) liberado.' : 'Faça pelo menos 85% (9/10) para destravar o Bloco 3.') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="ed-btn" onclick="cm_renderBlock2(currentLesson(), true)">🔀 Nova rodada (10)</button>' +
          (passed ? '<button class="ed-btn primary" onclick="cm_selectExBlock(3)">➡️ Ir para Bloco 3</button>' : '') +
        '</div>' +
      '</div>';
    return;
  }

  body.innerHTML =
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🎯 BLOCO 2 • RADAR DE OUVIDO (' + (st.idx + 1) + '/' + total + ')</span><div style="font-size:15px;font-weight:800">Ouça os 3 áudios e marque em qual deles aparece a palavra abaixo</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center"><span class="chip">' + hits + '/' + answered + ' acertos</span><button class="ed-btn" onclick="cm_renderBlock2(currentLesson(), true)">🔀 Nova rodada</button></div>' +
      '</div>' +
      '<div class="ch-cue-box" style="text-align:center"><span class="ed-kicker">PALAVRA-ALVO</span><div style="font-size:24px;font-weight:900;color:var(--accent);margin-top:4px">' + escapeHtml(curr.keyword) + '</div></div>' +
      '<div class="b2-audio-grid">' +
        curr.opts.map((opt, oi) => {
          let cls = 'b2-pick-btn';
          if (curr.chosenIdx === oi) cls += (curr.ok ? ' chosen-ok' : ' chosen-err');
          else if (curr.chosenIdx !== -1 && opt.row === curr.target.row) cls += ' chosen-ok';
          return (
            '<div class="b2-slot">' +
              '<button class="ed-btn primary" style="width:100%;justify-content:center" onclick="cm_playPhraseClip(CM_STATE.b2.items[CM_STATE.b2.idx].opts[' + oi + '], 1.0)">🔊 Áudio ' + letters[oi] + '</button>' +
              '<button class="' + cls + '" ' + (curr.chosenIdx !== -1 ? 'disabled' : '') + ' onclick="cm_b2Pick(' + oi + ')">Escolher ' + letters[oi] + '</button>' +
            '</div>'
          );
        }).join('') +
      '</div>' +
      (curr.chosenIdx !== -1 ? (
        '<div class="ex-exp" style="display:flex;flex-direction:column;gap:8px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<div><b>' + (curr.ok ? '✅ Na mosca!' : '❌ Era o outro áudio!') + '</b> — ' + escapeHtml(getTargetText(curr.target)) + '</div>' +
            '<button class="ed-btn primary" onclick="cm_b2Next()">' + (st.idx + 1 < total ? 'Próxima ▶' : 'Ver resultado 🏁') + '</button>' +
          '</div>' +
          cm_renderAutoNextHtml(autoKey) +
        '</div>'
      ) : '') +
      cm_renderRoundDots(st.items, st.idx, 'CM_STATE.b2.idx=__I__;cm_renderBlock2(currentLesson(),false)') +
      cm_renderRoundHistory(st, it => 'Alvo: ' + it.keyword + ' • ' + getTargetText(it.target)) +
    '</div>';
}

function cm_b2Pick(oi) {
  const l = currentLesson(), st = CM_STATE.b2;
  if (!l || !st) return;
  const curr = st.items[st.idx];
  if (curr.chosenIdx !== -1) return;
  curr.chosenIdx = oi;
  curr.ok = curr.opts[oi].row === curr.target.row;
  cm_playFxTone(curr.ok);
  const autoKey = 'b2_' + l.code + '_' + st.idx;
  CM_AUTO_NEXT.key = autoKey;
  cm_renderBlock2(l, false);
  cm_startAutoNext(autoKey, cm_b2Next);
}

function cm_b2Next() {
  cm_clearAutoNext();
  const l = currentLesson(), st = CM_STATE.b2;
  if (!l || !st) return;
  if (st.idx + 1 < st.items.length) {
    st.idx++;
    cm_renderBlock2(l, false);
  } else {
    st.finished = true;
    const hits = st.items.filter(x => x.ok).length;
    const pct = Math.round((hits / st.items.length) * 100);
    cm_saveBlockResult(l.code, 2, pct);
    cm_renderBlock2(l, false);
  }
}

/* ============================================================================
 * BLOCO 3 • ✂️ FATIAR A FALA (10 EXERCÍCIOS)
 * ============================================================================ */
function cm_initBlock3(l) {
  const pool = cm_buildPoolOfN(l, p => {
    const clean = getTargetText(p).replace(/[.,!?;:«»„“"()–—]/g, ' ').replace(/\s+/g, ' ').trim();
    return clean.split(' ').length >= 2;
  }, 10);
  const items = pool.map(p => {
    const clean = getTargetText(p).replace(/[.,!?;:«»„“"()–—]/g, ' ').replace(/\s+/g, ' ').trim();
    const words = clean.split(' ').filter(Boolean);
    const glued = words.join('');
    const targetCuts = [];
    let pos = 0;
    for (let w = 0; w < words.length - 1; w++) {
      pos += words[w].length;
      targetCuts.push(pos);
    }
    return { phrase: p, glued: glued, targetCuts: targetCuts, userCuts: [], checked: false, ok: false };
  });
  CM_STATE.b3 = { code: l.code, items: items, idx: 0, finished: false };
}

function cm_renderBlock3(l, forceNew) {
  const body = document.getElementById('exBody');
  if (!l || !l.phrases || l.phrases.length < 1) {
    body.innerHTML = '<div class="lb-empty">Sem frases suficientes para o Bloco 3.</div>';
    return;
  }
  if (forceNew) cm_clearAutoNext();
  if (forceNew || !CM_STATE.b3 || CM_STATE.b3.code !== l.code) cm_initBlock3(l);
  const st = CM_STATE.b3;
  const total = st.items.length;
  const hits = st.items.filter(x => x.ok).length;
  const pct = total ? Math.round((hits / total) * 100) : 0;
  const curr = st.items[st.idx];
  const autoKey = 'b3_' + l.code + '_' + st.idx;

  if (st.finished) {
    const passed = pct >= 85;
    body.innerHTML =
      '<div class="ch-card">' +
        '<div class="ch-head"><div><span class="ed-kicker">✂️ BLOCO 3 CONCLUÍDO • ' + escapeHtml(l.code) + '</span><div class="ed-title">Resultado: ' + hits + '/' + total + ' (' + pct + '%)</div></div>' +
        '<span class="chip ' + (passed ? 'done-tag' : '') + '">' + (passed ? '🔓 Bloco 4 Liberado!' : '🔒 Meta ≥ 85%') + '</span></div>' +
        '<div class="ex-exp">' + (passed ? 'Cortes perfeitos! Bloco 4 (Memória Auditiva — 10 pares) liberado.' : 'Faça pelo menos 85% (9/10) para destravar o Bloco 4.') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="ed-btn" onclick="cm_renderBlock3(currentLesson(), true)">🔀 Nova rodada (10)</button>' +
          (passed ? '<button class="ed-btn primary" onclick="cm_selectExBlock(4)">➡️ Ir para Bloco 4</button>' : '') +
        '</div>' +
      '</div>';
    return;
  }

  let charsHtml = '';
  for (let i = 0; i < curr.glued.length; i++) {
    const isLast = i === curr.glued.length - 1;
    const hasCut = !isLast && curr.userCuts.indexOf(i + 1) !== -1;
    charsHtml += '<button type="button" class="b3-char' + (hasCut ? ' cut-after' : '') + '" ' + ((curr.checked || isLast) ? 'disabled' : '') + ' onclick="cm_b3ToggleCut(' + (i + 1) + ')">' + escapeHtml(curr.glued[i]) + '</button>';
  }

  body.innerHTML =
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">✂️ BLOCO 3 • FATIAR A FALA (' + (st.idx + 1) + '/' + total + ')</span><div style="font-size:15px;font-weight:800">Toque na última letra de cada palavra para separar a frase grudada</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center"><span class="chip">Cortes: ' + curr.userCuts.length + '/' + curr.targetCuts.length + '</span><button class="ed-btn" onclick="cm_renderBlock3(currentLesson(), true)">🔀 Nova rodada</button></div>' +
      '</div>' +
      '<div class="b3-controls">' +
        '<button type="button" class="ed-btn primary" onclick="cm_playPhraseClip(CM_STATE.b3.items[CM_STATE.b3.idx].phrase, 1.0)">🔊 Ouvir frase</button>' +
        '<button type="button" class="ed-btn" onclick="cm_playPhraseClip(CM_STATE.b3.items[CM_STATE.b3.idx].phrase, 0.8)">🐢 Lento (0.8x)</button>' +
        '<button type="button" class="ed-btn" onclick="CM_STATE.b3.items[CM_STATE.b3.idx].userCuts=[];cm_renderBlock3(currentLesson(),false)">↺ Limpar cortes</button>' +
      '</div>' +
      '<div class="b3-strip">' + charsHtml + '</div>' +
      (!curr.checked ? '<button type="button" class="ed-btn primary b3-check-btn" onclick="cm_b3Check()">✓ Conferir cortes</button>' : (
        '<div class="ex-exp" style="display:flex;flex-direction:column;gap:8px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<div><b>' + (curr.ok ? '✅ Fatiado com precisão!' : '❌ Gabarito: ' + escapeHtml(getTargetText(curr.phrase))) + '</b> (' + escapeHtml(curr.phrase.pt) + ')</div>' +
            '<button type="button" class="ed-btn primary" onclick="cm_b3Next()">' + (st.idx + 1 < total ? 'Próxima ▶' : 'Ver resultado 🏁') + '</button>' +
          '</div>' +
          cm_renderAutoNextHtml(autoKey) +
        '</div>'
      )) +
      cm_renderRoundDots(st.items, st.idx, 'CM_STATE.b3.idx=__I__;cm_renderBlock3(currentLesson(),false)') +
      cm_renderRoundHistory(st, it => getTargetText(it.phrase)) +
    '</div>';
}

function cm_b3ToggleCut(pos) {
  const st = CM_STATE.b3;
  if (!st) return;
  const curr = st.items[st.idx];
  if (curr.checked || pos >= curr.glued.length) return;
  const idx = curr.userCuts.indexOf(pos);
  if (idx === -1) curr.userCuts.push(pos);
  else curr.userCuts.splice(idx, 1);
  curr.userCuts.sort((a, b) => a - b);
  cm_renderBlock3(currentLesson(), false);
}

function cm_b3Check() {
  const l = currentLesson(), st = CM_STATE.b3;
  if (!l || !st) return;
  const curr = st.items[st.idx];
  curr.checked = true;
  curr.ok = curr.userCuts.join(',') === curr.targetCuts.join(',');
  cm_playFxTone(curr.ok);
  const autoKey = 'b3_' + l.code + '_' + st.idx;
  CM_AUTO_NEXT.key = autoKey;
  cm_renderBlock3(l, false);
  cm_startAutoNext(autoKey, cm_b3Next);
}

function cm_b3Next() {
  cm_clearAutoNext();
  const l = currentLesson(), st = CM_STATE.b3;
  if (!l || !st) return;
  if (st.idx + 1 < st.items.length) {
    st.idx++;
    cm_renderBlock3(l, false);
    cm_playPhraseClip(st.items[st.idx].phrase, 1.0);
  } else {
    st.finished = true;
    const hits = st.items.filter(x => x.ok).length;
    const pct = Math.round((hits / st.items.length) * 100);
    cm_saveBlockResult(l.code, 3, pct);
    cm_renderBlock3(l, false);
  }
}

/* ============================================================================
 * BLOCO 4 • 🃏 MEMÓRIA AUDITIVA (10 PARES = 20 CARTAS: ÁUDIO ↔ PT)
 * ============================================================================ */
function cm_initBlock4(l) {
  const chosen = cm_buildPoolOfN(l, p => getTargetText(p) && p.pt && p.pt !== '—', 10);
  const cards = [];
  chosen.forEach((p, idx) => {
    cards.push({ uid: 'a_' + idx, pairId: idx, kind: 'audio', label: '🔊 Áudio #' + (idx + 1), phrase: p });
    cards.push({ uid: 't_' + idx, pairId: idx, kind: 'pt', label: p.pt, phrase: p });
  });
  CM_STATE.b4 = {
    code: l.code,
    totalPairs: chosen.length,
    cards: cm_shuffleArray(cards),
    flipped: [],
    matched: {},
    lock: false
  };
}

function cm_renderBlock4(l, forceNew) {
  const body = document.getElementById('exBody');
  if (!l || !l.phrases || l.phrases.length < 2) {
    body.innerHTML = '<div class="lb-empty">Carregue uma lição com pelo menos 2 falas para iniciar o Bloco 4.</div>';
    return;
  }
  if (forceNew || !CM_STATE.b4 || CM_STATE.b4.code !== l.code) cm_initBlock4(l);
  const st = CM_STATE.b4;
  const donePairs = Object.keys(st.matched).length;
  const allDone = donePairs === st.totalPairs && st.totalPairs > 0;

  body.innerHTML =
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🃏 BLOCO 4 • MEMÓRIA AUDITIVA (10 PARES) • ' + escapeHtml(l.code) + '</span><div style="font-size:15px;font-weight:800">Combine cada carta de 🔊 Áudio com sua tradução em 🇧🇷 Português (feche todos os 10 pares para liberar o Bloco 5)</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center">' +
          '<span class="chip ' + (allDone ? 'done-tag' : '') + '">' + donePairs + '/' + st.totalPairs + ' pares</span>' +
          '<button class="ed-btn" onclick="cm_renderBlock4(currentLesson(), true)">🔀 Nova rodada</button>' +
        '</div>' +
      '</div>' +
      '<div class="b4-mem-grid">' +
        st.cards.map((c, ci) => {
          const isMatched = Boolean(st.matched[c.pairId]);
          const isFlipped = st.flipped.indexOf(ci) !== -1;
          const show = isMatched || isFlipped;
          const cls = 'b4-card' + (isMatched ? ' matched' : (isFlipped ? ' flipped' : ''));
          return '<button type="button" class="' + cls + '" onclick="cm_b4Tap(' + ci + ')">' + (show ? escapeHtml(c.kind === 'audio' ? '🔊 Ouvindo...' : c.label) : (c.kind === 'audio' ? '🎧 Áudio' : '🇧🇷 PT')) + '</button>';
        }).join('') +
      '</div>' +
      (allDone ? (
        '<div class="ex-exp" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<div><b>🎉 Memória completa (10/10)!</b> Todos os pares alinhados — Bloco 5 desbloqueado!</div>' +
          '<button class="ed-btn primary" onclick="cm_selectExBlock(5)">➡️ Ir para Bloco 5</button>' +
        '</div>'
      ) : '') +
    '</div>';
}

function cm_b4Tap(ci) {
  const st = CM_STATE.b4;
  if (!st || st.lock) return;
  const card = st.cards[ci];
  if (!card || st.matched[card.pairId]) {
    if (card && card.kind === 'audio') cm_playPhraseClip(card.phrase, 1.0);
    return;
  }
  if (st.flipped.indexOf(ci) !== -1) {
    if (card.kind === 'audio') cm_playPhraseClip(card.phrase, 1.0);
    return;
  }
  if (card.kind === 'audio') cm_playPhraseClip(card.phrase, 1.0);
  st.flipped.push(ci);
  cm_renderBlock4(currentLesson(), false);

  if (st.flipped.length === 2) {
    const c1 = st.cards[st.flipped[0]], c2 = st.cards[st.flipped[1]];
    if (c1.pairId === c2.pairId && c1.kind !== c2.kind) {
      st.matched[c1.pairId] = true;
      st.flipped = [];
      cm_playFxTone(true);
      if (Object.keys(st.matched).length === st.totalPairs) {
        cm_saveBlockResult(st.code, 4, 100);
      }
      cm_renderBlock4(currentLesson(), false);
    } else {
      st.lock = true;
      cm_playFxTone(false);
      setTimeout(() => {
        if (!CM_STATE.b4) return;
        CM_STATE.b4.flipped = [];
        CM_STATE.b4.lock = false;
        cm_renderBlock4(currentLesson(), false);
      }, 850);
    }
  }
}

/* ============================================================================
 * BLOCO 5 • 🗣️ ECO & PRONÚNCIA (SHADOWING COM MICROFONE — 10 EXERCÍCIOS)
 * ============================================================================ */
function cm_initBlock5(l) {
  const pool = cm_buildPoolOfN(l, p => Boolean(getTargetText(p)), 10);
  const items = pool.map(p => ({
    phrase: p,
    spoken: '',
    wordResults: null,
    pct: 0,
    ok: false
  }));
  CM_STATE.b5 = { code: l.code, items: items, idx: 0, finished: false };
}

function cm_renderBlock5(l, forceNew) {
  const body = document.getElementById('exBody');
  if (!l || !l.phrases || !l.phrases.length) {
    body.innerHTML = '<div class="lb-empty">Sem frases para o Bloco 5.</div>';
    return;
  }
  if (forceNew) cm_clearAutoNext();
  if (forceNew || !CM_STATE.b5 || CM_STATE.b5.code !== l.code) cm_initBlock5(l);
  const st = CM_STATE.b5;
  const total = st.items.length;
  const hits = st.items.filter(x => x.ok).length;
  const pct = total ? Math.round((hits / total) * 100) : 0;
  const curr = st.items[st.idx];
  const autoKey = 'b5_' + l.code + '_' + st.idx;

  if (st.finished) {
    const passed = pct >= 85;
    body.innerHTML =
      '<div class="ch-card">' +
        '<div class="ch-head"><div><span class="ed-kicker">🗣️ BLOCO 5 CONCLUÍDO • ' + escapeHtml(l.code) + '</span><div class="ed-title">Resultado: ' + hits + '/' + total + ' (' + pct + '%)</div></div>' +
        '<span class="chip ' + (passed ? 'done-tag' : '') + '">' + (passed ? '🔓 Bloco 6 (Leitura) Liberado!' : '🔒 Meta ≥ 85%') + '</span></div>' +
        '<div class="ex-exp">' + (passed ? 'Pronúncia afiada! O Bloco 6 (📖 Leitura em texto corrido) está desbloqueado.' : 'Faça pelo menos 85% (9/10) para destravar o Bloco 6.') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="ed-btn" onclick="cm_renderBlock5(currentLesson(), true)">🔀 Nova rodada (10)</button>' +
          (passed ? '<button class="ed-btn primary" onclick="cm_selectExBlock(6)">📖 Ir para Bloco 6 (Leitura)</button>' : '') +
        '</div>' +
      '</div>';
    return;
  }

  const wordsHtml = curr.wordResults
    ? curr.wordResults.map(w => '<span class="b5-word ' + (w.ok ? 'ok' : 'err') + '">' + escapeHtml(w.word) + '</span>').join(' ')
    : '<span style="font-size:21px;font-weight:800">' + escapeHtml(getTargetText(curr.phrase)) + '</span>';

  body.innerHTML =
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🗣️ BLOCO 5 • ECO & PRONÚNCIA (' + (st.idx + 1) + '/' + total + ')</span><div style="font-size:15px;font-weight:800">Ouça o nativo, toque no 🎤 e repita a frase em voz alta</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center"><span class="chip">' + hits + '/' + total + ' ok</span><button class="ed-btn" onclick="cm_renderBlock5(currentLesson(), true)">🔀 Nova rodada</button></div>' +
      '</div>' +
      '<div class="ch-cue-box">' +
        '<div style="line-height:1.8">' + wordsHtml + '</div>' +
        '<div style="font-size:14px;color:var(--muted);margin-top:6px">🇧🇷 ' + escapeHtml(curr.phrase.pt || '') + '</div>' +
      '</div>' +
      '<div class="b5-actions">' +
        '<button type="button" class="ed-btn" onclick="cm_playPhraseClip(CM_STATE.b5.items[CM_STATE.b5.idx].phrase, 1.0)">🔊 Ouvir nativo</button>' +
        '<button type="button" class="ed-btn primary" onclick="cm_b5ToggleMic()">' + (CM_STATE.b5Listening ? '⏹️ Ouvindo...' : '🎤 Falar agora') + '</button>' +
      '</div>' +
      (curr.spoken ? (
        '<div class="ex-exp" style="display:flex;flex-direction:column;gap:8px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<div><b>' + (curr.ok ? '✅ Pronúncia aprovada (' + curr.pct + '%)!' : '🔁 Tente repetir (' + curr.pct + '%)') + '</b> — Você disse: "' + escapeHtml(curr.spoken) + '"</div>' +
            '<button type="button" class="ed-btn primary" onclick="cm_b5Next()">' + (st.idx + 1 < total ? 'Próxima ▶' : 'Ver resultado 🏁') + '</button>' +
          '</div>' +
          cm_renderAutoNextHtml(autoKey) +
        '</div>'
      ) : '') +
      cm_renderRoundDots(st.items, st.idx, 'CM_STATE.b5.idx=__I__;cm_renderBlock5(currentLesson(),false)') +
      cm_renderRoundHistory(st, it => getTargetText(it.phrase) + ' (' + it.pct + '%)') +
    '</div>';
}

function cm_b5ToggleMic() {
  cm_clearAutoNext();
  try { ensureAudioCtx(); } catch (e) {}
  if (CM_STATE.b5Listening) { cm_stopB5Mic(); cm_renderBlock5(currentLesson(), false); return; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast('Reconhecimento de voz não suportado neste navegador.'); return; }
  const rec = new SR();
  rec.lang = 'fr-FR';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  CM_STATE.b5Rec = rec;
  CM_STATE.b5Listening = true;
  cm_renderBlock5(currentLesson(), false);

  rec.onresult = e => {
    const spoken = (e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '';
    CM_STATE.b5Listening = false;
    CM_STATE.b5Rec = null;
    const l = currentLesson(), st = CM_STATE.b5;
    if (!l || !st) return;
    const curr = st.items[st.idx];
    curr.spoken = spoken;
    const spokenNorm = cm_normalizeText(spoken).split(' ').filter(Boolean);
    const targetWords = getTargetText(curr.phrase).trim().split(/\s+/);
    let matched = 0;
    curr.wordResults = targetWords.map(w => {
      const nw = cm_normalizeText(w);
      const ok = !nw || spokenNorm.indexOf(nw) !== -1;
      if (ok) matched++;
      return { word: w, ok: ok };
    });
    curr.pct = targetWords.length ? Math.round((matched / targetWords.length) * 100) : 0;
    curr.ok = curr.pct >= 75;
    cm_playFxTone(curr.ok);
    const autoKey = 'b5_' + l.code + '_' + st.idx;
    CM_AUTO_NEXT.key = autoKey;
    cm_renderBlock5(l, false);
    cm_startAutoNext(autoKey, cm_b5Next);
  };
  rec.onerror = () => {
    CM_STATE.b5Listening = false;
    CM_STATE.b5Rec = null;
    showToast('Não captei a voz. Toque em 🎤 e fale mais perto.');
    cm_renderBlock5(currentLesson(), false);
  };
  rec.onend = () => {
    CM_STATE.b5Listening = false;
    CM_STATE.b5Rec = null;
  };
  try { rec.start(); } catch (e) { CM_STATE.b5Listening = false; }
}

function cm_b5Next() {
  cm_clearAutoNext();
  const l = currentLesson(), st = CM_STATE.b5;
  if (!l || !st) return;
  cm_stopB5Mic();
  if (st.idx + 1 < st.items.length) {
    st.idx++;
    cm_renderBlock5(l, false);
    cm_playPhraseClip(st.items[st.idx].phrase, 1.0);
  } else {
    st.finished = true;
    const hits = st.items.filter(x => x.ok).length;
    const pct = Math.round((hits / st.items.length) * 100);
    cm_saveBlockResult(l.code, 5, pct);
    cm_renderBlock5(l, false);
  }
}
/* ============================================================================
 * PÍLULA DEDICADA • 🔁 PADRÕES & LOOPING (2 FRASES DA LIÇÃO × 5 = 10)
 * ============================================================================ */
function cm_getPatternFlatList(d) {
  const flat = [];
  if (!d || !Array.isArray(d.patterns)) return flat;
  d.patterns.forEach((pat, pIdx) => {
    (pat.variations || []).forEach((v, vIdx) => {
      flat.push({
        globalIdx: flat.length,
        patternIdx: pIdx,
        varIdx: vIdx,
        pattern: pat,
        v: v
      });
    });
  });
  return flat;
}

function cm_patUpdateStatusUi(text) {
  CM_STATE.patternStatus = text;
  const el = document.getElementById('patAudioStatus');
  if (el) el.textContent = text;
}

function cm_patGetPracticedMap(code) {
  if (!CM_STATE.patternPracticed[code]) {
    CM_STATE.patternPracticed[code] = {};
  }
  return CM_STATE.patternPracticed[code];
}

function cm_patMarkPracticed(code, globalIdx) {
  const bag = cm_patGetPracticedMap(code);
  bag[globalIdx] = true;
}

function cm_patTogglePracticed(code, globalIdx) {
  const bag = cm_patGetPracticedMap(code);
  const wasOn = Boolean(bag[globalIdx]);
  if (wasOn) {
    delete bag[globalIdx];
  } else {
    bag[globalIdx] = true;
    cm_playFxTone(true);
  }
  const d = CM_STATE.patternCache[code];
  const flat = cm_getPatternFlatList(d);
  if (!wasOn && flat.length > 0 && Object.keys(bag).length === flat.length) {
    cm_fxCelebrateBlock();
  }
  cm_renderPatternBlock(d, code);
}

function cm_patNewRound(code) {
  CM_STATE.patternPracticed[code] = {};
  CM_STATE.patternActiveIdx = 0;
  CM_STATE.patternRepCount = 0;
  cm_loadCurrentExBlock(true);
}

function cm_patPlayBase(code) {
  const d = CM_STATE.patternCache[code];
  const flat = cm_getPatternFlatList(d);
  if (!flat.length) return;
  const active = flat[Math.max(0, Math.min(flat.length - 1, CM_STATE.patternActiveIdx))];
  const baseText = (active && active.pattern && active.pattern.sourcePhrase) ? active.pattern.sourcePhrase : '';
  if (!baseText) return;

  cm_patStop();
  const tok = ++CM_PAT_AUDIO.token;
  CM_PAT_AUDIO.playing = true;
  CM_STATE.patternBasePlaying = true;
  const spd = CM_STATE.patternSpeed || 1.0;

  cm_renderPatternBlock(d, code);
  cm_patUpdateStatusUi('🎧 Ouvindo base...');

  const onDone = () => {
    if (tok !== CM_PAT_AUDIO.token) return;
    CM_PAT_AUDIO.playing = false;
    CM_STATE.patternBasePlaying = false;
    cm_patUpdateStatusUi('Pronto');
    cm_renderPatternBlock(d, code);
  };

  cm_fetchReadingSegment(baseText).then(url => {
    if (tok !== CM_PAT_AUDIO.token || !CM_PAT_AUDIO.playing) return;
    if (!url) {
      cm_speakReadingFallback(baseText, onDone, spd === 1.0 ? 0.94 : spd);
      return;
    }
    const el = CM_PAT_AUDIO.el || new Audio();
    CM_PAT_AUDIO.el = el;
    el.onended = onDone;
    el.onerror = () => cm_speakReadingFallback(baseText, onDone, spd === 1.0 ? 0.94 : spd);
    el.src = url;
    try {
      if (typeof applyPlaybackSpeed === 'function') applyPlaybackSpeed(el, spd);
      else { el.playbackRate = spd; el.preservesPitch = true; }
    } catch (e) {}
    el.play().catch(() => cm_speakReadingFallback(baseText, onDone, spd === 1.0 ? 0.94 : spd));
  });
}

function cm_patPlayFlatIndex(globalIdx, mode) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.patternCache[code];
  const flat = cm_getPatternFlatList(d);
  if (!flat.length) return;

  const safeIdx = ((Number(globalIdx) % flat.length) + flat.length) % flat.length;
  CM_STATE.patternActiveIdx = safeIdx;

  if (mode === 'loop') {
    CM_STATE.patternLoop = true;
    CM_STATE.patternMarathon = false;
  } else if (mode === 'marathon') {
    CM_STATE.patternLoop = false;
    CM_STATE.patternMarathon = true;
  } else if (mode === 'once') {
    CM_STATE.patternLoop = false;
    CM_STATE.patternMarathon = false;
  }

  cm_patStop(true);
  const tok = ++CM_PAT_AUDIO.token;
  CM_PAT_AUDIO.playing = true;
  CM_STATE.patternBasePlaying = false;
  CM_STATE.patternRepCount = (mode === 'loop') ? (CM_STATE.patternRepCount + 1) : 1;

  const item = flat[safeIdx];
  const text = item.v.full;
  const spd = CM_STATE.patternSpeed || 1.0;

  cm_patMarkPracticed(code, safeIdx);

  if (safeIdx + 1 < flat.length) cm_fetchReadingSegment(flat[safeIdx + 1].v.full);
  if (safeIdx + 2 < flat.length) cm_fetchReadingSegment(flat[safeIdx + 2].v.full);

  cm_renderPatternBlock(d, code);
  cm_patUpdateStatusUi(CM_READ_AUDIO.cache[text] && CM_READ_AUDIO.cache[text].status === 'ready' ? '✨ Voz Neural' : '⏳ Carregando voz...');

  const onAfterPlay = () => {
    if (tok !== CM_PAT_AUDIO.token || !CM_PAT_AUDIO.playing) return;
    if (CM_STATE.patternLoop) {
      cm_patUpdateStatusUi('⏸ Pausa p/ repetir... (' + CM_STATE.patternRepCount + 'ª vez)');
      CM_PAT_AUDIO.timer = setTimeout(() => {
        if (tok === CM_PAT_AUDIO.token && CM_STATE.patternLoop) {
          cm_patPlayFlatIndex(safeIdx, 'loop');
        }
      }, 1250);
    } else if (CM_STATE.patternMarathon) {
      if (safeIdx + 1 < flat.length) {
        cm_patUpdateStatusUi('⏸ Próxima em 1,2s...');
        CM_PAT_AUDIO.timer = setTimeout(() => {
          if (tok === CM_PAT_AUDIO.token && CM_STATE.patternMarathon) {
            cm_patPlayFlatIndex(safeIdx + 1, 'marathon');
          }
        }, 1250);
      } else {
        CM_PAT_AUDIO.playing = false;
        CM_STATE.patternMarathon = false;
        cm_patUpdateStatusUi('✅ Maratona 10 concluída!');
        cm_fxCelebrateBlock();
        cm_renderPatternBlock(d, code);
      }
    } else {
      CM_PAT_AUDIO.playing = false;
      cm_patUpdateStatusUi('Pronto');
      cm_renderPatternBlock(d, code);
    }
  };

  cm_fetchReadingSegment(text).then(url => {
    if (tok !== CM_PAT_AUDIO.token || !CM_PAT_AUDIO.playing) return;

    if (!url) {
      cm_patUpdateStatusUi('🔊 Voz local' + (CM_STATE.patternLoop ? (' • ' + CM_STATE.patternRepCount + 'ª vez') : ''));
      cm_speakReadingFallback(text, onAfterPlay, spd === 1.0 ? 0.94 : spd);
      return;
    }

    cm_patUpdateStatusUi('✨ Ouvindo' + (CM_STATE.patternLoop ? (' • ' + CM_STATE.patternRepCount + 'ª vez') : (CM_STATE.patternMarathon ? (' • Maratona ' + (safeIdx + 1) + '/' + flat.length) : '')));
    const el = CM_PAT_AUDIO.el || new Audio();
    CM_PAT_AUDIO.el = el;
    el.onended = onAfterPlay;
    el.onerror = () => cm_speakReadingFallback(text, onAfterPlay, spd === 1.0 ? 0.94 : spd);
    el.src = url;
    try {
      if (typeof applyPlaybackSpeed === 'function') applyPlaybackSpeed(el, spd);
      else { el.playbackRate = spd; el.preservesPitch = true; }
    } catch (e) {}
    el.play().catch(() => cm_speakReadingFallback(text, onAfterPlay, spd === 1.0 ? 0.94 : spd));
  });
}

function cm_patToggleLoop() {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.patternCache[code];
  if (CM_STATE.patternLoop) {
    cm_patStop();
    cm_renderPatternBlock(d, code);
  } else {
    CM_STATE.patternRepCount = 0;
    cm_patPlayFlatIndex(CM_STATE.patternActiveIdx, 'loop');
  }
}

function cm_patToggleMarathon() {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.patternCache[code];
  if (CM_STATE.patternMarathon) {
    cm_patStop();
    cm_renderPatternBlock(d, code);
  } else {
    cm_patPlayFlatIndex(0, 'marathon');
  }
}

function cm_patStep(delta) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.patternCache[code];
  const flat = cm_getPatternFlatList(d);
  if (!flat.length) return;
  const nextIdx = ((CM_STATE.patternActiveIdx + delta) % flat.length + flat.length) % flat.length;
  CM_STATE.patternRepCount = 0;
  cm_patPlayFlatIndex(nextIdx, CM_STATE.patternLoop ? 'loop' : 'once');
}

function cm_patSetSpeed(spd) {
  CM_STATE.patternSpeed = spd;
  if (CM_PAT_AUDIO.el) {
    try {
      if (typeof applyPlaybackSpeed === 'function') applyPlaybackSpeed(CM_PAT_AUDIO.el, spd);
      else { CM_PAT_AUDIO.el.playbackRate = spd; CM_PAT_AUDIO.el.preservesPitch = true; }
    } catch (e) {}
  }
  const l = currentLesson(), code = l ? l.code : 'L001';
  cm_renderPatternBlock(CM_STATE.patternCache[code], code);
}

function cm_patCycleSpeed() {
  const speeds = [0.8, 1.0, 1.25, 1.5];
  const idx = speeds.indexOf(CM_STATE.patternSpeed);
  const nextSpd = speeds[(idx + 1) % speeds.length];
  cm_patSetSpeed(nextSpd);
}

function cm_renderPatternBlock(d, code) {
  const body = document.getElementById('exBody');
  if (!d) return;
  const flat = cm_getPatternFlatList(d);
  if (!flat.length) {
    body.innerHTML =
      '<div class="ch-card">' +
        '<div class="lb-empty">Nenhum padrão carregado para ' + escapeHtml(code) + '. Toque abaixo para gerar.</div>' +
        '<div style="display:flex;justify-content:center"><button type="button" class="ed-btn primary" onclick="cm_patNewRound(\'' + code + '\')">🔄 Gerar 2 Padrões (10 frases)</button></div>' +
      '</div>';
    return;
  }

  const safeIdx = Math.max(0, Math.min(flat.length - 1, CM_STATE.patternActiveIdx));
  CM_STATE.patternActiveIdx = safeIdx;
  const active = flat[safeIdx];
  const isPlaying = CM_PAT_AUDIO.playing;
  const isActiveNeg = /negativ/i.test(active.pattern.polarity || '');
  const practicedMap = cm_patGetPracticedMap(code);
  const practicedCount = Object.keys(practicedMap).length;
  const practicedPct = flat.length ? Math.round((practicedCount / flat.length) * 100) : 0;

  const formatStageHtml = (v) => {
    if (!v.swap) {
      return '<span class="pat-slot-group"><span class="pat-slot-lbl">BLOCO FIXO</span><span class="pat-box-fixed">' + escapeHtml(v.full || '') + '</span></span>';
    }
    const pref = String(v.prefix || '').trim();
    const swp = String(v.swap || '').trim();
    const suff = String(v.suffix || '').trim();
    let html = '';
    if (pref) {
      html += '<span class="pat-slot-group"><span class="pat-slot-lbl">BLOCO FIXO</span><span class="pat-box-fixed">' + escapeHtml(pref) + '</span></span>';
    }
    html += '<span class="pat-slot-group"><span class="pat-slot-lbl swap">PEÇA TROCADA</span><span class="pat-box-swap">' + escapeHtml(swp) + '</span></span>';
    if (suff) {
      if (/^[.,!?;:…»")]+$/.test(suff)) {
        html += '<span class="pat-stage-punct">' + escapeHtml(suff) + '</span>';
      } else {
        html += '<span class="pat-slot-group"><span class="pat-slot-lbl">BLOCO FIXO</span><span class="pat-box-fixed">' + escapeHtml(suff) + '</span></span>';
      }
    }
    return html;
  };

  const formatInlineRowHtml = (v) => {
    if (v.swap) {
      return (
        '<span class="pat-fixed-part">' + escapeHtml(v.prefix || '') + '</span>' +
        '<span class="pat-inline-swap">' + escapeHtml(v.swap) + '</span>' +
        '<span class="pat-fixed-part">' + escapeHtml(v.suffix || '') + '</span>'
      );
    }
    return '<span class="pat-fixed-part">' + escapeHtml(v.full || '') + '</span>';
  };

  const cleanMold = (pat) => {
    const raw = String(pat.fixedPattern || '').replace(/___/g, '').replace(/\s+/g, ' ').trim();
    return raw || 'Bloco da lição';
  };

  const cardsHtml = (d.patterns || []).map((pat, pIdx) => {
    const baseOffset = pIdx === 0 ? 0 : ((d.patterns[0] && d.patterns[0].variations) ? d.patterns[0].variations.length : 0);
    const isNeg = /negativ/i.test(pat.polarity || '');
    const varCount = (pat.variations || []).length;
    return (
      '<div class="pat-card">' +
        '<div class="pat-card-head">' +
          '<div class="pat-card-title-row">' +
            '<span class="pat-dot-ind ' + (isNeg ? 'neg' : 'pos') + '"></span>' +
            '<span class="pat-card-title">Frase ' + (pIdx + 1) + ' • ' + escapeHtml(pat.polarity || 'Padrão') + ' (' + varCount + ' variações)</span>' +
          '</div>' +
          '<span class="pat-fixo-pill">Fixo: ' + escapeHtml(cleanMold(pat)) + '</span>' +
        '</div>' +
        '<div class="pat-card-base">Base: « ' + escapeHtml(pat.sourcePhrase || '') + ' »' + (pat.sourcePt ? (' — ' + escapeHtml(pat.sourcePt)) : '') + '</div>' +
        '<div class="pat-var-list">' +
          (pat.variations || []).map((v, vIdx) => {
            const gIdx = baseOffset + vIdx;
            const isAct = gIdx === safeIdx;
            const isDone = Boolean(practicedMap[gIdx]);
            return (
              '<div class="pat-var-row' + (isAct ? ' active' : '') + '" onclick="cm_patPlayFlatIndex(' + gIdx + ',\'once\')">' +
                '<div class="pat-var-num">' + (gIdx + 1) + '</div>' +
                '<div class="pat-var-body">' +
                  '<div class="pat-var-de">' + formatInlineRowHtml(v) + '</div>' +
                  '<div class="pat-var-pt' + (CM_STATE.patternShowPt ? '' : ' hidden-pt') + '">' + escapeHtml(v.pt || '') + '</div>' +
                '</div>' +
                '<button type="button" class="pat-row-play" title="Ouvir esta frase" onclick="event.stopPropagation();cm_patPlayFlatIndex(' + gIdx + ',\'once\')">▶</button>' +
                '<button type="button" class="pat-row-check' + (isDone ? ' done' : '') + '" title="Marcar como praticada" onclick="event.stopPropagation();cm_patTogglePracticed(\'' + code + '\',' + gIdx + ')">' + (isDone ? '✓' : '') + '</button>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }).join('');

  const tipText = active.pattern.grammarTip || (active.v.note ? ('Peça trocada: ' + active.v.note) : '');
  const spdLabel = Number(CM_STATE.patternSpeed || 1.0).toFixed(CM_STATE.patternSpeed === 1.25 ? 2 : 1) + 'x';
  const counterLabel = String(safeIdx + 1).padStart(2, '0') + '/' + String(flat.length).padStart(2, '0');

  body.innerHTML =
    '<div class="pat-wrap">' +
      '<div class="pat-deck">' +
        '<div class="pat-deck-top">' +
          '<div class="pat-top-meta">' +
            '<span class="pat-meta-pill">📌 Frase ' + (active.patternIdx + 1) + ' da Lição • ' + escapeHtml(code) + '</span>' +
            '<span class="pat-pol-badge ' + (isActiveNeg ? 'neg' : 'pos') + '"><span class="pat-dot-ind ' + (isActiveNeg ? 'neg' : 'pos') + '"></span> ' + escapeHtml(active.pattern.polarity || 'Padrão') + '</span>' +
            '<span class="pat-base-pill">Base: « ' + escapeHtml(active.pattern.sourcePhrase || '') + ' »</span>' +
            '<span class="pat-count-pill">' + counterLabel + '</span>' +
          '</div>' +
          '<div class="pat-top-actions">' +
            '<button type="button" class="ed-btn' + (CM_STATE.patternShowPt ? ' on' : '') + '" onclick="CM_STATE.patternShowPt=!CM_STATE.patternShowPt;cm_renderPatternBlock(CM_STATE.patternCache[\'' + code + '\'],\'' + code + '\')">👁️ PT</button>' +
            '<button type="button" class="ed-btn' + (CM_STATE.patternBasePlaying ? ' on' : '') + '" onclick="cm_patPlayBase(\'' + code + '\')">🎧 Ouvir base</button>' +
            '<button type="button" class="ed-btn" onclick="cm_patNewRound(\'' + code + '\')" title="Gerar 10 novas combinações">🔄 Nova rodada</button>' +
          '</div>' +
        '</div>' +

        '<div class="pat-stage-box">' +
          '<div class="pat-stage-slots">' + formatStageHtml(active.v) + '</div>' +
          '<div class="pat-stage-pt' + (CM_STATE.patternShowPt ? '' : ' hidden-pt') + '" onclick="if(!CM_STATE.patternShowPt){CM_STATE.patternShowPt=true;cm_renderPatternBlock(CM_STATE.patternCache[\'' + code + '\'],\'' + code + '\')}"><b>BR</b> ' + escapeHtml(active.v.pt || '') + '</div>' +
          (tipText ? '<div class="pat-stage-tip">💡 <b>Dica:</b> ' + escapeHtml(tipText) + '</div>' : '') +
          '<div class="pat-status-row">' +
            '<div class="pat-eq' + (isPlaying ? ' playing' : '') + '"><span></span><span></span><span></span><span></span></div>' +
            '<div class="pat-track-bar"><div class="pat-track-fill' + (isPlaying ? ' playing' : '') + '"></div></div>' +
            '<span id="patAudioStatus" class="pat-status-pill">' + escapeHtml(CM_STATE.patternStatus || 'Pronto') + '</span>' +
          '</div>' +
        '</div>' +

        '<div class="pat-controls-6">' +
          '<button type="button" class="ed-btn pat-ctrl-btn" onclick="cm_patStep(-1)">◀ Anterior</button>' +
          (isPlaying && !CM_STATE.patternLoop && !CM_STATE.patternMarathon
            ? '<button type="button" class="ed-btn primary pat-ctrl-btn" onclick="cm_patStop();cm_renderPatternBlock(CM_STATE.patternCache[\'' + code + '\'],\'' + code + '\')">⏹ Parar</button>'
            : '<button type="button" class="ed-btn primary pat-ctrl-btn" onclick="cm_patPlayFlatIndex(' + safeIdx + ',\'once\')">▶ Ouvir 1x</button>') +
          '<button type="button" class="ed-btn pat-ctrl-btn pat-loop-btn' + (CM_STATE.patternLoop ? ' active-loop' : '') + '" onclick="cm_patToggleLoop()">' + (CM_STATE.patternLoop ? '⏹ Parar Looping' : '🔁 Looping') + '</button>' +
          '<button type="button" class="ed-btn pat-ctrl-btn pat-mar-btn' + (CM_STATE.patternMarathon ? ' active-loop' : '') + '" onclick="cm_patToggleMarathon()">' + (CM_STATE.patternMarathon ? '⏹ Parar Maratona' : '▶ Maratona 10') + '</button>' +
          '<button type="button" class="ed-btn pat-ctrl-btn pat-spd-cycle" onclick="cm_patCycleSpeed()" title="Toque para alternar a velocidade">' + spdLabel + '</button>' +
          '<button type="button" class="ed-btn pat-ctrl-btn" onclick="cm_patStep(1)">Próxima ▶</button>' +
        '</div>' +
      '</div>' +

      '<div class="pat-grid">' + cardsHtml + '</div>' +

      '<div class="pat-prog-card">' +
        '<div class="pat-prog-head">' +
          '<span>Praticadas nesta rodada: <b>' + practicedCount + '/' + flat.length + '</b></span>' +
          '<span class="pat-prog-pct">' + practicedPct + '%</span>' +
        '</div>' +
        '<div class="pat-prog-bar"><div class="pat-prog-fill" style="width:' + practicedPct + '%"></div></div>' +
        '<div class="pat-prog-foot">Áudio usa Voz Neural do Gemini em cache local (com fallback automático para voz do navegador).</div>' +
      '</div>' +
    '</div>';
}

/* ============================================================================
 * 🎮 DESAFIO INTERATIVO (8 MECÂNICAS REAIS USANDO DIÁLOGO + ÁUDIO DA LIÇÃO)
 * ============================================================================ */
function cm_setChallengeTab(tab) {
  cm_stopReadingAudio();
  CM_STATE.chTab = tab;
  cm_renderChallengeHub(false);
}

function cm_renderChallengeHub(forceNew) {
  const l = currentLesson(), body = document.getElementById('exBody');
  if (!l || !l.phrases || l.phrases.length < 2) {
    body.innerHTML = '<div class="lb-empty">Carregue uma lição com pelo menos 2 falas na Aba 5 para usar o Desafio Interativo.</div>';
    return;
  }

  const tabs = [
    ['match', '🧩 Parear FR↔PT'],
    ['cloze', '📝 Texto Cloze'],
    ['build', '🧱 Montar Frase'],
    ['blind', '🎧 Escuta Cega'],
    ['reply', '🎭 Resposta Rápida'],
    ['dictation', '✍️ Ditado Nativo'],
    ['order', '🔀 Ordem do Diálogo'],
    ['intruder', '🔍 Caça ao Intruso']
  ];

  const tabsHtml =
    '<div class="ch-tabs">' +
    tabs.map(([k, lbl]) =>
      '<button class="ch-tab ' + (CM_STATE.chTab === k ? 'active' : '') + '" onclick="cm_setChallengeTab(\'' + k + '\')">' + lbl + '</button>'
    ).join('') +
    '</div>';

  let stageHtml = '';
  if (CM_STATE.chTab === 'match') stageHtml = cm_renderChMatch(l, forceNew);
  else if (CM_STATE.chTab === 'cloze') stageHtml = cm_renderChCloze(l, forceNew);
  else if (CM_STATE.chTab === 'build') stageHtml = cm_renderChBuild(l, forceNew);
  else if (CM_STATE.chTab === 'blind') stageHtml = cm_renderChBlind(l, forceNew);
  else if (CM_STATE.chTab === 'reply') stageHtml = cm_renderChReply(l, forceNew);
  else if (CM_STATE.chTab === 'dictation') stageHtml = cm_renderChDictation(l, forceNew);
  else if (CM_STATE.chTab === 'order') stageHtml = cm_renderChOrder(l, forceNew);
  else stageHtml = cm_renderChIntruder(l, forceNew);

  body.innerHTML = tabsHtml + stageHtml;
}

/* 1. PAREAMENTO REAL (FR ↔ PT-BR EM 2 COLUNAS) */
function cm_initChMatch(l) {
  const valid = l.phrases.filter(p => getTargetText(p) && p.pt && p.pt !== '—');
  const chosen = cm_shuffleArray(valid).slice(0, Math.min(5, valid.length));
  CM_STATE.chMatch = {
    code: l.code,
    pairs: chosen.map((p, i) => ({ id: i, fr: getTargetText(p), pt: p.pt, phrase: p })),
    rightOrder: cm_shuffleArray(chosen.map((_, i) => i)),
    selectedLeft: null,
    matched: {},
    err: null,
    mistakes: 0
  };
}

function cm_renderChMatch(l, forceNew) {
  if (forceNew || !CM_STATE.chMatch || CM_STATE.chMatch.code !== l.code) cm_initChMatch(l);
  const st = CM_STATE.chMatch;
  const doneCount = Object.keys(st.matched).length;
  const allDone = doneCount === st.pairs.length && st.pairs.length > 0;

  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🧩 PAREAMENTO • ' + escapeHtml(l.code) + '</span><div style="font-size:15px;font-weight:800">Conecte cada frase em Francês ao seu sentido em Português</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center">' +
          '<span class="chip ' + (allDone ? 'done-tag' : '') + '">' + doneCount + '/' + st.pairs.length + ' pares</span>' +
          '<button class="ed-btn primary" onclick="cm_renderChallengeHub(true)">🔀 Nova rodada</button>' +
        '</div>' +
      '</div>' +
      '<div class="ch-match-grid">' +
        '<div class="ch-match-col"><div class="ch-col-label">🇫🇷 Francês</div>' +
          st.pairs.map((p, i) => {
            const cls = st.matched[i] ? 'matched' : (st.selectedLeft === i ? 'selected' : (st.err && st.err.l === i ? 'err' : ''));
            return '<button class="ch-match-btn ' + cls + '" onclick="cm_chMatchTap(\'l\',' + i + ')">' + escapeHtml(p.fr) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="ch-match-col"><div class="ch-col-label">🇧🇷 Português</div>' +
          st.rightOrder.map(pid => {
            const p = st.pairs[pid];
            const cls = st.matched[pid] ? 'matched' : (st.err && st.err.r === pid ? 'err' : '');
            return '<button class="ch-match-btn ' + cls + '" onclick="cm_chMatchTap(\'r\',' + pid + ')">' + escapeHtml(p.pt) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      (allDone ? '<div class="ex-exp"><b>🎉 Rodada concluída!</b> Erros: ' + st.mistakes + ' — Toque em <b>🔀 Nova rodada</b> para sortear outros pares.</div>' : '') +
    '</div>'
  );
}

function cm_chMatchTap(side, id) {
  const st = CM_STATE.chMatch;
  if (!st) return;
  st.err = null;
  if (side === 'l') {
    if (st.matched[id]) { cm_playPhraseClip(st.pairs[id].phrase, 1.0); return; }
    st.selectedLeft = (st.selectedLeft === id) ? null : id;
    cm_playPhraseClip(st.pairs[id].phrase, 1.0);
    cm_renderChallengeHub(false);
    return;
  }
  if (st.selectedLeft === null) { showToast('Toque primeiro em uma frase em Francês à esquerda.'); return; }
  if (st.selectedLeft === id) {
    st.matched[id] = true;
    st.selectedLeft = null;
    cm_playFxTone(true);
    if (Object.keys(st.matched).length === st.pairs.length) cm_fxCelebrateBlock();
  } else {
    st.err = { l: st.selectedLeft, r: id };
    st.selectedLeft = null;
    st.mistakes++;
    cm_playFxTone(false);
  }
  cm_renderChallengeHub(false);
}

/* 2. TEXTO CORRIDO COM LACUNAS (CLOZE REAL) */
function cm_initChCloze(l) {
  const allWords = [];
  l.phrases.forEach(p => {
    const ws = getTargetText(p).match(/[A-Za-zÀ-ÿœŒæÆ'-]{3,}/g) || [];
    ws.forEach(w => { if (allWords.indexOf(w) === -1) allWords.push(w); });
  });
  const pool = allWords.concat(['merci', 'bonjour', 'très', 'mais', 'aussi', 'ici', 'bien', 'toujours', 'encore', 'oui']);

  const slots = [];
  const lines = l.phrases.map((p, pIdx) => {
    const txt = getTargetText(p);
    const matches = [];
    const re = /[A-Za-zÀ-ÿœŒæÆ'-]{3,}/g;
    let m;
    while ((m = re.exec(txt)) !== null) {
      if (m[0].length >= 4) matches.push({ word: m[0], index: m.index, len: m[0].length });
    }
    if (!matches.length || slots.length >= 6) {
      return { pIdx, before: txt, slotId: -1, after: '', pt: p.pt, phrase: p };
    }
    const pick = matches[Math.floor(Math.random() * matches.length)];
    const distractors = cm_shuffleArray(pool.filter(w => w.toLowerCase() !== pick.word.toLowerCase())).slice(0, 2);
    const options = cm_shuffleArray([pick.word].concat(distractors));
    const slotId = slots.length;
    slots.push({ id: slotId, answer: pick.word, options: options, chosen: '', ok: false, phrase: p });
    return { pIdx, before: txt.slice(0, pick.index), slotId: slotId, after: txt.slice(pick.index + pick.len), pt: p.pt, phrase: p };
  });

  CM_STATE.chCloze = { code: l.code, lines: lines, slots: slots, activeSlot: slots.length ? 0 : -1 };
}

function cm_renderChCloze(l, forceNew) {
  if (forceNew || !CM_STATE.chCloze || CM_STATE.chCloze.code !== l.code) cm_initChCloze(l);
  const st = CM_STATE.chCloze;
  const okCount = st.slots.filter(s => s.ok).length;
  const active = st.activeSlot >= 0 ? st.slots[st.activeSlot] : null;

  const textHtml = st.lines.map(ln => {
    if (ln.slotId === -1) return '<span>' + escapeHtml(ln.before) + '</span>';
    const sl = st.slots[ln.slotId];
    const cls = (st.activeSlot === sl.id ? 'active ' : '') + (sl.chosen ? (sl.ok ? 'ok' : 'err') : '');
    return '<span>' + escapeHtml(ln.before) + '</span>' +
      '<button class="ch-slot ' + cls + '" onclick="cm_chClozeSelect(' + sl.id + ')">' + escapeHtml(sl.chosen || '_____') + '</button>' +
      '<span>' + escapeHtml(ln.after) + '</span>';
  }).join(' ');

  const pickerHtml = active ? (
    '<div class="ch-picker">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '<span style="font-size:12.5px;font-weight:800">Lacuna #' + (active.id + 1) + ' — Escolha a palavra que completa o diálogo:</span>' +
        '<button class="ed-btn" onclick="cm_chClozePlayActive()">🔊 Ouvir frase</button>' +
      '</div>' +
      '<div class="ex-opts">' +
        active.options.map((opt, idx) => {
          let cls = 'ex-opt-btn';
          if (active.chosen === opt) cls += (active.ok ? ' chosen-ok' : ' chosen-err');
          return '<button class="' + cls + '" onclick="cm_chClozePick(' + active.id + ',' + idx + ')">' + escapeHtml(opt) + '</button>';
        }).join('') +
      '</div>' +
    '</div>'
  ) : '';

  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">📝 TEXTO CORRIDO (CLOZE) • ' + escapeHtml(l.code) + '</span><div style="font-size:15px;font-weight:800">Toque em cada lacuna do diálogo e complete em Francês</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center">' +
          '<span class="chip ' + (okCount === st.slots.length ? 'done-tag' : '') + '">' + okCount + '/' + st.slots.length + ' certas</span>' +
          '<button class="ed-btn primary" onclick="cm_renderChallengeHub(true)">✨ Sortear novas</button>' +
        '</div>' +
      '</div>' +
      '<div class="ch-cloze-text">' + textHtml + '</div>' +
      pickerHtml +
    '</div>'
  );
}

function cm_chClozeSelect(slotId) {
  if (!CM_STATE.chCloze) return;
  CM_STATE.chCloze.activeSlot = slotId;
  cm_renderChallengeHub(false);
}

function cm_chClozePlayActive() {
  const st = CM_STATE.chCloze;
  if (!st || st.activeSlot < 0) return;
  cm_playPhraseClip(st.slots[st.activeSlot].phrase, 0.95);
}

function cm_chClozePick(slotId, optIdx) {
  const st = CM_STATE.chCloze;
  if (!st || !st.slots[slotId]) return;
  const sl = st.slots[slotId];
  const opt = sl.options[optIdx];
  const wasAllOk = st.slots.every(x => x.ok);
  sl.chosen = opt;
  sl.ok = opt.toLowerCase() === sl.answer.toLowerCase();
  cm_playFxTone(sl.ok);
  if (sl.ok) {
    const nextPending = st.slots.find(x => !x.ok);
    if (nextPending) st.activeSlot = nextPending.id;
    else if (!wasAllOk) cm_fxCelebrateBlock();
  }
  cm_renderChallengeHub(false);
}

/* 3. MONTAR FRASE EM FRANCÊS */
function cm_initChBuild(l, idx) {
  const list = l.phrases.filter(p => getTargetText(p).trim().split(/\s+/).length >= 2);
  const safeIdx = Math.max(0, Math.min(list.length - 1, Number(idx) || 0));
  const ph = list[safeIdx];
  const tokens = ph ? getTargetText(ph).trim().split(/\s+/) : [];
  CM_STATE.chBuild = {
    code: l.code, list: list, idx: safeIdx, phrase: ph, tokens: tokens,
    pool: cm_shuffleArray(tokens.map((t, i) => ({ id: i, text: t }))),
    picked: [], status: 'idle'
  };
}

function cm_renderChBuild(l, forceNew) {
  if (forceNew || !CM_STATE.chBuild || CM_STATE.chBuild.code !== l.code) cm_initChBuild(l, 0);
  const st = CM_STATE.chBuild;
  if (!st.phrase) return '<div class="lb-empty">Sem frases suficientes para montar.</div>';

  const trayCls = st.status === 'ok' ? 'ok' : (st.status === 'err' ? 'err' : '');
  const placedHtml = st.picked.map((id, pos) => {
    const tok = st.pool.find(x => x.id === id);
    return '<button class="ch-chip placed" onclick="cm_chBuildUnpick(' + pos + ')">' + escapeHtml(tok ? tok.text : '') + ' ✕</button>';
  }).join('');

  const bankHtml = st.pool.map(tok => {
    const used = st.picked.indexOf(tok.id) !== -1;
    return '<button class="ch-chip ' + (used ? 'used' : '') + '" ' + (used ? 'disabled' : '') + ' onclick="cm_chBuildPick(' + tok.id + ')">' + escapeHtml(tok.text) + '</button>';
  }).join('');

  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🧱 MONTAR EM FRANCÊS • ' + (st.idx + 1) + '/' + st.list.length + '</span><div style="font-size:16px;font-weight:800;margin-top:3px">"' + escapeHtml(st.phrase.pt) + '"</div></div>' +
        '<div style="display:flex;gap:6px"><button class="ed-btn" onclick="cm_playPhraseClip(CM_STATE.chBuild.phrase, 0.95)">🔊 Ouvir</button><button class="ed-btn" onclick="cm_chBuildStep(-1)">◀</button><button class="ed-btn primary" onclick="cm_chBuildStep(1)">Próxima ▶</button></div>' +
      '</div>' +
      '<div class="ch-answer-tray ' + trayCls + '">' +
        (placedHtml || '<span style="font-size:13px;color:var(--muted)">Toque nas fichas abaixo para montar a frase em francês...</span>') +
      '</div>' +
      '<div class="ch-word-bank">' + bankHtml + '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '<button class="ed-btn primary" onclick="cm_chBuildCheck()">✓ Conferir frase</button>' +
        '<button class="ed-btn" onclick="cm_chBuildClear()">↺ Limpar</button>' +
        (st.status === 'ok' ? '<span class="chip done-tag">✅ Perfeito!</span>' : '') +
        (st.status === 'err' ? '<span class="chip" style="color:var(--red);border-color:var(--red)">❌ Gabarito: ' + escapeHtml(getTargetText(st.phrase)) + '</span>' : '') +
      '</div>' +
    '</div>'
  );
}

function cm_chBuildPick(tokId) {
  const st = CM_STATE.chBuild;
  if (!st || st.picked.indexOf(tokId) !== -1) return;
  st.picked.push(tokId); st.status = 'idle';
  cm_renderChallengeHub(false);
}
function cm_chBuildUnpick(pos) {
  const st = CM_STATE.chBuild;
  if (!st) return;
  st.picked.splice(pos, 1); st.status = 'idle';
  cm_renderChallengeHub(false);
}
function cm_chBuildClear() {
  if (!CM_STATE.chBuild) return;
  CM_STATE.chBuild.picked = []; CM_STATE.chBuild.status = 'idle';
  cm_renderChallengeHub(false);
}
function cm_chBuildStep(delta) {
  const l = currentLesson(), st = CM_STATE.chBuild;
  if (!l || !st) return;
  cm_initChBuild(l, (st.idx + delta + st.list.length) % st.list.length);
  cm_renderChallengeHub(false);
}
function cm_chBuildCheck() {
  const st = CM_STATE.chBuild;
  if (!st) return;
  const built = st.picked.map(id => { const t = st.pool.find(x => x.id === id); return t ? t.text : ''; }).join(' ').trim();
  const ok = cm_normalizeText(built) === cm_normalizeText(getTargetText(st.phrase));
  st.status = ok ? 'ok' : 'err';
  cm_playFxTone(ok);
  if (ok) cm_playPhraseClip(st.phrase, 1.0);
  cm_renderChallengeHub(false);
}

/* 4. ESCUTA CEGA */
function cm_initChBlind(l, idx, score) {
  const list = l.phrases;
  const safeIdx = Math.max(0, Math.min(list.length - 1, Number(idx) || 0));
  const target = list[safeIdx];
  const others = cm_shuffleArray(list.filter((_, i) => i !== safeIdx)).slice(0, 3);
  CM_STATE.chBlind = { code: l.code, list: list, idx: safeIdx, target: target, options: cm_shuffleArray([target].concat(others)), chosenIdx: -1, ok: false, score: Number(score) || 0 };
}

function cm_renderChBlind(l, forceNew) {
  if (forceNew || !CM_STATE.chBlind || CM_STATE.chBlind.code !== l.code) cm_initChBlind(l, 0, 0);
  const st = CM_STATE.chBlind;
  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🎧 ESCUTA CEGA • ' + (st.idx + 1) + '/' + st.list.length + '</span><div style="font-size:15px;font-weight:800">Ouça o áudio sem texto e escolha exatamente o que foi dito</div></div>' +
        '<span class="chip done-tag">Acertos: ' + st.score + '</span>' +
      '</div>' +
      '<div class="ch-blind-box">' +
        '<button class="ch-blind-play" onclick="cm_playPhraseClip(CM_STATE.chBlind.target, 1.0)">🔊 Ouvir fala (1.0x)</button>' +
        '<div style="display:flex;gap:8px">' +
          '<button class="ed-btn" onclick="cm_playPhraseClip(CM_STATE.chBlind.target, 0.8)">🐢 Mais devagar (0.8x)</button>' +
          '<button class="ed-btn" onclick="cm_chBlindNext()">Próxima fala ▶</button>' +
        '</div>' +
      '</div>' +
      '<div class="ex-opts">' +
        st.options.map((opt, oi) => {
          let cls = 'ex-opt-btn';
          if (st.chosenIdx === oi) cls += (st.ok ? ' chosen-ok' : ' chosen-err');
          else if (st.chosenIdx !== -1 && opt.row === st.target.row) cls += ' chosen-ok';
          return '<button class="' + cls + '" onclick="cm_chBlindPick(' + oi + ')">' + escapeHtml(getTargetText(opt)) + '</button>';
        }).join('') +
      '</div>' +
      (st.chosenIdx !== -1 ? '<div class="ex-exp"><b>' + (st.ok ? '✅ Ouvido afiado!' : '❌ Era: ' + escapeHtml(getTargetText(st.target))) + '</b> — ' + escapeHtml(st.target.pt) + '</div>' : '') +
    '</div>'
  );
}

function cm_chBlindPick(oi) {
  const st = CM_STATE.chBlind;
  if (!st || st.chosenIdx !== -1) return;
  st.chosenIdx = oi; st.ok = st.options[oi].row === st.target.row;
  if (st.ok) st.score++;
  cm_playFxTone(st.ok);
  cm_renderChallengeHub(false);
}
function cm_chBlindNext() {
  const l = currentLesson(), st = CM_STATE.chBlind;
  if (!l || !st) return;
  cm_initChBlind(l, (st.idx + 1) % st.list.length, st.score);
  cm_renderChallengeHub(false);
  cm_playPhraseClip(CM_STATE.chBlind.target, 1.0);
}

/* 5. RESPOSTA RÁPIDA */
function cm_initChReply(l, idx, score) {
  const list = l.phrases, pairs = [];
  for (let i = 0; i < list.length - 1; i++) pairs.push({ cue: list[i], reply: list[i + 1], turn: i + 1 });
  const safeIdx = Math.max(0, Math.min(Math.max(0, pairs.length - 1), Number(idx) || 0));
  const curr = pairs[safeIdx] || { cue: list[0], reply: list[list.length - 1], turn: 1 };
  const distractors = cm_shuffleArray(list.filter(p => p.row !== curr.reply.row && p.row !== curr.cue.row)).slice(0, 2);
  CM_STATE.chReply = { code: l.code, pairs: pairs, idx: safeIdx, cue: curr.cue, reply: curr.reply, options: cm_shuffleArray([curr.reply].concat(distractors)), chosenIdx: -1, ok: false, score: Number(score) || 0 };
}

function cm_renderChReply(l, forceNew) {
  if (forceNew || !CM_STATE.chReply || CM_STATE.chReply.code !== l.code) cm_initChReply(l, 0, 0);
  const st = CM_STATE.chReply;
  if (!st.pairs.length) return '<div class="lb-empty">A lição precisa de pelo menos 2 falas para o modo Resposta Rápida.</div>';

  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🎭 RESPOSTA RÁPIDA • TURNO ' + (st.idx + 1) + '/' + st.pairs.length + '</span><div style="font-size:15px;font-weight:800">Ouça a fala do interlocutor e escolha a resposta natural seguinte</div></div>' +
        '<span class="chip done-tag">Acertos: ' + st.score + '</span>' +
      '</div>' +
      '<div class="ch-cue-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="ed-kicker">💬 FALA RECEBIDA</span><button class="ed-btn primary" onclick="cm_playPhraseClip(CM_STATE.chReply.cue, 1.0)">🔊 Ouvir fala</button></div>' +
        '<div style="font-size:17px;font-weight:800;margin-top:6px">' + escapeHtml(getTargetText(st.cue)) + '</div>' +
        '<div style="font-size:12.5px;color:var(--muted);margin-top:2px">' + escapeHtml(st.cue.pt || '') + '</div>' +
      '</div>' +
      '<div class="ex-opts">' +
        st.options.map((opt, oi) => {
          let cls = 'ex-opt-btn';
          if (st.chosenIdx === oi) cls += (st.ok ? ' chosen-ok' : ' chosen-err');
          else if (st.chosenIdx !== -1 && opt.row === st.reply.row) cls += ' chosen-ok';
          return '<button class="' + cls + '" onclick="cm_chReplyPick(' + oi + ')">' + escapeHtml(getTargetText(opt)) + '</button>';
        }).join('') +
      '</div>' +
      (st.chosenIdx !== -1 ? '<div class="ex-exp" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div><b>' + (st.ok ? '✅ Reflexo afiado!' : '❌ Resposta esperada: ' + escapeHtml(getTargetText(st.reply))) + '</b> — ' + escapeHtml(st.reply.pt || '') + '</div><button class="ed-btn primary" onclick="cm_chReplyNext()">Próximo turno ▶</button></div>' : '') +
    '</div>'
  );
}

function cm_chReplyPick(oi) {
  const st = CM_STATE.chReply;
  if (!st || st.chosenIdx !== -1) return;
  st.chosenIdx = oi; st.ok = st.options[oi].row === st.reply.row;
  if (st.ok) st.score++;
  cm_playFxTone(st.ok); cm_playPhraseClip(st.reply, 1.0);
  cm_renderChallengeHub(false);
}
function cm_chReplyNext() {
  const l = currentLesson(), st = CM_STATE.chReply;
  if (!l || !st) return;
  cm_initChReply(l, (st.idx + 1) % st.pairs.length, st.score);
  cm_renderChallengeHub(false);
  cm_playPhraseClip(CM_STATE.chReply.cue, 1.0);
}

/* 6. DITADO NATIVO */
function cm_initChDictation(l, idx, score) {
  const list = l.phrases;
  const safeIdx = Math.max(0, Math.min(list.length - 1, Number(idx) || 0));
  CM_STATE.chDictation = { code: l.code, list: list, idx: safeIdx, phrase: list[safeIdx], input: '', hintCount: 0, checked: false, ok: false, score: Number(score) || 0 };
}

function cm_renderChDictation(l, forceNew) {
  if (forceNew || !CM_STATE.chDictation || CM_STATE.chDictation.code !== l.code) cm_initChDictation(l, 0, 0);
  const st = CM_STATE.chDictation;
  const target = getTargetText(st.phrase);
  const words = target.split(/\s+/).filter(Boolean);
  const hintPreview = st.hintCount > 0 ? '<div class="chip" style="margin-bottom:8px">💡 Dica: ' + escapeHtml(words.slice(0, st.hintCount).join(' ') + ' ...') + '</div>' : '';

  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">✍️ DITADO NATIVO • ' + (st.idx + 1) + '/' + st.list.length + '</span><div style="font-size:15px;font-weight:800">Ouça o áudio real da lição e digite o que você ouviu</div></div>' +
        '<span class="chip done-tag">Acertos: ' + st.score + '</span>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="ed-btn primary" onclick="cm_playPhraseClip(CM_STATE.chDictation.phrase, 1.0)">🔊 Ouvir (1.0x)</button>' +
        '<button class="ed-btn" onclick="cm_playPhraseClip(CM_STATE.chDictation.phrase, 0.8)">🐢 Lento (0.8x)</button>' +
        '<button class="ed-btn" onclick="cm_chDictHint()">💡 Dica</button>' +
      '</div>' +
      hintPreview +
      '<input id="chDictInput" class="ch-dict-input" type="text" value="' + escapeHtml(st.input) + '" placeholder="Digite a frase em francês..." oninput="CM_STATE.chDictation.input=this.value" onkeydown="if(event.key===\'Enter\')cm_chDictCheck()" />' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="ed-btn primary" onclick="cm_chDictCheck()">✓ Conferir ditado</button>' +
        '<button class="ed-btn" onclick="cm_chDictNext()">Próxima ▶</button>' +
      '</div>' +
      (st.checked ? '<div class="ex-exp"><b>' + (st.ok ? '✅ Ditado impecável!' : '❌ Gabarito: ' + escapeHtml(target)) + '</b>' + (st.phrase.pt ? ' — ' + escapeHtml(st.phrase.pt) : '') + '</div>' : '') +
    '</div>'
  );
}

function cm_chDictHint() {
  const st = CM_STATE.chDictation;
  if (!st) return;
  st.hintCount = Math.min(getTargetText(st.phrase).split(/\s+/).filter(Boolean).length, st.hintCount + 1);
  cm_renderChallengeHub(false);
}
function cm_chDictCheck() {
  const st = CM_STATE.chDictation;
  if (!st) return;
  const inpEl = document.getElementById('chDictInput');
  st.input = inpEl ? inpEl.value : st.input;
  const ok = cm_normalizeText(st.input) === cm_normalizeText(getTargetText(st.phrase));
  if (ok && !st.ok) st.score++;
  st.checked = true; st.ok = ok;
  cm_playFxTone(ok);
  cm_renderChallengeHub(false);
}
function cm_chDictNext() {
  const l = currentLesson(), st = CM_STATE.chDictation;
  if (!l || !st) return;
  cm_initChDictation(l, (st.idx + 1) % st.list.length, st.score);
  cm_renderChallengeHub(false);
  cm_playPhraseClip(CM_STATE.chDictation.phrase, 1.0);
}

/* 7. ORDEM DO DIÁLOGO */
function cm_initChOrder(l) {
  const slice = l.phrases.slice(0, Math.min(6, l.phrases.length));
  CM_STATE.chOrder = {
    code: l.code, expectedRows: slice.map(p => p.row),
    pool: cm_shuffleArray(slice.map((p, i) => ({ row: p.row, order: i + 1, text: getTargetText(p), phrase: p }))),
    pickedRows: [], errRow: null, done: false
  };
}

function cm_renderChOrder(l, forceNew) {
  if (forceNew || !CM_STATE.chOrder || CM_STATE.chOrder.code !== l.code) cm_initChOrder(l);
  const st = CM_STATE.chOrder;
  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🔀 ORDEM DO DIÁLOGO • ' + escapeHtml(l.code) + '</span><div style="font-size:15px;font-weight:800">Toque nas falas na ordem exata em que acontecem na cena</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center"><span class="chip ' + (st.done ? 'done-tag' : '') + '">' + st.pickedRows.length + '/' + st.expectedRows.length + '</span><button class="ed-btn primary" onclick="cm_renderChallengeHub(true)">🔀 Embaralhar</button></div>' +
      '</div>' +
      '<div class="ch-order-list">' +
        st.pool.map(item => {
          const pos = st.pickedRows.indexOf(item.row);
          const isPicked = pos !== -1, isErr = st.errRow === item.row;
          return '<button class="ch-order-item' + (isPicked ? ' picked' : '') + (isErr ? ' err' : '') + '" onclick="cm_chOrderTap(' + item.row + ')"><span class="ch-order-badge">' + (isPicked ? ('#' + (pos + 1)) : '○') + '</span><span style="flex:1;text-align:left">' + escapeHtml(item.text) + '</span></button>';
        }).join('') +
      '</div>' +
      (st.done ? '<div class="ex-exp"><b>🎉 Cena montada na ordem correta!</b> Toque em <b>🔀 Embaralhar</b> para repetir.</div>' : '') +
    '</div>'
  );
}

function cm_chOrderTap(row) {
  const st = CM_STATE.chOrder;
  if (!st || st.done) return;
  const item = st.pool.find(x => x.row === row);
  if (item) cm_playPhraseClip(item.phrase, 1.0);
  if (st.pickedRows.indexOf(row) !== -1) return;
  if (row === st.expectedRows[st.pickedRows.length]) {
    st.errRow = null; st.pickedRows.push(row); cm_playFxTone(true);
    if (st.pickedRows.length === st.expectedRows.length) {
      st.done = true;
      cm_fxCelebrateBlock();
      showToast('🎉 Diálogo completo na ordem certa!');
    }
  } else { st.errRow = row; cm_playFxTone(false); }
  cm_renderChallengeHub(false);
}

/* 8. CAÇA AO INTRUSO */
function cm_initChIntruder(l, idx, score) {
  const candidates = l.phrases.filter(p => getTargetText(p).trim().split(/\s+/).length >= 3);
  const poolList = candidates.length ? candidates : l.phrases;
  const safeIdx = Math.max(0, Math.min(poolList.length - 1, Number(idx) || 0));
  const phrase = poolList[safeIdx];
  const origWords = getTargetText(phrase).trim().split(/\s+/);
  const otherWords = [];
  l.phrases.forEach(p => {
    if (p.row === phrase.row) return;
    (getTargetText(p).match(/[A-Za-zÀ-ÿœŒæÆ'-]{3,}/g) || []).forEach(w => { if (otherWords.indexOf(w) === -1) otherWords.push(w); });
  });
  const eligible = origWords.map((w, i) => ({ w, i })).filter(x => x.w.replace(/[^A-Za-zÀ-ÿœŒæÆ'-]/g, '').length >= 3);
  const chosenSlot = eligible.length ? eligible[Math.floor(Math.random() * eligible.length)].i : 0;
  const intruderWord = otherWords.length ? otherWords[Math.floor(Math.random() * otherWords.length)] : (origWords[chosenSlot].toLowerCase() === 'merci' ? 'pardon' : 'merci');
  CM_STATE.chIntruder = { code: l.code, list: poolList, idx: safeIdx, phrase: phrase, origWords: origWords, intruderIdx: chosenSlot, intruderWord: intruderWord, chosenIdx: -1, ok: false, score: Number(score) || 0 };
}

function cm_renderChIntruder(l, forceNew) {
  if (forceNew || !CM_STATE.chIntruder || CM_STATE.chIntruder.code !== l.code) cm_initChIntruder(l, 0, 0);
  const st = CM_STATE.chIntruder;
  const wordsHtml = st.origWords.map((w, i) => {
    const shown = (i === st.intruderIdx) ? st.intruderWord : w;
    let cls = 'ch-word-btn';
    if (st.chosenIdx !== -1) {
      if (i === st.intruderIdx) cls += ' intruder-found';
      else if (i === st.chosenIdx && !st.ok) cls += ' wrong';
    }
    return '<button class="' + cls + '" onclick="cm_chIntruderTap(' + i + ')">' + escapeHtml(shown) + '</button>';
  }).join(' ');

  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🔍 CAÇA AO INTRUSO • ' + (st.idx + 1) + '/' + st.list.length + '</span><div style="font-size:15px;font-weight:800">Ouça o áudio real e toque na palavra intrusa que não pertence à frase</div></div>' +
        '<span class="chip done-tag">Acertos: ' + st.score + '</span>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="ed-btn primary" onclick="cm_playPhraseClip(CM_STATE.chIntruder.phrase, 1.0)">🔊 Ouvir frase real</button>' +
        '<button class="ed-btn" onclick="cm_chIntruderNext()">Próxima frase ▶</button>' +
      '</div>' +
      '<div class="ch-intruder-sentence">' + wordsHtml + '</div>' +
      (st.chosenIdx !== -1 ? '<div class="ex-exp"><b>' + (st.ok ? '✅ Olho clínico!' : '❌ A intrusa era "' + escapeHtml(st.intruderWord) + '"') + '</b> — Original: <b>' + escapeHtml(st.origWords[st.intruderIdx]) + '</b>' + (st.phrase.pt ? ' (' + escapeHtml(st.phrase.pt) + ')' : '') + '</div>' : '') +
    '</div>'
  );
}

function cm_chIntruderTap(i) {
  const st = CM_STATE.chIntruder;
  if (!st || st.chosenIdx !== -1) return;
  st.chosenIdx = i; st.ok = i === st.intruderIdx;
  if (st.ok) st.score++;
  cm_playFxTone(st.ok);
  cm_renderChallengeHub(false);
}
function cm_chIntruderNext() {
  const l = currentLesson(), st = CM_STATE.chIntruder;
  if (!l || !st) return;
  cm_initChIntruder(l, (st.idx + 1) % st.list.length, st.score);
  cm_renderChallengeHub(false);
  cm_playPhraseClip(CM_STATE.chIntruder.phrase, 1.0);
}

/* ===== BLOCO 6 • LEITURA EDITORIAL (VERTICAL + HOLOFOTE DUPLO FR↔PT + LOOPING) ===== */
function cm_getReadingChecks(d, code) {
  if (Array.isArray(d && d.checks) && d.checks.length) return d.checks;
  const key = (d && d.clozeAnswer) || (code + ' vocabulário');
  return [
    { q: 'Qual é o tema central deste texto corrido?', options: ['Rotina e contexto da ' + code, 'Receita culinária', 'Previsão do tempo'], answerIdx: 0 },
    { q: 'Qual elemento-chave aparece na leitura?', options: ['Nenhuma palavra da lição', String(key), 'Apenas números romanos'], answerIdx: 1 },
    { q: 'O desfecho escolhido mantém coerência com a cena?', options: ['Sim, faz sentido no contexto', 'Não, contradiz o título', 'É um idioma diferente'], answerIdx: 0 }
  ];
}

function cm_answerReadingGate(code, qIdx, optIdx) {
  const storeKey = 'cm_read_gate_fr_' + code;
  let answers = {};
  try { answers = JSON.parse(localStorage.getItem(storeKey) || '{}'); } catch (e) {}
  const d = CM_STATE.readingCache[code];
  const checks = cm_getReadingChecks(d || {}, code);

  let prevHits = 0;
  checks.forEach((c, i) => { if (answers[i] === c.answerIdx) prevHits++; });
  const prevUnlocked = checks.length ? Math.round((prevHits / checks.length) * 100) > 85 : false;

  answers[qIdx] = optIdx;
  localStorage.setItem(storeKey, JSON.stringify(answers));
  const ok = Boolean(checks[qIdx] && checks[qIdx].answerIdx === optIdx);
  cm_playFxTone(ok);

  let newHits = 0;
  checks.forEach((c, i) => { if (answers[i] === c.answerIdx) newHits++; });
  const nowUnlocked = checks.length ? Math.round((newHits / checks.length) * 100) > 85 : false;
  if (!prevUnlocked && nowUnlocked) cm_fxCelebrateBlock();

  cm_updateSatRings();
  cm_renderReadingBlock(d, code);
}

function cm_advanceAfterReading() {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.readingCache[code];
  const checks = cm_getReadingChecks(d || {}, code);
  let answers = {};
  try { answers = JSON.parse(localStorage.getItem('cm_read_gate_fr_' + code) || '{}'); } catch (e) {}
  let hits = 0;
  checks.forEach((c, i) => { if (answers[i] === c.answerIdx) hits++; });
  const pct = checks.length ? Math.round((hits / checks.length) * 100) : 0;

  if (pct <= 85) {
    showToast('🔒 Trava ativa: você fez ' + pct + '%. Precisa passar de 85% para avançar.');
    return;
  }
  const nextIdx = Math.min((STATE.lessons || []).length - 1, (STATE.lessonIdx || 0) + 1);
  if (nextIdx !== STATE.lessonIdx) {
    cm_stopReadingAudio();
    selectLesson(nextIdx);
    cm_returnHome();
    showToast('🟢 Aprovado (' + pct + '%)! Avançou para ' + STATE.lessons[nextIdx].code + '.');
  } else {
    showToast('🟢 Aprovado (' + pct + '%)!');
  }
}

function cm_renderReadingBlock(d, code) {
  const body = document.getElementById('exBody');
  if (!d) return;
  const chosen = CM_STATE.readingChoice === 'B' ? d.optionB : d.optionA;
  const paras = d.paragraphs || [];
  const flat = s => String(s || '').replace(/\s*\n+\s*/g, ' ').trim();

  const checks = cm_getReadingChecks(d, code);
  let answers = {};
  try { answers = JSON.parse(localStorage.getItem('cm_read_gate_fr_' + code) || '{}'); } catch (e) {}
  let hits = 0;
  checks.forEach((c, i) => { if (answers[i] === c.answerIdx) hits++; });
  const pct = checks.length ? Math.round((hits / checks.length) * 100) : 0;
  const unlocked = pct > 85;

  const spansFrHtml = paras.map((p, idx) =>
    '<span class="ed-span' + (CM_STATE.readingSpot && CM_READ_AUDIO.playing && idx === CM_READ_AUDIO.idx ? ' active-spot' : '') + '" onclick="cm_playReadingNeural(' + idx + ')">' + escapeHtml(flat(p.target)) + '</span>'
  ).join(' ') + (chosen && chosen.endingTarget
    ? ' <span class="ed-span' + (CM_STATE.readingSpot && CM_READ_AUDIO.playing && paras.length === CM_READ_AUDIO.idx ? ' active-spot' : '') + '" onclick="cm_playReadingNeural(' + paras.length + ')">' + escapeHtml(flat(chosen.endingTarget)) + '</span>'
    : '');

  const spansPtHtml = paras.map((p, idx) =>
    '<span class="ed-pt-span' + (CM_STATE.readingSpot && CM_READ_AUDIO.playing && idx === CM_READ_AUDIO.idx ? ' active-spot' : '') + '" onclick="cm_playReadingNeural(' + idx + ')">' + escapeHtml(flat(p.pt)) + '</span>'
  ).join(' ') + (chosen && chosen.endingPt
    ? ' <span class="ed-pt-span' + (CM_STATE.readingSpot && CM_READ_AUDIO.playing && paras.length === CM_READ_AUDIO.idx ? ' active-spot' : '') + '" onclick="cm_playReadingNeural(' + paras.length + ')">' + escapeHtml(flat(chosen.endingPt)) + '</span>'
    : '');

  body.innerHTML =
    '<div class="ed-card">' +
      '<div class="ed-toolbar">' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
          '<button class="ed-btn primary" onclick="cm_playReadingNeural(0)">✨ Ouvir Neural</button>' +
          '<button class="ed-btn" onclick="cm_stopReadingAudio()">⏹ Parar</button>' +
          '<span id="readAudioStatus" class="chip">' + (CM_READ_AUDIO.playing ? '✨ Tocando...' : 'Pronto') + '</span>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          '<button class="ed-btn' + (CM_STATE.readingSpot ? ' on' : '') + '" onclick="CM_STATE.readingSpot=!CM_STATE.readingSpot;cm_renderReadingBlock(CM_STATE.readingCache[\'' + code + '\'],\'' + code + '\')">✨ Holofote</button>' +
          '<button class="ed-btn' + (CM_STATE.readingShowPt ? ' on' : '') + '" onclick="CM_STATE.readingShowPt=!CM_STATE.readingShowPt;cm_renderReadingBlock(CM_STATE.readingCache[\'' + code + '\'],\'' + code + '\')">👁️ PT</button>' +
          '<button class="ed-btn" onclick="cm_stopReadingAudio();cm_loadCurrentExBlock(true)" title="Gerar nova crônica">🔄</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<span class="ed-kicker">' + escapeHtml(d.kicker || ('TEXTO CORRIDO • ' + code)) + '</span>' +
        '<span class="chip">⏱ ' + escapeHtml(d.readTime || '~1 min') + '</span>' +
      '</div>' +
      '<div class="ed-title-row">' +
        '<div class="ed-title">' + escapeHtml(d.title || '') + '</div>' +
        '<button type="button" id="btnReadLoop" class="ed-loop-btn' + (CM_STATE.readingLoop ? ' on' : '') + '" title="Looping contínuo da leitura" onclick="cm_toggleReadingLoop()">🔁</button>' +
      '</div>' +
      '<div class="ed-sub">' + escapeHtml(d.subtitle || 'Leitura contínua — toque em qualquer frase (FR ou PT) para ouvir com holofote duplo') + '</div>' +
      '<div class="ed-read-stack">' +
        '<div class="ed-prose">' + spansFrHtml + '</div>' +
        (CM_STATE.readingShowPt ? '<div class="ed-pt"><div><b>🇧🇷 Tradução sincronizada:</b> ' + spansPtHtml + '</div></div>' : '') +
      '</div>' +
      '<div class="ed-choice-box">' +
        '<div class="ed-kicker">🔀 DESFECHO DO TEXTO</div>' +
        '<div class="ed-choice-grid">' +
          '<button class="ed-choice-btn' + (CM_STATE.readingChoice === 'A' ? ' selected' : '') + '" onclick="CM_STATE.readingChoice=\'A\';cm_renderReadingBlock(CM_STATE.readingCache[\'' + code + '\'],\'' + code + '\')"><b>Opção A:</b> ' + escapeHtml(d.optionA && d.optionA.label) + '</button>' +
          '<button class="ed-choice-btn' + (CM_STATE.readingChoice === 'B' ? ' selected' : '') + '" onclick="CM_STATE.readingChoice=\'B\';cm_renderReadingBlock(CM_STATE.readingCache[\'' + code + '\'],\'' + code + '\')"><b>Opção B:</b> ' + escapeHtml(d.optionB && d.optionB.label) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="ed-gate-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">' +
          '<b style="font-size:13.5px">🔐 Trava da Leitura (acima de 85% para avançar)</b>' +
          '<span class="ed-gate-status ' + (unlocked ? 'unlocked' : 'locked') + '">' + (unlocked ? '🔓 Liberado (' + pct + '%)' : '🔒 ' + pct + '% / >85%') + '</span>' +
        '</div>' +
        checks.map((c, qi) =>
          '<div style="display:flex;flex-direction:column;gap:6px">' +
            '<div style="font-size:13px;font-weight:700">' + (qi + 1) + '. ' + escapeHtml(c.q) + '</div>' +
            '<div class="ex-opts">' +
              (c.options || []).map((opt, oi) => {
                const picked = answers[qi] === oi;
                const cls = picked ? (oi === c.answerIdx ? 'chosen-ok' : 'chosen-err') : '';
                return '<button class="ex-opt-btn ' + cls + '" onclick="cm_answerReadingGate(\'' + code + '\',' + qi + ',' + oi + ')">' + escapeHtml(opt) + '</button>';
              }).join('') +
            '</div>' +
          '</div>'
        ).join('') +
        '<button class="ed-btn ' + (unlocked ? 'primary' : '') + '" onclick="cm_advanceAfterReading()">' + (unlocked ? '➡️ Avançar para Próxima Lição' : '🔒 Bloqueado (faça > 85% na leitura)') + '</button>' +
      '</div>' +
    '</div>';
}

/* ============================================================================
 * BLOCO 7 • GRAMÁTICA EDITORIAL (SUB-ABAS: EXPLICAÇÃO + PRATICAR TIRA-GOSTO)
 * ============================================================================ */
function cm_setGrammarSubTab(tab) {
  cm_clearAutoNext();
  CM_STATE.grammarSubTab = tab === 'practice' ? 'practice' : 'explain';
  const l = currentLesson(), code = l ? l.code : 'L001';
  if (CM_STATE.grammarCache[code]) {
    cm_renderGrammarBlock(CM_STATE.grammarCache[code], code);
  }
}

function cm_getGrammarQuizState(storeKey, code) {
  const bag = CM_STATE[storeKey];
  if (!bag[code]) bag[code] = { idx: 0, answers: {}, finished: false };
  return bag[code];
}

function cm_answerGrammarQuiz(storeKey, code, qIdx, optIdx) {
  const st = cm_getGrammarQuizState(storeKey, code);
  if (st.answers[qIdx] !== undefined) return;
  const items = storeKey === 'grammarPractice'
    ? ((CM_STATE.grammarCache[code] && CM_STATE.grammarCache[code].practice) || [])
    : ((CM_STATE.drillCache[code] && CM_STATE.drillCache[code].items) || []);
  const item = items[qIdx];
  if (!item) return;
  st.answers[qIdx] = optIdx;
  cm_playFxTone(optIdx === item.answerIdx);
  const autoKey = storeKey + '_' + code + '_' + qIdx;
  CM_AUTO_NEXT.key = autoKey;
  if (storeKey === 'grammarPractice') cm_renderGrammarBlock(CM_STATE.grammarCache[code], code);
  else cm_renderGrammarDrill(CM_STATE.drillCache[code], code);
  cm_startAutoNext(autoKey, () => cm_nextGrammarQuiz(storeKey, code));
}

function cm_nextGrammarQuiz(storeKey, code) {
  cm_clearAutoNext();
  const st = cm_getGrammarQuizState(storeKey, code);
  const items = storeKey === 'grammarPractice'
    ? ((CM_STATE.grammarCache[code] && CM_STATE.grammarCache[code].practice) || [])
    : ((CM_STATE.drillCache[code] && CM_STATE.drillCache[code].items) || []);
  if (st.idx + 1 < items.length) {
    st.idx++;
  } else {
    st.finished = true;
    let hits = 0;
    items.forEach((it, i) => { if (st.answers[i] === it.answerIdx) hits++; });
    const pct = items.length ? Math.round((hits / items.length) * 100) : 0;
    if (pct >= 85) cm_fxCelebrateBlock();
  }
  if (storeKey === 'grammarPractice') cm_renderGrammarBlock(CM_STATE.grammarCache[code], code);
  else cm_renderGrammarDrill(CM_STATE.drillCache[code], code);
}

function cm_jumpGrammarQuiz(storeKey, code, idx) {
  cm_clearAutoNext();
  const st = cm_getGrammarQuizState(storeKey, code);
  st.idx = idx;
  st.finished = false;
  if (storeKey === 'grammarPractice') cm_renderGrammarBlock(CM_STATE.grammarCache[code], code);
  else cm_renderGrammarDrill(CM_STATE.drillCache[code], code);
}

function cm_resetGrammarQuiz(storeKey, code) {
  cm_clearAutoNext();
  CM_STATE[storeKey][code] = { idx: 0, answers: {}, finished: false };
  if (storeKey === 'grammarPractice') cm_renderGrammarBlock(CM_STATE.grammarCache[code], code);
  else cm_renderGrammarDrill(CM_STATE.drillCache[code], code);
}

function cm_renderGrammarQuizStage(items, storeKey, code, meta) {
  if (!items || !items.length) {
    return (
      '<div class="ch-card">' +
        '<div class="lb-empty">Nenhum exercício carregado ainda. Toque no botão <b>🔄</b> para gerar.</div>' +
      '</div>'
    );
  }
  const st = cm_getGrammarQuizState(storeKey, code);
  const total = items.length;
  let hits = 0, answered = 0;
  items.forEach((it, i) => {
    if (st.answers[i] !== undefined) {
      answered++;
      if (st.answers[i] === it.answerIdx) hits++;
    }
  });
  const pct = total ? Math.round((hits / total) * 100) : 0;

  if (st.finished) {
    const passed = pct >= 85;
    return (
      '<div class="ch-card">' +
        '<div class="ch-head">' +
          '<div><span class="ed-kicker">' + escapeHtml(meta.doneKicker) + '</span><div class="ed-title">Resultado: ' + hits + '/' + total + ' (' + pct + '%)</div></div>' +
          '<span class="chip ' + (passed ? 'done-tag' : '') + '">' + (passed ? '🏆 Excelente (≥ 85%)' : '🔁 Revise os erros') + '</span>' +
        '</div>' +
        '<div class="ex-exp">' + escapeHtml(passed ? meta.passMsg : meta.retryMsg) + '</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
          '<button type="button" class="ed-btn" onclick="cm_resetGrammarQuiz(\'' + storeKey + '\',\'' + code + '\')">↺ Refazer rodada</button>' +
          (meta.extraBtnHtml || '') +
        '</div>' +
      '</div>'
    );
  }

  const safeIdx = Math.max(0, Math.min(total - 1, st.idx));
  st.idx = safeIdx;
  const curr = items[safeIdx];
  const chosen = st.answers[safeIdx];
  const isAnswered = chosen !== undefined;
  const isOk = isAnswered && chosen === curr.answerIdx;
  const autoKey = storeKey + '_' + code + '_' + safeIdx;

  const dotsHtml =
    '<div class="gr-dots-bar">' +
      items.map((it, i) => {
        const ans = st.answers[i];
        let cls = 'b-dot';
        if (i === safeIdx) cls += ' current';
        if (ans !== undefined) cls += (ans === it.answerIdx ? ' ok' : ' err');
        return '<button type="button" class="' + cls + '" onclick="cm_jumpGrammarQuiz(\'' + storeKey + '\',\'' + code + '\',' + i + ')">' + (i + 1) + '</button>';
      }).join('') +
    '</div>';

  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div>' +
          '<span class="ed-kicker">' + escapeHtml(meta.kicker) + ' (' + (safeIdx + 1) + '/' + total + ')</span>' +
          (meta.subtitle ? '<div style="font-size:13px;color:var(--muted);margin-top:2px">' + escapeHtml(meta.subtitle) + '</div>' : '') +
        '</div>' +
        '<div style="display:flex;gap:6px;align-items:center">' +
          '<span class="chip">' + hits + '/' + answered + ' acertos</span>' +
          (meta.topBtnHtml || '') +
        '</div>' +
      '</div>' +
      (curr.pillar ? '<div><span class="gr-pillar-badge">📘 ' + escapeHtml(curr.pillar) + '</span></div>' : '') +
      '<div class="gr-q-prompt">' + escapeHtml(curr.q || '') + '</div>' +
      '<div class="gr-opt-list">' +
        (curr.options || []).map((opt, oi) => {
          let cls = 'gr-opt-btn';
          if (isAnswered) {
            if (oi === curr.answerIdx) cls += ' chosen-ok';
            else if (oi === chosen) cls += ' chosen-err';
          }
          return '<button type="button" class="' + cls + '" ' + (isAnswered ? 'disabled' : '') + ' onclick="cm_answerGrammarQuiz(\'' + storeKey + '\',\'' + code + '\',' + safeIdx + ',' + oi + ')">' + escapeHtml(opt) + '</button>';
        }).join('') +
      '</div>' +
      (isAnswered ? (
        '<div class="ex-exp" style="display:flex;flex-direction:column;gap:10px">' +
          '<div><b>' + (isOk ? '✅ Correto!' : '❌ Atenção à regra:') + '</b> ' + escapeHtml(curr.explain || '') + '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
            (curr.audioAnswer ? '<button type="button" class="ed-btn" data-say="' + escapeHtml(curr.audioAnswer) + '" onclick="cm_speakFromBtn(this)">🔊 Ouvir: ' + escapeHtml(curr.audioAnswer) + '</button>' : '<span></span>') +
            '<button type="button" class="ed-btn primary" onclick="cm_nextGrammarQuiz(\'' + storeKey + '\',\'' + code + '\')">' + (safeIdx + 1 < total ? 'Próxima ▶' : 'Ver resultado 🏁') + '</button>' +
          '</div>' +
          cm_renderAutoNextHtml(autoKey) +
        '</div>'
      ) : '') +
      dotsHtml +
    '</div>'
  );
}

function cm_renderGrammarBlock(d, code) {
  const body = document.getElementById('exBody');
  if (!d) return;
  const practice = Array.isArray(d.practice) ? d.practice : [];
  const subTabsHtml =
    '<div class="gr-subtabs">' +
      '<button type="button" class="gr-subtab' + (CM_STATE.grammarSubTab === 'explain' ? ' active' : '') + '" onclick="cm_setGrammarSubTab(\'explain\')">📖 Explicação</button>' +
      '<button type="button" class="gr-subtab' + (CM_STATE.grammarSubTab === 'practice' ? ' active' : '') + '" onclick="cm_setGrammarSubTab(\'practice\')">✍️ Praticar (' + practice.length + ')</button>' +
    '</div>';

  if (CM_STATE.grammarSubTab === 'practice') {
    body.innerHTML =
      '<div class="gr-wrap">' +
        subTabsHtml +
        cm_renderGrammarQuizStage(practice, 'grammarPractice', code, {
          kicker: '✍️ TIRA-GOSTO GRAMATICAL • ' + code,
          doneKicker: '✍️ TIRA-GOSTO CONCLUÍDO • ' + code,
          subtitle: '2 questões rápidas por ponto explicado nesta lição',
          passMsg: 'Tira-gosto dominado! Quer esmerilhar ainda mais? Abra a pílula dedicada Treino Gramática.',
          retryMsg: 'Consulte a aba 📖 Explicação acima e refaça para fixar os detalhes.',
          topBtnHtml: '<button type="button" class="ed-btn" onclick="cm_setGrammarSubTab(\'explain\')">📖 Ver regra</button>',
          extraBtnHtml: '<button type="button" class="ed-btn primary" onclick="cm_selectExBlock(9)">✍️ Ir para Treino Gramática (+10)</button>'
        }) +
      '</div>';
    return;
  }

  const xray = Array.isArray(d.xray) ? d.xray : [];
  const activeX = xray[CM_STATE.grammarXrayIdx] || xray[0] || null;
  const subs = Array.isArray(d.substitutions) ? d.substitutions : [];
  const activeSubIdx = subs.length ? (CM_STATE.grammarSubIdx % subs.length) : 0;
  const activeSub = subs[activeSubIdx] || null;

  body.innerHTML =
    '<div class="gr-wrap">' +
      subTabsHtml +
      '<div class="ed-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<span class="ed-kicker">' + escapeHtml(d.kicker || ('BLOCO 7 • GRAMÁTICA EDITORIAL • ' + code)) + '</span>' +
          '<div style="display:flex;gap:6px;align-items:center"><span class="chip">' + escapeHtml(d.readTime || '~2 min') + '</span><button class="ed-btn" onclick="cm_loadCurrentExBlock(true)" title="Regenerar gramática e tira-gosto">🔄</button></div>' +
        '</div>' +
        '<div class="ed-title">' + escapeHtml(d.title || '') + '</div>' +
        '<div class="ed-sub">' + escapeHtml(d.subtitle || '') + '</div>' +
      '</div>' +

      (xray.length ? (
        '<div class="ed-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13.5px">🔬 Raio-X da Frase</b><span style="font-size:11px;color:var(--muted)">Toque em qualquer palavra</span></div>' +
          '<div class="xray-chips">' + xray.map((w, i) => '<button class="xray-chip xr-' + escapeHtml(w.role || 'other') + '" onclick="CM_STATE.grammarXrayIdx=' + i + ';cm_loadCurrentExBlock(false)">' + escapeHtml(w.word) + '</button>').join('') + '</div>' +
          (activeX ? '<div class="xray-tip"><div><div style="font-size:11px;font-weight:800;color:var(--accent)">✦ ' + escapeHtml(activeX.word) + ' • ' + escapeHtml(activeX.label || '') + '</div><div style="font-size:13px;margin-top:3px">' + escapeHtml(activeX.tip || '') + '</div></div><button class="ed-btn" data-say="' + escapeHtml(activeX.word) + '" onclick="cm_speakFromBtn(this)">🔊 Ouvir</button></div>' : '') +
        '</div>'
      ) : '') +

      '<div class="gr-pillar">' +
        '<div class="gr-pillar-head"><span>🎯 O Essencial: Espelho Contrastivo (PT-BR → FR)</span><span class="chip">↕ Role (' + (d.essentials ? d.essentials.length : 0) + ')</span></div>' +
        '<div class="gr-scroll">' +
          (d.essentials || []).map(it =>
            '<div class="ess-row"><div><div style="font-size:10px;font-weight:800;color:var(--muted)">🇧🇷 PORTUGUÊS</div><div style="font-size:13px;margin-top:2px">' + escapeHtml(it.pt) + '</div></div>' +
            '<div><div style="font-size:10px;font-weight:800;color:var(--accent)">🇫🇷 FRANCÊS</div><div style="font-size:14.5px;font-weight:800;margin-top:2px">' + escapeHtml(it.target) + '</div><div style="font-size:12px;color:var(--muted);margin-top:2px">' + escapeHtml(it.note) + '</div></div>' +
            '<button class="ed-btn" data-say="' + escapeHtml(it.target) + '" onclick="cm_speakFromBtn(this)">🔊</button></div>'
          ).join('') +
        '</div>' +
      '</div>' +

      '<div class="gr-pillar">' +
        '<div class="gr-pillar-head"><span>🧩 Peças da Cena: Bloco Fixo vs. Engrenagem + Armadilhas PT-BR</span><span class="chip">↕ Role</span></div>' +
        '<div class="gr-scroll">' +
          '<div class="gr-two-col">' +
            '<div class="gr-mini-box"><div style="font-weight:800;color:var(--amber);margin-bottom:6px">🏷️ Bloco Fixo</div>' +
              (d.fixedChunks || []).map(c => '<button class="ed-btn" style="margin:3px 4px 3px 0" data-say="' + escapeHtml(c) + '" onclick="cm_speakFromBtn(this)">🔊 ' + escapeHtml(c) + '</button>').join('') +
            '</div>' +
            '<div class="gr-mini-box"><div style="font-weight:800;color:var(--accent);margin-bottom:6px">⚙️ Engrenagem</div>' +
              (d.gears || []).map(g => '<button class="ed-btn" style="margin:3px 4px 3px 0" data-say="' + escapeHtml(g) + '" onclick="cm_speakFromBtn(this)">🔊 ' + escapeHtml(g) + '</button>').join('') +
            '</div>' +
          '</div>' +
          ((d.traps && d.traps.length) ? '<div class="gr-trap-box"><b>⚠️ Armadilhas PT-BR:</b><ul style="margin:6px 0 0 18px;padding:0">' + d.traps.map(t => '<li style="margin-bottom:4px">' + escapeHtml(t) + '</li>').join('') + '</ul></div>' : '') +
          ((d.syntaxMap && d.syntaxMap.length) ? '<div class="gr-mini-box"><b>🧱 Mapa da Ordem da Frase:</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' + d.syntaxMap.map(s => '<span class="chip"><b>' + escapeHtml(s.slot) + ':</b> ' + escapeHtml(s.text) + '</span>').join('') + '</div></div>' : '') +
          (d.bridge ? '<div class="gr-mini-box"><b>❄️ Ponte com Lições Anteriores:</b> ' + escapeHtml(d.bridge) + '</div>' : '') +
          (d.audioRadar ? '<div class="gr-mini-box"><b>🎧 Radar de Ouvido:</b> ' + escapeHtml(d.audioRadar) + '</div>' : '') +
        '</div>' +
      '</div>' +

      '<div class="gr-pillar">' +
        '<div class="gr-pillar-head"><span>🔁 Espelho de Substituição Interativo</span><button class="ed-btn" onclick="CM_STATE.grammarSubIdx++;cm_loadCurrentExBlock(false)">↻ Trocar (' + (activeSubIdx + 1) + '/' + Math.max(1, subs.length) + ')</button></div>' +
        '<div class="gr-scroll">' +
          (activeSub ? '<div class="xray-tip" style="border-color:var(--green);background:var(--green-soft)"><div><div style="font-size:10.5px;font-weight:800;color:var(--green)">DESTAQUE</div><div style="font-size:16px;font-weight:800;margin-top:2px">' + escapeHtml(activeSub.target) + '</div><div style="font-size:12.5px;color:var(--muted)">🇧🇷 ' + escapeHtml(activeSub.pt) + '</div></div><button class="ed-btn" data-say="' + escapeHtml(activeSub.target) + '" onclick="cm_speakFromBtn(this)">🔊 Ouvir</button></div>' : '') +
          subs.map((s, si) => '<div class="xray-tip clickable" onclick="CM_STATE.grammarSubIdx=' + si + ';cm_loadCurrentExBlock(false)"><div><b>' + escapeHtml(s.target) + '</b> — <span style="color:var(--muted)">' + escapeHtml(s.pt) + '</span></div><button class="ed-btn" data-say="' + escapeHtml(s.target) + '" onclick="event.stopPropagation();cm_speakFromBtn(this)">🔊</button></div>').join('') +
        '</div>' +
      '</div>' +

      '<div class="gr-radar">' +
        '<div><div style="font-size:10.5px;font-weight:900;color:var(--amber)">⚡ RADAR DE 15 SEGUNDOS</div><div style="font-size:13px;font-weight:700;margin-top:2px">' + escapeHtml(d.radar15s || '') + '</div></div>' +
        '<button class="ed-btn primary" onclick="cm_setGrammarSubTab(\'practice\')">✍️ Praticar</button>' +
      '</div>' +
    '</div>';
}

/* ============================================================================
 * PÍLULA DEDICADA • ✍️ TREINO DE GRAMÁTICA (10 QUESTÕES RENOVÁVEIS)
 * ============================================================================ */
function cm_renderGrammarDrill(d, code) {
  const body = document.getElementById('exBody');
  if (!d) return;
  const items = Array.isArray(d.items) ? d.items : [];
  body.innerHTML =
    '<div class="gr-wrap">' +
      cm_renderGrammarQuizStage(items, 'drillState', code, {
        kicker: '✍️ TREINO INTENSIVO DE GRAMÁTICA • ' + code,
        doneKicker: '✍️ BATERIA CONCLUÍDA • ' + code,
        subtitle: d.focusSummary || '10 questões dinâmicas para esmerilhar a gramática real da lição',
        passMsg: 'Domínio sólido! Toque em Gerar nova bateria (+10) se quiser testar outros ângulos desta lição.',
        retryMsg: 'Bom treino! Refaça esta bateria ou gere uma nova rodada para consolidar as regras.',
        topBtnHtml: '<button type="button" class="ed-btn primary" onclick="cm_loadCurrentExBlock(true)">🔀 Nova bateria (+10)</button>',
        extraBtnHtml: '<button type="button" class="ed-btn primary" onclick="cm_loadCurrentExBlock(true)">🔀 Gerar nova bateria (+10 inéditas)</button>'
      }) +
    '</div>';
}

/* ===== CARD 5: SRS GERAL ACUMULADO (MODO FLASHCARD + FRASES DO CINEMA COM COR/PÍLULA) ===== */
function cm_countGlobalSrsDue() {
  let c = 0;
  (STATE.lessons || []).forEach(l => (l.phrases || []).forEach(p => { if (isPhraseSrsDue(p)) c++; }));
  if (typeof getCinemaSrsItems === 'function') {
    getCinemaSrsItems().forEach(it => { if ((Number(it.srs) || 1) <= 3) c++; });
  }
  return c;
}

function cm_updateGlobalSrsBadge() {
  const el = document.getElementById('srsGlobalBannerSub');
  if (!el) return;
  const due = cm_countGlobalSrsDue();
  el.textContent = due > 0 ? (due + ' vencida(s) hoje') : 'Tudo em dia ✓';
}

function cm_getSrsGlobalDeck() {
  const items = [];

  // 1. Frases enviadas da aba Cinema (com cor e pílula da categoria)
  if (typeof getCinemaSrsItems === 'function') {
    getCinemaSrsItems().forEach((cin, ci) => {
      const g = Number(cin.srs) || 1;
      const isDue = g <= 3;
      const match = CM_STATE.srsGlobalFilter === 'due' ? isDue
        : (CM_STATE.srsGlobalFilter === 'weak' ? (g >= 1 && g <= 3) : true);
      if (match) items.push({ isCinema: true, cin, ci });
    });
  }

  // 2. Frases das lições da planilha
  (STATE.lessons || []).forEach((l, li) => (l.phrases || []).forEach((p, pi) => {
    const match = CM_STATE.srsGlobalFilter === 'due' ? isPhraseSrsDue(p)
      : (CM_STATE.srsGlobalFilter === 'weak' ? (p.srs >= 1 && p.srs <= 3) : true);
    if (match) items.push({ isCinema: false, l, li, p, pi });
  }));
  return items;
}

function cm_openSrsGlobalView() {
  stopAudio(); pauseLadoBAudio(); clearCinemaPlayer();
  hideAllViews();
  document.getElementById('viewSrsGlobal').classList.add('active');
  CM_STATE.srsFcIdx = 0;
  CM_STATE.srsFcRevealed = false;
  cm_renderSrsGlobalList();
}

function cm_cycleSrsGlobalFilter() {
  const order = ['due', 'weak', 'all'];
  CM_STATE.srsGlobalFilter = order[(order.indexOf(CM_STATE.srsGlobalFilter) + 1) % order.length];
  document.getElementById('btnSrsGMode').textContent = { due: '🔥 Vencidas', weak: '⚠️ Notas 1–3', all: '📚 Todas' }[CM_STATE.srsGlobalFilter];
  CM_STATE.srsFcIdx = 0;
  CM_STATE.srsFcRevealed = false;
  cm_renderSrsGlobalList();
}

function cm_srsFcReveal() {
  CM_STATE.srsFcRevealed = true;
  cm_renderSrsGlobalList();
}

function cm_srsFcStep(delta) {
  const deck = cm_getSrsGlobalDeck();
  if (!deck.length) return;
  CM_STATE.srsFcIdx = ((CM_STATE.srsFcIdx + delta) % deck.length + deck.length) % deck.length;
  CM_STATE.srsFcRevealed = false;
  cm_renderSrsGlobalList();
}

function cm_rateCinemaSrsItem(cinId, grade) {
  if (typeof getCinemaSrsItems !== 'function') return;
  const list = getCinemaSrsItems();
  const item = list.find(x => x.id === cinId);
  if (!item) return;
  item.srs = Number(grade);
  localStorage.setItem('am_fr_cinema_srs_items', JSON.stringify(list));

  CM_STATE.srsFcRevealed = false;
  if (grade === 1) CM_STATE.srsFcIdx++;
  cm_updateGlobalSrsBadge();
  cm_updateSatRings();
  cm_renderSrsGlobalList();

  google.script.run
    .withSuccessHandler(() => {})
    .withFailureHandler(() => {})
    .am_saveSrsGrade(item.code || 'L001', item.sentence, grade, 0);

  showToast('SRS Cinema [' + item.catLabel + '] nota ' + grade + ' salva!');
}

function cm_renderSrsGlobalList() {
  const body = document.getElementById('srsGlobalBody');
  const deck = cm_getSrsGlobalDeck();

  if (!deck.length) {
    body.innerHTML =
      '<div class="srs-fc-card" style="text-align:center;align-items:center">' +
        '<div style="font-size:36px">🎉</div>' +
        '<div style="font-size:18px;font-weight:900">Nenhuma revisão pendente neste filtro!</div>' +
        '<div style="font-size:13px;color:var(--muted)">Seu SRS está em dia. Volte para a Saturação ou troque o filtro no topo.</div>' +
        '<button type="button" class="ed-btn primary" onclick="cm_returnHome()">← Voltar para Saturação</button>' +
      '</div>';
    return;
  }

  const safeIdx = Math.max(0, Math.min(deck.length - 1, CM_STATE.srsFcIdx));
  CM_STATE.srsFcIdx = safeIdx;
  const entry = deck[safeIdx];

  const labels = [
    [1, 'Deu branco', 'g1'],
    [2, 'Dificuldade', 'g2'],
    [3, 'Pensou demais', 'g3'],
    [4, 'Veio rápido', 'g4'],
    [5, 'Imediato', 'g5']
  ];

  // Carta vinda do Cinema (carrega a cor + pílula da categoria)
  if (entry.isCinema) {
    const c = entry.cin;
    const cardStyle = 'border:1.5px solid ' + c.color + ';background:linear-gradient(135deg,' + (c.bg || 'rgba(99,102,241,0.08)') + ',var(--surface));';
    const pillHtml = '<span class="cin-cat-pill" style="color:' + c.color + ';background:' + (c.bg || 'transparent') + '">🎬 ' + escapeHtml(c.catLabel || 'Cinema') + '</span>';

    body.innerHTML =
      '<div class="srs-fc-card" style="' + cardStyle + '">' +
        '<div class="srs-fc-meta">' +
          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
            '<span class="chip">' + escapeHtml(c.code || 'Cinema') + '</span>' +
            pillHtml +
          '</div>' +
          '<span>Carta <b>' + (safeIdx + 1) + '</b> de <b>' + deck.length + '</b></span>' +
        '</div>' +

        '<div class="srs-fc-front">' +
          '<div class="srs-fc-fr">' + escapeHtml(c.sentence || '') + '</div>' +
          (c.term ? '<div style="font-size:12.5px;font-weight:800;color:' + c.color + ';margin-top:4px">Destaque: ' + escapeHtml(c.term) + '</div>' : '') +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px">' +
            '<button type="button" class="ed-btn primary" data-say="' + escapeHtml(c.sentence || '') + '" onclick="cm_speakFromBtn(this)">🔊 Ouvir frase</button>' +
            '<button type="button" class="ed-btn" data-say="' + escapeHtml(c.sentence || '') + '" data-rate="0.78" onclick="cm_speakFromBtn(this)">🐢 Lento</button>' +
          '</div>' +
        '</div>' +

        (!CM_STATE.srsFcRevealed ? (
          '<button type="button" class="srs-fc-reveal-btn" onclick="cm_srsFcReveal()">👁️ Ver tradução</button>'
        ) : (
          '<div class="srs-fc-back">' +
            '<div class="srs-fc-pt">🇧🇷 ' + escapeHtml(c.pt || '—') + '</div>' +
          '</div>' +
          '<div style="font-size:12px;font-weight:800;color:var(--muted);text-align:center">Como foi lembrar desta frase?</div>' +
          '<div class="srs-fc-grades">' +
            labels.map(([g, txt, cls]) =>
              '<button type="button" class="srs-fc-gbtn ' + cls + '" onclick="cm_rateCinemaSrsItem(\'' + escapeHtml(c.id) + '\',' + g + ')">' +
                '<b>' + g + '</b><span>' + txt + '</span>' +
              '</button>'
            ).join('') +
          '</div>'
        )) +

        '<div style="display:flex;justify-content:space-between;align-items:center;padding-top:4px">' +
          '<button type="button" class="ed-btn" onclick="cm_srsFcStep(-1)">◀ Anterior</button>' +
          '<button type="button" class="ed-btn" onclick="cm_srsFcStep(1)">Pular ▶</button>' +
        '</div>' +
      '</div>';
    return;
  }

  // Carta normal da lição
  const { l, li, p, pi } = entry;
  body.innerHTML =
    '<div class="srs-fc-card">' +
      '<div class="srs-fc-meta">' +
        '<span class="chip">' + escapeHtml(l.code) + ' • #' + p.idx + '</span>' +
        '<span>Carta <b>' + (safeIdx + 1) + '</b> de <b>' + deck.length + '</b></span>' +
        (p.srsNextDate ? '<span>Próx: ' + escapeHtml(p.srsNextDate) + '</span>' : '') +
      '</div>' +

      '<div class="srs-fc-front">' +
        '<div class="srs-fc-fr">' + escapeHtml(getTargetText(p)) + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">' +
          '<button type="button" class="ed-btn primary" data-say="' + escapeHtml(getTargetText(p)) + '" onclick="cm_speakFromBtn(this)">🔊 Ouvir frase</button>' +
          '<button type="button" class="ed-btn" data-say="' + escapeHtml(getTargetText(p)) + '" data-rate="0.78" onclick="cm_speakFromBtn(this)">🐢 Lento</button>' +
        '</div>' +
      '</div>' +

      (!CM_STATE.srsFcRevealed ? (
        '<button type="button" class="srs-fc-reveal-btn" onclick="cm_srsFcReveal()">👁️ Ver tradução</button>'
      ) : (
        '<div class="srs-fc-back">' +
          (p.ipa ? '<div class="srs-fc-ipa">' + escapeHtml(p.ipa) + '</div>' : '') +
          '<div class="srs-fc-pt">🇧🇷 ' + escapeHtml(p.pt || '—') + '</div>' +
        '</div>' +
        '<div style="font-size:12px;font-weight:800;color:var(--muted);text-align:center">Como foi lembrar desta frase?</div>' +
        '<div class="srs-fc-grades">' +
          labels.map(([g, txt, cls]) =>
            '<button type="button" class="srs-fc-gbtn ' + cls + '" onclick="cm_rateSrsGlobal(' + li + ',' + pi + ',' + g + ')">' +
              '<b>' + g + '</b><span>' + txt + '</span>' +
            '</button>'
          ).join('') +
        '</div>'
      )) +

      '<div style="display:flex;justify-content:space-between;align-items:center;padding-top:4px">' +
        '<button type="button" class="ed-btn" onclick="cm_srsFcStep(-1)">◀ Anterior</button>' +
        '<button type="button" class="ed-btn" onclick="cm_srsFcStep(1)">Pular ▶</button>' +
      '</div>' +
    '</div>';
}

function cm_rateSrsGlobal(li, pi, grade) {
  const l = STATE.lessons[li], p = l && l.phrases[pi];
  if (!l || !p) return;
  p.srs = grade;
  p.srsDue = grade === 1;
  CM_STATE.srsFcRevealed = false;
  if (grade === 1) CM_STATE.srsFcIdx++;
  cm_updateGlobalSrsBadge();
  cm_updateSatRings();
  cm_renderSrsGlobalList();

  google.script.run
    .withSuccessHandler(res => {
      if (res) {
        p.srsNextDate = res.nextDate || '';
        p.srsNextIso = res.nextIso || '';
        p.srsDue = Boolean(res.srsDue);
      }
      cm_updateGlobalSrsBadge();
      cm_updateSatRings();
      cm_renderSrsGlobalList();
      const proxTxt = (res && res.nextDate) ? (' • Próx: ' + res.nextDate) : '';
      showToast('SRS ' + l.code + ' nota ' + grade + ' salva' + proxTxt);
    })
    .withFailureHandler(err => showToast('Erro SRS: ' + err.message))
    .am_saveSrsGrade(l.code, getTargetText(p), grade, pi);
}

/* ===== CARD 6: BOLETIM GERAL (WHITE-LABEL + CEFR A0 → A1) ===== */
function cm_openBoletimView() {
  stopAudio(); pauseLadoBAudio(); clearCinemaPlayer();
  hideAllViews();
  document.getElementById('viewBoletim').classList.add('active');
  cm_loadBoletimData(false);
}
function cm_setBoletimTab(t) {
  CM_STATE.boletimTab = t;
  document.getElementById('bolTabMacro').classList.toggle('active', t === 'macro');
  document.getElementById('bolTabLesson').classList.toggle('active', t === 'lesson');
  cm_renderBoletim();
}
function cm_loadBoletimData(force) {
  const body = document.getElementById('bolBody');
  if (!force && CM_STATE.boletimData) { cm_renderBoletim(); return; }
  body.innerHTML = '<div class="lb-empty">📊 Lendo telemetria real da aba 1_Dashboard_Telemetria...</div>';
  const l = currentLesson();
  google.script.run
    .withSuccessHandler(res => { CM_STATE.boletimData = res; cm_renderBoletim(); if (force) showToast('📊 Boletim atualizado!'); })
    .withFailureHandler(err => { body.innerHTML = '<div class="lb-empty">⚠️ Erro no Boletim: ' + escapeHtml(err.message) + '</div>'; })
    .am_getBoletimData(l ? l.code : 'L001');
}
function cm_renderBoletim() {
  const body = document.getElementById('bolBody'), d = CM_STATE.boletimData;
  if (!d || !d.macro) return;
  const m = d.macro;
  if (CM_STATE.boletimTab === 'lesson') {
    const f = d.lessonFocus || {};
    const domNum = parseFloat(String(f.avgDomain || '0').replace(',', '.')) || 0;
    const domColor = domNum <= 3 ? 'var(--red)' : (domNum >= 4 ? 'var(--green)' : 'var(--amber)');
    body.innerHTML =
      '<div class="bol-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center"><div><div class="ed-kicker">RAIO-X DA LIÇÃO EM FOCO</div><div class="ed-title">' + escapeHtml(f.code || 'L001') + '</div></div><button class="ed-btn primary" onclick="cm_returnHome()">Estudar ' + escapeHtml(f.code || '') + '</button></div>' +
        '<div class="kpi-grid-2">' +
          '<div class="kpi-box"><span style="font-size:11.5px;color:var(--muted)">Média de Domínio (1–5)</span><div class="kpi-val" style="color:' + domColor + '">' + escapeHtml(f.avgDomain || '0,00') + '</div><small style="color:var(--muted)">Alvo ≥ 4,00</small></div>' +
          '<div class="kpi-box"><span style="font-size:11.5px;color:var(--muted)">% Domínio Auditivo</span><div class="kpi-val" style="color:var(--green)">' + Number(f.audioMasteryPct || 0).toFixed(1).replace('.', ',') + '%</div><small style="color:var(--muted)">Meta ≥ 90%</small></div>' +
          '<div class="kpi-box"><span style="font-size:11.5px;color:var(--muted)">Tokens vs. Types</span><div class="kpi-val">' + (f.tokens || 0) + ' / ' + (f.types || 0) + '</div><small style="color:var(--muted)">Palavras corridas / únicas</small></div>' +
          '<div class="kpi-box"><span style="font-size:11.5px;color:var(--muted)">Revisões Pendentes (SRS)</span><div class="kpi-val">' + (f.srsPending || 0) + '</div><small style="color:var(--muted)">Fila global atual</small></div>' +
        '</div>' +
      '</div>';
    return;
  }
  const globalNum = parseFloat(String(m.globalIndexPct || '0').replace(',', '.')) || 0;
  const hrsPctNum = m.hoursTarget ? Math.min(100, (m.hoursAccum / m.hoursTarget) * 100) : 0;
  const famPctNum = m.famTarget ? Math.min(100, (m.famAccum / m.famTarget) * 100) : 0;
  const coursePctVal = typeof m.coursePct === 'number' ? m.coursePct : Number(m.assimilPct || 0);
  const scoreNum = Number(m.avgScorePct || 0);
  const studyDaysNum = Number(m.studyDays || 0);
  const studyDaysLbl = m.studyDaysLabel || (studyDaysNum === 1 ? '1 dia' : (studyDaysNum + ' dias'));
  const studyDaysSub = studyDaysNum === 1 ? '1 dia efetivo acumulado' : (studyDaysNum + ' dias efetivos acumulados');
  const selBlk = (d.blocks || []).find(b => b.id === CM_STATE.boletimSelectedBlock) || (d.blocks && d.blocks[0]);
  const srs = d.srsDist || { mastered: 0, learning: 0, alert: 0, dueToday: 0, total: 0 };
  const tSrs = Math.max(1, srs.total), pMast = Math.round((srs.mastered / tSrs) * 100), pLearn = Math.round((srs.learning / tSrs) * 100), pAlert = Math.max(0, 100 - pMast - pLearn);

  body.innerHTML =
    '<div class="bol-card"><div style="display:flex;justify-content:space-between;align-items:center"><div><div class="ed-kicker">MACRO-TELEMETRIA CEFR • PARISIEN QUOTIDIEN</div><div style="font-size:17px;font-weight:900">ÍNDICE GLOBAL DE TRAVESSIA A0 → A1</div></div><div style="font-size:26px;font-weight:900;color:var(--accent)">' + escapeHtml(m.globalIndexPct || '0%') + '</div></div><div class="kpi-bar" style="height:10px"><div class="kpi-fill" style="width:' + Math.min(100, globalNum) + '%"></div></div><div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted);font-weight:700"><span>• A0 (Início)</span><span>A0+ (Base)</span><span style="color:var(--green)">A1 (100%)</span></div></div>' +
    '<div class="kpi-grid-3">' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>⏱️ Horas de Exposição</span><span class="chip">' + escapeHtml(m.hoursPct) + '</span></div><div class="kpi-val">' + Number(m.hoursAccum).toFixed(1).replace('.', ',') + ' h <small style="font-size:12px;color:var(--muted)">/ ' + m.hoursTarget + ' h</small></div><div class="kpi-bar"><div class="kpi-fill" style="width:' + hrsPctNum + '%"></div></div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>📚 Famílias Ativas</span><span class="chip">' + escapeHtml(m.famPct) + '</span></div><div class="kpi-val">' + m.famAccum + ' <small style="font-size:12px;color:var(--muted)">/ ' + m.famTarget + '</small></div><div class="kpi-bar"><div class="kpi-fill" style="width:' + famPctNum + '%;background:var(--amber)"></div></div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>✅ Lições Concluídas</span><span class="chip">≥ 90%</span></div><div class="kpi-val">' + m.lessonsDone + ' <small style="font-size:12px;color:var(--muted)">de 100</small></div><div style="font-size:11px;color:var(--muted)">' + m.lessonsInProgress + ' em andamento • ' + m.lessonsPending + ' pendentes</div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>🎯 Progresso do Curso</span><span class="chip">100 lições</span></div><div class="kpi-val" style="color:var(--accent)">' + coursePctVal.toFixed(1).replace('.', ',') + '%</div><div class="kpi-bar"><div class="kpi-fill" style="width:' + Math.min(100, coursePctVal) + '%"></div></div><div style="font-size:11px;color:var(--muted)">' + m.lessonsDone + ' de 100 lições fechadas</div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>🏆 Aproveitamento</span><span class="chip done-tag">Meta ≥ 85%</span></div><div class="kpi-val" style="color:' + (scoreNum >= 85 ? 'var(--green)' : 'var(--amber)') + '">' + scoreNum.toFixed(1).replace('.', ',') + '%</div><div class="kpi-bar"><div class="kpi-fill" style="width:' + Math.min(100, scoreNum) + '%;background:' + (scoreNum >= 85 ? 'var(--green)' : 'var(--amber)') + '"></div><div class="kpi-meta-mark" title="Meta 85%"></div></div><div style="font-size:11px;color:var(--muted)">Áudio + Exercícios</div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>📅 Dias de Exposição</span><span class="chip">Efetivos</span></div><div class="kpi-val" style="color:var(--sky);font-size:18px;line-height:1.2">' + escapeHtml(studyDaysLbl) + '</div><div style="font-size:11px;color:var(--muted)">' + escapeHtml(studyDaysSub) + '</div></div>' +
    '</div>' +
    '<div class="bol-card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px"><b style="font-size:13.5px">📊 Avanço por Bloco (L001 a L100)</b><div style="font-size:11px;color:var(--muted)">🔵 Concluídas • 🟠 Em Andamento • 🟢 Pendentes</div></div><div class="blk-chart">' +
      (d.blocks || []).map(b => {
        const tot = Math.max(1, b.done + b.inProgress + b.pending);
        const hDone = Math.round((b.done / tot) * 100), hProg = Math.round((b.inProgress / tot) * 100), hPend = Math.max(0, 100 - hDone - hProg);
        return '<div class="blk-col' + (b.id === CM_STATE.boletimSelectedBlock ? ' selected' : '') + '" onclick="CM_STATE.boletimSelectedBlock=' + b.id + ';cm_renderBoletim()"><span style="font-size:11px;font-weight:800">' + escapeHtml(b.pct) + '</span><div class="blk-stack"><div style="height:' + hPend + '%;background:rgba(16,185,129,0.28)"></div><div style="height:' + hProg + '%;background:var(--amber)"></div><div style="height:' + hDone + '%;background:var(--accent)"></div></div><b style="font-size:11.5px">' + escapeHtml(b.name) + '</b><small style="font-size:9.5px;color:var(--muted)">' + escapeHtml(b.range) + '</small></div>';
      }).join('') +
    '</div>' + (selBlk ? '<div style="font-size:12px;background:var(--surface-2);padding:8px 10px;border-radius:10px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px"><b>' + escapeHtml(selBlk.name) + ' (' + escapeHtml(selBlk.range) + ') • ' + escapeHtml(selBlk.pct) + '</b><span>🔵 ' + selBlk.done + ' Concluída(s) • 🟠 ' + selBlk.inProgress + ' Em andamento • 🟢 ' + selBlk.pending + ' Pendentes</span></div>' : '') + '</div>' +
    '<div class="bol-card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px"><b style="font-size:13px">🗺️ Mapa das 100 Lições (L001–L100)</b><span style="font-size:10.5px;color:var(--muted)">Role o mapa • Toque p/ Raio-X</span></div><div class="map100-scroll"><div class="map100-grid">' + (d.lessonsMap100 || []).map(cell => '<button class="m100-cell ' + cell.status + '" onclick="cm_inspectBoletimLesson(\'' + cell.code + '\')">' + cell.num + '</button>').join('') + '</div></div></div>' +
    '<div class="bol-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b style="font-size:13.5px">🧠 Termômetro da Memória (SRS Global)</b> <span class="chip done-tag">' + (srs.dueToday === 0 ? 'Em dia ✓' : (srs.dueToday + ' hoje')) + '</span></div><button class="ed-btn" onclick="cm_openSrsGlobalView()">Abrir SRS Geral →</button></div><div class="srs-thermo"><div style="width:' + pMast + '%;background:var(--green)"></div><div style="width:' + pLearn + '%;background:var(--amber)"></div><div style="width:' + pAlert + '%;background:var(--red)"></div></div><div style="display:flex;gap:12px;font-size:11.5px;color:var(--muted);flex-wrap:wrap"><span>🟢 Dominadas: ' + pMast + '%</span><span>🟠 Em Fixação: ' + pLearn + '%</span><span>🔴 Alerta: ' + pAlert + '%</span></div></div>';
}
function cm_inspectBoletimLesson(code) {
  const idx = (STATE.lessons || []).findIndex(l => l.code === code);
  if (idx >= 0) selectLesson(idx);
  CM_STATE.boletimData = null;
  CM_STATE.boletimTab = 'lesson';
  document.getElementById('bolTabMacro').classList.remove('active');
  document.getElementById('bolTabLesson').classList.add('active');
  cm_loadBoletimData(true);
}

/* ============================================================================
 * 🎙️ DIÁRIO DE CONVERSAÇÃO (PROMPT [DIARIO] + REGISTRO + BOLETIM)
 * ============================================================================ */
CM_STATE.diaryData = null;

(function cm_initDiaryModule() {
  const tutorCard = document.querySelector('#tutorLaunchModal .ai-modal-card');
  if (tutorCard && !document.getElementById('btnOpenDiaryModal')) {
    const actionsRow = tutorCard.querySelector('.ai-modal-actions');
    if (actionsRow) {
      actionsRow.insertAdjacentHTML(
        'afterend',
        '<button type="button" id="btnOpenDiaryModal" class="ai-modal-btn diary-btn" onclick="cm_openDiaryModal()">💾 Registrar Feedback da Conversa</button>'
      );
    }
  }

  const appEl = document.querySelector('.app');
  if (appEl && !document.getElementById('diaryFeedbackModal')) {
    appEl.insertAdjacentHTML(
      'beforeend',
      '<div id="diaryFeedbackModal" class="ai-modal-backdrop" style="display:none" onclick="if(event.target===this)cm_closeDiaryModal()">' +
        '<div class="ai-modal-card" style="max-width:480px;max-height:90dvh;overflow-y:auto">' +
          '<div style="display:flex;justify-content:space-between;align-items:center">' +
            '<h3 style="margin:0;font-size:17px;font-weight:900">💾 Registrar Feedback • <span id="diaryLessonTag">L001</span></h3>' +
            '<button type="button" class="ed-btn" onclick="cm_closeDiaryModal()">✕</button>' +
          '</div>' +
          '<div class="diary-form">' +
            '<div>' +
              '<label class="diary-lbl">1. Cole aqui a resposta final do Gemini ou Claude (leitura automática):</label>' +
              '<textarea id="diaryRawInput" class="diary-textarea" placeholder="Cole o feedback completo (ou o bloco [DIARIO])..." oninput="cm_parseDiaryPaste()"></textarea>' +
            '</div>' +
            '<div class="diary-row">' +
              '<div>' +
                '<label class="diary-lbl">IA utilizada</label>' +
                '<select id="diaryAiSelect" class="diary-input"><option value="Gemini">Gemini</option><option value="Claude">Claude</option></select>' +
              '</div>' +
              '<div>' +
                '<label class="diary-lbl">Nota (0 a 10)</label>' +
                '<input id="diaryScoreInput" class="diary-input" type="number" step="0.1" min="0" max="10" placeholder="7.5" />' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<label class="diary-lbl">Pontos Fortes</label>' +
              '<input id="diaryStrengthsInput" class="diary-input" type="text" placeholder="O que foi bem..." />' +
            '</div>' +
            '<div>' +
              '<label class="diary-lbl">Erros / Correções</label>' +
              '<input id="diaryErrorsInput" class="diary-input" type="text" placeholder="O que precisa ajustar..." />' +
            '</div>' +
            '<div>' +
              '<label class="diary-lbl">Próximo Foco</label>' +
              '<input id="diaryFocusInput" class="diary-input" type="text" placeholder="Principal ponto para a próxima conversa..." />' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-top:4px">' +
            '<button type="button" id="btnSaveDiary" class="ed-btn primary" style="flex:1;justify-content:center;min-height:46px" onclick="cm_submitDiaryFeedback()">💾 Salvar na Planilha</button>' +
            '<button type="button" class="ed-btn" style="min-height:46px" onclick="cm_closeDiaryModal()">Cancelar</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }
})();

function cm_openDiaryModal() {
  cm_closeTutorModal();
  const l = currentLesson(), code = l ? l.code : 'L001';
  const tag = document.getElementById('diaryLessonTag');
  if (tag) tag.textContent = code;
  ['diaryRawInput', 'diaryScoreInput', 'diaryStrengthsInput', 'diaryErrorsInput', 'diaryFocusInput'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const modal = document.getElementById('diaryFeedbackModal');
  if (modal) modal.style.display = 'flex';
}

function cm_closeDiaryModal() {
  const modal = document.getElementById('diaryFeedbackModal');
  if (modal) modal.style.display = 'none';
}

function cm_parseDiaryPaste() {
  const raw = String((document.getElementById('diaryRawInput') && document.getElementById('diaryRawInput').value) || '');
  if (!raw.trim()) return;

  const notaMatch = raw.match(/nota\s*[:\-]\s*(\d+(?:[.,]\d+)?)/i) || raw.match(/(\d+(?:[.,]\d+)?)\s*(?:\/\s*10|de\s*10)/i);
  const acertosMatch = raw.match(/(?:acertos|pontos\s*fortes)\s*[:\-]\s*(.+)/i);
  const errosMatch = raw.match(/(?:erros|corre[çc][õo]es)\s*[:\-]\s*(.+)/i);
  const focoMatch = raw.match(/(?:foco|pr[óo]ximo\s*foco|melhoria)\s*[:\-]\s*(.+)/i);

  if (notaMatch) {
    const num = parseFloat(notaMatch[1].replace(',', '.'));
    if (!isNaN(num) && num <= 10) document.getElementById('diaryScoreInput').value = num.toFixed(1);
  }
  if (acertosMatch) document.getElementById('diaryStrengthsInput').value = acertosMatch[1].replace(/[*_]+/g, '').trim();
  if (errosMatch) document.getElementById('diaryErrorsInput').value = errosMatch[1].replace(/[*_]+/g, '').trim();
  if (focoMatch) document.getElementById('diaryFocusInput').value = focoMatch[1].replace(/[*_]+/g, '').trim();
}

function cm_submitDiaryFeedback() {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const btn = document.getElementById('btnSaveDiary');
  const payload = {
    lessonCode: code,
    aiName: (document.getElementById('diaryAiSelect') && document.getElementById('diaryAiSelect').value) || 'Gemini',
    score: (document.getElementById('diaryScoreInput') && document.getElementById('diaryScoreInput').value) || '0',
    strengths: (document.getElementById('diaryStrengthsInput') && document.getElementById('diaryStrengthsInput').value) || '',
    errors: (document.getElementById('diaryErrorsInput') && document.getElementById('diaryErrorsInput').value) || '',
    focus: (document.getElementById('diaryFocusInput') && document.getElementById('diaryFocusInput').value) || '',
    rawText: (document.getElementById('diaryRawInput') && document.getElementById('diaryRawInput').value) || ''
  };

  if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvando...'; }

  google.script.run
    .withSuccessHandler(res => {
      if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar na Planilha'; }
      cm_closeDiaryModal();
      CM_STATE.diaryData = null;
      cm_playFxTone(true);
      showToast('✅ Diário ' + res.lessonCode + ' (Tentativa #' + res.attempt + ' • Nota ' + Number(res.score).toFixed(1) + ') salvo na aba 8_Diario_Conversacao!');
    })
    .withFailureHandler(err => {
      if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar na Planilha'; }
      showToast('Erro ao salvar Diário: ' + err.message);
    })
    .am_saveConversationFeedback(payload);
}

const cm_origLoadBoletimData = cm_loadBoletimData;
cm_loadBoletimData = function(force) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  if (force || !CM_STATE.diaryData || CM_STATE.diaryData._code !== code) {
    google.script.run
      .withSuccessHandler(d => {
        CM_STATE.diaryData = d || { total: 0, avgScore: 0, recent: [], byLesson: [], lessonAvg: 0 };
        CM_STATE.diaryData._code = code;
        cm_injectDiaryInBoletim();
      })
      .withFailureHandler(() => {})
      .am_getConversationDiary(code);
  }
  cm_origLoadBoletimData(force);
};

const cm_origRenderBoletim = cm_renderBoletim;
cm_renderBoletim = function() {
  cm_origRenderBoletim();
  cm_injectDiaryInBoletim();
};

function cm_injectDiaryInBoletim() {
  const body = document.getElementById('bolBody');
  const d = CM_STATE.diaryData;
  if (!body || !d || document.getElementById('bolDiaryCard')) return;

  const isLesson = CM_STATE.boletimTab === 'lesson';
  const list = isLesson ? (d.byLesson || []) : (d.recent || []);
  const avg = isLesson ? d.lessonAvg : d.avgScore;
  const title = isLesson
    ? ('🎙️ Evolução na Fala • ' + escapeHtml(d._code || 'L001') + ' (' + list.length + ' tentativa' + (list.length === 1 ? '' : 's') + ')')
    : ('🎙️ Diário de Conversação (' + d.total + ' sessão' + (d.total === 1 ? '' : 'ões') + ')');

  const itemsHtml = list.length
    ? list.slice(0, 6).map(it =>
        '<div class="diary-item">' +
          '<div class="diary-item-top">' +
            '<b>' + escapeHtml(it.lessonCode) + ' • #' + it.attempt + ' (' + escapeHtml(it.aiName) + ')</b>' +
            '<span style="color:var(--muted)">' + escapeHtml(it.date) + '</span>' +
            '<span class="diary-score">' + Number(it.score).toFixed(1).replace('.', ',') + '/10</span>' +
          '</div>' +
          (it.strengths ? '<div><b>✓</b> ' + escapeHtml(it.strengths) + '</div>' : '') +
          (it.errors ? '<div style="color:var(--muted)"><b>⚠</b> ' + escapeHtml(it.errors) + '</div>' : '') +
          (it.focus ? '<div style="color:var(--accent)"><b>🎯 Foco:</b> ' + escapeHtml(it.focus) + '</div>' : '') +
        '</div>'
      ).join('')
    : '<div style="font-size:12px;color:var(--muted)">Nenhuma conversa registrada ainda. Ao terminar um diálogo no Gemini ou Claude, toque em <b>Tutor IA → 💾 Registrar Feedback</b>.</div>';

  body.insertAdjacentHTML(
    'beforeend',
    '<div id="bolDiaryCard" class="bol-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<b style="font-size:13.5px">' + title + '</b>' +
        '<span class="chip done-tag">Média: ' + Number(avg || 0).toFixed(1).replace('.', ',') + '/10</span>' +
      '</div>' +
      itemsHtml +
    '</div>'
  );
}
// === FIM DO ARQUIVO cockpit_modulos.js (PARISIEN QUOTIDIEN V6.0.6) ===
