import { useEffect, useState } from 'react'
import { api } from '../services/api'

interface Resumen {
  usuarios: number; deportistas: number; patrocinadores: number; administradores: number; bloqueados: number
  solicitudes: { abiertas: number; total: number }
  ofertas: { pendientes: number; aceptadas: number; rechazadas: number; monto_aceptado: number }
  meses: { mes: string; total: number }[]
  recientes: { id: number; nombre: string; rol: string; created_at: string }[]
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const PERMISOS: [string, string][] = [
  ['bi-people', 'Usuarios: buscar, filtrar, bloquear, reactivar y eliminar cuentas.'],
  ['bi-trophy', 'Disciplinas: crear nuevas y activarlas o desactivarlas.'],
  ['bi-shield-lock', 'Seguridad: un usuario bloqueado pierde su sesión al instante.'],
  ['bi-graph-up', 'Estadísticas: ver la actividad real de la plataforma.'],
]

export default function AdminResumen() {
  const [r, setR] = useState<Resumen | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api<Resumen>('/admin/resumen').then(setR).catch(e => setError(e instanceof Error ? e.message : 'No se pudo cargar.'))
  }, [])

  if (error) return <div className="alert alert-danger">{error}</div>
  if (!r) return <p className="text-secondary">Cargando estadísticas...</p>

  const tarjetas: [string, string, string | number][] = [
    ['bi-people', 'Usuarios', r.usuarios],
    ['bi-person-arms-up', 'Deportistas', r.deportistas],
    ['bi-building', 'Patrocinadores', r.patrocinadores],
    ['bi-slash-circle', 'Bloqueados', r.bloqueados],
    ['bi-megaphone', 'Solicitudes abiertas', r.solicitudes.abiertas],
    ['bi-hourglass-split', 'Ofertas pendientes', r.ofertas.pendientes],
    ['bi-check2-circle', 'Ofertas aceptadas', r.ofertas.aceptadas],
    ['bi-cash-coin', 'Bs aceptados', r.ofertas.monto_aceptado.toLocaleString('es-BO')],
  ]
  const max = Math.max(1, ...r.meses.map(m => m.total))

  return (
    <>
      <div className="stats-grid mb-4">
        {tarjetas.map(([ico, titulo, valor]) => (
          <div className="stat-card" key={titulo}>
            <div className="ico"><i className={'bi ' + ico} /></div>
            <small>{titulo}</small>
            <b>{valor}</b>
          </div>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="panel h-100">
            <h3>Registros por mes</h3>
            <div className="barras">
              {r.meses.map(m => (
                <div className="barra" key={m.mes}>
                  <b>{m.total}</b>
                  <span style={{ height: Math.max(4, (m.total / max) * 80) + '%' }} />
                  <small>{MESES[Number(m.mes.slice(5)) - 1]}</small>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="panel h-100">
            <h3>Últimos registrados</h3>
            <ul className="permisos-lista">
              {r.recientes.map(u => (
                <li key={u.id}>
                  <b className="flex-grow-1">{u.nombre}</b>
                  <span className="etiqueta">{u.rol}</span>
                  <small className="text-secondary">{new Date(u.created_at).toLocaleDateString('es-BO')}</small>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="col-12">
          <div className="panel">
            <h3>Qué puedes controlar</h3>
            <ul className="permisos-lista">
              {PERMISOS.map(([ico, texto]) => <li key={texto}><i className={'bi ' + ico} />{texto}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </>
  )
}