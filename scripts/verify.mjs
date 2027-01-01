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
const TRADUCCIONES_DIR = path.join(ROOT, 'data', 'traducciones');
const IDIOMAS_TRADUCCION = ['es', 'uk'];
const CATEGORIAS_TRADUCCION = ['diskussion', 'problemlosung'];

const ESPERADOS = {
  praesentation: { total: 406, tipo: 'sprechen', grupo: 'sprechen' },
  diskussion: { total: 127, tipo: 'sprechen', grupo: 'sprechen' },
  problemlosung: { total: 86, tipo: 'sprechen', grupo: 'sprechen' },
  'lesen-1': { total: 45, tipo: 'lesen', grupo: 'lesen' },
  'lesen-2': { total: 71, tipo: 'lesen', grupo: 'lesen' },
  'lesen-3': { total: 37, tipo: 'lesen', grupo: 'lesen' },
  'lesen-4': { total: 32, tipo: 'lesen', grupo: 'lesen' },
  'lesen-schreiben': { total: 53, tipo: 'lesen-schreiben', grupo: 'lesen-schreiben' },
  'hoeren-1': { total: 50, tipo: 'hoeren', grupo: 'hoeren' },
  'hoeren-2': { total: 24, tipo: 'hoeren', grupo: 'hoeren' },
  'hoeren-3': { total: 13, tipo: 'hoeren', grupo: 'hoeren' },
  'hoeren-4': { total: 28, tipo: 'hoeren', grupo: 'hoeren' },
  'hoeren-schreiben': { total: 59, tipo: 'hoeren-schreiben', grupo: 'hoeren-schreiben' },
  'sprachbausteine-1': { total: 19, tipo: 'sprachbausteine', grupo: 'sprachbausteine' },
  'sprachbausteine-2': { total: 25, tipo: 'sprachbausteine', grupo: 'sprachbausteine' },
  schreiben: { total: 182, tipo: 'schreiben', grupo: 'schreiben' },
  wortschatz: { total: 896, tipo: 'wortschatz', grupo: 'wortschatz' },
};
const TOTAL_ESPERADO = Object.values(ESPERADOS).reduce((a, b) => a + b.total, 0);
const ETIQUETAS_PERMITIDAS = new Set(['p', 'ul', 'ol', 'li', 'strong', 'em', 'br', 'h3', 'h4', 'u', 'blockquote']);
const AUDIO_RE = /^https:\/\/deutsch-vorbereitung\.com\/assets\/(?:audio|uploads)\/exercises\/.+\.(?:mp3|mp4|m4a)$/i;
const BLANK_SPAN_RE = /<span data-blank="(\d+)"><\/span>/g;

const errores = [];
const avisos = [];
const error = (msg) => errores.push(msg);
const aviso = (msg) => avisos.push(msg);

function contarDuplicados(valores) {
  const vistos = new Set();
  const duplicados = new Set();
  for (const v of valores) {
    if (vistos.has(v)) duplicados.add(v);
    vistos.add(v);
  }
  return [...duplicados];
}

/**
 * Valida que un fragmento HTML solo use etiquetas permitidas, sin atributos
 * (salvo los `<span data-blank="N"></span>` de tareaHtml) ni etiquetas peligrosas.
 */
function validarHtml(fragmento, ref, campo, { permitirBlanks = false } = {}) {
  if (typeof fragmento !== 'string') {
    error(`${ref}: ${campo} no es una cadena`);
    return 0;
  }
  let blanks = 0;
  let html = fragmento;
  if (permitirBlanks) {
    html = html.replace(BLANK_SPAN_RE, () => {
      blanks += 1;
      return '';
    });
  }
  if (/\sstyle\s*=|\sclass\s*=|[\s<]on[a-z]+\s*=|<script|<iframe|<style|<span\b/i.test(html)) {
    error(`${ref}: ${campo} contiene atributos o etiquetas no permitidas`);
    return blanks;
  }
  for (const m of html.matchAll(/<\/?([a-z0-9]+)[^>]*>/gi)) {
    const tag = m[1].toLowerCase();
    if (!ETIQUETAS_PERMITIDAS.has(tag)) {
      error(`${ref}: etiqueta no permitida <${tag}> en ${campo}`);
      break;
    }
  }
  return blanks;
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
const stats = {
  conAudio: 0,
  conTranscripcion: 0,
  conPreguntas: 0,
  conHuecos: 0,
  conEjemplo: 0,
  preguntas: 0,
  preguntasRadio: 0,
  radioSinSolucion: 0,
  huecos: 0,
  huecosSinSolucion: 0,
  huecosSinExplicacion: 0,
  ejemplosEnLengua: 0,
};
for (const cat of Object.keys(ESPERADOS)) porCategoria[cat] = 0;
const sinSolucionPorTipo = {};

function validarPreguntas(ej, ref, tipo) {
  if (!Array.isArray(ej.preguntas) || ej.preguntas.length === 0) {
    error(`${ref}: faltan preguntas`);
    return;
  }
  stats.conPreguntas += 1;
  const nums = new Set();
  let hayRadio = false;
  let hayEscritura = false;
  for (const [i, p] of ej.preguntas.entries()) {
    const pref = `${ref} pregunta ${p.numero ?? i + 1}`;
    if (!p.numero || nums.has(String(p.numero))) error(`${pref}: número vacío o duplicado`);
    nums.add(String(p.numero));
    if (!['radio', 'texto', 'textarea'].includes(p.tipo)) {
      error(`${pref}: tipo inválido «${p.tipo}»`);
      continue;
    }
    if (!p.enunciadoHtml || !p.enunciadoHtml.trim()) {
      error(`${pref}: falta enunciadoHtml`);
    } else {
      validarHtml(p.enunciadoHtml, pref, 'enunciadoHtml');
    }
    if (p.explicacionHtml) validarHtml(p.explicacionHtml, pref, 'explicacionHtml');
    stats.preguntas += 1;

    if (p.tipo === 'radio') {
      hayRadio = true;
      stats.preguntasRadio += 1;
      if (!Array.isArray(p.opciones) || p.opciones.length < 2) {
        error(`${pref}: la pregunta tipo radio debe tener al menos 2 opciones`);
      } else {
        for (const [oi, op] of p.opciones.entries()) {
          if (!op || typeof op !== 'object') {
            error(`${pref}: opción ${oi} inválida`);
            continue;
          }
          if (!op.etiqueta && !op.texto) error(`${pref}: opción ${oi} sin etiqueta ni texto`);
        }
      }
      if (p.solucion !== null && p.solucion !== undefined) {
        if (!Number.isInteger(p.solucion) || p.solucion < 0 || p.solucion >= (p.opciones?.length ?? 0)) {
          error(`${pref}: solución inválida (${p.solucion})`);
        }
      } else {
        // La web original no siempre publica la solución en el HTML estático;
        // la interfaz muestra entonces la explicación como autoevaluación.
        stats.radioSinSolucion += 1;
        sinSolucionPorTipo[ej.categoria] = (sinSolucionPorTipo[ej.categoria] ?? 0) + 1;
      }
    } else {
      hayEscritura = true;
      if (p.solucion !== null && p.solucion !== undefined) {
        error(`${pref}: las preguntas de escritura no deben tener solución`);
      }
    }
  }
  if ((tipo === 'lesen' || tipo === 'hoeren' || tipo === 'lesen-schreiben' || tipo === 'wortschatz') && !hayRadio) {
    error(`${ref}: debe tener al menos una pregunta tipo radio`);
  }
  if (tipo === 'hoeren-schreiben' && !hayEscritura) {
    aviso(`${ref}: sin preguntas de escritura (texto/textarea)`);
  }
}

for (const ej of items) {
  const ref = `Ejercicio ${ej.id ?? '(sin id)'}`;
  const cfg = ESPERADOS[ej.categoria];

  if (!ej.id) error(`${ref}: falta id`);
  if (!ej.categoria || !cfg) {
    error(`${ref}: categoría inesperada «${ej.categoria}»`);
  } else {
    porCategoria[ej.categoria] += 1;
  }
  if (!ej.numero || !/^\d+\.\d+$/.test(ej.numero)) error(`${ref}: número inválido «${ej.numero}»`);
  if (!ej.titulo || ej.titulo.length < 2) error(`${ref}: título vacío o demasiado corto`);
  if (!ej.tareaTexto || ej.tareaTexto.length < 10) error(`${ref}: tareaTexto vacío o demasiado corto`);
  const tipo = cfg?.tipo ?? ej.tipo;
  if (ej.tipo !== undefined && tipo && ej.tipo !== tipo) {
    error(`${ref}: tipo «${ej.tipo}» no coincide con la categoría (${tipo})`);
  }

  const urlEsperada = tipo === 'wortschatz'
    ? /^https:\/\/deutsch-vorbereitung\.com\/[a-z0-9-]+-wort-\d+\.html$/i
    : /^https:\/\/deutsch-vorbereitung\.com\/uebung-\d+\.html$/i;
  if (!ej.urlOriginal || !urlEsperada.test(ej.urlOriginal)) {
    error(`${ref}: urlOriginal inválida «${ej.urlOriginal}»`);
  }

  // tareaHtml: obligatorio salvo en tipos sin texto propio.
  const requiereTarea = tipo !== 'hoeren' && tipo !== 'hoeren-schreiben' && tipo !== 'wortschatz';
  if (requiereTarea && (!ej.tareaHtml || !ej.tareaHtml.trim())) {
    error(`${ref}: tareaHtml vacío`);
  }
  let blanks = 0;
  if (ej.tareaHtml) {
    blanks = validarHtml(ej.tareaHtml, ref, 'tareaHtml', { permitirBlanks: tipo === 'sprachbausteine' });
  }
  if (ej.ejemploHtml) {
    stats.conEjemplo += 1;
    if (!ej.ejemploHtml.trim()) error(`${ref}: ejemploHtml presente pero vacío`);
    validarHtml(ej.ejemploHtml, ref, 'ejemploHtml');
  }
  if (ej.explicacionGeneralHtml) validarHtml(ej.explicacionGeneralHtml, ref, 'explicacionGeneralHtml');

  if (ej.audioUrl) {
    stats.conAudio += 1;
    if (!AUDIO_RE.test(ej.audioUrl)) error(`${ref}: audioUrl inesperada «${ej.audioUrl}»`);
  }
  if (ej.transcripcion) {
    stats.conTranscripcion += 1;
    if (typeof ej.transcripcion !== 'string' || ej.transcripcion.trim().length < 40) {
      error(`${ref}: transcripción sospechosamente corta`);
    }
  }

  switch (tipo) {
    case 'sprechen':
      // tareaHtml ya exigida.
      break;
    case 'lesen':
      validarPreguntas(ej, ref, tipo);
      break;
    case 'hoeren':
      if (!ej.audioUrl) error(`${ref}: falta audioUrl`);
      if (!ej.transcripcion) error(`${ref}: falta transcripción`);
      validarPreguntas(ej, ref, tipo);
      break;
    case 'lesen-schreiben':
      validarPreguntas(ej, ref, tipo);
      if (!ej.ejemploHtml) aviso(`${ref}: sin ejemploHtml`);
      break;
    case 'hoeren-schreiben':
      if (!ej.audioUrl) error(`${ref}: falta audioUrl`);
      if (!ej.transcripcion) error(`${ref}: falta transcripción`);
      validarPreguntas(ej, ref, tipo);
      break;
    case 'sprachbausteine': {
      if (!Array.isArray(ej.huecos) || ej.huecos.length === 0) {
        error(`${ref}: faltan huecos`);
        break;
      }
      stats.conHuecos += 1;
      if (blanks !== ej.huecos.length) {
        error(`${ref}: tareaHtml tiene ${blanks} spans data-blank pero hay ${ej.huecos.length} huecos`);
      }
      const nums = new Set();
      for (const [i, h] of ej.huecos.entries()) {
        const pref = `${ref} hueco ${h.numero ?? i + 1}`;
        stats.huecos += 1;
        if (!h.numero || nums.has(String(h.numero))) error(`${pref}: número vacío o duplicado`);
        nums.add(String(h.numero));
        if (!Array.isArray(h.opciones) || h.opciones.length < 2) {
          error(`${pref}: faltan opciones`);
        } else if (h.opciones.some((o) => typeof o !== 'string' || !o.trim())) {
          error(`${pref}: opción vacía`);
        }
        if (h.solucion !== null && h.solucion !== undefined) {
          if (!Number.isInteger(h.solucion) || h.solucion < 0 || h.solucion >= (h.opciones?.length ?? 0)) {
            error(`${pref}: solución inválida (${h.solucion})`);
          }
        } else {
          stats.huecosSinSolucion += 1;
        }
        if (h.explicacionHtml) validarHtml(h.explicacionHtml, pref, 'explicacionHtml');
        else stats.huecosSinExplicacion += 1;
      }
      break;
    }
    case 'schreiben':
      if (!ej.ejemploHtml) aviso(`${ref}: sin ejemploHtml`);
      if (Array.isArray(ej.preguntas) && ej.preguntas.length) {
        aviso(`${ref}: Schreiben no debería tener preguntas`);
      }
      break;
    case 'wortschatz':
      validarPreguntas(ej, ref, tipo);
      for (const [i, p] of (ej.preguntas ?? []).entries()) {
        if (p.tipo === 'radio' && !Number.isInteger(p.solucion)) {
          error(`${ref} pregunta ${p.numero ?? i + 1}: falta solución en Wortschatz`);
        }
      }
      break;
    default:
      break;
  }
}

const dupIds = contarDuplicados(items.map((e) => String(e.id)));
const dupUrls = contarDuplicados(items.map((e) => e.urlOriginal));
if (dupIds.length) error(`IDs duplicados: ${dupIds.join(', ')}`);
if (dupUrls.length) error(`URLs duplicadas: ${dupUrls.join(', ')}`);
const dupNumeros = Object.keys(ESPERADOS)
  .map((cat) => {
    const nums = items.filter((e) => e.categoria === cat).map((e) => e.numero);
    const d = contarDuplicados(nums);
    return d.length ? `${cat}: ${d.join(', ')}` : null;
  })
  .filter(Boolean);
if (dupNumeros.length) error(`Números duplicados dentro de una categoría → ${dupNumeros.join(' | ')}`);

if (items.length !== TOTAL_ESPERADO) {
  error(`Total de ejercicios: ${items.length}, se esperaban ${TOTAL_ESPERADO}`);
}
for (const [cat, cfg] of Object.entries(ESPERADOS)) {
  if (porCategoria[cat] !== cfg.total) {
    error(`Categoría ${cat}: ${porCategoria[cat]}, se esperaban ${cfg.total}`);
  }
  const meta = data.meta?.secciones?.[cat];
  if (!meta) {
    error(`Falta meta.secciones.${cat}`);
    continue;
  }
  if (Number(meta.total) !== cfg.total) {
    error(`meta.secciones.${cat}.total = ${meta.total}, se esperaba ${cfg.total}`);
  }
  if (meta.tipo !== cfg.tipo) error(`meta.secciones.${cat}.tipo = ${meta.tipo}, se esperaba ${cfg.tipo}`);
  if (meta.grupo !== cfg.grupo) error(`meta.secciones.${cat}.grupo = ${meta.grupo}, se esperaba ${cfg.grupo}`);
}
if (Number(data.meta?.total) !== items.length) {
  error(`meta.total = ${data.meta?.total} no coincide con ${items.length} ejercicios`);
}
for (const [cat] of Object.entries(data.meta?.secciones ?? {})) {
  if (!(cat in ESPERADOS)) error(`meta.secciones contiene una categoría inesperada: ${cat}`);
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

// Traducciones opcionales de Sprechen Teil 2 (Diskussion) y Teil 3 (Problemlösung).
const porId = new Map(items.map((e) => [String(e.id), e]));
const etiquetasTurno = (texto) =>
  String(texto ?? '')
    .split(/\r?\n/)
    .map((linea) => linea.match(/^Kandidat(?:in)?\s+[A-Z0-9]+\s*:/)?.[0] ?? null)
    .filter((x) => x !== null);
const statsTraduccion = {};
for (const idioma of IDIOMAS_TRADUCCION) {
  for (const categoria of CATEGORIAS_TRADUCCION) {
    const refBase = `traducciones/${idioma}/${categoria}`;
    const ruta = path.join(TRADUCCIONES_DIR, idioma, `${categoria}.json`);
    let bruto;
    try {
      bruto = await readFile(ruta, 'utf8');
    } catch {
      statsTraduccion[`${idioma}/${categoria}`] = 0;
      aviso(`Traducciones: no existe ${refBase}.json (sin traducir todavía)`);
      continue;
    }
    let archivo;
    try {
      archivo = JSON.parse(bruto);
    } catch (err) {
      error(`${refBase}.json: JSON inválido (${err.message})`);
      statsTraduccion[`${idioma}/${categoria}`] = 0;
      continue;
    }
    if (!archivo || typeof archivo !== 'object') {
      error(`${refBase}.json: contenido inesperado`);
      statsTraduccion[`${idioma}/${categoria}`] = 0;
      continue;
    }
    if (archivo.idioma !== idioma) error(`${refBase}.json: idioma «${archivo.idioma}» no coincide con la carpeta`);
    if (archivo.categoria !== categoria) error(`${refBase}.json: categoria «${archivo.categoria}» no coincide con el fichero`);
    if (!archivo.ejercicios || typeof archivo.ejercicios !== 'object' || Array.isArray(archivo.ejercicios)) {
      error(`${refBase}.json: falta el objeto «ejercicios»`);
      statsTraduccion[`${idioma}/${categoria}`] = 0;
      continue;
    }
    let total = 0;
    for (const [id, tr] of Object.entries(archivo.ejercicios)) {
      const ref = `${refBase} [${id}]`;
      const aleman = porId.get(id);
      if (!aleman) {
        error(`${ref}: id inexistente en data/ejercicios.json`);
        continue;
      }
      if (aleman.categoria !== categoria) {
        error(`${ref}: el ejercicio pertenece a «${aleman.categoria}», no a «${categoria}»`);
      }
      if (aleman.tipo !== 'sprechen') {
        error(`${ref}: las traducciones solo aplican a ejercicios sprechen`);
      }
      if (!tr || typeof tr !== 'object' || Array.isArray(tr)) {
        error(`${ref}: traducción inválida`);
        continue;
      }
      total += 1;
      if (typeof tr.tareaHtml !== 'string' || !tr.tareaHtml.trim()) {
        error(`${ref}: falta o está vacío «tareaHtml»`);
      }
      if (tr.transcripcion !== undefined && (typeof tr.transcripcion !== 'string' || !tr.transcripcion.trim())) {
        error(`${ref}: «transcripcion» presente pero vacía o no es texto`);
      }
      if (typeof tr.tareaHtml === 'string') {
        if (!aleman.tareaHtml) {
          aviso(`${ref}: hay tareaHtml traducida pero el alemán no tiene`);
        } else {
          validarHtml(tr.tareaHtml, ref, 'tareaHtml (traducción)');
          let alemanBase = aleman.tareaHtml;
          if (aleman.categoria === 'diskussion' && aleman.instruccion) {
            alemanBase = alemanBase
              .replace(/^<h3>[^<]*<\/h3>\s*/i, '')
              .replace(/^<p>[\s\S]*?<\/p>\s*/i, '');
          }
          if (aleman.categoria === 'diskussion' && /<h3/i.test(tr.tareaHtml)) {
            error(`${ref}: en Diskussion tareaHtml solo debe traducir el enunciado (sin <h3>)`);
          }
          if (tr.tareaHtml.trim() === aleman.tareaHtml.trim() || tr.tareaHtml.trim() === alemanBase.trim()) {
            error(`${ref}: tareaHtml parece sin traducir`);
          }
          const ratio = tr.tareaHtml.length / Math.max(1, alemanBase.length);
          if (ratio < 0.4 || ratio > 2.5) {
            aviso(`${ref}: longitud de tareaHtml traducida sospechosa (ratio ${ratio.toFixed(2)})`);
          }
        }
      }
      if (typeof tr.transcripcion === 'string' && typeof aleman.transcripcion === 'string') {
        if (tr.transcripcion.trim() === aleman.transcripcion.trim()) {
          error(`${ref}: la transcripción parece sin traducir`);
        }
        const lineasDe = (t) => t.split(/\r?\n/).length;
        const bloquesDe = (t) => t.split(/\r?\n\r?\n+/).filter((b) => b.trim()).length;
        if (lineasDe(tr.transcripcion) !== lineasDe(aleman.transcripcion)) {
          error(
            `${ref}: líneas en transcripción traducida ${lineasDe(tr.transcripcion)} ≠ alemán ${lineasDe(aleman.transcripcion)}`,
          );
        }
        const bloquesDeTrad = bloquesDe(tr.transcripcion);
        const bloquesDeAleman = bloquesDe(aleman.transcripcion);
        if (bloquesDeTrad !== bloquesDeAleman) {
          error(`${ref}: bloques en transcripción traducida ${bloquesDeTrad} ≠ alemán ${bloquesDeAleman}`);
        }
        const etiquetasDeTrad = etiquetasTurno(tr.transcripcion).join('|');
        const etiquetasDeAleman = etiquetasTurno(aleman.transcripcion).join('|');
        if (etiquetasDeTrad !== etiquetasDeAleman) {
          error(`${ref}: etiquetas de turno traducidas no coinciden con el alemán`);
        }
        const ratio = tr.transcripcion.length / Math.max(1, aleman.transcripcion.length);
        if (ratio < 0.5) error(`${ref}: transcripción traducida demasiado corta (ratio ${ratio.toFixed(2)})`);
        else if (ratio > 2.5) aviso(`${ref}: transcripción traducida muy larga (ratio ${ratio.toFixed(2)})`);
      }
    }
    statsTraduccion[`${idioma}/${categoria}`] = total;
    const esperadosCat = porCategoria[categoria] ?? 0;
    if (total > esperadosCat) error(`${refBase}.json: más traducciones (${total}) que ejercicios (${esperadosCat})`);
    else if (total < esperadosCat) aviso(`${refBase}.json: cobertura parcial ${total}/${esperadosCat}`);
  }
}

const nombreAncho = Math.max(...Object.keys(ESPERADOS).map((k) => k.length));
console.log(`Ejercicios: ${items.length} / ${TOTAL_ESPERADO}`);
for (const [cat, cfg] of Object.entries(ESPERADOS)) {
  console.log(`  ${cat.padEnd(nombreAncho)}  ${String(porCategoria[cat]).padStart(3)} / ${cfg.total}`);
}
console.log(
  `Con audio: ${stats.conAudio} · Con transcripción: ${stats.conTranscripcion} · Con preguntas: ${stats.conPreguntas} · Con huecos: ${stats.conHuecos} · Con ejemplo: ${stats.conEjemplo}`,
);
console.log(
  `Preguntas: ${stats.preguntas} (radio ${stats.preguntasRadio}, sin solución estática ${stats.radioSinSolucion}) · Huecos: ${stats.huecos} (sin solución ${stats.huecosSinSolucion}, sin explicación ${stats.huecosSinExplicacion})`,
);
console.log(`IDs duplicados: ${dupIds.length} · URLs duplicadas: ${dupUrls.length}`);
console.log(`Muestra 14970 (E-Bike): ${muestra ? 'presente' : 'NO ENCONTRADA'}`);
const resumenTrad = Object.entries(statsTraduccion).map(([k, n]) => `${k} ${n}`).join(' · ');
console.log(`Traducciones: ${resumenTrad || 'ninguna'}`);

const catsSinSol = Object.entries(sinSolucionPorTipo);
if (catsSinSol.length) {
  console.log(`Preguntas radio sin solución por categoría: ${catsSinSol.map(([c, n]) => `${c} ${n}`).join(', ')}`);
}
if (avisos.length) {
  console.log(`\n${avisos.length} aviso(s) (no bloqueantes):`);
  for (const a of avisos.slice(0, 20)) console.log(`- ${a}`);
  if (avisos.length > 20) console.log(`... y ${avisos.length - 20} más`);
}

if (errores.length) {
  console.error(`\n${errores.length} problema(s) encontrado(s):`);
  for (const e of errores.slice(0, 40)) console.error(`- ${e}`);
  if (errores.length > 40) console.error(`... y ${errores.length - 40} más`);
  process.exit(1);
}

console.log('\nDatos verificados correctamente.');
