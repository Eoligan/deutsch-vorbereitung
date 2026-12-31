#!/usr/bin/env node
/**
 * Comprobación de integridad de data/ejercicios.json.
 * Uso: node scripts/verify.mjs
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(ROOT, 'data', 'ejercicios.json');

const ESPERADOS = {
  diskussion: 127,
  problemlosung: 86,
};
const TOTAL_ESPERADO = Object.values(ESPERADOS).reduce((a, b) => a + b, 0);
const ETIQUETAS_PERMITIDAS = new Set(['p', 'ul', 'ol', 'li', 'strong', 'em', 'br']);

const errores = [];
const error = (msg) => errores.push(msg);

function contarDuplicados(valores) {
  const vistos = new Set();
  const duplicados = new Set();
  for (const v of valores) {
    if (vistos.has(v)) duplicados.add(v);
    vistos.add(v);
  }
  return [...duplicados];
}

let data;
try {
  data = JSON.parse(await readFile(DATA_FILE, 'utf8'));
} catch (err) {
  console.error(`No se pudo leer ${path.relative(ROOT, DATA_FILE)}: ${err.message}`);
  process.exit(1);
}

if (!data || !Array.isArray(data.ejercicios)) {
  console.error('El archivo no contiene el array «ejercicios».');
  process.exit(1);
}

const items = data.ejercicios;
const porCategoria = {};
let conAudio = 0;
let conTranscripcion = 0;

for (const cat of Object.keys(ESPERADOS)) porCategoria[cat] = 0;

for (const ej of items) {
  const ref = `Ejercicio ${ej.id ?? '(sin id)'}`;

  if (!ej.id) error(`${ref}: falta id`);
  if (!ej.categoria || !(ej.categoria in ESPERADOS)) {
    error(`${ref}: categoría inesperada «${ej.categoria}»`);
  } else {
    porCategoria[ej.categoria] += 1;
  }
  if (!ej.numero || !/^\d+\.\d+$/.test(ej.numero)) error(`${ref}: número inválido «${ej.numero}»`);
  if (!ej.titulo || ej.titulo.length < 5) error(`${ref}: título vacío o demasiado corto`);
  if (!ej.tareaHtml || !ej.tareaHtml.trim()) error(`${ref}: tareaHtml vacío`);
  if (!ej.tareaTexto || ej.tareaTexto.length < 10) error(`${ref}: tareaTexto vacío o demasiado corto`);
  if (!ej.urlOriginal || !/^https:\/\/deutsch-vorbereitung\.com\/uebung-\d+\.html$/i.test(ej.urlOriginal)) {
    error(`${ref}: urlOriginal inválida «${ej.urlOriginal}»`);
  }

  const html = ej.tareaHtml ?? '';
  if (/\sstyle\s*=|\sclass\s*=|on[a-z]+\s*=|<script|<iframe|<style/i.test(html)) {
    error(`${ref}: tareaHtml contiene atributos o etiquetas no permitidas`);
  }
  for (const m of html.matchAll(/<\/?([a-z0-9]+)[^>]*>/gi)) {
    const tag = m[1].toLowerCase();
    if (!ETIQUETAS_PERMITIDAS.has(tag)) {
      error(`${ref}: etiqueta no permitida <${tag}> en tareaHtml`);
      break;
    }
  }

  if (ej.audioUrl) {
    conAudio += 1;
    if (!/^https:\/\/deutsch-vorbereitung\.com\/assets\/audio\/exercises\/.+\.(mp3|mp4)$/i.test(ej.audioUrl)) {
      error(`${ref}: audioUrl inesperada «${ej.audioUrl}»`);
    }
  }
  if (ej.transcripcion) {
    conTranscripcion += 1;
    if (typeof ej.transcripcion !== 'string' || ej.transcripcion.trim().length < 40) {
      error(`${ref}: transcripción sospechosamente corta`);
    }
  }
}

const dupIds = contarDuplicados(items.map((e) => String(e.id)));
const dupUrls = contarDuplicados(items.map((e) => e.urlOriginal));
if (dupIds.length) error(`IDs duplicados: ${dupIds.join(', ')}`);
if (dupUrls.length) error(`URLs duplicadas: ${dupUrls.join(', ')}`);

if (items.length !== TOTAL_ESPERADO) {
  error(`Total de ejercicios: ${items.length}, se esperaban ${TOTAL_ESPERADO}`);
}
for (const [cat, esperado] of Object.entries(ESPERADOS)) {
  if (porCategoria[cat] !== esperado) {
    error(`Categoría ${cat}: ${porCategoria[cat]}, se esperaban ${esperado}`);
  }
  const meta = data.meta?.secciones?.[cat];
  if (!meta) error(`Falta meta.secciones.${cat}`);
  else if (Number(meta.total) !== esperado) {
    error(`meta.secciones.${cat}.total = ${meta.total}, se esperaba ${esperado}`);
  }
}
if (Number(data.meta?.total) !== items.length) {
  error(`meta.total = ${data.meta?.total} no coincide con ${items.length} ejercicios`);
}
if (data.meta?.secciones?.praesentation) {
  error('meta.secciones no debería incluir la sección deshabilitada «praesentation»');
}

// Comprobación de la muestra indicada por el usuario.
const muestra = items.find((e) => String(e.id) === '14970');
if (!muestra) {
  error('No está el ejercicio de muestra 14970 (Zuschuss für ein E-Bike)');
} else {
  if (!muestra.titulo.includes('Zuschuss für ein E-Bike')) {
    error(`Muestra 14970: título inesperado «${muestra.titulo}»`);
  }
  if (!muestra.tareaTexto.includes('E-Bikes bezuschusst')) {
    error('Muestra 14970: el enunciado no contiene la pregunta esperada');
  }
  if (muestra.numero !== '2.1' || muestra.categoria !== 'diskussion') {
    error(`Muestra 14970: número/categoría inesperados (${muestra.numero}/${muestra.categoria})`);
  }
  if (!muestra.audioUrl) error('Muestra 14970: falta audioUrl');
  if (!muestra.transcripcion || !muestra.transcripcion.includes('Kandidat A')) {
    error('Muestra 14970: falta la transcripción esperada');
  }
}

console.log(`Ejercicios: ${items.length} / ${TOTAL_ESPERADO}`);
console.log(`  diskussion:    ${porCategoria.diskussion} / ${ESPERADOS.diskussion}`);
console.log(`  problemlosung: ${porCategoria.problemlosung} / ${ESPERADOS.problemlosung}`);
console.log(`Con audio: ${conAudio} · Con transcripción: ${conTranscripcion}`);
console.log(`IDs duplicados: ${dupIds.length} · URLs duplicadas: ${dupUrls.length}`);
console.log(`Muestra 14970 (E-Bike): ${muestra ? 'presente' : 'NO ENCONTRADA'}`);

if (errores.length) {
  console.error(`\n${errores.length} problema(s) encontrado(s):`);
  for (const e of errores.slice(0, 30)) console.error(`- ${e}`);
  if (errores.length > 30) console.error(`... y ${errores.length - 30} más`);
  process.exit(1);
}

console.log('\nDatos verificados correctamente.');
