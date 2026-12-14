import { useState, type FormEvent } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { api } from '../services/api'

export default function RestablecerContrasena() {
  const [parametros] = useSearchParams()
  const navigate = useNavigate()
  const { abrir } = useAuth()
  const correo = parametros.get('correo') ?? ''
  const token = parametros.get('token') ?? ''
  const [contrasena, setContrasena] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function restablecer(e: FormEvent) {
    e.preventDefault()
    setError('')
    setMensaje('')
    setEnviando(true)

    try {
      const resultado = await api<{ message: string }>('/reset-password', {
        metodo: 'POST',
        cuerpo: {
          correo,
          token,
          contrasena,
          contrasena_confirmation: confirmacion,
        },
      })
      setMensaje(resultado.message)
      setContrasena('')
      setConfirmacion('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo restablecer la contraseña.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">
          <section className="card border-0 shadow-sm p-4 p-md-5">
            <div className="text-center mb-4">
              <i className="bi bi-trophy-fill fs-2 text-warning" aria-hidden="true" />
              <h1 className="h3 fw-bold mt-2">Restablecer contraseña</h1>
              <p className="text-secondary mb-0">Apoyo Deportivo</p>
            </div>

            {error && <Alert variant="danger">{error}</Alert>}
            {mensaje && (
              <>
                <Alert variant="success">{mensaje}</Alert>
                <Button
                  onClick={() => { navigate('/'); abrir('login') }}
                  className="w-100"
                >
                  Iniciar sesión
                </Button>
              </>
            )}
            {!mensaje && (!correo || !token) && (
              <>
                <Alert variant="warning">
                  El enlace está incompleto. Solicita uno nuevo desde la pantalla de inicio de sesión.
                </Alert>
                <Button onClick={() => { navigate('/'); abrir('login') }} className="w-100">
                  Volver al inicio
                </Button>
              </>
            )}
            {!mensaje && correo && token && (
              <Form onSubmit={restablecer}>
                <Form.Group className="mb-3">
                  <Form.Label htmlFor="reset-email">Correo de la cuenta</Form.Label>
                  <Form.Control id="reset-email" type="email" value={correo} readOnly />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label htmlFor="new-password">Nueva contraseña</Form.Label>
                  <Form.Control
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={contrasena}
                    onChange={e => setContrasena(e.target.value)}
                  />
                </Form.Group>
                <Form.Group className="mb-4">
                  <Form.Label htmlFor="confirm-password">Confirmar contraseña</Form.Label>
                  <Form.Control
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={confirmacion}
                    onChange={e => setConfirmacion(e.target.value)}
                  />
                </Form.Group>
                <Button type="submit" className="w-100" disabled={enviando}>
                  {enviando ? 'Guardando...' : 'Guardar nueva contraseña'}
                </Button>
              </Form>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
