export const SITE_ORIGIN = 'https://deutsch-vorbereitung.com';

/**
 * Fuentes de ejercicios.
 * Para añadir una modalidad o parte nueva basta con añadir una entrada aquí
 * y crear la tarjeta correspondiente en app.js.
 *
 * `habilitada: false` deja la sección visible como «Próximamente» y el scraper
 * no la descarga.
 */
export const FUENTES = [
  {
    id: 'praesentation',
    parte: 'Teil 1',
    titulo: 'Präsentation',
    habilitada: false,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-4-part-26-exam-1.html`,
    contenedorId: 'certificate-exercise-items-26',
    nota: 'Los ejercicios de esta web no coinciden con los de tu examen. Pendiente de añadir los tuyos.',
  },
  {
    id: 'diskussion',
    parte: 'Teil 2',
    titulo: 'Diskussion (Small Talk)',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-4-part-27-exam-1.html`,
    contenedorId: 'certificate-exercise-items-27',
  },
  {
    id: 'problemlosung',
    parte: 'Teil 3',
    titulo: 'Problemlösung (Dialoge)',
    habilitada: true,
    listadoUrl: `${SITE_ORIGIN}/level-4-cat-4-part-28-exam-1.html`,
    contenedorId: 'certificate-exercise-items-28',
  },
];
