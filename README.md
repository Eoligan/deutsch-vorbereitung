# Deutsch B2 Beruf · Prüfungsvorbereitung

Web estática en modo oscuro para preparar la prueba **B2 Beruf** con ejercicios de [deutsch-vorbereitung.com](https://deutsch-vorbereitung.com/). Cubre todas las modalidades:

- **Sprechen** (favorita en la página de inicio)
  - Teil 1 · Präsentation — 406 ejercicios.
  - Teil 2 · Diskussion (Small Talk) — 127 ejercicios.
  - Teil 3 · Problemlösung (Dialoge) — 86 ejercicios.
- **Lesen** — Teil 1 (45), Teil 2 (71), Teil 3 (37), Teil 4 (32).
- **Hören** — Teil 1 (50), Teil 2 (24), Teil 3 (13), Teil 4 (28).
- **Lesen und Schreiben** — 53 ejercicios.
- **Hören und Schreiben** — 59 ejercicios.
- **Sprachbausteine** — Teil 1 (19), Teil 2 (25).
- **Schreiben** — 182 ejercicios.
- **Wortschatz** — Wortschatz B2, 896 ejercicios de vocabulario (elegir la definición correcta).

En total, **2 153 ejercicios**.

La interfaz está **en alemán por defecto** y se puede cambiar al instante a **español** o **ucraniano** con las banderas de la cabecera. Los enunciados, audios y transcripciones de los ejercicios se muestran siempre en alemán; en **Sprechen Teil 2 (Diskussion)** y **Teil 3 (Problemlösung)** hay además una ayuda opcional de traducción al español o al ucraniano, independiente del idioma de la interfaz.

Incluye:

- **Inicio con Sprechen como favorito**: una tarjeta grande para Sprechen con su progreso propio y, debajo, tarjetas más pequeñas para el resto de modalidades con su número de ejercicios y barra de progreso por grupo.
- **Cabecera fija contextual**: la marca *Deutsch B2 Beruf* vuelve al inicio; en inicio se muestra el enlace *Sprechen*; en los hubs (*Sprechen*, *Lesen*, *Hören*, *Sprachbausteine*) se muestra el grupo activo, y dentro de cada sección aparece la ruta *Grupo › Sección* (p. ej. *Sprechen › Diskussion (Small Talk)* o *Lesen › Lesen Teil 1*). En modalidades con una sola sección (*Lesen und Schreiben*, *Hören und Schreiben*, *Schreiben*, *Wortschatz*) se muestra solo el grupo. El selector de idioma son tres banderas (DE / ES / UK).
- **Cuadrícula compacta** de tarjetas: 4 por fila en escritorio y 2 en móvil, con número y título. Al pulsar una tarjeta se despliega debajo de su fila el detalle completo adaptado al tipo de ejercicio:
  - **Sprechen**: enunciado, reproductor de audio de ejemplo y transcripción desplegable del *Beispiel*.
  - **Lesen**: texto de lectura y preguntas tipo test con botones *Prüfen* y *Lösung zeigen*, corrección y explicación.
  - **Hören**: reproductor de audio, preguntas tipo test y transcripción desplegable.
  - **Lesen und Schreiben**: contexto (*Aufgabe* / *Nachricht*), preguntas tipo test y ejemplo de respuesta desplegable.
  - **Hören und Schreiben**: reproductor de audio, preguntas de opción múltiple y de escritura libre (autoevaluación con la transcripción).
  - **Sprachbausteine**: texto con huecos que se rellenan con desplegables, comprobación, solución y explicaciones por hueco.
  - **Schreiben**: tarea de escritura, ejemplo de carta/correo y audio de ejemplo.
  - **Wortschatz**: palabra con su información gramatical y tres definiciones para elegir la correcta, con comprobación y solución.
  - En todos los tipos hay botón *Hecho* para marcar el ejercicio como completado y enlace al ejercicio original.
- **Salto rápido («Zur Übung» / «Ir a…» / «До вправи»)**: botón en la barra fija de búsqueda y filtros que abre un diálogo (hoja inferior en móvil) para escribir un número o título y ver coincidencias en vivo; salta a la tarjeta, la abre y la resalta. Incluye los atajos *Siguiente pendiente* y *Aleatorio*.
- Botón flotante **volver arriba** tras bajar en la lista.
- Buscador, filtros (Todos / Pendientes / Completados), progreso guardado en `localStorage` de cada navegador y estado completado por ejercicio.
- Sin footer, sin barra lateral de números y sin miga de pan interna.

## Estructura

```
deutsch-vorbereitung/
├── index.html              # Página estática (sin build), textos por defecto en alemán
├── styles.css              # Diseño oscuro y responsive
├── i18n.js                 # Traducciones de la interfaz (de / es / uk)
├── app.js                  # Router por hash, vistas, detalle interactivo, salto rápido e idioma
├── favicon.svg
├── data/
│   ├── ejercicios.json     # Datos generados por el scraper
│   └── traducciones/
│       ├── es/             # Traducciones al español (diskussion.json, problemlosung.json)
│       └── uk/             # Traducciones al ucraniano (diskussion.json, problemlosung.json)
├── scripts/
│   ├── sources.mjs         # Fuentes configurables (grupo, tipo, parte, activar/desactivar)
│   ├── parse.mjs           # Parser por tipo de modalidad y sanitizador de HTML
│   ├── scrape.mjs          # Scraper educativo con caché
│   ├── verify.mjs          # Comprobación de integridad de los datos
│   └── serve.mjs           # Servidor local sin dependencias
├── vercel.json             # Cabecera X-Robots-Tag: noindex, nofollow
├── .vercelignore           # No sube scripts/, .cache/ ni node_modules/
├── .cache/html/            # HTML descargado (ignorado por git y Vercel)
└── package.json
```

## Rutas

- `#/` — inicio (Sprechen destacado + resto de modalidades).
- `#/sprechen` — hub de Sprechen con sus partes.
- `#/sprechen/praesentation`, `#/sprechen/diskussion`, `#/sprechen/problemlosung` — secciones de Sprechen.
- `#/lesen`, `#/hoeren`, `#/sprachbausteine` — hubs con sus *Teile*.
- `#/lesen/lesen-1` … `#/lesen/lesen-4`, `#/hoeren/hoeren-1` … `#/hoeren/hoeren-4`, `#/sprachbausteine/sprachbausteine-1`, `#/sprachbausteine/sprachbausteine-2` — secciones.
- `#/lesen-schreiben`, `#/hoeren-schreiben`, `#/schreiben`, `#/wortschatz` — vista directa de la sección (solo tienen una parte).

## Puesta en marcha

Requiere Node.js 20+ y pnpm.

```bash
pnpm install      # solo instala cheerio para el scraper
pnpm scrape       # descarga lo que falte y genera data/ejercicios.json
pnpm verify       # comprueba 2153 ejercicios, campos, etiquetas y muestra
pnpm serve        # http://127.0.0.1:3000
```

La web no necesita build ni dependencias en tiempo de ejecución.

## Scraper

```bash
node scripts/scrape.mjs                    # descarga lo que falte (usa caché)
node scripts/scrape.mjs --limite=2         # máximo 2 ejercicios por categoría (pruebas)
node scripts/scrape.mjs --solo=diskussion,lesen-1  # solo las categorías indicadas
node scripts/scrape.mjs --forzar           # ignora la caché de detalles
node scripts/scrape.mjs --forzar-lista     # ignora la caché de los listados
```

Comportamiento:

- Peticiones **secuenciales** con pausas aleatorias de **2,5–3,5 s** solo antes de descargar páginas nuevas (si está en caché no espera).
- Guarda el HTML en `.cache/html/` y escribe `data/ejercicios.json` **después de cada ejercicio** (si se interrumpe no se pierde lo descargado; al relanzar continúa).
- Si recibe un reto de Cloudflare («Just a moment…»), un `403`, `429` o `503`, **se detiene** y conserva lo descargado, sin intentar resolver la protección.
- Usa `cheerio/slim` (solo `htmlparser2`) en lugar de la entrada principal de `cheerio`: esta última importa `undici` y registra un dispatcher global que hacía que Cloudflare marcara las peticiones como bot.
- Los audios **no se descargan**: `audioUrl` apunta al MP3/MP4/M4A original y se reproduce en streaming (con `preload="none"`). Si falla la carga, queda el enlace «Abrir audio original» y el enlace al ejercicio en la web original.

### Añadir modalidades o partes

- `scripts/sources.mjs`: cada fuente tiene `id`, `grupo`, `tipo`, `parte`, `titulo`, `listadoUrl`, `contenedorId` y `habilitada`.
- `scripts/parse.mjs`: el parser se elige según `tipo` (`sprechen`, `lesen`, `hoeren`, `lesen-schreiben`, `hoeren-schreiben`, `sprachbausteine`, `schreiben`, `wortschatz`).
- `app.js`: los arrays `GRUPOS` y `PARTES` controlan el inicio, los hubs y las tarjetas de la UI. Para desactivar una sección, cambia `habilitada` a `false` en ambos sitios (y en `sources.mjs` si no quieres scrapearla).

### Esquema de `data/ejercicios.json`

```jsonc
{
  "meta": {
    "generadoEn": "2026-…",
    "fuente": "https://deutsch-vorbereitung.com",
    "total": 2153,
    "secciones": {
      "diskussion": { "id": "diskussion", "grupo": "sprechen", "tipo": "sprechen", "parte": "Teil 2", "titulo": "Diskussion (Small Talk)", "total": 127, "listadoUrl": "…" },
      "lesen-1": { "id": "lesen-1", "grupo": "lesen", "tipo": "lesen", "parte": "Teil 1", "titulo": "Lesen Teil 1", "total": 45, "listadoUrl": "…" }
    }
  },
  "ejercicios": [
    {
      "id": "14970",
      "numero": "2.1",
      "categoria": "diskussion",
      "tipo": "sprechen",
      "titulo": "Zuschuss für ein E-Bike – sinnvoll oder unnötig?",
      "instruccion": "Mit Kolleginnen und Kollegen sprechen (ca. 3 Minuten)",
      "tareaHtml": "<p>Aufgabe</p><p>Mit Kolleginnen und Kollegen sprechen…</p>",
      "tareaTexto": "…",
      "audioUrl": "https://deutsch-vorbereitung.com/assets/audio/exercises/…mp3",
      "transcripcion": "Kandidat A:\n…",
      "urlOriginal": "https://deutsch-vorbereitung.com/uebung-14970.html"
    },
    {
      "id": "15927",
      "numero": "1.1",
      "categoria": "lesen-1",
      "tipo": "lesen",
      "titulo": "Software, Überstunden und Start-up",
      "instruccion": "…",
      "tareaHtml": "<p>…texto de lectura…</p>",
      "tareaTexto": "…",
      "preguntas": [
        {
          "numero": "1",
          "tipo": "radio",
          "enunciadoHtml": "<p>…</p>",
          "opciones": [{ "etiqueta": "a", "texto": "" }, { "etiqueta": "f", "texto": "" }],
          "solucion": 5,
          "explicacionHtml": "<p>…</p>"
        }
      ],
      "audioUrl": null,
      "transcripcion": null,
      "urlOriginal": "https://deutsch-vorbereitung.com/uebung-15927.html"
    },
    {
      "id": "4816",
      "numero": "1.1",
      "categoria": "sprachbausteine-1",
      "tipo": "sprachbausteine",
      "titulo": "Rückmeldung nach einem Vorstellungsgespräch",
      "tareaHtml": "<p>… <span data-blank=\"1\"></span> …</p>",
      "tareaTexto": "…",
      "huecos": [
        { "numero": "1", "opciones": ["…", "…"], "solucion": 0, "explicacionHtml": "<p>…</p>" }
      ],
      "explicacionGeneralHtml": "<p>…</p>",
      "urlOriginal": "https://deutsch-vorbereitung.com/uebung-4816.html"
    },
    {
      "id": "wort-3412",
      "numero": "1.2",
      "categoria": "wortschatz",
      "tipo": "wortschatz",
      "titulo": "abbauen - Verb",
      "instruccion": null,
      "tareaHtml": null,
      "tareaTexto": "abbauen Verb, abbauen - baute ab - abgebaut …",
      "preguntas": [
        {
          "numero": "1",
          "tipo": "radio",
          "enunciadoHtml": "<p>Was bedeutet <strong>abbauen</strong>?</p><p><em>Verb, abbauen - baute ab - abgebaut</em></p>",
          "opciones": [
            { "etiqueta": "a", "texto": "Etwas benennen oder kennzeichnen." },
            { "etiqueta": "b", "texto": "1. Nicht wie erwartet funktionieren …" },
            { "etiqueta": "c", "texto": "1. Reduzieren oder demontieren …" }
          ],
          "solucion": 2,
          "explicacionHtml": null
        }
      ],
      "audioUrl": null,
      "transcripcion": null,
      "urlOriginal": "https://deutsch-vorbereitung.com/abbauen-wort-3412.html"
    }
  ]
}
```

- `preguntas` (`lesen`, `hoeren`, `lesen-schreiben`, `hoeren-schreiben`, `wortschatz`): `tipo` es `radio`, `texto` o `textarea`. En `radio`, `solucion` es el índice de la opción correcta o `null` si la web original no la ofrece de forma estática (ocurre en parte de *Hören und Schreiben*, *Lesen Teil 3/4*, *Hören Teil 1/2/4* y *Lesen und Schreiben*). Cuando no hay solución estática pero sí `explicacionHtml`, la interfaz muestra el botón *Erklärung* / *Explicación* / *Пояснення* para leer la explicación; si tampoco hay explicación (parte de *Hören und Schreiben*), se remite a la transcripción. `explicacionHtml` puede ser `null`. En `wortschatz` siempre hay una única pregunta radio con solución (`solucion` = índice de la opción cuyo `value` coincide con el id de la palabra en la URL) y `explicacionHtml: null`.
- `huecos` (`sprachbausteine`): un hueco por cada `<span data-blank="N"></span>` de `tareaHtml`; `solucion` es el índice de la opción correcta.
- `ejemploHtml` y `ejemploTitulo`: ejemplo de respuesta en `lesen-schreiben` y `schreiben` (también guarda el audio de ejemplo en `audioUrl`).
- `tareaHtml` es `null` en `hoeren`, `hoeren-schreiben` y `wortschatz`.
- Los ejercicios de `wortschatz` tienen `id` con prefijo `wort-<n>` para no colisionar con los `id` numéricos de las demás modalidades; su `urlOriginal` es `https://deutsch-vorbereitung.com/<palabra>-wort-<n>.html`.
- HTML sanitizado: solo se conservan `p`, `ul`, `ol`, `li`, `strong`, `em`, `br`, `h3`, `h4`, `u` y `blockquote`, sin atributos ni estilos inline. La única excepción son los `<span data-blank="N"></span>` de `sprachbausteine` en `tareaHtml`.

## Traducciones opcionales (Diskussion y Problemlösung)

- Solo se traducen **Sprechen Teil 2 · Diskussion** y **Sprechen Teil 3 · Problemlösung**; Präsentation y Wortschatz no tienen controles de traducción.
- Los controles se cargan de forma perezosa desde `data/traducciones/<idioma>/<categoria>.json` (`es`/`uk`, `diskussion`/`problemlosung`). Si un ejercicio no está en el archivo, no se muestran controles.
- **Diskussion**: el enunciado alemán conserva solo el texto de la tarea (sin el `<h3>Aufgabe</h3>` ni la instrucción duplicada; la instrucción aparece una vez junto a *Erledigt*). El panel de traducción muestra debajo solo el enunciado traducido. **Problemlösung**: se traduce el bloque completo del enunciado.
- El selector **ES / UA** está dentro del panel de traducción del enunciado; al traducir la transcripción aparece también un mini selector ES / UA en `.transcript-tools`. El idioma de traducción se guarda en `localStorage` con la clave `dv-traduccion-idioma-v1` (`es` por defecto, o `uk`) y es independiente de `dv-idioma-v1` (idioma de la interfaz).
- Formato de los JSON de traducción:

```jsonc
{
  "idioma": "es",
  "categoria": "diskussion",
  "ejercicios": {
    "14970": {
      "tareaHtml": "<p>He oído que…</p>"
    }
  }
}
```

- `tareaHtml` es obligatorio; `transcripcion` es opcional (solo está en los ejercicios del piloto). Si falta `transcripcion`, la interfaz no muestra el botón de traducir la transcripción.
- `scripts/verify.mjs` valida cobertura, HTML, que `tareaHtml` de Diskussion no incluya `<h3>`, y que las transcripciones, si existen, conserven las etiquetas `Kandidat A:` / `Kandidat B:`.

## Progreso e idioma

- El progreso se guarda en `localStorage` con la clave `dv-completados-v1` (un objeto `{ "14970": true }`). Es por navegador: tu progreso y el de tu compañero son independientes.
- El idioma de la interfaz se guarda en `localStorage` con la clave `dv-idioma-v1` (`de`, `es` o `uk`). Si no hay preferencia guardada, se usa alemán. Los textos de la interfaz están en `i18n.js` (`window.DV_I18N` y `window.DV_PLURAL`).
- El idioma de la ayuda de traducción se guarda aparte en `dv-traduccion-idioma-v1` (`es` o `uk`, por defecto `es`).
- Al cambiar de idioma se conservan la búsqueda, el filtro activo y la tarjeta desplegada.

## Interfaz

- Las tarjetas se generan en `.exercise-grid` (CSS Grid: 4 columnas en escritorio, 2 en móvil) y el detalle desplegado (`.exercise-detail`) ocupa toda la fila (`grid-column: 1 / -1`).
- La cabecera sticky pinta la navegación contextual en `[data-site-nav]` mediante `actualizarNav(route)` según la ruta; se convierte en dos filas por debajo de 900 px.
- El diálogo de salto rápido (`.jump-dialog`) se centra en escritorio y es una hoja inferior en pantallas de hasta 600 px; el botón de volver arriba (`.to-top-btn`) aparece a partir de 600 px de scroll.
- Las preguntas tipo test, los desplegables de *Sprachbausteine* y los ejemplos desplegables se gestionan con delegación de eventos en `bindSeccion` y `manejarQuiz` / `manejarSprachbausteine`; las respuestas no se guardan al cerrar el detalle.
- No hay footer, ni barra lateral de números, ni breadcrumb interno.

## Despliegue en Vercel

La web es 100 % estática, sin comando de build. `vercel.json` añade `X-Robots-Tag: noindex, nofollow` y `.vercelignore` excluye `scripts/`, `.cache/`, `node_modules/`, etc.

**Opción A — CLI** (en este equipo la sesión de Vercel ya está iniciada; en otro equipo, haz antes `pnpm dlx vercel login`):

```bash
pnpm dlx vercel@latest deploy --prod --yes
```

Cuando pregunte: Framework Preset **Other**, Build Command vacío, Output Directory `./`.

**Opción B — desde GitHub**:

1. Sube el proyecto a un repositorio (`.gitignore` ya excluye `node_modules/` y `.cache/`).
2. En Vercel: *Add New → Project* e importa el repo.
3. Framework Preset **Other**, Build Command vacío, Output Directory `./`.
4. Deploy. Cada push a `main` publica automáticamente en producción.

## Nota sobre el material original

Los ejercicios, audios y transcripciones son material de [deutsch-vorbereitung.com](https://deutsch-vorbereitung.com/). Sus AGB prohíben la descarga o archivado sistemático sin permiso expreso; este proyecto se ha hecho para uso personal de práctica y se publica con `noindex`. Si vais a compartirlo públicamente, lo correcto es pedir permiso al sitio o enlazar solo a sus páginas originales.
