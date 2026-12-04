// Texto oficial del instrumento (.docx): no parafrasear.
export const TITULO = 'Lista de chequeo para el monitoreo de la aplicación de metodologías activas en educación media'
export const OBJETIVO = 'Valorar la aplicación de estrategias de metodologías activas por parte de los docentes de educación media, mediante criterios observables que permitan identificar avances en la implementación pedagógica, oportunidades de mejora y necesidades de acompañamiento.'
export const ORIENTACION_FINAL = 'Se recomienda triangular la información mediante observación de aula, revisión de planeaciones y análisis de productos de aprendizaje. La aplicación debe realizarse con criterios homogéneos y propósitos de mejoramiento continuo.'

export const CRITERIOS = [
  '¿El docente implementa al menos una estrategia de metodología activa (aprendizaje basado en proyectos, problemas, retos o trabajo colaborativo) en el desarrollo de sus clases?',
  '¿Las actividades de aprendizaje articulan los contenidos curriculares con situaciones del contexto y problemáticas relevantes para los estudiantes?',
  '¿El docente promueve la participación activa de los estudiantes mediante actividades que requieren indagar, analizar, argumentar, proponer soluciones o construir conocimientos colaborativamente?',
  '¿El docente incorpora estrategias que favorecen la autonomía, la toma de decisiones y la responsabilidad de los estudiantes frente a su proceso de aprendizaje?',
  '¿El docente utiliza mecanismos de evaluación formativa y retroalimentación para orientar el mejoramiento de los aprendizajes durante el desarrollo de las actividades?',
].map((texto, i) => ({ clave: `c${i + 1}`, numero: i + 1, texto }))

export const RESPUESTAS = [
  { valor: 'SI', etiqueta: 'Sí', puntos: 1, ayuda: 'Existe evidencia verificable de aplicación del criterio en la práctica pedagógica.' },
  { valor: 'PARCIAL', etiqueta: 'Parcialmente', puntos: 0.5, ayuda: 'La aplicación es incipiente, ocasional o presenta aspectos por fortalecer.' },
  { valor: 'NO', etiqueta: 'No', puntos: 0, ayuda: 'No se identifica evidencia de aplicación durante el periodo observado.' },
  { valor: 'SE', etiqueta: 'Sin evidencia suficiente', puntos: null, ayuda: 'No fue posible verificar el criterio; no debe equipararse automáticamente con incumplimiento.' },
]

export const DATOS = [
  { clave: 'institucion', etiqueta: 'Institución educativa' },
  { clave: 'docente', etiqueta: 'Docente' },
  { clave: 'area', etiqueta: 'Área o asignatura' },
  { clave: 'grado', etiqueta: 'Grado' },
  { clave: 'fecha', etiqueta: 'Fecha de aplicación', tipo: 'date' },
  { clave: 'responsable', etiqueta: 'Responsable del seguimiento' },
]

export const CIERRE = [
  { clave: 'fortalezas', etiqueta: 'Fortalezas identificadas' },
  { clave: 'oportunidad', etiqueta: 'Principal oportunidad de mejora' },
  { clave: 'accion', etiqueta: 'Acción de acompañamiento o mejoramiento sugerida' },
  { clave: 'evidencia', etiqueta: 'Evidencia de seguimiento acordada' },
]
