(() => {
  'use strict';

  const STORAGE_KEY = 'dv-completados-v1';
  const STORAGE_KEY_IDIOMA = 'dv-idioma-v1';
  const IDIOMA_DEFECTO = 'de';
  const IDIOMAS = ['de', 'es', 'uk'];
  const APP_TITLE = 'Deutsch B2 Beruf';

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>',
    external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/><path d="M8 21h8"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16z"/></svg>',
    jump: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5v9a2 2 0 0 0 2 2h12"/><path d="M15 12l4 4-4 4"/></svg>',
    arrowUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>',
  };

  const PARTES = [
    {
      id: 'praesentation',
      teil: 1,
      titulo: 'Präsentation',
      subtitulo: '',
      nombre: 'Präsentation',
      habilitada: false,
      descripcionKey: 'part.praesentation.desc',
      duracionKey: null,
    },
    {
      id: 'diskussion',
      teil: 2,
      titulo: 'Diskussion',
      subtitulo: '(Small Talk)',
      nombre: 'Diskussion (Small Talk)',
      habilitada: true,
      descripcionKey: 'part.diskussion.desc',
      duracionKey: 'part.duration3',
    },
    {
      id: 'problemlosung',
      teil: 3,
      titulo: 'Problemlösung',
      subtitulo: '(Dialoge)',
      nombre: 'Problemlösung (Dialoge)',
      habilitada: true,
      descripcionKey: 'part.problemlosung.desc',
      duracionKey: 'part.duration4',
    },
  ];

  const BARRAS_HOME = [34, 58, 42, 78, 52, 96, 68, 48, 86, 40, 66, 90, 54, 32];

  const state = {
    data: null,
    loadingPromise: null,
    ejerciciosPorId: new Map(),
    ejerciciosPorCategoria: new Map(),
    completed: loadCompleted(),
    lang: loadIdioma(),
    ctxActual: null,
    restaurarFiltro: null,
  };

  // ---------- Idioma ----------

  function loadIdioma() {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY_IDIOMA);
      if (guardado && IDIOMAS.includes(guardado)) return guardado;
    } catch {
      /* localStorage no disponible */
    }
    return IDIOMA_DEFECTO;
  }

  function guardarIdioma() {
    try {
      localStorage.setItem(STORAGE_KEY_IDIOMA, state.lang);
    } catch {
      /* sin persistencia: el idioma actual sigue funcionando */
    }
  }

  function t(key, params = null) {
    const diccionario = window.DV_I18N?.[state.lang] ?? {};
    const respaldo = window.DV_I18N?.de ?? {};
    let texto = diccionario[key] ?? respaldo[key] ?? key;
    if (params) {
      texto = texto.replace(/\{(\w+)\}/g, (coincidencia, nombre) =>
        Object.prototype.hasOwnProperty.call(params, nombre) ? String(params[nombre]) : coincidencia,
      );
    }
    return texto;
  }

  function pluralizar(cantidad) {
    const formas = window.DV_PLURAL?.[state.lang] ?? window.DV_PLURAL?.de ?? {};
    let forma = 'other';
    try {
      forma = new Intl.PluralRules(state.lang).select(cantidad);
    } catch {
      /* navegadores sin Intl.PluralRules */
    }
    return formas[forma] ?? formas.other ?? '';
  }

  function actualizarTextosEstaticos() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
      el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
    });
    document.querySelectorAll('[data-i18n-content]').forEach((el) => {
      el.setAttribute('content', t(el.dataset.i18nContent));
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.setAttribute('title', t(el.dataset.i18nTitle));
    });
    document.querySelectorAll('.lang-switcher button[data-lang]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === state.lang));
    });
  }

  function bindIdioma() {
    const switcher = document.querySelector('.lang-switcher');
    if (!switcher) return;
    switcher.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-lang]');
      if (!btn) return;
      const idioma = btn.dataset.lang;
      if (!IDIOMAS.includes(idioma) || idioma === state.lang) return;

      if (state.ctxActual) {
        state.restaurarFiltro = {
          categoria: state.ctxActual.categoria,
          query: state.ctxActual.query,
          filter: state.ctxActual.filter,
          abiertoId: state.ctxActual.abiertoId ?? null,
        };
      }

      state.lang = idioma;
      guardarIdioma();
      actualizarTextosEstaticos();
      render({ scroll: false });
    });
  }

  // ---------- Utilidades ----------

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => {
      switch (c) {
        case '&': return '&amp;';
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '"': return '&quot;';
        case "'": return '&#39;';
        default: return c;
      }
    });
  }

  function normalizar(value) {
    return String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function loadCompleted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const data = JSON.parse(raw);
      if (Array.isArray(data)) return new Set(data.map(String));
      if (data && typeof data === 'object') {
        return new Set(Object.keys(data).filter((k) => data[k]).map(String));
      }
    } catch {
      /* localStorage no disponible o JSON corrupto */
    }
    return new Set();
  }

  function guardarCompletados() {
    try {
      const obj = {};
      for (const id of state.completed) obj[id] = true;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch {
      /* sin persistencia: la sesión actual sigue funcionando */
    }
  }

  function getLista(categoria) {
    return state.ejerciciosPorCategoria.get(categoria) ?? [];
  }

  function getTotalCategoria(categoria) {
    const meta = state.data?.meta?.secciones?.[categoria];
    if (meta && Number.isFinite(Number(meta.total))) return Number(meta.total);
    return getLista(categoria).length;
  }

  function getCompletadosCategoria(categoria) {
    let n = 0;
    for (const ej of getLista(categoria)) {
      if (state.completed.has(String(ej.id))) n += 1;
    }
    return n;
  }

  function getGlobal() {
    let total = 0;
    let done = 0;
    for (const parte of PARTES) {
      if (!parte.habilitada) continue;
      total += getTotalCategoria(parte.id);
      done += getCompletadosCategoria(parte.id);
    }
    return { total, done };
  }

  function pluralEjercicios(n) {
    return `${n} ${pluralizar(n)}`;
  }

  function progressTrackHtml(done, total, label) {
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    return `<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="${escapeHtml(label)}"><span class="progress-fill" style="width:${pct}%"></span></div>`;
  }

  function progressSubText(done, total) {
    if (total === 0) return t('progress.none');
    if (done >= total) return t('progress.allDone');
    return t('progress.pending', { n: total - done });
  }

  // ---------- Carga de datos ----------

  function cargarDatos() {
    if (state.data) return Promise.resolve(state.data);
    if (state.loadingPromise) return state.loadingPromise;

    state.loadingPromise = (async () => {
      const res = await fetch('./data/ejercicios.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !Array.isArray(data.ejercicios)) {
        throw new Error('El archivo de datos no tiene el formato esperado.');
      }

      state.ejerciciosPorId = new Map();
      state.ejerciciosPorCategoria = new Map();

      for (const parte of PARTES) state.ejerciciosPorCategoria.set(parte.id, []);

      for (const ej of data.ejercicios) {
        const id = String(ej.id);
        state.ejerciciosPorId.set(id, ej);
        if (!state.ejerciciosPorCategoria.has(ej.categoria)) {
          state.ejerciciosPorCategoria.set(ej.categoria, []);
        }
        state.ejerciciosPorCategoria.get(ej.categoria).push(ej);
      }

      for (const lista of state.ejerciciosPorCategoria.values()) {
        lista.sort(compararEjercicios);
      }

      state.data = data;
      return data;
    })();

    state.loadingPromise.catch(() => {
      state.loadingPromise = null;
    });
    return state.loadingPromise;
  }

  function compararEjercicios(a, b) {
    const na = String(a.numero ?? '');
    const nb = String(b.numero ?? '');
    if (na && nb) {
      const pa = na.split('.').map((x) => Number.parseInt(x, 10) || 0);
      const pb = nb.split('.').map((x) => Number.parseInt(x, 10) || 0);
      const len = Math.max(pa.length, pb.length);
      for (let i = 0; i < len; i += 1) {
        const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
        if (diff !== 0) return diff;
      }
    }
    return String(a.id).localeCompare(String(b.id), 'es', { numeric: true });
  }

  // ---------- Plantillas ----------

  function loadingHtml() {
    return `<div class="loading-panel" role="status"><span class="spinner" aria-hidden="true"></span><p>${escapeHtml(t('loading'))}</p></div>`;
  }

  function errorHtml(error) {
    const detalle = error?.message ?? t('common.errorUnknown');
    return `<section class="view">
      <div class="error-panel">
        <span class="error-icon" aria-hidden="true">!</span>
        <h1>${escapeHtml(t('error.title'))}</h1>
        <p>${escapeHtml(t('error.body'))} <code>${escapeHtml(detalle)}</code></p>
        <button class="btn-primary" type="button" data-retry>${escapeHtml(t('common.retry'))}</button>
      </div>
    </section>`;
  }

  function notFoundHtml() {
    return `<section class="view">
      <div class="empty-state">
        <div class="empty-icon" aria-hidden="true">${ICONS.search}</div>
        <h1>${escapeHtml(t('notfound.title'))}</h1>
        <p>${escapeHtml(t('notfound.body'))}</p>
        <a class="btn-primary" href="#/">${escapeHtml(t('notfound.back'))}</a>
      </div>
    </section>`;
  }

  function homeViewHtml() {
    const { total, done } = getGlobal();
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const barras = BARRAS_HOME.map(
      (h, i) => `<span style="--h:${h}%;--d:${(i * 0.09).toFixed(2)}s"></span>`,
    ).join('');

    return `<section class="view home-view">
      <div class="hero">
        <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>${escapeHtml(t('home.eyebrow'))}</p>
        <h1 class="hero-title">Deutsch <span class="gradient-text">B2 Beruf</span></h1>
        <p class="hero-sub">${escapeHtml(t('home.sub'))}</p>
      </div>

      <a class="modality-card" href="#/sprechen" aria-label="${escapeHtml(t('home.modalityAria'))}">
        <span class="modality-bars" aria-hidden="true">${barras}</span>
        <span class="modality-icon" aria-hidden="true">${ICONS.mic}</span>
        <span class="modality-body">
          <span class="modality-kicker">${escapeHtml(t('home.kicker'))}</span>
          <span class="modality-title">Sprechen</span>
          <span class="modality-desc">${escapeHtml(t('home.modalityDesc', { cantidad: pluralEjercicios(total) }))}</span>
          <span class="modality-progress">
            <span class="modality-progress-head">
              <span>${escapeHtml(t('progress.doneHead', { done, total }))}</span>
              <span>${pct}%</span>
            </span>
            ${progressTrackHtml(done, total, t('progress.globalAria'))}
          </span>
        </span>
        <span class="modality-cta">
          <span>${escapeHtml(t('home.cta'))}</span>
          <span class="cta-arrow" aria-hidden="true">${ICONS.arrowRight}</span>
        </span>
      </a>

      <p class="home-note">${escapeHtml(t('home.note'))}</p>
    </section>`;
  }

  function parteCardHtml(parte, indice) {
    if (!parte.habilitada) {
      return `<article class="part-card is-disabled" aria-disabled="true">
        <div class="part-top">
          <span class="part-teil">${escapeHtml(t('part.teil', { n: parte.teil }))}</span>
          <span class="part-badge part-badge-muted">${escapeHtml(t('part.soon'))}</span>
        </div>
        <div class="part-main">
          <span class="part-index" aria-hidden="true">0${indice + 1}</span>
          <h2 class="part-title">${escapeHtml(parte.titulo)}</h2>
          <p class="part-desc">${escapeHtml(t(parte.descripcionKey))}</p>
        </div>
        <div class="part-footer">
          <span class="part-link">${escapeHtml(t('part.soon'))}</span>
          <span class="part-arrow part-arrow-muted" aria-hidden="true">${ICONS.lock}</span>
        </div>
      </article>`;
    }

    const total = getTotalCategoria(parte.id);
    const done = getCompletadosCategoria(parte.id);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    return `<a class="part-card" href="#/sprechen/${parte.id}" style="--delay:${indice * 70}ms">
      <div class="part-top">
        <span class="part-teil">${escapeHtml(t('part.teil', { n: parte.teil }))}</span>
        <span class="part-badge">${escapeHtml(pluralEjercicios(total))}</span>
      </div>
      <div class="part-main">
        <span class="part-index" aria-hidden="true">0${indice + 1}</span>
        <h2 class="part-title">${escapeHtml(parte.titulo)} <span class="part-title-soft">${escapeHtml(parte.subtitulo)}</span></h2>
        <p class="part-desc">${escapeHtml(t(parte.descripcionKey))}</p>
        ${parte.duracionKey ? `<div class="part-meta"><span class="meta-chip">${ICONS.clock}${escapeHtml(t(parte.duracionKey))}</span></div>` : ''}
      </div>
      <div class="part-progress">
        <div class="part-progress-head">
          <span>${escapeHtml(t('progress.doneHeadShort', { done, total }))}</span>
          <span>${pct}%</span>
        </div>
        ${progressTrackHtml(done, total, t('part.progressAria', { name: parte.nombre }))}
      </div>
      <div class="part-footer">
        <span class="part-link">${escapeHtml(t('part.practice'))}</span>
        <span class="part-arrow" aria-hidden="true">${ICONS.arrowRight}</span>
      </div>
    </a>`;
  }

  function sprechenViewHtml() {
    return `<section class="view sprechen-view">
      <header class="view-head">
        <p class="eyebrow">${escapeHtml(t('home.eyebrow'))}</p>
        <h1>Sprechen</h1>
        <p class="view-sub">${escapeHtml(t('sprechen.sub'))}</p>
      </header>
      <div class="parts-grid">
        ${PARTES.map((parte, i) => parteCardHtml(parte, i)).join('')}
      </div>
      <aside class="tip-panel">
        <span class="tip-icon" aria-hidden="true">${ICONS.spark}</span>
        <div>
          <h2>${escapeHtml(t('sprechen.tipTitle'))}</h2>
          <p>${escapeHtml(t('sprechen.tipBody'))}</p>
        </div>
      </aside>
    </section>`;
  }

  function seccionViewHtml(parte) {
    const total = getTotalCategoria(parte.id);
    const done = getCompletadosCategoria(parte.id);
    const pendientes = Math.max(0, total - done);
    const items = getLista(parte.id).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    return `<section class="view section-view" data-categoria="${parte.id}">
      <header class="section-head">
        <div class="section-heading">
          <p class="eyebrow">${escapeHtml(t('section.eyebrow', { teil: t('part.teil', { n: parte.teil }) }))}</p>
          <h1>${escapeHtml(parte.titulo)} <span class="title-soft">${escapeHtml(parte.subtitulo)}</span></h1>
          <p class="view-sub">${escapeHtml(t(parte.descripcionKey))}</p>
        </div>
        <div class="progress-card">
          <div class="progress-card-head">
            <span class="progress-card-label">${escapeHtml(t('progress.label'))}</span>
            <span class="progress-card-count" data-progress-count>${done} / ${total}</span>
          </div>
          <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="${escapeHtml(t('progress.sectionAria', { name: parte.nombre }))}">
            <span class="progress-fill" data-progress-fill style="width:${pct}%"></span>
          </div>
          <p class="progress-card-sub" data-progress-sub>${escapeHtml(progressSubText(done, total))}</p>
        </div>
      </header>

      <div class="toolbar-wrap">
        <div class="toolbar" role="search">
          <label class="search-field">
            <span class="search-icon" aria-hidden="true">${ICONS.search}</span>
            <input type="search" data-search placeholder="${escapeHtml(t('search.placeholder'))}" aria-label="${escapeHtml(t('search.aria'))}" autocomplete="off" spellcheck="false">
            <button type="button" class="search-clear" data-search-clear aria-label="${escapeHtml(t('search.clear'))}" hidden>&times;</button>
          </label>
          <div class="filters" role="group" aria-label="${escapeHtml(t('filters.aria'))}">
            <button type="button" class="filter-btn is-active" data-filter="todos" aria-pressed="true">${escapeHtml(t('filter.all'))} <span class="filter-count" data-count-todos>${items}</span></button>
            <button type="button" class="filter-btn" data-filter="pendientes" aria-pressed="false">${escapeHtml(t('filter.pending'))} <span class="filter-count" data-count-pendientes>${Math.max(0, items - done)}</span></button>
            <button type="button" class="filter-btn" data-filter="completados" aria-pressed="false">${escapeHtml(t('filter.done'))} <span class="filter-count" data-count-completados>${done}</span></button>
          </div>
          <button type="button" class="jump-btn" data-open-jump aria-haspopup="dialog">${ICONS.jump}<span>${escapeHtml(t('jump.open'))}</span></button>
        </div>
      </div>

      <div class="results-bar">
        <p class="results-info" data-results-info aria-live="polite"></p>
        <button type="button" class="reset-btn" data-reset hidden>${escapeHtml(t('reset'))}</button>
      </div>

      <div class="section-body">
        <div class="exercise-grid" data-list></div>
      </div>

      <dialog class="jump-dialog" data-jump-dialog aria-labelledby="jump-title">
        <div class="jump-panel">
          <div class="jump-head">
            <div>
              <p class="jump-kicker">${escapeHtml(t('jump.kicker'))}</p>
              <h2 id="jump-title">${escapeHtml(t('jump.title'))}</h2>
            </div>
            <button type="button" class="jump-close" data-jump-close aria-label="${escapeHtml(t('jump.close'))}">&times;</button>
          </div>
          <label class="jump-field">
            <span class="search-icon" aria-hidden="true">${ICONS.search}</span>
            <input type="search" data-jump-input placeholder="${escapeHtml(t('jump.placeholder'))}" aria-label="${escapeHtml(t('jump.inputAria'))}" autocomplete="off" spellcheck="false">
          </label>
          <div class="jump-shortcuts">
            <button type="button" class="jump-shortcut" data-jump-next-pending>${ICONS.arrowRight}<span>${escapeHtml(t('jump.nextPending'))}</span></button>
            <button type="button" class="jump-shortcut" data-jump-random>${ICONS.spark}<span>${escapeHtml(t('jump.random'))}</span></button>
          </div>
          <p class="jump-hint" data-jump-hint aria-live="polite">${escapeHtml(t('jump.hint'))}</p>
          <div class="jump-results" data-jump-results role="list" aria-label="${escapeHtml(t('jump.resultsAria'))}"></div>
        </div>
      </dialog>

      <button type="button" class="to-top-btn" data-to-top aria-label="${escapeHtml(t('toTop.aria'))}" title="${escapeHtml(t('toTop.aria'))}" hidden>${ICONS.arrowUp}</button>
    </section>`;
  }

  function contenidoDetalleHtml(ej, id, mostrarSiguiente = true) {
    const done = state.completed.has(String(id));
    const audioHtml = ej.audioUrl
      ? `<div class="audio-wrap">
          <audio controls preload="none" src="${escapeHtml(ej.audioUrl)}" aria-label="${escapeHtml(t('exercise.audioAria', { title: ej.titulo }))}"></audio>
          <p class="audio-error">${escapeHtml(t('exercise.audioError'))} <a href="${escapeHtml(ej.audioUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('exercise.audioOpen'))}</a></p>
        </div>`
      : `<span class="no-audio">${escapeHtml(t('exercise.noAudio'))}</span>`;

    const transcriptHtml = ej.transcripcion
      ? `<details class="transcript" data-transcript>
          <summary>
            <span class="summary-text"><span class="when-closed">${escapeHtml(t('exercise.transcriptShow'))}</span><span class="when-open">${escapeHtml(t('exercise.transcriptHide'))}</span></span>
            ${ICONS.chevron}
          </summary>
          <div class="transcript-body" data-transcript-body></div>
        </details>`
      : '';

    return `<div class="exercise-body-top">
        <label class="done-toggle${done ? ' is-checked' : ''}">
          <input type="checkbox" data-done${done ? ' checked' : ''}>
          <span class="checkbox" aria-hidden="true">${ICONS.check}</span>
          <span class="done-label">${escapeHtml(t('exercise.done'))}</span>
        </label>
      </div>

      <div class="task-text">${ej.tareaHtml ?? ''}</div>

      <div class="exercise-actions">
        ${audioHtml}
        <a class="source-link" href="${escapeHtml(ej.urlOriginal)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('exercise.sourceLink'))} ${ICONS.external}</a>
      </div>

      ${transcriptHtml}

      ${mostrarSiguiente ? `<div class="exercise-next"><button type="button" class="next-exercise-btn" data-next-exercise>${escapeHtml(t('exercise.next'))} ${ICONS.arrowRight}</button></div>` : ''}`;
  }

  function tarjetaEjercicioHtml(ej, abierto = false) {
    const id = String(ej.id);
    const done = state.completed.has(id);
    const numLabel = ej.numero ? `Übung ${escapeHtml(ej.numero)}` : `Übung #${escapeHtml(id)}`;

    return `<article class="exercise-card${done ? ' is-done' : ''}${abierto ? ' is-open' : ''}" data-id="${escapeHtml(id)}">
      <button type="button" class="exercise-summary" data-toggle-card aria-expanded="${abierto}" aria-controls="exercise-detail-${escapeHtml(id)}">
        <span class="exercise-summary-top">
          <span class="exercise-num">${numLabel}</span>
          <span class="exercise-summary-icons">
            <span class="exercise-done-mark" aria-hidden="true">${ICONS.check}</span>
            <span class="exercise-chevron" aria-hidden="true">${ICONS.chevron}</span>
          </span>
        </span>
        <span class="exercise-title">${escapeHtml(ej.titulo)}</span>
      </button>
    </article>`;
  }

  function emptyListHtml() {
    return `<div class="empty-state empty-list">
      <div class="empty-icon" aria-hidden="true">${ICONS.search}</div>
      <h2>${escapeHtml(t('empty.title'))}</h2>
      <p>${escapeHtml(t('empty.body'))}</p>
      <button type="button" class="btn-secondary" data-reset-inline>${escapeHtml(t('reset'))}</button>
    </div>`;
  }

  // ---------- Render de la sección ----------

  function crearContexto(app, parte) {
    const root = app.querySelector('.section-view');
    const ctx = {
      parte,
      categoria: parte.id,
      root,
      items: getLista(parte.id),
      query: '',
      filter: 'todos',
      searchInput: root.querySelector('[data-search]'),
      clearBtn: root.querySelector('[data-search-clear]'),
      filterBtns: Array.from(root.querySelectorAll('[data-filter]')),
      listEl: root.querySelector('[data-list]'),
      resultsInfo: root.querySelector('[data-results-info]'),
      resetBtn: root.querySelector('[data-reset]'),
      abiertoId: null,
      visibles: [],
      jumpDialog: root.querySelector('[data-jump-dialog]'),
      jumpInput: root.querySelector('[data-jump-input]'),
      jumpResults: root.querySelector('[data-jump-results]'),
      jumpHint: root.querySelector('[data-jump-hint]'),
      jumpBtn: root.querySelector('[data-open-jump]'),
      toTopBtn: root.querySelector('[data-to-top]'),
      jumpTimer: 0,
      actualizarBotonArriba: null,
      progressCount: root.querySelector('[data-progress-count]'),
      progressFill: root.querySelector('[data-progress-fill]'),
      progressTrack: root.querySelector('.progress-card .progress-track'),
      progressSub: root.querySelector('[data-progress-sub]'),
      countTodos: root.querySelector('[data-count-todos]'),
      countPendientes: root.querySelector('[data-count-pendientes]'),
      countCompletados: root.querySelector('[data-count-completados]'),
    };
    ctx.actualizarBotonArriba = () => {
      if (ctx.toTopBtn) ctx.toTopBtn.hidden = window.scrollY < 600;
    };
    return ctx;
  }

  function decorarTarea(el) {
    const first = el.firstElementChild;
    if (first && first.tagName === 'P' && normalizar(first.textContent.trim()) === 'aufgabe') {
      first.classList.add('task-kicker');
    }
  }

  function montarDetalle(ctx, id) {
    ctx.listEl.querySelectorAll('.exercise-detail').forEach((el) => el.remove());
    const cards = Array.from(ctx.listEl.querySelectorAll('.exercise-card'));
    for (const card of cards) {
      card.classList.remove('is-open');
      card.querySelector('[data-toggle-card]')?.setAttribute('aria-expanded', 'false');
    }
    ctx.abiertoId = null;
    if (!id) return;

    const key = String(id);
    const card = cards.find((c) => c.dataset.id === key);
    const ej = state.ejerciciosPorId.get(key);
    if (!card || !ej) return;

    ctx.abiertoId = key;
    card.classList.add('is-open');
    card.querySelector('[data-toggle-card]')?.setAttribute('aria-expanded', 'true');

    const rowTop = card.getBoundingClientRect().top;
    let ultimaDeFila = card;
    let bordeDerecho = card.getBoundingClientRect().right;
    for (const otra of cards) {
      if (otra === card) continue;
      const rect = otra.getBoundingClientRect();
      if (Math.abs(rect.top - rowTop) < 2 && rect.right > bordeDerecho) {
        ultimaDeFila = otra;
        bordeDerecho = rect.right;
      }
    }

    const detalle = document.createElement('div');
    detalle.className = 'exercise-detail';
    detalle.id = `exercise-detail-${key}`;
    detalle.dataset.detailFor = key;
    detalle.innerHTML = `<div class="exercise-body"><div class="exercise-body-inner">${contenidoDetalleHtml(ej, key, ctx.visibles.length > 1)}</div></div>`;
    ultimaDeFila.after(detalle);
    detalle.querySelectorAll('.task-text').forEach(decorarTarea);
  }

  function abrirEjercicio(ctx, id, { limpiarFiltros = false } = {}) {
    const key = String(id);
    if (!state.ejerciciosPorId.has(key)) return;

    if (limpiarFiltros) {
      ctx.query = '';
      ctx.filter = 'todos';
      ctx.searchInput.value = '';
      ctx.clearBtn.hidden = true;
      actualizarBotonesFiltro(ctx);
    }

    ctx.abiertoId = key;
    renderLista(ctx);

    if (ctx.abiertoId !== key) {
      ctx.query = '';
      ctx.filter = 'todos';
      ctx.searchInput.value = '';
      ctx.clearBtn.hidden = true;
      actualizarBotonesFiltro(ctx);
      ctx.abiertoId = key;
      renderLista(ctx);
    }

    const targetCard = Array.from(ctx.listEl.querySelectorAll('.exercise-card')).find((c) => c.dataset.id === key);
    if (targetCard) {
      targetCard.classList.remove('is-jump-target');
      void targetCard.offsetWidth;
      targetCard.classList.add('is-jump-target');
      clearTimeout(ctx.jumpTimer);
      ctx.jumpTimer = setTimeout(() => targetCard.classList.remove('is-jump-target'), 1600);
    }

    requestAnimationFrame(() => {
      const card = Array.from(ctx.listEl.querySelectorAll('.exercise-card')).find((c) => c.dataset.id === key);
      if (!card) return;
      const header = document.querySelector('.site-header');
      const toolbar = ctx.root.querySelector('.toolbar-wrap');
      const offset = (header?.offsetHeight ?? 0) + (toolbar?.offsetHeight ?? 0) + 20;
      const top = card.getBoundingClientRect().top + window.scrollY - offset;
      const target = Math.max(0, top);
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const lejos = Math.abs(target - window.scrollY) > window.innerHeight * 2.5;
      window.scrollTo({ top: target, behavior: reduce || lejos ? 'auto' : 'smooth' });
      card.querySelector('[data-toggle-card]')?.focus({ preventScroll: true });
    });
  }

  function siguienteEjercicio(ctx, id) {
    const visibles = ctx.visibles ?? [];
    if (visibles.length <= 1) return;
    const idx = visibles.findIndex((ej) => String(ej.id) === String(id));
    if (idx < 0) return;
    const next = visibles[(idx + 1) % visibles.length];
    abrirEjercicio(ctx, String(next.id));
  }

  function siguientePendiente(ctx) {
    const items = ctx.items;
    if (!items.length) return null;
    let start = -1;
    if (ctx.abiertoId) start = items.findIndex((ej) => String(ej.id) === ctx.abiertoId);
    for (let step = 1; step <= items.length; step += 1) {
      const ej = items[(start + step + items.length) % items.length];
      if (!state.completed.has(String(ej.id))) return String(ej.id);
    }
    return null;
  }

  function pintarResultadosJump(ctx) {
    const raw = ctx.jumpInput.value.trim();
    if (!raw) {
      ctx.jumpResults.innerHTML = '';
      ctx.jumpHint.textContent = t('jump.hint');
      ctx.jumpHint.classList.remove('is-warning');
      return;
    }

    let q = normalizar(raw).replace(/^#/, '').replace(/^(?:ubung|uebung|exercise|ejercicio|вправа)\s*/, '');
    const qAlt = q.replace(/,/g, '.');
    const matches = ctx.items.filter((ej) => {
      const haystack = normalizar(`${ej.numero ?? ''} ${ej.titulo ?? ''}`);
      return haystack.includes(q) || (qAlt !== q && haystack.includes(qAlt));
    });

    if (!matches.length) {
      ctx.jumpResults.innerHTML = '';
      ctx.jumpHint.textContent = t('jump.noResults');
      ctx.jumpHint.classList.add('is-warning');
      return;
    }

    ctx.jumpHint.classList.remove('is-warning');
    ctx.jumpHint.textContent = '';
    ctx.jumpResults.innerHTML = matches
      .map((ej) => {
        const id = String(ej.id);
        const done = state.completed.has(id);
        return `<button type="button" class="jump-result${done ? ' is-done' : ''}" data-jump-id="${escapeHtml(id)}">
          <span class="jump-result-num">Übung ${escapeHtml(ej.numero ?? id)}</span>
          <span class="jump-result-title">${escapeHtml(ej.titulo ?? '')}</span>
          ${done ? `<span class="jump-result-check" aria-label="${escapeHtml(t('exercise.done'))}">${ICONS.check}</span>` : ''}
        </button>`;
      })
      .join('');
  }

  function abrirJump(ctx) {
    if (!ctx.jumpDialog) return;
    ctx.jumpInput.value = '';
    ctx.jumpResults.innerHTML = '';
    ctx.jumpHint.textContent = t('jump.hint');
    ctx.jumpHint.classList.remove('is-warning');
    if (!ctx.jumpDialog.open) ctx.jumpDialog.showModal();
    ctx.jumpInput.focus({ preventScroll: true });
    requestAnimationFrame(() => ctx.jumpInput.focus({ preventScroll: true }));
  }

  function saltarAEjercicio(ctx, id) {
    if (ctx.jumpDialog?.open) ctx.jumpDialog.close();
    abrirEjercicio(ctx, id, { limpiarFiltros: true });
  }

  function renderLista(ctx) {
    const q = normalizar(ctx.query.trim());
    const filtro = ctx.filter;

    const visibles = ctx.items.filter((ej) => {
      const done = state.completed.has(String(ej.id));
      if (filtro === 'pendientes' && done) return false;
      if (filtro === 'completados' && !done) return false;
      if (!q) return true;
      const texto = normalizar(
        `${ej.numero ?? ''} ${ej.titulo ?? ''} ${ej.instruccion ?? ''} ${ej.tareaTexto ?? ''}`,
      );
      return texto.includes(q);
    });

    ctx.visibleCount = visibles.length;
    ctx.visibles = visibles;
    if (ctx.abiertoId && !visibles.some((ej) => String(ej.id) === ctx.abiertoId)) {
      ctx.abiertoId = null;
    }
    ctx.listEl.innerHTML = visibles.length
      ? visibles.map((ej) => tarjetaEjercicioHtml(ej, String(ej.id) === ctx.abiertoId)).join('')
      : emptyListHtml();

    ctx.listEl.querySelectorAll('.task-text').forEach(decorarTarea);
    if (ctx.abiertoId) montarDetalle(ctx, ctx.abiertoId);

    const total = ctx.items.length;
    const filtrando = Boolean(ctx.query.trim()) || filtro !== 'todos';
    ctx.resultsInfo.textContent =
      !filtrando || visibles.length === total
        ? pluralEjercicios(total)
        : t('results.filtered', { shown: visibles.length, total: pluralEjercicios(total) });
    ctx.resetBtn.hidden = !filtrando;

    actualizarContadoresFiltros(ctx);
  }

  function actualizarContadoresFiltros(ctx) {
    const total = ctx.items.length;
    let done = 0;
    for (const ej of ctx.items) {
      if (state.completed.has(String(ej.id))) done += 1;
    }
    ctx.countTodos.textContent = String(total);
    ctx.countPendientes.textContent = String(Math.max(0, total - done));
    ctx.countCompletados.textContent = String(done);
  }

  function actualizarProgresoSeccion(ctx) {
    const total = getTotalCategoria(ctx.categoria);
    const done = getCompletadosCategoria(ctx.categoria);
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

    ctx.progressCount.textContent = `${done} / ${total}`;
    ctx.progressFill.style.width = `${pct}%`;
    ctx.progressTrack.setAttribute('aria-valuenow', String(done));
    ctx.progressTrack.setAttribute('aria-valuemax', String(total));
    ctx.progressSub.textContent = progressSubText(done, total);
  }

  function actualizarBotonesFiltro(ctx) {
    for (const btn of ctx.filterBtns) {
      const activo = btn.dataset.filter === ctx.filter;
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-pressed', String(activo));
    }
  }

  function resetFiltros(ctx, enfocar = true) {
    ctx.query = '';
    ctx.filter = 'todos';
    ctx.searchInput.value = '';
    ctx.clearBtn.hidden = true;
    actualizarBotonesFiltro(ctx);
    renderLista(ctx);
    if (enfocar) ctx.searchInput.focus({ preventScroll: true });
  }

  const SPEAKER_RE =
    /^((?:Kandidat(?:in)?|TN|Person|Sprecher(?:in)?|Prüfer(?:in)?|Moderator(?:in)?)\s*[A-Z0-9]{0,3})\s*:\s*(.*)$/i;

  function construirTranscripcion(texto) {
    const frag = document.createDocumentFragment();
    let saltoAntes = true;

    for (const rawLine of String(texto).split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) {
        saltoAntes = true;
        continue;
      }

      const p = document.createElement('p');
      const m = line.match(SPEAKER_RE);
      const turno = saltoAntes ? ' turn-break' : '';

      if (m) {
        const strong = document.createElement('strong');
        strong.className = 'speaker';
        strong.textContent = `${m[1]}:`;
        p.appendChild(strong);

        const resto = m[2];
        if (resto) {
          p.appendChild(document.createTextNode(` ${resto}`));
          p.className = `transcript-line${turno}`;
        } else {
          p.className = `transcript-speaker${turno}`;
        }
      } else {
        p.className = `transcript-line${turno}`;
        p.textContent = line;
      }

      frag.appendChild(p);
      saltoAntes = false;
    }

    return frag;
  }

  function bindSeccion(app, ctx) {
    ctx.searchInput.addEventListener('input', () => {
      ctx.query = ctx.searchInput.value;
      ctx.clearBtn.hidden = ctx.query.length === 0;
      renderLista(ctx);
    });

    ctx.clearBtn.addEventListener('click', () => {
      ctx.searchInput.value = '';
      ctx.query = '';
      ctx.clearBtn.hidden = true;
      renderLista(ctx);
      ctx.searchInput.focus();
    });

    for (const btn of ctx.filterBtns) {
      btn.addEventListener('click', () => {
        if (ctx.filter === btn.dataset.filter) return;
        ctx.filter = btn.dataset.filter;
        actualizarBotonesFiltro(ctx);
        renderLista(ctx);
      });
    }

    ctx.resetBtn.addEventListener('click', () => resetFiltros(ctx));

    ctx.listEl.addEventListener('click', (event) => {
      if (event.target.closest('[data-reset-inline]')) {
        resetFiltros(ctx);
        return;
      }
      const nextBtn = event.target.closest('[data-next-exercise]');
      if (nextBtn) {
        const detail = nextBtn.closest('[data-detail-for]');
        if (detail) siguienteEjercicio(ctx, detail.dataset.detailFor);
        return;
      }
      const toggle = event.target.closest('[data-toggle-card]');
      if (!toggle) return;
      const card = toggle.closest('.exercise-card');
      if (!card) return;
      const id = card.dataset.id;
      if (ctx.abiertoId === id) montarDetalle(ctx, null);
      else montarDetalle(ctx, id);
    });

    ctx.jumpBtn?.addEventListener('click', () => abrirJump(ctx));
    ctx.jumpDialog?.addEventListener('click', (event) => {
      if (event.target === ctx.jumpDialog) ctx.jumpDialog.close();
    });
    ctx.jumpDialog?.querySelector('[data-jump-close]')?.addEventListener('click', () => ctx.jumpDialog.close());
    ctx.jumpInput?.addEventListener('input', () => pintarResultadosJump(ctx));
    ctx.jumpInput?.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      const first = ctx.jumpResults.querySelector('[data-jump-id]');
      if (first) saltarAEjercicio(ctx, first.dataset.jumpId);
    });
    ctx.jumpResults?.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-jump-id]');
      if (btn) saltarAEjercicio(ctx, btn.dataset.jumpId);
    });
    ctx.jumpDialog?.querySelector('[data-jump-next-pending]')?.addEventListener('click', () => {
      const id = siguientePendiente(ctx);
      if (id) saltarAEjercicio(ctx, id);
      else {
        ctx.jumpHint.textContent = t('jump.allDone');
        ctx.jumpHint.classList.add('is-warning');
      }
    });
    ctx.jumpDialog?.querySelector('[data-jump-random]')?.addEventListener('click', () => {
      if (!ctx.items.length) return;
      let pool = ctx.items;
      if (pool.length > 1 && ctx.abiertoId) {
        pool = pool.filter((ej) => String(ej.id) !== ctx.abiertoId);
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) saltarAEjercicio(ctx, String(pick.id));
    });
    ctx.toTopBtn?.addEventListener('click', () => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
    ctx.actualizarBotonArriba?.();

    ctx.listEl.addEventListener('change', (event) => {
      const checkbox = event.target.closest('input[data-done]');
      if (!checkbox) return;
      const detail = checkbox.closest('[data-detail-for]');
      const id = detail?.dataset.detailFor;
      if (!id) return;
      const done = checkbox.checked;

      if (done) state.completed.add(id);
      else state.completed.delete(id);
      guardarCompletados();

      const card = Array.from(ctx.listEl.querySelectorAll('.exercise-card')).find((c) => c.dataset.id === id);
      card?.classList.toggle('is-done', done);
      checkbox.closest('.done-toggle')?.classList.toggle('is-checked', done);
      actualizarProgresoSeccion(ctx);

      if (ctx.filter !== 'todos') renderLista(ctx);
      else actualizarContadoresFiltros(ctx);
    });

    // Los eventos «error» de <audio> no burbujean: se capturan en fase de captura.
    ctx.listEl.addEventListener(
      'error',
      (event) => {
        if (event.target instanceof HTMLAudioElement) {
          event.target.closest('.audio-wrap')?.classList.add('is-error');
        }
      },
      true,
    );

    // Cargar la transcripción de forma perezosa al abrir el desplegable.
    ctx.listEl.addEventListener(
      'toggle',
      (event) => {
        const details = event.target;
        if (!(details instanceof HTMLDetailsElement) || !details.matches('[data-transcript]')) return;
        if (!details.open) return;

        const body = details.querySelector('[data-transcript-body]');
        if (!body || body.dataset.loaded === '1') return;

        const contenedor = details.closest('[data-detail-for], .exercise-card');
        const id = contenedor?.dataset.detailFor || contenedor?.dataset.id || '';
        const ej = state.ejerciciosPorId.get(id);
        if (!ej?.transcripcion) return;

        body.replaceChildren(construirTranscripcion(ej.transcripcion));
        body.dataset.loaded = '1';
      },
      true,
    );
  }

  // ---------- Router ----------

  function parseRoute() {
    const raw = (location.hash || '').replace(/^#/, '');
    const path = raw.split('?')[0].replace(/\/+$/, '') || '/';

    if (path === '/') return { name: 'home' };
    if (path === '/sprechen') return { name: 'sprechen' };

    const m = path.match(/^\/sprechen\/([a-z0-9-]+)$/);
    if (m) {
      const parte = PARTES.find((p) => p.id === m[1]);
      if (parte && parte.habilitada) return { name: 'seccion', categoria: parte.id };
    }
    return { name: 'notfound' };
  }

  function actualizarNav(route) {
    const nav = document.querySelector('[data-site-nav]');
    if (!nav) return;
    const sep = '<span class="nav-sep" aria-hidden="true">›</span>';
    if (route.name === 'seccion') {
      const parte = PARTES.find((p) => p.id === route.categoria);
      const label = parte ? parte.nombre : '';
      nav.innerHTML = `<a href="#/sprechen" class="nav-link nav-parent">${escapeHtml(t('nav.sprechen'))}</a>${sep}<span class="nav-current" aria-current="page">${escapeHtml(label)}</span>`;
      return;
    }
    const activo = route.name === 'sprechen';
    nav.innerHTML = `<a href="#/sprechen" class="nav-link${activo ? ' is-active' : ''}"${activo ? ' aria-current="page"' : ''}>${escapeHtml(t('nav.sprechen'))}</a>`;
  }

  let renderSeq = 0;

  async function render({ scroll = true } = {}) {
    const seq = ++renderSeq;
    const route = parseRoute();
    const app = document.getElementById('app');
    if (!app) return;

    actualizarNav(route);
    if (scroll) window.scrollTo({ top: 0, behavior: 'auto' });

    if (route.name === 'notfound') {
      state.ctxActual = null;
      document.title = t('notfound.docTitle');
      app.innerHTML = notFoundHtml();
      return;
    }

    if (!state.data) {
      app.innerHTML = loadingHtml();
      try {
        await cargarDatos();
      } catch (error) {
        if (seq !== renderSeq) return;
        state.ctxActual = null;
        document.title = t('error.docTitle');
        app.innerHTML = errorHtml(error);
        app.querySelector('[data-retry]')?.addEventListener('click', () => {
          state.loadingPromise = null;
          render({ scroll: false });
        });
        return;
      }
      if (seq !== renderSeq) return;
    }

    if (route.name === 'home') {
      state.ctxActual = null;
      document.title = t('title.home');
      app.innerHTML = homeViewHtml();
      return;
    }

    if (route.name === 'sprechen') {
      state.ctxActual = null;
      document.title = t('title.sprechen');
      app.innerHTML = sprechenViewHtml();
      return;
    }

    if (route.name === 'seccion') {
      const parte = PARTES.find((p) => p.id === route.categoria);
      if (!parte) {
        state.ctxActual = null;
        document.title = t('notfound.docTitle');
        app.innerHTML = notFoundHtml();
        return;
      }
      document.title = t('title.section', { name: parte.nombre });
      app.innerHTML = seccionViewHtml(parte);
      const ctx = crearContexto(app, parte);
      if (state.restaurarFiltro && state.restaurarFiltro.categoria === parte.id) {
        ctx.query = state.restaurarFiltro.query;
        ctx.filter = state.restaurarFiltro.filter;
        ctx.abiertoId = state.restaurarFiltro.abiertoId ?? null;
        ctx.searchInput.value = ctx.query;
        ctx.clearBtn.hidden = ctx.query.length === 0;
      }
      state.restaurarFiltro = null;
      state.ctxActual = ctx;
      bindSeccion(app, ctx);
      actualizarBotonesFiltro(ctx);
      renderLista(ctx);
    }
  }

  function init() {
    actualizarTextosEstaticos();
    bindIdioma();

    const skip = document.querySelector('.skip-link');
    skip?.addEventListener('click', (event) => {
      event.preventDefault();
      const main = document.getElementById('contenido');
      main?.focus({ preventScroll: false });
      main?.scrollIntoView({ block: 'start' });
    });

    window.addEventListener('hashchange', () => render());

    let scrollRaf = 0;
    window.addEventListener(
      'scroll',
      () => {
        if (!state.ctxActual || scrollRaf) return;
        scrollRaf = requestAnimationFrame(() => {
          scrollRaf = 0;
          state.ctxActual?.actualizarBotonArriba?.();
        });
      },
      { passive: true },
    );
    window.addEventListener('resize', () => state.ctxActual?.actualizarBotonArriba?.());

    render({ scroll: false });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
