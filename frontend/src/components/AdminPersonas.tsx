import { useEffect, useState } from 'react'
import { Alert, Badge, Modal, Table } from 'react-bootstrap'
import { api } from '../services/api'
import { bs } from '../utils/formato'
import Avatar from './Avatar'

interface Persona {
  id: number
  nombre: string
  correo: string
  rol: string
  estado: string
  foto: string | null
  fecha_registro: string
  empresa: string | null
  actividad: string | null
  donaciones: {
    id: number; monto: number; mensaje: string | null; fecha: string
    tipo_apoyo: string | null; publicacion: string; deportista: string
  }[]
  ofertas: {
    id: number; monto: number; estado: string; condiciones: string | null
    fecha: string | null; fecha_completada: string | null; deportista: string
  }[]
  deportistas_apoyados: {
    id: number; nombre: string; donaciones: number; ofertas_completadas: number; total_aportado: number
  }[]
  total_donado: number
  total_ofertas_completadas: number
  deportista: {
    disciplinas: string[]
    categoria: string | null
    departamento: string | null
    trayectoria: string | null
    biografia: string | null
    objetivos: string | null
    oro: number
    plata: number
    bronce: number
    recibio_apoyo: boolean
  } | null
}

function fechaLocal(fecha: string | null) {
  return fecha ? new Date(fecha.replace(' ', 'T')).toLocaleDateString('es-BO') : 'No registrada'
}

export default function AdminPersonas() {
  const [id, setId] = useState<number | null>(null)
  const [persona, setPersona] = useState<Persona | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const abrir = (evento: Event) => {
      const personaId = (evento as CustomEvent<number>).detail
      if (typeof personaId !== 'number' || !Number.isInteger(personaId)) return
      setId(personaId)
      setPersona(null)
      setError('')
      setCargando(true)
      api<Persona>(`/admin/personas/${personaId}`)
        .then(setPersona)
        .catch(err => setError(err instanceof Error ? err.message : 'No se pudo cargar el perfil.'))
        .finally(() => setCargando(false))
    }
    window.addEventListener('persona:detalle', abrir)
    return () => window.removeEventListener('persona:detalle', abrir)
  }, [])

  function cerrar() {
    setId(null)
    setPersona(null)
    setError('')
  }

  return (
    <Modal show={id !== null} onHide={cerrar} size="lg" centered scrollable>
      <Modal.Header closeButton><Modal.Title>Detalles del usuario</Modal.Title></Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {cargando && <p className="text-secondary">Cargando perfil...</p>}
        {persona && (
          <>
            <div className="d-flex flex-wrap gap-3 align-items-center mb-4">
              <Avatar nombre={persona.nombre} foto={persona.foto} tamano={72} />
              <div className="flex-grow-1">
                <h3 className="mb-1">{persona.nombre}</h3>
                <div className="d-flex flex-wrap gap-2">
                  <Badge bg="primary">{persona.rol}</Badge>
                  <Badge bg={persona.estado === 'activo' ? 'success' : 'secondary'}>{persona.estado}</Badge>
                </div>
                <div className="small text-secondary mt-1">
                  {persona.correo} · Registro: {fechaLocal(persona.fecha_registro)}
                </div>
                {persona.empresa && <div className="small mt-1">{persona.empresa}{persona.actividad ? ` · ${persona.actividad}` : ''}</div>}
              </div>
            </div>

            {persona.rol === 'deportista' && (
              persona.deportista ? (
                <section className="mb-4">
                  <h4>Información deportiva</h4>
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    {persona.deportista.disciplinas.map(disciplina => (
                      <Badge key={disciplina} bg="primary">{disciplina}</Badge>
                    ))}
                    {persona.deportista.categoria && <Badge bg="secondary">Categoría: {persona.deportista.categoria}</Badge>}
                    {persona.deportista.departamento && <Badge bg="secondary">Región: {persona.deportista.departamento}</Badge>}
                  </div>
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    <Badge bg="warning" text="dark">Oro: {persona.deportista.oro}</Badge>
                    <Badge bg="secondary">Plata: {persona.deportista.plata}</Badge>
                    <Badge bg="danger">Bronce: {persona.deportista.bronce}</Badge>
                    <Badge bg={persona.deportista.recibio_apoyo ? 'success' : 'secondary'}>
                      {persona.deportista.recibio_apoyo ? 'Con apoyo registrado' : 'Sin apoyo registrado'}
                    </Badge>
                  </div>
                  <h5>Biografía</h5>
                  <p className="text-break" style={{ whiteSpace: 'pre-wrap' }}>
                    {persona.deportista.biografia || 'Sin biografía registrada.'}
                  </p>
                  {persona.deportista.trayectoria && (
                    <>
                      <h5>Trayectoria</h5>
                      <p className="text-break" style={{ whiteSpace: 'pre-wrap' }}>{persona.deportista.trayectoria}</p>
                    </>
                  )}
                  {persona.deportista.objetivos && (
                    <>
                      <h5>Objetivos deportivos</h5>
                      <p className="text-break" style={{ whiteSpace: 'pre-wrap' }}>{persona.deportista.objetivos}</p>
                    </>
                  )}
                </section>
              ) : <Alert variant="secondary">Este usuario no tiene un perfil deportivo registrado.</Alert>
            )}

            {persona.rol === 'patrocinador' && (
              <>
                <div className="kpi-grid mb-4">
                  <div className="kpi"><i className="bi bi-cash-coin" /><small>Donaciones registradas</small><b>{bs(persona.total_donado)}</b></div>
                  <div className="kpi"><i className="bi bi-hand-thumbs-up" /><small>Ofertas completadas</small><b>{bs(persona.total_ofertas_completadas)}</b></div>
                  <div className="kpi"><i className="bi bi-wallet2" /><small>Total registrado</small><b>{bs(persona.total_donado + persona.total_ofertas_completadas)}</b></div>
                </div>

                <h4>Deportistas apoyados</h4>
                {persona.deportistas_apoyados.length === 0 ? <p className="text-secondary">No hay deportistas con aportes registrados.</p> : (
                  <Table responsive size="sm" className="mb-4">
                    <thead><tr><th>Deportista</th><th>Donaciones</th><th>Ofertas</th><th>Total</th></tr></thead>
                    <tbody>{persona.deportistas_apoyados.map(apoyo => (
                      <tr key={apoyo.id}><td>{apoyo.nombre}</td><td>{bs(apoyo.donaciones)}</td>
                        <td>{bs(apoyo.ofertas_completadas)}</td><td>{bs(apoyo.total_aportado)}</td></tr>
                    ))}</tbody>
                  </Table>
                )}

                <h4>Historial de donaciones</h4>
                {persona.donaciones.length === 0 ? <p className="text-secondary">No hay donaciones registradas.</p> : (
                  <Table responsive size="sm" className="mb-4">
                    <thead><tr><th>Fecha</th><th>Deportista</th><th>Tipo</th><th>Monto</th></tr></thead>
                    <tbody>{persona.donaciones.map(d => (
                      <tr key={d.id}><td>{fechaLocal(d.fecha)}</td><td>{d.deportista}</td>
                        <td>{d.tipo_apoyo || 'Donación'}</td><td>{bs(d.monto)}</td></tr>
                    ))}</tbody>
                  </Table>
                )}

                <h4>Historial de ofertas de patrocinio</h4>
                {persona.ofertas.length === 0 ? <p className="text-secondary mb-0">No hay ofertas registradas.</p> : (
                  <Table responsive size="sm" className="mb-0">
                    <thead><tr><th>Fecha</th><th>Deportista</th><th>Estado</th><th>Monto</th></tr></thead>
                    <tbody>{persona.ofertas.map(o => (
                      <tr key={o.id}><td>{fechaLocal(o.fecha_completada || o.fecha)}</td>
                        <td>{o.deportista}</td><td>{o.estado}</td><td>{bs(o.monto)}</td></tr>
                    ))}</tbody>
                  </Table>
                )}
              </>
            )}
          </>
        )}
      </Modal.Body>
    </Modal>
  )
}
