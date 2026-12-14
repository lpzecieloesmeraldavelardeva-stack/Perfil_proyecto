import { useState, type FormEvent } from 'react'
import { api } from '../services/api'
import '../styles/wix.css'

// Cambia estos enlaces por las redes reales del proyecto
const REDES: [string, string, string][] = [
  ['bi-instagram', 'Instagram', 'https://www.instagram.com/'],
  ['bi-facebook', 'Facebook', 'https://www.facebook.com/'],
  ['bi-youtube', 'YouTube', 'https://www.youtube.com/'],
]

export default function Footer() {
  const [correo, setCorreo] = useState('')
  const [acepto, setAcepto] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setAviso(null); setEnviando(true)
    try {
      const r = await api<{ message: string }>('/suscripciones', { metodo: 'POST', cuerpo: { correo } })
      setAviso({ ok: true, texto: r.message }); setCorreo('')
    } catch (err) {
      setAviso({ ok: false, texto: err instanceof Error ? err.message : 'Ocurrió un error.' })
    } finally { setEnviando(false) }
  }

  return (
    <footer className="pie-wix">
      <div className="pie-bloques">
        <div className="bloque-azul">
          <span className="script">- Únete -</span>
          <h2>Recibe las últimas noticias y novedades</h2>
          <form onSubmit={enviar}>
            <label htmlFor="correo-boletin">Escribe tu correo *</label>
            <input id="correo-boletin" type="email" required value={correo} onChange={e => setCorreo(e.target.value)} />
            <label className="check">
              <input type="checkbox" required checked={acepto} onChange={e => setAcepto(e.target.checked)} />
              Sí, quiero recibir el boletín.
            </label>
            <button type="submit" className="btn-coral" disabled={enviando}>{enviando ? 'Enviando...' : 'Suscribirme'}</button>
            {aviso && <small className={aviso.ok ? 'text-success' : 'text-warning'}>{aviso.texto}</small>}
          </form>
        </div>

        <div className="bloque-mostaza">
          <h2>¡Saluda!</h2>
          <div className="redes">
            {REDES.map(([ico, nombre, url]) => (
              <a key={nombre} href={url} target="_blank" rel="noreferrer" aria-label={nombre}><i className={'bi ' + ico} /></a>
            ))}
          </div>
          <div className="escudo"><i className="bi bi-trophy-fill" /></div>
        </div>
      </div>
      <p className="derechos">© {new Date().getFullYear()} Sistema de Apoyo a Deportistas Bolivianos · Unifranz · La Paz, Bolivia</p>
    </footer>
  )
}
