import { useState, type FormEvent } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { foto } from '../services/Fotos'

const FONDO = 'linear-gradient(160deg, #4338ca, #1e1b4b)'

export default function AuthModal() {
  const { modal, cerrar, abrir, entrar } = useAuth()
  const navigate = useNavigate()
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [ver, setVer] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const atletas = foto('atletas')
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
    <Modal show={modal === 'login'} onHide={cerrar} centered dialogClassName="auth-dialog">
      <Modal.Body className="p-0">
        <div className="auth-split">
          <div className="auth-lado">
  <span className="etiqueta-vidrio align-self-start">
    <i className="bi bi-trophy-fill" />Apoyo Deportivo
  </span>
  {atletas && <img src={atletas} alt="" className="auth-arte" />}
  <div>
    <h2>Que ningún talento se quede sin apoyo</h2>
    <p className="mb-0">Conecta con patrocinadores y lleva tu carrera deportiva al siguiente nivel.</p>
  </div>
</div>

          <div className="auth-form">
            <button type="button" className="auth-cerrar" onClick={cerrar} aria-label="Cerrar">
              <i className="bi bi-x-lg" />
            </button>

            <h3 className="fw-bold mb-1">Bienvenido de vuelta </h3>
            <p className="text-secondary mb-4">Ingresa a tu cuenta para continuar.</p>

            <Form onSubmit={enviar}>
              {error && <Alert variant="danger">{error}</Alert>}

              <Form.Group className="mb-3">
                <Form.Label>Correo</Form.Label>
                <div className="campo-icono">
                  <i className="bi bi-envelope" />
                  <Form.Control type="email" required placeholder="tucorreo@ejemplo.com"
                    value={correo} onChange={e => setCorreo(e.target.value)} />
                </div>
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Label>Contraseña</Form.Label>
                <div className="campo-icono">
                  <i className="bi bi-lock" />
                  <Form.Control type={ver ? 'text' : 'password'} required placeholder="••••••••"
                    value={clave} onChange={e => setClave(e.target.value)} />
                  <button type="button" className="ojo" onClick={() => setVer(v => !v)}
                    aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                    <i className={'bi ' + (ver ? 'bi-eye-slash' : 'bi-eye')} />
                  </button>
                </div>
              </Form.Group>

              <Button type="submit" className="w-100 btn-lg" disabled={enviando}>
                {enviando ? 'Ingresando...' : 'Ingresar'}
              </Button>
            </Form>

            <p className="text-center mt-4 mb-0 small">
              ¿No tienes cuenta?{' '}
              <a href="#" className="fw-semibold" onClick={e => { e.preventDefault(); abrir('registro') }}>Regístrate</a>
            </p>
          </div>
        </div>
      </Modal.Body>
    </Modal>
  )
}
void FONDO
