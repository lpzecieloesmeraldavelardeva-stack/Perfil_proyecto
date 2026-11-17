import { useEffect, useState, type FormEvent } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { api } from '../services/api'

interface Logro { id: number; competencia: string; medalla: string | null; anio: number | null }

const MEDALLAS = ['Oro', 'Plata', 'Bronce', 'Participación']
const claseMedalla = (m: string | null) =>
  m === 'Oro' ? 'oro' : m === 'Plata' ? 'plata' : m === 'Bronce' ? 'bronce' : 'otra'

export default function Logros() {
  const [logros, setLogros] = useState<Logro[]>([])
  const [cargando, setCargando] = useState(true)
  const [f, setF] = useState({ competencia: '', medalla: 'Oro', anio: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cargar = () =>
    api<Logro[]>('/logros').then(setLogros).catch(() => setError('No se pudieron cargar tus logros.')).finally(() => setCargando(false))

  useEffect(() => { cargar() }, [])

  const cambiar = (campo: string) => (e: { target: { value: string } }) => setF({ ...f, [campo]: e.target.value })

  async function agregar(e: FormEvent) {
    e.preventDefault()
    setError(''); setEnviando(true)
    try {
      await api('/logros', {
        metodo: 'POST',
        cuerpo: { competencia: f.competencia, medalla: f.medalla || null, anio: f.anio ? Number(f.anio) : null },
      })
      setF({ competencia: '', medalla: 'Oro', anio: '' })
      await cargar()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.')
    } finally { setEnviando(false) }
  }

  async function borrar(id: number) {
    if (!window.confirm('¿Eliminar este logro?')) return
    try {
      await api(`/logros/${id}`, { metodo: 'DELETE' })
      setLogros(l => l.filter(x => x.id !== id))
    } catch {
      setError('No se pudo eliminar el logro.')
    }
  }

  return (
    <div className="row g-4">
      <div className="col-lg-7">
        <div className="panel">
          <h3>Mis logros</h3>
          {error && <Alert variant="danger">{error}</Alert>}
          {cargando ? <p className="text-secondary mb-0">Cargando...</p>
            : logros.length === 0 ? (
              <p className="text-secondary mb-0">Aún no tienes logros. Agrega el primero con el formulario.</p>
            ) : (
              <ul className="logros-lista">
                {logros.map(l => (
                  <li key={l.id}>
                    <span className={'medalla ' + claseMedalla(l.medalla)}><i className="bi bi-award-fill" /></span>
                    <div className="flex-grow-1">
                      <b>{l.competencia}</b>
                      <small>{[l.medalla, l.anio].filter(Boolean).join(' · ')}</small>
                    </div>
                    <button type="button" className="btn-borrar" onClick={() => borrar(l.id)} aria-label="Eliminar logro">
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
          <h3>Agregar logro</h3>
          <Form onSubmit={agregar}>
            <Form.Group className="mb-3">
              <Form.Label>Competencia</Form.Label>
              <Form.Control required maxLength={200} placeholder="Ej. Campeonato Nacional Sub-17"
                value={f.competencia} onChange={cambiar('competencia')} />
            </Form.Group>
            <div className="fila-2 mb-3">
              <Form.Group>
                <Form.Label>Resultado</Form.Label>
                <Form.Select value={f.medalla} onChange={cambiar('medalla')}>
                  {MEDALLAS.map(m => <option key={m}>{m}</option>)}
                </Form.Select>
              </Form.Group>
              <Form.Group>
                <Form.Label>Año</Form.Label>
                <Form.Control type="number" min={1950} max={new Date().getFullYear() + 1} placeholder="2026"
                  value={f.anio} onChange={cambiar('anio')} />
              </Form.Group>
            </div>
            <Button type="submit" className="w-100" disabled={enviando}>
              {enviando ? 'Agregando...' : 'Agregar logro'}
            </Button>
          </Form>
        </div>
      </div>
    </div>
  )
}