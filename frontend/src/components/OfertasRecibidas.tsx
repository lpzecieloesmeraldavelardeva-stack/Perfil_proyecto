import { useEffect, useState } from 'react'
import { Alert, Badge, Button } from 'react-bootstrap'
import { api } from '../services/api'

interface Oferta {
  id: number
  monto: string | number
  condiciones: string | null
  estado: 'pendiente' | 'aceptada' | 'rechazada' | 'completada'
  empresa: string
  actividad: string | null
  patrocinador: string
}

const COLOR = { pendiente: 'warning', aceptada: 'success', rechazada: 'secondary', completada: 'success' } as const
const bs = (m: string | number) =>
  'Bs ' + Number(m).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function OfertasRecibidas() {
  const [lista, setLista] = useState<Oferta[]>([])
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null)

  useEffect(() => {
    api<Oferta[]>('/ofertas')
      .then(setLista)
      .catch(() => setMsg({ tipo: 'danger', texto: 'No se pudieron cargar tus ofertas.' }))
      .finally(() => setCargando(false))
  }, [])

  async function responder(o: Oferta, estado: 'aceptada' | 'rechazada') {
    if (!window.confirm(estado === 'aceptada' ? '¿Aceptar esta oferta?' : '¿Rechazar esta oferta?')) return
    setProcesando(o.id); setMsg(null)
    try {
      await api(`/ofertas/${o.id}`, { metodo: 'PATCH', cuerpo: { estado } })
      setLista(l => l.map(x => (x.id === o.id ? { ...x, estado } : x)))
      setMsg({
        tipo: 'success',
        texto: estado === 'aceptada' ? 'Oferta aceptada. Se avisó al patrocinador.' : 'Oferta rechazada.',
      })
    } catch (err) {
      setMsg({ tipo: 'danger', texto: err instanceof Error ? err.message : 'No se pudo responder la oferta.' })
    } finally { setProcesando(null) }
  }

  if (cargando) return <p className="text-secondary">Cargando tus ofertas...</p>

  return (
    <>
      {msg && <Alert variant={msg.tipo} dismissible onClose={() => setMsg(null)}>{msg.texto}</Alert>}

      <div className="panel">
        <h3>Ofertas recibidas</h3>

        {lista.length === 0 ? (
          <p className="text-secondary mb-0">Aún no recibiste ofertas. Cuando un patrocinador te envíe una, aparecerá aquí.</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {lista.map(o => (
              <div key={o.id} className="border rounded-3 p-3">
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <b>{o.empresa}</b>
                    <div className="text-secondary small">
                      {o.patrocinador}{o.actividad ? ` · ${o.actividad}` : ''}
                    </div>
                  </div>
                  <div className="text-end">
                    <b>{bs(o.monto)}</b>
                    <div>
                      <Badge bg={COLOR[o.estado]} text={o.estado === 'pendiente' ? 'dark' : undefined}>{o.estado}</Badge>
                    </div>
                  </div>
                </div>

                {o.condiciones && <p className="mb-0 mt-2 text-secondary">{o.condiciones}</p>}

                {o.estado === 'pendiente' && (
                  <div className="d-flex gap-2 mt-3">
                    <Button size="sm" disabled={procesando === o.id} onClick={() => responder(o, 'aceptada')}>Aceptar</Button>
                    <Button size="sm" variant="outline-danger" disabled={procesando === o.id} onClick={() => responder(o, 'rechazada')}>Rechazar</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}