import { useEffect, useState, type FormEvent } from 'react'
import { Alert, Button, ButtonGroup, Form, Modal } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import type { Disciplina } from '../types/usuarios'

const DEPARTAMENTOS = ['La Paz', 'Cochabamba', 'Santa Cruz', 'Oruro', 'Potosí', 'Chuquisaca', 'Tarija', 'Beni', 'Pando']
const CATEGORIAS = ['Infantil', 'Juvenil', 'Adulto', 'Máster']

export default function RegisterModal() {
  const { modal, rolInicial, cerrar, abrir, registrar } = useAuth()
  const navigate = useNavigate()
  const [rol, setRol] = useState<'deportista' | 'patrocinador'>('deportista')
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([])
  const [f, setF] = useState({ nombre: '', correo: '', contrasena: '', disciplina_id: '', departamento: 'La Paz', categoria: 'Juvenil', empresa: '', actividad: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => { api<Disciplina[]>('/disciplinas').then(setDisciplinas).catch(() => {}) }, [])
  useEffect(() => { if (modal === 'registro') setRol(rolInicial) }, [modal, rolInicial])

  const cambiar = (campo: string) => (e: { target: { value: string } }) => setF({ ...f, [campo]: e.target.value })

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(''); setEnviando(true)
    try {
      const base = { nombre: f.nombre, correo: f.correo, contrasena: f.contrasena, rol }
      await registrar(rol === 'deportista'
        ? { ...base, disciplina_id: Number(f.disciplina_id), departamento: f.departamento, categoria: f.categoria }
        : { ...base, empresa: f.empresa, actividad: f.actividad })
      cerrar(); navigate('/panel')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.')
    } finally { setEnviando(false) }
  }

  return (
    <Modal show={modal === 'registro'} onHide={cerrar} centered>
      <Modal.Header closeButton><Modal.Title>Crea tu cuenta ✨</Modal.Title></Modal.Header>
      <Form onSubmit={enviar}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <ButtonGroup className="w-100 mb-3">
            <Button variant={rol === 'deportista' ? 'primary' : 'outline-primary'} onClick={() => setRol('deportista')}>🏃 Deportista</Button>
            <Button variant={rol === 'patrocinador' ? 'primary' : 'outline-primary'} onClick={() => setRol('patrocinador')}>🤝 Patrocinador</Button>
          </ButtonGroup>
          <Form.Group className="mb-3"><Form.Label>Nombre completo</Form.Label>
            <Form.Control required value={f.nombre} onChange={cambiar('nombre')} /></Form.Group>
          <Form.Group className="mb-3"><Form.Label>Correo</Form.Label>
            <Form.Control type="email" required value={f.correo} onChange={cambiar('correo')} /></Form.Group>
          <Form.Group className="mb-3"><Form.Label>Contraseña (mínimo 6)</Form.Label>
            <Form.Control type="password" minLength={6} required value={f.contrasena} onChange={cambiar('contrasena')} /></Form.Group>

          {rol === 'deportista' ? (
            <>
              <Form.Group className="mb-3"><Form.Label>Disciplina</Form.Label>
                <Form.Select required value={f.disciplina_id} onChange={cambiar('disciplina_id')}>
                  <option value="">Elige una...</option>
                  {disciplinas.map(d => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                </Form.Select></Form.Group>
              <Form.Group className="mb-3"><Form.Label>Departamento</Form.Label>
                <Form.Select value={f.departamento} onChange={cambiar('departamento')}>
                  {DEPARTAMENTOS.map(d => <option key={d}>{d}</option>)}</Form.Select></Form.Group>
              <Form.Group><Form.Label>Categoría</Form.Label>
                <Form.Select value={f.categoria} onChange={cambiar('categoria')}>
                  {CATEGORIAS.map(c => <option key={c}>{c}</option>)}</Form.Select></Form.Group>
            </>
          ) : (
            <>
              <Form.Group className="mb-3"><Form.Label>Empresa</Form.Label>
                <Form.Control required value={f.empresa} onChange={cambiar('empresa')} /></Form.Group>
              <Form.Group><Form.Label>Actividad de la empresa</Form.Label>
                <Form.Control value={f.actividad} onChange={cambiar('actividad')} /></Form.Group>
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="flex-column">
          <Button type="submit" className="w-100" disabled={enviando}>{enviando ? 'Creando...' : 'Crear cuenta'}</Button>
          <small>¿Ya tienes cuenta? <a href="#" onClick={e => { e.preventDefault(); abrir('login') }}>Ingresa aquí</a></small>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
