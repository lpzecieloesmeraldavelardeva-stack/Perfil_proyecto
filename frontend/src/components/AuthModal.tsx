import { useState, type FormEvent } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function AuthModal() {
  const { modal, cerrar, abrir, entrar } = useAuth()
  const navigate = useNavigate()
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(''); setEnviando(true)
    try {
      await entrar(correo, clave)
      cerrar(); setClave(''); navigate('/panel')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.')
    } finally { setEnviando(false) }
  }

  return (
    <Modal show={modal === 'login'} onHide={cerrar} centered>
      <Modal.Header closeButton><Modal.Title>Bienvenido de vuelta 👋</Modal.Title></Modal.Header>
      <Form onSubmit={enviar}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group className="mb-3"><Form.Label>Correo</Form.Label>
            <Form.Control type="email" required value={correo} onChange={e => setCorreo(e.target.value)} /></Form.Group>
          <Form.Group><Form.Label>Contraseña</Form.Label>
            <Form.Control type="password" required value={clave} onChange={e => setClave(e.target.value)} /></Form.Group>
        </Modal.Body>
        <Modal.Footer className="flex-column">
          <Button type="submit" className="w-100" disabled={enviando}>{enviando ? 'Ingresando...' : 'Ingresar'}</Button>
          <small>¿No tienes cuenta? <a href="#" onClick={e => { e.preventDefault(); abrir('registro') }}>Regístrate</a></small>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
