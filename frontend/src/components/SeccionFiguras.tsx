import { FIGURAS, FUENTES } from '../data/historia'
import '../styles/bolivia.css'

const FOTOS_FIGURAS: Record<string, { src: string; fuente: string; licencia: string }> = {
  castro: {
    src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/36/Women%27s_5000m_Race_Walk_Stage_2_2018_YOG_%28305%29.JPG/960px-Women%27s_5000m_Race_Walk_Stage_2_2018_YOG_%28305%29.JPG',
    fuente: 'BugWarp',
    licencia: 'CC BY-SA 4.0 · marchista ilustrativa',
  },
  etcheverry: {
    src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Marco_Etcheverry_cropped.jpg/500px-Marco_Etcheverry_cropped.jpg',
    fuente: 'Unsplash',
    licencia: 'Imagen ilustrativa',
  },
  moreno: {
    src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Moreno-toronto-rfk.jpg/960px-Moreno-toronto-rfk.jpg',
    fuente: 'Paul Frederiksen',
    licencia: 'CC BY-SA 2.0',
  },
  garibay: {
    src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/H%C3%A9ctor_Garibay_OG2024.jpg/500px-H%C3%A9ctor_Garibay_OG2024.jpg',
    fuente: 'Chabe01',
    licencia: 'CC BY-SA 4.0',
  },
}

const FUENTES_FIGURAS: Record<string, string> = {
  castro: 'https://commons.wikimedia.org/wiki/File:Women%27s_5000m_Race_Walk_Stage_2_2018_YOG_(305).JPG',
  etcheverry: 'https://unsplash.com/',
  moreno: 'https://commons.wikimedia.org/wiki/File:Moreno-toronto-rfk.jpg',
  garibay: 'https://commons.wikimedia.org/wiki/File:H%C3%A9ctor_Garibay_OG2024.jpg',
}

export default function SeccionFiguras() {
  return (
    <section className="figuras" id="figuras">
      <div className="container">
        <span className="sobretitulo claro">Orgullo boliviano</span>
        <h2 className="titulo-b claro">Deportistas que hicieron historia</h2>
        <div className="figuras-grid">
          {FIGURAS.map(f => {
            const imagen = FOTOS_FIGURAS[f.clave]
            return (
              <article className="figura" key={f.clave}>
                <div className="figura-foto">
                  {imagen && (
                    <img
                      className="figura-img"
                      src={imagen.src}
                      alt={f.clave === 'castro'
                        ? 'Marchista en los Juegos Olímpicos de la Juventud 2018; imagen ilustrativa, no es Ángela Castro'
                        : f.clave === 'etcheverry'
                          ? 'Futbolista genérico en acción; imagen ilustrativa, no es Marco Etcheverry'
                        : `Retrato de ${f.nombre}`}
                    />
                  )}
                  <em>{f.disciplina}</em>
                </div>
                <div className="figura-info">
                  <h3>{f.nombre}</h3>
                  <b>{f.logro}</b>
                  <p>{f.detalle}</p>
                  {imagen && (
                    <a className="figura-fuente" href={FUENTES_FIGURAS[f.clave]} target="_blank" rel="noreferrer">
                      Foto: {imagen.fuente} · {imagen.licencia}
                    </a>
                  )}
                </div>
              </article>
            )
          })}
        </div>
        <p className="nota-fuentes">
          {FUENTES} Las imágenes ilustrativas de Marco Etcheverry y Ángela Castro no son fotografías verificadas de ellos.
        </p>
      </div>
    </section>
  )
}
