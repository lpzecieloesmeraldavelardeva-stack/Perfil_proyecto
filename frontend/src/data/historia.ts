export interface Hito { anio: string; texto: string }
export interface Historia { clave: string; titulo: string; resumen: string; hitos: Hito[] }
export interface Figura { clave: string; nombre: string; disciplina: 'Fútbol' | 'Atletismo'; logro: string; detalle: string }

export const HISTORIA: Historia[] = [
  {
    clave: 'futbol', titulo: 'Fútbol',
    resumen: 'Su momento más alto llegó en 1963, cuando la selección ganó en casa el Sudamericano, hoy Copa América, y se sumó a Brasil, Argentina, Uruguay y Paraguay como campeón continental.',
    hitos: [
      { anio: '1926', texto: 'Primera participación en el Sudamericano, antecesor de la Copa América.' },
      { anio: '1930', texto: 'Primera presencia en una Copa del Mundo.' },
      { anio: '1950', texto: 'Segunda participación mundialista.' },
      { anio: '1963', texto: 'Campeón de América como local, invicto. Es su único título continental.' },
      { anio: '1994', texto: 'Vuelve a un Mundial, el de Estados Unidos, tras 44 años.' },
      { anio: '1997', texto: 'Subcampeón de la Copa América, otra vez como anfitrión.' },
    ],
  },
  {
    clave: 'atletismo', titulo: 'Atletismo',
    resumen: 'Con recursos limitados, el atletismo boliviano ha dado fondistas y marchistas que compiten a nivel internacional. Hasta los Juegos de París 2024, Bolivia era el único país sudamericano sin una medalla olímpica.',
    hitos: [
      { anio: '2016', texto: 'Ángela Castro, abanderada de Bolivia, termina 18.ª en los 20 km marcha de Río. Su récord nacional es 1h30\'33".' },
      { anio: '2021', texto: 'Héctor Garibay gana el Maratón de Buenos Aires.' },
      { anio: '2023', texto: 'Garibay marca 2h07\'44" en Sevilla, récord boliviano, y gana el Maratón de la Ciudad de México.' },
      { anio: '2024', texto: 'Garibay corre la maratón olímpica de París y termina 60.º.' },
    ],
  },
]

export const FIGURAS: Figura[] = [
  { clave: 'etcheverry', nombre: 'Marco Etcheverry', disciplina: 'Fútbol', logro: 'Mundialista 1994 y MVP de la MLS 1998',
    detalle: 'Nacido en Santa Cruz de la Sierra y apodado El Diablo. Ayudó a Bolivia a volver a un Mundial en 1994 y con el D.C. United ganó tres títulos de la MLS (1996, 1997 y 1999). Fue elegido al Salón de la Fama del Fútbol de Estados Unidos.' },
  { clave: 'moreno', nombre: 'Jaime Moreno', disciplina: 'Fútbol', logro: 'Cuatro veces campeón de la MLS',
    detalle: 'Jugó 75 partidos con la selección entre 1991 y 2008, incluido el Mundial de 1994 y las Copas América de 1997 y 2007. Con el D.C. United ganó cuatro títulos de la MLS (1996, 1997, 1999 y 2004).' },
  { clave: 'garibay', nombre: 'Héctor Garibay', disciplina: 'Atletismo', logro: 'Maratonista olímpico y récord boliviano',
    detalle: 'Nacido en Oruro. Fue futbolista, mecánico y taxista antes de llegar al atletismo de élite. Ganó los maratones de Buenos Aires (2021) y Ciudad de México (2023), tiene el récord boliviano de maratón (2h07\'44") y corrió la maratón olímpica de París 2024.' },
  { clave: 'castro', nombre: 'Ángela Castro', disciplina: 'Atletismo', logro: 'Marchista olímpica y récord nacional',
    detalle: 'Nacida en La Paz. Fue la abanderada de Bolivia en Río 2016, donde terminó 18.ª en los 20 km marcha, el mejor resultado de un boliviano en atletismo olímpico. Su récord nacional de 20 km marcha es 1h30\'33".' },
]

export const FUENTES = 'Datos contrastados con Correo del Sur, Los Tiempos, ESPN Deportes, Prensa Latina, ODESUR, D.C. United y Wikipedia. Revisa cada dato antes de publicarlo.'
