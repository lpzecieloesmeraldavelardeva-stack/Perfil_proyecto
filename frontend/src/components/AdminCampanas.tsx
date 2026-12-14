import { useEffect, useState, type FormEvent } from 'react'
import { Alert, Badge, Button, Form, Modal, Table } from 'react-bootstrap'
import { api } from '../services/api'

type Estado = 'planificada' | 'activa' | 'finalizada' | 'pausada'
interface Campana {
  id: number
  nombre: string
  objetivo: string
  descripcion: string
  fecha: string
  estado: Estado
  resultados: string | null
}
interface Formulario {
  nombre: string
  objetivo: string
  descripcion: string
  fecha: string
  estado: Estado
  resultados: string
}
const VACIO: Formulario = {
  nombre: '', objetivo: '', descripcion: '', fecha: '', estado: 'planificada', resultados: '',
}
const ESTADOS: Estado[] = ['planificada', 'activa', 'finalizada', 'pausada']
const FECHA = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeZone: 'UTC' })

export default function AdminCampanas() {
  const [lista, setLista] = useState<Campana[]>([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [filtro, setFiltro] = useState('')
  const [nuevo, setNuevo] = useState<Formulario>(VACIO)
  const [edicion, setEdicion] = useState<Campana | null>(null)
  const [borrador, setBorrador] = useState<Formulario>(VACIO)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  async function cargar() {
    try {
      setLista(await api<Campana[]>('/admin/campanas'))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las campañas.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { void cargar() }, [])

  async function crear(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    setMensaje('')
    try {
      await api('/admin/campanas', { metodo: 'POST', cuerpo: { ...nuevo, resultados: nuevo.resultados || null } })
      setNuevo(VACIO)
      setMensaje('Campaña creada.')
      await cargar()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la campaña.')
    } finally {
      setGuardando(false)
    }
  }

  function editar(campana: Campana) {
    setEdicion(campana)
    setBorrador({
      nombre: campana.nombre,
      objetivo: campana.objetivo,
      descripcion: campana.descripcion,
      fecha: campana.fecha.slice(0, 10),
      estado: campana.estado,
      resultados: campana.resultados ?? '',
    })
  }

  async function guardarEdicion(e: FormEvent) {
    e.preventDefault()
    if (!edicion) return
    setGuardando(true)
    setError('')
    try {
      await api(`/admin/campanas/${edicion.id}`, {
        metodo: 'PATCH',
        cuerpo: { ...borrador, resultados: borrador.resultados || null },
      })
      setEdicion(null)
      setMensaje('Campaña actualizada.')
      await cargar()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la campaña.')
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(campana: Campana) {
    if (!window.confirm(`¿Eliminar la campaña "${campana.nombre}"?`)) return
    try {
      await api(`/admin/campanas/${campana.id}`, { metodo: 'DELETE' })
      setLista(actual => actual.filter(item => item.id !== campana.id))
      setMensaje('Campaña eliminada.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la campaña.')
    }
  }

  const visibles = lista.filter(c => !filtro || c.estado === filtro)
  const cambiarNuevo = (campo: keyof Formulario) => (valor: string) =>
    setNuevo(actual => ({ ...actual, [campo]: valor }))
  const cambiarBorrador = (campo: keyof Formulario) => (valor: string) =>
    setBorrador(actual => ({ ...actual, [campo]: valor }))

  return (
    <>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {mensaje && <Alert variant="success" dismissible onClose={() => setMensaje('')}>{mensaje}</Alert>}

      <div className="panel mb-4">
        <h3>Estrategia de difusión</h3>
        <div className="row g-3">
          <div className="col-md-6 col-xl-3"><div className="border rounded-3 p-3 h-100">
            <b>Atraer patrocinadores</b><p className="small text-secondary mb-0">Presentar perfiles, metas y necesidades verificables a empresas y organizaciones.</p>
          </div></div>
          <div className="col-md-6 col-xl-3"><div className="border rounded-3 p-3 h-100">
            <b>Impulsar donaciones</b><p className="small text-secondary mb-0">Difundir solicitudes activas, explicar el destino del apoyo y compartir el avance registrado.</p>
          </div></div>
          <div className="col-md-6 col-xl-3"><div className="border rounded-3 p-3 h-100">
            <b>Promover atletas</b><p className="small text-secondary mb-0">Publicar historias, competencias y resultados ingresados en sus perfiles deportivos.</p>
          </div></div>
          <div className="col-md-6 col-xl-3"><div className="border rounded-3 p-3 h-100">
            <b>Medir sin inventar</b><p className="small text-secondary mb-0">Registrar resultados y aprendizajes de cada campaña; la plataforma no mide visitas o alcance.</p>
          </div></div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="panel">
            <h3>Nueva campaña</h3>
            <Form onSubmit={crear}>
              <Form.Group className="mb-3"><Form.Label>Nombre</Form.Label>
                <Form.Control required maxLength={150} value={nuevo.nombre} onChange={e => cambiarNuevo('nombre')(e.target.value)} />
              </Form.Group>
              <Form.Group className="mb-3"><Form.Label>Objetivo</Form.Label>
                <Form.Control required maxLength={200} value={nuevo.objetivo} onChange={e => cambiarNuevo('objetivo')(e.target.value)} />
              </Form.Group>
              <Form.Group className="mb-3"><Form.Label>Descripción</Form.Label>
                <Form.Control as="textarea" required maxLength={5000} rows={3} value={nuevo.descripcion}
                  onChange={e => cambiarNuevo('descripcion')(e.target.value)} />
              </Form.Group>
              <div className="fila-2 mb-3">
                <Form.Group><Form.Label>Fecha</Form.Label>
                  <Form.Control type="date" required value={nuevo.fecha} onChange={e => cambiarNuevo('fecha')(e.target.value)} />
                </Form.Group>
                <Form.Group><Form.Label>Estado</Form.Label>
                  <Form.Select value={nuevo.estado} onChange={e => cambiarNuevo('estado')(e.target.value)}>
                    {ESTADOS.map(estado => <option key={estado} value={estado}>{estado}</option>)}
                  </Form.Select>
                </Form.Group>
              </div>
              <Form.Group className="mb-3"><Form.Label>Resultados observados (opcional)</Form.Label>
                <Form.Control as="textarea" rows={3} maxLength={5000} value={nuevo.resultados}
                  onChange={e => cambiarNuevo('resultados')(e.target.value)}
                  placeholder="Registrar resultados comprobables; no ingresar estimaciones como cifras reales." />
              </Form.Group>
              <Button type="submit" className="w-100" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Crear campaña'}
              </Button>
            </Form>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="panel">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h3 className="mb-0">Campañas registradas</h3>
              <Form.Select aria-label="Filtrar por estado" style={{ maxWidth: 200 }} value={filtro} onChange={e => setFiltro(e.target.value)}>
                <option value="">Todos los estados</option>
                {ESTADOS.map(estado => <option key={estado} value={estado}>{estado}</option>)}
              </Form.Select>
            </div>
            {cargando ? <p className="text-secondary">Cargando campañas...</p> : visibles.length === 0 ? (
              <p className="text-secondary mb-0">No hay campañas para este filtro.</p>
            ) : (
              <div className="tabla-scroll">
                <Table responsive hover className="mb-0 align-middle">
                  <thead><tr><th>Campaña</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr></thead>
                  <tbody>{visibles.map(c => (
                    <tr key={c.id}>
                      <td><b>{c.nombre}</b><small className="d-block text-secondary">{c.objetivo}</small>
                        <small className="d-block text-secondary">{c.descripcion}</small>
                        {c.resultados && <small className="d-block mt-1"><b>Resultado:</b> {c.resultados}</small>}
                      </td>
                      <td>{FECHA.format(new Date(`${c.fecha.slice(0, 10)}T12:00:00Z`))}</td>
                      <td><Badge bg={c.estado === 'activa' ? 'success' : c.estado === 'finalizada' ? 'primary' : 'secondary'}>{c.estado}</Badge></td>
                      <td><div className="d-flex gap-2">
                        <Button size="sm" variant="outline-primary" onClick={() => editar(c)} aria-label={`Editar ${c.nombre}`}>
                          <i className="bi bi-pencil" />
                        </Button>
                        <Button size="sm" variant="outline-danger" onClick={() => void eliminar(c)} aria-label={`Eliminar ${c.nombre}`}>
                          <i className="bi bi-trash" />
                        </Button>
                      </div></td>
                    </tr>
                  ))}</tbody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal show={edicion !== null} onHide={() => !guardando && setEdicion(null)} centered>
        <Form onSubmit={guardarEdicion}>
          <Modal.Header closeButton><Modal.Title>Editar campaña</Modal.Title></Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3"><Form.Label>Nombre</Form.Label>
              <Form.Control required maxLength={150} value={borrador.nombre} onChange={e => cambiarBorrador('nombre')(e.target.value)} />
            </Form.Group>
            <Form.Group className="mb-3"><Form.Label>Objetivo</Form.Label>
              <Form.Control required maxLength={200} value={borrador.objetivo} onChange={e => cambiarBorrador('objetivo')(e.target.value)} />
            </Form.Group>
            <Form.Group className="mb-3"><Form.Label>Descripción</Form.Label>
              <Form.Control as="textarea" required maxLength={5000} rows={3} value={borrador.descripcion}
                onChange={e => cambiarBorrador('descripcion')(e.target.value)} />
            </Form.Group>
            <div className="fila-2 mb-3">
              <Form.Group><Form.Label>Fecha</Form.Label>
                <Form.Control type="date" required value={borrador.fecha} onChange={e => cambiarBorrador('fecha')(e.target.value)} />
              </Form.Group>
              <Form.Group><Form.Label>Estado</Form.Label>
                <Form.Select value={borrador.estado} onChange={e => cambiarBorrador('estado')(e.target.value)}>
                  {ESTADOS.map(estado => <option key={estado} value={estado}>{estado}</option>)}
                </Form.Select>
              </Form.Group>
            </div>
            <Form.Group><Form.Label>Resultados observados</Form.Label>
              <Form.Control as="textarea" rows={3} maxLength={5000} value={borrador.resultados}
                onChange={e => cambiarBorrador('resultados')(e.target.value)} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setEdicion(null)} disabled={guardando}>Cancelar</Button>
            <Button type="submit" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar cambios'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}
