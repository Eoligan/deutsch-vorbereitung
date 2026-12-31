# Deutsch B2 Beruf · Sprechen

Web estática en modo oscuro para practicar en pareja la parte **Sprechen** de B2 Beruf con ejercicios de [deutsch-vorbereitung.com](https://deutsch-vorbereitung.com/):

- **Teil 2 · Diskussion (Small Talk)** — 127 ejercicios.
- **Teil 3 · Problemlösung (Dialoge)** — 86 ejercicios.
- **Teil 1 · Präsentation** — aparece como *Demnächst* (desactivada, sin ejercicios).

La interfaz está **en alemán por defecto** y se puede cambiar al instante a **español** o **ucraniano** con las banderas de la cabecera. Los enunciados, audios y transcripciones de los ejercicios se muestran siempre en alemán.

Incluye:

- **Cabecera fija contextual**: la marca *Deutsch B2 Beruf* vuelve al inicio; en inicio y en Sprechen se muestra el enlace *Sprechen*, y dentro de cada sección aparece la ruta *Sprechen › Diskussion (Small Talk)* o *Sprechen › Problemlösung (Dialoge)*. El selector de idioma son tres banderas (DE / ES / UK).
- **Cuadrícula compacta** de tarjetas: 4 por fila en escritorio y 2 en móvil, con número y título. Al pulsar una tarjeta se despliega debajo de su fila el detalle completo: enunciado, reproductor de audio de ejemplo, transcripción desplegable del *Beispiel*, botón *Siguiente ejercicio* y enlace al ejercicio original.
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
├── app.js                  # Router por hash, vistas, búsqueda, salto rápido, progreso e idioma
├── favicon.svg
├── data/
│   └── ejercicios.json     # Datos generados por el scraper
├── scripts/
│   ├── sources.mjs         # Fuentes configurables (activar/desactivar partes)
│   ├── scrape.mjs          # Scraper educativo con caché
│   ├── verify.mjs          # Comprobación de integridad de los datos
│   └── serve.mjs           # Servidor local sin dependencias
├── vercel.json             # Cabecera X-Robots-Tag: noindex, nofollow
├── .vercelignore           # No sube scripts/, .cache/ ni node_modules/
├── .cache/html/            # HTML descargado (ignorado por git y Vercel)
└── package.json
```

## Puesta en marcha

Requiere Node.js 20+ y pnpm.

```bash
pnpm install      # solo instala cheerio para el scraper
pnpm scrape       # descarga lo que falte y genera data/ejercicios.json
pnpm verify       # comprueba 213 ejercicios, campos, etiquetas y muestra
pnpm serve        # http://127.0.0.1:3000
```

La web no necesita build ni dependencias en tiempo de ejecución.

## Scraper

```bash
node scripts/scrape.mjs                    # descarga lo que falte (usa caché)
node scripts/scrape.mjs --limite=2         # máximo 2 ejercicios por categoría (pruebas)
node scripts/scrape.mjs --solo=diskussion  # solo una categoría
node scripts/scrape.mjs --forzar           # ignora la caché de detalles
node scripts/scrape.mjs --forzar-lista     # ignora la caché de los listados
```

Comportamiento:

- Peticiones **secuenciales** con pausas aleatorias de **2,5–3,5 s** entre páginas.
- Guarda el HTML en `.cache/html/` y escribe `data/ejercicios.json` **después de cada ejercicio** (si se interrumpe no se pierde lo descargado; al relanzar continúa).
- Si recibe un reto de Cloudflare («Just a moment…»), un `403`, `429` o `503`, **se detiene** y conserva lo descargado, sin intentar resolver la protección.
- Usa `cheerio/slim` (solo `htmlparser2`) en lugar de la entrada principal de `cheerio`: esta última importa `undici` y registra un dispatcher global que hacía que Cloudflare marcara las peticiones como bot. No es necesario `undici` para parsear HTML.
- Los audios **no se descargan**: `audioUrl` apunta al MP3/MP4 original y se reproduce en streaming (con `preload="none"`). Si falla la carga, queda el enlace «Abrir audio original» y el enlace al ejercicio en la web original.

### Añadir modalidades o partes

- `scripts/sources.mjs`: cada fuente tiene `id`, `parte`, `titulo`, `listadoUrl`, `contenedorId` y `habilitada`. `praesentation` está con `habilitada: false`.
- `app.js`: el array `PARTES` controla las tarjetas de la UI. Para activar Präsentation cuando tengáis ejercicios propios, añade los datos con `categoria: "praesentation"` y cambia `habilitada` a `true`.
- Otras modalidades (Hören, Lesen, Schreiben) necesitarán su propia lógica de parseo en `scrape.mjs`, porque el HTML de las tareas y audios es distinto.

### Esquema de `data/ejercicios.json`

```jsonc
{
  "meta": {
    "generadoEn": "2026-…",
    "fuente": "https://deutsch-vorbereitung.com",
    "total": 213,
    "secciones": {
      "diskussion": { "id": "diskussion", "parte": "Teil 2", "titulo": "Diskussion (Small Talk)", "total": 127, "listadoUrl": "…" },
      "problemlosung": { "id": "problemlosung", "parte": "Teil 3", "titulo": "Problemlösung (Dialoge)", "total": 86, "listadoUrl": "…" }
    }
  },
  "ejercicios": [
    {
      "id": "14970",
      "numero": "2.1",
      "categoria": "diskussion",
      "titulo": "Zuschuss für ein E-Bike – sinnvoll oder unnötig?",
      "instruccion": "Mit Kolleginnen und Kollegen sprechen (ca. 3 Minuten)",
      "tareaHtml": "<p>Aufgabe</p><p>Mit Kolleginnen und Kollegen sprechen…</p>",
      "tareaTexto": "…",
      "audioUrl": "https://deutsch-vorbereitung.com/assets/audio/exercises/…mp3",
      "transcripcion": "Kandidat A:\n…",
      "urlOriginal": "https://deutsch-vorbereitung.com/uebung-14970.html"
    }
  ]
}
```

`tareaHtml` solo conserva `p`, `ul`, `ol`, `li`, `strong`, `em` y `br`, sin atributos ni estilos inline.

## Progreso e idioma

- El progreso se guarda en `localStorage` con la clave `dv-completados-v1` (un objeto `{ "14970": true }`). Es por navegador: tu progreso y el de tu compañero son independientes.
- El idioma de la interfaz se guarda en `localStorage` con la clave `dv-idioma-v1` (`de`, `es` o `uk`). Si no hay preferencia guardada, se usa alemán. Los textos de la interfaz están en `i18n.js` (`window.DV_I18N` y `window.DV_PLURAL`).
- Al cambiar de idioma se conservan la búsqueda, el filtro activo y la tarjeta desplegada.

## Interfaz

- Las tarjetas se generan en `.exercise-grid` (CSS Grid: 4 columnas en escritorio, 2 en móvil) y el detalle desplegado (`.exercise-detail`) ocupa toda la fila (`grid-column: 1 / -1`).
- La cabecera sticky pinta la navegación contextual en `[data-site-nav]` mediante `actualizarNav(route)` según la ruta; se convierte en dos filas por debajo de 900 px.
- El diálogo de salto rápido (`.jump-dialog`) se centra en escritorio y es una hoja inferior en pantallas de hasta 600 px; el botón de volver arriba (`.to-top-btn`) aparece a partir de 600 px de scroll.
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
4. Deploy.

## Nota sobre el material original

Los ejercicios, audios y transcripciones son material de [deutsch-vorbereitung.com](https://deutsch-vorbereitung.com/). Sus AGB prohíben la descarga o archivado sistemático sin permiso expreso; este proyecto se ha hecho para uso personal de práctica y se publica con `noindex`. Si vais a compartirlo públicamente, lo correcto es pedir permiso al sitio o enlazar solo a sus páginas originales.
