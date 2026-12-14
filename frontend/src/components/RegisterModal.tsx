import { useEffect, useState, type FormEvent } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { foto } from '../services/Fotos'
import { useAuth } from '../hooks/useAuth'
import type { Disciplina } from '../types/usuarios'

const DEPARTAMENTOS = ['La Paz', 'Cochabamba', 'Santa Cruz', 'Oruro', 'Potosí', 'Chuquisaca', 'Tarija', 'Beni', 'Pando']
const CATEGORIAS = ['Infantil', 'Juvenil', 'Adulto']
const FORMAS_AYUDA = ['Donaciones económicas', 'Donación de equipamiento', 'Difundir y publicar solicitudes', 'Otra forma de apoyo']

export default function RegisterModal() {
  const { modal, rolInicial, cerrar, abrir, registrar } = useAuth()
  const navigate = useNavigate()
  const [rol, setRol] = useState<'deportista' | 'patrocinador'>('deportista')
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([])
  const [f, setF] = useState({ nombre: '', correo: '', contrasena: '', disciplina_id: '', departamento: 'La Paz', categoria: 'Juvenil', actividad: '' })
  const [ver, setVer] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const atletas = foto('atletas')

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
        : { ...base, actividad: f.actividad })
      cerrar(); navigate('/panel')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.')
    } finally { setEnviando(false) }
  }

  return (
    <Modal show={modal === 'registro'} onHide={cerrar} centered dialogClassName="auth-dialog">
      <Modal.Body className="p-0">
        <div className="auth-split">
          <div className="auth-lado">
            <span className="etiqueta-vidrio align-self-start">
              <i className="bi bi-trophy-fill" />Apoyo Deportivo
            </span>
            {atletas && <img src={atletas} alt="" className="auth-arte" />}
            <div>
              <h2>Únete a la comunidad deportiva</h2>
              <p className="mb-0">Crea tu cuenta y conecta con quienes impulsan el talento boliviano.</p>
            </div>
          </div>

          <div className="auth-form">
            <button type="button" className="auth-cerrar" onClick={cerrar} aria-label="Cerrar">
              <i className="bi bi-x-lg" />
            </button>

            <h3>Crea tu cuenta</h3>
            <p className="text-secondary mb-3">Elige cómo quieres participar.</p>

            <div className="rol-tabs mb-3">
              <button type="button" className={rol === 'deportista' ? 'activo' : ''} onClick={() => setRol('deportista')}>
                <i className="bi bi-person-arms-up me-1" />Deportista
              </button>
              <button type="button" className={rol === 'patrocinador' ? 'activo' : ''} onClick={() => setRol('patrocinador')}>
                <i className="bi bi-heart me-1" />Patrocinador
              </button>
            </div>

            <Form onSubmit={enviar}>
              {error && <Alert variant="danger">{error}</Alert>}

              <Form.Group className="mb-3">
                <Form.Label>Nombre completo</Form.Label>
                <div className="campo-icono">
                  <i className="bi bi-person" />
                  <Form.Control required placeholder="Tu nombre" value={f.nombre} onChange={cambiar('nombre')} />
                </div>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Correo</Form.Label>
                <div className="campo-icono">
                  <i className="bi bi-envelope" />
                  <Form.Control type="email" required placeholder="tucorreo@ejemplo.com" value={f.correo} onChange={cambiar('correo')} />
                </div>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Contraseña (mínimo 6)</Form.Label>
                <div className="campo-icono">
                  <i className="bi bi-lock" />
                  <Form.Control type={ver ? 'text' : 'password'} minLength={6} required placeholder="••••••••"
                    value={f.contrasena} onChange={cambiar('contrasena')} />
                  <button type="button" className="ojo" onClick={() => setVer(v => !v)}
                    aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                    <i className={'bi ' + (ver ? 'bi-eye-slash' : 'bi-eye')} />
                  </button>
                </div>
              </Form.Group>

              {rol === 'deportista' ? (
                <>
                  <Form.Group className="mb-3">
                    <Form.Label>Disciplina</Form.Label>
                    <div className="campo-icono">
                      <i className="bi bi-trophy" />
                      <Form.Select required value={f.disciplina_id} onChange={cambiar('disciplina_id')}>
                        <option value="">Elige una...</option>
                        {disciplinas.map(d => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                      </Form.Select>
                    </div>
                  </Form.Group>

                  <div className="fila-2 mb-3">
                    <Form.Group>
                      <Form.Label>Departamento</Form.Label>
                      <div className="campo-icono">
                        <i className="bi bi-geo-alt" />
                        <Form.Select value={f.departamento} onChange={cambiar('departamento')}>
                          {DEPARTAMENTOS.map(d => <option key={d}>{d}</option>)}
                        </Form.Select>
                      </div>
                    </Form.Group>
                    <Form.Group>
                      <Form.Label>Categoría</Form.Label>
                      <div className="campo-icono">
                        <i className="bi bi-bar-chart" />
                        <Form.Select value={f.categoria} onChange={cambiar('categoria')}>
                          {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
                        </Form.Select>
                      </div>
                    </Form.Group>
                  </div>
                </>
              ) : (
                <>
                  <Form.Group className="mb-3">
                    <Form.Label>¿Cómo quieres ayudar?</Form.Label>
                    <div className="campo-icono">
                      <i className="bi bi-heart" />
                      <Form.Select required value={f.actividad} onChange={cambiar('actividad')}>
                        <option value="">Elige una...</option>
                        {FORMAS_AYUDA.map(a => <option key={a}>{a}</option>)}
                      </Form.Select>
                    </div>
                    <Form.Text className="text-secondary">
                      Podrás apoyar a los deportistas con donaciones o difundiendo sus publicaciones.
                    </Form.Text>
                  </Form.Group>
                </>
              )}

              <Button type="submit" className="w-100 btn-lg mt-2" disabled={enviando}>
                {enviando ? 'Creando...' : 'Crear cuenta'}
              </Button>
            </Form>

            <p className="text-center mt-3 mb-0 small">
              ¿Ya tienes cuenta?{' '}
              <a href="#" className="fw-semibold" onClick={e => { e.preventDefault(); abrir('login') }}>Ingresa aquí</a>
            </p>
          </div>
        </div>
      </Modal.Body>
    </Modal>
  )
}