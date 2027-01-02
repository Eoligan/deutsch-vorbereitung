(() => {
  'use strict';

  const STORAGE_KEY = 'dv-completados-v1';
  const STORAGE_KEY_IDIOMA = 'dv-idioma-v1';
  const STORAGE_KEY_TRADUCCION = 'dv-traduccion-idioma-v1';
  const IDIOMA_DEFECTO = 'de';
  const IDIOMAS = ['de', 'es', 'uk'];
  const IDIOMAS_TRADUCCION = ['es', 'uk'];
  const TRADUCCION_DEFECTO = 'es';
  const CATEGORIAS_TRADUCCION = ['diskussion', 'problemlosung'];
  const APP_TITLE = 'Deutsch B2 Beruf';

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.2 4.2L19 7"/></svg>',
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
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V5"/><path d="M7 9l5-5 5 5"/><path d="M5 20h14"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10.3 5 8 4.2 4 4.5v14c4-.3 6.3.5 8 2 1.7-1.5 4-2.3 8-2v-14c-4-.3-6.3.5-8 2z"/><path d="M12 6.5v14"/></svg>',
    headphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="2"/><rect x="17" y="14" width="4" height="6" rx="2"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    notes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7"/><path d="M9 16h7"/></svg>',
    puzzle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6v2.2a1.8 1.8 0 1 0 3.6 0H20v5.4h-2.2a1.8 1.8 0 1 0 0 3.6H20V20H4v-4.8h2.2a1.8 1.8 0 1 0 0-3.6H4V4h5z"/></svg>',
    feather: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4c-6 0-12 6-12 12v4"/><path d="M8 16c4 0 8-4 8-8"/><path d="M4 20l6-6"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9L12 2.5z"/></svg>',
    vocab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/><path d="M7 8h1.5M7 11h1.5M15.5 8H17M15.5 11H17"/></svg>',
  };

  // Modalidades (partes de la prueba B2 Beruf). «Sprechen» es la favorita.
  const GRUPOS = [
    { id: 'sprechen', titulo: 'Sprechen', icon: 'mic', key: 'group.sprechen.desc', hub: true, favorito: true },
    { id: 'lesen', titulo: 'Lesen', icon: 'book', key: 'group.lesen.desc', hub: true },
    { id: 'hoeren', titulo: 'Hören', icon: 'headphones', key: 'group.hoeren.desc', hub: true },
    { id: 'lesen-schreiben', titulo: 'Lesen und Schreiben', icon: 'pen', key: 'group.lesen-schreiben.desc', hub: false },
    { id: 'hoeren-schreiben', titulo: 'Hören und Schreiben', icon: 'notes', key: 'group.hoeren-schreiben.desc', hub: false },
    { id: 'sprachbausteine', titulo: 'Sprachbausteine', icon: 'puzzle', key: 'group.sprachbausteine.desc', hub: true },
    { id: 'schreiben', titulo: 'Schreiben', icon: 'feather', key: 'group.schreiben.desc', hub: false },
    { id: 'wortschatz', titulo: 'Wortschatz', icon: 'vocab', key: 'group.wortschatz.desc', hub: false },
  ];

  const PARTES = [
    // Sprechen
    {
      id: 'praesentation',
      grupo: 'sprechen',
      tipo: 'sprechen',
      teil: 1,
      titulo: 'Präsentation',
      subtitulo: '',
      nombre: 'Präsentation',
      habilitada: true,
      descripcionKey: 'part.praesentation.desc',
      duracionKey: null,
    },
    {
      id: 'diskussion',
      grupo: 'sprechen',
      tipo: 'sprechen',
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
      grupo: 'sprechen',
      tipo: 'sprechen',
      teil: 3,
      titulo: 'Problemlösung',
      subtitulo: '(Dialoge)',
      nombre: 'Problemlösung (Dialoge)',
      habilitada: true,
      descripcionKey: 'part.problemlosung.desc',
      duracionKey: 'part.duration4',
    },
    // Lesen
    ...[1, 2, 3, 4].map((n) => ({
      id: `lesen-${n}`,
      grupo: 'lesen',
      tipo: 'lesen',
      teil: n,
      titulo: 'Lesen',
      subtitulo: `Teil ${n}`,
      nombre: `Lesen Teil ${n}`,
      habilitada: true,
      descripcionKey: 'sec.lesen.desc',
      duracionKey: null,
    })),
    // Hören
    ...[1, 2, 3, 4].map((n) => ({
      id: `hoeren-${n}`,
      grupo: 'hoeren',
      tipo: 'hoeren',
      teil: n,
      titulo: 'Hören',
      subtitulo: `Teil ${n}`,
      nombre: `Hören Teil ${n}`,
      habilitada: true,
      descripcionKey: 'sec.hoeren.desc',
      duracionKey: null,
    })),
    // Lesen und Schreiben
    {
      id: 'lesen-schreiben',
      grupo: 'lesen-schreiben',
      tipo: 'lesen-schreiben',
      teil: null,
      titulo: 'Lesen und Schreiben',
      subtitulo: '',
      nombre: 'Lesen und Schreiben',
      habilitada: true,
      descripcionKey: 'sec.lesen-schreiben.desc',
      duracionKey: null,
    },
    // Hören und Schreiben
    {
      id: 'hoeren-schreiben',
      grupo: 'hoeren-schreiben',
      tipo: 'hoeren-schreiben',
      teil: null,
      titulo: 'Hören und Schreiben',
      subtitulo: '',
      nombre: 'Hören und Schreiben',
      habilitada: true,
      descripcionKey: 'sec.hoeren-schreiben.desc',
      duracionKey: null,
    },
    // Sprachbausteine
    ...[1, 2].map((n) => ({
      id: `sprachbausteine-${n}`,
      grupo: 'sprachbausteine',
      tipo: 'sprachbausteine',
      teil: n,
      titulo: 'Sprachbausteine',
      subtitulo: `Teil ${n}`,
      nombre: `Sprachbausteine Teil ${n}`,
      habilitada: true,
      descripcionKey: 'sec.sprachbausteine.desc',
      duracionKey: null,
    })),
    // Schreiben
    {
      id: 'schreiben',
      grupo: 'schreiben',
      tipo: 'schreiben',
      teil: null,
      titulo: 'Schreiben',
      subtitulo: '',
      nombre: 'Schreiben',
      habilitada: true,
      descripcionKey: 'sec.schreiben.desc',
      duracionKey: null,
    },
    // Wortschatz
    {
      id: 'wortschatz',
      grupo: 'wortschatz',
      tipo: 'wortschatz',
      teil: null,
      titulo: 'Wortschatz B2',
      subtitulo: '',
      nombre: 'Wortschatz B2',
      habilitada: true,
      descripcionKey: 'sec.wortschatz.desc',
      duracionKey: null,
    },
  ];

  const BARRAS_HOME = [34, 58, 42, 78, 52, 96, 68, 48, 86, 40, 66, 90, 54, 32];

  const state = {
    indice: null,
    indicePromise: null,
    categoriasPromesas: new Map(),
    categoriasCargadas: new Set(),
    ejerciciosPorId: new Map(),
    ejerciciosPorCategoria: new Map(),
    completed: loadCompleted(),
    lang: loadIdioma(),
    traduccionIdioma: loadIdiomaTraduccion(),
    traduccionesCache: new Map(),
    ctxActual: null,
    restaurarFiltro: null,
  };

  const traduccionUI = {
    abiertoId: null,
    tareaVisible: false,
    transcripcionTraducida: false,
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

  function loadIdiomaTraduccion() {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY_TRADUCCION);
      if (guardado && IDIOMAS_TRADUCCION.includes(guardado)) return guardado;
    } catch {
      /* localStorage no disponible */
    }
    return TRADUCCION_DEFECTO;
  }

  function guardarIdiomaTraduccion() {
    try {
      localStorage.setItem(STORAGE_KEY_TRADUCCION, state.traduccionIdioma);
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
    const seccion = state.indice?.secciones?.[categoria];
    if (seccion && Number.isFinite(Number(seccion.total))) return Number(seccion.total);
    return getLista(categoria).length;
  }

  function getCompletadosCategoria(categoria) {
    const ids = state.indice?.secciones?.[categoria]?.ids;
    if (Array.isArray(ids)) {
      let n = 0;
      for (const id of ids) {
        if (state.completed.has(String(id))) n += 1;
      }
      return n;
    }
    let n = 0;
    for (const ej of getLista(categoria)) {
      if (state.completed.has(String(ej.id))) n += 1;
    }
    return n;
  }

  function getGrupo(id) {
    return GRUPOS.find((g) => g.id === id) ?? null;
  }

  function getPartesGrupo(grupoId, { incluirDeshabilitadas = false } = {}) {
    return PARTES.filter((p) => p.grupo === grupoId && (incluirDeshabilitadas || p.habilitada));
  }

  function getGrupoDeParte(parte) {
    return parte ? getGrupo(parte.grupo) : null;
  }

  function getGlobalGrupo(grupoId) {
    let total = 0;
    let done = 0;
    for (const parte of getPartesGrupo(grupoId)) {
      total += getTotalCategoria(parte.id);
      done += getCompletadosCategoria(parte.id);
    }
    return { total, done };
  }

  function getGlobal() {
    let total = 0;
    let done = 0;
    for (const grupo of GRUPOS) {
      const g = getGlobalGrupo(grupo.id);
      total += g.total;
      done += g.done;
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

  function cargarIndice() {
    if (state.indice) return Promise.resolve(state.indice);
    if (state.indicePromise) return state.indicePromise;

    state.indicePromise = (async () => {
      const res = await fetch('./data/indice.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || typeof data.secciones !== 'object' || !data.secciones) {
        throw new Error('El índice de datos no tiene el formato esperado.');
      }
      state.indice = data;
      return data;
    })();

    state.indicePromise.catch(() => {
      state.indicePromise = null;
    });
    return state.indicePromise;
  }

  function cargarCategoria(categoria) {
    if (state.categoriasCargadas.has(categoria)) return Promise.resolve(getLista(categoria));
    if (state.categoriasPromesas.has(categoria)) return state.categoriasPromesas.get(categoria);

    const promesa = (async () => {
      const indice = await cargarIndice();
      const version = encodeURIComponent(indice.version ?? '');
      const res = await fetch(`./data/ejercicios/${encodeURIComponent(categoria)}.json?v=${version}`, { cache: 'default' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('El archivo de la sección no tiene el formato esperado.');

      const lista = [];
      for (const ej of data) {
        const id = String(ej.id);
        if (!ej.categoria) ej.categoria = categoria;
        state.ejerciciosPorId.set(id, ej);
        lista.push(ej);
      }
      lista.sort(compararEjercicios);
      state.ejerciciosPorCategoria.set(categoria, lista);
      state.categoriasCargadas.add(categoria);
      return lista;
    })();

    state.categoriasPromesas.set(categoria, promesa);
    promesa.then(
      () => state.categoriasPromesas.delete(categoria),
      () => state.categoriasPromesas.delete(categoria),
    );
    return promesa;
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

  function modalityMiniHtml(grupo, indice) {
    const { total, done } = getGlobalGrupo(grupo.id);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return `<a class="modality-mini" href="#/${escapeHtml(grupo.id)}" style="--delay:${indice * 60}ms">
      <span class="modality-mini-icon" aria-hidden="true">${ICONS[grupo.icon] ?? ICONS.book}</span>
      <span class="modality-mini-body">
        <span class="modality-mini-top">
          <span class="modality-mini-title">${escapeHtml(grupo.titulo)}</span>
          <span class="modality-mini-count">${escapeHtml(pluralEjercicios(total))}</span>
        </span>
        <span class="modality-mini-desc">${escapeHtml(t(grupo.key))}</span>
        <span class="modality-mini-progress">
          ${progressTrackHtml(done, total, t('progress.sectionAria', { name: grupo.titulo }))}
          <span class="modality-mini-pct">${done} / ${total} · ${pct}%</span>
        </span>
      </span>
      <span class="modality-mini-arrow" aria-hidden="true">${ICONS.arrowRight}</span>
    </a>`;
  }

  function homeViewHtml() {
    const sprechen = getGlobalGrupo('sprechen');
    const { total, done } = sprechen;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const barras = BARRAS_HOME.map(
      (h, i) => `<span style="--h:${h}%;--d:${(i * 0.09).toFixed(2)}s"></span>`,
    ).join('');
    const otros = GRUPOS.filter((g) => g.id !== 'sprechen');

    return `<section class="view home-view">
      <div class="hero">
        <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>${escapeHtml(t('home.eyebrow'))}</p>
        <h1 class="hero-title">Deutsch <span class="gradient-text">B2 Beruf</span></h1>
        <p class="hero-sub">${escapeHtml(t('home.sub'))}</p>
      </div>

      <a class="modality-card is-favorite" href="#/sprechen" aria-label="${escapeHtml(`${t('home.favorite')}: ${t('home.modalityAria')}`)}">
        <span class="modality-bars" aria-hidden="true">${barras}</span>
        <span class="modality-icon" aria-hidden="true">${ICONS.mic}</span>
        <span class="modality-body">
          <span class="modality-kicker"><span class="favorite-star" aria-hidden="true">${ICONS.star}</span>${escapeHtml(t('home.kicker'))}</span>
          <span class="modality-title">Sprechen</span>
          <span class="modality-desc">${escapeHtml(t('home.modalityDesc', { cantidad: pluralEjercicios(total) }))}</span>
          <span class="modality-progress">
            <span class="modality-progress-head">
              <span>${escapeHtml(t('progress.doneHead', { done, total }))}</span>
              <span>${pct}%</span>
            </span>
            ${progressTrackHtml(done, total, t('progress.globalAria', { name: 'Sprechen' }))}
          </span>
        </span>
        <span class="modality-cta">
          <span>${escapeHtml(t('home.cta'))}</span>
          <span class="cta-arrow" aria-hidden="true">${ICONS.arrowRight}</span>
        </span>
      </a>

      <div class="others-head">
        <h2>${escapeHtml(t('home.othersTitle'))}</h2>
        <p>${escapeHtml(t('home.othersSub'))}</p>
      </div>
      <div class="modalities-grid">
        ${otros.map((g, i) => modalityMiniHtml(g, i)).join('')}
      </div>

      <div class="progress-tools">
        <div class="progress-tools-text">
          <h2>${escapeHtml(t('progressTools.title'))}</h2>
          <p>${escapeHtml(t('progressTools.desc'))}</p>
        </div>
        <div class="progress-tools-actions">
          <button type="button" class="btn-secondary progress-tool-btn" data-export-progress>${ICONS.download}${escapeHtml(t('progressTools.export'))}</button>
          <button type="button" class="btn-secondary progress-tool-btn" data-import-progress>${ICONS.upload}${escapeHtml(t('progressTools.import'))}</button>
          <input type="file" accept="application/json,.json" data-import-input hidden>
        </div>
        <p class="progress-tools-status" data-progress-status role="status" aria-live="polite"></p>
      </div>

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

    return `<a class="part-card" href="#/${escapeHtml(parte.grupo)}/${escapeHtml(parte.id)}" style="--delay:${indice * 70}ms">
      <div class="part-top">
        <span class="part-teil">${escapeHtml(parte.teil ? t('part.teil', { n: parte.teil }) : t('part.practice'))}</span>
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

  function grupoViewHtml(grupo) {
    const esSprechen = grupo.id === 'sprechen';
    const secciones = getPartesGrupo(grupo.id, { incluirDeshabilitadas: esSprechen });
    const sub = esSprechen ? t('sprechen.sub') : t(grupo.key);
    const tip = esSprechen
      ? `<aside class="tip-panel">
          <span class="tip-icon" aria-hidden="true">${ICONS.spark}</span>
          <div>
            <h2>${escapeHtml(t('sprechen.tipTitle'))}</h2>
            <p>${escapeHtml(t('sprechen.tipBody'))}</p>
          </div>
        </aside>`
      : '';
    return `<section class="view sprechen-view" data-grupo="${escapeHtml(grupo.id)}">
      <header class="view-head">
        <p class="eyebrow">${escapeHtml(t('home.eyebrow'))}</p>
        <h1>${escapeHtml(grupo.titulo)}</h1>
        <p class="view-sub">${escapeHtml(sub)}</p>
      </header>
      <div class="parts-grid">
        ${secciones.map((parte, i) => parteCardHtml(parte, i)).join('')}
      </div>
      ${tip}
    </section>`;
  }

  function seccionViewHtml(parte) {
    const total = getTotalCategoria(parte.id);
    const done = getCompletadosCategoria(parte.id);
    const items = getLista(parte.id).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const grupo = getGrupoDeParte(parte);
    const eyebrow = parte.teil && grupo
      ? t('section.eyebrow', { grupo: grupo.titulo, teil: t('part.teil', { n: parte.teil }) })
      : grupo?.titulo ?? parte.titulo;

    return `<section class="view section-view" data-categoria="${parte.id}">
      <header class="section-head">
        <div class="section-heading">
          <p class="eyebrow">${escapeHtml(eyebrow)}</p>
          <h1>${escapeHtml(parte.titulo)}${parte.subtitulo ? ` <span class="title-soft">${escapeHtml(parte.subtitulo)}</span>` : ''}</h1>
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

  function audioWrapHtml(ej) {
    if (!ej.audioUrl) return '';
    return `<div class="audio-wrap">
      <audio controls preload="none" src="${escapeHtml(ej.audioUrl)}" aria-label="${escapeHtml(t('exercise.audioAria', { title: ej.titulo }))}"></audio>
      <p class="audio-error">${escapeHtml(t('exercise.audioError'))} <a href="${escapeHtml(ej.audioUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('exercise.audioOpen'))}</a></p>
    </div>`;
  }

  function audioHtml(ej) {
    return ej.audioUrl
      ? audioWrapHtml(ej)
      : `<span class="no-audio">${escapeHtml(t('exercise.noAudio'))}</span>`;
  }

  function botonesIdiomaTraduccionHtml() {
    return IDIOMAS_TRADUCCION.map((idioma) => {
      const etiqueta = idioma === 'uk' ? 'UA' : 'ES';
      const aria = t(idioma === 'uk' ? 'translation.langUk' : 'translation.langEs');
      return `<button type="button" class="translation-lang" data-traduccion-lang="${idioma}" aria-pressed="false" aria-label="${escapeHtml(aria)}" title="${escapeHtml(aria)}">${etiqueta}</button>`;
    }).join('');
  }

  function transcriptHtml(ej) {
    if (!ej.transcripcion) return '';
    const herramientas =
      CATEGORIAS_TRADUCCION.includes(ej.categoria)
        ? `<div class="transcript-tools" data-transcript-tools hidden>
            <div class="translation-langs transcript-langs" data-transcript-langs role="group" aria-label="${escapeHtml(t('translation.languageAria'))}" hidden>${botonesIdiomaTraduccionHtml()}</div>
            <button type="button" class="quiz-btn quiz-btn-ghost transcript-translate-btn" data-traduccion-transcripcion aria-pressed="false" hidden></button>
          </div>`
        : '';
    return `<details class="transcript" data-transcript>
      <summary>
        <span class="summary-text"><span class="when-closed">${escapeHtml(t('exercise.transcriptShow'))}</span><span class="when-open">${escapeHtml(t('exercise.transcriptHide'))}</span></span>
        ${ICONS.chevron}
      </summary>
      ${herramientas}
      <div class="transcript-body" data-transcript-body></div>
    </details>`;
  }

  function labelOpcion(op) {
    if (!op) return '';
    if (op.texto && op.etiqueta) return `${op.etiqueta}) ${op.texto}`;
    return op.texto || op.etiqueta || '';
  }

  function escaparRegex(texto) {
    return String(texto).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function preguntasHtml(ej, id) {
    if (!Array.isArray(ej.preguntas) || ej.preguntas.length === 0) return '';
    const safeId = escapeHtml(String(id));
    const items = ej.preguntas.map((p, qi) => {
      const num = escapeHtml(p.numero ?? String(qi + 1));
      const name = `q_${safeId}_${qi}`;
      const aria = escapeHtml(t('quiz.questionAria', { n: p.numero ?? qi + 1 }));
      let control = '';
      if (p.tipo === 'radio') {
        control = `<div class="quiz-options" role="radiogroup" aria-label="${aria}">${(p.opciones ?? [])
          .map((op, oi) => {
            const key = op.etiqueta
              ? `<span class="opt-key" aria-hidden="true">${escapeHtml(op.etiqueta)}</span>`
              : '';
            return `<label class="quiz-option" data-option-index="${oi}">
              <input type="radio" name="${name}" value="${oi}">
              <span class="quiz-radio" aria-hidden="true"></span>
              ${key}
              <span class="opt-text">${escapeHtml(op.texto ?? '')}</span>
            </label>`;
          })
          .join('')}</div>`;
      } else if (p.tipo === 'textarea') {
        control = `<textarea class="quiz-textarea" data-quiz-input rows="4" placeholder="${escapeHtml(t('quiz.answerPlaceholder'))}" aria-label="${aria}"></textarea>`;
      } else {
        control = `<input type="text" class="quiz-text-input" data-quiz-input placeholder="${escapeHtml(t('quiz.answerPlaceholder'))}" aria-label="${aria}" autocomplete="off">`;
      }

      const tieneSol = p.tipo === 'radio' && Number.isInteger(p.solucion);
      const soloExplicacion = p.tipo === 'radio' && !tieneSol && Boolean(p.explicacionHtml);
      const botonSolucion = tieneSol
        ? `<button type="button" class="quiz-btn quiz-btn-ghost" data-quiz-solution>${escapeHtml(t('quiz.solution'))}</button>`
        : soloExplicacion
          ? `<button type="button" class="quiz-btn quiz-btn-ghost" data-quiz-solution>${escapeHtml(t('quiz.explanation'))}</button>`
          : '';
      return `<div class="quiz-question" data-question-index="${qi}" data-solucion="${tieneSol ? p.solucion : ''}">
        <div class="quiz-question-head">
          <span class="quiz-num" aria-hidden="true">${num}</span>
          <div class="quiz-enunciado">${p.enunciadoHtml ?? ''}</div>
        </div>
        ${control}
        <div class="quiz-actions">
          <button type="button" class="quiz-btn" data-quiz-check>${escapeHtml(t('quiz.check'))}</button>
          ${botonSolucion}
        </div>
        <div class="quiz-feedback" data-quiz-feedback hidden></div>
        ${p.explicacionHtml ? `<div class="quiz-explanation" data-quiz-explanation hidden><h4>${escapeHtml(t('quiz.explanation'))}</h4><div class="quiz-explanation-body">${p.explicacionHtml}</div></div>` : ''}
      </div>`;
    }).join('');

    return `<div class="quiz" data-quiz>${items}</div>`;
  }

  function sprachbausteineHtml(ej) {
    let html = ej.tareaHtml ?? '';
    for (let i = 0; i < (ej.huecos ?? []).length; i += 1) {
      const h = ej.huecos[i];
      const numero = String(h.numero ?? i + 1);
      const options = [
        '<option value="">…</option>',
        ...(h.opciones ?? []).map((op, oi) => `<option value="${oi}">${escapeHtml(op)}</option>`),
      ].join('');
      const select = `<select class="blank-select" data-blank-select="${i}" aria-label="${escapeHtml(t('quiz.blank', { n: numero }))}">${options}</select>`;
      html = html.replace(new RegExp(`<span data-blank="${escaparRegex(numero)}"></span>`, 'g'), select);
    }

    const bloques = (ej.huecos ?? [])
      .map((h, i) =>
        h.explicacionHtml
          ? `<div class="quiz-explanation"><h4>${escapeHtml(t('quiz.blank', { n: h.numero ?? i + 1 }))}</h4><div class="quiz-explanation-body">${h.explicacionHtml}</div></div>`
          : '',
      )
      .filter(Boolean);
    const faltanExplicaciones = (ej.huecos ?? []).some((h) => !h.explicacionHtml);
    if (ej.explicacionGeneralHtml && (!bloques.length || faltanExplicaciones)) {
      bloques.push(`<div class="quiz-explanation"><h4>${escapeHtml(t('quiz.explanation'))}</h4><div class="quiz-explanation-body">${ej.explicacionGeneralHtml}</div></div>`);
    }

    return `<div class="task-text sb-text" data-sprachbausteine>${html}</div>
      <div class="quiz-actions sb-actions">
        <button type="button" class="quiz-btn" data-sb-check>${escapeHtml(t('quiz.check'))}</button>
        <button type="button" class="quiz-btn quiz-btn-ghost" data-sb-solution>${escapeHtml(t('quiz.solution'))}</button>
      </div>
      <div class="quiz-feedback" data-sb-feedback hidden></div>
      ${bloques.length ? `<div class="sb-explanations" data-sb-explanations hidden>${bloques.join('')}</div>` : ''}`;
  }

  function ejemploHtml(ej, { audio = false } = {}) {
    if (!ej.ejemploHtml) return '';
    return `<details class="example-block" data-example>
      <summary>
        <span class="summary-text"><span class="when-closed">${escapeHtml(t('example.show'))}</span><span class="when-open">${escapeHtml(t('example.hide'))}</span></span>
        ${ICONS.chevron}
      </summary>
      <div class="example-body">
        ${audio && ej.audioUrl ? `<div class="listening-audio">${audioWrapHtml(ej)}</div>` : ''}
        ${ej.ejemploTitulo ? `<h3 class="example-title">${escapeHtml(ej.ejemploTitulo)}</h3>` : ''}
        <div class="task-text example-content">${ej.ejemploHtml}</div>
      </div>
    </details>`;
  }

  function tareaSprechenHtml(ej) {
    const html = ej.tareaHtml ?? '';
    if (!ej.instruccion) return html;
    const cont = document.createElement('div');
    cont.innerHTML = html;
    const first = cont.firstElementChild;
    if (first && first.tagName === 'H3' && normalizar(first.textContent.trim()) === 'aufgabe') first.remove();
    const firstP = cont.firstElementChild;
    if (firstP && firstP.tagName === 'P' && normalizar(firstP.textContent.trim()) === normalizar(ej.instruccion)) firstP.remove();
    return cont.innerHTML.trim();
  }

  function contenidoDetalleHtml(ej, id, mostrarSiguiente = true) {
    const done = state.completed.has(String(id));
    const tipo = ej.tipo || 'sprechen';
    const esTraducible = tipo === 'sprechen' && CATEGORIAS_TRADUCCION.includes(ej.categoria);
    const doneId = `done-${id}`;
    const doneLabel = escapeHtml(t('exercise.done'));
    const instruccion = ej.instruccion
      ? `<label class="instruction-toggle${ej.categoria === 'diskussion' ? ' is-compact' : ''}${done ? ' is-checked' : ''}" for="${escapeHtml(doneId)}">
          <span class="exercise-instruction${ej.categoria === 'diskussion' ? ' is-compact' : ''}">${escapeHtml(ej.instruccion)}</span>
          <span class="instruction-toggle-action">
            <span class="checkbox" aria-hidden="true">${ICONS.check}</span>
            <span class="done-label">${doneLabel}</span>
          </span>
        </label>`
      : '';
    const botonErledigt = instruccion
      ? ''
      : `<label class="done-toggle${done ? ' is-checked' : ''}" for="${escapeHtml(doneId)}">
          <span class="checkbox" aria-hidden="true">${ICONS.check}</span>
          <span class="done-label">${doneLabel}</span>
        </label>`;
    const botonesIdioma = botonesIdiomaTraduccionHtml();
    let cuerpo = '';
    let audioEnAcciones = false;

    if (tipo === 'lesen') {
      cuerpo = `<div class="task-text reading-text">${ej.tareaHtml ?? ''}</div>${preguntasHtml(ej, id)}`;
    } else if (tipo === 'hoeren') {
      cuerpo = `${ej.audioUrl ? `<div class="listening-audio">${audioWrapHtml(ej)}</div>` : ''}${preguntasHtml(ej, id)}`;
    } else if (tipo === 'lesen-schreiben') {
      cuerpo = `<div class="task-text reading-text">${ej.tareaHtml ?? ''}</div>${preguntasHtml(ej, id)}${ejemploHtml(ej)}`;
    } else if (tipo === 'hoeren-schreiben') {
      cuerpo = `${ej.audioUrl ? `<div class="listening-audio">${audioWrapHtml(ej)}</div>` : ''}${preguntasHtml(ej, id)}`;
    } else if (tipo === 'sprachbausteine') {
      cuerpo = sprachbausteineHtml(ej);
    } else if (tipo === 'schreiben') {
      cuerpo = `<div class="task-text">${ej.tareaHtml ?? ''}</div>`;
      if (ej.ejemploHtml) cuerpo += ejemploHtml(ej, { audio: true });
      else if (ej.audioUrl) cuerpo += `<div class="listening-audio">${audioWrapHtml(ej)}</div>`;
    } else if (tipo === 'wortschatz') {
      cuerpo = preguntasHtml(ej, id);
    } else {
      // Sprechen (y respaldo para datos antiguos).
      cuerpo = `<div class="task-text sprechen-prompt">${tareaSprechenHtml(ej)}</div>`;
      if (esTraducible) {
        cuerpo += `<div class="task-translation-tools"><button type="button" class="quiz-btn quiz-btn-ghost translation-task-btn" data-traduccion-tarea aria-expanded="false" hidden></button></div>
          <div class="task-translation" data-task-translation hidden>
            <div class="translation-panel-head">
              <div class="translation-langs" role="group" aria-label="${escapeHtml(t('translation.languageAria'))}">${botonesIdioma}</div>
            </div>
            <div class="task-text" data-translation-task-body></div>
          </div>`;
      }
      audioEnAcciones = true;
    }

    const audioAcciones = audioEnAcciones ? audioHtml(ej) : '';

    return `<div class="exercise-body-top${instruccion ? ' has-instruction' : ''}">
        <input type="checkbox" class="done-input" id="${escapeHtml(doneId)}" data-done${done ? ' checked' : ''} aria-label="${doneLabel}">
        ${instruccion}
        ${botonErledigt}
      </div>

      ${cuerpo}
      ${transcriptHtml(ej)}

      <div class="exercise-actions">
        ${audioAcciones}
        <a class="source-link" href="${escapeHtml(ej.urlOriginal)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('exercise.sourceLink'))} ${ICONS.external}</a>
      </div>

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
      cierreDetalle: null,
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

  async function cargarTraduccion(idioma, categoria) {
    const clave = `${idioma}:${categoria}`;
    if (state.traduccionesCache.has(clave)) return state.traduccionesCache.get(clave);
    let mapa = null;
    try {
      const version = encodeURIComponent(state.indice?.version ?? '');
      const res = await fetch(`./data/traducciones/${idioma}/${categoria}.json?v=${version}`, { cache: 'default' });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.ejercicios === 'object' && data.ejercicios) mapa = data.ejercicios;
      }
    } catch {
      /* sin traducción disponible */
    }
    state.traduccionesCache.set(clave, mapa);
    return mapa;
  }

  function getTraduccion(ej) {
    if (!ej || !CATEGORIAS_TRADUCCION.includes(ej.categoria)) return null;
    const mapa = state.traduccionesCache.get(`${state.traduccionIdioma}:${ej.categoria}`);
    return mapa?.[String(ej.id)] ?? null;
  }

  function tieneAlgunaTranscripcionTraducida(ej) {
    if (!ej) return false;
    const porIdioma = state.indice?.transcripciones;
    if (!porIdioma) return false;
    const id = String(ej.id);
    const cat = String(ej.categoria || '');
    return Object.values(porIdioma).some(
      (porCategoria) => Array.isArray(porCategoria?.[cat]) && porCategoria[cat].includes(id),
    );
  }

  function aplicarTraduccionDetalle(detalle, ej) {
    if (!detalle || !ej) return;
    const tr = getTraduccion(ej);
    const btnTarea = detalle.querySelector('[data-traduccion-tarea]');
    const panelTarea = detalle.querySelector('[data-task-translation]');
    const bodyTarea = detalle.querySelector('[data-translation-task-body]');
    const toolsTrans = detalle.querySelector('[data-transcript-tools]');
    const langsTrans = detalle.querySelector('[data-transcript-langs]');
    const btnTrans = detalle.querySelector('[data-traduccion-transcripcion]');
    const bodyTrans = detalle.querySelector('[data-transcript-body]');

    if (!tr) {
      if (btnTarea) btnTarea.hidden = true;
      if (panelTarea) panelTarea.hidden = true;
      if (toolsTrans) toolsTrans.hidden = true;
      if (langsTrans) langsTrans.hidden = true;
      if (btnTrans) btnTrans.hidden = true;
      if (bodyTrans && bodyTrans.dataset.loaded === '1') {
        bodyTrans.replaceChildren(construirTranscripcion(ej.transcripcion));
      }
      return;
    }

    detalle.querySelectorAll('[data-traduccion-lang]').forEach((btn) => {
      const activo = btn.dataset.traduccionLang === state.traduccionIdioma;
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-pressed', String(activo));
    });

    const tieneTarea = Boolean(tr.tareaHtml);
    if (btnTarea) {
      btnTarea.hidden = !tieneTarea;
      if (tieneTarea) {
        btnTarea.textContent = t(traduccionUI.tareaVisible ? 'translation.hideTask' : 'translation.showTask');
        btnTarea.setAttribute('aria-expanded', String(traduccionUI.tareaVisible));
      }
    }
    if (panelTarea) {
      panelTarea.hidden = !(tieneTarea && traduccionUI.tareaVisible);
      if (tieneTarea && bodyTarea) {
        bodyTarea.innerHTML = tr.tareaHtml;
        decorarTarea(bodyTarea);
      }
    }

    const tieneTranscripcionOriginal = Boolean(ej.transcripcion);
    const tieneTraduccionTranscripcion = Boolean(tr.transcripcion && tieneTranscripcionOriginal);
    const hayTraduccionTranscripcion =
      tieneTranscripcionOriginal && tieneAlgunaTranscripcionTraducida(ej);
    if (toolsTrans) toolsTrans.hidden = !hayTraduccionTranscripcion;
    if (langsTrans) {
      langsTrans.hidden = !(
        hayTraduccionTranscripcion &&
        (traduccionUI.transcripcionTraducida || !tieneTraduccionTranscripcion)
      );
    }
    if (btnTrans) {
      btnTrans.hidden = !hayTraduccionTranscripcion;
      if (hayTraduccionTranscripcion) {
        const activa = tieneTraduccionTranscripcion && traduccionUI.transcripcionTraducida;
        btnTrans.disabled = !tieneTraduccionTranscripcion;
        btnTrans.textContent = t(activa ? 'translation.showTranscriptDe' : 'translation.translateTranscript');
        btnTrans.setAttribute('aria-pressed', String(activa));
      }
    }
    if (bodyTrans && bodyTrans.dataset.loaded === '1') {
      const texto =
        tieneTraduccionTranscripcion && traduccionUI.transcripcionTraducida
          ? tr.transcripcion
          : ej.transcripcion;
      bodyTrans.replaceChildren(construirTranscripcion(texto));
    }
  }

  function decorarTarea(el) {
    const first = el.firstElementChild;
    if (!first || first.tagName !== 'P') return;
    const texto = normalizar(first.textContent.trim());
    if (texto === 'aufgabe' || texto === 'tarea' || texto === 'завдання') {
      first.classList.add('task-kicker');
    }
  }

  const EASING_DETALLE = 'cubic-bezier(0.22, 0.8, 0.25, 1)';
  const DURACION_DETALLE = 220;
  const DURACION_CUERPO_DETALLE = 200;

  function cancelarCierreDetalle(ctx) {
    const cierre = ctx.cierreDetalle;
    if (!cierre) return;
    ctx.cierreDetalle = null;
    clearTimeout(cierre.timer);
    cierre.terminado = true;
    for (const anim of cierre.animaciones) {
      anim.onfinish = null;
      try {
        anim.cancel();
      } catch {}
    }
    cierre.detalle.remove();
  }

  function cerrarDetalleAnimado(ctx, card) {
    cancelarCierreDetalle(ctx);
    const id = card.dataset.id;
    const detalle = Array.from(ctx.listEl.querySelectorAll('.exercise-detail')).find(
      (el) => el.dataset.detailFor === id,
    );
    ctx.abiertoId = null;
    card.classList.remove('is-open');
    card.querySelector('[data-toggle-card]')?.setAttribute('aria-expanded', 'false');
    if (traduccionUI.abiertoId === id) {
      traduccionUI.abiertoId = null;
      traduccionUI.tareaVisible = false;
      traduccionUI.transcripcionTraducida = false;
    }
    if (!detalle) return;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof detalle.animate !== 'function') {
      detalle.remove();
      return;
    }

    const finalizar = () => {
      if (cierre.terminado) return;
      cierre.terminado = true;
      clearTimeout(cierre.timer);
      if (ctx.cierreDetalle === cierre) ctx.cierreDetalle = null;
      detalle.remove();
      for (const anim of cierre.animaciones) {
        anim.onfinish = null;
        try {
          anim.cancel();
        } catch {}
      }
    };

    const animaciones = [];
    const cierre = { detalle, animaciones, timer: 0, terminado: false };
    ctx.cierreDetalle = cierre;

    const alto = Math.round(detalle.getBoundingClientRect().height);
    detalle.style.overflow = 'hidden';
    if (alto > 0) {
      const animDetalle = detalle.animate(
        [{ height: `${alto}px` }, { height: '0px' }],
        { duration: DURACION_DETALLE, easing: EASING_DETALLE, fill: 'forwards' },
      );
      animDetalle.onfinish = finalizar;
      animaciones.push(animDetalle);
    }

    detalle.querySelector('.exercise-body')?.animate(
      [
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(-4px)' },
      ],
      { duration: DURACION_CUERPO_DETALLE, easing: EASING_DETALLE, fill: 'forwards' },
    );

    // Al eliminarse la fila del detalle también desaparece el hueco inferior
    // que el grid deja entre esa fila y la siguiente; se compensa a la vez.
    const gap = parseFloat(getComputedStyle(ctx.listEl).rowGap) || 0;
    if (gap > 0) {
      let siguiente = detalle.nextElementSibling;
      while (siguiente) {
        if (siguiente.classList.contains('exercise-card')) {
          const animTarjeta = siguiente.animate(
            [{ transform: 'translateY(0px)' }, { transform: `translateY(-${gap}px)` }],
            { duration: DURACION_DETALLE, easing: EASING_DETALLE, fill: 'forwards' },
          );
          animaciones.push(animTarjeta);
        }
        siguiente = siguiente.nextElementSibling;
      }
    }

    cierre.timer = setTimeout(finalizar, DURACION_DETALLE + 80);
  }

  function montarDetalle(ctx, id) {
    cancelarCierreDetalle(ctx);
    ctx.listEl.querySelectorAll('.exercise-detail').forEach((el) => el.remove());
    const cards = Array.from(ctx.listEl.querySelectorAll('.exercise-card'));
    for (const card of cards) {
      card.classList.remove('is-open');
      card.querySelector('[data-toggle-card]')?.setAttribute('aria-expanded', 'false');
    }
    ctx.abiertoId = null;
    const key = id ? String(id) : null;
    if (traduccionUI.abiertoId !== key) {
      traduccionUI.abiertoId = key;
      traduccionUI.tareaVisible = false;
      traduccionUI.transcripcionTraducida = false;
    }
    if (!key) return;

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

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && typeof detalle.animate === 'function') {
      const alto = Math.round(detalle.getBoundingClientRect().height);
      if (alto > 0) {
        detalle.style.overflow = 'hidden';
        const anim = detalle.animate(
          [{ height: '0px' }, { height: `${alto}px` }],
          { duration: 220, easing: 'cubic-bezier(0.22, 0.8, 0.25, 1)' }
        );
        const limpiar = () => {
          detalle.style.overflow = '';
        };
        anim.onfinish = limpiar;
        anim.oncancel = limpiar;
      }
      detalle.querySelector('.exercise-body')?.animate(
        [
          { opacity: 0, transform: 'translateY(-4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 200, easing: 'cubic-bezier(0.22, 0.8, 0.25, 1)' }
      );
    }

    if (CATEGORIAS_TRADUCCION.includes(ej.categoria)) {
      const idioma = state.traduccionIdioma;
      cargarTraduccion(idioma, ej.categoria).then(() => {
        if (detalle.isConnected && state.traduccionIdioma === idioma && traduccionUI.abiertoId === key) {
          aplicarTraduccionDetalle(detalle, ej);
        }
      });
    }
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

  function ajustarJumpViewport(ctx) {
    const dialog = ctx.jumpDialog;
    if (!dialog?.open) return;
    const vv = window.visualViewport;
    const altoVisual = vv ? vv.height : window.innerHeight;
    const topVisual = vv ? vv.offsetTop : 0;
    const bottom = Math.max(0, Math.round(window.innerHeight - (topVisual + altoVisual)));
    dialog.style.setProperty('--jump-vv-bottom', `${bottom}px`);
    dialog.style.setProperty('--jump-vv-height', `${Math.round(altoVisual)}px`);
  }

  function abrirJump(ctx) {
    if (!ctx.jumpDialog) return;
    ctx.jumpInput.value = '';
    ctx.jumpResults.innerHTML = '';
    ctx.jumpHint.textContent = t('jump.hint');
    ctx.jumpHint.classList.remove('is-warning');
    if (!ctx.jumpDialog.open) ctx.jumpDialog.showModal();

    const actualizar = () => ajustarJumpViewport(ctx);
    ctx.jumpViewportHandler?.();
    ctx.jumpViewportHandler = () => {
      window.visualViewport?.removeEventListener('resize', actualizar);
      window.visualViewport?.removeEventListener('scroll', actualizar);
      window.removeEventListener('resize', actualizar);
      clearTimeout(ctx.jumpViewportTimer);
    };
    window.visualViewport?.addEventListener('resize', actualizar);
    window.visualViewport?.addEventListener('scroll', actualizar);
    window.addEventListener('resize', actualizar);
    ctx.jumpViewportTimer = setTimeout(actualizar, 350);

    ajustarJumpViewport(ctx);
    ctx.jumpInput.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      ajustarJumpViewport(ctx);
      ctx.jumpInput.focus({ preventScroll: true });
    });
  }

  function saltarAEjercicio(ctx, id) {
    if (ctx.jumpDialog?.open) ctx.jumpDialog.close();
    abrirEjercicio(ctx, id, { limpiarFiltros: true });
  }

  function renderLista(ctx) {
    cancelarCierreDetalle(ctx);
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

  function manejarQuiz(btn) {
    const q = btn.closest('.quiz-question');
    const detail = btn.closest('[data-detail-for]');
    const ej = detail ? state.ejerciciosPorId.get(detail.dataset.detailFor) : null;
    if (!q || !ej) return;
    const qi = Number(q.dataset.questionIndex);
    const p = ej.preguntas?.[qi];
    if (!p) return;

    const fb = q.querySelector('[data-quiz-feedback]');
    const exp = q.querySelector('[data-quiz-explanation]');
    const labels = Array.from(q.querySelectorAll('.quiz-option'));
    const sol = Number.isInteger(p.solucion) ? p.solucion : null;
    const revelarExplicacion = () => {
      if (exp) exp.hidden = false;
    };
    const mostrarFeedback = (clase, texto) => {
      if (!fb) return;
      fb.hidden = false;
      fb.className = `quiz-feedback ${clase}`;
      fb.textContent = texto;
    };

    const textoSinSolucion = () => t(p.explicacionHtml ? 'quiz.noStaticSolutionExplanation' : 'quiz.noStaticSolution');

    if (btn.matches('[data-quiz-solution]')) {
      if (sol === null) {
        if (exp) {
          revelarExplicacion();
          mostrarFeedback('is-info', textoSinSolucion());
        }
        return;
      }
      labels.forEach((lab, i) => {
        lab.classList.remove('is-wrong');
        lab.classList.toggle('is-correct', i === sol);
      });
      mostrarFeedback('is-correct', `${t('quiz.solutionLabel')}: ${labelOpcion(p.opciones?.[sol])}`);
      revelarExplicacion();
      return;
    }

    if (p.tipo !== 'radio') {
      mostrarFeedback('is-info', textoSinSolucion());
      revelarExplicacion();
      return;
    }
    if (sol === null) {
      mostrarFeedback('is-info', textoSinSolucion());
      revelarExplicacion();
      return;
    }
    const selected = q.querySelector('input[type="radio"]:checked');
    if (!selected) {
      mostrarFeedback('is-info', t('quiz.selectOption'));
      return;
    }
    const elegida = Number(selected.value);
    labels.forEach((lab, i) => {
      lab.classList.remove('is-correct', 'is-wrong');
      if (i === sol) lab.classList.add('is-correct');
      if (i === elegida && elegida !== sol) lab.classList.add('is-wrong');
    });
    if (elegida === sol) {
      mostrarFeedback('is-correct', t('quiz.correct'));
    } else {
      mostrarFeedback('is-wrong', `${t('quiz.incorrect')} ${labelOpcion(p.opciones?.[sol])}`);
    }
    revelarExplicacion();
  }

  function manejarSprachbausteine(btn) {
    const detail = btn.closest('[data-detail-for]');
    const ej = detail ? state.ejerciciosPorId.get(detail.dataset.detailFor) : null;
    if (!detail || !ej?.huecos) return;
    const fb = detail.querySelector('[data-sb-feedback]');
    const exps = detail.querySelector('[data-sb-explanations]');
    const selects = Array.from(detail.querySelectorAll('[data-blank-select]'));
    const huecos = ej.huecos;

    if (btn.matches('[data-sb-solution]')) {
      for (const sel of selects) {
        const h = huecos[Number(sel.dataset.blankSelect)];
        if (h && Number.isInteger(h.solucion)) {
          sel.value = String(h.solucion);
          sel.classList.remove('is-wrong');
          sel.classList.add('is-correct');
        }
      }
      if (fb) fb.hidden = true;
      if (exps) exps.hidden = false;
      return;
    }

    let faltan = false;
    let correctas = 0;
    let totalConSolucion = 0;
    for (const sel of selects) {
      const h = huecos[Number(sel.dataset.blankSelect)];
      sel.classList.remove('is-correct', 'is-wrong');
      if (!h || !Number.isInteger(h.solucion)) continue;
      totalConSolucion += 1;
      if (sel.value === '') {
        faltan = true;
        continue;
      }
      if (Number(sel.value) === h.solucion) {
        sel.classList.add('is-correct');
        correctas += 1;
      } else {
        sel.classList.add('is-wrong');
      }
    }
    if (fb) {
      if (faltan) {
        fb.hidden = false;
        fb.className = 'quiz-feedback is-info';
        fb.textContent = t('quiz.fillAll');
      } else if (totalConSolucion > 0) {
        fb.hidden = false;
        fb.className = `quiz-feedback ${correctas === totalConSolucion ? 'is-correct' : 'is-wrong'}`;
        fb.textContent = t('quiz.correctCount', { correct: correctas, total: totalConSolucion });
      }
    }
    if (exps) exps.hidden = false;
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
      const quizBtn = event.target.closest('[data-quiz-check], [data-quiz-solution]');
      if (quizBtn) {
        manejarQuiz(quizBtn);
        return;
      }
      const sbBtn = event.target.closest('[data-sb-check], [data-sb-solution]');
      if (sbBtn) {
        manejarSprachbausteine(sbBtn);
        return;
      }
      const nextBtn = event.target.closest('[data-next-exercise]');
      if (nextBtn) {
        const detail = nextBtn.closest('[data-detail-for]');
        if (detail) siguienteEjercicio(ctx, detail.dataset.detailFor);
        return;
      }
      const langBtn = event.target.closest('[data-traduccion-lang]');
      if (langBtn) {
        const idioma = langBtn.dataset.traduccionLang;
        if (IDIOMAS_TRADUCCION.includes(idioma) && idioma !== state.traduccionIdioma) {
          state.traduccionIdioma = idioma;
          guardarIdiomaTraduccion();
          const detail = langBtn.closest('[data-detail-for]');
          const ej = detail ? state.ejerciciosPorId.get(detail.dataset.detailFor) : null;
          if (detail && ej) {
            cargarTraduccion(idioma, ej.categoria).then(() => {
              if (detail.isConnected && state.traduccionIdioma === idioma) {
                aplicarTraduccionDetalle(detail, ej);
              }
            });
          }
        }
        return;
      }
      const tareaBtn = event.target.closest('[data-traduccion-tarea]');
      if (tareaBtn) {
        const detail = tareaBtn.closest('[data-detail-for]');
        const ej = detail ? state.ejerciciosPorId.get(detail.dataset.detailFor) : null;
        if (detail && ej) {
          traduccionUI.tareaVisible = !traduccionUI.tareaVisible;
          aplicarTraduccionDetalle(detail, ej);
        }
        return;
      }
      const transBtn = event.target.closest('[data-traduccion-transcripcion]');
      if (transBtn) {
        const detail = transBtn.closest('[data-detail-for]');
        const ej = detail ? state.ejerciciosPorId.get(detail.dataset.detailFor) : null;
        if (detail && ej && getTraduccion(ej)?.transcripcion) {
          traduccionUI.transcripcionTraducida = !traduccionUI.transcripcionTraducida;
          aplicarTraduccionDetalle(detail, ej);
        }
        return;
      }
      const toggle = event.target.closest('[data-toggle-card]');
      if (!toggle) return;
      const card = toggle.closest('.exercise-card');
      if (!card) return;
      const id = card.dataset.id;
      if (ctx.abiertoId === id) cerrarDetalleAnimado(ctx, card);
      else montarDetalle(ctx, id);
    });

    ctx.jumpBtn?.addEventListener('click', () => abrirJump(ctx));
    ctx.jumpDialog?.addEventListener('close', () => {
      ctx.jumpViewportHandler?.();
      ctx.jumpViewportHandler = null;
    });
    ctx.jumpDialog?.addEventListener('focusin', () => {
      if (!ctx.jumpDialog?.open) return;
      requestAnimationFrame(() => ajustarJumpViewport(ctx));
      setTimeout(() => ajustarJumpViewport(ctx), 320);
    });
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
      const top = checkbox.closest('.exercise-body-top');
      top?.querySelectorAll('.done-toggle, .instruction-toggle').forEach((el) => el.classList.toggle('is-checked', done));
      if (top) {
        clearTimeout(top._tickTimer);
        top.classList.remove('is-marking');
        if (done) {
          void top.offsetWidth;
          top.classList.add('is-marking');
          top._tickTimer = setTimeout(() => top.classList.remove('is-marking'), 480);
        }
      }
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

        const tr = getTraduccion(ej);
        const usaTraduccion =
          traduccionUI.abiertoId === String(id) &&
          traduccionUI.transcripcionTraducida &&
          Boolean(tr?.transcripcion);
        body.replaceChildren(construirTranscripcion(usaTraduccion ? tr.transcripcion : ej.transcripcion));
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

    const segs = path.split('/').filter(Boolean);
    if (segs.length === 1) {
      const grupo = getGrupo(segs[0]);
      if (!grupo) return { name: 'notfound' };
      if (grupo.hub) return { name: 'grupo', grupo: grupo.id };
      const secciones = getPartesGrupo(grupo.id);
      if (secciones.length === 1) return { name: 'seccion', categoria: secciones[0].id };
      return { name: 'grupo', grupo: grupo.id };
    }

    if (segs.length === 2) {
      const grupo = getGrupo(segs[0]);
      const parte = PARTES.find((p) => p.id === segs[1] && p.grupo === segs[0] && p.habilitada);
      if (grupo && parte) return { name: 'seccion', categoria: parte.id };
    }
    return { name: 'notfound' };
  }

  function actualizarNav(route) {
    const nav = document.querySelector('[data-site-nav]');
    if (!nav) return;
    const sep = '<span class="nav-sep" aria-hidden="true">›</span>';
    const inicio = `<a href="#/" class="nav-link">${escapeHtml(t('nav.home'))}</a>`;
    if (route.name === 'seccion') {
      const parte = PARTES.find((p) => p.id === route.categoria);
      const grupo = getGrupoDeParte(parte);
      if (!parte || !grupo) {
        nav.innerHTML = '';
        return;
      }
      const secciones = getPartesGrupo(grupo.id);
      if (secciones.length > 1) {
        nav.innerHTML = `${inicio}${sep}<a href="#/${escapeHtml(grupo.id)}" class="nav-link nav-parent">${escapeHtml(grupo.titulo)}</a>${sep}<span class="nav-current" aria-current="page">${escapeHtml(parte.nombre)}</span>`;
      } else {
        nav.innerHTML = `${inicio}${sep}<a href="#/${escapeHtml(grupo.id)}" class="nav-link is-active" aria-current="page">${escapeHtml(grupo.titulo)}</a>`;
      }
      return;
    }
    if (route.name === 'grupo') {
      const grupo = getGrupo(route.grupo);
      const label = grupo ? grupo.titulo : '';
      nav.innerHTML = `${inicio}${sep}<a href="#/${escapeHtml(grupo?.id ?? '')}" class="nav-link is-active" aria-current="page">${escapeHtml(label)}</a>`;
      return;
    }
    // Inicio: enlace activo a la portada y acceso directo a Sprechen (favorito).
    nav.innerHTML = `<a href="#/" class="nav-link is-active" aria-current="page">${escapeHtml(t('nav.home'))}</a>${sep}<a href="#/sprechen" class="nav-link">${escapeHtml(t('nav.sprechen'))}</a>`;
  }

  function mostrarErrorCarga(app, error) {
    state.ctxActual = null;
    document.title = t('error.docTitle');
    app.innerHTML = errorHtml(error);
    app.querySelector('[data-retry]')?.addEventListener('click', () => render({ scroll: false }));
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

    if (!state.indice) {
      app.innerHTML = loadingHtml();
      try {
        await cargarIndice();
      } catch (error) {
        if (seq !== renderSeq) return;
        mostrarErrorCarga(app, error);
        return;
      }
      if (seq !== renderSeq) return;
    }

    if (route.name === 'seccion') {
      const parte = PARTES.find((p) => p.id === route.categoria);
      if (parte && !state.categoriasCargadas.has(parte.id)) {
        app.innerHTML = loadingHtml();
        try {
          await cargarCategoria(parte.id);
        } catch (error) {
          if (seq !== renderSeq) return;
          mostrarErrorCarga(app, error);
          return;
        }
        if (seq !== renderSeq) return;
      }
    }

    if (route.name === 'home') {
      state.ctxActual = null;
      document.title = t('title.home');
      app.innerHTML = homeViewHtml();
      return;
    }

    if (route.name === 'grupo') {
      const grupo = getGrupo(route.grupo);
      if (!grupo) {
        state.ctxActual = null;
        document.title = t('notfound.docTitle');
        app.innerHTML = notFoundHtml();
        return;
      }
      state.ctxActual = null;
      document.title = t('title.grupo', { name: grupo.titulo });
      app.innerHTML = grupoViewHtml(grupo);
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

  function mostrarEstadoProgreso(mensaje, esError = false) {
    const el = document.querySelector('[data-progress-status]');
    if (!el) return;
    el.textContent = mensaje;
    el.classList.toggle('is-error', esError);
  }

  function exportarProgreso() {
    const payload = {
      app: 'deutsch-b2-beruf',
      type: 'progress',
      version: 1,
      exportedAt: new Date().toISOString(),
      completed: Array.from(state.completed).sort((a, b) => a.localeCompare(b, 'de', { numeric: true })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `deutsch-b2-beruf-fortschritt-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    mostrarEstadoProgreso(t('progressTools.exported'));
  }

  function idsValidosProgreso() {
    const ids = new Set();
    for (const seccion of Object.values(state.indice?.secciones ?? {})) {
      for (const id of seccion.ids ?? []) ids.add(String(id));
    }
    return ids;
  }

  async function importarProgreso(file, input) {
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('demasiado grande');
      const data = JSON.parse(await file.text());
      const bruto = Array.isArray(data) ? data : data?.completed;
      if (!Array.isArray(bruto)) throw new Error('formato no válido');
      const validos = idsValidosProgreso();
      let añadidos = 0;
      for (const id of bruto) {
        const key = String(id);
        if (validos.has(key) && !state.completed.has(key)) {
          state.completed.add(key);
          añadidos += 1;
        }
      }
      guardarCompletados();
      await render({ scroll: false });
      mostrarEstadoProgreso(t('progressTools.imported', { added: añadidos, total: state.completed.size }));
    } catch {
      mostrarEstadoProgreso(t('progressTools.importError'), true);
    } finally {
      if (input) input.value = '';
    }
  }

  function bindProgreso() {
    const app = document.getElementById('app');
    if (!app) return;
    app.addEventListener('click', (event) => {
      if (event.target.closest('[data-export-progress]')) {
        exportarProgreso();
        return;
      }
      if (event.target.closest('[data-import-progress]')) {
        app.querySelector('[data-import-input]')?.click();
      }
    });
    app.addEventListener('change', (event) => {
      const input = event.target.closest('[data-import-input]');
      const file = input?.files?.[0];
      if (file) importarProgreso(file, input);
    });
  }

  function registrarServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        /* sin soporte o sin conexión: la web sigue funcionando */
      });
    });
  }

  function init() {
    actualizarTextosEstaticos();
    bindIdioma();
    bindProgreso();
    registrarServiceWorker();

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
