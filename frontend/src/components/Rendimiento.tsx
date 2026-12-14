import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Alert, Badge, Button, Form } from 'react-bootstrap'
import { api } from '../services/api'

interface Disciplina { id: number; nombre: string }
interface Registro {
  id: number
  disciplina_id: number
  disciplina: string
  competencia: string
  evento: string | null
  fecha_competencia: string
  partidos: number | null
  goles: number | null
  asistencias: number | null
  marca: string | null
  unidad: string | null
  puesto: number | null
}
interface Datos { disciplinas: Disciplina[]; registros: Registro[] }

const FECHA = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium' })
const esAtletismo = (nombre: string) => nombre.toLocaleLowerCase('es-BO') === 'atletismo'

export default function Rendimiento() {
  const [datos, setDatos] = useState<Datos>({ disciplinas: [], registros: [] })
  const [disciplinaId, setDisciplinaId] = useState('')
  const [competencia, setCompetencia] = useState('')
  const [evento, setEvento] = useState('')
  const [fecha, setFecha] = useState('')
  const [partidos, setPartidos] = useState('')
  const [goles, setGoles] = useState('')
  const [asistencias, setAsistencias] = useState('')
  const [marca, setMarca] = useState('')
  const [unidad, setUnidad] = useState('')
  const [puesto, setPuesto] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  async function cargar() {
    try {
      const resultado = await api<Datos>('/rendimiento')
      setDatos(resultado)
      setDisciplinaId(actual => actual || String(resultado.disciplinas[0]?.id ?? ''))
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los resultados.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { void cargar() }, [])

  const disciplinaSeleccionada = useMemo(
    () => datos.disciplinas.find(d => String(d.id) === disciplinaId),
    [datos.disciplinas, disciplinaId],
  )
  const atletismo = disciplinaSeleccionada ? esAtletismo(disciplinaSeleccionada.nombre) : false

  async function agregar(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    setMensaje('')
    try {
      await api('/rendimiento', {
        metodo: 'POST',
        cuerpo: {
          disciplina_id: Number(disciplinaId),
          competencia,
          evento: evento || null,
          fecha_competencia: fecha,
          puesto: puesto ? Number(puesto) : null,
          ...(atletismo
            ? { marca, unidad }
            : {
                partidos: Number(partidos),
                goles: goles ? Number(goles) : null,
                asistencias: asistencias ? Number(asistencias) : null,
              }),
        },
      })
      setCompetencia('')
      setEvento('')
      setFecha('')
      setPartidos('')
      setGoles('')
      setAsistencias('')
      setMarca('')
      setUnidad('')
      setPuesto('')
      setMensaje('Resultado deportivo guardado.')
      await cargar()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el resultado.')
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(id: number) {
    if (!window.confirm('¿Eliminar este registro deportivo?')) return
    try {
      await api(`/rendimiento/${id}`, { metodo: 'DELETE' })
      setDatos(actual => ({ ...actual, registros: actual.registros.filter(r => r.id !== id) }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el registro.')
    }
  }

  if (cargando) return <p className="text-secondary">Cargando resultados deportivos...</p>

  return (
    <div className="row g-4">
      <div className="col-lg-7">
        <div className="panel">
          <h3>Historial de competencias</h3>
          <p className="small text-secondary">
            Estos datos son declarados por el deportista y se muestran en los reportes administrativos.
          </p>
          {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
          {datos.registros.length === 0 ? (
            <p className="text-secondary mb-0">Todavía no hay resultados registrados.</p>
          ) : (
            <ul className="logros-lista">
              {datos.registros.map(registro => (
                <li key={registro.id}>
                  <span className="medalla otra"><i className="bi bi-activity" /></span>
                  <div className="flex-grow-1">
                    <div className="d-flex flex-wrap gap-2 align-items-center">
                      <b>{registro.competencia}</b>
                      <Badge bg="secondary">{registro.disciplina}</Badge>
                    </div>
                    <small>
                      {[registro.evento, FECHA.format(new Date(`${registro.fecha_competencia}T12:00:00`))]
                        .filter(Boolean).join(' · ')}
                    </small>
                    <small>
                      {esAtletismo(registro.disciplina)
                        ? `Marca: ${registro.marca} ${registro.unidad}${registro.puesto ? ` · Puesto ${registro.puesto}` : ''}`
                        : `${registro.partidos} partidos · ${registro.goles ?? 0} goles · ${registro.asistencias ?? 0} asistencias${registro.puesto ? ` · Puesto ${registro.puesto}` : ''}`}
                    </small>
                  </div>
                  <button type="button" className="btn-borrar" aria-label="Eliminar resultado"
                    onClick={() => void eliminar(registro.id)}>
                    <i className="bi bi-trash" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="col-lg-5">
        <div className="panel">
          <h3>Registrar resultado</h3>
          {mensaje && <Alert variant="success" dismissible onClose={() => setMensaje('')}>{mensaje}</Alert>}
          {datos.disciplinas.length === 0 ? (
            <p className="text-secondary mb-0">Tu perfil no tiene fútbol ni atletismo como disciplina.</p>
          ) : (
            <Form onSubmit={agregar}>
              <Form.Group className="mb-3">
                <Form.Label>Disciplina</Form.Label>
                <Form.Select required value={disciplinaId} onChange={e => setDisciplinaId(e.target.value)}>
                  {datos.disciplinas.map(d => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Competencia o torneo</Form.Label>
                <Form.Control required maxLength={200} value={competencia} onChange={e => setCompetencia(e.target.value)} />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>{atletismo ? 'Prueba' : 'Partido o evento (opcional)'}</Form.Label>
                <Form.Control maxLength={150} required={atletismo} value={evento} onChange={e => setEvento(e.target.value)}
                  placeholder={atletismo ? 'Ej. 100 metros planos' : 'Ej. Final departamental'} />
              </Form.Group>
              <div className="fila-2 mb-3">
                <Form.Group>
                  <Form.Label>Fecha</Form.Label>
                  <Form.Control type="date" required value={fecha} onChange={e => setFecha(e.target.value)} />
                </Form.Group>
                <Form.Group>
                  <Form.Label>Puesto (opcional)</Form.Label>
                  <Form.Control type="number" min="1" max="65535" value={puesto} onChange={e => setPuesto(e.target.value)} />
                </Form.Group>
              </div>
              {atletismo ? (
                <div className="fila-2 mb-3">
                  <Form.Group>
                    <Form.Label>Marca / resultado</Form.Label>
                    <Form.Control required maxLength={50} value={marca} onChange={e => setMarca(e.target.value)}
                      placeholder='Ej. 10.42 o 2h 07m 44s' />
                  </Form.Group>
                  <Form.Group>
                    <Form.Label>Unidad</Form.Label>
                    <Form.Control required maxLength={20} value={unidad} onChange={e => setUnidad(e.target.value)}
                      placeholder="s, min, m, km" />
                  </Form.Group>
                </div>
              ) : (
                <div className="fila-2 mb-3">
                  <Form.Group>
                    <Form.Label>Partidos</Form.Label>
                    <Form.Control type="number" min="0" max="65535" required value={partidos}
                      onChange={e => setPartidos(e.target.value)} />
                  </Form.Group>
                  <Form.Group>
                    <Form.Label>Goles</Form.Label>
                    <Form.Control type="number" min="0" max="65535" value={goles} onChange={e => setGoles(e.target.value)} />
                  </Form.Group>
                  <Form.Group>
                    <Form.Label>Asistencias</Form.Label>
                    <Form.Control type="number" min="0" max="65535" value={asistencias}
                      onChange={e => setAsistencias(e.target.value)} />
                  </Form.Group>
                </div>
              )}
              <Button type="submit" className="w-100" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar resultado'}
              </Button>
            </Form>
          )}
        </div>
      </div>
    </div>
  )
}
