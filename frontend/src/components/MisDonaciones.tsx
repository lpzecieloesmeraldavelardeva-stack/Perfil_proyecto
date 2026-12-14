import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { bs, hace } from '../utils/formato'
import '../styles/admin.css'

interface Datos {
  total: number; cantidad: number; deportistas: number
  lista: { id: number; monto: number; mensaje: string | null; creada: string; deportista: string; tipo_apoyo: string | null; publicacion: string }[]
}

export default function MisDonaciones() {
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<Datos>('/mis-donaciones').then(setD).catch(() => setError('No se pudo cargar tu historial.'))
  }, [])

  if (error) return <div className="alert alert-danger">{error}</div>
  if (!d) return <p className="text-secondary">Cargando...</p>

  return (
    <>
      <div className="kpi-grid mb-4">
        <div className="kpi"><i className="bi bi-cash-coin" /><small>Total donado</small><b>{bs(d.total)}</b></div>
        <div className="kpi"><i className="bi bi-heart" /><small>Donaciones</small><b>{d.cantidad}</b></div>
        <div className="kpi"><i className="bi bi-person-arms-up" /><small>Deportistas apoyados</small><b>{d.deportistas}</b></div>
      </div>
      <div className="panel">
        <h3>Historial de apoyos</h3>
        {d.lista.length === 0 && <p className="text-secondary mb-0">Aún no has donado. Busca una publicación con meta y presiona Donar.</p>}
        <ul className="mov-lista">
          {d.lista.map(x => (
            <li key={x.id}>
              <span className="mov-ico donacion"><i className="bi bi-cash-coin" /></span>
              <div className="flex-grow-1">
                <b>{bs(x.monto)}</b> para {x.deportista}
                {x.tipo_apoyo && <small>{x.tipo_apoyo}</small>}
                <small>{x.publicacion}</small>
                {x.mensaje && <small>"{x.mensaje}"</small>}
              </div>
              <small className="text-secondary">{hace(x.creada)}</small>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
