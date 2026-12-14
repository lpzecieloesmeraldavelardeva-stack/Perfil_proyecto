import { useEffect, useState, type FormEvent } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { api } from '../services/api'
import { foto } from '../services/Fotos'

const FONDO = 'linear-gradient(160deg, #1D4086, #15336B)'

type PasswordCredentialConstructor = new (data: {
  id: string
  password: string
  name: string
}) => Credential

export default function AuthModal() {
  const { modal, cerrar, abrir, entrar } = useAuth()
  const navigate = useNavigate()
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [recuperando, setRecuperando] = useState(false)
  const [mensajeRecuperacion, setMensajeRecuperacion] = useState('')

  const atletas = foto('atletas')

  useEffect(() => {
    if (modal !== 'login') {
      setRecuperando(false)
      setMensajeRecuperacion('')
      setError('')
    }
  }, [modal])
  
  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError('')
    setEnviando(true)

    try {
      await entrar(correo, clave)

      try {
        const PasswordCredential = (
          window as Window & { PasswordCredential?: PasswordCredentialConstructor }
        ).PasswordCredential
        const credentialContainer = navigator.credentials

        if (PasswordCredential && credentialContainer && typeof credentialContainer.store === 'function') {
          void credentialContainer.store(new PasswordCredential({
            id: correo,
            password: clave,
            name: correo,
          })).catch(credentialError => {
            console.warn('No se pudieron guardar las credenciales en el navegador.', credentialError)
          })
        } else {
          console.info('Este navegador no permite guardar credenciales mediante Credential Management API.')
        }
      } catch (credentialError) {
        console.warn('No se pudieron guardar las credenciales en el navegador.', credentialError)
      }

      await new Promise<void>(resolve => window.setTimeout(resolve, 150))
      cerrar()
      setClave('')
      navigate('/panel')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.')
    } finally {
      setEnviando(false)
    }
  }

  async function solicitarRecuperacion(e: FormEvent) {
    e.preventDefault()
    setError('')
    setMensajeRecuperacion('')
    setEnviando(true)

    try {
      const resultado = await api<{ message: string }>('/forgot-password', {
        metodo: 'POST',
        cuerpo: { correo },
      })
      setMensajeRecuperacion(resultado.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar la solicitud.')
    } finally {
      setEnviando(false)
    }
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

            {recuperando ? (
              <>
                <h3 className="fw-bold mb-1">Recuperar contraseña</h3>
                <p className="text-secondary mb-4">
                  Escribe el correo de tu cuenta y te enviaremos un enlace para restablecerla.
                </p>

                {error && <Alert variant="danger">{error}</Alert>}
                {mensajeRecuperacion && <Alert variant="success">{mensajeRecuperacion}</Alert>}

                <form onSubmit={solicitarRecuperacion}>
                  <Form.Group className="mb-4">
                    <Form.Label htmlFor="recovery-email">Correo</Form.Label>
                    <div className="campo-icono">
                      <i className="bi bi-envelope" />
                      <Form.Control
                        type="email"
                        id="recovery-email"
                        autoComplete="email"
                        required
                        placeholder="tucorreo@ejemplo.com"
                        value={correo}
                        onChange={e => setCorreo(e.target.value)}
                      />
                    </div>
                  </Form.Group>
                  <Button type="submit" className="w-100 btn-lg" disabled={enviando}>
                    {enviando ? 'Enviando...' : 'Enviar enlace'}
                  </Button>
                </form>

                <p className="text-center mt-4 mb-0 small">
                  <button
                    type="button"
                    className="btn btn-link p-0 fw-semibold"
                    onClick={() => { setRecuperando(false); setError(''); setMensajeRecuperacion('') }}
                  >
                    Volver a iniciar sesión
                  </button>
                </p>
              </>
            ) : (
              <>
                <h3 className="fw-bold mb-1">Bienvenido de vuelta </h3>
                <p className="text-secondary mb-4">Ingresa a tu cuenta para continuar.</p>

                <form onSubmit={enviar}>
                  {error && <Alert variant="danger">{error}</Alert>}

                  <Form.Group className="mb-3">
                    <Form.Label htmlFor="email">Correo</Form.Label>
                    <div className="campo-icono">
                      <i className="bi bi-envelope" />
                      <Form.Control
                        type="email"
                        name="email"
                        id="email"
                        autoComplete="username"
                        required
                        placeholder="tucorreo@ejemplo.com"
                        value={correo}
                        onChange={e => setCorreo(e.target.value)}
                      />
                    </div>
                  </Form.Group>

                  <Form.Group className="mb-2">
                    <Form.Label htmlFor="password">Contraseña</Form.Label>
                    <div className="campo-icono">
                      <i className="bi bi-lock" />
                      <Form.Control
                        type="password"
                        name="password"
                        id="password"
                        autoComplete="current-password"
                        required
                        placeholder="••••••••"
                        value={clave}
                        onChange={e => setClave(e.target.value)}
                      />
                    </div>
                  </Form.Group>

                  <div className="text-end mb-3">
                    <button
                      type="button"
                      className="btn btn-link p-0 small"
                      onClick={() => { setRecuperando(true); setError('') }}
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>

                  <Button type="submit" className="w-100 btn-lg" disabled={enviando}>
                    {enviando ? 'Ingresando...' : 'Ingresar'}
                  </Button>
                </form>

                <p className="text-center mt-4 mb-0 small">
                  ¿No tienes cuenta?{' '}
                  <a href="#" className="fw-semibold" onClick={e => { e.preventDefault(); abrir('registro') }}>Regístrate</a>
                </p>
              </>
            )}
          </div>
        </div>
      </Modal.Body>
    </Modal>
  )
}
void FONDO