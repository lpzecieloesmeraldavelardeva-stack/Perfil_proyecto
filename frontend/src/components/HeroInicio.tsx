import { useAuth } from '../hooks/useAuth'
import fotoCorriendo from '../assets/inicio-corriendo.jpeg'
import fotoEntrenamiento from '../assets/inicio-entrenamiento.jpeg'
import fotoPista from '../assets/inicio-pista.jpeg'
import '../styles/heroinicio.css'

export default function HeroInicio() {
  const { abrir } = useAuth()

  return (
    <section className="hi">
      <div className="hi-contenido">
        <div className="hi-texto">
          <span className="hi-etiqueta">Plataforma de apoyo al deporte boliviano</span>
          <h1>Impulsa el talento deportivo de Bolivia</h1>
          <p>
            Conectamos a deportistas con personas y empresas que quieren apoyarlos.
            Muestra tu camino, pide el apoyo que necesitas o ayuda a que un sueño llegue más lejos.
          </p>
          <div className="hi-botones">
            <button type="button" className="hi-btn principal" onClick={() => abrir('registro', 'deportista')}>
              <span>Soy deportista</span>
            </button>
            <button type="button" className="hi-btn secundario" onClick={() => abrir('registro', 'patrocinador')}>
              <span>Quiero apoyar</span>
            </button>
          </div>
        </div>

        <div className="hi-collage">
          <figure className="hi-foto alta">
            <img src={fotoEntrenamiento} alt="Entrenamiento de fútbol al aire libre bajo un cielo azul" />
          </figure>
          <figure className="hi-foto">
            <img src={fotoCorriendo} alt="Futbolista con camiseta roja corriendo entre sus compañeros" />
          </figure>
          <figure className="hi-foto">
            <img src={fotoPista} alt="Velocista corriendo en una pista cubierta" />
          </figure>
        </div>
      </div>
    </section>
  )
}
