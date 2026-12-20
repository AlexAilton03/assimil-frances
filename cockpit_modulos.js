/* ============================================================================
 * COCKPIT MODULOS JS — ASSIMIL FRANCÊS (V2 INTERATIVA)
 * Conecta 6 Cards, Tutor IA (Gemini + Trava), Exercícios (Blocos 1–5 c/
 * Pareamento, Cloze Inline & Montar Frase + Bloco 6 Leitura + Bloco 7 Gramática),
 * SRS Geral e Boletim Geral (6 KPIs + Gráfico) preservando 100% do index.html.
 * ============================================================================ */

const CM_STATE = {
  lastTutorPrompt: '',
  exMode: 'geral',
  exBlock: 1,
  exDataCache: {},
  matchState: {},
  builderState: {},
  readingCache: {},
  readingSpot: true,
  readingShowPt: true,
  readingChoice: 'A',
  readingClozeOpen: false,
  grammarCache: {},
  grammarXrayIdx: 0,
  grammarSubIdx: 0,
  srsGlobalFilter: 'due',
  boletimData: null,
  boletimTab: 'macro',
  boletimSelectedBlock: 1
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
        '<div class="tutor-sub">Blocos 1–7</div>' +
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
      '<!-- VIEW EXERCÍCIOS (BLOCOS 1–7) -->' +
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

/* ===== UTILITÁRIOS DE SOM E FALA ===== */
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

function cm_stopReadingAudio() {
  CM_READ_AUDIO.token++;
  CM_READ_AUDIO.playing = false;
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

/* ===== CARD 4: EXERCÍCIOS (BLOCOS 1–7 COM TRAVA GAMIFICADA) ===== */
function cm_isExBlockUnlocked(b) {
  if (b === 1 || b === 7) return true;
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
  CM_STATE.exBlock = 1;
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
  } else {
    if (!forceRefresh && CM_STATE.grammarCache[code]) {
      cm_renderGrammarBlock(CM_STATE.grammarCache[code], code);
      return;
    }
    body.innerHTML = '<div class="lb-empty">📘 Preparando Gramática Editorial em português da lição ' + escapeHtml(code) + '...</div>';
    google.script.run
      .withSuccessHandler(res => {
        CM_STATE.grammarCache[code] = res.data;
        CM_STATE.grammarXrayIdx = 0;
        CM_STATE.grammarSubIdx = 0;
        cm_renderGrammarBlock(res.data, code);
      })
      .withFailureHandler(err => {
        body.innerHTML = '<div class="lb-empty">⚠️ Erro no Bloco 7: ' + escapeHtml(err.message) + '</div>';
      })
      .am_getGrammarBlock(code, Boolean(forceRefresh));
  }
}

/* ===== PAREAMENTO INTERATIVO (CRUZAR COLUNAS) ===== */
function cm_getMatchDeck(blk, code, forceShuffle) {
  const key = code + '|' + CM_STATE.exMode + '|' + blk.id;
  if (!forceShuffle && CM_STATE.matchState[key]) return CM_STATE.matchState[key];

  const pool = (blk.items || []).filter(x => x.prompt && x.answerKey).slice(0, 4);
  const pairs = pool.map((it, idx) => ({
    id: idx,
    left: it.prompt.length > 42 ? (it.prompt.slice(0, 39) + '...') : it.prompt,
    right: String(it.answerKey).split('|')[0].trim(),
    itemNum: it.num
  }));

  const rightOrder = pairs.map((_, i) => i);
  const seed = forceShuffle ? Date.now() : (blk.id + code.charCodeAt(code.length - 1));
  const shift = seed % Math.max(1, rightOrder.length);
  for (let s = 0; s < shift; s++) rightOrder.push(rightOrder.shift());
  if (rightOrder.length > 1 && rightOrder[0] === 0) {
    rightOrder.push(rightOrder.shift());
  }

  const state = {
    pairs: pairs,
    rightOrder: rightOrder,
    selectedLeft: null,
    matched: {},
    errPair: null,
    done: pairs.length > 0 && pairs.every(p => {
      const found = (blk.items || []).find(x => x.num === p.itemNum);
      return found && found.status === 'correct';
    })
  };
  CM_STATE.matchState[key] = state;
  return state;
}

function cm_resetMatchDeck() {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const data = CM_STATE.exDataCache[code + '|' + CM_STATE.exMode];
  if (!data) return;
  const blk = data.blocks[CM_STATE.exBlock - 1];
  cm_getMatchDeck(blk, code, true);
  cm_renderExBlocks1to5(data);
}

function cm_clickMatch(side, idx) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const data = CM_STATE.exDataCache[code + '|' + CM_STATE.exMode];
  if (!data) return;
  const blk = data.blocks[CM_STATE.exBlock - 1];
  const st = cm_getMatchDeck(blk, code, false);
  st.errPair = null;

  if (side === 'left') {
    if (st.matched[idx]) return;
    st.selectedLeft = (st.selectedLeft === idx) ? null : idx;
    cm_renderExBlocks1to5(data);
    return;
  }

  if (st.selectedLeft === null) {
    showToast('Toque primeiro em um item da coluna da esquerda.');
    return;
  }

  const leftIdx = st.selectedLeft;
  if (leftIdx === idx) {
    st.matched[leftIdx] = true;
    st.selectedLeft = null;
    cm_playFxTone(true);

    const targetItem = (blk.items || []).find(x => x.num === st.pairs[leftIdx].itemNum);
    if (targetItem) {
      targetItem.savedAnswer = st.pairs[leftIdx].right;
      targetItem.status = 'correct';
      google.script.run
        .withFailureHandler(err => showToast('Erro ao salvar: ' + err.message))
        .am_saveExerciseAnswer(code, targetItem.num, targetItem.savedAnswer, CM_STATE.exMode);
    }

    if (Object.keys(st.matched).length === st.pairs.length) {
      st.done = true;
      blk.answered = blk.items.filter(x => x.status !== 'pending').length;
      blk.correct = blk.items.filter(x => x.status === 'correct').length;
      blk.pct = blk.total ? Math.round((blk.correct / blk.total) * 100) : 0;
      blk.passed = blk.pct >= 85;
      cm_renderExStrip();
      showToast('🎯 Pareamento concluído!');
    }
  } else {
    st.errPair = { left: leftIdx, right: idx };
    st.selectedLeft = null;
    cm_playFxTone(false);
  }
  cm_renderExBlocks1to5(data);
}

/* ===== MONTAR FRASE POR FICHAS (CHIPS) ===== */
function cm_getBuilderState(item, code) {
  const key = code + '|' + CM_STATE.exMode + '|' + item.num;
  if (CM_STATE.builderState[key]) return CM_STATE.builderState[key];

  const target = String(item.answerKey || '').split('|')[0].trim();
  const tokens = target.split(/\s+/).filter(Boolean);
  const shuffled = tokens.map((t, i) => ({ id: i, text: t }));
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = (i * 7 + item.num) % (i + 1);
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  const st = {
    tokens: tokens,
    pool: shuffled,
    picked: [],
    checked: item.status !== 'pending',
    ok: item.status === 'correct'
  };
  CM_STATE.builderState[key] = st;
  return st;
}

function cm_builderPick(itemNum, tokenId) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const data = CM_STATE.exDataCache[code + '|' + CM_STATE.exMode];
  if (!data) return;
  const blk = data.blocks[CM_STATE.exBlock - 1];
  const item = blk && blk.items.find(x => x.num === itemNum);
  if (!item) return;

  const st = cm_getBuilderState(item, code);
  if (st.checked && st.ok) return;
  if (st.picked.indexOf(tokenId) !== -1) return;

  st.picked.push(tokenId);
  st.checked = false;
  cm_renderExBlocks1to5(data);
}

function cm_builderRemove(itemNum, pos) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const data = CM_STATE.exDataCache[code + '|' + CM_STATE.exMode];
  if (!data) return;
  const blk = data.blocks[CM_STATE.exBlock - 1];
  const item = blk && blk.items.find(x => x.num === itemNum);
  if (!item) return;

  const st = cm_getBuilderState(item, code);
  st.picked.splice(pos, 1);
  st.checked = false;
  cm_renderExBlocks1to5(data);
}

function cm_builderCheck(itemNum) {
  const l = currentLesson(), code = l ? l.code : 'L001';
  const data = CM_STATE.exDataCache[code + '|' + CM_STATE.exMode];
  if (!data) return;
  const blk = data.blocks[CM_STATE.exBlock - 1];
  const item = blk && blk.items.find(x => x.num === itemNum);
  if (!item) return;

  const st = cm_getBuilderState(item, code);
  const built = st.picked.map(id => {
    const found = st.pool.find(p => p.id === id);
    return found ? found.text : '';
  }).join(' ').trim();

  const clean = s => String(s || '').trim().replace(/[.!?,]+$/, '').toLowerCase();
  const keys = String(item.answerKey || '').split('|').map(clean).filter(Boolean);
  const ok = keys.indexOf(clean(built)) !== -1;

  st.checked = true;
  st.ok = ok;
  item.savedAnswer = built || item.answerKey;
  item.status = ok ? 'correct' : 'wrong';

  blk.answered = blk.items.filter(x => x.status !== 'pending').length;
  blk.correct = blk.items.filter(x => x.status === 'correct').length;
  blk.pct = blk.total ? Math.round((blk.correct / blk.total) * 100) : 0;
  blk.passed = blk.pct >= 85;

  cm_playFxTone(ok);
  cm_renderExStrip();
  cm_renderExBlocks1to5(data);

  google.script.run
    .withFailureHandler(err => showToast('Erro ao salvar resposta: ' + err.message))
    .am_saveExerciseAnswer(code, itemNum, built, CM_STATE.exMode);
}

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

  const matchDeck = cm_getMatchDeck(blk, data.lessonCode, false);
  const matchHtml = matchDeck.pairs.length >= 3 ? (
    '<div class="cm-match-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<div><span class="ed-kicker">🧩 PAREAMENTO INTERATIVO</span><div style="font-size:13.5px;font-weight:800">Cruze o enunciado da esquerda com a resposta correta</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center"><span class="chip">' + (matchDeck.done ? '✅ Completo' : (Object.keys(matchDeck.matched).length + '/' + matchDeck.pairs.length + ' pares')) + '</span><button class="ed-btn" onclick="cm_resetMatchDeck()">🔀</button></div>' +
      '</div>' +
      '<div class="cm-match-grid">' +
        '<div class="cm-match-col">' +
          matchDeck.pairs.map((p, i) => {
            const cls = matchDeck.matched[i] ? 'matched' : (matchDeck.selectedLeft === i ? 'selected' : (matchDeck.errPair && matchDeck.errPair.left === i ? 'err' : ''));
            return '<button class="cm-match-btn ' + cls + '" onclick="cm_clickMatch(\'left\',' + i + ')">' + escapeHtml(p.left) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="cm-match-col">' +
          matchDeck.rightOrder.map(pairIdx => {
            const p = matchDeck.pairs[pairIdx];
            const cls = matchDeck.matched[pairIdx] ? 'matched' : (matchDeck.errPair && matchDeck.errPair.right === pairIdx ? 'err' : '');
            return '<button class="cm-match-btn ' + cls + '" onclick="cm_clickMatch(\'right\',' + pairIdx + ')">' + escapeHtml(p.right) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>'
  ) : '';

  const itemsHtml = blk.items.map((it, idx) => {
    const stCls = it.status === 'correct' ? ' correct' : (it.status === 'wrong' ? ' wrong' : '');
    const ansWords = String(it.answerKey || '').split('|')[0].trim().split(/\s+/).filter(Boolean);
    const isBuilder = (idx % 4 === 2) && ansWords.length >= 3 && ansWords.length <= 7;
    const isClozeInline = !isBuilder && (idx % 2 === 1) && (it.options && it.options.length >= 2);

    let interactionHtml = '';
    if (isBuilder) {
      const bst = cm_getBuilderState(it, data.lessonCode);
      const pickedHtml = bst.picked.map((id, pos) => {
        const tok = bst.pool.find(p => p.id === id);
        return '<button class="ed-btn primary" onclick="cm_builderRemove(' + it.num + ',' + pos + ')">' + escapeHtml(tok ? tok.text : '') + ' ✕</button>';
      }).join('');
      const poolHtml = bst.pool.map(tok => {
        const used = bst.picked.indexOf(tok.id) !== -1;
        return '<button class="ed-btn" ' + (used ? 'disabled style="opacity:.4"' : '') + ' onclick="cm_builderPick(' + it.num + ',' + tok.id + ')">' + escapeHtml(tok.text) + '</button>';
      }).join('');
      interactionHtml =
        '<div class="cm-cloze-inline" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">' +
          '<span class="ed-kicker">MONTAR</span>' +
          (pickedHtml || '<span style="color:var(--muted);font-size:12px">Toque nas fichas abaixo na ordem correta...</span>') +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px">' + poolHtml + '</div>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<button class="ed-btn primary" onclick="cm_builderCheck(' + it.num + ')">✓ Conferir frase</button>' +
          (bst.checked ? '<span class="chip ' + (bst.ok ? 'done-tag' : '') + '">' + (bst.ok ? '✅ Correto' : '❌ Tente de novo') + '</span>' : '') +
        '</div>';
    } else {
      interactionHtml = '<div class="ex-opts">' + (it.options || []).map((opt, oIdx) => {
        const isChosen = it.savedAnswer && it.savedAnswer.toLowerCase() === opt.toLowerCase();
        let oCls = 'ex-opt-btn';
        if (isChosen) oCls += (it.status === 'correct' ? ' chosen-ok' : ' chosen-err');
        return '<button class="' + oCls + '" onclick="cm_answerExItem(' + it.num + ',' + oIdx + ')">' + escapeHtml(opt) + '</button>';
      }).join('') + '</div>';
    }

    const slotCls = it.status === 'correct' ? 'ok' : (it.status === 'wrong' ? 'err' : '');
    const slotText = it.savedAnswer ? it.savedAnswer : '_____';
    const promptHtml = isClozeInline
      ? '<div class="cm-cloze-inline"><span class="ed-kicker" style="margin-right:6px">CLOZE</span>' +
          escapeHtml(it.prompt).replace(/_{2,}|\[\s*\]/g, '<span class="cm-cloze-slot ' + slotCls + '">' + escapeHtml(slotText) + '</span>') +
          (it.prompt.indexOf('_') === -1 && it.prompt.indexOf('[') === -1
            ? ' → <span class="cm-cloze-slot ' + slotCls + '">' + escapeHtml(slotText) + '</span>'
            : '') +
        '</div>'
      : '<div class="ex-q-prompt">' + escapeHtml(it.prompt) + '</div>';

    const expHtml = it.status !== 'pending'
      ? '<div class="ex-exp"><b>' + (it.status === 'correct' ? '✅ Correto!' : '❌ Gabarito: ' + escapeHtml(it.answerKey)) + '</b>' + (it.explanation ? ' — ' + escapeHtml(it.explanation) : '') + '</div>'
      : '';

    return '<div class="ex-q-card' + stCls + '"><div class="ex-q-head"><span>#' + escapeHtml(it.numStr) + ' • ' + escapeHtml(it.label) + '</span><span>' + (it.status === 'correct' ? '✅' : it.status === 'wrong' ? '❌' : '⏳') + '</span></div>' + promptHtml + interactionHtml + expHtml + '</div>';
  }).join('');

  body.innerHTML =
    '<div class="ex-summary-bar">' +
      '<div><div style="font-size:15px;font-weight:800">' + escapeHtml(blk.title) + '</div>' +
      '<div style="font-size:12px;color:var(--muted)">Sincronizado com a Coluna AH • ' + blk.answered + '/' + blk.total + ' respondidas</div></div>' +
      '<div style="display:flex;gap:6px;align-items:center">' + metaBadge +
      '<button class="ed-btn" onclick="cm_loadCurrentExBlock(true)">🔄</button></div>' +
    '</div>' +
    matchHtml +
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
      '<div class="gr-radar"><div><div style="font-size:10.5px;font-weight:800;color:var(--amber)">RADAR DE 15 SEGUNDOS</div><div style="font-size:13px;font-weight:700">' + escapeHtml(d.radar15s || d.audioRadar || '') + '</div></div><button class="ed-btn primary" onclick="cm_selectExBlock(1)">🎯 Praticar</button></div>' +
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

/* ===== CARD 6: BOLETIM GERAL (6 KPIs + GRÁFICO + MAPA 100) ===== */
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

  if (CM_STATE.boletimTab === 'lesson') {
    body.innerHTML =
      '<div class="kpi-grid-2"><div class="kpi-box"><span style="font-size:11px;color:var(--muted)">DOMÍNIO AUDITIVO</span><div class="kpi-val" style="color:var(--green)">' + (lf.audioMasteryPct || 0) + '%</div></div><div class="kpi-box"><span style="font-size:11px;color:var(--muted)">REVISÕES SRS</span><div class="kpi-val" style="color:var(--amber)">' + (lf.srsPending || 0) + '</div></div></div>' +
      '<div class="bol-card"><div style="font-size:14px;font-weight:800">Lição em foco: ' + escapeHtml(lf.code || 'L001') + '</div><div style="font-size:13px;color:var(--muted)">Média de domínio: <b>' + escapeHtml(lf.avgDomain || '0,00') + '</b> • Palavras: <b>' + (lf.tokens || 0) + '</b> • Únicas: <b>' + (lf.types || 0) + '</b></div></div>';
    return;
  }

  const hPct = Math.min(100, Math.round((m.hoursAccum / Math.max(1, m.hoursTarget)) * 100));
  const fPct = Math.min(100, Math.round((m.famAccum / Math.max(1, m.famTarget)) * 100));
  const aPct = Math.min(100, Math.round((m.lessonsDone / Math.max(1, m.lessonsTarget)) * 100));
  const sPct = Math.min(100, Math.round(m.avgScorePct || 0));
  const totSrs = Math.max(1, srs.total);
  const selBlk = (d.blocks || [])[CM_STATE.boletimSelectedBlock - 1] || (d.blocks || [])[0];

  body.innerHTML =
    '<div class="kpi-grid-3">' +
      '<div class="kpi-box"><span style="font-size:10.5px;color:var(--muted)">HORAS ATIVAS</span><div class="kpi-val" style="color:var(--accent)">' + m.hoursAccum + 'h</div><div class="kpi-bar"><div class="kpi-fill" style="width:' + hPct + '%"></div><div class="kpi-meta-mark"></div></div><span style="font-size:10px;color:var(--muted)">Meta ' + m.hoursTarget + 'h</span></div>' +
      '<div class="kpi-box"><span style="font-size:10.5px;color:var(--muted)">FAMÍLIAS</span><div class="kpi-val" style="color:var(--sky)">' + m.famAccum + '</div><div class="kpi-bar"><div class="kpi-fill" style="width:' + fPct + '%;background:var(--sky)"></div><div class="kpi-meta-mark"></div></div><span style="font-size:10px;color:var(--muted)">Meta ' + m.famTarget + '</span></div>' +
      '<div class="kpi-box"><span style="font-size:10.5px;color:var(--muted)">ASSIMIL</span><div class="kpi-val" style="color:var(--green)">' + m.lessonsDone + '/100</div><div class="kpi-bar"><div class="kpi-fill" style="width:' + aPct + '%;background:var(--green)"></div><div class="kpi-meta-mark"></div></div><span style="font-size:10px;color:var(--muted)">' + m.assimilPct + '%</span></div>' +
    '</div>' +
    '<div class="kpi-grid-3">' +
      '<div class="kpi-box"><span style="font-size:10.5px;color:var(--muted)">SCORE MÉDIO</span><div class="kpi-val" style="color:var(--amber)">' + sPct + '%</div><div class="kpi-bar"><div class="kpi-fill" style="width:' + sPct + '%;background:var(--amber)"></div><div class="kpi-meta-mark"></div></div><span style="font-size:10px;color:var(--muted)">Corte 85%</span></div>' +
      '<div class="kpi-box"><span style="font-size:10.5px;color:var(--muted)">DIAS DE ESTUDO</span><div class="kpi-val" style="color:var(--purple)">' + (m.studyDays || 0) + 'd</div><span style="font-size:10px;color:var(--muted)">' + escapeHtml(m.studyDaysLabel || '0 dias') + '</span></div>' +
      '<div class="kpi-box"><span style="font-size:10.5px;color:var(--muted)">ÍNDICE GLOBAL</span><div class="kpi-val">' + escapeHtml(m.globalIndexPct || '0%') + '</div><span style="font-size:10px;color:var(--muted)">CEFR A0→B1</span></div>' +
    '</div>' +
    '<div class="bol-card"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13.5px">📊 Progresso por Blocos (1–5)</b><span class="chip">' + (selBlk ? selBlk.name + ': ' + selBlk.pct : '') + '</span></div><div class="blk-chart">' + (d.blocks || []).map(b => {
      const tot = Math.max(1, b.done + b.inProgress + b.pending);
      return '<div class="blk-col ' + (b.id === CM_STATE.boletimSelectedBlock ? 'selected' : '') + '" onclick="CM_STATE.boletimSelectedBlock=' + b.id + ';cm_renderBoletim()"><div class="blk-stack"><div style="height:' + Math.round((b.pending / tot) * 100) + '%;background:var(--border)"></div><div style="height:' + Math.round((b.inProgress / tot) * 100) + '%;background:var(--accent)"></div><div style="height:' + Math.round((b.done / tot) * 100) + '%;background:var(--green)"></div></div><span style="font-size:11px;font-weight:800">' + b.name + '</span><span style="font-size:10px;color:var(--muted)">' + b.pct + '</span></div>';
    }).join('') + '</div></div>' +
    '<div class="bol-card"><div style="display:flex;justify-content:space-between"><b style="font-size:13.5px">🌡️ Termômetro SRS</b><span style="font-size:11.5px;color:var(--amber);font-weight:700">' + srs.dueToday + ' vencidas hoje</span></div><div class="srs-thermo"><div style="width:' + Math.round((srs.mastered / totSrs) * 100) + '%;background:var(--green)"></div><div style="width:' + Math.round((srs.learning / totSrs) * 100) + '%;background:var(--amber)"></div><div style="width:' + Math.round((srs.alert / totSrs) * 100) + '%;background:var(--red)"></div></div><div style="font-size:11.5px;color:var(--muted)">🟢 Dominadas: <b>' + srs.mastered + '</b> • 🟡 Em treino: <b>' + srs.learning + '</b> • 🔴 Alerta: <b>' + srs.alert + '</b></div></div>' +
    '<div class="bol-card"><b style="font-size:13.5px">🗺️ Mapa das 100 Lições</b><div class="map100-scroll"><div class="map100-grid">' + (d.lessonsMap100 || []).map(x => '<button class="m100-cell ' + x.status + '" onclick="cm_jumpLessonByCode(\'' + x.code + '\')">' + x.num + '</button>').join('') + '</div></div></div>';
}

function cm_jumpLessonByCode(code) {
  const idx = STATE.lessons.findIndex(l => l.code === code);
  if (idx === -1) { showToast('Lição ' + code + ' ainda não está na Aba 5.'); return; }
  cm_returnHome();
  selectLesson(idx);
}
// === FIM DO ARQUIVO cockpit_modulos.js (FRANCÊS V2 INTERATIVA) ===
