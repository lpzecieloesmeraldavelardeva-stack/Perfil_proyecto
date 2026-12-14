import '../styles/wix.css'

const FONDO_TALENTO = 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=1920&auto=format&fit=crop'

export default function SeccionNosotros() {
  return (
    <section
      className="nosotros"
      id="nosotros"
      style={{ backgroundImage: `linear-gradient(rgba(12, 27, 57, .72), rgba(12, 27, 57, .72)), url(${FONDO_TALENTO})` }}
    >
      <div className="nosotros-tit">
        <span className="script">- Bienvenidos -</span>
        <h2>Entrando al territorio del talento boliviano</h2>
      </div>
      <div className="container">
        <div className="caja-mostaza">
          <h3>Sobre nosotros</h3>
          <p>Apoyo Deportivo conecta a deportistas bolivianos con personas que quieren ayudarlos: donaciones, difusión y campañas para que ningún talento se quede sin apoyo.</p>
          <a href="#figuras" className="enlace-flecha">Conoce a los deportistas »</a>
        </div>
      </div>
    </section>
  )
}
