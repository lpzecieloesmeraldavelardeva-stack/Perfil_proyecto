import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { hace } from '../utils/formato'
import Avatar from './Avatar'

interface Com { id: number; texto: string; creada: string; autor: { id: number; nombre: string; foto: string | null; rol: string } }

const ROL: Record<string, string> = { deportista: 'Deportista', patrocinador: 'Patrocinador', administrador: 'Admin' }

export default function Comentarios({ id, onTotal }: { id: number; onTotal: (n: number) => void }) {
  const { usuario, abrir } = useAuth()
  const [lista, setLista] = useState<Com[]>([])
  const [cargando, setCargando] = useState(true)
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const cargar = () =>
    api<Com[]>(`/publicaciones/${id}/comentarios`)
      .then(d => { const l = Array.isArray(d) ? d : []; setLista(l); onTotal(l.length) })
      .catch(() => setError('No se pudieron cargar los comentarios.'))
      .finally(() => setCargando(false))

  useEffect(() => { cargar() }, [id])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!usuario) { abrir('login'); return }
    setError(''); setEnviando(true)
    try {
      await api(`/publicaciones/${id}/comentarios`, { metodo: 'POST', cuerpo: { texto } })
      setTexto('')
      await cargar()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.')
    } finally { setEnviando(false) }
  }

  async function borrar(cid: number) {
    if (!window.confirm('¿Eliminar este comentario?')) return
    try {
      await api(`/comentarios/${cid}`, { metodo: 'DELETE' })
      await cargar()
    } catch { setError('No se pudo eliminar el comentario.') }
  }

  return (
    <div className="comentarios">
      {cargando && <small className="text-secondary">Cargando comentarios...</small>}
      {error && <small className="text-danger">{error}</small>}

      {lista.map(c => (
        <div className="comentario" key={c.id}>
          <Avatar nombre={c.autor.nombre} foto={c.autor.foto} tamano={34} />
          <div className="burbuja">
            <b>{c.autor.nombre}</b>
            <small>{ROL[c.autor.rol] ?? c.autor.rol} · {hace(c.creada)}</small>
            <p>{c.texto}</p>
          </div>
          {usuario && (usuario.id === c.autor.id || usuario.rol === 'administrador') && (
            <button type="button" className="btn-borrar" onClick={() => borrar(c.id)} aria-label="Eliminar comentario">
              <i className="bi bi-trash" />
            </button>
          )}
        </div>
      ))}

      <form className="form-comentar" onSubmit={enviar}>
        <input className="form-control" maxLength={500} required placeholder="Escribe un comentario..."
          value={texto} onChange={e => setTexto(e.target.value)} />
        <button type="submit" className="btn btn-primary" disabled={enviando || !texto.trim()}>
          <i className="bi bi-send" />
        </button>
      </form>
    </div>
  )
}