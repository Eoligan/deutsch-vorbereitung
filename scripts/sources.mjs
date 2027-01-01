export const SITE_ORIGIN = 'https://deutsch-vorbereitung.com';

/**
 * Fuentes de ejercicios.
 * Cada entrada corresponde a una sección (una lista de ejercicios) de una
 * modalidad de la prueba B2 Beruf. El scraper elige el parser según `tipo`.
 *
 * `habilitada: false` deja la sección visible como «Próximamente» y el scraper
 * no la descarga.
 */
export const FUENTES = [
  // ---------- Sprechen ----------
  {
    id: 'praesentation',
    grupo: 'sprechen',
    tipo: 'sprechen',
    parte: 'Teil 1',
    titulo: 'Präsentation',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-4-part-26-exam-1.html`,
    contenedorId: 'certificate-exercise-items-26',
  },
  {
    id: 'diskussion',
    grupo: 'sprechen',
    tipo: 'sprechen',
    parte: 'Teil 2',
    titulo: 'Diskussion (Small Talk)',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-4-part-27-exam-1.html`,
    contenedorId: 'certificate-exercise-items-27',
  },
  {
    id: 'problemlosung',
    grupo: 'sprechen',
    tipo: 'sprechen',
    parte: 'Teil 3',
    titulo: 'Problemlösung (Dialoge)',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-4-part-28-exam-1.html`,
    contenedorId: 'certificate-exercise-items-28',
  },

  // ---------- Lesen ----------
  {
    id: 'lesen-1',
    grupo: 'lesen',
    tipo: 'lesen',
    parte: 'Teil 1',
    titulo: 'Lesen Teil 1',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-1-part-1-exam-1.html`,
    contenedorId: 'certificate-exercise-items-1',
  },
  {
    id: 'lesen-2',
    grupo: 'lesen',
    tipo: 'lesen',
    parte: 'Teil 2',
    titulo: 'Lesen Teil 2',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-1-part-2-exam-1.html`,
    contenedorId: 'certificate-exercise-items-2',
  },
  {
    id: 'lesen-3',
    grupo: 'lesen',
    tipo: 'lesen',
    parte: 'Teil 3',
    titulo: 'Lesen Teil 3',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-1-part-3-exam-1.html`,
    contenedorId: 'certificate-exercise-items-3',
  },
  {
    id: 'lesen-4',
    grupo: 'lesen',
    tipo: 'lesen',
    parte: 'Teil 4',
    titulo: 'Lesen Teil 4',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-1-part-4-exam-1.html`,
    contenedorId: 'certificate-exercise-items-4',
  },

  // ---------- Lesen und Schreiben ----------
  {
    id: 'lesen-schreiben',
    grupo: 'lesen-schreiben',
    tipo: 'lesen-schreiben',
    parte: '',
    titulo: 'Lesen und Schreiben',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-5-part-1003-exam-1.html`,
    contenedorId: 'certificate-exercise-items-1003',
  },

  // ---------- Hören ----------
  {
    id: 'hoeren-1',
    grupo: 'hoeren',
    tipo: 'hoeren',
    parte: 'Teil 1',
    titulo: 'Hören Teil 1',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-2-part-1-exam-1.html`,
    contenedorId: 'certificate-exercise-items-1',
  },
  {
    id: 'hoeren-2',
    grupo: 'hoeren',
    tipo: 'hoeren',
    parte: 'Teil 2',
    titulo: 'Hören Teil 2',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-2-part-2-exam-1.html`,
    contenedorId: 'certificate-exercise-items-2',
  },
  {
    id: 'hoeren-3',
    grupo: 'hoeren',
    tipo: 'hoeren',
    parte: 'Teil 3',
    titulo: 'Hören Teil 3',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-2-part-3-exam-1.html`,
    contenedorId: 'certificate-exercise-items-3',
  },
  {
    id: 'hoeren-4',
    grupo: 'hoeren',
    tipo: 'hoeren',
    parte: 'Teil 4',
    titulo: 'Hören Teil 4',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-2-part-4-exam-1.html`,
    contenedorId: 'certificate-exercise-items-4',
  },

  // ---------- Hören und Schreiben ----------
  {
    id: 'hoeren-schreiben',
    grupo: 'hoeren-schreiben',
    tipo: 'hoeren-schreiben',
    parte: '',
    titulo: 'Hören und Schreiben',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-6-part-1005-exam-1.html`,
    contenedorId: 'certificate-exercise-items-1005',
  },

  // ---------- Sprachbausteine ----------
  {
    id: 'sprachbausteine-1',
    grupo: 'sprachbausteine',
    tipo: 'sprachbausteine',
    parte: 'Teil 1',
    titulo: 'Sprachbausteine Teil 1',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-7-part-1-exam-1.html`,
    contenedorId: 'certificate-exercise-items-1',
  },
  {
    id: 'sprachbausteine-2',
    grupo: 'sprachbausteine',
    tipo: 'sprachbausteine',
    parte: 'Teil 2',
    titulo: 'Sprachbausteine Teil 2',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-7-part-2-exam-1.html`,
    contenedorId: 'certificate-exercise-items-2',
  },

  // ---------- Schreiben ----------
  {
    id: 'schreiben',
    grupo: 'schreiben',
    tipo: 'schreiben',
    parte: '',
    titulo: 'Schreiben',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-3-part-1000-exam-1.html`,
    contenedorId: 'certificate-exercise-items-1000',
  },

  // ---------- Wortschatz ----------
  {
    id: 'wortschatz',
    grupo: 'wortschatz',
    tipo: 'wortschatz',
    parte: '',
    titulo: 'Wortschatz B2',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/wortschatz-b2.html`,
    contenedorId: 'wortschatz-list',
  },
];
