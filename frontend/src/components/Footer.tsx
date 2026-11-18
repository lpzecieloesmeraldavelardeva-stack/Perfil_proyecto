import { useState, type FormEvent } from 'react'
import { api } from '../services/api'
import '../styles/footer.css'

type Estado = 'reposo' | 'enviando' | 'ok' | 'error'

// Cambia estos datos por los reales de tu proyecto
const CONTACTO = { correo: 'correo@ejemplo.com', telefono: '555-555-555', zona: 'Bolivia' }
const REDES: [string, string][] = [
  ['Instagram', '#'],
  ['Facebook', '#'],
  ['TikTok', '#'],
]

export default function Footer() {
  const [correo, setCorreo] = useState('')
  const [estado, setEstado] = useState<Estado>('reposo')
  const [mensaje, setMensaje] = useState('')

  async function suscribir(e: FormEvent) {
    e.preventDefault()
    setEstado('enviando'); setMensaje('')
    try {
      const r = await api<{ message: string }>('/newsletter', { metodo: 'POST', cuerpo: { correo } })
      setCorreo(''); setEstado('ok'); setMensaje(r.message)
    } catch (err) {
      setEstado('error'); setMensaje(err instanceof Error ? err.message : 'Ocurrió un error.')
    }
  }

  return (
    <footer className="pie">
      <div className="pie-contenido">
        <div>
          <h4>Acerca de nosotros</h4>
          <p>Conectamos a deportistas bolivianos con personas y empresas que quieren apoyarlos.</p>
          <p>{CONTACTO.zona}</p>
        </div>

        <div>
          <h4>Contáctanos</h4>
          <p><a href={'mailto:' + CONTACTO.correo}>{CONTACTO.correo}</a></p>
          <p><a href={'tel:' + CONTACTO.telefono.replace(/\s|-/g, '')}>{CONTACTO.telefono}</a></p>
        </div>

        <div>
          <h4>Síguenos</h4>
          {REDES.map(([nombre, url]) => (
            <p key={nombre}><a href={url} target="_blank" rel="noreferrer">{nombre}</a></p>
          ))}
        </div>

        <div>
          <h4>Newsletter</h4>
          <p>Recibe en tu correo las últimas noticias, historias de deportistas y campañas de apoyo.</p>
          <form className="pie-form" onSubmit={suscribir}>
            <input type="email" required placeholder="Correo electrónico" maxLength={150}
              value={correo} onChange={e => setCorreo(e.target.value)} />
            <button type="submit" disabled={estado === 'enviando'}>
              <span>{estado === 'enviando' ? 'Enviando...' : 'Suscribirse'}</span>
            </button>
          </form>
          {mensaje && <small className={'pie-msg ' + estado}>{mensaje}</small>}
        </div>
      </div>

      <div className="pie-base">
        <span>© {new Date().getFullYear()} Apoyo Deportivo. Todos los derechos reservados.</span>
      </div>
    </footer>
  )
}
