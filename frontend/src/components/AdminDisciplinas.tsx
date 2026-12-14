import { useEffect, useState, type FormEvent } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { api } from '../services/api'

interface Disc { id: number; nombre: string; tipo: string | null; activa: boolean; deportistas: number }

export default function AdminDisciplinas() {
  const [lista, setLista] = useState<Disc[]>([])
  const [cargando, setCargando] = useState(true)
  const [msg, setMsg] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null)
  const [nombre, setNombre] = useState('')
  const [tipo, setTipo] = useState('Individual')
  const [enviando, setEnviando] = useState(false)

  const cargar = () =>
    api<Disc[]>('/admin/disciplinas').then(setLista)
      .catch(e => setMsg({ tipo: 'danger', texto: e instanceof Error ? e.message : 'No se pudo cargar.' }))
      .finally(() => setCargando(false))

  useEffect(() => { cargar() }, [])

  async function crear(e: FormEvent) {
    e.preventDefault()
    setEnviando(true); setMsg(null)
    try {
      await api('/admin/disciplinas', { metodo: 'POST', cuerpo: { nombre, tipo } })
      setNombre('')
      setMsg({ tipo: 'success', texto: 'Disciplina creada.' })
      await cargar()
    } catch (err) { setMsg({ tipo: 'danger', texto: err instanceof Error ? err.message : 'Ocurrió un error.' }) }
    finally { setEnviando(false) }
  }

  async function alternar(d: Disc) {
    try {
      await api(`/admin/disciplinas/${d.id}`, { metodo: 'PATCH', cuerpo: { activa: !d.activa } })
      setLista(l => l.map(x => x.id === d.id ? { ...x, activa: !d.activa } : x))
    } catch (err) { setMsg({ tipo: 'danger', texto: err instanceof Error ? err.message : 'Ocurrió un error.' }) }
  }

  return (
    <div className="row g-4">
      <div className="col-lg-7">
        <div className="panel">
          <h3>Disciplinas</h3>
          {msg && <Alert variant={msg.tipo} dismissible onClose={() => setMsg(null)}>{msg.texto}</Alert>}
          {cargando ? <p className="text-secondary mb-0">Cargando...</p> : (
            <div className="tabla-scroll">
              <table className="tabla-admin">
                <thead><tr><th>Nombre</th><th>Tipo</th><th>Deportistas</th><th>Visible</th></tr></thead>
                <tbody>
                  {lista.map(d => (
                    <tr key={d.id}>
                      <td><b>{d.nombre}</b></td>
                      <td>{d.tipo ?? '-'}</td>
                      <td>{d.deportistas}</td>
                      <td><Form.Check type="switch" id={'disc-' + d.id} checked={d.activa}
                        onChange={() => alternar(d)} aria-label={'Mostrar ' + d.nombre} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      <div className="col-lg-5">
        <div className="panel">
          <h3>Nueva disciplina</h3>
          <Form onSubmit={crear}>
            <Form.Group className="mb-3"><Form.Label>Nombre</Form.Label>
              <Form.Control required maxLength={100} value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Ej. Natación" /></Form.Group>
            <Form.Group className="mb-3"><Form.Label>Tipo</Form.Label>
              <Form.Select value={tipo} onChange={e => setTipo(e.target.value)}>
                <option>Individual</option><option>Equipo</option><option>Combate</option></Form.Select></Form.Group>
            <Button type="submit" className="w-100" disabled={enviando}>{enviando ? 'Creando...' : 'Crear disciplina'}</Button>
          </Form>
        </div>
      </div>
    </div>
  )
}
