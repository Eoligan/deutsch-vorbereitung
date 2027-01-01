/**
 * Parseo del HTML de deutsch-vorbereitung.com para todas las modalidades
 * de B2 Beruf incluidas en la web.
 *
 * Exporta parseEjercicio(html, item, fuente), que devuelve un objeto listo
 * para data/ejercicios.json. El campo `tipo` de la fuente decide el parser.
 */
import { load as loadHtml } from 'cheerio/slim';

const norm = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();

const fold = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[„“”„«»"'‚‘’`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const TAGS_BLOQUE = new Set([
  'p', 'div', 'section', 'article', 'header', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote',
]);
const TAGS_PERMITIDOS = new Set(['p', 'ul', 'ol', 'li', 'strong', 'em', 'br', 'h3', 'h4', 'u', 'blockquote']);
const TAGS_A_ELIMINAR =
  'script, style, noscript, svg, button, input, select, textarea, form, iframe, audio, video, img, [data-dialog-timer], .speaking-example, .speaking-timer, .timer, .speaking-controls, .exercise-ai-results';

function decodificarEntidades(html) {
  return html.replace(/&#(x[0-9a-f]+|\d+);/gi, (match, code) => {
    const cp = code[0].toLowerCase() === 'x' ? Number.parseInt(code.slice(1), 16) : Number.parseInt(code, 10);
    if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff) return match;
    const ch = String.fromCodePoint(cp);
    return ch === '<' || ch === '>' || ch === '&' ? match : ch;
  });
}

/**
 * Limpia el HTML de un contenedor: conserva solo etiquetas semánticas
 * permitidas, elimina atributos y estilos, y normaliza espacios.
 */
export function limpiarHtml($, contenedor) {
  const clone = contenedor.clone();
  clone.find(TAGS_A_ELIMINAR).remove();
  clone.find('b').each((_, el) => {
    el.tagName = 'strong';
  });
  clone.find('i').each((_, el) => {
    el.tagName = 'em';
  });

  const elementos = clone.find('*').toArray().reverse();
  for (const el of elementos) {
    if (el.type !== 'tag') continue;
    let tag = el.tagName.toLowerCase();
    const $el = $(el);

    for (const attr of Object.keys(el.attribs ?? {})) $el.removeAttr(attr);

    if (TAGS_PERMITIDOS.has(tag)) continue;

    if (tag === 'h1' || tag === 'h2') {
      el.tagName = 'h3';
      continue;
    }
    if (tag === 'h5' || tag === 'h6') {
      el.tagName = 'h4';
      continue;
    }

    if (TAGS_BLOQUE.has(tag)) {
      const tieneBloque = $el.children('p, ul, ol, div, section, li, h1, h2, h3, h4, h5, h6, blockquote').length > 0;
      if (tieneBloque) {
        $el.replaceWith($el.contents());
      } else {
        el.tagName = 'p';
      }
    } else {
      // span, a, small, etc. -> desenvolver conservando el texto.
      $el.replaceWith($el.contents());
    }
  }

  clone.find('*').addBack().contents().each((_, node) => {
    if (node.type === 'text') {
      node.data = node.data.replace(/\s+/g, ' ');
      if (node.data.trim() === '' && node.parent?.tagName !== 'p' && node.parent?.tagName !== 'li') {
        node.data = '';
      }
    }
  });

  clone.find('p').each((_, el) => {
    const $el = $(el);
    if (norm($el.text()) === '' && $el.find('br, span[data-blank]').length === 0) $el.remove();
  });

  let html = (clone.html() ?? '').trim();
  html = html
    .replace(/<p>\s+/g, '<p>')
    .replace(/\s+<\/p>/g, '</p>')
    .replace(/<li>\s+/g, '<li>')
    .replace(/\s+<\/li>/g, '</li>')
    .replace(/\s*<br\s*\/?>\s*/g, '<br>');

  html = decodificarEntidades(html);
  const texto = norm(loadHtml(`<div id="txt">${html.replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|li|ul|ol|h3|h4|blockquote)>/gi, ' ')}</div>`)('#txt').text());
  return { html, texto };
}

function limpiarHtmlDe($, selectorOrEl) {
  const $el = typeof selectorOrEl === 'string' ? $(selectorOrEl).first() : $(selectorOrEl).first();
  if ($el.length === 0) return { html: '', texto: '' };
  return limpiarHtml($, $el);
}

function extraerAudio($, urlOriginal) {
  const candidatos = [];
  $('audio source[src]').each((_, el) => candidatos.push($(el).attr('src')));
  $('audio[src]').each((_, el) => candidatos.push($(el).attr('src')));

  for (const src of candidatos) {
    if (!src || src.startsWith('data:')) continue;
    try {
      return new URL(src, urlOriginal).href;
    } catch {
      /* siguiente */
    }
  }

  let desdeJsonLd = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    if (desdeJsonLd) return;
    try {
      const data = JSON.parse($(el).text());
      const visitar = (node) => {
        if (!node || desdeJsonLd) return;
        if (Array.isArray(node)) {
          node.forEach(visitar);
          return;
        }
        if (typeof node !== 'object') return;
        const tipo = node['@type'];
        const esAudio = tipo === 'AudioObject' || (Array.isArray(tipo) && tipo.includes('AudioObject'));
        if (esAudio && typeof node.contentUrl === 'string') {
          desdeJsonLd = node.contentUrl;
          return;
        }
        Object.values(node).forEach(visitar);
      };
      visitar(data);
    } catch {
      /* JSON-LD inválido: ignorar */
    }
  });

  if (desdeJsonLd) {
    try {
      return new URL(desdeJsonLd, urlOriginal).href;
    } catch {
      return null;
    }
  }
  return null;
}

export function extraerTranscripcion($, selectores = ['.speaking-example__content', '.transcription.exercise-transcription__content']) {
  let $cont = null;
  for (const sel of selectores) {
    const encontrado = $(sel).first();
    if (encontrado.length) {
      $cont = encontrado;
      break;
    }
  }
  if (!$cont) return null;

  const rawHtml = $cont.html() ?? '';
  const preparado = rawHtml
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n\n')
    .replace(/<(p|div|li|h[1-6])(\s[^>]*)?>/gi, '\n');

  const texto = loadHtml(`<div id="t">${preparado}</div>`)('#t').text();
  const limpio = decodificarEntidades(texto)
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return limpio || null;
}

function extraerInstruccion($) {
  const $exp = $('.exercises-explanation .explanation').first();
  if ($exp.length) return norm($exp.text()) || null;
  const $alt = $('.exercises-explanation').first().clone();
  $alt.find('.statistics').remove();
  return norm($alt.text()) || null;
}

function etiquetaOpcion(raw, index) {
  const limpio = norm(raw);
  if (/^[a-hx]$/i.test(limpio)) return { etiqueta: limpio.toLowerCase(), texto: '' };
  if (/^(richtig|falsch)$/i.test(limpio)) return { etiqueta: '', texto: limpio };
  if (limpio.length > 2) return { etiqueta: String.fromCharCode(97 + index), texto: limpio };
  return { etiqueta: limpio, texto: '' };
}

function textoOpcion(op) {
  return op.texto || op.etiqueta;
}

function buscarOpcionPorLetra(opciones, letra) {
  const l = String(letra).toLowerCase();
  const porEtiqueta = opciones.findIndex((o) => o.etiqueta.toLowerCase() === l);
  if (porEtiqueta >= 0) return porEtiqueta;
  const idx = l.charCodeAt(0) - 97;
  if (idx >= 0 && idx < opciones.length) return idx;
  return -1;
}

/**
 * Intenta deducir el índice de la opción correcta a partir del texto/HTML de
 * la explicación de la web original. Devuelve null si no se detecta.
 */
export function detectarSolucion(opciones, explicacionTexto, explicacionHtml = '') {
  if (!opciones.length) return null;
  const texto = norm(explicacionTexto);
  const folded = fold(texto);
  const html = String(explicacionHtml || '');

  const porTextoExacto = (frase) => {
    const f = fold(frase);
    if (!f) return -1;
    return opciones.findIndex((o) => {
      const t = fold(textoOpcion(o));
      return t && (t === f || t.includes(f) || f.includes(t));
    });
  };

  // 0) Explicaciones con marcas ✅ / ❌ por opción (Hören, Lesen …):
  //    «a) … ❌ … b) … ✅ …» o, en richtig/falsch, la cita del enunciado
  //    seguida de ✅ (la afirmación es verdadera) o ❌ (falsa).
  if (texto.includes('✅') || texto.includes('❌')) {
    const mLetraCheck = texto.match(/(?:^|[\s(])([a-hx])\)\s*[^✅❌]{0,260}?✅/i);
    if (mLetraCheck) {
      const idx = buscarOpcionPorLetra(opciones, mLetraCheck[1]);
      if (idx >= 0) return idx;
    }
    const soloRf = opciones.every((o) => /^(richtig|falsch)$/i.test(textoOpcion(o)));
    if (soloRf) {
      const marca = texto.match(/^[^✅❌]{0,400}?([✅❌])/);
      if (marca) {
        const quiero = marca[1] === '✅' ? 'richtig' : 'falsch';
        const idx = opciones.findIndex((o) => fold(textoOpcion(o)) === quiero);
        if (idx >= 0) return idx;
      }
    }
  }

  // 1) Marca ✅ en explicaciones tipo Hören Teil 4.
  if (texto.includes('✅')) {
    const m = texto.match(/✅\s*(?:([a-hx])\)|([^A-ZÄÖÜa-zäöü]{0,6}))/i);
    const despues = texto.slice(texto.indexOf('✅'));
    const mLetra = despues.match(/^✅\s*(?:<strong>)?\s*([a-hx])\)/i) || despues.match(/^✅\s*([a-hx])\)/i);
    if (mLetra) {
      const idx = buscarOpcionPorLetra(opciones, mLetra[1]);
      if (idx >= 0) return idx;
    }
    // Buscar el texto de la opción justo después del ✅.
    for (let i = 0; i < opciones.length; i += 1) {
      const t = fold(textoOpcion(opciones[i]));
      if (t && fold(despues.slice(0, Math.max(160, t.length + 40))).includes(t)) return i;
    }
    if (m) {
      const idx = buscarOpcionPorLetra(opciones, m[1]);
      if (idx >= 0) return idx;
    }
  }

  // 2) Patrones al principio de la explicación:
  //    «1 – f», «2 – a», «1 – falsch», «Maja → b) Stefan», «kein passender Beitrag».
  const corta = texto.slice(0, 160);
  const guionInicio = corta.match(/^\s*(?:\d+\s*[–\-—]\s*)([a-hx])\b/);
  if (guionInicio) {
    const idx = buscarOpcionPorLetra(opciones, guionInicio[1]);
    if (idx >= 0) return idx;
  }
  const rfCorta = corta.match(/^\s*(?:\d+\s*[–\-—]\s*)?(richtig|falsch)\b/i);
  if (rfCorta) {
    const idx = opciones.findIndex((o) => fold(textoOpcion(o)) === fold(rfCorta[1]));
    if (idx >= 0) return idx;
  }
  const flecha = corta.match(/→\s*([a-hx])\b/);
  if (flecha) {
    const idx = buscarOpcionPorLetra(opciones, flecha[1]);
    if (idx >= 0) return idx;
  }
  if (/kein\w*\s+passend/i.test(corta)) {
    const idx = opciones.findIndex((o) => o.etiqueta.toLowerCase() === 'x' || /kein\w*\s+passend/i.test(textoOpcion(o)));
    if (idx >= 0) return idx;
  }

  // 3) Richtig/Falsch sin letra: «Richtige Antwort: Falsch».
  const rf = texto.match(/(?:richtige\s+antwort(?:\s+(?:ist|lautet))?|die\s+richtige\s+antwort\s+ist|richtig\s+ist)\s*[:\-–]?\s*(richtig|falsch)\b/i);
  if (rf) {
    const idx = opciones.findIndex((o) => fold(textoOpcion(o)) === fold(rf[1]));
    if (idx >= 0) return idx;
  }

  // 4) Explicaciones con «Richtige Antwort: b) …», «Die richtige Antwort ist b, …», «Richtig ist b) …».
  const frase = texto.match(
    /(?:richtige\s+antwort(?:\s+(?:ist|lautet))?|die\s+richtige\s+antwort\s+ist|richtig\s+ist|lösung)\s*[:\-–]?\s*(?:<strong>)?\s*([a-hx])(?:\s*[).,;:]|\s*$)/i,
  );
  if (frase) {
    const idx = buscarOpcionPorLetra(opciones, frase[1]);
    if (idx >= 0) return idx;
  }

  // 5) «kein passender Beitrag» en cualquier punto → opción x.
  if (/kein\w*\s+passend/i.test(texto)) {
    const idx = opciones.findIndex((o) => o.etiqueta.toLowerCase() === 'x' || /kein\w*\s+passend/i.test(textoOpcion(o)));
    if (idx >= 0) return idx;
  }

  // 5b) «In Text a) …», «Antwort b) …», «mit "x" markiert».
  const enTexto = texto.match(/\b(?:In\s+)?Text\s+([a-hx])\)/i) || texto.match(/\bAntwort\s+([a-hx])\)/i);
  if (enTexto) {
    const idx = buscarOpcionPorLetra(opciones, enTexto[1]);
    if (idx >= 0) return idx;
  }
  const marcado = texto.match(/\bmit\s+["„“']?([a-hx])(?:\)|["„“'])?\s+markiert/i);
  if (marcado) {
    const idx = buscarOpcionPorLetra(opciones, marcado[1]);
    if (idx >= 0) return idx;
  }
  if (/„?Keine\s+Lösung“?\s+(?:ist\s+)?korrekt/i.test(texto) || /keine\s+der\s+Antworten\s+zutreffend/i.test(texto)) {
    const idx = opciones.findIndex((o) => o.etiqueta.toLowerCase() === 'x' || /keine\s+lösung/i.test(textoOpcion(o)));
    if (idx >= 0) return idx;
  }

  // 6) La explicación empieza directamente por «b) …» o «a) …».
  const inicioLetra = texto.match(/^([a-hx])\)\s/);
  if (inicioLetra) {
    const idx = buscarOpcionPorLetra(opciones, inicioLetra[1]);
    if (idx >= 0) return idx;
  }

  // 7) Coincidencia del texto de la opción con la explicación.
  for (let i = 0; i < opciones.length; i += 1) {
    const t = fold(textoOpcion(opciones[i]));
    if (t.length >= 12 && folded.includes(t)) return i;
  }

  // 8) Letra suelta tras «Richtige Antwort» sin paréntesis.
  const sinParen = texto.match(/(?:richtige\s+antwort(?:\s+ist)?|richtig\s+ist)\s*[:\-–]?\s*([a-hx])\b/i);
  if (sinParen) {
    const idx = buscarOpcionPorLetra(opciones, sinParen[1]);
    if (idx >= 0) return idx;
  }

  // 9) Por si el HTML conserva marcas de la respuesta correcta.
  if (/class="[^"]*(?:correct|right|success)[^"]*"/i.test(html)) {
    const m = html.match(/class="[^"]*(?:correct|right|success)[^"]*"[^>]*>\s*([a-hx])\)/i);
    if (m) {
      const idx = buscarOpcionPorLetra(opciones, m[1]);
      if (idx >= 0) return idx;
    }
  }

  return null;
}

function textoPreguntas(preguntas) {
  return preguntas
    .map((p) => {
      const ops = (p.opciones ?? []).map((o) => textoOpcion(o)).join(' ');
      return [p.enunciadoHtml ? loadHtml(`<div>${p.enunciadoHtml}</div>`).text() : '', ops].join(' ');
    })
    .join(' ');
}

function parsePreguntasQuiz($) {
  const preguntas = [];
  $('.answer.paper .question-wrapper').each((_, el) => {
    const $q = $(el);
    const numero = norm($q.find('.question-number').first().text()) || String(preguntas.length + 1);
    const $title = $q.find('.question-title').first();
    const enunciado = limpiarHtmlDe($, $title.length ? $title : $q.find('.question-content').first());

    const opciones = [];
    $q.find('.radio-list label.radio-item').each((_, lab) => {
      const $lab = $(lab);
      const raw = norm($lab.find('.label').first().text());
      if (!raw) return;
      opciones.push(etiquetaOpcion(raw, opciones.length));
    });

    const exp = limpiarHtmlDe($, $q.find('.explanation .collapsible-content').first());
    const explicacionHtml = exp.texto ? exp.html : null;
    const solucion = explicacionHtml ? detectarSolucion(opciones, exp.texto, exp.html) : null;

    preguntas.push({
      numero,
      tipo: 'radio',
      enunciadoHtml: enunciado.html || (opciones.length ? '' : ''),
      opciones,
      solucion,
      explicacionHtml,
    });
  });
  return preguntas;
}

const HTML_RESULTADO = new Set(['p', 'ul', 'ol', 'li', 'blockquote', 'h3', 'h4', 'table', 'tr', 'td', 'th']);

function parseLesen($, item, fuente, titulo, instruccion) {
  const $tarea = $('.task-wrapper > .task.paper').first();
  const $contenedor = $tarea.find('.scroll-container').first();
  let contexto;
  if ($contenedor.length) {
    contexto = limpiarHtml($, $contenedor);
  } else if ($tarea.length) {
    contexto = limpiarHtml($, $tarea);
  } else {
    throw new Error(`No se encontró el texto de lectura en ${item.url}`);
  }
  if (contexto.texto.length < 40) throw new Error(`Texto de lectura demasiado corto en ${item.url}`);

  const preguntas = parsePreguntasQuiz($);
  if (!preguntas.length) throw new Error(`No se encontraron preguntas en ${item.url}`);

  return {
    id: item.id,
    numero: item.numero,
    categoria: fuente.id,
    tipo: 'lesen',
    titulo,
    instruccion,
    tareaHtml: contexto.html,
    tareaTexto: norm(`${instruccion ?? ''} ${contexto.texto} ${textoPreguntas(preguntas)}`),
    preguntas,
    audioUrl: null,
    transcripcion: null,
    urlOriginal: item.url,
  };
}

function parseHoeren($, item, fuente, titulo, instruccion) {
  const audioUrl = extraerAudio($, item.url);
  if (!audioUrl) throw new Error(`No se encontró audio en ${item.url}`);
  const transcripcion = extraerTranscripcion($);
  if (!transcripcion) throw new Error(`No se encontró transcripción en ${item.url}`);
  const preguntas = parsePreguntasQuiz($);
  if (!preguntas.length) throw new Error(`No se encontraron preguntas en ${item.url}`);

  return {
    id: item.id,
    numero: item.numero,
    categoria: fuente.id,
    tipo: 'hoeren',
    titulo,
    instruccion,
    tareaHtml: null,
    tareaTexto: norm(`${instruccion ?? ''} ${textoPreguntas(preguntas)}`),
    preguntas,
    audioUrl,
    transcripcion,
    urlOriginal: item.url,
  };
}

function parseLesenSchreiben($, item, fuente, titulo, instruccion) {
  const $contexto = $('.writing-context').first();
  if ($contexto.length === 0) throw new Error(`No se encontró el contexto de lectura en ${item.url}`);
  const assign = limpiarHtmlDe($, $contexto.find('.reading-writing-assignment').first());
  const mensaje = limpiarHtmlDe($, $contexto.find('.reading-writing-message').first());
  let tareaHtml = '';
  if (assign.texto) tareaHtml += `<h3>Aufgabe</h3>${assign.html}`;
  if (mensaje.texto) tareaHtml += `<h3>Nachricht</h3>${mensaje.html}`;
  if (!tareaHtml) tareaHtml = limpiarHtml($, $contexto).html;

  const preguntas = [];
  $('fieldset.writing-reading-question').each((_, el) => {
    const $fs = $(el);
    const numero = norm($fs.find('.writing-reading-number').first().text()) || String(preguntas.length + 1);
    const $legend = $fs.find('legend').first().clone();
    $legend.find('.writing-reading-number').remove();
    const enunciado = limpiarHtml($, $legend);

    const opciones = [];
    $fs.find('label.writing-reading-answer').each((_, lab) => {
      const $lab = $(lab);
      const raw = norm($lab.find('.writing-reading-label').first().text()) || norm($lab.text());
      if (!raw) return;
      opciones.push({ etiqueta: String.fromCharCode(97 + opciones.length), texto: raw });
    });

    const exp = limpiarHtmlDe($, $fs.find('.writing-reading-explanation .collapsible-content').first());
    const explicacionHtml = exp.texto ? exp.html : null;
    const solucion = explicacionHtml ? detectarSolucion(opciones, exp.texto, exp.html) : null;

    preguntas.push({
      numero,
      tipo: 'radio',
      enunciadoHtml: enunciado.html,
      opciones,
      solucion,
      explicacionHtml,
    });
  });
  if (!preguntas.length) throw new Error(`No se encontraron preguntas en ${item.url}`);

  const exampleTitle = norm($('.writing-example__title').first().text()).replace(/:\s*$/, '') || null;
  const example = limpiarHtmlDe($, $('.writing-example__content').first());

  return {
    id: item.id,
    numero: item.numero,
    categoria: fuente.id,
    tipo: 'lesen-schreiben',
    titulo,
    instruccion,
    tareaHtml,
    tareaTexto: norm(`${instruccion ?? ''} ${assign.texto} ${mensaje.texto} ${textoPreguntas(preguntas)}`),
    preguntas,
    ejemploHtml: example.html || null,
    ejemploTitulo: exampleTitle,
    audioUrl: null,
    transcripcion: null,
    urlOriginal: item.url,
  };
}

function parseHoerenSchreiben($, item, fuente, titulo, instruccion) {
  const audioUrl = extraerAudio($, item.url);
  if (!audioUrl) throw new Error(`No se encontró audio en ${item.url}`);
  const transcripcion = extraerTranscripcion($);
  if (!transcripcion) throw new Error(`No se encontró transcripción en ${item.url}`);

  const preguntas = [];
  $('.answer.paper .question-wrapper').each((_, el) => {
    const $w = $(el);
    const $q = $w.find('.question').first().length ? $w.find('.question').first() : $w;
    const numero = norm($q.find('.question-number').first().text()) || String(preguntas.length + 1);
    const enunciado = limpiarHtmlDe($, $q.find('.question-title').first());
    if (!enunciado.html) enunciado.html = `<p>Frage ${numero}</p>`;

    const opciones = [];
    $q.find('.radio-list label.radio-item').each((_, lab) => {
      const $lab = $(lab);
      const raw = norm($lab.find('.label').first().text());
      if (!raw) return;
      opciones.push({ etiqueta: String.fromCharCode(97 + opciones.length), texto: raw });
    });

    if (opciones.length) {
      preguntas.push({
        numero,
        tipo: 'radio',
        enunciadoHtml: enunciado.html,
        opciones,
        solucion: null,
        explicacionHtml: null,
      });
      return;
    }

    const inputs = $q.find('.input-container input').length || $q.find('.input-container').length || $w.find('.input-container input').length;
    const multiline = $q.find('.input-list--multiline').length > 0 || inputs > 2;
    preguntas.push({
      numero,
      tipo: multiline ? 'textarea' : 'texto',
      enunciadoHtml: enunciado.html,
      opciones: [],
      solucion: null,
      explicacionHtml: null,
    });
  });
  if (!preguntas.length) throw new Error(`No se encontraron preguntas en ${item.url}`);

  return {
    id: item.id,
    numero: item.numero,
    categoria: fuente.id,
    tipo: 'hoeren-schreiben',
    titulo,
    instruccion,
    tareaHtml: null,
    tareaTexto: norm(`${instruccion ?? ''} ${textoPreguntas(preguntas)}`),
    preguntas,
    audioUrl,
    transcripcion,
    urlOriginal: item.url,
  };
}

const PALABRAS_VACIAS = new Set(
  (
    'der die das den dem des ein eine einen einem einer eines und oder aber zu zum zur in im an am auf ' +
    'für mit von vom bei beim aus als wie dass ob nicht kein keine keinen keinem keiner sich man es er sie ihr ' +
    'ihre ihren ihrem ihrer sein seine seinen seinem seiner werden wird ist sind war waren hat haben kann können ' +
    'muss müssen soll sollen will wollen darf dürfen noch schon auch nur so dort hier dieser diese dieses diesem ' +
    'diesen jeder jede jedes alle allen allem aller mehr sehr oft wenn weil denn dass damit dazu dabei'
  ).split(/\s+/),
);

function tokensSignificativos(texto) {
  return fold(texto)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !PALABRAS_VACIAS.has(t));
}

function limpiarCandidato(raw) {
  return norm(raw)
    .replace(/^[„“”"'’(\[]+/, '')
    .replace(/[)\].,;:!?„“”"'’]+$/g, '')
    .trim();
}

/** Posibles palabras-clave de un bloque de explicación de Sprachbausteine. */
function candidatosBloqueSprachbausteine(bloque) {
  const cands = [];
  const add = (s) => {
    const t = limpiarCandidato(s);
    if (t.length >= 2 && !cands.some((c) => fold(c) === fold(t))) cands.push(t);
  };

  const strong = norm(bloque.strong).replace(/[:.\s]+$/g, '');
  if (strong) {
    // Formatos: «(c - Dahin):», «Zum:», «"Arbeitszufriedenheit"», «NICHT NUR, SONDERN:».
    const paren = strong.match(/^\(([a-z])?\s*[-–—]\s*(.+)\)$/i);
    if (paren) add(paren[2]);
    add(strong);
    for (const parte of strong.split(/[,/;]/)) add(parte);
  }
  const texto = bloque.texto;
  // «✅ bereits → …», «(1) wie …», «"besonders" - …», «Ernährungsworkshops - …».
  const mCheck = texto.match(/✅\s*[„“"'’]?([^„“"'’→:\-–—]{2,60})[„“"'’]?\s*(?:→|[-–—:])/);
  if (mCheck) add(mCheck[1]);
  const mNum = texto.match(/^\(\d+\)\s*([^„“"'’(\n]{2,60}?)\s*(?:[„“"'’]|passt\b|wird\b|[-–—:])/);
  if (mNum) add(mNum[1]);
  const mComillas = texto.match(/^[„“"'’]([^„“"'’]{2,60})[„“"'’]/);
  if (mComillas) add(mComillas[1]);
  const mInicio = texto.match(/^([A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß\- ]{1,50}?)\s*(?:[-–—:]|\bpasst\b|\bwird\b)/);
  if (mInicio) add(mInicio[1]);
  return cands;
}

/**
 * Evalúa qué opción de un hueco corresponde a un bloque de explicación.
 * Devuelve { score, idx, ambiguo }.
 */
function evaluarBloqueHuecoSprachbausteine(bloque, hueco) {
  const opciones = hueco.opciones ?? [];
  const cands = candidatosBloqueSprachbausteine(bloque);
  const toksTexto = tokensSignificativos(bloque.texto);
  let mejor = { score: 0, idx: -1, ambiguo: false };

  for (let i = 0; i < opciones.length; i += 1) {
    const opcion = opciones[i];
    const fo = fold(opcion);
    if (!fo) continue;
    const toksO = tokensSignificativos(opcion);
    let score = 0;
    for (const cand of cands) {
      const fc = fold(cand);
      if (fc.length < 2) continue;
      const toksC = tokensSignificativos(cand);
      if (fo === fc) score = Math.max(score, 100);
      else if (toksO.length && toksO.every((t) => toksC.includes(t))) score = Math.max(score, 93);
      else if (fc.length >= 5 && fo.length >= 5 && (fo.startsWith(fc) || fc.startsWith(fo))) score = Math.max(score, 88);
      else if (fc.length >= 6 && fo.includes(fc)) score = Math.max(score, 84);
    }
    if (toksO.length >= 2) {
      const comunes = toksO.filter((t) => toksTexto.includes(t) || toksTexto.some((x) => x.startsWith(t.slice(0, 6)) && t.length >= 6)).length;
      const ratio = comunes / toksO.length;
      if (ratio >= 0.75) score = Math.max(score, Math.round(55 + ratio * 20));
    }
    if (score > mejor.score) mejor = { score, idx: i, ambiguo: false };
    else if (score === mejor.score && score > 0 && i !== mejor.idx) mejor.ambiguo = true;
  }
  return mejor;
}

/** Agrupa la explicación de Sprachbausteine en bloques (uno por hueco). */
function extraerBloquesSprachbausteine($, $exp) {
  const bloques = [];
  const $listas = $exp.children('ul, ol');
  if ($listas.length) {
    $listas.each((_, lista) => {
      $(lista)
        .children('li')
        .each((_, li) => {
          const $li = $(li);
          const limpio = limpiarHtml($, $li);
          bloques.push({
            strong: norm($li.find('strong').first().text()),
            texto: norm($li.text()),
            html: limpio.html || null,
          });
        });
    });
    if (bloques.length) return bloques;
  }

  // Sin listas: agrupar por encabezados, marcas ✅ o párrafos entrecomillados.
  const volcar = (nodos) => {
    if (!nodos.length) return;
    let html = '';
    let texto = '';
    let strong = '';
    for (const el of nodos) {
      const $el = $(el);
      const limpio = limpiarHtml($, $el);
      html += limpio.html;
      texto += ' ' + limpio.texto;
      if (!strong) strong = norm($el.find('strong').first().text());
    }
    bloques.push({ strong, texto: norm(texto), html: html || null });
  };
  let actual = null;
  const hijos = $exp.children().toArray();
  for (const el of hijos) {
    const $el = $(el);
    const tag = (el.tagName || '').toLowerCase();
    const txt = norm($el.text());
    let tipoNuevo = null;
    if (/^h[3-6]$/.test(tag)) tipoNuevo = 'heading';
    else if (/^✅/.test(txt)) tipoNuevo = 'check';
    else if (/^\(\d+\)/.test(txt) || /^\d+[.)]\s/.test(txt)) tipoNuevo = 'heading';
    else if (/^[„“"'’]/.test(txt) && (!actual || actual.tipo === 'quote')) tipoNuevo = 'quote';
    if (tipoNuevo) {
      if (actual) volcar(actual.nodos);
      actual = { tipo: tipoNuevo, nodos: [el] };
    } else if (actual) {
      actual.nodos.push(el);
    } else {
      actual = { tipo: 'plain', nodos: [el] };
    }
  }
  if (actual) volcar(actual.nodos);
  return bloques;
}

/** Asigna soluciones/explicaciones a los huecos a partir de los bloques. */
function asignarSolucionesSprachbausteine(huecos, bloques) {
  if (!bloques.length) return;
  const pares = [];
  bloques.forEach((b, bi) => {
    huecos.forEach((h, hi) => {
      if (h.solucion !== null) return;
      const r = evaluarBloqueHuecoSprachbausteine(b, h);
      if (r.score > 0 && !r.ambiguo && r.idx >= 0) {
        pares.push({ bi, hi, idx: r.idx, score: r.score });
      }
    });
  });
  // A igual puntuación, preferir la correspondencia posicional bloque↔hueco.
  pares.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const posA = a.bi === a.hi ? 0 : 1;
    const posB = b.bi === b.hi ? 0 : 1;
    if (posA !== posB) return posA - posB;
    return a.bi - b.bi || a.hi - b.hi;
  });

  const usadosBloques = new Set();
  const usadosHuecos = new Set();
  const asignar = (p) => {
    usadosBloques.add(p.bi);
    usadosHuecos.add(p.hi);
    huecos[p.hi].solucion = p.idx;
    huecos[p.hi].explicacionHtml = bloques[p.bi].html;
  };

  if (bloques.length === huecos.length) {
    // 1) Mismo número de bloques y huecos: cada bloque i va al hueco i si encaja.
    for (let i = 0; i < huecos.length; i += 1) {
      const p = pares.find((x) => x.bi === i && x.hi === i);
      if (p) asignar(p);
    }
    // 2) Resto por mejor puntuación (sin reutilizar bloques ni huecos).
    for (const p of pares) {
      if (usadosBloques.has(p.bi) || usadosHuecos.has(p.hi)) continue;
      asignar(p);
    }
    return;
  }

  // Con distinto número de bloques y huecos no se puede asumir la posición:
  // solo se asignan al principio los bloques con una palabra-clave simple.
  for (let i = 0; i < Math.min(bloques.length, huecos.length); i += 1) {
    const palabra = fold(bloques[i].strong.replace(/[:.\s]+$/g, ''));
    if (!/^[a-z0-9äöüß]+$/.test(palabra)) break;
    const p = pares.find((x) => x.bi === i && x.hi === i);
    if (!p) break;
    asignar(p);
  }
}

function parseSprachbausteine($, item, fuente, titulo, instruccion) {
  const $passage = $('.task.paper .scroll-container').first();
  if ($passage.length === 0) throw new Error(`No se encontró el texto con huecos en ${item.url}`);

  // Sustituimos cada hueco por un token de texto antes de sanitizar.
  const clone = $passage.clone();
  const huecos = [];
  clone.find('.blank').each((idx, el) => {
    const $blank = $(el);
    const numero = norm($blank.find('.number').first().text()) || String(idx + 1);
    const opciones = [];
    $blank.find('.dropdown-menu .dropdown-item').each((_, opt) => {
      const texto = norm($(opt).text());
      if (texto) opciones.push(texto);
    });
    huecos.push({ numero, opciones, solucion: null, explicacionHtml: null });
    $blank.replaceWith(` @@BLANK_${numero}@@ `);
  });
  if (!huecos.length) throw new Error(`No se encontraron huecos en ${item.url}`);

  const passage = limpiarHtml($, clone);
  if (passage.texto.length < 40) throw new Error(`Texto con huecos demasiado corto en ${item.url}`);
  const tareaHtml = passage.html.replace(/@@BLANK_(\d+)@@/g, (_, n) => `<span data-blank="${n}"></span>`);

  // Explicaciones/soluciones del answer.
  const $exp = $('.answer.paper .explanation .collapsible-content').first();
  let explicacionGeneralHtml = null;
  if ($exp.length) {
    const expLimpia = limpiarHtml($, $exp);
    if (expLimpia.texto) explicacionGeneralHtml = expLimpia.html;
    const bloques = extraerBloquesSprachbausteine($, $exp);
    asignarSolucionesSprachbausteine(huecos, bloques);
  }

  return {
    id: item.id,
    numero: item.numero,
    categoria: fuente.id,
    tipo: 'sprachbausteine',
    titulo,
    instruccion,
    tareaHtml,
    tareaTexto: norm(`${instruccion ?? ''} ${passage.texto} ${huecos.flatMap((h) => h.opciones).join(' ')}`),
    huecos,
    explicacionGeneralHtml,
    audioUrl: null,
    transcripcion: null,
    urlOriginal: item.url,
  };
}

function parseSchreiben($, item, fuente, titulo, instruccion) {
  let $tarea = $('.writing-task-card .writing-task-content').first();
  if ($tarea.length === 0) $tarea = $('.writing-task-content').first();
  if ($tarea.length === 0) $tarea = $('.writing-task-card').first();
  if ($tarea.length === 0) throw new Error(`No se encontró la tarea de escritura en ${item.url}`);

  const task = limpiarHtml($, $tarea);
  if (task.texto.length < 20) throw new Error(`La tarea de escritura está vacía en ${item.url}`);

  const example = limpiarHtmlDe($, $('.writing-example__content').first());
  const exampleTitle = norm($('.writing-example__title').first().text()).replace(/:\s*$/, '') || null;
  const audioUrl = extraerAudio($, item.url);

  return {
    id: item.id,
    numero: item.numero,
    categoria: fuente.id,
    tipo: 'schreiben',
    titulo,
    instruccion,
    tareaHtml: task.html,
    tareaTexto: norm(`${instruccion ?? ''} ${task.texto}`),
    ejemploHtml: example.html || null,
    ejemploTitulo: exampleTitle,
    audioUrl,
    transcripcion: null,
    urlOriginal: item.url,
  };
}

function parseSprechen($, item, fuente, titulo) {
  let $tarea = $('.task-card .writing-task-content').first();
  if ($tarea.length === 0) $tarea = $('.writing-task-content').first();
  if ($tarea.length === 0) $tarea = $('.task-card').first();
  if ($tarea.length === 0) throw new Error(`No se encontró el contenedor de la tarea en ${item.url}`);

  const instruccion = norm($tarea.find('.speaking-task-instruction').first().text()) || extraerInstruccion($);
  const { html: tareaHtml, texto: tareaTexto } = limpiarHtml($, $tarea);
  if (!tareaHtml || tareaTexto.length < 10) {
    throw new Error(`La tarea extraída está vacía o es demasiado corta en ${item.url}`);
  }

  const audioUrl = extraerAudio($, item.url);
  const transcripcion = extraerTranscripcion($, ['.speaking-example__content']);

  return {
    id: item.id,
    numero: item.numero,
    categoria: fuente.id,
    tipo: 'sprechen',
    titulo,
    instruccion,
    tareaHtml,
    tareaTexto,
    audioUrl,
    transcripcion,
    urlOriginal: item.url,
  };
}

function parseWortschatz($, item, fuente) {
  const palabra = norm($('h1').first().text()) || norm(item.titulo);
  const gramatica = norm($('.question-subtitle em').first().text()) || norm($('.question-subtitle').first().text());

  const idMatch = String(item.url ?? '').match(/-wort-(\d+)\.html/i);
  const idEsperado = idMatch ? idMatch[1] : null;

  const opciones = [];
  let solucion = null;
  $('label.radio-item').each((_, lab) => {
    const $lab = $(lab);
    const value = norm($lab.find('input[type="radio"]').first().attr('value'));
    const $label = $lab.find('.label').first();
    const texto = limpiarHtml($, $label).texto || norm($label.text());
    if (!texto) return;
    if (idEsperado && value === idEsperado) solucion = opciones.length;
    opciones.push({ etiqueta: String.fromCharCode(97 + opciones.length), texto });
  });

  if (!palabra) throw new Error(`No se encontró la palabra en ${item.url}`);
  if (opciones.length < 2) throw new Error(`No se encontraron opciones en ${item.url}`);

  const enunciadoHtml = `<p>Was bedeutet <strong>${palabra}</strong>?</p>${
    gramatica ? `<p><em>${gramatica}</em></p>` : ''
  }`;
  const titulo = norm(String(item.titulo ?? '').replace(/\s*\([^)]*\)\s*$/, '')) || palabra;

  return {
    id: item.id,
    numero: item.numero,
    categoria: fuente.id,
    tipo: 'wortschatz',
    titulo,
    instruccion: null,
    tareaHtml: null,
    tareaTexto: norm(`${palabra} ${gramatica} ${opciones.map((o) => o.texto).join(' ')}`),
    preguntas: [
      {
        numero: '1',
        tipo: 'radio',
        enunciadoHtml,
        opciones,
        solucion,
        explicacionHtml: null,
      },
    ],
    audioUrl: null,
    transcripcion: null,
    urlOriginal: item.url,
  };
}

export function parseEjercicio(html, item, fuente) {
  const $ = loadHtml(html);
  const titulo =
    norm($('h1').first().text()) ||
    norm($('meta[property="og:title"]').attr('content')) ||
    item.titulo;
  const instruccion = extraerInstruccion($);

  switch (fuente.tipo) {
    case 'sprechen':
      return parseSprechen($, item, fuente, titulo);
    case 'lesen':
      return parseLesen($, item, fuente, titulo, instruccion);
    case 'hoeren':
      return parseHoeren($, item, fuente, titulo, instruccion);
    case 'lesen-schreiben':
      return parseLesenSchreiben($, item, fuente, titulo, instruccion);
    case 'hoeren-schreiben':
      return parseHoerenSchreiben($, item, fuente, titulo, instruccion);
    case 'sprachbausteine':
      return parseSprachbausteine($, item, fuente, titulo, instruccion);
    case 'schreiben':
      return parseSchreiben($, item, fuente, titulo, instruccion);
    case 'wortschatz':
      return parseWortschatz($, item, fuente);
    default:
      throw new Error(`Tipo de fuente desconocido «${fuente.tipo}» (${fuente.id})`);
  }
}

// Utilidades exportadas para pruebas y verificación.
export { norm as normTexto, fold as normalizarTexto };
