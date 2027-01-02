#!/usr/bin/env node
/**
 * Comprueba que las URLs de audio de data/ejercicios.json responden.
 * No forma parte de verify: es una utilidad manual (pnpm check:audios).
 *
 * Opciones:
 *   --limite=N        revisar solo las N primeras URLs únicas
 *   --concurrencia=N  peticiones simultáneas (por defecto 6)
 *   --timeout=MS      tiempo máximo por petición (por defecto 15000)
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)=(.*)$/);
    return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'true'];
  }),
);
const limite = args.limite ? Math.max(1, Number(args.limite) || 0) : Infinity;
const concurrencia = Math.max(1, Math.min(32, Number(args.concurrencia) || 6));
const timeoutMs = Math.max(1000, Number(args.timeout) || 15000);

const data = JSON.parse(await readFile(path.join(ROOT, 'data', 'ejercicios.json'), 'utf8'));
const urls = [];
const vistos = new Set();
for (const ej of data.ejercicios || []) {
  const url = typeof ej.audioUrl === 'string' ? ej.audioUrl.trim() : '';
  if (url && !vistos.has(url)) {
    vistos.add(url);
    urls.push(url);
  }
}
const objetivo = urls.slice(0, limite);
console.log(`Comprobando ${objetivo.length} URLs de audio únicas (de ${urls.length}) · concurrencia ${concurrencia} · timeout ${timeoutMs} ms`);

let siguiente = 0;
let ok = 0;
const fallos = [];

async function comprobar(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
      redirect: 'follow',
      signal: controller.signal,
    });
    try {
      await res.body?.cancel();
    } catch {}
    if (res.status === 200 || res.status === 206) {
      ok += 1;
    } else {
      fallos.push({ url, estado: `HTTP ${res.status}` });
    }
  } catch (err) {
    fallos.push({ url, estado: err?.name === 'AbortError' ? `timeout ${timeoutMs} ms` : err?.message || String(err) });
  } finally {
    clearTimeout(timer);
  }
}

async function worker() {
  while (true) {
    const i = siguiente++;
    if (i >= objetivo.length) return;
    await comprobar(objetivo[i]);
    const hechas = ok + fallos.length;
    if (hechas % 50 === 0 || hechas === objetivo.length) {
      console.log(`  ${hechas}/${objetivo.length} · ok ${ok} · fallos ${fallos.length}`);
    }
  }
}

await Promise.all(Array.from({ length: Math.min(concurrencia, objetivo.length) }, () => worker()));

console.log(`\nResultado: ${ok} OK, ${fallos.length} con problemas de ${objetivo.length}`);
for (const f of fallos.slice(0, 50)) {
  console.log(`  [${f.estado}] ${f.url}`);
}
if (fallos.length > 50) console.log(`  … y ${fallos.length - 50} más`);
process.exit(fallos.length ? 1 : 0);
