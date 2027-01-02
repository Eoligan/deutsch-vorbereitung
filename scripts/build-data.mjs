#!/usr/bin/env node
/**
 * Genera los datos servidos en producción a partir de data/ejercicios.json:
 *   - data/ejercicios/<categoria>.json  (ejercicios de cada sección)
 *   - data/indice.json                  (totales + IDs + versión de datos)
 *   - sw.js                             (service worker con precache versionado)
 *
 * Uso: node scripts/build-data.mjs [--quiet]
 */
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(ROOT, 'data', 'ejercicios.json');
const TRAD_DIR = path.join(ROOT, 'data', 'traducciones');
const DIST = path.join(ROOT, 'dist');
const OUT_DIR = path.join(DIST, 'data', 'ejercicios');
const INDEX_FILE = path.join(DIST, 'data', 'indice.json');
const SW_FILE = path.join(DIST, 'sw.js');

const SHELL_FILES = [
  'index.html',
  'styles.css',
  'i18n.js',
  'app.js',
  'favicon.svg',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

function sha(text) {
  return createHash('sha256').update(text).digest('hex');
}

async function listarTraducciones() {
  const archivos = [];
  for (const idioma of ['es', 'uk']) {
    let nombres = [];
    try {
      nombres = (await readdir(path.join(TRAD_DIR, idioma))).filter((n) => n.endsWith('.json')).sort();
    } catch {
      continue;
    }
    for (const nombre of nombres) archivos.push(`data/traducciones/${idioma}/${nombre}`);
  }
  return archivos;
}

function swTemplate({ version, precache }) {
  return `// Generado por scripts/build-data.mjs. No editar a mano.
const VERSION = ${JSON.stringify(version)};
const CACHE = 'dv-' + VERSION;
const PRECACHE = ${JSON.stringify(precache, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        PRECACHE.map(async (url) => {
          const res = await fetch(new Request(url, { cache: 'reload' }));
          if (!res.ok) throw new Error('Precache falló: ' + url + ' (' + res.status + ')');
          await cache.put(url, res);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            const cache = await caches.open(CACHE);
            cache.put('./index.html', res.clone());
          }
          return res;
        } catch {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match('./index.html')) ||
            (await cache.match('./')) ||
            new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
          );
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(req, { ignoreSearch: true });
      if (cached) return cached;
      try {
        return await fetch(req);
      } catch {
        return new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })(),
  );
});
`;
}

export async function buildData({ quiet = false } = {}) {
  const raw = await readFile(DATA_FILE, 'utf8');
  const data = JSON.parse(raw);
  if (!data || !Array.isArray(data.ejercicios)) {
    throw new Error('data/ejercicios.json no contiene el array «ejercicios»');
  }

  const traducciones = await listarTraducciones();
  const hashData = createHash('sha256');
  hashData.update(raw);
  for (const rel of traducciones) {
    hashData.update('\n' + rel + '\n');
    hashData.update(await readFile(path.join(ROOT, rel)));
  }
  const dataVersion = hashData.digest('hex').slice(0, 12);

  const porCategoria = new Map();
  for (const ej of data.ejercicios) {
    const cat = String(ej.categoria || '');
    if (!porCategoria.has(cat)) porCategoria.set(cat, []);
    porCategoria.get(cat).push(ej);
  }

  const ordenCategorias = [];
  for (const cat of Object.keys(data.meta?.secciones ?? {})) {
    if (porCategoria.has(cat)) ordenCategorias.push(cat);
  }
  for (const cat of porCategoria.keys()) {
    if (!ordenCategorias.includes(cat)) ordenCategorias.push(cat);
  }

  await rm(DIST, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  for (const rel of SHELL_FILES) {
    await mkdir(path.dirname(path.join(DIST, rel)), { recursive: true });
    await copyFile(path.join(ROOT, rel), path.join(DIST, rel));
  }
  for (const rel of traducciones) {
    await mkdir(path.dirname(path.join(DIST, rel)), { recursive: true });
    await copyFile(path.join(ROOT, rel), path.join(DIST, rel));
  }

  const secciones = {};
  for (const cat of ordenCategorias) {
    const ejercicios = porCategoria.get(cat);
    const json = JSON.stringify(ejercicios);
    await writeFile(path.join(OUT_DIR, `${cat}.json`), json);
    secciones[cat] = {
      total: ejercicios.length,
      ids: ejercicios.map((ej) => String(ej.id)),
    };
  }

  const transcripciones = {};
  for (const rel of traducciones) {
    const [, , idioma, nombre] = rel.split('/');
    const cat = nombre.replace(/\.json$/, '');
    const obj = JSON.parse(await readFile(path.join(ROOT, rel), 'utf8'));
    const ids = [];
    for (const [id, tr] of Object.entries(obj?.ejercicios ?? {})) {
      if (typeof tr?.transcripcion === 'string' && tr.transcripcion.trim()) ids.push(String(id));
    }
    if (ids.length) {
      transcripciones[idioma] ??= {};
      transcripciones[idioma][cat] = ids.sort((a, b) => Number(a) - Number(b));
    }
  }

  const indice = {
    version: dataVersion,
    total: data.ejercicios.length,
    secciones,
    transcripciones,
  };
  const indiceJson = JSON.stringify(indice);
  await writeFile(INDEX_FILE, indiceJson);

  const traduccionesPrecache = traducciones.map((rel) => `./${rel}?v=${dataVersion}`);
  const precache = [
    './',
    './index.html',
    './styles.css',
    './i18n.js',
    './app.js',
    './favicon.svg',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png',
    `./data/indice.json?v=${dataVersion}`,
    ...ordenCategorias.map((cat) => `./data/ejercicios/${cat}.json?v=${dataVersion}`),
    ...traduccionesPrecache,
  ];

  const hashShell = createHash('sha256');
  hashShell.update(`data:${dataVersion}`);
  for (const rel of [...SHELL_FILES, ...traducciones]) {
    hashShell.update('\n' + rel + '\n');
    hashShell.update(await readFile(path.join(ROOT, rel)));
  }
  const swVersion = hashShell.digest('hex').slice(0, 12);
  await writeFile(SW_FILE, swTemplate({ version: swVersion, precache }));

  if (!quiet) {
    console.log(
      `Datos generados: ${indice.total} ejercicios en ${ordenCategorias.length} secciones · datos v${dataVersion} · SW v${swVersion}`,
    );
  }
  return { dataVersion, swVersion, indice };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildData({ quiet: process.argv.includes('--quiet') }).catch((err) => {
    console.error('Error generando datos:', err.message);
    process.exit(1);
  });
}
