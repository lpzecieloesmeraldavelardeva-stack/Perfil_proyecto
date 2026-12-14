import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Button, Form, Modal } from 'react-bootstrap'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import Avatar from './Avatar'
import PagoSimulado from './PagoSimulado'
import ToastExito from './ToastExito'

interface SolicitudAbierta { id: number; tipo_apoyo: string; descripcion: string | null }
interface Deportista {
  id: number
  nombre: string
  foto: string | null
  categoria: string | null
  departamento: string | null
  biografia: string | null
  objetivos?: string | null
  disciplinas: string[]
  oro: number
  plata: number
  bronce: number
  solicitudes: SolicitudAbierta[]
}

interface PerfilCompleto extends Omit<Deportista, 'solicitudes'> {
  correo: string
  trayectoria: string | null
  objetivos: string | null
}

interface PagoOferta {
  id: number
  nombre: string
  foto: string | null
  monto: number
}

export default function ExplorarDeportistas() {
  const { usuario } = useAuth()
  const [lista, setLista] = useState<Deportista[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [disciplina, setDisciplina] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [deportistaOferta, setDeportistaOferta] = useState<number | null>(null)
  const [solicitudId, setSolicitudId] = useState('')
  const [monto, setMonto] = useState('')
  const [condiciones, setCondiciones] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [ofertaPago, setOfertaPago] = useState<PagoOferta | null>(null)
  const [procesandoPago, setProcesandoPago] = useState(false)
  const [toast, setToast] = useState('')
  const [perfilId, setPerfilId] = useState<number | null>(null)
  const [perfilCompleto, setPerfilCompleto] = useState<PerfilCompleto | null>(null)
  const [cargandoPerfil, setCargandoPerfil] = useState(false)
  const [errorPerfil, setErrorPerfil] = useState('')
  const solicitudPerfil = useRef(0)

  useEffect(() => {
    api<Deportista[]>('/deportistas')
      .then(setLista)
      .catch(err => setError(err instanceof Error ? err.message : 'No se pudieron cargar los deportistas.'))
      .finally(() => setCargando(false))
  }, [])

  const disciplinas = useMemo(
    () => Array.from(new Set(lista.flatMap(d => d.disciplinas))).sort(),
    [lista],
  )

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return lista.filter(d =>
      (!q || d.nombre.toLowerCase().includes(q)) &&
      (!disciplina || d.disciplinas.includes(disciplina)),
    )
  }, [lista, busqueda, disciplina])

  function abrirOferta(d: Deportista) {
    setDeportistaOferta(actual => actual === d.id ? null : d.id)
    setSolicitudId(d.solicitudes[0] ? String(d.solicitudes[0].id) : '')
    setMonto('')
    setCondiciones('')
    setError('')
    setMensaje('')
  }

  async function abrirPerfilCompleto(id: number) {
    const solicitudActual = ++solicitudPerfil.current
    setPerfilId(id)
    setPerfilCompleto(null)
    setErrorPerfil('')
    setCargandoPerfil(true)
    try {
      const datos = await api<PerfilCompleto>(`/deportistas/${id}`)
      if (solicitudActual === solicitudPerfil.current) setPerfilCompleto(datos)
    } catch (err) {
      if (solicitudActual === solicitudPerfil.current) {
        setErrorPerfil(err instanceof Error ? err.message : 'No se pudo cargar el perfil.')
      }
    } finally {
      if (solicitudActual === solicitudPerfil.current) setCargandoPerfil(false)
    }
  }

  function cerrarPerfilCompleto() {
    solicitudPerfil.current++
    setPerfilId(null)
    setPerfilCompleto(null)
    setCargandoPerfil(false)
    setErrorPerfil('')
  }

  async function enviarOferta(e: React.FormEvent, d: Deportista) {
    e.preventDefault()
    if (!usuario || !solicitudId) return
    setEnviando(true); setError(''); setMensaje('')
    try {
      const oferta = await api<{ id: number }>('/ofertas', {
        metodo: 'POST',
        cuerpo: {
          solicitud_id: Number(solicitudId),
          patrocinador_id: usuario.id,
          monto_numerico: Number(monto),
          condiciones_texto: condiciones.trim() || null,
        },
      })
      setDeportistaOferta(null)
      setOfertaPago({ id: oferta.id, nombre: d.nombre, foto: d.foto, monto: Number(monto) })
      setMensaje(`Oferta enviada a ${d.nombre}. Confirma el pago para marcarla como completada.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la oferta.')
    } finally { setEnviando(false) }
  }

  async function pagarOferta() {
    if (!ofertaPago) return
    await api(`/ofertas/${ofertaPago.id}/completar`, { metodo: 'PATCH' })
  }

  if (cargando) return <p className="text-secondary">Cargando deportistas...</p>

  return (
    <>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {mensaje && <Alert variant="success" dismissible onClose={() => setMensaje('')}>{mensaje}</Alert>}
      <ToastExito mensaje={toast} onCerrar={() => setToast('')} />

      <div className="panel">
        <h3>Deportistas</h3>

        <div className="d-flex flex-wrap gap-2 mb-4">
          <Form.Control
            style={{ maxWidth: 280 }} placeholder="Buscar por nombre..."
            value={busqueda} onChange={e => setBusqueda(e.target.value)}
          />
          <Form.Select style={{ maxWidth: 220 }} value={disciplina} onChange={e => setDisciplina(e.target.value)}>
            <option value="">Todas las disciplinas</option>
            {disciplinas.map(x => <option key={x} value={x}>{x}</option>)}
          </Form.Select>
        </div>

        {filtrados.length === 0 ? (
          <p className="text-secondary mb-0">No hay deportistas que coincidan con tu búsqueda.</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {filtrados.map(d => (
              <div key={d.id} className="border rounded-3 p-3">
                <div className="d-flex gap-3 align-items-start">
                  <Avatar nombre={d.nombre} foto={d.foto} tamano={56} />

                  <div className="flex-grow-1">
                    <b>{d.nombre}</b>
                    <div className="d-flex flex-wrap gap-1 mt-1">
                      {d.disciplinas.map(x => <Badge key={x} bg="primary">{x}</Badge>)}
                      {d.departamento && <Badge bg="secondary">{d.departamento}</Badge>}
                      {d.categoria && <Badge bg="secondary">{d.categoria}</Badge>}
                    </div>
                    <div className="small text-secondary mt-2">
                      <span>Oro {d.oro} · Plata {d.plata} · Bronce {d.bronce}</span>
                    </div>
                    {d.biografia && <p className="mb-0 mt-2">{d.biografia}</p>}
                    {d.objetivos && <p className="mb-0 mt-1 text-secondary"><b>Objetivos:</b> {d.objetivos}</p>}
                  </div>
                  {usuario?.rol === 'patrocinador' && (
                    <div className="d-flex flex-column flex-sm-row gap-2">
                      <Button size="sm" variant="outline-primary" onClick={() => abrirPerfilCompleto(d.id)}>
                        Ver Perfil Completo
                      </Button>
                      <Button size="sm" variant={deportistaOferta === d.id ? 'light' : 'primary'}
                        disabled={d.solicitudes.length === 0} onClick={() => abrirOferta(d)}>
                        {deportistaOferta === d.id ? 'Cancelar' : 'Enviar oferta'}
                      </Button>
                    </div>
                  )}
                </div>
                {usuario?.rol === 'patrocinador' && d.solicitudes.length === 0 && (
                  <small className="text-secondary d-block mt-2">Este deportista no tiene solicitudes abiertas.</small>
                )}
                {deportistaOferta === d.id && (
                  <Form onSubmit={e => enviarOferta(e, d)} className="mt-3 pt-3 border-top">
                    <Form.Group className="mb-3">
                      <Form.Label>Solicitud a la que responderás</Form.Label>
                      <Form.Select required value={solicitudId} onChange={e => setSolicitudId(e.target.value)}>
                        {d.solicitudes.map(s => (
                          <option key={s.id} value={s.id}>{s.tipo_apoyo}{s.descripcion ? ` — ${s.descripcion}` : ''}</option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                    <Form.Group className="mb-3" style={{ maxWidth: 260 }}>
                      <Form.Label>Monto (Bs)</Form.Label>
                      <Form.Control type="number" min="0.01" max="9999999999.99" step="0.01" required
                        value={monto} onChange={e => setMonto(e.target.value)} />
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>Condiciones (opcional)</Form.Label>
                      <Form.Control as="textarea" rows={3} maxLength={5000} value={condiciones}
                        onChange={e => setCondiciones(e.target.value)}
                        placeholder="Describe las condiciones de tu oferta..." />
                    </Form.Group>
                    <Button type="submit" disabled={enviando || !solicitudId || Number(monto) <= 0}>
                      {enviando ? 'Enviando...' : 'Enviar oferta'}
                    </Button>
                  </Form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <Modal show={perfilId !== null} onHide={cerrarPerfilCompleto} size="lg" centered scrollable>
        <Modal.Header closeButton>
          <Modal.Title>Perfil completo del deportista</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {errorPerfil && <Alert variant="danger">{errorPerfil}</Alert>}
          {cargandoPerfil && <p className="text-secondary">Cargando perfil...</p>}
          {perfilCompleto && (
            <>
              <div className="d-flex flex-wrap gap-3 align-items-center mb-4">
                <Avatar nombre={perfilCompleto.nombre} foto={perfilCompleto.foto} tamano={72} />
                <div>
                  <h4 className="mb-1">{perfilCompleto.nombre}</h4>
                  <a href={`mailto:${perfilCompleto.correo}`}>{perfilCompleto.correo}</a>
                </div>
              </div>

              <h5>Información deportiva</h5>
              <div className="d-flex flex-wrap gap-2 mb-3">
                {perfilCompleto.disciplinas.map(nombre => <Badge key={nombre} bg="primary">{nombre}</Badge>)}
                {perfilCompleto.categoria && <Badge bg="secondary">Categoría: {perfilCompleto.categoria}</Badge>}
                {perfilCompleto.departamento && <Badge bg="secondary">Región: {perfilCompleto.departamento}</Badge>}
              </div>

              <div className="d-flex flex-wrap gap-2 mb-4">
                <Badge bg="warning" text="dark">Oro: {perfilCompleto.oro}</Badge>
                <Badge bg="secondary">Plata: {perfilCompleto.plata}</Badge>
                <Badge bg="danger">Bronce: {perfilCompleto.bronce}</Badge>
              </div>

              <h5>Biografía</h5>
              <p className="text-break" style={{ whiteSpace: 'pre-wrap' }}>
                {perfilCompleto.biografia || 'Sin biografía registrada.'}
              </p>
              {perfilCompleto.trayectoria && (
                <>
                  <h5>Trayectoria</h5>
                  <p className="text-break" style={{ whiteSpace: 'pre-wrap' }}>{perfilCompleto.trayectoria}</p>
                </>
              )}
              {perfilCompleto.objetivos && (
                <>
                  <h5>Objetivos deportivos</h5>
                  <p className="text-break" style={{ whiteSpace: 'pre-wrap' }}>{perfilCompleto.objetivos}</p>
                </>
              )}
            </>
          )}
        </Modal.Body>
      </Modal>
      {ofertaPago && (
        <Modal show onHide={() => { if (!procesandoPago) setOfertaPago(null) }}
          backdrop={procesandoPago ? 'static' : true} keyboard={!procesandoPago} centered>
          <Modal.Header closeButton={!procesandoPago}>
            <Modal.Title>Confirmar pago</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <PagoSimulado
              codigo={`APOYO-DEPORTIVO|SIMULADO|OFERTA|${ofertaPago.id}|${ofertaPago.monto.toFixed(2)}`}
              nombre={ofertaPago.nombre} foto={ofertaPago.foto} monto={ofertaPago.monto}
              accion="Pagar oferta" onPagar={pagarOferta}
              onProcesando={setProcesandoPago}
              onExito={() => {
                setOfertaPago(null)
                setMensaje('')
                setToast('¡Oferta completada!')
                window.dispatchEvent(new Event('solicitud:recaudacion-actualizada'))
              }}
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" disabled={procesandoPago} onClick={() => setOfertaPago(null)}>
              Cancelar
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </>
  )
}
