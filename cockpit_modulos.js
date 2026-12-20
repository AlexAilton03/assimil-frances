/* ============================================================================
 * COCKPIT MODULOS JS — ASSIMIL FRANCÊS (V4.1)
 * Blocos 1–5 limpos (Coluna AH + trava 85%), Bloco 6 (Leitura Neural),
 * Bloco 7 (Gramática Editorial), Boletim padronizado e 🎮 Desafio Interativo
 * com 8 mecânicas (Parear FR↔PT, Texto Cloze, Montar Frase, Escuta Cega,
 * Resposta Rápida, Ditado Nativo, Ordem do Diálogo e Caça ao Intruso).
 * ============================================================================ */

const CM_STATE = {
  lastTutorPrompt: '',
  exMode: 'geral',
  exBlock: 1,
  exDataCache: {},
  readingCache: {},
  readingShowPt: true,
  readingChoice: 'A',
  grammarCache: {},
  grammarXrayIdx: 0,
  srsGlobalFilter: 'due',
  boletimData: null,
  boletimTab: 'macro',
  boletimSelectedBlock: 1,

  // 🎮 Desafio Interativo (Bloco 8 — 8 mecânicas)
  chTab: 'match', // match | cloze | build | blind | reply | dictation | order | intruder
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

(function cm_bootstrap() {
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
      '<!-- VIEW EXERCÍCIOS (BLOCOS 1–7 + DESAFIO INTERATIVO) -->' +
      '<div id="viewExercises" class="view">' +
        '<div class="tutor-top">' +
          '<button class="t-back" onclick="cm_returnHome()">← Saturação</button>' +
          '<div class="ex-head-title" id="exHeadTitle">🎯 Exercícios</div>' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="t-back" id="btnExMode" onclick="cm_toggleExMode()">🎯 Gerais</button>' +
            '<button class="t-back cm-theme-ico" onclick="toggleTheme()">☀️</button>' +
          '</div>' +
        '</div>' +
        '<div class="ex-blocks-strip" id="exBlocksStrip">' +
          '<button class="blk-pill active" data-b="1" onclick="cm_selectExBlock(1)">Bloco 1</button>' +
          '<button class="blk-pill" data-b="2" onclick="cm_selectExBlock(2)">Bloco 2</button>' +
          '<button class="blk-pill" data-b="3" onclick="cm_selectExBlock(3)">Bloco 3</button>' +
          '<button class="blk-pill" data-b="4" onclick="cm_selectExBlock(4)">Bloco 4</button>' +
          '<button class="blk-pill" data-b="5" onclick="cm_selectExBlock(5)">Bloco 5</button>' +
          '<button class="blk-pill" data-b="6" onclick="cm_selectExBlock(6)">Bloco 6 • 📖 Leitura</button>' +
          '<button class="blk-pill" data-b="7" onclick="cm_selectExBlock(7)">Bloco 7 • 📘 Gramática</button>' +
          '<button class="blk-pill challenge-pill" data-b="8" onclick="cm_selectExBlock(8)">🎮 Desafio Interativo</button>' +
        '</div>' +
        '<div id="exBody" class="ex-body"></div>' +
      '</div>' +

      '<!-- VIEW SRS GERAL -->' +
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

      '<!-- VIEW BOLETIM GERAL -->' +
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

      '<!-- MODAL TUTOR IA (LANÇADOR GEMINI) -->' +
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

/* ===== UTILITÁRIOS DE SOM, ÁUDIO REAL DA LIÇÃO E FALA ===== */
function cm_playFxTone(ok) {
  try {
    ensureAudioCtx();
    const ctx = STATE.audioCtx, now = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = ok ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(ok ? 740 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(ok ? 1040 : 175, now + (ok ? 0.08 : 0.14));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (ok ? 0.18 : 0.22));
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.24);
  } catch (e) {}
}

function cm_pickFrenchVoice() {
  if (typeof pickBestFrenchVoice === 'function') return pickBestFrenchVoice();
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return voices.find(v => /^fr[-_]/i.test(v.lang)) || null;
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
    const v = cm_pickFrenchVoice();
    if (v) u.voice = v;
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
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cm_stopReadingAudio() {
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

function cm_speakReadingFallback(text, onDone) {
  if (!('speechSynthesis' in window)) {
    if (typeof onDone === 'function') onDone();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text || '').trim());
    u.lang = 'fr-FR';
    u.rate = 0.94;
    const v = cm_pickFrenchVoice();
    if (v) u.voice = v;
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
  const segments = (d.paragraphs || []).map(p => p.target).filter(Boolean);
  if (chosen && chosen.endingTarget) segments.push(chosen.endingTarget);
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

/* ===== CARD 4: EXERCÍCIOS (BLOCOS 1–5 LIMPOS + 6 + 7 + 8 DESAFIO INTERATIVO) ===== */
function cm_isExBlockUnlocked(b) {
  if (b === 1 || b === 7 || b === 8) return true;
  const l = currentLesson(), code = l ? l.code : 'L001';
  const exData = CM_STATE.exDataCache[code + '|' + CM_STATE.exMode];
  if (!exData || !exData.blocks) return false;
  for (let prev = 1; prev < b; prev++) {
    const blk = exData.blocks[prev - 1];
    if (!blk || !blk.passed) return false;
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

function cm_toggleExMode() {
  CM_STATE.exMode = CM_STATE.exMode === 'geral' ? 'listening' : 'geral';
  document.getElementById('btnExMode').textContent = CM_STATE.exMode === 'geral' ? '🎯 Gerais' : '🎧 Listening';
  if (CM_STATE.exBlock <= 5) CM_STATE.exBlock = 1;
  cm_renderExStrip();
  cm_loadCurrentExBlock(false);
}

function cm_selectExBlock(b) {
  if (!cm_isExBlockUnlocked(b)) {
    cm_playFxTone(false);
    showToast('🔒 Bloqueado! Faça ≥ 85% no Bloco ' + (b - 1) + ' para desbloquear o Bloco ' + b + '.');
    return;
  }
  cm_stopReadingAudio();
  CM_STATE.exBlock = b;
  cm_renderExStrip();
  cm_loadCurrentExBlock(false);
}

function cm_renderExStrip() {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const exData = CM_STATE.exDataCache[code + '|' + CM_STATE.exMode];
  document.querySelectorAll('#exBlocksStrip .blk-pill').forEach(btn => {
    const b = Number(btn.dataset.b);
    const unlocked = cm_isExBlockUnlocked(b);
    btn.classList.toggle('active', b === CM_STATE.exBlock);
    btn.classList.toggle('locked', !unlocked);

    let passed = false;
    if (b <= 5) {
      if (exData && exData.blocks && exData.blocks[b - 1]) {
        passed = Boolean(exData.blocks[b - 1].passed);
      }
      btn.textContent = 'Bloco ' + b + (passed ? ' ✓' : (!unlocked ? ' 🔒' : ''));
    } else if (b === 6) {
      btn.textContent = 'Bloco 6 • 📖 Leitura' + (!unlocked ? ' 🔒' : '');
    } else if (b === 7) {
      btn.textContent = 'Bloco 7 • 📘 Gramática';
    } else if (b === 8) {
      btn.textContent = '🎮 Desafio Interativo';
    }
    btn.classList.toggle('passed', passed);
  });
}

function cm_loadCurrentExBlock(forceRefresh) {
  const l = currentLesson(), code = l ? l.code : 'L001', body = document.getElementById('exBody');
  if (CM_STATE.exBlock <= 5) {
    const cacheKey = code + '|' + CM_STATE.exMode;
    if (!forceRefresh && CM_STATE.exDataCache[cacheKey]) {
      cm_renderExBlocks1to5(CM_STATE.exDataCache[cacheKey]);
      return;
    }
    body.innerHTML = '<div class="lb-empty">⏳ Carregando Blocos 1–5 (' + escapeHtml(CM_STATE.exMode.toUpperCase()) + ') de ' + escapeHtml(code) + '...</div>';
    google.script.run
      .withSuccessHandler(res => {
        CM_STATE.exDataCache[cacheKey] = res;
        cm_renderExStrip();
        cm_renderExBlocks1to5(res);
      })
      .withFailureHandler(err => {
        body.innerHTML = '<div class="lb-empty">⚠️ Erro ao carregar exercícios: ' + escapeHtml(err.message) + '</div>';
      })
      .am_getExercisesData(code, CM_STATE.exMode);
  } else if (CM_STATE.exBlock === 6) {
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
    body.innerHTML = '<div class="lb-empty">📘 Preparando Gramática Editorial em português da lição ' + escapeHtml(code) + '...</div>';
    google.script.run
      .withSuccessHandler(res => {
        CM_STATE.grammarCache[code] = res.data;
        CM_STATE.grammarXrayIdx = 0;
        cm_renderGrammarBlock(res.data, code);
      })
      .withFailureHandler(err => {
        body.innerHTML = '<div class="lb-empty">⚠️ Erro no Bloco 7: ' + escapeHtml(err.message) + '</div>';
      })
      .am_getGrammarBlock(code, Boolean(forceRefresh));
  } else {
    cm_renderChallengeHub(Boolean(forceRefresh));
  }
}

/* ===== BLOCOS 1–5 LIMPOS (PLANILHA) ===== */
function cm_renderExBlocks1to5(data) {
  const body = document.getElementById('exBody');
  if (!data || !data.configured) {
    body.innerHTML = '<div class="lb-empty">🔗 Planilha de Exercícios não vinculada. Abra o card <b>Lado B</b> uma vez para colar o link dela.</div>';
    return;
  }
  if (!data.hasItems) {
    body.innerHTML = '<div class="lb-empty">✨ Ainda não há 50 questões geradas para <b>' + escapeHtml(data.lessonCode) + '</b> (' + escapeHtml(data.mode) + ').<br>Gere na planilha de Exercícios e toque em recarregar.<br><br><button class="ed-btn primary" onclick="cm_loadCurrentExBlock(true)">🔄 Recarregar</button></div>';
    return;
  }
  const blk = data.blocks[CM_STATE.exBlock - 1];
  if (!blk) return;

  const metaBadge = blk.passed
    ? '<span class="chip done-tag">🟢 Meta ≥ 85% batida (' + blk.pct + '%)</span>'
    : '<span class="chip">Meta 85% • Atual: ' + blk.pct + '% (' + blk.correct + '/' + blk.total + ')</span>';

  const itemsHtml = blk.items.map(it => {
    const stCls = it.status === 'correct' ? ' correct' : (it.status === 'wrong' ? ' wrong' : '');
    const optsHtml = (it.options || []).map((opt, oIdx) => {
      const isChosen = it.savedAnswer && it.savedAnswer.toLowerCase() === opt.toLowerCase();
      let oCls = 'ex-opt-btn';
      if (isChosen) oCls += (it.status === 'correct' ? ' chosen-ok' : ' chosen-err');
      return '<button class="' + oCls + '" onclick="cm_answerExItem(' + it.num + ',' + oIdx + ')">' + escapeHtml(opt) + '</button>';
    }).join('');
    const expHtml = it.status !== 'pending'
      ? '<div class="ex-exp"><b>' + (it.status === 'correct' ? '✅ Correto!' : '❌ Gabarito: ' + escapeHtml(it.answerKey)) + '</b>' + (it.explanation ? ' — ' + escapeHtml(it.explanation) : '') + '</div>'
      : '';
    return '<div class="ex-q-card' + stCls + '"><div class="ex-q-head"><span>#' + escapeHtml(it.numStr) + ' • ' + escapeHtml(it.label) + '</span><span>' + (it.status === 'correct' ? '✅' : it.status === 'wrong' ? '❌' : '⏳') + '</span></div><div class="ex-q-prompt">' + escapeHtml(it.prompt) + '</div><div class="ex-opts">' + optsHtml + '</div>' + expHtml + '</div>';
  }).join('');

  body.innerHTML =
    '<div class="ex-summary-bar">' +
      '<div><div style="font-size:15px;font-weight:800">' + escapeHtml(blk.title) + '</div>' +
      '<div style="font-size:12px;color:var(--muted)">Sincronizado com a Coluna AH • ' + blk.answered + '/' + blk.total + ' respondidas</div></div>' +
      '<div style="display:flex;gap:6px;align-items:center">' + metaBadge +
      '<button class="ed-btn" onclick="cm_loadCurrentExBlock(true)">🔄</button></div>' +
    '</div>' +
    itemsHtml;
}

function cm_answerExItem(itemNum, optIdx) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const data = CM_STATE.exDataCache[code + '|' + CM_STATE.exMode];
  if (!data) return;
  const blk = data.blocks[CM_STATE.exBlock - 1];
  const item = blk && blk.items.find(x => x.num === itemNum);
  if (!item || !item.options || !item.options[optIdx]) return;

  const wasPassed = Boolean(blk.passed);
  const chosenText = item.options[optIdx];
  const clean = s => String(s || '').trim().replace(/[.!?,]+$/, '').toLowerCase();
  const keys = String(item.answerKey || '').split('|').map(clean).filter(Boolean);
  const ok = keys.indexOf(clean(chosenText)) !== -1;

  item.savedAnswer = chosenText;
  item.status = ok ? 'correct' : 'wrong';
  blk.answered = blk.items.filter(x => x.status !== 'pending').length;
  blk.correct = blk.items.filter(x => x.status === 'correct').length;
  blk.pct = blk.total ? Math.round((blk.correct / blk.total) * 100) : 0;
  blk.passed = blk.pct >= 85;

  cm_playFxTone(ok);
  cm_renderExStrip();
  cm_renderExBlocks1to5(data);

  if (!wasPassed && blk.passed && CM_STATE.exBlock < 6) {
    showToast('🔓 Parabéns! ' + blk.pct + '% — Bloco ' + (CM_STATE.exBlock + 1) + ' desbloqueado!');
  }

  google.script.run
    .withFailureHandler(err => showToast('Erro ao salvar resposta: ' + err.message))
    .am_saveExerciseAnswer(code, itemNum, chosenText, CM_STATE.exMode);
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
    const ws = getTargetText(p).match(/[A-Za-zÀ-ÿœŒçÇ'-]{3,}/g) || [];
    ws.forEach(w => { if (allWords.indexOf(w) === -1) allWords.push(w); });
  });
  const fallbackPool = ['bonjour', 'merci', 'très', 'avec', 'mais', 'aussi', 'voilà', 'bien', 'toujours', 'encore'];
  const pool = allWords.concat(fallbackPool);

  const slots = [];
  const lines = l.phrases.map((p, pIdx) => {
    const txt = getTargetText(p);
    const matches = [];
    const re = /[A-Za-zÀ-ÿœŒçÇ'-]{3,}/g;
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
    return {
      pIdx,
      before: txt.slice(0, pick.index),
      slotId: slotId,
      after: txt.slice(pick.index + pick.len),
      pt: p.pt,
      phrase: p
    };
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
  sl.chosen = opt;
  sl.ok = opt.toLowerCase() === sl.answer.toLowerCase();
  cm_playFxTone(sl.ok);
  if (sl.ok) {
    const nextPending = st.slots.find(x => !x.ok);
    if (nextPending) st.activeSlot = nextPending.id;
  }
  cm_renderChallengeHub(false);
}

/* 3. MONTAR FRASE EM FRANCÊS (WORD BANK) */
function cm_initChBuild(l, idx) {
  const list = l.phrases.filter(p => getTargetText(p).trim().split(/\s+/).length >= 2);
  const safeIdx = Math.max(0, Math.min(list.length - 1, Number(idx) || 0));
  const ph = list[safeIdx];
  const tokens = ph ? getTargetText(ph).trim().split(/\s+/) : [];
  CM_STATE.chBuild = {
    code: l.code,
    list: list,
    idx: safeIdx,
    phrase: ph,
    tokens: tokens,
    pool: cm_shuffleArray(tokens.map((t, i) => ({ id: i, text: t }))),
    picked: [],
    status: 'idle'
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
  st.picked.push(tokId);
  st.status = 'idle';
  cm_renderChallengeHub(false);
}

function cm_chBuildUnpick(pos) {
  const st = CM_STATE.chBuild;
  if (!st) return;
  st.picked.splice(pos, 1);
  st.status = 'idle';
  cm_renderChallengeHub(false);
}

function cm_chBuildClear() {
  if (!CM_STATE.chBuild) return;
  CM_STATE.chBuild.picked = [];
  CM_STATE.chBuild.status = 'idle';
  cm_renderChallengeHub(false);
}

function cm_chBuildStep(delta) {
  const l = currentLesson(), st = CM_STATE.chBuild;
  if (!l || !st) return;
  const next = (st.idx + delta + st.list.length) % st.list.length;
  cm_initChBuild(l, next);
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

/* 4. ESCUTA CEGA (OUVIDO PURO COM ÁUDIO REAL) */
function cm_initChBlind(l, idx, score) {
  const list = l.phrases;
  const safeIdx = Math.max(0, Math.min(list.length - 1, Number(idx) || 0));
  const target = list[safeIdx];
  const others = cm_shuffleArray(list.filter((_, i) => i !== safeIdx)).slice(0, 3);
  const options = cm_shuffleArray([target].concat(others));
  CM_STATE.chBlind = {
    code: l.code,
    list: list,
    idx: safeIdx,
    target: target,
    options: options,
    chosenIdx: -1,
    ok: false,
    score: Number(score) || 0
  };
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
  st.chosenIdx = oi;
  st.ok = st.options[oi].row === st.target.row;
  if (st.ok) st.score++;
  cm_playFxTone(st.ok);
  cm_renderChallengeHub(false);
}

function cm_chBlindNext() {
  const l = currentLesson(), st = CM_STATE.chBlind;
  if (!l || !st) return;
  const next = (st.idx + 1) % st.list.length;
  cm_initChBlind(l, next, st.score);
  cm_renderChallengeHub(false);
  cm_playPhraseClip(CM_STATE.chBlind.target, 1.0);
}

/* 5. RESPOSTA RÁPIDA (DIÁLOGO — TURNO N → TURNO N+1) */
function cm_initChReply(l, idx, score) {
  const list = l.phrases;
  const pairs = [];
  for (let i = 0; i < list.length - 1; i++) {
    pairs.push({ cue: list[i], reply: list[i + 1], turn: i + 1 });
  }
  const safeIdx = Math.max(0, Math.min(Math.max(0, pairs.length - 1), Number(idx) || 0));
  const curr = pairs[safeIdx] || { cue: list[0], reply: list[list.length - 1], turn: 1 };
  const distractors = cm_shuffleArray(
    list.filter(p => p.row !== curr.reply.row && p.row !== curr.cue.row)
  ).slice(0, 2);
  const options = cm_shuffleArray([curr.reply].concat(distractors));

  CM_STATE.chReply = {
    code: l.code,
    pairs: pairs,
    idx: safeIdx,
    cue: curr.cue,
    reply: curr.reply,
    options: options,
    chosenIdx: -1,
    ok: false,
    score: Number(score) || 0
  };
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
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<span class="ed-kicker">💬 FALA RECEBIDA</span>' +
          '<button class="ed-btn primary" onclick="cm_playPhraseClip(CM_STATE.chReply.cue, 1.0)">🔊 Ouvir fala</button>' +
        '</div>' +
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
      (st.chosenIdx !== -1 ? (
        '<div class="ex-exp" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<div><b>' + (st.ok ? '✅ Reflexo afiado!' : '❌ Resposta esperada: ' + escapeHtml(getTargetText(st.reply))) + '</b> — ' + escapeHtml(st.reply.pt || '') + '</div>' +
          '<button class="ed-btn primary" onclick="cm_chReplyNext()">Próximo turno ▶</button>' +
        '</div>'
      ) : '') +
    '</div>'
  );
}

function cm_chReplyPick(oi) {
  const st = CM_STATE.chReply;
  if (!st || st.chosenIdx !== -1) return;
  st.chosenIdx = oi;
  st.ok = st.options[oi].row === st.reply.row;
  if (st.ok) st.score++;
  cm_playFxTone(st.ok);
  cm_playPhraseClip(st.reply, 1.0);
  cm_renderChallengeHub(false);
}

function cm_chReplyNext() {
  const l = currentLesson(), st = CM_STATE.chReply;
  if (!l || !st) return;
  const next = (st.idx + 1) % st.pairs.length;
  cm_initChReply(l, next, st.score);
  cm_renderChallengeHub(false);
  cm_playPhraseClip(CM_STATE.chReply.cue, 1.0);
}

/* 6. DITADO NATIVO (OUVIDO + ESCRITA COM DICA E CORREÇÃO) */
function cm_initChDictation(l, idx, score) {
  const list = l.phrases;
  const safeIdx = Math.max(0, Math.min(list.length - 1, Number(idx) || 0));
  CM_STATE.chDictation = {
    code: l.code,
    list: list,
    idx: safeIdx,
    phrase: list[safeIdx],
    input: '',
    hintCount: 0,
    checked: false,
    ok: false,
    score: Number(score) || 0
  };
}

function cm_renderChDictation(l, forceNew) {
  if (forceNew || !CM_STATE.chDictation || CM_STATE.chDictation.code !== l.code) cm_initChDictation(l, 0, 0);
  const st = CM_STATE.chDictation;
  const target = getTargetText(st.phrase);
  const words = target.split(/\s+/).filter(Boolean);
  const hintPreview = st.hintCount > 0
    ? '<div class="chip" style="margin-bottom:8px">💡 Dica: ' + escapeHtml(words.slice(0, st.hintCount).join(' ') + ' ...') + '</div>'
    : '';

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
      (st.checked ? (
        '<div class="ex-exp">' +
          '<b>' + (st.ok ? '✅ Ditado impecável!' : '❌ Gabarito: ' + escapeHtml(target)) + '</b>' +
          (st.phrase.pt ? ' — ' + escapeHtml(st.phrase.pt) : '') +
        '</div>'
      ) : '') +
    '</div>'
  );
}

function cm_chDictHint() {
  const st = CM_STATE.chDictation;
  if (!st) return;
  const totalWords = getTargetText(st.phrase).split(/\s+/).filter(Boolean).length;
  st.hintCount = Math.min(totalWords, st.hintCount + 1);
  cm_renderChallengeHub(false);
}

function cm_chDictCheck() {
  const st = CM_STATE.chDictation;
  if (!st) return;
  const inpEl = document.getElementById('chDictInput');
  const typed = inpEl ? inpEl.value : st.input;
  st.input = typed;
  const ok = cm_normalizeText(typed) === cm_normalizeText(getTargetText(st.phrase));
  if (ok && !st.ok) st.score++;
  st.checked = true;
  st.ok = ok;
  cm_playFxTone(ok);
  cm_renderChallengeHub(false);
}

function cm_chDictNext() {
  const l = currentLesson(), st = CM_STATE.chDictation;
  if (!l || !st) return;
  const next = (st.idx + 1) % st.list.length;
  cm_initChDictation(l, next, st.score);
  cm_renderChallengeHub(false);
  cm_playPhraseClip(CM_STATE.chDictation.phrase, 1.0);
}

/* 7. ORDEM DO DIÁLOGO (FLUXO DA CENA) */
function cm_initChOrder(l) {
  const slice = l.phrases.slice(0, Math.min(6, l.phrases.length));
  CM_STATE.chOrder = {
    code: l.code,
    expectedRows: slice.map(p => p.row),
    pool: cm_shuffleArray(slice.map((p, i) => ({
      row: p.row,
      order: i + 1,
      text: getTargetText(p),
      phrase: p
    }))),
    pickedRows: [],
    errRow: null,
    done: false
  };
}

function cm_renderChOrder(l, forceNew) {
  if (forceNew || !CM_STATE.chOrder || CM_STATE.chOrder.code !== l.code) cm_initChOrder(l);
  const st = CM_STATE.chOrder;
  const progress = st.pickedRows.length + '/' + st.expectedRows.length;

  return (
    '<div class="ch-card">' +
      '<div class="ch-head">' +
        '<div><span class="ed-kicker">🔀 ORDEM DO DIÁLOGO • ' + escapeHtml(l.code) + '</span><div style="font-size:15px;font-weight:800">Toque nas falas na ordem exata em que acontecem na cena</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center">' +
          '<span class="chip ' + (st.done ? 'done-tag' : '') + '">' + progress + '</span>' +
          '<button class="ed-btn primary" onclick="cm_renderChallengeHub(true)">🔀 Embaralhar</button>' +
        '</div>' +
      '</div>' +
      '<div class="ch-order-list">' +
        st.pool.map(item => {
          const pos = st.pickedRows.indexOf(item.row);
          const isPicked = pos !== -1;
          const isErr = st.errRow === item.row;
          const cls = 'ch-order-item' + (isPicked ? ' picked' : '') + (isErr ? ' err' : '');
          const badge = isPicked ? ('#' + (pos + 1)) : '○';
          return (
            '<button class="' + cls + '" onclick="cm_chOrderTap(' + item.row + ')">' +
              '<span class="ch-order-badge">' + badge + '</span>' +
              '<span style="flex:1;text-align:left">' + escapeHtml(item.text) + '</span>' +
            '</button>'
          );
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
  const expectedRow = st.expectedRows[st.pickedRows.length];
  if (row === expectedRow) {
    st.errRow = null;
    st.pickedRows.push(row);
    cm_playFxTone(true);
    if (st.pickedRows.length === st.expectedRows.length) {
      st.done = true;
      showToast('🎉 Diálogo completo na ordem certa!');
    }
  } else {
    st.errRow = row;
    cm_playFxTone(false);
  }
  cm_renderChallengeHub(false);
}

/* 8. CAÇA AO INTRUSO (ATENÇÃO CIRÚRGICA) */
function cm_initChIntruder(l, idx, score) {
  const candidates = l.phrases.filter(p => getTargetText(p).trim().split(/\s+/).length >= 3);
  const poolList = candidates.length ? candidates : l.phrases;
  const safeIdx = Math.max(0, Math.min(poolList.length - 1, Number(idx) || 0));
  const phrase = poolList[safeIdx];
  const origWords = getTargetText(phrase).trim().split(/\s+/);

  const otherWords = [];
  l.phrases.forEach(p => {
    if (p.row === phrase.row) return;
    (getTargetText(p).match(/[A-Za-zÀ-ÿœŒçÇ'-]{3,}/g) || []).forEach(w => {
      if (otherWords.indexOf(w) === -1) otherWords.push(w);
    });
  });

  const eligibleIndices = origWords
    .map((w, i) => ({ w, i }))
    .filter(x => x.w.replace(/[^A-Za-zÀ-ÿœŒçÇ'-]/g, '').length >= 3);
  const chosenSlot = eligibleIndices.length
    ? eligibleIndices[Math.floor(Math.random() * eligibleIndices.length)].i
    : 0;

  const fallbackIntruder = origWords[chosenSlot].toLowerCase() === 'bonjour' ? 'merci' : 'bonjour';
  const intruderWord = otherWords.length
    ? otherWords[Math.floor(Math.random() * otherWords.length)]
    : fallbackIntruder;

  CM_STATE.chIntruder = {
    code: l.code,
    list: poolList,
    idx: safeIdx,
    phrase: phrase,
    origWords: origWords,
    intruderIdx: chosenSlot,
    intruderWord: intruderWord,
    chosenIdx: -1,
    ok: false,
    score: Number(score) || 0
  };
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
      (st.chosenIdx !== -1 ? (
        '<div class="ex-exp">' +
          '<b>' + (st.ok ? '✅ Olho clínico!' : '❌ A intrusa era "' + escapeHtml(st.intruderWord) + '"') + '</b>' +
          ' — Original: <b>' + escapeHtml(st.origWords[st.intruderIdx]) + '</b>' +
          (st.phrase.pt ? ' (' + escapeHtml(st.phrase.pt) + ')' : '') +
        '</div>'
      ) : '') +
    '</div>'
  );
}

function cm_chIntruderTap(i) {
  const st = CM_STATE.chIntruder;
  if (!st || st.chosenIdx !== -1) return;
  st.chosenIdx = i;
  st.ok = i === st.intruderIdx;
  if (st.ok) st.score++;
  cm_playFxTone(st.ok);
  cm_renderChallengeHub(false);
}

function cm_chIntruderNext() {
  const l = currentLesson(), st = CM_STATE.chIntruder;
  if (!l || !st) return;
  const next = (st.idx + 1) % st.list.length;
  cm_initChIntruder(l, next, st.score);
  cm_renderChallengeHub(false);
  cm_playPhraseClip(CM_STATE.chIntruder.phrase, 1.0);
}

/* ===== BLOCO 6: LEITURA EDITORIAL ===== */
function cm_renderReadingBlock(d, code) {
  cm_stopReadingAudio();
  const body = document.getElementById('exBody');
  if (!d) { body.innerHTML = '<div class="lb-empty">Sem dados de leitura.</div>'; return; }
  const paras = d.paragraphs || [], checks = d.checks || [];
  const chosen = CM_STATE.readingChoice === 'B' ? d.optionB : d.optionA;
  const proseSpans = paras.map((p, i) => '<span class="ed-span spot-idle" data-idx="' + i + '" onclick="cm_playReadingNeural(' + i + ')">' + escapeHtml(p.target) + '</span>').join(' ');
  const endingSpan = chosen && chosen.endingTarget ? ' <span class="ed-span spot-idle" data-idx="' + paras.length + '" onclick="cm_playReadingNeural(' + paras.length + ')">' + escapeHtml(chosen.endingTarget) + '</span>' : '';
  const ptLines = paras.map(p => '<div>• ' + escapeHtml(p.pt) + '</div>').join('') + (chosen && chosen.endingPt ? '<div style="margin-top:4px;color:var(--accent)"><b>Desfecho:</b> ' + escapeHtml(chosen.endingPt) + '</div>' : '');

  const checksHtml = checks.map((c, qi) => '<div class="ex-q-card" id="rqCard_' + qi + '"><div class="ex-q-prompt">' + (qi + 1) + '. ' + escapeHtml(c.q) + '</div><div class="ex-opts">' + (c.options || []).map((o, oi) => '<button class="ex-opt-btn" id="rqBtn_' + qi + '_' + oi + '" onclick="cm_answerReadingCheck(' + qi + ',' + oi + ',' + c.answerIdx + ')">' + escapeHtml(o) + '</button>').join('') + '</div></div>').join('');

  body.innerHTML =
    '<div class="ed-card">' +
      '<div class="ed-toolbar"><div><div class="ed-kicker">' + escapeHtml(d.kicker || 'CRÔNICA • PARISIEN AU QUOTIDIEN') + '</div><div class="ed-title">' + escapeHtml(d.title || code) + '</div><div class="ed-sub">' + escapeHtml(d.subtitle || '') + '</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="ed-btn primary" onclick="cm_playReadingNeural(0)">🔊 Ler tudo</button><button class="ed-btn" onclick="cm_stopReadingAudio()">⏹</button><button class="ed-btn" onclick="cm_toggleReadPt()">' + (CM_STATE.readingShowPt ? '🙈 PT' : '👁️ PT') + '</button><button class="ed-btn" onclick="cm_loadCurrentExBlock(true)">✨ Nova</button></div></div>' +
      '<div id="readAudioStatus" style="font-size:11.5px;color:var(--accent);font-weight:700">Toque em qualquer trecho para ouvir em francês</div>' +
      '<div class="ed-prose">' + proseSpans + endingSpan + '</div>' +
      (CM_STATE.readingShowPt ? '<div class="ed-pt">' + ptLines + '</div>' : '') +
      '<div class="ed-choice-box"><div style="font-size:13px;font-weight:800">' + escapeHtml(d.choicePrompt || 'Como a cena continua?') + '</div><div class="ed-choice-grid">' +
        '<button class="ed-choice-btn ' + (CM_STATE.readingChoice === 'A' ? 'selected' : '') + '" onclick="cm_pickReadingChoice(\'A\')"><b>A:</b> ' + escapeHtml((d.optionA && d.optionA.label) || 'Opção A') + '</button>' +
        '<button class="ed-choice-btn ' + (CM_STATE.readingChoice === 'B' ? 'selected' : '') + '" onclick="cm_pickReadingChoice(\'B\')"><b>B:</b> ' + escapeHtml((d.optionB && d.optionB.label) || 'Opção B') + '</button>' +
      '</div></div>' +
      '<div class="ed-gate-card"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:13px;font-weight:800">Checagem de compreensão</span><span id="readGateStatus" class="ed-gate-status locked">🔒 0/' + checks.length + '</span></div>' + checksHtml + '</div>' +
    '</div>';
}

function cm_toggleReadPt() { CM_STATE.readingShowPt = !CM_STATE.readingShowPt; const l = currentLesson(), code = l ? l.code : 'L001'; cm_renderReadingBlock(CM_STATE.readingCache[code], code); }
function cm_pickReadingChoice(ch) { CM_STATE.readingChoice = ch; const l = currentLesson(), code = l ? l.code : 'L001'; cm_renderReadingBlock(CM_STATE.readingCache[code], code); }

function cm_answerReadingCheck(qi, oi, ansIdx) {
  const ok = oi === ansIdx;
  cm_playFxTone(ok);
  const card = document.getElementById('rqCard_' + qi);
  if (card) { card.classList.remove('correct', 'wrong'); card.classList.add(ok ? 'correct' : 'wrong'); card.dataset.ok = ok ? '1' : '0'; }
  const btn = document.getElementById('rqBtn_' + qi + '_' + oi);
  if (btn) btn.classList.add(ok ? 'chosen-ok' : 'chosen-err');
  const allCards = document.querySelectorAll('[id^="rqCard_"]');
  let okCount = 0;
  allCards.forEach(c => { if (c.dataset.ok === '1') okCount++; });
  const st = document.getElementById('readGateStatus');
  if (st) {
    const passed = okCount >= Math.ceil(allCards.length * 0.66);
    st.textContent = (passed ? '🔓 ' : '🔒 ') + okCount + '/' + allCards.length;
    st.className = 'ed-gate-status ' + (passed ? 'unlocked' : 'locked');
  }
}

/* ===== BLOCO 7: GRAMÁTICA EDITORIAL (PT-BR, LARGURA TOTAL + ROLAGEM INTERNA) ===== */
function cm_renderGrammarBlock(d, code) {
  const body = document.getElementById('exBody');
  if (!d) { body.innerHTML = '<div class="lb-empty">Sem dados gramaticais.</div>'; return; }
  const xray = d.xray || [], xr = xray[CM_STATE.grammarXrayIdx] || xray[0] || { word: '', label: '', tip: '' };
  const ess = d.essentials || [], subs = d.substitutions || [], syn = d.syntaxMap || [];
  const roleCls = r => ({ fixo: 'xr-fixo', masc: 'xr-masc', fem: 'xr-fem', verb: 'xr-verb', adj: 'xr-adj' }[r] || 'xr-other');

  body.innerHTML =
    '<div class="gr-wrap">' +
      '<div class="ed-card"><div class="ed-toolbar"><div><div class="ed-kicker">' + escapeHtml(d.kicker || ('BLOCO 7 • GRAMÁTICA • ' + code)) + '</div><div class="ed-title">' + escapeHtml(d.title || code) + '</div><div class="ed-sub">' + escapeHtml(d.subtitle || '') + '</div></div><button class="ed-btn" onclick="cm_loadCurrentExBlock(true)">🔄 Atualizar</button></div></div>' +
      '<div class="gr-pillar"><div class="gr-pillar-head"><span>🔬 Raio-X da Frase</span><span>Toque numa palavra</span></div><div class="gr-scroll"><div class="xray-chips">' + xray.map((w, i) => '<button class="xray-chip ' + roleCls(w.role) + '" onclick="cm_selectXray(' + i + ')">' + escapeHtml(w.word) + '</button>').join('') + '</div><div class="xray-tip"><div><b>' + escapeHtml(xr.word) + '</b> <span class="chip">' + escapeHtml(xr.label) + '</span><div style="font-size:12.5px;color:var(--muted);margin-top:4px">' + escapeHtml(xr.tip) + '</div></div><button class="ed-btn" data-say="' + escapeHtml(xr.word) + '" onclick="cm_speakFromBtn(this)">🔊</button></div></div></div>' +
      '<div class="gr-pillar"><div class="gr-pillar-head"><span>⚡ O Essencial da Lição</span><span>' + ess.length + ' regras</span></div><div class="gr-scroll">' + ess.map(e => '<div class="ess-row"><div><div style="font-size:12px;color:var(--muted)">' + escapeHtml(e.pt) + '</div><div style="font-size:14.5px;font-weight:800">' + escapeHtml(e.target) + '</div></div><div style="font-size:12px;color:var(--muted)">' + escapeHtml(e.note) + '</div><button class="ed-btn" data-say="' + escapeHtml(e.target) + '" onclick="cm_speakFromBtn(this)">🔊</button></div>').join('') + '</div></div>' +
      '<div class="gr-pillar"><div class="gr-pillar-head"><span>🧱 Blocos Fixos &amp; Armadilhas</span><span>PT-BR → FR</span></div><div class="gr-scroll"><div class="gr-two-col"><div class="gr-mini-box"><b>🔒 Expressões fixas</b><br>' + (d.fixedChunks || []).map(c => '• ' + escapeHtml(c)).join('<br>') + '</div><div class="gr-mini-box"><b>⚙️ Engrenagens</b><br>' + (d.gears || []).map(g => '• ' + escapeHtml(g)).join('<br>') + '</div></div><div class="gr-trap-box"><b>⚠️ Armadilhas comuns</b><br>' + (d.traps || []).map(t => '• ' + escapeHtml(t)).join('<br>') + '</div></div></div>' +
      '<div class="gr-pillar"><div class="gr-pillar-head"><span>🔄 Substituição &amp; Ordem</span><span>' + subs.length + ' variações</span></div><div class="gr-scroll">' + subs.map(s => '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:var(--surface-2)"><div><div style="font-size:14px;font-weight:700">' + escapeHtml(s.target) + '</div><div style="font-size:12px;color:var(--muted)">' + escapeHtml(s.pt) + '</div></div><button class="ed-btn" data-say="' + escapeHtml(s.target) + '" onclick="cm_speakFromBtn(this)">🔊</button></div>').join('') + (syn.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">' + syn.map(x => '<span class="chip"><b>' + escapeHtml(x.slot) + ':</b> ' + escapeHtml(x.text) + '</span>').join('') + '</div>' : '') + '</div></div>' +
      '<div class="gr-radar"><div><div style="font-size:10.5px;font-weight:800;color:var(--amber)">RADAR DE 15 SEGUNDOS</div><div style="font-size:13px;font-weight:700">' + escapeHtml(d.radar15s || d.audioRadar || '') + '</div></div><button class="ed-btn primary" onclick="cm_selectExBlock(8)">🎮 Desafio</button></div>' +
    '</div>';
}

function cm_selectXray(i) {
  CM_STATE.grammarXrayIdx = i;
  const l = currentLesson(), code = l ? l.code : 'L001', d = CM_STATE.grammarCache[code];
  cm_renderGrammarBlock(d, code);
  if (d && d.xray && d.xray[i]) cm_speakQuick(d.xray[i].word, 0.9);
}

/* ===== CARD 5: SRS GERAL ACUMULADO ===== */
function cm_updateGlobalSrsBadge() {
  const sub = document.getElementById('srsGlobalBannerSub');
  if (!sub || !STATE.lessons.length) return;
  let due = 0;
  STATE.lessons.forEach(l => l.phrases.forEach(p => { if (isPhraseSrsDue(p)) due++; }));
  sub.textContent = due > 0 ? (due + ' pendente(s)') : 'Em dia';
}

function cm_openSrsGlobalView() {
  stopAudio(); pauseLadoBAudio(); clearCinemaPlayer(); startSessionRec(false);
  hideAllViews();
  document.getElementById('viewSrsGlobal').classList.add('active');
  cm_renderSrsGlobal();
}

function cm_cycleSrsGlobalFilter() {
  CM_STATE.srsGlobalFilter = CM_STATE.srsGlobalFilter === 'due' ? 'weak' : (CM_STATE.srsGlobalFilter === 'weak' ? 'all' : 'due');
  const map = { due: '🔥 Vencidas', weak: '⚠️ Notas 1–3', all: '📚 Todas' };
  document.getElementById('btnSrsGMode').textContent = map[CM_STATE.srsGlobalFilter];
  cm_renderSrsGlobal();
}

function cm_renderSrsGlobal() {
  const body = document.getElementById('srsGlobalBody');
  const cards = [];
  STATE.lessons.forEach((l, lIdx) => {
    l.phrases.forEach((p, pIdx) => {
      const isDue = isPhraseSrsDue(p);
      const isWeak = p.srs >= 1 && p.srs <= 3;
      if (CM_STATE.srsGlobalFilter === 'due' && !isDue) return;
      if (CM_STATE.srsGlobalFilter === 'weak' && !isWeak) return;
      cards.push({ lIdx, pIdx, code: l.code, p });
    });
  });
  if (!cards.length) { body.innerHTML = '<div class="lb-empty">🎉 Nenhuma revisão neste filtro!</div>'; return; }
  body.innerHTML = '<div class="chip">' + cards.length + ' frase(s) na fila</div>' + cards.slice(0, 80).map(c => '<div class="srsg-card"><div style="display:flex;justify-content:space-between;align-items:center"><span class="lb-code">' + escapeHtml(c.code) + ' #' + (c.pIdx + 1) + '</span><span class="chip">' + escapeHtml(SRS_LABELS[c.p.srs] || 'Novo') + (c.p.srsNextDate ? ' • ' + c.p.srsNextDate : '') + '</span></div><div style="font-size:15px;font-weight:700">' + escapeHtml(getTargetText(c.p)) + '</div><div style="font-size:12.5px;color:var(--muted)">' + escapeHtml(c.p.pt) + '</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="ed-btn" data-say="' + escapeHtml(getTargetText(c.p)) + '" onclick="cm_speakFromBtn(this)">🔊 Ouvir</button><button class="ed-btn primary" onclick="cm_jumpToSrsCard(' + c.lIdx + ',' + c.pIdx + ')">↗ Abrir na Saturação</button></div></div>').join('');
}

function cm_jumpToSrsCard(lIdx, pIdx) {
  cm_returnHome();
  selectLesson(lIdx);
  STATE.phraseIdx = pIdx;
  renderAll();
}

/* ===== CARD 6: BOLETIM GERAL PADRONIZADO (JORNADA MACRO + RAIO-X) ===== */
function cm_openBoletimView() {
  stopAudio(); pauseLadoBAudio(); clearCinemaPlayer(); startSessionRec(false);
  hideAllViews();
  document.getElementById('viewBoletim').classList.add('active');
  if (!CM_STATE.boletimData) cm_loadBoletimData(false);
  else cm_renderBoletim();
}

function cm_setBoletimTab(tab) {
  CM_STATE.boletimTab = tab;
  document.getElementById('bolTabMacro').classList.toggle('active', tab === 'macro');
  document.getElementById('bolTabLesson').classList.toggle('active', tab === 'lesson');
  cm_renderBoletim();
}

function cm_loadBoletimData(forceToast) {
  const body = document.getElementById('bolBody');
  if (!CM_STATE.boletimData) body.innerHTML = '<div class="lb-empty">📊 Lendo 1_Dashboard_Telemetria...</div>';
  const l = currentLesson();
  google.script.run
    .withSuccessHandler(res => {
      CM_STATE.boletimData = res;
      cm_renderBoletim();
      if (forceToast) showToast('Boletim atualizado!');
    })
    .withFailureHandler(err => { body.innerHTML = '<div class="lb-empty">⚠️ Erro no Boletim: ' + escapeHtml(err.message) + '</div>'; })
    .am_getBoletimData(l ? l.code : 'L001');
}

function cm_renderBoletim() {
  const body = document.getElementById('bolBody'), d = CM_STATE.boletimData;
  if (!d || !d.macro) return;
  const m = d.macro, lf = d.lessonFocus || {}, srs = d.srsDist || { mastered: 0, learning: 0, alert: 0, dueToday: 0, total: 0 };
  const fmtPt = (n, dec) => Number(n || 0).toFixed(dec).replace('.', ',');

  if (CM_STATE.boletimTab === 'lesson') {
    const code = lf.code || 'L001';
    const avgNum = parseFloat(String(lf.avgDomain || '0').replace(',', '.')) || 0;
    const avgColor = avgNum >= 4 ? 'var(--green)' : 'var(--red)';
    const audPct = Number(lf.audioMasteryPct || 0);
    body.innerHTML =
      '<div class="bol-card" style="padding:18px;gap:14px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
          '<div>' +
            '<div style="font-size:11px;font-weight:800;color:var(--accent);letter-spacing:.4px">RAIO-X DA LIÇÃO EM FOCO</div>' +
            '<div style="font-size:22px;font-weight:900;margin-top:2px">' + escapeHtml(code) + '</div>' +
          '</div>' +
          '<button class="ed-btn primary" style="padding:9px 16px;font-size:13px" onclick="cm_jumpLessonByCode(\'' + escapeHtml(code) + '\')">Estudar ' + escapeHtml(code) + '</button>' +
        '</div>' +
        '<div class="kpi-grid-2">' +
          '<div class="kpi-box" style="padding:14px">' +
            '<span style="font-size:12px;color:var(--muted)">Média de Domínio (1–5)</span>' +
            '<div class="kpi-val" style="color:' + avgColor + ';font-size:26px;margin:4px 0">' + escapeHtml(lf.avgDomain || '0,00') + '</div>' +
            '<span style="font-size:11.5px;color:var(--muted)">Alvo ≥ 4,00</span>' +
          '</div>' +
          '<div class="kpi-box" style="padding:14px">' +
            '<span style="font-size:12px;color:var(--muted)">% Domínio Auditivo</span>' +
            '<div class="kpi-val" style="color:var(--green);font-size:26px;margin:4px 0">' + fmtPt(audPct, 1) + '%</div>' +
            '<span style="font-size:11.5px;color:var(--muted)">Meta ≥ 90%</span>' +
          '</div>' +
          '<div class="kpi-box" style="padding:14px">' +
            '<span style="font-size:12px;color:var(--muted)">Tokens vs. Types</span>' +
            '<div class="kpi-val" style="font-size:26px;margin:4px 0">' + (lf.tokens || 0) + ' / ' + (lf.types || 0) + '</div>' +
            '<span style="font-size:11.5px;color:var(--muted)">Palavras corridas / únicas</span>' +
          '</div>' +
          '<div class="kpi-box" style="padding:14px">' +
            '<span style="font-size:12px;color:var(--muted)">Revisões Pendentes (SRS)</span>' +
            '<div class="kpi-val" style="font-size:26px;margin:4px 0">' + (lf.srsPending || 0) + '</div>' +
            '<span style="font-size:11.5px;color:var(--muted)">Fila global atual</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    return;
  }

  const gStr = String(m.globalIndexPct || '0,0%');
  const gNum = Math.min(100, Math.max(0, parseFloat(gStr.replace('%', '').replace(',', '.')) || 0));
  const hPct = Math.min(100, (Number(m.hoursAccum || 0) / Math.max(1, Number(m.hoursTarget || 120))) * 100);
  const fPct = Math.min(100, (Number(m.famAccum || 0) / Math.max(1, Number(m.famTarget || 2500))) * 100);
  const aPct = Math.min(100, Number(m.assimilPct || 0));
  const sPct = Math.min(100, Number(m.avgScorePct || 0));

  const blocks = d.blocks || [];
  const inProgTotal = blocks.reduce((acc, b) => acc + Number(b.inProgress || 0), 0);
  const pendTotal = Math.max(0, Number(m.lessonsTarget || 100) - Number(m.lessonsDone || 0) - inProgTotal);
  const selBlk = blocks[CM_STATE.boletimSelectedBlock - 1] || blocks[0];
  const blkRange = id => {
    const start = (id - 1) * 20 + 1;
    const end = id * 20;
    return 'L' + String(start).padStart(3, '0') + ' – L' + String(end).padStart(3, '0');
  };

  const totSrs = Math.max(1, Number(srs.total || 0));
  const srsMastPct = Math.round((Number(srs.mastered || 0) / totSrs) * 100);
  const srsLearnPct = Math.round((Number(srs.learning || 0) / totSrs) * 100);
  const srsAlertPct = Math.max(0, 100 - srsMastPct - srsLearnPct);
  const srsStatusPill = Number(srs.dueToday || 0) === 0
    ? '<span class="chip done-tag">Em dia ✓</span>'
    : '<span class="chip" style="border-color:var(--amber);color:var(--amber);background:var(--amber-soft)">' + srs.dueToday + ' vencida(s) hoje</span>';

  body.innerHTML =
    '<div class="bol-card" style="gap:10px">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">' +
        '<div>' +
          '<div style="font-size:10.5px;font-weight:800;color:var(--accent);letter-spacing:.4px">MACRO-TELEMETRIA CEFR</div>' +
          '<div style="font-size:15.5px;font-weight:900;margin-top:2px">ÍNDICE GLOBAL DE TRAVESSIA A0 → B1</div>' +
        '</div>' +
        '<div style="font-size:24px;font-weight:900;color:var(--accent);font-variant-numeric:tabular-nums">' + escapeHtml(gStr) + '</div>' +
      '</div>' +
      '<div class="kpi-bar" style="height:8px"><div class="kpi-fill" style="width:' + gNum + '%;background:var(--accent)"></div></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--muted)">' +
        '<span>• A0</span><span>A1</span><span>A2</span><span style="color:var(--green)">B1 (100%)</span>' +
      '</div>' +
    '</div>' +

    '<div class="kpi-grid-3">' +
      '<div class="kpi-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px"><span style="font-size:11px;color:var(--muted)">⏱️ Horas de Exposição</span><span class="chip">' + fmtPt(hPct, 1) + '%</span></div>' +
        '<div class="kpi-val" style="font-size:20px;margin:4px 0">' + fmtPt(m.hoursAccum, 1) + ' h <small style="font-size:12px;color:var(--muted);font-weight:700">/ ' + m.hoursTarget + ' h</small></div>' +
        '<div class="kpi-bar"><div class="kpi-fill" style="width:' + hPct + '%;background:var(--accent)"></div></div>' +
      '</div>' +
      '<div class="kpi-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px"><span style="font-size:11px;color:var(--muted)">📚 Famílias Ativas</span><span class="chip">' + fmtPt(fPct, 1) + '%</span></div>' +
        '<div class="kpi-val" style="font-size:20px;margin:4px 0">' + m.famAccum + ' <small style="font-size:12px;color:var(--muted);font-weight:700">/ ' + m.famTarget + '</small></div>' +
        '<div class="kpi-bar"><div class="kpi-fill" style="width:' + fPct + '%;background:var(--orange)"></div></div>' +
      '</div>' +
      '<div class="kpi-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px"><span style="font-size:11px;color:var(--muted)">✅ Lições Concluídas</span><span class="chip">≥ 90%</span></div>' +
        '<div class="kpi-val" style="font-size:20px;margin:4px 0">' + m.lessonsDone + ' <small style="font-size:12px;color:var(--muted);font-weight:700">de ' + m.lessonsTarget + '</small></div>' +
        '<span style="font-size:10.5px;color:var(--muted)">' + inProgTotal + ' em andamento • ' + pendTotal + ' pendentes</span>' +
      '</div>' +
    '</div>' +

    '<div class="kpi-grid-3">' +
      '<div class="kpi-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px"><span style="font-size:11px;color:var(--muted)">🎯 Progresso Assimil</span><span class="chip">100 lições</span></div>' +
        '<div class="kpi-val" style="color:var(--accent);font-size:20px;margin:4px 0">' + fmtPt(aPct, 1) + '%</div>' +
        '<div class="kpi-bar"><div class="kpi-fill" style="width:' + aPct + '%;background:var(--accent)"></div></div>' +
        '<span style="font-size:10.5px;color:var(--muted)">' + m.lessonsDone + ' de ' + m.lessonsTarget + ' lições fechadas</span>' +
      '</div>' +
      '<div class="kpi-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px"><span style="font-size:11px;color:var(--muted)">🏆 Aproveitamento</span><span class="chip done-tag">Meta ≥ 85%</span></div>' +
        '<div class="kpi-val" style="color:var(--green);font-size:20px;margin:4px 0">' + fmtPt(sPct, 1) + '%</div>' +
        '<div class="kpi-bar"><div class="kpi-fill" style="width:' + sPct + '%;background:var(--green)"></div><div class="kpi-meta-mark"></div></div>' +
        '<span style="font-size:10.5px;color:var(--muted)">Áudio + Exercícios</span>' +
      '</div>' +
      '<div class="kpi-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px"><span style="font-size:11px;color:var(--muted)">📅 Dias de Exposição</span><span class="chip">Efetivos</span></div>' +
        '<div class="kpi-val" style="color:var(--sky);font-size:20px;margin:4px 0">' + escapeHtml(m.studyDaysLabel || ((m.studyDays || 0) + ' dias')) + '</div>' +
        '<span style="font-size:10.5px;color:var(--muted)">' + (m.studyDays || 0) + ' dias efetivos acumulados</span>' +
      '</div>' +
    '</div>' +

    '<div class="bol-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<b style="font-size:13.5px">📊 Avanço por Bloco (L001 a L100)</b>' +
        '<div style="font-size:11px;color:var(--muted);display:flex;gap:10px;align-items:center">' +
          '<span><b style="color:var(--sky)">●</b> Concluídas</span>' +
          '<span><b style="color:var(--orange)">●</b> Em Andamento</span>' +
          '<span><b style="color:var(--green)">●</b> Pendentes</span>' +
        '</div>' +
      '</div>' +
      '<div class="blk-chart">' + blocks.map(b => {
        const tot = Math.max(1, Number(b.done || 0) + Number(b.inProgress || 0) + Number(b.pending || 0));
        return '<div class="blk-col ' + (b.id === CM_STATE.boletimSelectedBlock ? 'selected' : '') + '" onclick="CM_STATE.boletimSelectedBlock=' + b.id + ';cm_renderBoletim()">' +
          '<span style="font-size:11px;font-weight:800">' + escapeHtml(b.pct) + '</span>' +
          '<div class="blk-stack" style="background:rgba(16,185,129,0.28)">' +
            '<div style="height:' + Math.round((b.pending / tot) * 100) + '%;background:rgba(16,185,129,0.28)"></div>' +
            '<div style="height:' + Math.round((b.inProgress / tot) * 100) + '%;background:var(--orange)"></div>' +
            '<div style="height:' + Math.round((b.done / tot) * 100) + '%;background:var(--sky)"></div>' +
          '</div>' +
          '<span style="font-size:11.5px;font-weight:800">' + escapeHtml(b.name) + '</span>' +
          '<span style="font-size:10px;color:var(--muted)">' + blkRange(b.id) + '</span>' +
        '</div>';
      }).join('') + '</div>' +
      (selBlk ? (
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;border-radius:10px;background:var(--surface-2);font-size:12px">' +
          '<b>' + escapeHtml(selBlk.name) + ' (' + blkRange(selBlk.id) + ') • ' + escapeHtml(selBlk.pct) + '</b>' +
          '<div style="display:flex;gap:12px;color:var(--muted)">' +
            '<span><b style="color:var(--sky)">●</b> ' + selBlk.done + ' Concluída(s)</span>' +
            '<span><b style="color:var(--orange)">●</b> ' + selBlk.inProgress + ' Em andamento</span>' +
            '<span><b style="color:var(--green)">●</b> ' + selBlk.pending + ' Pendentes</span>' +
          '</div>' +
        '</div>'
      ) : '') +
    '</div>' +

    '<div class="bol-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '<b style="font-size:13.5px">🗺️ Mapa das 100 Lições (L001–L100)</b>' +
        '<span style="font-size:11px;color:var(--muted)">Role o mapa • Toque p/ Raio-X</span>' +
      '</div>' +
      '<div class="map100-scroll"><div class="map100-grid">' + (d.lessonsMap100 || []).map(x => '<button class="m100-cell ' + x.status + '" onclick="cm_jumpLessonByCode(\'' + x.code + '\')">' + x.num + '</button>').join('') + '</div></div>' +
    '</div>' +

    '<div class="bol-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<div style="display:flex;align-items:center;gap:8px"><b style="font-size:13.5px">🧠 Termômetro da Memória (SRS Global)</b>' + srsStatusPill + '</div>' +
        '<button class="ed-btn" onclick="cm_openSrsGlobalView()">Abrir SRS Geral →</button>' +
      '</div>' +
      '<div class="srs-thermo">' +
        '<div style="width:' + srsMastPct + '%;background:var(--green)"></div>' +
        '<div style="width:' + srsLearnPct + '%;background:var(--orange)"></div>' +
        '<div style="width:' + srsAlertPct + '%;background:var(--red)"></div>' +
      '</div>' +
      '<div style="font-size:11.5px;color:var(--muted);display:flex;gap:12px;flex-wrap:wrap">' +
        '<span><b style="color:var(--green)">●</b> Dominadas: <b>' + srsMastPct + '%</b></span>' +
        '<span><b style="color:var(--orange)">●</b> Em Fixação: <b>' + srsLearnPct + '%</b></span>' +
        '<span><b style="color:var(--red)">●</b> Alerta: <b>' + srsAlertPct + '%</b></span>' +
      '</div>' +
    '</div>';
}

function cm_jumpLessonByCode(code) {
  const idx = STATE.lessons.findIndex(l => l.code === code);
  if (idx === -1) { showToast('Lição ' + code + ' ainda não está na Aba 5.'); return; }
  cm_returnHome();
  selectLesson(idx);
}
// === FIM DO ARQUIVO cockpit_modulos.js (FRANCÊS V4) ===
