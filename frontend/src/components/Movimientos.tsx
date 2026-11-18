import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { hace } from '../utils/formato'
import '../styles/admin.css'

interface Mov { tipo: string; usuario_id: number; nombre: string; detalle: string; fecha: string }

const ICONO: Record<string, string> = {
  registro: 'bi-person-plus', acceso: 'bi-box-arrow-in-right', publicacion: 'bi-pencil-square',
  comentario: 'bi-chat-dots', donacion: 'bi-cash-coin',
}
const NOMBRE: Record<string, string> = {
  registro: 'Registros', acceso: 'Inicios de sesión', publicacion: 'Publicaciones', comentario: 'Comentarios', donacion: 'Donaciones',
}

export default function Movimientos({ limite }: { limite?: number }) {
  const { usuario } = useAuth()
  const [lista, setLista] = useState<Mov[]>([])
  const [filtro, setFiltro] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api<Mov[]>('/movimientos')
      .then(d => setLista(Array.isArray(d) ? d : []))
      .catch(() => setError('No se pudieron cargar los movimientos.'))
      .finally(() => setCargando(false))
  }, [])

  const visibles = lista.filter(m => !filtro || m.tipo === filtro).slice(0, limite ?? 30)

  const contenido = (
    <>
      {error && <p className="text-danger">{error}</p>}
      {cargando && <p className="text-secondary">Cargando...</p>}
      {!cargando && !error && visibles.length === 0 && <p className="text-secondary">Aún no hay movimientos.</p>}
      <ul className="mov-lista">
        {visibles.map((m, i) => (
          <li key={i}>
            <span className={'mov-ico ' + m.tipo}><i className={'bi ' + (ICONO[m.tipo] ?? 'bi-circle')} /></span>
            <div className="flex-grow-1">
              <b>{usuario?.id === m.usuario_id ? 'Tú' : m.nombre}</b> {m.detalle}
              <small>{new Date(m.fecha.replace(' ', 'T') + 'Z').toLocaleString('es-BO')} · {hace(m.fecha)}</small>
            </div>
          </li>
        ))}
      </ul>
    </>
  )

  if (limite) return contenido

  return (
    <div className="panel">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h3 className="m-0">Movimientos</h3>
        <select className="form-select" style={{ width: 210 }} value={filtro} onChange={e => setFiltro(e.target.value)}>
          <option value="">Todos los movimientos</option>
          {Object.entries(NOMBRE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {contenido}
    </div>
  )
}