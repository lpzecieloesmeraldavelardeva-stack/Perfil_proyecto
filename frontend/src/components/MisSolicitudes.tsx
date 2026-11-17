import { useEffect, useState } from 'react'
import { Alert, Badge, Button, Form } from 'react-bootstrap'
import { api } from '../services/api'

interface Solicitud {
  id: number
  tipo_apoyo: string
  descripcion: string | null
  estado: 'abierta' | 'cerrada'
}

// Puedes cambiar esta lista por los tipos de apoyo que quieras ofrecer
const TIPOS = ['Económico', 'Equipamiento deportivo', 'Transporte y viajes', 'Alimentación y salud', 'Entrenamiento', 'Otro']

const mensajeError = (e: unknown, defecto: string) => (e instanceof Error ? e.message : defecto)

export default function MisSolicitudes() {
  const [lista, setLista] = useState<Solicitud[]>([])
  const [cargando, setCargando] = useState(true)
  const [formAbierto, setFormAbierto] = useState(false)
  const [tipoApoyo, setTipoApoyo] = useState(TIPOS[0])
  const [descripcion, setDescripcion] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [msg, setMsg] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null)

  useEffect(() => {
    api<Solicitud[]>('/solicitudes')
      .then(setLista)
      .catch(() => setMsg({ tipo: 'danger', texto: 'No se pudieron cargar tus solicitudes.' }))
      .finally(() => setCargando(false))
  }, [])

  async function crear(e: React.FormEvent) {
    e.preventDefault()
    setEnviando(true); setMsg(null)
    try {
      const nueva = await api<Solicitud>('/solicitudes', {
        metodo: 'POST',
        cuerpo: { tipo_apoyo: tipoApoyo, descripcion: descripcion.trim() || null },
      })
      setLista(l => [nueva, ...l])
      setDescripcion(''); setTipoApoyo(TIPOS[0]); setFormAbierto(false)
      setMsg({ tipo: 'success', texto: 'Solicitud publicada.' })
    } catch (err) {
      setMsg({ tipo: 'danger', texto: mensajeError(err, 'No se pudo crear la solicitud.') })
    } finally { setEnviando(false) }
  }

  async function cambiarEstado(s: Solicitud) {
    const estado = s.estado === 'abierta' ? 'cerrada' : 'abierta'
    setMsg(null)
    try {
      await api(`/solicitudes/${s.id}`, { metodo: 'PATCH', cuerpo: { estado } })
      setLista(l => l.map(x => (x.id === s.id ? { ...x, estado } : x)))
    } catch (err) {
      setMsg({ tipo: 'danger', texto: mensajeError(err, 'No se pudo actualizar la solicitud.') })
    }
  }

  async function borrar(s: Solicitud) {
    if (!window.confirm('¿Eliminar esta solicitud?')) return
    setMsg(null)
    try {
      await api(`/solicitudes/${s.id}`, { metodo: 'DELETE' })
      setLista(l => l.filter(x => x.id !== s.id))
    } catch (err) {
      setMsg({ tipo: 'danger', texto: mensajeError(err, 'No se pudo eliminar la solicitud.') })
    }
  }

  if (cargando) return <p className="text-secondary">Cargando tus solicitudes...</p>

  return (
    <>
      {msg && <Alert variant={msg.tipo} dismissible onClose={() => setMsg(null)}>{msg.texto}</Alert>}

      <div className="panel">
        <div className="panel-cab">
          <h3>Mis solicitudes</h3>
          <Button size="sm" onClick={() => setFormAbierto(v => !v)}>
            {formAbierto
              ? <span key="cancelar">Cancelar</span>
              : <span key="nueva"><i className="bi bi-plus-lg me-1" /><span>Nueva solicitud</span></span>}
          </Button>
        </div>

        {formAbierto && (
          <Form onSubmit={crear} className="mb-4">
            <Form.Group className="mb-3">
              <Form.Label>Tipo de apoyo</Form.Label>
              <Form.Select value={tipoApoyo} onChange={e => setTipoApoyo(e.target.value)}>
                {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Descripción</Form.Label>
              <Form.Control
                as="textarea" rows={4} maxLength={2000} value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                placeholder="Cuenta qué necesitas y para qué competencia o proyecto..."
              />
            </Form.Group>
            <Button type="submit" disabled={enviando}>
              <span>{enviando ? 'Publicando...' : 'Publicar solicitud'}</span>
            </Button>
          </Form>
        )}

        {lista.length === 0 ? (
          <p className="text-secondary mb-0">Aún no tienes solicitudes. Crea la primera con «Nueva solicitud».</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {lista.map(s => (
              <div key={s.id} className="border rounded-3 p-3">
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <b>{s.tipo_apoyo}</b>{' '}
                    <Badge bg={s.estado === 'abierta' ? 'success' : 'secondary'}>{s.estado}</Badge>
                  </div>
                  <div className="d-flex gap-2">
                    <Button size="sm" variant="light" onClick={() => cambiarEstado(s)}>
                      <span>{s.estado === 'abierta' ? 'Cerrar' : 'Reabrir'}</span>
                    </Button>
                    <Button size="sm" variant="outline-danger" aria-label="Eliminar solicitud" onClick={() => borrar(s)}>
                      <i className="bi bi-trash" />
                    </Button>
                  </div>
                </div>
                {s.descripcion && <p className="mb-0 mt-2 text-secondary">{s.descripcion}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}