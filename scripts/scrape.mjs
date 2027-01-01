#!/usr/bin/env node
/**
 * Scraper educativo y respetuoso de los ejercicios de B2 Beruf
 * de deutsch-vorbereitung.com (Sprechen, Lesen, Hören, Schreiben …).
 *
 * Uso:
 *   node scripts/scrape.mjs                 # descarga lo que falte (usa caché)
 *   node scripts/scrape.mjs --limite=2      # máximo 2 ejercicios por categoría (para probar)
 *   node scripts/scrape.mjs --forzar        # ignora la caché de detalles y vuelve a descargar
 *   node scripts/scrape.mjs --forzar-lista  # ignora la caché de los listados
 *   node scripts/scrape.mjs --solo=diskussion,lesen-1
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
import { parseEjercicio } from './parse.mjs';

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
  let scope = fuente.contenedorId ? $(`#${fuente.contenedorId}`) : $.root();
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
    const wortMatch = idMatch ? null : url.match(/-wort-(\d+)\.html/i);
    const id = idMatch ? idMatch[1] : wortMatch ? `wort-${wortMatch[1]}` : null;

    if (!id) return;
    ejercicios.push({ id, numero, titulo, url });
  });

  if (ejercicios.length === 0) {
    throw new StopError(`No se encontraron ejercicios en el listado ${fuente.listadoUrl}.`);
  }
  return ejercicios;
}

function construirJson(fuentes, listados, mapa, metaPrevia = null) {
  const secciones = {};
  const ejercicios = [];

  for (const fuente of fuentes) {
    const items = listados.get(fuente.id);
    if (items) {
      const presentes = items.map((it) => mapa.get(it.id)).filter(Boolean);
      secciones[fuente.id] = {
        id: fuente.id,
        grupo: fuente.grupo,
        tipo: fuente.tipo,
        parte: fuente.parte,
        titulo: fuente.titulo,
        total: items.length,
        listadoUrl: fuente.listadoUrl,
      };
      ejercicios.push(...presentes);
    } else {
      const previa = metaPrevia?.secciones?.[fuente.id];
      const presentes = [...mapa.values()].filter((e) => e.categoria === fuente.id);
      if (!previa && presentes.length === 0) continue;
      secciones[fuente.id] = {
        id: fuente.id,
        grupo: fuente.grupo,
        tipo: fuente.tipo,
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

      if (!enCache) {
        // Pausa antes de cada descarga nueva para no saturar el servidor.
        await pausaEducada();
      }

      const html = await obtenerHtml(cacheKey, item.url, { forzar: FORZAR });
      const ejercicio = parseEjercicio(html, item, fuente);
      mapa.set(item.id, ejercicio);
      await guardarJson(fuentesParaMeta, listados, mapa, existente.meta);

      const prefijo = `[${fuente.id} ${String(i + 1).padStart(3)}/${String(todos.length).padStart(3)}]`;
      const extras = [];
      if (ejercicio.audioUrl) extras.push('audio');
      if (ejercicio.transcripcion) extras.push('transcripción');
      if (ejercicio.preguntas) extras.push(`${ejercicio.preguntas.length} preguntas`);
      if (ejercicio.huecos) extras.push(`${ejercicio.huecos.length} huecos`);
      console.log(`${prefijo} ${item.numero ?? item.id} · ${ejercicio.titulo} (${extras.join(', ') || ejercicio.tipo})`);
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
