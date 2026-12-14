import { useAuth } from '../hooks/useAuth'
import '../styles/bolivia.css'

export default function SeccionLlamado() {
  const { abrir } = useAuth()
  return (
    <section className="llamado">
      <div className="dep">
        <h2>Tu talento merece apoyo</h2>
        <p>Cuenta tu historia, muestra tus logros y pide el apoyo que necesitas para seguir compitiendo.</p>
        <button type="button" className="btn btn-lima btn-lg" onClick={() => abrir('registro', 'deportista')}>Registrarme como deportista</button>
      </div>
      <div className="pat">
        <h2>Ayuda a que lleguen más lejos</h2>
        <p>Conoce a los deportistas, dona a sus metas y comparte sus historias con más gente.</p>
        <button type="button" className="btn btn-blanco btn-lg" onClick={() => abrir('registro', 'patrocinador')}>Quiero ser patrocinador</button>
      </div>
    </section>
  )
}
