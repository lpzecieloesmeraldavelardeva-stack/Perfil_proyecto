import { useEffect, useState, type FormEvent } from 'react'
import { Alert, Button, Form, Table } from 'react-bootstrap'
import { api } from '../services/api'
import { bs } from '../utils/formato'
import { useAuth } from '../hooks/useAuth'
import Avatar from './Avatar'

interface Perfil {
  usuario: { id: number; nombre: string; correo: string; foto: string | null }
  empresa: string
  actividad: string | null
  resumen: {
    total_donado: number
    total_ofertas_completadas: number
    total_aportado: number
    cantidad_donaciones: number
    deportistas_apoyados: number
  }
  historial: {
    id: string
    tipo: string
    monto: number
    fecha: string | null
    estado: string
    deportista: string
    detalle: string | null
  }[]
  deportistas: {
    id: number
    nombre: string
    donaciones: number
    ofertas: number
    total_aportado: number
  }[]
}

function fechaLocal(fecha: string | null) {
  return fecha ? new Date(fecha.replace(' ', 'T')).toLocaleDateString('es-BO') : 'Fecha no registrada'
}

export default function MiPerfilPatrocinador() {
  const { actualizarDatos } = useAuth()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [borrador, setBorrador] = useState({ nombre: '', correo: '', empresa: '', actividad: '' })
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  async function cargar() {
    try {
      const resultado = await api<Perfil>('/perfil/patrocinador')
      setPerfil(resultado)
      setBorrador({
        nombre: resultado.usuario.nombre,
        correo: resultado.usuario.correo,
        empresa: resultado.empresa,
        actividad: resultado.actividad ?? '',
      })
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el perfil.')
    }
  }

  useEffect(() => { void cargar() }, [])

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    setMensaje('')
    try {
      await api('/perfil/patrocinador', { metodo: 'PUT', cuerpo: borrador })
      actualizarDatos({ nombre: borrador.nombre.trim(), correo: borrador.correo.trim().toLowerCase() })
      await cargar()
      setEditando(false)
      setMensaje('Perfil actualizado.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el perfil.')
    } finally {
      setGuardando(false)
    }
  }

  if (!perfil && !error) return <p className="text-secondary">Cargando perfil...</p>

  return (
    <>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {mensaje && <Alert variant="success" dismissible onClose={() => setMensaje('')}>{mensaje}</Alert>}
      {perfil && (
        <>
          <div className="panel mb-4">
            <div className="d-flex flex-wrap gap-3 align-items-center justify-content-between">
              <div className="d-flex gap-3 align-items-center">
                <Avatar nombre={perfil.usuario.nombre} foto={perfil.usuario.foto} tamano={72} />
                <div>
                  <h3 className="mb-1">{perfil.usuario.nombre}</h3>
                  <div className="text-secondary">{perfil.empresa} · Patrocinador</div>
                  <small className="text-secondary">{perfil.usuario.correo}</small>
                </div>
              </div>
              {!editando && <Button variant="outline-primary" onClick={() => { setError(''); setEditando(true) }}>
                <i className="bi bi-pencil me-1" />Editar datos
              </Button>}
            </div>
            {editando && (
              <Form onSubmit={guardar} className="mt-4">
                <div className="row g-3">
                  <Form.Group className="col-md-6">
                    <Form.Label>Nombre completo</Form.Label>
                    <Form.Control required maxLength={150} value={borrador.nombre}
                      onChange={e => setBorrador({ ...borrador, nombre: e.target.value })} />
                  </Form.Group>
                  <Form.Group className="col-md-6">
                    <Form.Label>Correo de la cuenta</Form.Label>
                    <Form.Control type="email" required maxLength={150} value={borrador.correo}
                      onChange={e => setBorrador({ ...borrador, correo: e.target.value })} />
                  </Form.Group>
                  <Form.Group className="col-md-6">
                    <Form.Label>Empresa u organización</Form.Label>
                    <Form.Control required maxLength={150} value={borrador.empresa}
                      onChange={e => setBorrador({ ...borrador, empresa: e.target.value })} />
                  </Form.Group>
                  <Form.Group className="col-md-6">
                    <Form.Label>Actividad o forma de apoyo</Form.Label>
                    <Form.Control maxLength={150} value={borrador.actividad}
                      onChange={e => setBorrador({ ...borrador, actividad: e.target.value })} />
                  </Form.Group>
                </div>
                <div className="d-flex gap-2 justify-content-end mt-3">
                  <Button variant="light" disabled={guardando} onClick={() => setEditando(false)}>Cancelar</Button>
                  <Button type="submit" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar cambios'}</Button>
                </div>
              </Form>
            )}
          </div>

          <div className="kpi-grid mb-4">
            <div className="kpi"><i className="bi bi-cash-coin" /><small>Donaciones registradas</small><b>{bs(perfil.resumen.total_donado)}</b></div>
            <div className="kpi"><i className="bi bi-hand-thumbs-up" /><small>Ofertas completadas</small><b>{bs(perfil.resumen.total_ofertas_completadas)}</b></div>
            <div className="kpi"><i className="bi bi-wallet2" /><small>Total aportado registrado</small><b>{bs(perfil.resumen.total_aportado)}</b></div>
            <div className="kpi"><i className="bi bi-person-arms-up" /><small>Deportistas apoyados</small><b>{perfil.resumen.deportistas_apoyados}</b></div>
          </div>

          <div className="panel mb-4">
            <h3>Deportistas apoyados</h3>
            {perfil.deportistas.length === 0 ? (
              <p className="text-secondary mb-0">Todavía no hay aportes registrados a deportistas.</p>
            ) : (
              <div className="tabla-scroll">
                <Table responsive hover className="mb-0 align-middle">
                  <thead><tr><th>Deportista</th><th>Donaciones</th><th>Ofertas completadas</th><th>Total</th></tr></thead>
                  <tbody>{perfil.deportistas.map(d => (
                    <tr key={d.id}>
                      <td>{d.nombre}</td><td>{bs(d.donaciones)}</td><td>{bs(d.ofertas)}</td><td><b>{bs(d.total_aportado)}</b></td>
                    </tr>
                  ))}</tbody>
                </Table>
              </div>
            )}
          </div>

          <div className="panel">
            <h3>Historial de aportaciones</h3>
            <p className="small text-secondary">
              Las donaciones reflejan registros de la plataforma, cuyo flujo de pago actual es simulado.
            </p>
            {perfil.historial.length === 0 ? (
              <p className="text-secondary mb-0">Aún no hay aportaciones registradas.</p>
            ) : (
              <div className="tabla-scroll">
                <Table responsive hover className="mb-0 align-middle">
                  <thead><tr><th>Fecha</th><th>Tipo</th><th>Deportista</th><th>Detalle</th><th>Estado</th><th>Monto</th></tr></thead>
                  <tbody>{perfil.historial.map(item => (
                    <tr key={item.id}>
                      <td>{fechaLocal(item.fecha)}</td><td>{item.tipo}</td><td>{item.deportista}</td>
                      <td>{item.detalle || '—'}</td><td>{item.estado}</td><td><b>{bs(item.monto)}</b></td>
                    </tr>
                  ))}</tbody>
                </Table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
