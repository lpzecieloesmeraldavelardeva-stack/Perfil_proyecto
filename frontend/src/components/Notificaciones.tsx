import { useEffect, useState } from 'react'
import { Alert, Button } from 'react-bootstrap'
import { api } from '../services/api'

interface Notificacion {
  id: number
  mensaje: string
  tipo: string | null
  prioridad: string
  fecha: string
  leido: boolean
  simulada?: boolean
}

const tipoEtiqueta: Record<string, string> = {
  oferta: 'Oferta recibida',
  respuesta_oferta: 'Respuesta a oferta',
  oferta_completada: 'Oferta completada',
  donacion: 'Donación',
  registro_deportista: 'Registro de deportista',
  alerta_reporte_simulada: 'Alerta',
}

export default function Notificaciones({
  onNoLeidasChange,
  esAdministrador = false,
}: {
  onNoLeidasChange?: (cantidad: number) => void
  esAdministrador?: boolean
}) {
  const [datos, setDatos] = useState<Notificacion[]>([])
  const [simuladas, setSimuladas] = useState<Notificacion[]>([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)
  const [marcando, setMarcando] = useState(false)
  const [noLeidasServidor, setNoLeidasServidor] = useState(0)
  const noLeidas = noLeidasServidor + simuladas.filter(n => !n.leido).length
  const notificaciones = [...simuladas, ...datos]

  async function cargar() {
    try {
      const r = await api<{ no_leidas: number; data: Notificacion[] }>('/notificaciones')
      setDatos(r.data)
      setNoLeidasServidor(r.no_leidas)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las notificaciones.')
    } finally { setCargando(false) }
  }

  useEffect(() => { void cargar() }, [])

  useEffect(() => {
    // Alerta simulada solo para demostraciones: VITE_DEMO_ALERTAS=true en frontend/.env
    if (!esAdministrador || import.meta.env.VITE_DEMO_ALERTAS !== 'true') return

    const timeout = window.setTimeout(() => {
      setSimuladas(actuales => {
        if (actuales.some(n => n.tipo === 'alerta_reporte_simulada')) return actuales
        return [{
          id: -Date.now(),
          mensaje: '⚠️ Alerta: Nuevo reporte de usuario pendiente de revisión',
          tipo: 'alerta_reporte_simulada',
          prioridad: 'alta',
          fecha: new Date().toISOString(),
          leido: false,
          simulada: true,
        }, ...actuales]
      })
    }, 10_000)

    return () => window.clearTimeout(timeout)
  }, [esAdministrador])

  useEffect(() => {
    if (!cargando) onNoLeidasChange?.(noLeidas)
  }, [cargando, noLeidas, onNoLeidasChange])

  async function marcarTodas() {
    setMarcando(true)
    try {
      await api('/notificaciones/leer-todas', { metodo: 'POST' })
      setDatos(d => d.map(n => ({ ...n, leido: true })))
      setSimuladas(d => d.map(n => ({ ...n, leido: true })))
      setNoLeidasServidor(0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron actualizar las notificaciones.')
    } finally { setMarcando(false) }
  }

  async function marcar(id: number) {
    const simulada = simuladas.find(n => n.id === id)
    if (simulada) {
      setSimuladas(d => d.map(n => n.id === id ? { ...n, leido: true } : n))
      return
    }

    try {
      await api(`/notificaciones/${id}/leer`, { metodo: 'PATCH' })
      const noLeida = datos.some(n => n.id === id && !n.leido)
      const nuevasNoLeidas = Math.max(0, noLeidas - Number(noLeida))
      setDatos(d => d.map(n => n.id === id ? { ...n, leido: true } : n))
      setNoLeidasServidor(nuevasNoLeidas)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo marcar la notificación.')
    }
  }

  if (cargando) return <p className="text-secondary">Cargando notificaciones...</p>

  return (
    <>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      <div className="panel">
        <div className="panel-cab">
          <h3>Notificaciones</h3>
          {notificaciones.some(n => !n.leido) && (
            <Button size="sm" variant="light" disabled={marcando} onClick={marcarTodas}>
              <i className="bi bi-check2-all me-1" />{marcando ? 'Marcando...' : 'Marcar todas'}
            </Button>
          )}
        </div>
        {notificaciones.length === 0 ? (
          <p className="text-secondary mb-0">No tienes notificaciones.</p>
        ) : (
          <ul className="mov-lista">
            {notificaciones.map(n => (
              <li key={n.id} style={{
                opacity: n.leido ? .72 : 1,
                ...(n.prioridad === 'alta' ? { backgroundColor: '#fff0f0', borderLeft: '4px solid #dc3545', paddingLeft: '.75rem' } : {}),
              }}>
                <span className="mov-ico"><i className={'bi ' + (n.prioridad === 'alta' ? 'bi-exclamation-triangle-fill text-danger' : 'bi-bell')} /></span>
                <div className="flex-grow-1">
                  <div className="d-flex gap-2 flex-wrap mb-1">
                    <span className="badge bg-primary">{n.tipo ? (tipoEtiqueta[n.tipo] ?? n.tipo) : 'General'}</span>
                    <span className={'badge ' + (n.prioridad === 'alta' ? 'bg-danger' : n.prioridad === 'media' ? 'bg-warning text-dark' : 'bg-secondary')}>
                      Prioridad {n.prioridad}
                    </span>
                  </div>
                  <b>{n.mensaje}</b>
                  <small>{new Date(n.fecha).toLocaleString('es-BO')}</small>
                </div>
                {!n.leido && (
                  <Button variant="light" size="sm" onClick={() => void marcar(n.id)} aria-label="Marcar como leída">
                    <i className="bi bi-check2" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
