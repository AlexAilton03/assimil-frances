/* ============================================================================
 * COCKPIT MODULOS JS — ASSIMIL FRANCÊS
 * Conecta 6 Cards, Tutor IA (Gemini + Trava), Exercícios (Blocos 1–5 + Bloco 6
 * Leitura + Bloco 7 Gramática), SRS Geral e Boletim Geral (6 KPIs + Gráfico)
 * preservando 100% do index.html original intacto.
 * ============================================================================ */

const CM_STATE = {
  lastTutorPrompt: '',
  exMode: 'geral',
  exBlock: 1,
  exDataCache: {},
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

  // Pré-busca imediata dos 3 primeiros trechos em paralelo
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

    // Mantém sempre os próximos 2 trechos sendo pré-carregados em paralelo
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
  if (b === 1 || b === 7) return true; // Bloco 1 e Gramática sempre livres
  const l = currentLesson(), code = l ? l.code : 'L001';
  const exData = CM_STATE.exDataCache[code + '|' + CM_STATE.exMode];
  if (!exData || !exData.blocks) return false;

  // Só libera o bloco B se todos os anteriores (1 até B-1) estiverem >= 85%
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

  body.innerHTML =
    '<div class="ex-summary-bar">' +
      '<div><div style="font-size:15px;font-weight:800">' + escapeHtml(blk.title) + '</div>' +
      '<div style="font-size:12px;color:var(--muted)">Sincronizado com a Coluna AH • ' + blk.answered + '/' + blk.total + ' respondidas</div></div>' +
      '<div style="display:flex;gap:6px;align-items:center">' + metaBadge +
      '<button class="ed-btn" onclick="cm_loadCurrentExBlock(true)">🔄</button></div>' +
    '</div>' +
    blk.items.map(it => {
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

/* ===== BLOCO 6 • LEITURA EDITORIAL (TEXTO CORRIDO + HOLOFOTE + NEURAL + TRAVA 85%) ===== */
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
  answers[qIdx] = optIdx;
  localStorage.setItem(storeKey, JSON.stringify(answers));
  const d = CM_STATE.readingCache[code];
  const checks = cm_getReadingChecks(d || {}, code);
  const ok = checks[qIdx] && checks[qIdx].answerIdx === optIdx;
  cm_playFxTone(ok);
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
  const fullPt = paras.map(p => p.pt).filter(Boolean).join(' ') + (chosen && chosen.endingPt ? ' ' + chosen.endingPt : '');

  const checks = cm_getReadingChecks(d, code);
  let answers = {};
  try { answers = JSON.parse(localStorage.getItem('cm_read_gate_fr_' + code) || '{}'); } catch (e) {}
  let hits = 0;
  checks.forEach((c, i) => { if (answers[i] === c.answerIdx) hits++; });
  const pct = checks.length ? Math.round((hits / checks.length) * 100) : 0;
  const unlocked = pct > 85;

  const spansHtml = paras.map((p, idx) =>
    '<span class="ed-span' + (CM_STATE.readingSpot && idx === CM_READ_AUDIO.idx ? ' active-spot' : (CM_STATE.readingSpot && idx === 0 && !CM_READ_AUDIO.playing ? ' spot-idle' : '')) + '" onclick="cm_playReadingNeural(' + idx + ')">' + escapeHtml(p.target) + '</span> '
  ).join('') + (chosen && chosen.endingTarget
    ? '<span class="ed-span" onclick="cm_playReadingNeural(' + paras.length + ')">' + escapeHtml(chosen.endingTarget) + '</span>'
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
      '<div class="ed-title">' + escapeHtml(d.title || '') + '</div>' +
      '<div class="ed-sub">' + escapeHtml(d.subtitle || 'Leitura contínua — toque em qualquer trecho para ouvir com holofote') + '</div>' +
      '<div class="ed-prose">' + spansHtml + '</div>' +
      (CM_STATE.readingShowPt ? '<div class="ed-pt">🇧🇷 ' + escapeHtml(fullPt) + '</div>' : '') +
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

/* ===== BLOCO 7 • GRAMÁTICA EDITORIAL ===== */
function cm_renderGrammarBlock(d, code) {
  const body = document.getElementById('exBody');
  if (!d) return;
  const xray = Array.isArray(d.xray) ? d.xray : [];
  const activeX = xray[CM_STATE.grammarXrayIdx] || xray[0] || null;
  const subs = Array.isArray(d.substitutions) ? d.substitutions : [];
  const activeSub = subs[CM_STATE.grammarSubIdx % Math.max(1, subs.length)] || null;

  body.innerHTML =
    '<div class="gr-wrap">' +
      '<div class="ed-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<span class="ed-kicker">' + escapeHtml(d.kicker || ('BLOCO 7 • GRAMÁTICA EDITORIAL • ' + code)) + '</span>' +
          '<div style="display:flex;gap:6px;align-items:center"><span class="chip">' + escapeHtml(d.readTime || '~2 min') + '</span><button class="ed-btn" onclick="cm_loadCurrentExBlock(true)">🔄</button></div>' +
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
        '<div class="gr-pillar-head"><span>🔁 Espelho de Substituição Interativo</span><button class="ed-btn" onclick="CM_STATE.grammarSubIdx++;cm_loadCurrentExBlock(false)">↻ Trocar (' + ((CM_STATE.grammarSubIdx % Math.max(1, subs.length)) + 1) + '/' + Math.max(1, subs.length) + ')</button></div>' +
        '<div class="gr-scroll">' +
          (activeSub ? '<div class="xray-tip" style="border-color:var(--green);background:var(--green-soft)"><div><div style="font-size:10.5px;font-weight:800;color:var(--green)">DESTAQUE</div><div style="font-size:16px;font-weight:800;margin-top:2px">' + escapeHtml(activeSub.target) + '</div><div style="font-size:12.5px;color:var(--muted)">🇧🇷 ' + escapeHtml(activeSub.pt) + '</div></div><button class="ed-btn" data-say="' + escapeHtml(activeSub.target) + '" onclick="cm_speakFromBtn(this)">🔊 Ouvir</button></div>' : '') +
          subs.map(s => '<div class="xray-tip"><div><b>' + escapeHtml(s.target) + '</b> — <span style="color:var(--muted)">' + escapeHtml(s.pt) + '</span></div><button class="ed-btn" data-say="' + escapeHtml(s.target) + '" onclick="cm_speakFromBtn(this)">🔊</button></div>').join('') +
        '</div>' +
      '</div>' +

      '<div class="gr-radar">' +
        '<div><div style="font-size:10.5px;font-weight:900;color:var(--amber)">⚡ RADAR DE 15 SEGUNDOS</div><div style="font-size:13px;font-weight:700;margin-top:2px">' + escapeHtml(d.radar15s || '') + '</div></div>' +
        '<button class="ed-btn primary" onclick="showToast(\'✅ Bloco 7 revisado!\')">✓ Concluído</button>' +
      '</div>' +
    '</div>';
}

/* ===== CARD 5: SRS GERAL ACUMULADO ===== */
function cm_countGlobalSrsDue() {
  let c = 0;
  (STATE.lessons || []).forEach(l => (l.phrases || []).forEach(p => { if (isPhraseSrsDue(p)) c++; }));
  return c;
}

function cm_updateGlobalSrsBadge() {
  const el = document.getElementById('srsGlobalBannerSub');
  if (!el) return;
  const due = cm_countGlobalSrsDue();
  el.textContent = due > 0 ? (due + ' vencida(s) hoje') : 'Tudo em dia ✓';
}

function cm_openSrsGlobalView() {
  stopAudio(); pauseLadoBAudio(); clearCinemaPlayer();
  hideAllViews();
  document.getElementById('viewSrsGlobal').classList.add('active');
  cm_renderSrsGlobalList();
}

function cm_cycleSrsGlobalFilter() {
  const order = ['due', 'weak', 'all'];
  CM_STATE.srsGlobalFilter = order[(order.indexOf(CM_STATE.srsGlobalFilter) + 1) % order.length];
  document.getElementById('btnSrsGMode').textContent = { due: '🔥 Vencidas', weak: '⚠️ Notas 1–3', all: '📚 Todas' }[CM_STATE.srsGlobalFilter];
  cm_renderSrsGlobalList();
}

function cm_renderSrsGlobalList() {
  const body = document.getElementById('srsGlobalBody'), items = [];
  (STATE.lessons || []).forEach((l, li) => (l.phrases || []).forEach((p, pi) => {
    const match = CM_STATE.srsGlobalFilter === 'due' ? isPhraseSrsDue(p)
      : (CM_STATE.srsGlobalFilter === 'weak' ? (p.srs >= 1 && p.srs <= 3) : true);
    if (match) items.push({ l, li, p, pi });
  }));
  if (!items.length) {
    body.innerHTML = '<div class="lb-empty">🎉 Nenhuma revisão pendente neste filtro!</div>';
    return;
  }
  body.innerHTML = items.slice(0, 60).map(({ l, li, p, pi }) =>
    '<div class="srsg-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="chip">' + escapeHtml(l.code) + ' • #' + p.idx + '</span><div style="display:flex;gap:6px;align-items:center">' +
      (p.srsNextDate ? '<span style="font-size:11px;color:var(--muted)">Próx: ' + escapeHtml(p.srsNextDate) + '</span>' : '') +
      '<button class="ed-btn" data-say="' + escapeHtml(getTargetText(p)) + '" onclick="cm_speakFromBtn(this)">🔊</button></div></div>' +
      (p.ipa ? '<div class="ipa-text">' + escapeHtml(p.ipa) + '</div>' : '') +
      '<div style="font-size:16px;font-weight:800">' + escapeHtml(getTargetText(p)) + '</div>' +
      '<div style="font-size:12.5px;color:var(--muted)">' + escapeHtml(p.pt) + '</div>' +
      '<div class="srs-row">' + SRS_GRADES.map(g => '<button class="srs-btn srs-' + g + (p.srs === g ? ' selected' : '') + '" onclick="cm_rateSrsGlobal(' + li + ',' + pi + ',' + g + ')"><b>' + g + '</b><small>' + ['', 'Ini', 'Frág', 'Sól', 'Ativ', 'Auto'][g] + '</small></button>').join('') + '</div>' +
    '</div>'
  ).join('');
}

function cm_rateSrsGlobal(li, pi, grade) {
  const l = STATE.lessons[li], p = l && l.phrases[pi];
  if (!l || !p) return;
  p.srs = grade;
  cm_renderSrsGlobalList();
  google.script.run
    .withSuccessHandler(res => {
      if (res) { p.srsNextDate = res.nextDate || ''; p.srsNextIso = res.nextIso || ''; p.srsDue = Boolean(res.srsDue); }
      cm_updateGlobalSrsBadge();
      cm_renderSrsGlobalList();
      showToast('SRS ' + l.code + ' nota ' + grade + ' salva!');
    })
    .withFailureHandler(err => showToast('Erro SRS: ' + err.message))
    .am_saveSrsGrade(l.code, getTargetText(p), grade, pi);
}

/* ===== CARD 6: BOLETIM GERAL (6 KPIs SIMÉTRICOS 3x2 + GRÁFICO + MAPA 100) ===== */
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
    .withSuccessHandler(res => {
      CM_STATE.boletimData = res;
      cm_renderBoletim();
      if (force) showToast('📊 Boletim atualizado!');
    })
    .withFailureHandler(err => {
      body.innerHTML = '<div class="lb-empty">⚠️ Erro no Boletim: ' + escapeHtml(err.message) + '</div>';
    })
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
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
          '<div><div class="ed-kicker">RAIO-X DA LIÇÃO EM FOCO</div><div class="ed-title">' + escapeHtml(f.code || 'L001') + '</div></div>' +
          '<button class="ed-btn primary" onclick="cm_returnHome()">Estudar ' + escapeHtml(f.code || '') + '</button>' +
        '</div>' +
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
  const scoreNum = Number(m.avgScorePct || 0);
  const studyDaysNum = Number(m.studyDays || 0);
  const studyDaysLbl = m.studyDaysLabel || (studyDaysNum === 1 ? '1 dia' : (studyDaysNum + ' dias'));
  const studyDaysSub = studyDaysNum === 1 ? '1 dia efetivo acumulado' : (studyDaysNum + ' dias efetivos acumulados');

  const selBlk = (d.blocks || []).find(b => b.id === CM_STATE.boletimSelectedBlock) || (d.blocks && d.blocks[0]);
  const srs = d.srsDist || { mastered: 0, learning: 0, alert: 0, dueToday: 0, total: 0 };
  const tSrs = Math.max(1, srs.total), pMast = Math.round((srs.mastered / tSrs) * 100), pLearn = Math.round((srs.learning / tSrs) * 100), pAlert = Math.max(0, 100 - pMast - pLearn);

  body.innerHTML =
    '<div class="bol-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><div><div class="ed-kicker">MACRO-TELEMETRIA CEFR</div><div style="font-size:17px;font-weight:900">ÍNDICE GLOBAL DE TRAVESSIA A0 → B1</div></div><div style="font-size:26px;font-weight:900;color:var(--accent)">' + escapeHtml(m.globalIndexPct || '0%') + '</div></div>' +
      '<div class="kpi-bar" style="height:10px"><div class="kpi-fill" style="width:' + Math.min(100, globalNum) + '%"></div></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted);font-weight:700"><span>• A0</span><span>A1</span><span>A2</span><span style="color:var(--green)">B1 (100%)</span></div>' +
    '</div>' +

    '<div class="kpi-grid-3">' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>⏱️ Horas de Exposição</span><span class="chip">' + escapeHtml(m.hoursPct) + '</span></div><div class="kpi-val">' + Number(m.hoursAccum).toFixed(1).replace('.', ',') + ' h <small style="font-size:12px;color:var(--muted)">/ ' + m.hoursTarget + ' h</small></div><div class="kpi-bar"><div class="kpi-fill" style="width:' + hrsPctNum + '%"></div></div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>📚 Famílias Ativas</span><span class="chip">' + escapeHtml(m.famPct) + '</span></div><div class="kpi-val">' + m.famAccum + ' <small style="font-size:12px;color:var(--muted)">/ ' + m.famTarget + '</small></div><div class="kpi-bar"><div class="kpi-fill" style="width:' + famPctNum + '%;background:var(--amber)"></div></div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>✅ Lições Concluídas</span><span class="chip">≥ 90%</span></div><div class="kpi-val">' + m.lessonsDone + ' <small style="font-size:12px;color:var(--muted)">de 100</small></div><div style="font-size:11px;color:var(--muted)">' + m.lessonsInProgress + ' em andamento • ' + m.lessonsPending + ' pendentes</div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>🎯 Progresso Assimil</span><span class="chip">100 lições</span></div><div class="kpi-val" style="color:var(--accent)">' + Number(m.assimilPct).toFixed(1).replace('.', ',') + '%</div><div class="kpi-bar"><div class="kpi-fill" style="width:' + Math.min(100, m.assimilPct) + '%"></div></div><div style="font-size:11px;color:var(--muted)">' + m.lessonsDone + ' de 100 lições fechadas</div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>🏆 Aproveitamento</span><span class="chip done-tag">Meta ≥ 85%</span></div><div class="kpi-val" style="color:' + (scoreNum >= 85 ? 'var(--green)' : 'var(--amber)') + '">' + scoreNum.toFixed(1).replace('.', ',') + '%</div><div class="kpi-bar"><div class="kpi-fill" style="width:' + Math.min(100, scoreNum) + '%;background:' + (scoreNum >= 85 ? 'var(--green)' : 'var(--amber)') + '"></div><div class="kpi-meta-mark" title="Meta 85%"></div></div><div style="font-size:11px;color:var(--muted)">Áudio + Exercícios</div></div>' +
      '<div class="kpi-box"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)"><span>📅 Dias de Exposição</span><span class="chip">Efetivos</span></div><div class="kpi-val" style="color:var(--sky);font-size:18px;line-height:1.2">' + escapeHtml(studyDaysLbl) + '</div><div style="font-size:11px;color:var(--muted)">' + escapeHtml(studyDaysSub) + '</div></div>' +
    '</div>' +

    '<div class="bol-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px"><b style="font-size:13.5px">📊 Avanço por Bloco (L001 a L100)</b><div style="font-size:11px;color:var(--muted)">🔵 Concluídas • 🟠 Em Andamento • 🟢 Pendentes</div></div>' +
      '<div class="blk-chart">' +
        (d.blocks || []).map(b => {
          const tot = Math.max(1, b.done + b.inProgress + b.pending);
          const hDone = Math.round((b.done / tot) * 100), hProg = Math.round((b.inProgress / tot) * 100), hPend = Math.max(0, 100 - hDone - hProg);
          return '<div class="blk-col' + (b.id === CM_STATE.boletimSelectedBlock ? ' selected' : '') + '" onclick="CM_STATE.boletimSelectedBlock=' + b.id + ';cm_renderBoletim()"><span style="font-size:11px;font-weight:800">' + escapeHtml(b.pct) + '</span><div class="blk-stack"><div style="height:' + hPend + '%;background:rgba(16,185,129,0.28)"></div><div style="height:' + hProg + '%;background:var(--amber)"></div><div style="height:' + hDone + '%;background:var(--accent)"></div></div><b style="font-size:11.5px">' + escapeHtml(b.name) + '</b><small style="font-size:9.5px;color:var(--muted)">' + escapeHtml(b.range) + '</small></div>';
        }).join('') +
      '</div>' +
      (selBlk ? '<div style="font-size:12px;background:var(--surface-2);padding:8px 10px;border-radius:10px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px"><b>' + escapeHtml(selBlk.name) + ' (' + escapeHtml(selBlk.range) + ') • ' + escapeHtml(selBlk.pct) + '</b><span>🔵 ' + selBlk.done + ' Concluída(s) • 🟠 ' + selBlk.inProgress + ' Em andamento • 🟢 ' + selBlk.pending + ' Pendentes</span></div>' : '') +
    '</div>' +

    '<div class="bol-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px"><b style="font-size:13px">🗺️ Mapa das 100 Lições (L001–L100)</b><span style="font-size:10.5px;color:var(--muted)">Role o mapa • Toque p/ Raio-X</span></div>' +
      '<div class="map100-scroll"><div class="map100-grid">' + (d.lessonsMap100 || []).map(cell => '<button class="m100-cell ' + cell.status + '" onclick="cm_inspectBoletimLesson(\'' + cell.code + '\')">' + cell.num + '</button>').join('') + '</div></div>' +
    '</div>' +

    '<div class="bol-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b style="font-size:13.5px">🧠 Termômetro da Memória (SRS Global)</b> <span class="chip done-tag">' + (srs.dueToday === 0 ? 'Em dia ✓' : (srs.dueToday + ' hoje')) + '</span></div><button class="ed-btn" onclick="cm_openSrsGlobalView()">Abrir SRS Geral →</button></div>' +
      '<div class="srs-thermo"><div style="width:' + pMast + '%;background:var(--green)"></div><div style="width:' + pLearn + '%;background:var(--amber)"></div><div style="width:' + pAlert + '%;background:var(--red)"></div></div>' +
      '<div style="display:flex;gap:12px;font-size:11.5px;color:var(--muted);flex-wrap:wrap"><span>🟢 Dominadas: ' + pMast + '%</span><span>🟠 Em Fixação: ' + pLearn + '%</span><span>🔴 Alerta: ' + pAlert + '%</span></div>' +
    '</div>';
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
// === FIM DO ARQUIVO cockpit_modulos.js (FRANCÊS) ===
