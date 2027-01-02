// E2E de Deutsch B2 Beruf: inicio, hubs, secciones, quiz, huecos, ejemplos, i18n, móvil, teclado.
export async function runSuite({ BASE, PORT, services = {} }) {
const urls = [`ws://127.0.0.1:${PORT}/session`, `ws://127.0.0.1:${PORT}/devtools/browser`];
let ws;
let connected = false;
for (let i = 0; i < 80 && !connected; i++) {
  for (const url of urls) {
    try {
      ws = await new Promise((resolve, reject) => {
        const sock = new WebSocket(url);
        const timer = setTimeout(() => { try { sock.close(); } catch {} reject(new Error('timeout')); }, 700);
        sock.onopen = () => { clearTimeout(timer); resolve(sock); };
        sock.onerror = () => { clearTimeout(timer); reject(new Error('error')); };
      });
      connected = true;
      break;
    } catch {}
  }
  if (!connected) await new Promise((r) => setTimeout(r, 250));
}
if (!connected) throw new Error('No se pudo conectar a WebDriver BiDi en el puerto ' + PORT);

let nextId = 1;
const pending = new Map();
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.type === 'error') reject(new Error(`${msg.error}: ${msg.message}`));
    else resolve(msg.result);
  }
};
function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
await send('session.new', { capabilities: {} });
const { context } = await send('browsingContext.create', { type: 'tab' });
async function setViewport(width, height) {
  await send('browsingContext.setViewport', { context, viewport: { width, height } });
}
async function ev(expression) {
  const wrapped = `JSON.stringify((() => { return (${expression}); })())`;
  const res = await send('script.evaluate', {
    expression: wrapped,
    target: { context },
    awaitPromise: true,
    resultOwnership: 'none',
  });
  if (res.type === 'exception') throw new Error('JS exception: ' + JSON.stringify(res.exceptionDetails));
  const raw = res.result?.value;
  if (raw === undefined) return undefined;
  return JSON.parse(raw);
}
async function evAsync(expression) {
  const wrapped = `(async () => { const v = await (${expression}); return JSON.stringify(v); })()`;
  const res = await send('script.evaluate', {
    expression: wrapped,
    target: { context },
    awaitPromise: true,
    resultOwnership: 'none',
  });
  if (res.type === 'exception') throw new Error('JS exception: ' + JSON.stringify(res.exceptionDetails));
  const raw = res.result?.value;
  if (raw === undefined) return undefined;
  return JSON.parse(raw);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(expr, timeout = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await ev(`Boolean(${expr})`)) return;
    await sleep(100);
  }
  throw new Error('Timeout: ' + expr);
}
async function go(hash) {
  await ev(`location.hash = ${JSON.stringify(hash)}`);
  await sleep(120);
  await waitFor(`!document.querySelector('.loading-panel') && document.querySelector('#app')?.children.length > 0`);
  await sleep(80);
}

const results = [];
let fails = 0;
function check(name, ok, extra = '') {
  const linea = `${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`;
  results.push(linea);
  console.log(linea);
  if (!ok) fails += 1;
}

await setViewport(1440, 950);
await send('browsingContext.navigate', { context, url: BASE, wait: 'complete' });
await sleep(100);
await ev(`localStorage.clear()`);
await send('browsingContext.navigate', { context, url: BASE, wait: 'complete' });
await waitFor(`document.querySelector('.modality-card')`);
await sleep(200);

// A. Inicio
{
  const info = await ev(`(() => {
    const fav = document.querySelector('.modality-card.is-favorite');
    const minis = [...document.querySelectorAll('.modalities-grid .modality-mini')];
    const nav = document.querySelector('[data-site-nav]');
    return {
      title: document.title,
      favTitle: fav?.querySelector('.modality-title')?.textContent?.trim(),
      favKicker: fav?.querySelector('.modality-kicker')?.textContent?.trim(),
      favAria: fav?.getAttribute('aria-label'),
      favStar: !!fav?.querySelector('.favorite-star svg'),
      favorito: fav?.classList.contains('is-favorite'),
      miniCount: minis.length,
      miniTitles: minis.map(m => m.querySelector('.modality-mini-title')?.textContent?.trim()),
      miniHrefs: minis.map(m => m.getAttribute('href')),
      miniCounts: minis.map(m => m.querySelector('.modality-mini-count')?.textContent?.trim()),
      navText: nav?.textContent?.trim(),
      navHref: nav?.querySelector('a')?.getAttribute('href'),
      navLinks: [...(nav?.querySelectorAll('a') || [])].map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href'), active: a.classList.contains('is-active'), current: a.getAttribute('aria-current') })),
      othersTitle: document.querySelector('.others-head h2')?.textContent?.trim(),
      note: document.querySelector('.home-note')?.textContent?.trim(),
    };
  })()`);
  check('A1 título inicio', info.title === 'Deutsch B2 Beruf · Prüfungsvorbereitung', info.title);
  check('A2 Sprechen favorito', info.favTitle === 'Sprechen' && info.favorito && info.favStar && /Favorit/.test(info.favAria || '') && !/Favorit/i.test(info.favKicker || ''), `${info.favTitle} | ${info.favKicker} | ${info.favAria}`);
  check('A3 7 modalidades mini', info.miniCount === 7, info.miniTitles.join(', '));
  check('A4 orden modalidades', JSON.stringify(info.miniTitles) === JSON.stringify(['Lesen', 'Hören', 'Lesen und Schreiben', 'Hören und Schreiben', 'Sprachbausteine', 'Schreiben', 'Wortschatz']), info.miniTitles.join(', '));
  check('A5 hrefs modalidades', JSON.stringify(info.miniHrefs) === JSON.stringify(['#/lesen', '#/hoeren', '#/lesen-schreiben', '#/hoeren-schreiben', '#/sprachbausteine', '#/schreiben', '#/wortschatz']), info.miniHrefs.join(', '));
  check('A6 nav inicio Inicio activo + Sprechen', info.navLinks.length === 2 && info.navLinks[0].text === 'Start' && info.navLinks[0].href === '#/' && info.navLinks[0].active && info.navLinks[0].current === 'page' && info.navLinks[1].text === 'Sprechen' && info.navLinks[1].href === '#/sprechen' && !info.navLinks[1].active, JSON.stringify(info.navLinks));
  check('A7 cabecera otros + nota', info.othersTitle === 'Weitere Prüfungsteile' && !!info.note, info.othersTitle);
}

// B. Hub Lesen
{
  await ev(`document.querySelector('.modalities-grid .modality-mini[href="#/lesen"]').click()`);
  await sleep(120);
  await waitFor(`location.hash === '#/lesen' && document.querySelectorAll('.part-card').length > 0`);
  const info = await ev(`(() => ({
    cards: document.querySelectorAll('.parts-grid .part-card').length,
    h1: document.querySelector('.view-head h1')?.textContent?.trim(),
    sub: document.querySelector('.view-sub')?.textContent?.trim(),
    navText: document.querySelector('[data-site-nav]')?.textContent?.trim(),
    navActive: document.querySelector('[data-site-nav] .nav-link.is-active')?.textContent?.trim(),
    cardsHref: [...document.querySelectorAll('.part-card')].map(a => a.getAttribute('href')),
    title: document.title,
  }))()`);
  check('B1 hub Lesen 4 partes', info.cards === 4 && info.h1 === 'Lesen' && !!info.sub, `${info.cards} ${info.h1} | ${info.sub}`);
  check('B2 nav hub Lesen', info.navActive === 'Lesen', info.navText);
  check('B3 hrefs partes', JSON.stringify(info.cardsHref) === JSON.stringify(['#/lesen/lesen-1', '#/lesen/lesen-2', '#/lesen/lesen-3', '#/lesen/lesen-4']), info.cardsHref.join(', '));
  check('B4 título hub', info.title === 'Lesen · Deutsch B2 Beruf', info.title);
}

// C. Sección Lesen 1 + detalle quiz
{
  await ev(`document.querySelector('.part-card[href="#/lesen/lesen-1"]').click()`);
  await sleep(120);
  await waitFor(`location.hash === '#/lesen/lesen-1' && document.querySelectorAll('.exercise-card').length > 0`);
  await sleep(100);
  const info = await ev(`(() => {
    const grid = document.querySelector('.exercise-grid');
    const nav = document.querySelector('[data-site-nav]');
    const parent = nav?.querySelector('.nav-parent');
    const cur = nav?.querySelector('.nav-current');
    const cards = document.querySelectorAll('.exercise-card');
    return {
      cards: cards.length,
      parentHref: parent?.getAttribute('href'),
      parentText: parent?.textContent?.trim(),
      curText: cur?.textContent?.trim(),
      cols: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      h1: document.querySelector('.section-head h1')?.textContent?.replace(/\\s+/g, ' ').trim(),
      eyebrow: document.querySelector('.section-head .eyebrow')?.textContent?.trim(),
      title: document.title,
      firstId: cards[0]?.dataset.id,
    };
  })()`);
  check('C1 sección lesen-1 45 tarjetas', info.cards === 45, String(info.cards));
  check('C2 nav Lesen › Lesen Teil 1', info.parentText === 'Lesen' && info.parentHref === '#/lesen' && info.curText === 'Lesen Teil 1', `${info.parentText} (${info.parentHref}) › ${info.curText}`);
  check('C3 grid 4 columnas', info.cols === 4, String(info.cols));
  check('C4 título sección', info.title === 'Lesen Teil 1 · Deutsch B2 Beruf', info.title);
  check('C5 cabecera sección', info.h1 === 'Lesen Teil 1' && info.eyebrow === 'Lesen · Teil 1', `${info.h1} | ${info.eyebrow}`);

  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail') && document.querySelectorAll('.exercise-detail .quiz-question').length > 0`);
  await sleep(100);
  const det = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const grid = document.querySelector('.exercise-grid');
    const card = document.querySelector('.exercise-card');
    const titleCard = card.querySelector('.exercise-summary')?.textContent?.trim();
    return {
      readonly: d.querySelector('.reading-text')?.textContent?.trim().length,
      qCount: d.querySelectorAll('.quiz-question').length,
      q1opts: d.querySelectorAll('.quiz-question')[0]?.querySelectorAll('.quiz-option').length,
      q1sol: d.querySelectorAll('.quiz-question')[0]?.dataset.solucion,
      solBtns: d.querySelectorAll('[data-quiz-solution]').length,
      checkBtns: d.querySelectorAll('[data-quiz-check]').length,
      instruction: d.querySelector('.exercise-instruction')?.textContent?.trim(),
      cardOpen: card.classList.contains('is-open'),
      gridCols: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      detailSpan: getComputedStyle(d).gridColumnStart,
      audio: d.querySelectorAll('audio').length,
      source: d.querySelector('.source-link')?.getAttribute('href'),
      nextBtn: !!d.querySelector('[data-next-exercise]'),
      titleCard,
    };
  })()`);
  check('C6 detalle lectura + 5 quiz', det.readonly > 300 && det.qCount === 5 && det.q1opts >= 2, `texto ${det.readonly}, preguntas ${det.qCount}, opciones ${det.q1opts}`);
  check('C7 botones quiz', det.checkBtns === 5 && det.solBtns >= 4, `check ${det.checkBtns}, sol ${det.solBtns}`);
  check('C8 detalle ocupa fila y tarjeta abierta', det.cardOpen && det.detailSpan === '1', `${det.cardOpen} ${det.detailSpan}`);
  check('C9 instrucción y enlace original', !!det.instruction && /uebung-\d+\.html/.test(det.source || ''), det.instruction);
  check('C10 siguiente ejercicio', det.nextBtn === true);

  // Pregunta 1: marcar la correcta y comprobar
  const q1 = await ev(`(() => {
    const q = document.querySelectorAll('.exercise-detail .quiz-question')[0];
    const sol = Number(q.dataset.solucion);
    const inputs = q.querySelectorAll('input[type="radio"]');
    inputs[sol].checked = true;
    q.querySelector('[data-quiz-check]').click();
    const fb = q.querySelector('[data-quiz-feedback]');
    const exp = q.querySelector('[data-quiz-explanation]');
    const opts = [...q.querySelectorAll('.quiz-option')];
    return {
      sol,
      fbHidden: fb?.hidden,
      fbClass: fb?.className,
      fbText: fb?.textContent?.trim(),
      expHidden: exp?.hidden,
      expText: exp?.textContent?.trim().length,
      correctIdx: opts.findIndex(o => o.classList.contains('is-correct')),
      wrongCount: opts.filter(o => o.classList.contains('is-wrong')).length,
    };
  })()`);
  check('C11 respuesta correcta feedback', q1.fbHidden === false && /is-correct/.test(q1.fbClass) && q1.fbText === 'Richtig!', `${q1.fbClass} | ${q1.fbText}`);
  check('C12 opción correcta marcada y explicación', q1.correctIdx === q1.sol && q1.wrongCount === 0 && q1.expHidden === false && q1.expText > 40, `correctIdx ${q1.correctIdx}/${q1.sol}, exp ${q1.expText}`);

  // Pregunta 2: opción incorrecta -> feedback incorrecto con solución; luego Lösung zeigen
  const q2 = await ev(`(() => {
    const q = document.querySelectorAll('.exercise-detail .quiz-question')[1];
    const sol = Number(q.dataset.solucion);
    const wrong = sol === 0 ? 1 : 0;
    const inputs = q.querySelectorAll('input[type="radio"]');
    inputs[wrong].checked = true;
    q.querySelector('[data-quiz-check]').click();
    const fbWrong = q.querySelector('[data-quiz-feedback]')?.textContent?.trim();
    const fbWrongClass = q.querySelector('[data-quiz-feedback]')?.className;
    q.querySelector('[data-quiz-solution]').click();
    const opts = [...q.querySelectorAll('.quiz-option')];
    const fbSol = q.querySelector('[data-quiz-feedback]')?.textContent?.trim();
    const fbSolClass = q.querySelector('[data-quiz-feedback]')?.className;
    return {
      sol,
      wrong,
      fbWrong,
      fbWrongClass,
      fbSol,
      fbSolClass,
      correctIdx: opts.findIndex(o => o.classList.contains('is-correct')),
      wrongIdx: opts.findIndex(o => o.classList.contains('is-wrong')),
    };
  })()`);
  check('C13 respuesta incorrecta', /is-wrong/.test(q2.fbWrongClass) && q2.fbWrong !== 'Richtig!' && q2.fbWrong.length > 8, q2.fbWrong);
  check('C14 mostrar solución', q2.correctIdx === q2.sol && q2.wrongIdx === -1 && /Lösung/.test(q2.fbSol || ''), `${q2.fbSol} | idx ${q2.correctIdx}`);
}

// D. Navegar al hub desde el padre y a Sprachbausteine
{
  await ev(`document.querySelector('[data-site-nav] .nav-parent').click()`);
  await waitFor(`location.hash === '#/lesen' && document.querySelectorAll('.part-card').length === 4`);
  await go('#/sprachbausteine');
  await waitFor(`document.querySelectorAll('.part-card').length === 2`);
  const hubSb = await ev(`({ cards: document.querySelectorAll('.part-card').length, nav: document.querySelector('[data-site-nav]')?.textContent?.trim(), h1: document.querySelector('h1')?.textContent?.trim() })`);
  check('D1 hub Sprachbausteine', hubSb.cards === 2 && hubSb.h1 === 'Sprachbausteine' && hubSb.nav === 'Start›Sprachbausteine', `${hubSb.cards} ${hubSb.h1} | ${hubSb.nav}`);

  await go('#/sprachbausteine/sprachbausteine-1');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail .blank-select')`);
  const sb = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const nav = document.querySelector('[data-site-nav]');
    return {
      selects: d.querySelectorAll('.blank-select').length,
      blanksInText: d.querySelectorAll('.sb-text [data-blank]').length,
      qCount: d.querySelectorAll('.quiz-question').length,
      navParent: nav?.querySelector('.nav-parent')?.textContent?.trim(),
      navCur: nav?.querySelector('.nav-current')?.textContent?.trim(),
    };
  })()`);
  check('D2 huecos → selects inline', sb.selects === 6 && sb.blanksInText === 0 && sb.qCount === 0, `selects ${sb.selects}, spans ${sb.blanksInText}`);
  check('D3 nav Sprachbausteine › Teil 1', sb.navParent === 'Sprachbausteine' && sb.navCur === 'Sprachbausteine Teil 1', `${sb.navParent} › ${sb.navCur}`);

  const sbSol = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    d.querySelector('[data-sb-solution]').click();
    const sels = [...d.querySelectorAll('.blank-select')];
    const exps = d.querySelector('[data-sb-explanations]');
    const filled = sels.filter(s => s.value !== '' && s.classList.contains('is-correct')).length;
    // cambiar el primero a una opción incorrecta y comprobar
    const first = sels[0];
    const wrong = first.value === '0' ? '1' : '0';
    first.value = wrong;
    first.classList.remove('is-correct');
    d.querySelector('[data-sb-check]').click();
    const fbWrong = d.querySelector('[data-sb-feedback]');
    const wrongClass = fbWrong?.className;
    const wrongText = fbWrong?.textContent?.trim();
    const wrongHidden = fbWrong?.hidden;
    const isWrongMarked = first.classList.contains('is-wrong');
    first.value = '0';
    // corregir con la solución real
    d.querySelector('[data-sb-solution]').click();
    const allCorrect = [...d.querySelectorAll('.blank-select')].every(s => s.classList.contains('is-correct'));
    return { filled, expHidden: exps?.hidden, expLen: exps?.textContent?.trim().length, fbHidden: wrongHidden, wrongClass, wrongText, isWrongMarked, allCorrect };
  })()`);
  check('D4 mostrar solución rellena los 6 huecos', sbSol.filled === 6 && sbSol.expHidden === false && sbSol.expLen > 100, `rellenos ${sbSol.filled}, exp ${sbSol.expLen}`);
  check('D5 comprobar hueco incorrecto', sbSol.fbHidden === false && /is-wrong/.test(sbSol.wrongClass) && sbSol.isWrongMarked, `${sbSol.wrongClass} | ${sbSol.wrongText}`);
  check('D6 solución final correcta', sbSol.allCorrect === true);
}

// E. Hören 1: audio + transcripción + quiz
{
  await go('#/hoeren/hoeren-1');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail audio') && document.querySelector('.exercise-detail .quiz-question')`);
  const info = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const audio = d.querySelector('audio');
    const t = d.querySelector('details[data-transcript]');
    return {
      audioSrc: audio?.getAttribute('src'),
      preload: audio?.getAttribute('preload'),
      qCount: d.querySelectorAll('.quiz-question').length,
      hasTranscript: !!t,
      nav: document.querySelector('[data-site-nav]')?.textContent?.trim(),
    };
  })()`);
  check('E1 Hören audio en streaming', /^https:\/\/deutsch-vorbereitung\.com\/assets\/(audio|uploads)\/exercises\/.+\.(mp3|mp4)$/i.test(info.audioSrc || '') && info.preload === 'none', info.audioSrc);
  check('E2 Hören preguntas + transcripción', info.qCount >= 2 && info.hasTranscript, `preguntas ${info.qCount}`);
  check('E3 nav Hören › Teil 1', info.nav.includes('Hören') && info.nav.includes('Hören Teil 1'), info.nav);

  await ev(`(() => { const t = document.querySelector('.exercise-detail details[data-transcript]'); t.open = true; t.dispatchEvent(new Event('toggle')); })()`);
  await waitFor(`(document.querySelector('.exercise-detail [data-transcript-body]')?.textContent?.trim().length || 0) > 50`);
  const tr = await ev(`({ len: document.querySelector('.exercise-detail [data-transcript-body]').textContent.trim().length, loaded: document.querySelector('.exercise-detail [data-transcript-body]').dataset.loaded })`);
  check('E4 transcripción diferida cargada', tr.len > 200 && tr.loaded === '1', `len ${tr.len}`);
}

// F. Hören und Schreiben (ruta directa)
{
  await go('#/hoeren-schreiben');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  const head = await ev(`(() => {
    const nav = document.querySelector('[data-site-nav]');
    return {
      navText: nav?.textContent?.trim(),
      parent: nav?.querySelector('.nav-parent')?.textContent?.trim() || null,
      active: nav?.querySelector('.nav-link.is-active')?.textContent?.trim(),
      title: document.title,
      cards: document.querySelectorAll('.exercise-card').length,
    };
  })()`);
  check('F1 ruta directa Hören und Schreiben', head.cards >= 1 && head.parent === null && head.active === 'Hören und Schreiben' && head.title === 'Hören und Schreiben · Deutsch B2 Beruf', `${head.active} | ${head.title} | ${head.cards} cards`);

  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail audio') && document.querySelector('.exercise-detail .quiz-question')`);
  const hs = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const qs = [...d.querySelectorAll('.quiz-question')];
    return {
      qCount: qs.length,
      radios: d.querySelectorAll('.quiz-option input[type="radio"]').length,
      texts: d.querySelectorAll('.quiz-text-input').length,
      areas: d.querySelectorAll('.quiz-textarea').length,
      solBtns: d.querySelectorAll('[data-quiz-solution]').length,
      hasTranscript: !!d.querySelector('details[data-transcript]'),
      audio: !!d.querySelector('audio'),
    };
  })()`);
  check('F2 HS radios + texto + textarea', hs.qCount >= 4 && hs.radios >= 1 && hs.texts >= 1 && hs.areas >= 1, `q ${hs.qCount}, radios ${hs.radios}, texto ${hs.texts}, area ${hs.areas}`);
  check('F3 HS sin solución estática pero con audio y transcripción', hs.solBtns === 0 && hs.audio && hs.hasTranscript, `solBtns ${hs.solBtns}`);

  const hsCheck = await ev(`(() => {
    const q = [...document.querySelectorAll('.exercise-detail .quiz-question')].find(x => x.querySelector('.quiz-text-input'));
    q.querySelector('.quiz-text-input').value = 'Test';
    q.querySelector('[data-quiz-check]').click();
    const fb = q.querySelector('[data-quiz-feedback]');
    return { hidden: fb?.hidden, cls: fb?.className, text: fb?.textContent?.trim() };
  })()`);
  check('F4 HS comprobar texto muestra autoevaluación', hsCheck.hidden === false && /is-info/.test(hsCheck.cls) && /nicht automatisch korrigiert/.test(hsCheck.text || ''), hsCheck.text);
}

// G. Lesen und Schreiben
{
  await go('#/lesen-schreiben');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail .quiz-question') && document.querySelector('.exercise-detail .example-block')`);
  const ls = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const ex = d.querySelector('.example-block');
    const t = d.querySelector('.reading-text');
    return {
      qCount: d.querySelectorAll('.quiz-question').length,
      headings: [...t.querySelectorAll('h3')].map(h => h.textContent.trim()),
      exSummary: ex.querySelector('summary')?.textContent?.trim(),
      exLen: ex.querySelector('.example-body')?.textContent?.trim().length,
      nav: document.querySelector('[data-site-nav]')?.textContent?.trim(),
    };
  })()`);
  check('G1 LS contexto + preguntas + ejemplo', ls.qCount === 2 && ls.headings.includes('Aufgabe') && ls.headings.includes('Nachricht') && ls.exLen > 200, `q ${ls.qCount}, h3 ${ls.headings.join('/')}, ejemplo ${ls.exLen}`);
  check('G2 nav Lesen und Schreiben (ruta directa)', ls.nav === 'Start›Lesen und Schreiben', ls.nav);
  const lsSol = await ev(`(() => {
    const q = document.querySelector('.exercise-detail .quiz-question');
    const sol = Number(q.dataset.solucion);
    q.querySelectorAll('input[type="radio"]')[sol].checked = true;
    q.querySelector('[data-quiz-check]').click();
    return { sol, fb: q.querySelector('[data-quiz-feedback]')?.textContent?.trim(), cls: q.querySelector('[data-quiz-feedback]')?.className };
  })()`);
  check('G3 LS quiz corregido', /is-correct/.test(lsSol.cls) && lsSol.fb === 'Richtig!', `${lsSol.fb}`);
}

// H. Schreiben
{
  await go('#/schreiben');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail .task-text')`);
  const sc = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const ex = d.querySelector('.example-block');
    return {
      taskLen: d.querySelector('.task-text')?.textContent?.trim().length,
      exBlock: !!ex,
      exAudio: !!ex?.querySelector('audio'),
      exLen: ex?.querySelector('.example-body')?.textContent?.trim().length,
      quiz: d.querySelectorAll('.quiz-question').length,
      nav: document.querySelector('[data-site-nav]')?.textContent?.trim(),
      title: document.title,
    };
  })()`);
  check('H1 Schreiben tarea + ejemplo + audio de ejemplo', sc.taskLen > 100 && sc.exBlock && sc.exAudio && sc.exLen > 200 && sc.quiz === 0, `tarea ${sc.taskLen}, ejemplo ${sc.exLen}, audio ${sc.exAudio}`);
  check('H2 nav/título Schreiben', sc.nav === 'Start›Schreiben' && sc.title === 'Schreiben · Deutsch B2 Beruf', `${sc.nav} | ${sc.title}`);
}

// I. Hub Sprechen
{
  await go('#/sprechen');
  await waitFor(`document.querySelectorAll('.part-card').length > 0`);
  const sp = await ev(`(() => ({
    cards: document.querySelectorAll('.part-card').length,
    disabled: document.querySelectorAll('.part-card.is-disabled, .part-card[aria-disabled="true"]').length,
    soon: document.body.textContent.includes('Demnächst'),
    tip: !!document.querySelector('.tip-panel'),
    nav: document.querySelector('[data-site-nav]')?.textContent?.trim(),
    title: document.title,
    praesHref: document.querySelector('.part-card')?.getAttribute('href'),
  }))()`);
  check('I1 hub Sprechen 3 partes + consejo', sp.cards === 3 && sp.tip && sp.nav === 'Start›Sprechen' && sp.title === 'Sprechen · Deutsch B2 Beruf', `${sp.cards} cards, tip ${sp.tip}, ${sp.nav}`);
  check('I2 Präsentation activa', sp.disabled === 0 && !sp.soon && sp.praesHref === '#/sprechen/praesentation', `disabled ${sp.disabled}, soon ${sp.soon}, href ${sp.praesHref}`);
}

// M. Präsentation (Teil 1) con audio y transcripción
{
  await go('#/sprechen/praesentation');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  const sec = await ev(`(() => ({
    cards: document.querySelectorAll('.exercise-card').length,
    h1: document.querySelector('.section-head h1')?.textContent?.trim(),
    eyebrow: document.querySelector('.section-head .eyebrow')?.textContent?.trim(),
    nav: document.querySelector('[data-site-nav]')?.textContent?.trim(),
    title: document.title,
  }))()`);
  check('M1 sección Präsentation 406 tarjetas', sec.cards === 406 && sec.h1 === 'Präsentation' && sec.eyebrow === 'Sprechen · Teil 1', `${sec.cards} | ${sec.h1} | ${sec.eyebrow}`);
  check('M2 nav Sprechen › Präsentation', sec.nav.includes('Sprechen') && sec.nav.includes('Präsentation') && sec.title === 'Präsentation · Deutsch B2 Beruf', `${sec.nav} | ${sec.title}`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail')`);
  const pdet = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const audio = d.querySelector('audio');
    return {
      task: d.querySelector('.task-text')?.textContent?.trim().length || 0,
      audio: !!audio && audio.preload === 'none',
      transcript: !!d.querySelector('[data-transcript]'),
      quiz: d.querySelectorAll('.quiz-question').length,
      next: !!d.querySelector('[data-next-exercise]'),
      source: d.querySelector('.source-link')?.getAttribute('href'),
    };
  })()`);
  check('M3 detalle Präsentation tarea + audio + transcripción', pdet.task > 80 && pdet.audio && pdet.transcript && pdet.quiz === 0 && pdet.next && /uebung-\d+\.html/.test(pdet.source || ''), JSON.stringify(pdet));
}

// N. Wortschatz B2 (ruta directa)
{
  await go('#/wortschatz');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  const ws = await ev(`(() => ({
    cards: document.querySelectorAll('.exercise-card').length,
    h1: document.querySelector('.section-head h1')?.textContent?.trim(),
    nav: document.querySelector('[data-site-nav]')?.textContent?.trim(),
    title: document.title,
    firstTitle: document.querySelector('.exercise-card .exercise-title')?.textContent?.trim(),
    firstHref: document.querySelector('.source-link')?.getAttribute('href'),
  }))()`);
  check('N1 Wortschatz ruta directa 896 tarjetas', ws.cards === 896 && ws.h1 === 'Wortschatz B2' && ws.nav === 'Start›Wortschatz' && ws.title === 'Wortschatz B2 · Deutsch B2 Beruf', `${ws.cards} | ${ws.h1} | ${ws.nav} | ${ws.title}`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail .quiz-question')`);
  const wdet = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const q = d.querySelector('.quiz-question');
    const enun = q.querySelector('.quiz-enunciado')?.textContent?.trim();
    const opts = [...q.querySelectorAll('.quiz-option .opt-text')].map(x => x.textContent.trim());
    const sol = Number(q.dataset.solucion);
    q.querySelector('[data-quiz-solution]').click();
    const fbSol = { cls: q.querySelector('[data-quiz-feedback]')?.className, text: q.querySelector('[data-quiz-feedback]')?.textContent?.trim() };
    const radios = q.querySelectorAll('input[type="radio"]');
    radios[sol].checked = true;
    q.querySelector('[data-quiz-check]').click();
    const fbCheck = { cls: q.querySelector('[data-quiz-feedback]')?.className, text: q.querySelector('[data-quiz-feedback]')?.textContent?.trim() };
    return {
      enun, opts, sol, fbSol, fbCheck,
      source: d.querySelector('.source-link')?.getAttribute('href'),
      hasAudio: !!d.querySelector('audio'),
      hasTranscript: !!d.querySelector('[data-transcript]'),
    };
  })()`);
  check('N2 Wortschatz enunciado + 3 definiciones', /Was bedeutet/.test(wdet.enun || '') && wdet.opts.length === 3 && wdet.sol >= 0 && wdet.sol < 3, `${wdet.enun?.slice(0, 60)} | opts ${wdet.opts.length} | sol ${wdet.sol}`);
  check('N3 Wortschatz solución y comprobación', /is-correct/.test(wdet.fbCheck.cls) && wdet.fbCheck.text === 'Richtig!' && /wort-\d+\.html/.test(wdet.source || '') && !wdet.hasAudio && !wdet.hasTranscript, JSON.stringify(wdet.fbCheck));
}

// L. Pregunta radio sin solución estática pero con explicación (Lesen 3, id 3320)
{
  await go('#/lesen/lesen-3');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`(() => { const c = document.querySelector('.exercise-card[data-id="3320"]'); c.scrollIntoView(); c.querySelector('[data-toggle-card]').click(); })()`);
  await waitFor(`document.querySelector('.exercise-detail .quiz-question')`);
  const ls3 = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const q = [...d.querySelectorAll('.quiz-question')].find(x => x.dataset.solucion === '' && x.querySelector('[data-quiz-explanation]'));
    const btns = [...q.querySelectorAll('.quiz-actions button')].map(b => b.textContent.trim());
    const solBtn = q.querySelector('[data-quiz-solution]');
    solBtn.click();
    const fb = q.querySelector('[data-quiz-feedback]');
    const exp = q.querySelector('[data-quiz-explanation]');
    const fbAfterSol = { hidden: fb?.hidden, cls: fb?.className, text: fb?.textContent?.trim(), expHidden: exp?.hidden, expLen: exp?.querySelector('.quiz-explanation-body')?.textContent?.trim().length };
    // Prüfen sin marcar: debe mostrar la misma explicación y no pedir selección
    q.querySelector('[data-quiz-check]').click();
    const fbAfterCheck = { cls: fb?.className, text: fb?.textContent?.trim() };
    return { btns, solBtnText: solBtn.textContent.trim(), fbAfterSol, fbAfterCheck };
  })()`);
  check('L1 botón Erklärung en pregunta sin solución', ls3.fbAfterSol.text === 'Diese Aufgabe wird nicht automatisch korrigiert. Lies die Erklärung unten.' && /is-info/.test(ls3.fbAfterSol.cls) && ls3.fbAfterSol.expHidden === false && ls3.fbAfterSol.expLen > 80, JSON.stringify(ls3.fbAfterSol));
  check('L2 Prüfen sin marcar revela explicación (sin pedir opción)', /is-info/.test(ls3.fbAfterCheck.cls) && /Erklärung unten/.test(ls3.fbAfterCheck.text || ''), ls3.fbAfterCheck.text);
}

// J. i18n español
{
  await go('#/lesen/lesen-1');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`document.querySelector('[data-lang="es"]').click()`);
  await sleep(250);
  await waitFor(`document.documentElement.lang === 'es'`);
  const es = await ev(`(() => ({
    docLang: document.documentElement.lang,
    title: document.title,
    eyebrow: document.querySelector('.section-head .eyebrow')?.textContent?.trim(),
    sub: document.querySelector('.section-head .view-sub')?.textContent?.trim(),
    desc: document.querySelector('meta[name="description"]')?.getAttribute('content'),
    homeHref: document.querySelector('.brand')?.getAttribute('href'),
  }))()`);
  check('J1 cambio a español', es.docLang === 'es' && es.eyebrow === 'Lesen · Parte 1' && /Material de práctica/i.test(es.desc || ''), `${es.docLang} | ${es.eyebrow} | ${es.desc?.slice(0, 60)}`);
  check('J2 sub texto en español', es.sub !== 'Lies die Texte…' && (es.sub || '').length > 20, es.sub);

  await go('#/');
  await waitFor(`document.querySelector('.modality-card')`);
  const esHome = await ev(`({ others: document.querySelector('.others-head h2')?.textContent?.trim(), fav: document.querySelector('.modality-kicker')?.textContent?.trim(), favAria: document.querySelector('.modality-card.is-favorite')?.getAttribute('aria-label'), nav: [...document.querySelectorAll('[data-site-nav] a')].map(a => a.textContent.trim()), title: document.title })`);
  check('J3 inicio en español', esHome.others === 'Otras partes del examen' && /examen oral/i.test(esHome.fav || '') && !/Favorito/i.test(esHome.fav || '') && /Favorito/.test(esHome.favAria || '') && JSON.stringify(esHome.nav) === JSON.stringify(['Inicio', 'Sprechen']), `${esHome.others} | ${esHome.fav} | ${esHome.favAria} | ${esHome.nav}`);
  await ev(`document.querySelector('[data-lang="de"]').click()`);
  await sleep(150);
}

// K. Móvil
{
  await setViewport(390, 844);
  await go('#/lesen/lesen-1');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await sleep(250);
  const mov = await ev(`(() => {
    const grid = document.querySelector('.exercise-grid');
    const cards = [...document.querySelectorAll('.exercise-card')].slice(0, 2).map(c => Math.round(c.getBoundingClientRect().top));
    return {
      cols: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      sameRow: cards[0] === cards[1],
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  })()`);
  check('K1 móvil grid 2 columnas', mov.cols === 2 && mov.sameRow, `cols ${mov.cols}, sameRow ${mov.sameRow}`);
  check('K2 sin desbordamiento horizontal', mov.overflow === false);

  await go('#/');
  await waitFor(`document.querySelector('.modalities-grid .modality-mini')`);
  await sleep(200);
  const movHome = await ev(`(() => {
    const card = document.querySelector('.modality-card.is-favorite');
    const kicker = card.querySelector('.modality-kicker');
    const title = card.querySelector('.modality-title');
    const icon = card.querySelector('.modality-icon');
    const rc = card.getBoundingClientRect(), rk = kicker.getBoundingClientRect(), rt = title.getBoundingClientRect(), ri = icon.getBoundingClientRect();
    return {
      cols: getComputedStyle(document.querySelector('.modalities-grid')).gridTemplateColumns.split(' ').length,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      favVisible: rc.width > 300,
      kickerLines: Math.round(rk.height / parseFloat(getComputedStyle(kicker).lineHeight || '17')),
      kickerText: kicker.textContent.trim(),
      titleOwnRow: rt.left >= rc.left + 12 && rt.bottom <= ri.top + 2 && rt.width > 100,
      titleText: title.textContent.trim(),
    };
  })()`);
  check('K3 inicio móvil 1 columna, sin desborde y cabecera a ancho completo', movHome.cols === 1 && movHome.overflow === false && movHome.favVisible && movHome.kickerLines === 1 && movHome.titleOwnRow && movHome.titleText === 'Sprechen', JSON.stringify(movHome));

  // Detalle abierto en móvil
  await go('#/hoeren/hoeren-1');
  await waitFor(`document.querySelector('.exercise-card')`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail')`);
  await sleep(150);
  const movDet = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const r = d.getBoundingClientRect();
    return { width: Math.round(r.width), viewport: window.innerWidth, overflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
  })()`);
  check('K4 detalle móvil ocupa ancho y sin desborde', movDet.overflow === false && movDet.width > 250, `width ${movDet.width}/${movDet.viewport}`);

  // Check integrado en la cápsula de instrucción en móvil.
  await go('#/sprechen/diskussion');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`document.querySelector('.exercise-card[data-id="14970"] [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="14970"] .instruction-toggle')`);
  await sleep(250);
  const movDone = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="14970"]');
    const body = d.querySelector('.exercise-body');
    const top = d.querySelector('.exercise-body-top');
    const cap = top.querySelector('.instruction-toggle');
    const inst = cap.querySelector('.exercise-instruction');
    const box = cap.querySelector('.checkbox');
    const svg = box.querySelector('svg');
    const done = top.querySelector('.done-toggle');
    const bi = body.getBoundingClientRect(), bc = cap.getBoundingClientRect(), ri = inst.getBoundingClientRect(), rb = box.getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      doneHidden: !done && getComputedStyle(cap.querySelector('.instruction-toggle-action')).borderLeftWidth === '0px',
      capWidth: Math.round(bc.width),
      bodyInnerWidth: Math.round(bi.width - 32 - parseFloat(getComputedStyle(body).borderLeftWidth) - parseFloat(getComputedStyle(body).borderRightWidth)),
      capHeight: Math.round(bc.height),
      capRadius: getComputedStyle(cap).borderRadius,
      capBorder: getComputedStyle(cap).borderColor,
      capBg: getComputedStyle(cap).backgroundColor,
      boxSize: [Math.round(rb.width), Math.round(rb.height)],
      boxRadius: getComputedStyle(box).borderRadius,
      boxInside: rb.left >= bc.left && rb.right <= bc.right && rb.top >= bc.top && rb.bottom <= bc.bottom,
      boxRightGap: Math.round(bc.right - rb.right),
      boxCenterDiff: Math.abs((rb.top + rb.bottom) / 2 - (bc.top + bc.bottom) / 2),
      textLeftGap: Math.round(ri.left - bc.left),
      textBoxGap: Math.round(rb.left - ri.right),
      textNoBorder: getComputedStyle(inst).borderTopWidth === '0px',
      instHeight: Math.round(ri.height),
      tickOpacity: getComputedStyle(svg).opacity,
      inputPos: getComputedStyle(top.querySelector('.done-input')).position,
    };
  })()`);
  check('K5 móvil: cápsula única a ancho completo con check de 26 px vacío', movDone.overflow === false && movDone.doneHidden && movDone.capWidth === movDone.bodyInnerWidth && movDone.capHeight >= 40 && movDone.capRadius === '12px' && movDone.boxSize[0] === 26 && movDone.boxSize[1] === 26 && movDone.boxRadius === '8px' && movDone.boxInside && movDone.boxRightGap <= 10 && movDone.boxCenterDiff < 1.5 && movDone.textLeftGap >= 10 && movDone.textBoxGap >= 6 && movDone.textNoBorder && movDone.tickOpacity === '0' && movDone.inputPos === 'absolute', JSON.stringify(movDone));

  // Toda la cápsula es clicable: pulsar sobre el texto alterna el check.
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] .instruction-toggle .exercise-instruction').click()`);
  await sleep(40);
  const tickAnim = await ev(`(() => { const d = document.querySelector('.exercise-detail[data-detail-for="14970"]'); const top = d.querySelector('.exercise-body-top'); const box = d.querySelector('.instruction-toggle .checkbox'); const path = box.querySelector('svg path'); return { marking: top.classList.contains('is-marking'), boxAnims: box.getAnimations().map(a => a.animationName).filter(Boolean), pathAnims: path.getAnimations().map(a => a.animationName).filter(Boolean) }; })()`);
  check('K6a móvil: el tick se dibuja al marcar', tickAnim.marking && tickAnim.pathAnims.includes('tickDraw') && tickAnim.boxAnims.length === 0, JSON.stringify(tickAnim));
  await sleep(260);
  const movChecked = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="14970"]');
    const cap = d.querySelector('.instruction-toggle');
    const box = cap.querySelector('.checkbox');
    const svg = box.querySelector('svg');
    return { input: d.querySelector('.done-input').checked, capChecked: cap.classList.contains('is-checked'), boxBg: getComputedStyle(box).backgroundColor, boxBorder: getComputedStyle(box).borderColor, tickOpacity: getComputedStyle(svg).opacity, tickColor: getComputedStyle(svg).color, capBorder: getComputedStyle(cap).borderColor, capBg: getComputedStyle(cap).backgroundColor };
  })()`);
  check('K6 móvil: pulsar el texto marca solo el tick en verde', movChecked.input === true && movChecked.capChecked && movChecked.boxBg === 'rgb(74, 222, 128)' && movChecked.tickOpacity === '1' && movChecked.tickColor === 'rgb(5, 33, 15)' && movChecked.capBorder === movDone.capBorder && movChecked.capBg === movDone.capBg, JSON.stringify(movChecked));
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] .instruction-toggle').click()`);
  await sleep(80);

  // Sin instrucción (Problemlösung): Erledigt compacto con texto y en su fila.
  await go('#/sprechen/problemlosung');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`document.querySelector('.exercise-card[data-id="14549"] [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="14549"] .done-toggle')`);
  await sleep(200);
  const movNoInst = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="14549"]');
    const done = d.querySelector('.done-toggle');
    const task = d.querySelector('.task-text.sprechen-prompt');
    const rd = done.getBoundingClientRect(), rt = task.getBoundingClientRect();
    const box = done.querySelector('.checkbox');
    const rb = box.getBoundingClientRect();
    return { display: getComputedStyle(done).display, height: Math.round(rd.height), radius: getComputedStyle(done).borderRadius, boxSize: [Math.round(rb.width), Math.round(rb.height)], tickOpacity: getComputedStyle(box.querySelector('svg')).opacity, labelVisible: done.querySelector('.done-label').getBoundingClientRect().width > 10, noOverlap: rd.bottom <= rt.top + 1, top: !!d.querySelector('.exercise-body-top.has-instruction'), hasCapsule: !!d.querySelector('.instruction-toggle') };
  })()`);
  check('K7 móvil sin instrucción: Erledigt compacto con texto', movNoInst.display !== 'none' && movNoInst.height >= 32 && movNoInst.height <= 36 && movNoInst.radius === '12px' && movNoInst.boxSize[0] === 18 && movNoInst.boxSize[1] === 18 && movNoInst.tickOpacity === '0' && movNoInst.labelVisible && movNoInst.noOverlap && movNoInst.top === false && movNoInst.hasCapsule === false, JSON.stringify(movNoInst));
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14549"] .done-toggle').click()`);
  await sleep(220);
  const movNoInstChecked = await ev(`(() => { const d = document.querySelector('.exercise-detail[data-detail-for="14549"]'); const done = d.querySelector('.done-toggle'); const box = done.querySelector('.checkbox'); return { input: d.querySelector('.done-input').checked, checked: done.classList.contains('is-checked'), boxBg: getComputedStyle(box).backgroundColor, tickOpacity: getComputedStyle(box.querySelector('svg')).opacity }; })()`);
  check('K7b móvil sin instrucción: Erledigt con texto marca y pinta el check', movNoInstChecked.input && movNoInstChecked.checked && movNoInstChecked.boxBg === 'rgb(74, 222, 128)' && movNoInstChecked.tickOpacity === '1', JSON.stringify(movNoInstChecked));
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14549"] .done-toggle').click()`);
  await sleep(80);

  // Animación suave y rápida al desplegar la tarjeta.
  await go('#/lesen/lesen-1');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  const openAnim = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    if (!d) return null;
    const body = d.querySelector('.exercise-body');
    const dur = (anims) => anims.map(a => a.effect.getTiming().duration);
    const props = (anims) => anims.flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k))).filter(k => !['offset', 'easing', 'computedOffset'].includes(k));
    return { detailDur: dur(d.getAnimations()), detailProps: props(d.getAnimations()), bodyDur: dur(body.getAnimations()), bodyProps: props(body.getAnimations()), overflow: d.style.overflow };
  })()`);
  check('K8 móvil: animación de apertura altura + fade + desplazamiento', openAnim && openAnim.detailProps.includes('height') && openAnim.detailDur.some(v => v <= 250) && openAnim.bodyProps.includes('opacity') && openAnim.bodyProps.includes('transform') && openAnim.bodyDur.some(v => v <= 230) && openAnim.overflow === 'hidden', JSON.stringify(openAnim));
  await sleep(320);
  const openSettled = await ev(`(() => { const d = document.querySelector('.exercise-detail'); return { overflow: d.style.overflow, height: Math.round(d.getBoundingClientRect().height), anims: d.getAnimations().length }; })()`);
  check('K8b móvil: al terminar la animación no queda altura fijada ni recorte', openSettled.overflow === '' && openSettled.height > 150 && openSettled.anims === 0, JSON.stringify(openSettled));

  // Cierre animado simétrico y compensación del hueco del grid.
  await go('#/');
  await go('#/lesen/lesen-1');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 2`);
  await sleep(140);
  const closedTops = await ev(`(() => { const m = {}; for (const c of [...document.querySelectorAll('.exercise-card')].slice(0, 4)) m[c.dataset.id] = Math.round(c.getBoundingClientRect().top * 100) / 100; return m; })()`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail')`);
  await sleep(320);
  const targetId = await ev(`document.querySelector('.exercise-detail').nextElementSibling?.dataset?.id || null`);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await sleep(40);
  const closing = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const card = document.querySelector('.exercise-card');
    const target = ${JSON.stringify(targetId)} ? document.querySelector('.exercise-card[data-id="' + ${JSON.stringify(targetId)} + '"]') : null;
    const keys = (anims) => [...new Set(anims.flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k))).filter(k => !['offset', 'easing', 'computedOffset'].includes(k)))];
    const body = d ? d.querySelector('.exercise-body') : null;
    return { exists: !!d, open: card.classList.contains('is-open'), aria: card.querySelector('[data-toggle-card]').getAttribute('aria-expanded'), overflow: d?.style.overflow, detailProps: d ? keys(d.getAnimations()) : [], detailDur: d ? d.getAnimations().map(a => a.effect.getTiming().duration) : [], bodyProps: body ? keys(body.getAnimations()) : [], targetProps: target ? keys(target.getAnimations()) : [], targetId: target?.dataset?.id || null };
  })()`);
  check('K9 móvil: cierre animado de altura + fade + desplazamiento', closing.exists && closing.open === false && closing.aria === 'false' && closing.overflow === 'hidden' && closing.detailProps.includes('height') && closing.detailDur.some(v => v <= 250) && closing.bodyProps.includes('opacity') && closing.bodyProps.includes('transform') && closing.targetId === targetId && closing.targetProps.includes('transform'), JSON.stringify(closing));
  await sleep(320);
  const afterClose = await ev(`(() => { const d = document.querySelector('.exercise-detail'); const target = ${JSON.stringify(targetId)} ? document.querySelector('.exercise-card[data-id="' + ${JSON.stringify(targetId)} + '"]') : null; return { exists: !!d, targetId: target?.dataset?.id || null, top: target ? Math.round(target.getBoundingClientRect().top * 100) / 100 : null, anims: target?.getAnimations().length ?? -1, transform: target ? getComputedStyle(target).transform : null }; })()`);
  check('K9b móvil: al cerrar desaparece el detalle sin salto de la tarjeta siguiente', afterClose.exists === false && targetId && afterClose.top !== null && Math.abs(afterClose.top - closedTops[targetId]) < 1 && afterClose.anims === 0 && afterClose.transform === 'none', JSON.stringify({ targetId, closedTop: closedTops[targetId], afterClose }));

  // Marcar Erledigt no altera el layout de la tarjeta ni de sus vecinas.
  await setViewport(1440, 950);
  await go('#/');
  await go('#/lesen/lesen-1');
  await waitFor(`document.querySelectorAll('.exercise-card').length >= 4`);
  await sleep(150);
  const shiftBefore = await ev(`(() => {
    const cards = [...document.querySelectorAll('.exercise-card')].slice(0, 4);
    return {
      titles: cards.map(c => { const r = c.querySelector('.exercise-title').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => Math.round(v * 100) / 100); }),
      marks: cards.map(c => { const m = c.querySelector('.exercise-done-mark'); const cs = getComputedStyle(m); return { display: cs.display, opacity: cs.opacity, width: cs.width, height: cs.height }; }),
    };
  })()`);
  check('K10a escritorio: el hueco del tick está reservado aunque no esté marcado', shiftBefore.marks.length === 4 && shiftBefore.marks.every(m => m.display === 'grid' && m.opacity === '0' && m.width === '18px' && m.height === '18px'), JSON.stringify(shiftBefore.marks));
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail .instruction-toggle .exercise-instruction')`);
  await sleep(320);
  await ev(`document.querySelector('.exercise-detail .instruction-toggle .exercise-instruction').click()`);
  await sleep(450);
  const shiftAfter = await ev(`(() => {
    const cards = [...document.querySelectorAll('.exercise-card')].slice(0, 4);
    const m = cards[0].querySelector('.exercise-done-mark');
    return {
      titles: cards.map(c => { const r = c.querySelector('.exercise-title').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => Math.round(v * 100) / 100); }),
      done: cards[0].classList.contains('is-done'),
      markOpacity: getComputedStyle(m).opacity,
      markDisplay: getComputedStyle(m).display,
      markWidth: getComputedStyle(m).width,
      markPathOffset: getComputedStyle(m.querySelector('svg path')).strokeDashoffset,
    };
  })()`);
  const titlesEqual = shiftAfter.titles.every((r, i) => r.every((v, j) => Math.abs(v - shiftBefore.titles[i][j]) < 0.5));
  check('K10b escritorio: marcar Erledigt no mueve títulos ni tarjetas', shiftAfter.done && shiftAfter.markOpacity === '1' && shiftAfter.markDisplay === 'grid' && shiftAfter.markWidth === '18px' && shiftAfter.markPathOffset === '0px' && titlesEqual, JSON.stringify({ before: shiftBefore.titles, after: shiftAfter }));
}

// O. Traducciones (piloto Diskussion, ejercicio 14970)
{
  await setViewport(1440, 950);
  await ev(`localStorage.removeItem('dv-traduccion-idioma-v1')`);
  await go('#/sprechen/diskussion');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await sleep(150);
  await ev(`document.querySelector('.exercise-card[data-id="14970"] [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-traduccion-tarea]:not([hidden])')`);

  const tinfo = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="14970"]');
    const top = d.querySelector('.exercise-body-top');
    const inst = top.querySelector('.exercise-instruction');
    const done = top.querySelector('.instruction-toggle-action') || top.querySelector('.done-toggle');
    const cap = top.querySelector('.instruction-toggle');
    const inner = top.parentElement;
    const panel = d.querySelector('[data-task-translation]');
    const btnT = d.querySelector('[data-traduccion-tarea]');
    const btnTr = d.querySelector('[data-traduccion-transcripcion]');
    const deTask = [...d.querySelectorAll('.task-text')].find(el => !el.closest('[data-task-translation]'));
    const ri = inst.getBoundingClientRect(), rd = done.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(inst); const rt = rg.getBoundingClientRect();
    return {
      noBar: !d.querySelector('[data-translation-bar]'),
      cap: !!cap,
      capWidth: Math.round(cap?.getBoundingClientRect().width || 0),
      innerContentWidth: Math.round(inner.clientWidth - parseFloat(getComputedStyle(inner).paddingLeft) - parseFloat(getComputedStyle(inner).paddingRight)),
      labelVisible: (top.querySelector('.instruction-toggle .done-label')?.getBoundingClientRect().width || 0) > 10,
      divider: getComputedStyle(top.querySelector('.instruction-toggle-action')).borderLeftWidth !== '0px',
      instText: inst?.textContent?.trim() || '',
      instOnce: (d.innerText.match(/Mit Kolleginnen und Kollegen sprechen/g) || []).length,
      sameRow: Math.abs((ri.top + ri.bottom) / 2 - (rd.top + rd.bottom) / 2) < 24, instCentered: Math.abs((ri.top + ri.bottom) / 2 - (rt.top + rt.bottom) / 2) < 2,
      deTask: deTask?.innerText?.trim() || '',
      hasAufgabeHeading: /Aufgabe\\s*:?\\s*$/m.test(deTask?.innerText?.trim() || '') || !!deTask?.querySelector('h3'),
      btnTask: { hidden: btnT?.hidden, text: btnT?.textContent?.trim() },
      btnTrans: { hidden: btnTr?.hidden, text: btnTr?.textContent?.trim() },
      panelHidden: panel?.hidden,
      uiLang: document.documentElement.lang,
    };
  })()`);
  check('O1 sin barra superior y título sin duplicar', tinfo.noBar && tinfo.instText.startsWith('Mit Kolleginnen und Kollegen sprechen') && tinfo.instOnce === 1 && !tinfo.hasAufgabeHeading && /E-Bikes bezuschusst/.test(tinfo.deTask), JSON.stringify(tinfo));
  check('O1b instrucción y Erledigt en la misma fila', tinfo.sameRow && tinfo.instCentered, JSON.stringify({ sameRow: tinfo.sameRow, instCentered: tinfo.instCentered }));
  check('O1c escritorio: Erledigt integrado en la cápsula a ancho completo con etiqueta', tinfo.cap && tinfo.capWidth === tinfo.innerContentWidth && tinfo.labelVisible && tinfo.divider, JSON.stringify({ cap: tinfo.cap, capWidth: tinfo.capWidth, innerContentWidth: tinfo.innerContentWidth, labelVisible: tinfo.labelVisible, divider: tinfo.divider }));
  check('O2 controles enunciado y transcripción visibles', tinfo.btnTask.hidden === false && tinfo.btnTask.text === 'Aufgabe übersetzen' && tinfo.btnTrans.hidden === false && tinfo.btnTrans.text === 'Transkription übersetzen' && tinfo.panelHidden === true, `${tinfo.btnTask.text} | ${tinfo.btnTrans.text}`);

  // Enunciado bilingüe: alemán visible + panel español debajo; volver a ocultar.
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-traduccion-tarea]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-task-translation]:not([hidden])')`);
  const taskTr = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="14970"]');
    const p = d.querySelector('[data-task-translation]');
    const body = p.querySelector('[data-translation-task-body]');
    const head = p.querySelector('.translation-panel-head');
    const langs = [...head.querySelectorAll('[data-traduccion-lang]')].map(b => ({ lang: b.dataset.traduccionLang, text: b.textContent.trim(), active: b.classList.contains('is-active'), pressed: b.getAttribute('aria-pressed') }));
    const de = [...d.querySelectorAll('.task-text')].find(el => !el.closest('[data-task-translation]'));
    return { text: body?.innerText?.replace(/\\s+/g, ' ').trim() || '', langs, de: de?.innerText?.replace(/\\s+/g, ' ').trim() || '', btn: d.querySelector('[data-traduccion-tarea]')?.textContent?.trim(), expanded: d.querySelector('[data-traduccion-tarea]')?.getAttribute('aria-expanded') };
  })()`);
  check('O3 enunciado bilingüe alemán + español y selector ES/UA en panel', /E-Bikes bezuschusst/.test(taskTr.de) && taskTr.langs.length === 2 && taskTr.langs[0].lang === 'es' && taskTr.langs[0].active && taskTr.langs[0].pressed === 'true' && taskTr.langs[1].lang === 'uk' && !taskTr.langs[1].active && /He oído que nuestra empresa subvenciona/.test(taskTr.text) && !/Mit Kolleginnen und Kollegen/.test(taskTr.text) && !/bezuschusst/.test(taskTr.text) && taskTr.btn === 'Übersetzung ausblenden' && taskTr.expanded === 'true', JSON.stringify(taskTr));
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-traduccion-tarea]').click()`);
  await sleep(80);
  const taskOff = await ev(`(() => { const d = document.querySelector('.exercise-detail[data-detail-for="14970"]'); return { hidden: d.querySelector('[data-task-translation]')?.hidden, btn: d.querySelector('[data-traduccion-tarea]')?.textContent?.trim(), deTask: [...d.querySelectorAll('.task-text')].find(el => !el.closest('[data-task-translation]'))?.innerText?.trim() || '' }; })()`);
  check('O4 ocultar traducción mantiene alemán', taskOff.hidden === true && taskOff.btn === 'Aufgabe übersetzen' && /E-Bikes bezuschusst/.test(taskOff.deTask), taskOff.btn);

  // Transcripción: alemán -> español -> alemán
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] details[data-transcript] summary').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-transcript-body]')?.children.length > 0`);
  const transDe = await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-transcript-body]').innerText`);
  const langsBefore = await ev(`(() => { const t = document.querySelector('.exercise-detail[data-detail-for="14970"] [data-transcript-tools]'); const l = t.querySelector('[data-transcript-langs]'); return { toolsHidden: t.hidden, langsHidden: l.hidden || getComputedStyle(l).display === 'none' }; })()`);
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-traduccion-transcripcion]').click()`);
  let transEs = transDe;
  for (let i = 0; i < 60 && transEs === transDe; i++) { await sleep(100); transEs = await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-transcript-body]').innerText`); }
  const transEsBtn = await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-traduccion-transcripcion]').textContent.trim()`);
  check('O5 transcripción traducida al español', transDe.includes('Ich habe gehört') && transEs !== transDe && transEs.length > 200 && /Kandidat A:/i.test(transEs) && !transEs.includes('Ich habe gehört') && transEsBtn === 'Auf Deutsch anzeigen' && langsBefore.toolsHidden === false && langsBefore.langsHidden === true, transEsBtn);

  // Cambio a ucraniano mantiene estado de traducción y es independiente del idioma de interfaz.
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-traduccion-tarea]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-task-translation]:not([hidden])')`);
  const langsTransVisible = await ev(`(() => { const l = document.querySelector('.exercise-detail[data-detail-for="14970"] [data-transcript-langs]'); return l && !l.hidden && getComputedStyle(l).display !== 'none'; })()`);
  check('O5b selector ES/UA dentro de transcript-tools al traducir', langsTransVisible === true, String(langsTransVisible));
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-task-translation] [data-traduccion-lang="uk"]').click()`);
  let stUk = null;
  for (let i = 0; i < 80; i++) {
    await sleep(100);
    stUk = await ev(`(() => {
      const d = document.querySelector('.exercise-detail[data-detail-for="14970"]');
      const p = d.querySelector('[data-translation-task-body]');
      const b = d.querySelector('[data-transcript-body]');
      return {
        active: d.querySelector('[data-task-translation] [data-traduccion-lang="uk"]')?.classList.contains('is-active'),
        taskText: p?.innerText?.trim() || '',
        transText: b?.innerText || '',
        store: localStorage.getItem('dv-traduccion-idioma-v1'),
        uiLang: document.documentElement.lang,
      };
    })()`);
    if (stUk.active && /[\u0400-\u04FF]/.test(stUk.taskText) && /[\u0400-\u04FF]/.test(stUk.transText)) break;
  }
  check('O6 cambio a ucraniano en tarea y transcripción', stUk.active && /[\u0400-\u04FF]/.test(stUk.taskText) && /Я чув/.test(stUk.taskText) && !/Mit Kolleginnen und Kollegen/.test(stUk.taskText) && /[\u0400-\u04FF]/.test(stUk.transText) && /Kandidat A:/i.test(stUk.transText) && stUk.store === 'uk' && stUk.uiLang === 'de', `store ${stUk.store} | ui ${stUk.uiLang}`);

  // Cambio ES/UA desde el mini toggle de la transcripción (sin barra superior).
  const transToggleActiveEs = await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-transcript-langs] [data-traduccion-lang="es"]').classList.contains('is-active')`);
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-transcript-langs] [data-traduccion-lang="es"]').click()`);
  let stEs = null;
  for (let i = 0; i < 80; i++) {
    await sleep(100);
    stEs = await ev(`(() => {
      const d = document.querySelector('.exercise-detail[data-detail-for="14970"]');
      return { activeEs: d.querySelector('[data-transcript-langs] [data-traduccion-lang="es"]')?.classList.contains('is-active'), task: d.querySelector('[data-translation-task-body]')?.innerText || '', trans: d.querySelector('[data-transcript-body]')?.innerText || '', store: localStorage.getItem('dv-traduccion-idioma-v1'), noBar: !d.querySelector('[data-translation-bar]') };
    })()`);
    if (stEs.activeEs && /He oído/.test(stEs.task) && /He oído/.test(stEs.trans)) break;
  }
  check('O6b toggle ES/UA en transcripción cambia todo', !transToggleActiveEs && stEs.activeEs && /He oído/.test(stEs.task) && /He oído/.test(stEs.trans) && stEs.store === 'es' && stEs.noBar, JSON.stringify({ activeEs: stEs.activeEs, store: stEs.store }));

  // Volver transcripción a alemán.
  await ev(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-traduccion-transcripcion]').click()`);
  await sleep(120);
  const transBack = await ev(`(() => { const d = document.querySelector('.exercise-detail[data-detail-for="14970"]'); const l = d.querySelector('[data-transcript-langs]'); return { text: d.querySelector('[data-transcript-body]').innerText, btn: d.querySelector('[data-traduccion-transcripcion]').textContent.trim(), langsHidden: l.hidden || getComputedStyle(l).display === 'none' }; })()`);
  check('O7 transcripción reversible a alemán', /Ich habe gehört/.test(transBack.text) && !/[\u0400-\u04FF]/.test(transBack.text) && transBack.btn === 'Transkription übersetzen' && transBack.langsHidden === true, transBack.btn);

  // Idioma de interfaz independiente del idioma de traducción.
  await ev(`document.querySelector('[data-lang="es"]').click()`);
  await sleep(250);
  const indep = await ev(`({ ui: localStorage.getItem('dv-idioma-v1'), trad: localStorage.getItem('dv-traduccion-idioma-v1') })`);
  check('O8 idioma UI independiente de traducción', indep.ui === 'es' && indep.trad === 'es', JSON.stringify(indep));
  await ev(`localStorage.setItem('dv-traduccion-idioma-v1', 'uk')`);
  await ev(`document.querySelector('[data-lang="de"]').click()`);
  await sleep(200);
  const indep2 = await ev(`({ ui: localStorage.getItem('dv-idioma-v1'), trad: localStorage.getItem('dv-traduccion-idioma-v1') })`);
  check('O8b interfaz alemana con traducción ucraniana', indep2.ui === 'de' && indep2.trad === 'uk', JSON.stringify(indep2));

  // Persistencia del selector de traducción tras recargar/reabrir; por defecto todo en alemán.
  await ev(`localStorage.setItem('dv-traduccion-idioma-v1', 'es')`);
  await send('browsingContext.navigate', { context, url: `${BASE}?r=${Date.now()}#/sprechen/diskussion`, wait: 'complete' });
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await ev(`document.querySelector('.exercise-card[data-id="14970"] [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="14970"] [data-traduccion-tarea]:not([hidden])')`);
  const persist = await ev(`(() => { const d = document.querySelector('.exercise-detail[data-detail-for="14970"]'); return { active: d.querySelector('[data-task-translation] [data-traduccion-lang="es"]')?.classList.contains('is-active'), panelHidden: d.querySelector('[data-task-translation]')?.hidden, transBtn: d.querySelector('[data-traduccion-transcripcion]')?.textContent?.trim() }; })()`);
  check('O9 preferencia ES persistente y estado inicial en alemán', persist.active && persist.panelHidden === true && persist.transBtn === 'Transkription übersetzen', JSON.stringify(persist));

  // Último ejercicio de Diskussion: enunciado y transcripción traducidos al español.
  await ev(`document.querySelector('.exercise-card[data-id="13830"] [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-traduccion-tarea]:not([hidden])')`);
  const ultimo = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="13830"]');
    const btnT = d.querySelector('[data-traduccion-tarea]');
    const tools = d.querySelector('[data-transcript-tools]');
    const btnTr = d.querySelector('[data-traduccion-transcripcion]');
    const taskText = [...d.querySelectorAll('.task-text')].find(el => !el.closest('[data-task-translation]'));
    return { taskVisible: !!btnT && !btnT.hidden && getComputedStyle(btnT).display !== 'none', transVisible: !!tools && !tools.hidden && getComputedStyle(tools).display !== 'none' && !!btnTr && !btnTr.hidden && getComputedStyle(btnTr).display !== 'none', prompt: taskText?.innerText?.trim() || '', hasAufgabe: !!taskText?.querySelector('h3') || /^Aufgabe/.test(taskText?.innerText?.trim() || '') };
  })()`);
  check('O10 Diskussion completo: 13830 con enunciado y transcripción traducidos', ultimo.taskVisible && ultimo.transVisible && /Firmenlauf/.test(ultimo.prompt) && !ultimo.hasAufgabe, JSON.stringify(ultimo));
  await ev(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-traduccion-tarea]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-task-translation]:not([hidden])')`);
  const ultimoEs = await ev(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-translation-task-body]')?.innerText?.trim() || ''`);
  check('O10b enunciado 13830 traducido solo al español', /carrera de la empresa/.test(ultimoEs) && !/Mit Kolleginnen|Aufgabe/.test(ultimoEs), ultimoEs);

  // Regresión: en los Diskussion nuevos no hay transcripción UK; al pasar a UA deben
  // seguir visibles el selector ES/UA y el botón, y el layout no debe moverse al traducir.
  const medirTrans = `(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="13830"]');
    const r = (sel) => { const el = d.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
    return { btn: r('[data-traduccion-transcripcion]'), body: r('[data-transcript-body]'), tools: r('[data-transcript-tools]') };
  })()`;
  await ev(`document.querySelector('.exercise-detail[data-detail-for="13830"] details[data-transcript] summary').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-transcript-body]')?.children.length > 0`);
  const sinShiftAntes = await ev(medirTrans);
  await ev(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-traduccion-transcripcion]').click()`);
  await waitFor(`/carrera de la empresa/.test(document.querySelector('.exercise-detail[data-detail-for="13830"] [data-transcript-body]')?.innerText || '')`);
  const sinShiftDespues = await ev(medirTrans);
  check('O11 al traducir la transcripción no se desplaza el botón ni el contenido', JSON.stringify(sinShiftAntes) === JSON.stringify(sinShiftDespues), `${JSON.stringify(sinShiftAntes)} | ${JSON.stringify(sinShiftDespues)}`);

  await ev(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-transcript-langs] [data-traduccion-lang="uk"]').click()`);
  await waitFor(`/[\u0400-\u04FF]/.test(document.querySelector('.exercise-detail[data-detail-for="13830"] [data-translation-task-body]')?.innerText || '')`);
  const fallbackUk = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="13830"]');
    const tools = d.querySelector('[data-transcript-tools]');
    const langs = d.querySelector('[data-transcript-langs]');
    const btn = d.querySelector('[data-traduccion-transcripcion]');
    const body = d.querySelector('[data-transcript-body]');
    return { toolsHidden: tools.hidden, toolsDisplay: getComputedStyle(tools).display, langsHidden: langs.hidden, langsDisplay: getComputedStyle(langs).display, activeUk: langs.querySelector('[data-traduccion-lang="uk"]').classList.contains('is-active'), btnHidden: btn.hidden, btnDisabled: btn.disabled, btnText: btn.textContent.trim(), bodyDe: /Firmenlauf/.test(body.innerText) && !/carrera de la empresa/.test(body.innerText) };
  })()`);
  check('O12 Diskussion nuevo sin transcripción UK: selector ES/UA y botón siguen visibles', fallbackUk.toolsHidden === false && fallbackUk.toolsDisplay !== 'none' && fallbackUk.langsHidden === false && fallbackUk.langsDisplay !== 'none' && fallbackUk.activeUk && fallbackUk.btnHidden === false && fallbackUk.btnDisabled === true && fallbackUk.btnText === 'Transkription übersetzen' && fallbackUk.bodyDe, JSON.stringify(fallbackUk));

  await ev(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-transcript-langs] [data-traduccion-lang="es"]').click()`);
  await waitFor(`/carrera de la empresa/.test(document.querySelector('.exercise-detail[data-detail-for="13830"] [data-transcript-body]')?.innerText || '')`);
  const vuelveEs = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="13830"]');
    const btn = d.querySelector('[data-traduccion-transcripcion]');
    const langs = d.querySelector('[data-transcript-langs]');
    return { activeEs: langs.querySelector('[data-traduccion-lang="es"]').classList.contains('is-active'), btnDisabled: btn.disabled, btnText: btn.textContent.trim() };
  })()`);
  check('O13 tras UA se puede volver a español y la transcripción se restaura', vuelveEs.activeEs && !vuelveEs.btnDisabled && vuelveEs.btnText === 'Auf Deutsch anzeigen', JSON.stringify(vuelveEs));

  // Mismo test de estabilidad a 390 px: desmarcar y volver a traducir.
  await ev(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-traduccion-transcripcion]').click()`);
  await setViewport(390, 844);
  await sleep(120);
  const movilAntes = await ev(medirTrans);
  await ev(`document.querySelector('.exercise-detail[data-detail-for="13830"] [data-traduccion-transcripcion]').click()`);
  await waitFor(`/carrera de la empresa/.test(document.querySelector('.exercise-detail[data-detail-for="13830"] [data-transcript-body]')?.innerText || '')`);
  const movilDespues = await ev(medirTrans);
  check('O14 móvil: traducir la transcripción tampoco mueve botón ni contenido', JSON.stringify(movilAntes) === JSON.stringify(movilDespues) && movilDespues.btn && movilDespues.btn.w === 192, `${JSON.stringify(movilAntes)} | ${JSON.stringify(movilDespues)}`);
}

// P. Traducciones en Problemlösung (enunciado completo, sin transcripción traducida)
{
  await setViewport(1440, 950);
  await go('#/sprechen/problemlosung');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await sleep(150);
  await ev(`document.querySelector('.exercise-card[data-id="14549"] [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="14549"] [data-traduccion-tarea]:not([hidden])')`);
  const pinfo = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="14549"]');
    const de = d.querySelector('.task-text.sprechen-prompt');
    const btnT = d.querySelector('[data-traduccion-tarea]');
    const tools = d.querySelector('[data-transcript-tools]');
    const btnTr = d.querySelector('[data-traduccion-transcripcion]');
    return {
      noBar: !d.querySelector('[data-translation-bar]'),
      deLi: de?.querySelectorAll('li').length || 0,
      deText: de?.innerText?.slice(0, 80) || '',
      btnTaskHidden: btnT?.hidden,
      btnTaskText: btnT?.textContent?.trim(),
      toolsHidden: !tools || tools.hidden || getComputedStyle(tools).display === 'none',
      btnTrHidden: !btnTr || btnTr.hidden || getComputedStyle(btnTr).display === 'none',
    };
  })()`);
  check('P1 Problemlösung enunciado completo y sin botón de transcripción', pinfo.noBar && pinfo.deLi === 5 && /Situation/.test(pinfo.deText) && pinfo.btnTaskHidden === false && pinfo.btnTaskText === 'Aufgabe übersetzen' && pinfo.toolsHidden === true && pinfo.btnTrHidden === true, JSON.stringify(pinfo));

  await ev(`document.querySelector('.exercise-detail[data-detail-for="14549"] [data-traduccion-tarea]').click()`);
  await waitFor(`document.querySelector('.exercise-detail[data-detail-for="14549"] [data-task-translation]:not([hidden])')`);
  const pEs = await ev(`(() => {
    const d = document.querySelector('.exercise-detail[data-detail-for="14549"]');
    const p = d.querySelector('[data-task-translation]');
    const body = p.querySelector('[data-translation-task-body]');
    const langs = [...p.querySelectorAll('.translation-panel-head [data-traduccion-lang]')].map(b => b.dataset.traduccionLang);
    return { langs, li: body?.querySelectorAll('li').length || 0, text: body?.innerText || '' };
  })()`);
  check('P2 Problemlösung traducida al español con estructura HTML y selector ES/UA', pEs.langs.join(',') === 'es,uk' && pEs.li === 5 && /empresa/i.test(pEs.text) && /Situación/i.test(pEs.text), `${pEs.langs} | li ${pEs.li} | ${pEs.text.slice(0, 90)}`);

  await ev(`document.querySelector('.exercise-detail[data-detail-for="14549"] [data-task-translation] [data-traduccion-lang="uk"]').click()`);
  let pUk = '';
  for (let i = 0; i < 80; i++) {
    await sleep(100);
    pUk = await ev(`document.querySelector('.exercise-detail[data-detail-for="14549"] [data-translation-task-body]')?.innerText || ''`);
    if (/[\u0400-\u04FF]/.test(pUk)) break;
  }
  const pUkState = await ev(`(() => { const d = document.querySelector('.exercise-detail[data-detail-for="14549"]'); return { active: d.querySelector('[data-task-translation] [data-traduccion-lang="uk"]')?.classList.contains('is-active'), body: d.querySelector('[data-translation-task-body]')?.innerText || '' }; })()`);
  check('P3 Problemlösung cambia a ucraniano manteniendo alemán', pUkState.active && /[\u0400-\u04FF]/.test(pUkState.body) && /Situation/.test(pinfo.deText), pUkState.body.slice(0, 80));
}

// Q. Coherencia de estilos fuera de Sprechen
{
  await setViewport(1440, 950);
  await go('#/lesen/lesen-1');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await sleep(120);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail .exercise-instruction')`);
  const qinfo = await ev(`(() => {
    const d = document.querySelector('.exercise-detail');
    const inst = d.querySelector('.exercise-instruction');
    const done = d.querySelector('.instruction-toggle-action') || d.querySelector('.done-toggle');
    const cap = d.querySelector('.instruction-toggle');
    const ri = inst.getBoundingClientRect(), rd = done.getBoundingClientRect();
    return {
      compact: inst.classList.contains('is-compact'),
      cap: !!cap,
      labelVisible: (d.querySelector('.instruction-toggle .done-label')?.getBoundingClientRect().width || 0) > 10,
      divider: getComputedStyle(done).borderLeftWidth !== '0px',
      fontSize: parseFloat(getComputedStyle(inst).fontSize),
      sameRow: Math.abs((ri.top + ri.bottom) / 2 - (rd.top + rd.bottom) / 2) < 24,
      transControls: !!d.querySelector('[data-traduccion-tarea], [data-task-translation]'),
    };
  })()`);
  check('Q1 instrucción global coherente en Lesen y sin controles de traducción', qinfo.compact === false && qinfo.fontSize >= 12.4 && qinfo.fontSize <= 13.6 && qinfo.sameRow && qinfo.transControls === false && qinfo.cap && qinfo.labelVisible && qinfo.divider, JSON.stringify(qinfo));

  await go('#/sprechen/praesentation');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await sleep(120);
  await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
  await waitFor(`document.querySelector('.exercise-detail')`);
  await sleep(250);
  const qPres = await ev(`(() => { const d = document.querySelector('.exercise-detail'); return { controls: !!d.querySelector('[data-traduccion-tarea], [data-task-translation]'), prompt: !!d.querySelector('.task-text.sprechen-prompt') }; })()`);
  check('Q2 Präsentation sin controles de traducción y con enunciado destacado', qPres.controls === false && qPres.prompt === true, JSON.stringify(qPres));
}

// R. Teclado móvil en el diálogo de salto y estabilidad de filtros
{
  await setViewport(390, 844);
  await ev(`localStorage.clear()`);
  await go('#/sprechen/diskussion');
  await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
  await sleep(200);

  const vpMeta = await ev(`document.querySelector('meta[name="viewport"]').getAttribute('content')`);
  check('R1 viewport con interactive-widget=resizes-content', /interactive-widget=resizes-content/.test(vpMeta || ''), vpMeta);

  const measureF = `(() => {
    const bar = document.querySelector('.results-bar').getBoundingClientRect();
    const card = document.querySelector('.exercise-card').getBoundingClientRect();
    const reset = document.querySelector('.reset-btn');
    return { barTop: Math.round(bar.top), barHeight: Math.round(bar.height), cardTop: Math.round(card.top), resetHidden: reset.hidden, overflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
  })()`;
  const fBefore = await ev(measureF);
  await ev(`document.querySelector('[data-filter="pendientes"]').click()`);
  await sleep(150);
  const fAfter = await ev(measureF);
  check('R2 filtros sin salto al aparecer Filter zurücksetzen', fAfter.barTop === fBefore.barTop && fAfter.barHeight === fBefore.barHeight && fAfter.cardTop === fBefore.cardTop && fAfter.resetHidden === false && fAfter.overflow === false, JSON.stringify({ fBefore, fAfter }));
  await ev(`document.querySelector('[data-reset]').click()`);
  await sleep(120);

  await ev(`document.querySelector('[data-open-jump]').click()`);
  await waitFor(`document.querySelector('[data-jump-dialog]')?.open`);
  await sleep(180);
  const jumpOpen = await ev(`(() => {
    const d = document.querySelector('[data-jump-dialog]');
    const p = d.querySelector('.jump-panel');
    const i = d.querySelector('[data-jump-input]');
    const rd = d.getBoundingClientRect(), rp = p.getBoundingClientRect(), ri = i.getBoundingClientRect();
    return { open: d.open, dialogBottom: Math.round(rd.bottom), vh: window.innerHeight, inputInside: ri.top >= rd.top && ri.bottom <= rd.bottom, panelMax: getComputedStyle(p).maxHeight, overflowY: getComputedStyle(p).overflowY, scrollable: p.scrollHeight >= p.clientHeight };
  })()`);
  check('R3 diálogo de salto visible pegado al borde inferior', jumpOpen.open && Math.abs(jumpOpen.dialogBottom - jumpOpen.vh) <= 1 && jumpOpen.inputInside && jumpOpen.overflowY === 'auto', JSON.stringify(jumpOpen));

  const mockOk = await ev(`(() => {
    try {
      const vv = window.visualViewport;
      Object.defineProperty(vv, 'height', { configurable: true, get: () => 360 });
      Object.defineProperty(vv, 'offsetTop', { configurable: true, get: () => 40 });
      vv.dispatchEvent(new Event('resize'));
      return true;
    } catch (e) { return String(e); }
  })()`);
  await sleep(160);
  const jumpKb = await ev(`(() => {
    const d = document.querySelector('[data-jump-dialog]');
    const p = d.querySelector('.jump-panel');
    const i = d.querySelector('[data-jump-input]');
    const rd = d.getBoundingClientRect(), rp = p.getBoundingClientRect(), ri = i.getBoundingClientRect();
    return { vvBottom: 40 + 360, dialogBottom: Math.round(rd.bottom), panelTop: Math.round(rp.top), panelBottom: Math.round(rp.bottom), panelHeight: Math.round(rp.height), maxHeight: getComputedStyle(p).maxHeight, inputTop: Math.round(ri.top), inputBottom: Math.round(ri.bottom), inputInside: ri.top >= rd.top && ri.bottom <= rd.bottom, visible: ri.top >= 40 && ri.bottom <= 400 && rp.top >= 40 && rp.bottom <= 400, bottomVar: d.style.getPropertyValue('--jump-vv-bottom'), heightVar: d.style.getPropertyValue('--jump-vv-height') };
  })()`);
  check('R4 con teclado simulado el diálogo sube y el buscador queda visible', mockOk === true && jumpKb.dialogBottom === jumpKb.vvBottom && jumpKb.bottomVar === `${jumpKb.vvBottom === 400 ? 844 - 400 : -1}px` && jumpKb.heightVar === '360px' && jumpKb.maxHeight === '344px' && jumpKb.panelHeight <= 344 && jumpKb.inputInside && jumpKb.visible, JSON.stringify({ mockOk, jumpKb }));

  await ev(`(() => {
    const vv = window.visualViewport;
    try { delete vv.height; delete vv.offsetTop; } catch {}
    vv.dispatchEvent(new Event('resize'));
    return true;
  })()`);
  await sleep(160);
  const jumpRestored = await ev(`(() => { const d = document.querySelector('[data-jump-dialog]'); const rd = d.getBoundingClientRect(); return { bottom: Math.round(rd.bottom), vh: window.innerHeight, bottomVar: d.style.getPropertyValue('--jump-vv-bottom'), heightVar: d.style.getPropertyValue('--jump-vv-height') }; })()`);
  check('R5 al cerrar el teclado el diálogo vuelve abajo', Math.abs(jumpRestored.bottom - jumpRestored.vh) <= 1 && jumpRestored.bottomVar === '0px' && parseInt(jumpRestored.heightVar, 10) === jumpRestored.vh, JSON.stringify(jumpRestored));
  await ev(`document.querySelector('[data-jump-close]').click()`);
  await sleep(120);
  const jumpClosed = await ev(`document.querySelector('[data-jump-dialog]').open`);
  check('R6 diálogo cerrado', jumpClosed === false, String(jumpClosed));
}

  // S. Carga por índice y categoría con versión de datos.
  {
    await setViewport(1440, 950);
    await evAsync(`(async () => {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      } catch {}
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      localStorage.clear();
      return true;
    })()`);
    await send('browsingContext.navigate', { context, url: `${BASE}?fresh=${Date.now()}#/`, wait: 'complete' });
    await waitFor(`document.querySelectorAll('.modalities-grid .modality-mini').length >= 7`);
    await sleep(250);
    const sHome = await ev(`(() => {
      const res = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/data/'));
      const cards = [...document.querySelectorAll('.modality-card, .modality-mini')].map((c) => ({
        title: c.querySelector('.modality-title, .modality-mini-title')?.textContent?.trim() || '',
        desc: c.querySelector('.modality-desc, .modality-mini-count')?.textContent?.trim() || '',
        text: c.textContent?.replace(/\\s+/g, ' ').trim() || '',
      }));
      return { res, cards };
    })()`);
    check(
      'S1 inicio carga solo el índice, sin categorías ni traducciones',
      sHome.res.some((n) => n.includes('/data/indice.json')) &&
        !sHome.res.some((n) => n.includes('/data/ejercicios')) &&
        !sHome.res.some((n) => n.includes('/traducciones/')),
      JSON.stringify(sHome.res),
    );
    const favCard = sHome.cards.find((c) => c.title === 'Sprechen');
    check(
      'S2 inicio muestra los totales del índice (Sprechen 619)',
      !!favCard && /619/.test(favCard.desc) && sHome.cards.length >= 8,
      JSON.stringify(sHome.cards.map((c) => ({ title: c.title, desc: c.desc }))),
    );

    await go('#/sprechen/diskussion');
    await waitFor(`document.querySelectorAll('.exercise-card').length === 127`);
    await sleep(200);
    const sDisk = await ev(`(() => ({
      cats: performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/data/ejercicios/')),
      trans: performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/traducciones/')),
      cards: document.querySelectorAll('.exercise-card').length,
    }))()`);
    check(
      'S3 Diskussion carga solo su categoría versionada',
      sDisk.cards === 127 &&
        sDisk.cats.length === 1 &&
        /\/data\/ejercicios\/diskussion\.json\?v=[0-9a-f]{12}$/.test(sDisk.cats[0]) &&
        sDisk.trans.length === 0,
      JSON.stringify(sDisk),
    );

    await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
    await waitFor(`document.querySelector('.exercise-detail [data-traduccion-tarea]:not([hidden])')`);
    await sleep(300);
    const sTrans = await ev(`(() => ({
      trans: performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/traducciones/')),
      cats: performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/data/ejercicios/')),
    }))()`);
    check(
      'S4 abrir Diskussion carga la traducción versionada solo al hacer falta',
      sTrans.trans.length === 1 &&
        /\/data\/traducciones\/(es|uk)\/diskussion\.json\?v=[0-9a-f]{12}$/.test(sTrans.trans[0]) &&
        sTrans.cats.length === 1,
      JSON.stringify(sTrans),
    );

    await go('#/lesen/lesen-1');
    await waitFor(`document.querySelectorAll('.exercise-card').length > 0`);
    await sleep(200);
    const sLesen = await ev(`(() => ({
      cats: performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/data/ejercicios/')),
      cards: document.querySelectorAll('.exercise-card').length,
    }))()`);
    check(
      'S5 Lesen 1 carga solo su categoría sin recargar Diskussion',
      sLesen.cards > 0 &&
        sLesen.cats.length === 2 &&
        sLesen.cats.some((n) => /\/data\/ejercicios\/lesen-1\.json\?v=[0-9a-f]{12}$/.test(n)) &&
        sLesen.cats.filter((n) => n.includes('/data/ejercicios/diskussion.json')).length === 1,
      JSON.stringify(sLesen),
    );

    await go('#/sprechen/diskussion');
    await waitFor(`document.querySelectorAll('.exercise-card').length === 127`);
    await sleep(200);
    const sBack = await ev(
      `performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/data/ejercicios/diskussion.json'))`,
    );
    check('S6 volver a Diskussion usa la categoría ya cargada en memoria', sBack.length === 1, JSON.stringify(sBack));
  }

  // T. Service worker, PWA y funcionamiento sin conexión.
  {
    await go('#/');
    await waitFor(`document.querySelectorAll('.modalities-grid .modality-mini').length >= 7`);
    const swReady = await evAsync(`(async () => {
      if (!('serviceWorker' in navigator)) return { supported: false };
      const reg = await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((resolve) => {
          const t = setTimeout(resolve, 2000);
          navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); resolve(); }, { once: true });
        });
      }
      return { supported: true, active: !!reg.active, controller: !!navigator.serviceWorker.controller, script: reg.active?.scriptURL || '' };
    })()`);
    if (swReady.supported && !swReady.controller) {
      await send('browsingContext.reload', { context, wait: 'complete' });
      await waitFor(`document.querySelectorAll('.modalities-grid .modality-mini').length >= 7`);
    }
    const swCache = await evAsync(`(async () => {
      const keys = await caches.keys();
      const key = keys.find((k) => k.startsWith('dv-')) || keys[0];
      if (!key) return { keys, count: 0 };
      const cache = await caches.open(key);
      const urls = (await cache.keys()).map((r) => r.url);
      const pathOf = (u) => new URL(u).pathname;
      const searchOf = (u) => new URL(u).search;
      const catUrls = urls.filter((u) => pathOf(u).startsWith('/data/ejercicios/') && pathOf(u).endsWith('.json'));
      const transUrls = urls.filter((u) => pathOf(u).startsWith('/data/traducciones/') && pathOf(u).endsWith('.json'));
      return {
        keys,
        controller: !!navigator.serviceWorker.controller,
        count: urls.length,
        shell: urls.some((u) => pathOf(u) === '/styles.css'),
        app: urls.some((u) => pathOf(u) === '/app.js'),
        indice: urls.some((u) => pathOf(u) === '/data/indice.json' && new URL(u).searchParams.has('v')),
        cats: catUrls.length,
        catsVersioned: catUrls.every((u) => searchOf(u).startsWith('?v=')),
        trans: transUrls.length,
        transVersioned: transUrls.every((u) => searchOf(u).startsWith('?v=')),
      };
    })()`);
    check(
      'T1 service worker activo controla la página',
      swReady.supported && swReady.active && swCache.controller === true && /\/sw\.js$/.test(swReady.script),
      JSON.stringify({ swReady, controller: swCache.controller }),
    );
    check(
      'T2 precache contiene shell, índice, 17 categorías y 4 traducciones versionadas',
      swCache.shell &&
        swCache.app &&
        swCache.indice &&
        swCache.cats === 17 &&
        swCache.catsVersioned &&
        swCache.trans === 4 &&
        swCache.transVersioned &&
        swCache.keys.filter((k) => k.startsWith('dv-')).length === 1,
      JSON.stringify(swCache),
    );

    await services.stopServer();
    await sleep(250);
    let offlineReloadError = null;
    try {
      await send('browsingContext.reload', { context, wait: 'complete' });
    } catch (err) {
      offlineReloadError = String(err);
    }
    let offlineHomeOk = false;
    try {
      await waitFor(`document.querySelectorAll('.modalities-grid .modality-mini').length >= 7`, 10000);
      offlineHomeOk = true;
    } catch {}
    const offlineHome = await ev(`({ cards: document.querySelectorAll('.modality-card, .modality-mini').length, hasApp: !!document.querySelector('.home-view'), errorPanel: !!document.querySelector('.error-panel') })`);
    check(
      'T3 sin servidor la recarga carga el inicio desde la caché del SW',
      offlineHomeOk && offlineHome.cards >= 8 && offlineHome.hasApp && !offlineHome.errorPanel,
      JSON.stringify({ offlineReloadError, offlineHome }),
    );

    try {
      await go('#/hoeren/hoeren-1');
      await waitFor(`document.querySelectorAll('.exercise-card').length === 50`, 8000);
    } catch {}
    const offlineHoeren = await ev(`({ cards: document.querySelectorAll('.exercise-card').length, errorPanel: !!document.querySelector('.error-panel'), loading: !!document.querySelector('.loading-panel') })`);
    check(
      'T4 sin servidor Hören 1 carga sus 50 ejercicios desde el precache',
      offlineHoeren.cards === 50 && !offlineHoeren.errorPanel && !offlineHoeren.loading,
      JSON.stringify(offlineHoeren),
    );

    try {
      await go('#/sprechen/diskussion');
      await waitFor(`document.querySelectorAll('.exercise-card').length === 127`, 8000);
      await ev(`document.querySelector('.exercise-card [data-toggle-card]').click()`);
      await waitFor(`document.querySelector('.exercise-detail [data-traduccion-tarea]:not([hidden])')`, 8000);
      await ev(`document.querySelector('.exercise-detail [data-traduccion-tarea]').click()`);
      await waitFor(`document.querySelector('.exercise-detail [data-task-translation]:not([hidden])')`, 8000);
    } catch {}
    const offlineDisk = await ev(`(() => {
      const d = document.querySelector('.exercise-detail');
      const body = d?.querySelector('[data-translation-task-body]');
      return {
        cards: document.querySelectorAll('.exercise-card').length,
        detail: !!d,
        transVisible: !!d?.querySelector('[data-task-translation]:not([hidden])'),
        transText: (body?.textContent || '').trim().slice(0, 80),
        errorPanel: !!document.querySelector('.error-panel'),
      };
    })()`);
    check(
      'T5 sin servidor Diskussion traduce sin conexión desde el precache',
      offlineDisk.cards === 127 && offlineDisk.detail && offlineDisk.transVisible && offlineDisk.transText.length > 10 && !offlineDisk.errorPanel,
      JSON.stringify(offlineDisk),
    );

    await services.startServer();
    await sleep(250);
    let onlineStatus = 0;
    try {
      const r = await fetch(`${BASE}?online=${Date.now()}`, { cache: 'no-store' });
      onlineStatus = r.status;
    } catch {}
    check('T6 al volver el servidor la app sigue operativa', onlineStatus === 200, `HTTP ${onlineStatus}`);
  }

  // U. Exportar e importar progreso.
  {
    await go('#/');
    await waitFor(`document.querySelectorAll('.modalities-grid .modality-mini').length >= 7`);
    await ev(`localStorage.setItem('dv-completados-v1', JSON.stringify({ '14970': true, '13830': true }))`);
    await send('browsingContext.reload', { context, wait: 'complete' });
    await waitFor(`document.querySelectorAll('.modalities-grid .modality-mini').length >= 7`);
    await sleep(200);

    await ev(`(() => {
      window.__origCreateObjectURL = URL.createObjectURL;
      window.__origAnchorClick = HTMLAnchorElement.prototype.click;
      let lastBlob = null;
      URL.createObjectURL = (blob) => { lastBlob = blob; return 'blob:e2e-progress'; };
      HTMLAnchorElement.prototype.click = function () {
        window.__lastExport = {
          download: this.download,
          href: this.getAttribute('href'),
          textPromise: lastBlob ? lastBlob.text() : Promise.resolve(''),
        };
      };
      document.querySelector('[data-export-progress]').click();
      return true;
    })()`);
    const exported = await evAsync(`(async () => {
      for (let i = 0; i < 30 && !window.__lastExport; i++) await new Promise((r) => setTimeout(r, 50));
      if (!window.__lastExport) return null;
      const texto = await window.__lastExport.textPromise;
      let data = null;
      try { data = JSON.parse(texto); } catch {}
      return {
        download: window.__lastExport.download,
        href: window.__lastExport.href,
        data,
        status: document.querySelector('[data-progress-status]')?.textContent?.trim() || '',
      };
    })()`);
    check(
      'U1 exportar descarga un JSON válido con el progreso actual',
      !!exported &&
        /^deutsch-b2-beruf-fortschritt-\d{4}-\d{2}-\d{2}\.json$/.test(exported.download || '') &&
        exported.href === 'blob:e2e-progress' &&
        exported.data?.app === 'deutsch-b2-beruf' &&
        exported.data?.type === 'progress' &&
        exported.data?.version === 1 &&
        Array.isArray(exported.data?.completed) &&
        exported.data.completed.includes('14970') &&
        exported.data.completed.includes('13830') &&
        exported.data.completed.length === 2 &&
        !!exported.status,
      JSON.stringify(exported),
    );

    const newId = await evAsync(`fetch('./data/indice.json').then((r) => r.json()).then((d) => d.secciones['lesen-1'].ids[0])`);
    const payloadOk = JSON.stringify({ app: 'deutsch-b2-beruf', type: 'progress', version: 1, completed: [newId, 'bogus-id'] });
    await ev(`(() => {
      const input = document.querySelector('[data-import-input]');
      const file = new File([${JSON.stringify(payloadOk)}], 'progress.json', { type: 'application/json' });
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    let imported = null;
    for (let i = 0; i < 50; i++) {
      await sleep(100);
      imported = await ev(`(() => {
        let data = {};
        try { data = JSON.parse(localStorage.getItem('dv-completados-v1') || '{}'); } catch {}
        const st = document.querySelector('[data-progress-status]');
        const ids = Object.keys(data).filter((k) => data[k]);
        return { ids, status: st?.textContent?.trim() || '', error: !!st?.classList.contains('is-error'), home: !!document.querySelector('.home-view') };
      })()`);
      if (imported.status && imported.ids.includes(String(newId))) break;
    }
    check(
      'U2 importar fusiona ids válidos, ignora desconocidos y mantiene el progreso previo',
      !!imported &&
        imported.home &&
        !imported.error &&
        imported.ids.includes('14970') &&
        imported.ids.includes('13830') &&
        imported.ids.includes(String(newId)) &&
        !imported.ids.includes('bogus-id') &&
        imported.ids.length === 3 &&
        imported.status.length > 0,
      JSON.stringify({ newId, imported }),
    );

    const payloadBad = JSON.stringify({ foo: 1 });
    await ev(`(() => {
      const input = document.querySelector('[data-import-input]');
      const file = new File([${JSON.stringify(payloadBad)}], 'bad.json', { type: 'application/json' });
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    let badImport = null;
    for (let i = 0; i < 30; i++) {
      await sleep(100);
      badImport = await ev(`(() => {
        let data = {};
        try { data = JSON.parse(localStorage.getItem('dv-completados-v1') || '{}'); } catch {}
        const st = document.querySelector('[data-progress-status]');
        const ids = Object.keys(data).filter((k) => data[k]);
        return { ids, status: st?.textContent?.trim() || '', error: !!st?.classList.contains('is-error') };
      })()`);
      if (badImport.error && badImport.status) break;
    }
    check(
      'U3 importar un archivo inválido avisa de error sin tocar el progreso',
      !!badImport &&
        badImport.error &&
        badImport.status.length > 0 &&
        badImport.ids.length === 3 &&
        badImport.ids.includes('14970') &&
        badImport.ids.includes(String(newId)),
      JSON.stringify(badImport),
    );

    await ev(`(() => {
      if (window.__origCreateObjectURL) URL.createObjectURL = window.__origCreateObjectURL;
      if (window.__origAnchorClick) HTMLAnchorElement.prototype.click = window.__origAnchorClick;
      return true;
    })()`);
  }

  await setViewport(1440, 950);
  try { ws.close(); } catch {}
  return { results, fails };
}
