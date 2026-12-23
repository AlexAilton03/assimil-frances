/* ============================================================================
 * COCKPIT MODULOS JS — ASSIMIL FRANCÊS (V5.6)
 * Blocos 1–5: 5 mecânicas interativas independentes da planilha (5 itens/bloco)
 * com trava gamificada (🔒 ≥ 85%) salva localmente no aparelho +
 * Bloco 4 (Memória Auditiva) sem punição por erros: libera o Bloco 5 somente
 * quando todos os pares forem alinhados (100%) + ergonomia touch tablet +
 * Bloco 3 sem pegadinha de pontuação + barra 1–5 + histórico compacto.
 * Bloco 6: Leitura Editorial em TEXTO CORRIDO contínuo + Holofote + Neural + Trava.
 * Bloco 7: Gramática Editorial (sub-abas Explicação + Praticar tira-gosto).
 * Pílula dedicada: ✍️ Treino Gramática (10 questões dinâmicas e renováveis).
 * Pílula dedicada: 🔁 Padrões & Looping (2 frases da lição × 5 = 10 com looping).
 * Barra automática de 10s (com pausa) pós-resposta nos Blocos 1,2,3,5,7 e Treino.
 * Som "pim" reforçado + Efeito Festa Colorida (estrelinhas + confetes/balões).
 * Bloco 8: 🎮 Desafio Interativo (8 mecânicas) + SRS Geral + Boletim Geral.
 * ============================================================================ */

const CM_STATE = {
  lastTutorPrompt: '',
  exBlock: 1,
  readingCache: {},
  readingSpot: true,
  readingShowPt: true,
  readingChoice: 'A',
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

  srsGlobalFilter: 'due',
  boletimData: null,
  boletimTab: 'macro',
  boletimSelectedBlock: 1,

  // Blocos 1–5 Interativos (Locais, sem planilha)
  b1: null, // Bate-Bola Auditivo (V/F)
  b2: null, // Radar de Ouvido (A/B/C)
  b3: null, // Fatiar a Fala (Sem espaços)
  b4: null, // Memória Auditiva (Áudio ↔ PT)
  b5: null, // Eco & Pronúncia (Shadowing)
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

/* ===== MOTOR DA BARRINHA AUTOMÁTICA DE 10 SEGUNDOS (V5.4+) ===== */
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

(function cm_bootstrap() {
  document.addEventListener('pointerdown', (e) => {
    if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      CM_FX.lastX = e.clientX;
      CM_FX.lastY = e.clientY;
    }
  }, { passive: true });

  const tutorSub = document.getElementById('tutorBannerSub');
  if (tutorSub) tutorSub.textContent = 'Gemini + trava';

  const heroGrid = document.querySelector('#viewSat .hero-grid');
  if (heroGrid && !document.getElementById('cardExercicios')) {
    heroGrid.insertAdjacentHTML('beforeend',
      '<div id="cardExercicios" class="hero-card ex-banner" onclick="cm_openExercisesView()">' +
        '<div class="hero-head"><div class="ex-ico">🎯</div><div class="tutor-title">Exercícios</div></div>' +
        '<div class="tutor-sub">Blocos + Desafio</div>' +
      '</div>' +
      '<div id="cardSrsGeral" class="hero-card srsg-banner" onclick="cm_openSrsGlobalView()">' +
        '<div class="hero-head"><div class="srsg-ico">🧠</div><div class="tutor-title">SRS Geral</div></div>' +
        '<div class="tutor-sub" id="srsGlobalBannerSub">Revisão global</div>' +
      '</div>' +
      '<div id="cardBoletim" class="hero-card bol-banner" onclick="cm_openBoletimView()">' +
        '<div class="hero-head"><div class="bol-ico">📊</div><div class="tutor-title">Boletim</div></div>' +
        '<div class="tutor-sub">Telemetria A0→B1</div>' +
      '</div>'
    );
  }

  const appEl = document.querySelector('.app');
  if (appEl && !document.getElementById('viewExercises')) {
    appEl.insertAdjacentHTML('beforeend',
      '<div id="viewExercises" class="view">' +
        '<div class="tutor-top">' +
          '<button class="t-back" onclick="cm_returnHome()">← Saturação</button>' +
          '<div class="ex-head-title" id="exHeadTitle">🎯 Exercícios</div>' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="t-back" id="btnExReset" onclick="cm_resetLocalBlocks()" title="Zerar progresso local dos Blocos 1–5">🔄 Zerar</button>' +
            '<button class="t-back cm-theme-ico" onclick="toggleTheme()">☀️</button>' +
          '</div>' +
        '</div>' +
        '<div class="ex-blocks-strip" id="exBlocksStrip">' +
          '<button class="blk-pill active" data-b="1" onclick="cm_selectExBlock(1)">Bloco 1 • ⚡ V/F</button>' +
          '<button class="blk-pill" data-b="2" onclick="cm_selectExBlock(2)">Bloco 2 • 🎯 Radar</button>' +
          '<button class="blk-pill" data-b="3" onclick="cm_selectExBlock(3)">Bloco 3 • ✂️ Fatiar</button>' +
          '<button class="blk-pill" data-b="4" onclick="cm_selectExBlock(4)">Bloco 4 • 🃏 Memória</button>' +
          '<button class="blk-pill" data-b="5" onclick="cm_selectExBlock(5)">Bloco 5 • 🗣️ Eco</button>' +
          '<button class="blk-pill" data-b="6" onclick="cm_selectExBlock(6)">Bloco 6 • 📖 Leitura</button>' +
          '<button class="blk-pill" data-b="7" onclick="cm_selectExBlock(7)">Bloco 7 • 📘 Gramática</button>' +
          '<button class="blk-pill drill-pill" data-b="9" onclick="cm_selectExBlock(9)">✍️ Treino Gramática</button>' +
          '<button class="blk-pill pattern-pill" data-b="10" onclick="cm_selectExBlock(10)">🔁 Padrões & Looping</button>' +
          '<button class="blk-pill challenge-pill" data-b="8" onclick="cm_selectExBlock(8)">🎮 Desafio Interativo</button>' +
        '</div>' +
        '<div id="exBody" class="ex-body"></div>' +
      '</div>' +

      '<div id="viewSrsGlobal" class="view">' +
        '<div class="tutor-top">' +
          '<button class="t-back" onclick="cm_returnHome()">← Saturação</button>' +
          '<div class="srsg-head-title">🧠 SRS Geral Acumulado</div>' +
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
          '<div class="bol-head-title">📊 Boletim Geral • A0 → B1</div>' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="t-back" onclick="cm_loadBoletimData(true)">🔄</button>' +
            '<button class="t-back cm-theme-ico" onclick="toggleTheme()">☀️</button>' +
          '</div>' +
        '</div>' +
        '<div class="bol-tabs">' +
          '<button class="bol-tab active" id="bolTabMacro" onclick="cm_setBoletimTab(\'macro\')">🌐 Jornada Macro (A0 → B1)</button>' +
          '<button class="bol-tab" id="bolTabLesson" onclick="cm_setBoletimTab(\'lesson\')">🔍 Raio-X da Lição</button>' +
        '</div>' +
        '<div id="bolBody" class="bol-body"></div>' +
      '</div>' +

      '<div id="tutorLaunchModal" class="modal-bg">' +
        '<div class="modal">' +
          '<h3>🎙️ Tutor IA • Prompt Travado</h3>' +
          '<p id="tutorPromptMsg">Prompt com a lista fechada de vocabulário copiado!</p>' +
          '<div class="modal-btns">' +
            '<button class="m-btn" onclick="cm_copyLastTutorPrompt()">📋 Copiar de novo</button>' +
            '<a class="m-btn primary" href="https://gemini.google.com/app" target="_blank" rel="noopener" onclick="closeModal(\'tutorLaunchModal\')" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center">🚀 Abrir Gemini</a>' +
          '</div>' +
          '<button class="discard-link" onclick="closeModal(\'tutorLaunchModal\')">Fechar</button>' +
        '</div>' +
      '</div>'
    );
  }

  const origHideAll = window.hideAllViews;
  window.hideAllViews = function() {
    if (typeof origHideAll === 'function') origHideAll();
    ['viewExercises', 'viewSrsGlobal', 'viewBoletim'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.remove('active');
    });
  };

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
  };

  window.openTutorView = cm_launchTutorGemini;
})();

/* ===== PROGRESSO LOCAL GAMIFICADO (BLOCOS 1–5, SEM PLANILHA) ===== */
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
  localStorage.removeItem(cm_getLocalProgKey(code));
  CM_STATE.b1 = CM_STATE.b2 = CM_STATE.b3 = CM_STATE.b4 = CM_STATE.b5 = null;
  CM_STATE.exBlock = 1;
  cm_renderExStrip();
  cm_loadCurrentExBlock(true);
  showToast('🔄 Blocos 1–5 de ' + code + ' zerados!');
}

/* ===== MEIO-TERMO TABLET (BARRA 1–5 + HISTÓRICO COMPACTO DA RODADA) ===== */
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

/* ===== UTILITÁRIOS DE SOM ("PIM" REFORÇADO + ESTRELINHAS), ÁUDIO E FALA ===== */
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

function cm_stopReadingAudio() {
  cm_clearAutoNext();
  cm_stopB5Mic();
  cm_patStop();
  CM_READ_AUDIO.token++;
  CM_READ_AUDIO.playing = false;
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
  document.querySelectorAll('#exBody .ed-span').forEach(s => s.classList.remove('active-spot'));
}

function cm_highlightReadingSpan(index) {
  const spans = document.querySelectorAll('#exBody .ed-span');
  spans.forEach((s, i) => s.classList.toggle('active-spot', i === index));
  if (spans[index]) {
    try { spans[index].scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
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

function cm_playReadingNeural(startIdx) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const d = CM_STATE.readingCache[code];
  if (!d) return;

  const chosen = CM_STATE.readingChoice === 'B' ? d.optionB : d.optionA;
  const segments = (d.paragraphs || []).map(p => String(p.target || '').replace(/\s*\n+\s*/g, ' ').trim()).filter(Boolean);
  if (chosen && chosen.endingTarget) segments.push(String(chosen.endingTarget).replace(/\s*\n+\s*/g, ' ').trim());
  if (!segments.length) return;

  cm_stopReadingAudio();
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
      cm_stopReadingAudio();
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
        ? ('✨ Lendo (' + (i + 1) + '/' + segments.length + ')')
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

      if (statusEl) statusEl.textContent = '✨ Lendo (' + (i + 1) + '/' + segments.length + ')';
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
}

/* ===== CARD 1: TUTOR IA (LANÇADOR GEMINI COM TRAVA LEXICAL) ===== */
function cm_launchTutorGemini() {
  const l = currentLesson();
  if (!l) { showToast('Aguarde as lições carregarem.'); return; }
  const frases = l.phrases.map(p => '- ' + getTargetText(p)).join('\n');
  const prompt =
    'Você é meu parceiro nativo de conversação em Francês (Assimil ' + l.code + ').\n' +
    'Use EXCLUSIVAMENTE as frases e o vocabulário desta lista fechada:\n' + frases + '\n\n' +
    'Regras:\n' +
    '1. Uma frase curta por turno.\n' +
    '2. Sem dicas, sem traduções e sem explicações gramaticais durante o diálogo.\n' +
    '3. Mantenha a conversa natural por cerca de 3 minutos.\n' +
    '4. Quando eu disser "fim", me dê um feedback curto em português.\n' +
    'Comece agora em Francês.';

  CM_STATE.lastTutorPrompt = prompt;
  startSessionRec(false);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(prompt).catch(() => {});
  }
  document.getElementById('tutorPromptMsg').innerHTML =
    'Prompt travado da <b>' + escapeHtml(l.code) + '</b> (' + l.phrases.length + ' frases) copiado! Cole no Gemini para conversar por ~3 min.';
  document.getElementById('tutorLaunchModal').classList.add('open');
  try { window.open('https://gemini.google.com/app', '_blank', 'noopener'); } catch (e) {}
}

function cm_copyLastTutorPrompt() {
  if (!CM_STATE.lastTutorPrompt || !navigator.clipboard) return;
  navigator.clipboard.writeText(CM_STATE.lastTutorPrompt)
    .then(() => showToast('📋 Prompt copiado!'))
    .catch(() => {});
}

/* ===== CARD 4: EXERCÍCIOS (BLOCOS 1–5 + 6 LEITURA + 7 GRAMÁTICA + 9 TREINO + 10 PADRÕES + 8 DESAFIO) ===== */
function cm_isExBlockUnlocked(b) {
  if (b === 1 || b === 7 || b === 8 || b === 9 || b === 10) return true;
  const l = currentLesson(), code = l ? l.code : 'L001';
  const prog = cm_getLocalProgress(code);
  for (let prev = 1; prev < b; prev++) {
    if (!prog[prev] || !prog[prev].passed) return false;
  }
  return true;
}

function cm_openExercisesView() {
  stopAudio(); pauseLadoBAudio(); clearCinemaPlayer(); startSessionRec(false);
  hideAllViews();
  document.getElementById('viewExercises').classList.add('active');
  const l = currentLesson();
  document.getElementById('exHeadTitle').textContent = '🎯 Exercícios • ' + (l ? l.code : 'L001');
  if (!cm_isExBlockUnlocked(CM_STATE.exBlock)) CM_STATE.exBlock = 1;
  cm_renderExStrip();
  cm_loadCurrentExBlock(false);
}

function cm_selectExBlock(b) {
  if (!cm_isExBlockUnlocked(b)) {
    cm_playFxTone(false);
    if (b === 5) {
      showToast('🔒 Bloqueado! Complete todos os pares do Bloco 4 (Memória) para desbloquear o Bloco 5.');
    } else {
      showToast('🔒 Bloqueado! Faça ≥ 85% no Bloco ' + (b - 1) + ' para desbloquear o Bloco ' + b + '.');
    }
    return;
  }
  cm_stopReadingAudio();
  CM_STATE.exBlock = b;
  cm_renderExStrip();
  cm_loadCurrentExBlock(false);
}

function cm_renderExStrip() {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const prog = cm_getLocalProgress(code);
  const names = {
    1: 'Bloco 1 • ⚡ V/F',
    2: 'Bloco 2 • 🎯 Radar',
    3: 'Bloco 3 • ✂️ Fatiar',
    4: 'Bloco 4 • 🃏 Memória',
    5: 'Bloco 5 • 🗣️ Eco',
    6: 'Bloco 6 • 📖 Leitura',
    7: 'Bloco 7 • 📘 Gramática',
    9: '✍️ Treino Gramática',
    10: '🔁 Padrões & Looping',
    8: '🎮 Desafio Interativo'
  };
  document.querySelectorAll('#exBlocksStrip .blk-pill').forEach(btn => {
    const b = Number(btn.dataset.b);
    const unlocked = cm_isExBlockUnlocked(b);
    const passed = b <= 5 && Boolean(prog[b] && prog[b].passed);
    btn.classList.toggle('active', b === CM_STATE.exBlock);
    btn.classList.toggle('locked', !unlocked);
    btn.classList.toggle('passed', passed);
    if (b <= 5) {
      btn.textContent = names[b] + (passed ? ' ✓' : (!unlocked ? ' 🔒' : ''));
    } else if (b === 6) {
      btn.textContent = names[6] + (!unlocked ? ' 🔒' : '');
    } else {
      btn.textContent = names[b];
    }
  });
}

function cm_loadCurrentExBlock(forceRefresh) {
  cm_clearAutoNext();
  cm_patStop();
  const l = currentLesson(), code = l ? l.code : 'L001', body = document.getElementById('exBody');
  if (CM_STATE.exBlock === 1) { cm_renderBlock1(l, Boolean(forceRefresh)); return; }
  if (CM_STATE.exBlock === 2) { cm_renderBlock2(l, Boolean(forceRefresh)); return; }
  if (CM_STATE.exBlock === 3) { cm_renderBlock3(l, Boolean(forceRefresh)); return; }
  if (CM_STATE.exBlock === 4) { cm_renderBlock4(l, Boolean(forceRefresh)); return; }
  if (CM_STATE.exBlock === 5) { cm_renderBlock5(l, Boolean(forceRefresh)); return; }

  if (CM_STATE.exBlock === 6) {
    if (!forceRefresh && CM_STATE.readingCache[code]) {
      cm_renderReadingBlock(CM_STATE.readingCache[code], code);
      return;
    }
    body.innerHTML = '<div class="lb-empty">📖 Preparando Crônica Editorial da lição ' + escapeHtml(code) + '...</div>';
    google.script.run
      .withSuccessHandler(res => {
        CM_STATE.readingCache[code] = res.data;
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
 * BLOCO 1 • ⚡ BATE-BOLA AUDITIVO (VERDADEIRO OU FALSO — 5 EXERCÍCIOS)
 * ============================================================================ */
function cm_initBlock1(l) {
  const valid = (l.phrases || []).filter(p => getTargetText(p) && p.pt && p.pt !== '—');
  const pool = cm_shuffleArray(valid);
  const count = Math.min(5, pool.length);
  const items = [];
  for (let i = 0; i < count; i++) {
    const p = pool[i];
    const isTrue = valid.length < 2 ? true : (Math.random() < 0.5);
    let shownPt = p.pt;
    if (!isTrue) {
      const others = valid.filter(x => x.row !== p.row && x.pt !== p.pt);
      if (others.length) shownPt = others[Math.floor(Math.random() * others.length)].pt;
    }
    items.push({ phrase: p, shownPt: shownPt, isTrue: shownPt === p.pt, chosen: null, ok: false });
  }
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
        '<div class="ex-exp">' + (passed ? 'Excelente reflexo auditivo! Você já pode avançar para o Bloco 2 ou sortear uma nova rodada.' : 'Quase lá! Faça pelo menos 85% (5/5) para destravar o Bloco 2.') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="ed-btn" onclick="cm_renderBlock1(currentLesson(), true)">🔀 Nova rodada (5)</button>' +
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
 * BLOCO 2 • 🎯 RADAR DE OUVIDO (QUAL ÁUDIO TEM A PALAVRA? — 5 EXERCÍCIOS)
 * ============================================================================ */
function cm_initBlock2(l) {
  const valid = (l.phrases || []).filter(p => getTargetText(p));
  const pool = cm_shuffleArray(valid);
  const count = Math.min(5, pool.length);
  const items = [];
  for (let i = 0; i < count; i++) {
    const target = pool[i];
    const words = (getTargetText(target).match(/[A-Za-zÀ-ÿœŒæÆ'-]{3,}/g) || []);
    const sorted = words.slice().sort((a, b) => b.length - a.length);
    const keyword = sorted.length ? sorted[Math.floor(Math.random() * Math.min(3, sorted.length))] : getTargetText(target);
    const others = cm_shuffleArray(valid.filter(p => p.row !== target.row && getTargetText(p).toLowerCase().indexOf(keyword.toLowerCase()) === -1)).slice(0, 2);
    const opts = cm_shuffleArray([target].concat(others));
    items.push({ target: target, keyword: keyword, opts: opts, chosenIdx: -1, ok: false });
  }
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
        '<div class="ex-exp">' + (passed ? 'Ouvido cirúrgico! Bloco 3 (Fatiar a Fala) liberado.' : 'Faça pelo menos 85% (5/5) para destravar o Bloco 3.') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="ed-btn" onclick="cm_renderBlock2(currentLesson(), true)">🔀 Nova rodada (5)</button>' +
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
 * BLOCO 3 • ✂️ FATIAR A FALA (SEM ESPAÇOS E SEM PEGADINHA DE PONTUAÇÃO — 5 ITENS)
 * ============================================================================ */
function cm_initBlock3(l) {
  const valid = (l.phrases || []).filter(p => {
    const clean = getTargetText(p).replace(/[.,!?;:«»„“"()–—]/g, ' ').replace(/\s+/g, ' ').trim();
    return clean.split(' ').length >= 2;
  });
  const pool = cm_shuffleArray(valid);
  const count = Math.min(5, pool.length);
  const items = [];
  for (let i = 0; i < count; i++) {
    const p = pool[i];
    const clean = getTargetText(p).replace(/[.,!?;:«»„“"()–—]/g, ' ').replace(/\s+/g, ' ').trim();
    const words = clean.split(' ').filter(Boolean);
    const glued = words.join('');
    const targetCuts = [];
    let pos = 0;
    for (let w = 0; w < words.length - 1; w++) {
      pos += words[w].length;
      targetCuts.push(pos);
    }
    items.push({ phrase: p, glued: glued, targetCuts: targetCuts, userCuts: [], checked: false, ok: false });
  }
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
        '<div class="ex-exp">' + (passed ? 'Cortes perfeitos! Bloco 4 (Memória Auditiva) liberado.' : 'Faça pelo menos 85% (5/5) para destravar o Bloco 4.') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="ed-btn" onclick="cm_renderBlock3(currentLesson(), true)">🔀 Nova rodada (5)</button>' +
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
 * BLOCO 4 • 🃏 MEMÓRIA AUDITIVA (5 PARES = 10 CARTAS: ÁUDIO ↔ PT)
 * Livre da regra de 85%: só libera o Bloco 5 ao alinhar TODOS os pares.
 * ============================================================================ */
function cm_initBlock4(l) {
  const valid = (l.phrases || []).filter(p => getTargetText(p) && p.pt && p.pt !== '—');
  const chosen = cm_shuffleArray(valid).slice(0, Math.min(5, valid.length));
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
        '<div><span class="ed-kicker">🃏 BLOCO 4 • MEMÓRIA AUDITIVA • ' + escapeHtml(l.code) + '</span><div style="font-size:15px;font-weight:800">Combine cada carta de 🔊 Áudio com sua tradução em 🇧🇷 Português (feche todos os pares para liberar o Bloco 5)</div></div>' +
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
          '<div><b>🎉 Memória completa!</b> Todos os pares alinhados — Bloco 5 desbloqueado!</div>' +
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
 * BLOCO 5 • 🗣️ ECO & PRONÚNCIA (SHADOWING COM MICROFONE — 5 EXERCÍCIOS)
 * ============================================================================ */
function cm_initBlock5(l) {
  const pool = cm_shuffleArray((l.phrases || []).filter(p => getTargetText(p)));
  const count = Math.min(5, pool.length);
  const items = pool.slice(0, count).map(p => ({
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
        '<div class="ex-exp">' + (passed ? 'Pronúncia afiada! O Bloco 6 (📖 Leitura em texto corrido) está desbloqueado.' : 'Faça pelo menos 85% (5/5) para destravar o Bloco 6.') + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="ed-btn" onclick="cm_renderBlock5(currentLesson(), true)">🔀 Nova rodada (5)</button>' +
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
