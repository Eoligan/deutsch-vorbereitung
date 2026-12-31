#!/usr/bin/env node
/**
 * Scraper educativo y respetuoso de los ejercicios de Sprechen (B2 Beruf)
 * de deutsch-vorbereitung.com.
 *
 * Uso:
 *   node scripts/scrape.mjs                 # descarga lo que falte (usa caché)
 *   node scripts/scrape.mjs --limite=2      # máximo 2 ejercicios por categoría (para probar)
 *   node scripts/scrape.mjs --forzar        # ignora la caché de detalles y vuelve a descargar
 *   node scripts/scrape.mjs --forzar-lista  # ignora la caché de los listados
 *   node scripts/scrape.mjs --solo=diskussion
 *
 * El script es secuencial, espera 2,5–3,5 s entre páginas, guarda el HTML en
 * caché y escribe data/ejercicios.json después de cada ejercicio. Si detecta
 * un reto de Cloudflare, 403 o 429 se detiene y conserva lo descargado.
 */
import { setDefaultResultOrder } from 'node:dns';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// Usamos la entrada «slim» (solo htmlparser2): la entrada principal importa
// undici y registra un dispatcher global que hace que Cloudflare marque
// nuestras peticiones como bot.
import { load as loadHtml } from 'cheerio/slim';
import { FUENTES } from './sources.mjs';

// Preferir IPv4: algunas conexiones IPv6 reciben retos de Cloudflare con más frecuencia.
setDefaultResultOrder('ipv4first');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'ejercicios.json');
const CACHE_DIR = path.join(ROOT, '.cache', 'html');

const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const PAUSA_MIN_MS = 2500;
const PAUSA_MAX_MS = 3500;

class StopError extends Error {}

function parseArgs(argv) {
  const out = {};
  for (const arg of argv) {
    const m = arg.match(/^--([^=]+)(?:=(.*))?$/);
    if (!m) continue;
    out[m[1]] = m[2] === undefined ? true : m[2];
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const LIMITE = args.limite !== undefined ? Number(args.limite) : null;
const FORZAR = Boolean(args.forzar);
const FORZAR_LISTA = Boolean(args['forzar-lista']);
const SOLO = args.solo
  ? String(args.solo)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : null;

if (LIMITE !== null && (!Number.isFinite(LIMITE) || LIMITE <= 0)) {
  console.error('El valor de --limite debe ser un número mayor que 0.');
  process.exit(2);
}

const fuentesActivas = FUENTES.filter(
  (f) => f.habilitada && (!SOLO || SOLO.includes(f.id)),
);

if (fuentesActivas.length === 0) {
  console.error('No hay fuentes activas que coincidan con los argumentos.');
  process.exit(2);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pausaEducada = () =>
  sleep(PAUSA_MIN_MS + Math.floor(Math.random() * (PAUSA_MAX_MS - PAUSA_MIN_MS + 1)));

const norm = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();

async function fileExists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

function cachePathFor(key) {
  return path.join(CACHE_DIR, `${key}.html`);
}

function pareceRetoCloudflare(html) {
  const head = html.slice(0, 20000);
  return (
    /<title>\s*Just a moment/i.test(head) ||
    /__cf_chl_|cf-chl-bypass|challenge-error-text|cf-turnstile/i.test(head) ||
    /Checking if the site connection is secure/i.test(head)
  );
}

/**
 * Devuelve el HTML de una URL usando caché en disco si existe.
 * Si la petición falla o hay reto de Cloudflare lanza StopError.
 */
async function obtenerHtml(key, url, { forzar = false, esListado = false } = {}) {
  const cacheFile = cachePathFor(key);
  if (!forzar && (await fileExists(cacheFile))) {
    return readFile(cacheFile, 'utf8');
  }

  let res;
  try {
    res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(45_000),
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'de-DE,de;q=0.9,es;q=0.8,en;q=0.6',
      },
    });
  } catch (err) {
    throw new StopError(`No se pudo conectar con ${url}: ${err.message}`);
  }

  if (res.status === 403 || res.status === 429 || res.status === 503) {
    throw new StopError(
      `La web respondió HTTP ${res.status} en ${url}. Posible límite o protección anti-bots; deteniendo sin insistir.`,
    );
  }
  if (!res.ok) {
    throw new StopError(`La web respondió HTTP ${res.status} en ${url}.`);
  }

  const html = await res.text();
  if (pareceRetoCloudflare(html)) {
    throw new StopError(
      `Cloudflare devolvió un reto en ${url}. Deteniendo sin intentar evitarlo.`,
    );
  }
  if (esListado && !html.includes('exercises__list__item')) {
    throw new StopError(`El listado de ${url} no contiene ejercicios reconocibles.`);
  }

  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(cacheFile, html, 'utf8');
  return html;
}

function parseListado(html, fuente) {
  const $ = loadHtml(html);
  let scope = $(`#${fuente.contenedorId}`);
  if (scope.length === 0) scope = $.root();

  const vistos = new Set();
  const ejercicios = [];

  scope.find('a.exercises__list__item').each((_, el) => {
    const $a = $(el);
    const href = $a.attr('href');
    if (!href) return;

    let url;
    try {
      url = new URL(href, fuente.listadoUrl).href;
    } catch {
      return;
    }
    if (vistos.has(url)) return;
    vistos.add(url);

    const subInfo = norm($a.find('.sub-info').first().text());
    const numero = norm(subInfo.replace(/^Übung\s*/i, '')) || null;
    const titulo = norm($a.find('.title').first().text());
    const idMatch = url.match(/uebung-(\d+)\.html/i);
    const id = idMatch ? idMatch[1] : null;

    if (!id) return;
    ejercicios.push({ id, numero, titulo, url });
  });

  if (ejercicios.length === 0) {
    throw new StopError(`No se encontraron ejercicios en el listado ${fuente.listadoUrl}.`);
  }
  return ejercicios;
}

const TAGS_BLOQUE = new Set(['p', 'div', 'section', 'article', 'header', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const TAGS_PERMITIDOS = new Set(['p', 'ul', 'ol', 'li', 'strong', 'em', 'br']);
const TAGS_A_ELIMINAR =
  'script, style, noscript, svg, button, input, select, textarea, form, iframe, audio, video, [data-dialog-timer], .speaking-example, .speaking-timer, .timer, .speaking-controls';

/**
 * Limpia el HTML de la tarea: conserva solo p, ul, ol, li, strong, em, br,
 * elimina atributos (incluidos estilos inline) y normaliza espacios.
 */
function limpiarHtmlTarea($, contenedor) {
  const clone = contenedor.clone();
  clone.find(TAGS_A_ELIMINAR).remove();
  clone.find('b').each((_, el) => {
    el.tagName = 'strong';
  });
  clone.find('i').each((_, el) => {
    el.tagName = 'em';
  });

  // Procesar de dentro hacia fuera para que las etiquetas internas ya estén limpias.
  const elementos = clone.find('*').toArray().reverse();
  for (const el of elementos) {
    if (el.type !== 'tag') continue;
    const tag = el.tagName.toLowerCase();
    const $el = $(el);

    // Quitar todos los atributos.
    for (const attr of Object.keys(el.attribs ?? {})) $el.removeAttr(attr);

    if (TAGS_PERMITIDOS.has(tag)) continue;

    if (TAGS_BLOQUE.has(tag)) {
      const tieneBloque = $el.children('p, ul, ol, div, section, li, h1, h2, h3, h4, h5, h6').length > 0;
      if (tieneBloque) {
        $el.replaceWith($el.contents());
      } else {
        el.tagName = 'p';
      }
    } else {
      // span, a, u, small, etc. -> desenvolver conservando el texto.
      $el.replaceWith($el.contents());
    }
  }

  // Normalizar nodos de texto.
  clone.find('*').addBack().contents().each((_, node) => {
    if (node.type === 'text') {
      node.data = node.data.replace(/\s+/g, ' ');
      if (node.data.trim() === '' && node.parent?.tagName !== 'p' && node.parent?.tagName !== 'li') {
        node.data = '';
      }
    }
  });

  // Quitar párrafos vacíos.
  clone.find('p').each((_, el) => {
    const $el = $(el);
    if (norm($el.text()) === '' && $el.find('br').length === 0) $el.remove();
  });

  let html = (clone.html() ?? '').trim();
  // Limpiar espacios al principio/final de párrafos y elementos de lista.
  html = html
    .replace(/<p>\s+/g, '<p>')
    .replace(/\s+<\/p>/g, '</p>')
    .replace(/<li>\s+/g, '<li>')
    .replace(/\s+<\/li>/g, '</li>')
    .replace(/\s*<br\s*\/?>\s*/g, '<br>');

  // htmlparser2 serializa los umlauts como entidades numéricas (&#xf6;).
  // Las convertimos a UTF-8 para que el JSON sea legible, sin tocar &lt; &gt; &amp;.
  html = html.replace(/&#(x[0-9a-f]+|\d+);/gi, (match, code) => {
    const cp = code[0].toLowerCase() === 'x' ? Number.parseInt(code.slice(1), 16) : Number.parseInt(code, 10);
    if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff) return match;
    const ch = String.fromCodePoint(cp);
    return ch === '<' || ch === '>' || ch === '&' ? match : ch;
  });

  // Texto plano con separación entre párrafos y elementos de lista (para búsqueda).
  const textoConCortes = html.replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|li|ul|ol)>/gi, ' ');
  const texto = norm(loadHtml(`<div id="txt">${textoConCortes}</div>`)('#txt').text());

  return { html, texto };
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

  // Respaldo: JSON-LD AudioObject.contentUrl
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

function extraerTranscripcion($) {
  const $cont = $('.speaking-example__content').first();
  if ($cont.length === 0) return null;

  const rawHtml = $cont.html() ?? '';
  const preparado = rawHtml
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n\n')
    .replace(/<(p|div|li|h[1-6])(\s[^>]*)?>/gi, '\n');

  const texto = loadHtml(`<div id="t">${preparado}</div>`)('#t').text();
  const limpio = texto
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return limpio || null;
}

function parseEjercicio(html, item, fuente) {
  const $ = loadHtml(html);

  const tituloPagina =
    norm($('h1').first().text()) ||
    norm($('meta[property="og:title"]').attr('content')) ||
    item.titulo;

  let $tarea = $('.task-card .writing-task-content').first();
  if ($tarea.length === 0) $tarea = $('.writing-task-content').first();
  if ($tarea.length === 0) $tarea = $('.task-card').first();

  if ($tarea.length === 0) {
    throw new Error(`No se encontró el contenedor de la tarea en ${item.url}`);
  }

  const instruccion = norm($tarea.find('.speaking-task-instruction').first().text()) || null;
  const { html: tareaHtml, texto: tareaTexto } = limpiarHtmlTarea($, $tarea);

  if (!tareaHtml || tareaTexto.length < 10) {
    throw new Error(`La tarea extraída está vacía o es demasiado corta en ${item.url}`);
  }

  const audioUrl = extraerAudio($, item.url);
  const transcripcion = extraerTranscripcion($);

  return {
    id: item.id,
    numero: item.numero,
    categoria: fuente.id,
    titulo: tituloPagina || item.titulo,
    instruccion,
    tareaHtml,
    tareaTexto,
    audioUrl,
    transcripcion,
    urlOriginal: item.url,
  };
}

function construirJson(fuentes, listados, mapa, metaPrevia = null) {
  const secciones = {};
  const ejercicios = [];

  for (const fuente of fuentes) {
    const items = listados.get(fuente.id);
    if (items) {
      // Fuente procesada en esta ejecución: respetamos el orden del listado.
      const presentes = items.map((it) => mapa.get(it.id)).filter(Boolean);
      secciones[fuente.id] = {
        id: fuente.id,
        parte: fuente.parte,
        titulo: fuente.titulo,
        total: items.length,
        listadoUrl: fuente.listadoUrl,
      };
      ejercicios.push(...presentes);
    } else {
      // Fuente no procesada (p. ej. --solo): conservamos lo ya guardado.
      const previa = metaPrevia?.secciones?.[fuente.id];
      const presentes = [...mapa.values()].filter((e) => e.categoria === fuente.id);
      if (!previa && presentes.length === 0) continue;
      secciones[fuente.id] = {
        id: fuente.id,
        parte: fuente.parte,
        titulo: fuente.titulo,
        total: previa?.total ?? presentes.length,
        listadoUrl: fuente.listadoUrl,
      };
      ejercicios.push(...presentes);
    }
  }

  return {
    meta: {
      generadoEn: new Date().toISOString(),
      fuente: 'https://deutsch-vorbereitung.com',
      total: ejercicios.length,
      secciones,
    },
    ejercicios,
  };
}

async function leerJsonExistente() {
  if (!(await fileExists(DATA_FILE))) {
    return { ejercicios: [], meta: null };
  }
  try {
    const data = JSON.parse(await readFile(DATA_FILE, 'utf8'));
    if (!Array.isArray(data.ejercicios)) return { ejercicios: [], meta: null };
    return data;
  } catch {
    return { ejercicios: [], meta: null };
  }
}

async function guardarJson(fuentes, listados, mapa, metaPrevia = null) {
  const data = construirJson(fuentes, listados, mapa, metaPrevia);
  await mkdir(path.dirname(DATA_FILE), { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(data, null, 2) + '\n', 'utf8');
  return data;
}

async function main() {
  const inicio = Date.now();
  const existente = await leerJsonExistente();
  const mapa = new Map(existente.ejercicios.map((e) => [String(e.id), e]));

  // Conservamos en el JSON las categorías ya descargadas aunque esta ejecución
  // use --solo o --limite (las fuentes deshabilitadas nunca entran).
  const fuentesParaMeta = FUENTES.filter(
    (f) =>
      f.habilitada &&
      (fuentesActivas.some((a) => a.id === f.id) ||
        existente.meta?.secciones?.[f.id] ||
        existente.ejercicios.some((e) => e.categoria === f.id)),
  );

  console.log(`Fuentes activas: ${fuentesActivas.map((f) => f.id).join(', ')}`);
  if (LIMITE !== null) console.log(`Límite de prueba por categoría: ${LIMITE}`);
  if (FORZAR) console.log('Modo --forzar: se ignorará la caché de detalles.');

  // 1) Listados
  const listados = new Map();
  for (const fuente of fuentesActivas) {
    const listKey = `listado-${fuente.id}`;
    if (listados.size > 0) await sleep(1200);
    const html = await obtenerHtml(listKey, fuente.listadoUrl, {
      forzar: FORZAR_LISTA || FORZAR,
      esListado: true,
    });
    const items = parseListado(html, fuente);
    listados.set(fuente.id, items);
    console.log(`Listado ${fuente.id}: ${items.length} ejercicios.`);
  }

  // 2) Ejercicios (secuencial, con pausa solo si hay que descargar de red)
  for (const fuente of fuentesActivas) {
    const todos = listados.get(fuente.id);
    const items = LIMITE === null ? todos : todos.slice(0, LIMITE);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const cacheKey = `detalle-${item.id}`;
      const enCache = !FORZAR && (await fileExists(cachePathFor(cacheKey)));

      if (!enCache && (i > 0 || listados.size > 0)) {
        // Pausa antes de cada descarga nueva para no saturar el servidor.
        await pausaEducada();
      }

      const html = await obtenerHtml(cacheKey, item.url, { forzar: FORZAR });
      const ejercicio = parseEjercicio(html, item, fuente);
      mapa.set(item.id, ejercicio);
      await guardarJson(fuentesParaMeta, listados, mapa, existente.meta);

      const prefijo = `[${fuente.id} ${String(i + 1).padStart(3)}/${String(todos.length).padStart(3)}]`;
      const extras = [
        ejercicio.audioUrl ? 'audio' : 'sin audio',
        ejercicio.transcripcion ? 'transcripción' : 'sin transcripción',
      ].join(', ');
      console.log(`${prefijo} ${item.numero ?? item.id} · ${ejercicio.titulo} (${extras})`);
    }
  }

  const final = await guardarJson(fuentesParaMeta, listados, mapa, existente.meta);
  const segundos = Math.round((Date.now() - inicio) / 1000);
  console.log(`\nHecho: ${final.meta.total} ejercicios guardados en ${path.relative(ROOT, DATA_FILE)} (${segundos}s).`);
}

main().catch(async (err) => {
  const esStop = err instanceof StopError;
  console.error(`\n${esStop ? 'Detenido' : 'Error'}: ${err.message}`);
  if (!esStop) console.error(err.stack);
  console.error('Se conserva todo lo descargado hasta el momento en la caché y en data/ejercicios.json.');
  process.exitCode = 1;
});
