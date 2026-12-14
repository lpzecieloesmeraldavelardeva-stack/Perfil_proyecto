import { HISTORIA } from '../data/historia'
import { foto } from '../services/Fotos'
import '../styles/bolivia.css'

const IMAGENES_HISTORIA: Record<string, string> = {
  futbol: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop',
  atletismo: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?q=80&w=800&auto=format&fit=crop',
}

export default function SeccionHistoria() {
  return (
    <section className="historia" id="historia">
      <div className="container">
        <span className="sobretitulo">Nuestra historia</span>
        <h2 className="titulo-b">Dos disciplinas, un mismo orgullo</h2>
        <div className="row g-4">
          {HISTORIA.map(h => {
            const img = IMAGENES_HISTORIA[h.clave] ?? foto(h.clave)
            return (
              <div className="col-lg-6" key={h.clave}>
                <article className="hist-card">
                  <div className="hist-foto" style={img ? { backgroundImage: `linear-gradient(rgba(21,51,107,.3), rgba(21,51,107,.88)), url(${img})` } : undefined}>
                    <h3>{h.titulo}</h3>
                  </div>
                  <div className="hist-cuerpo">
                    <p>{h.resumen}</p>
                    <ol className="linea-tiempo">
                      {h.hitos.map(x => <li key={x.anio}><b>{x.anio}</b>{x.texto}</li>)}
                    </ol>
                  </div>
                </article>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
