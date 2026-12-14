import { useEffect, useState } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import Avatar from './Avatar'

interface Fila { id: number; nombre: string; correo: string; rol: string; estado: string; foto: string | null; created_at: string }
interface Pagina { data: Fila[]; total: number; pagina: number; ultima: number }
type Mensaje = { tipo: 'success' | 'danger'; texto: string } | null

export default function AdminUsuarios() {
  const { usuario } = useAuth()
  const [q, setQ] = useState('')
  const [rol, setRol] = useState('')
  const [estado, setEstado] = useState('')
  const [pagina, setPagina] = useState(1)
  const [datos, setDatos] = useState<Pagina | null>(null)
  const [cargando, setCargando] = useState(true)
  const [msg, setMsg] = useState<Mensaje>(null)
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams({ page: String(pagina) })
      if (q.trim()) p.set('q', q.trim())
      if (rol) p.set('rol', rol)
      if (estado) p.set('estado', estado)
      setCargando(true)
      api<Pagina>(`/admin/usuarios?${p}`)
        .then(setDatos)
        .catch(e => setMsg({ tipo: 'danger', texto: e instanceof Error ? e.message : 'No se pudo cargar.' }))
        .finally(() => setCargando(false))
    }, 300)
    return () => clearTimeout(t)
  }, [q, rol, estado, pagina, recarga])

  const filtrar = (poner: (v: string) => void) => (e: { target: { value: string } }) => { poner(e.target.value); setPagina(1) }

  function verDetalles(id: number) {
    window.dispatchEvent(new CustomEvent('persona:detalle', { detail: id }))
  }

  async function cambiarEstado(f: Fila) {
    const bloquear = f.estado === 'activo'
    if (!window.confirm(`¿${bloquear ? 'Bloquear' : 'Reactivar'} la cuenta de ${f.nombre}?`)) return
    try {
      await api(`/admin/usuarios/${f.id}/estado`, { metodo: 'PATCH' })
      setMsg({ tipo: 'success', texto: `Cuenta de ${f.nombre} ${bloquear ? 'bloqueada' : 'reactivada'}.` })
      setRecarga(n => n + 1)
    } catch (e) { setMsg({ tipo: 'danger', texto: e instanceof Error ? e.message : 'Ocurrió un error.' }) }
  }

  async function eliminar(f: Fila) {
    if (!window.confirm(`¿Eliminar a ${f.nombre}? Se borrarán también su perfil, logros, solicitudes y ofertas. No se puede deshacer.`)) return
    try {
      await api(`/admin/usuarios/${f.id}`, { metodo: 'DELETE' })
      setMsg({ tipo: 'success', texto: `Se eliminó a ${f.nombre}.` })
      setRecarga(n => n + 1)
    } catch (e) { setMsg({ tipo: 'danger', texto: e instanceof Error ? e.message : 'Ocurrió un error.' }) }
  }

  return (
    <div className="panel">
      <h3>Usuarios registrados {datos && <small className="text-secondary fs-6">({datos.total})</small>}</h3>
      {msg && <Alert variant={msg.tipo} dismissible onClose={() => setMsg(null)}>{msg.texto}</Alert>}

      <div className="d-flex flex-wrap gap-2 mb-3">
        <Form.Control style={{ flex: '1 1 220px' }} placeholder="Buscar por nombre o correo" value={q} onChange={filtrar(setQ)} />
        <Form.Select style={{ width: 170 }} value={rol} onChange={filtrar(setRol)}>
          <option value="">Todos los roles</option>
          <option value="deportista">Deportista</option>
          <option value="patrocinador">Patrocinador</option>
          <option value="administrador">Administrador</option>
        </Form.Select>
        <Form.Select style={{ width: 160 }} value={estado} onChange={filtrar(setEstado)}>
          <option value="">Todos los estados</option>
          <option value="activo">Activo</option>
          <option value="bloqueado">Bloqueado</option>
        </Form.Select>
      </div>

      <div className="tabla-scroll">
        <table className="tabla-admin">
          <thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Registro</th><th>Acciones</th></tr></thead>
          <tbody>
            {!cargando && datos?.data.length === 0 && (
              <tr><td colSpan={5} className="text-center text-secondary py-4">No hay usuarios con esos filtros.</td></tr>
            )}
            {datos?.data.map(f => {
              const esYo = f.id === usuario?.id
              return (
                <tr key={f.id}>
                  <td><div className="celda-usuario"><Avatar nombre={f.nombre} foto={f.foto} tamano={38} />
                    <div>
                      <button type="button" className="border-0 bg-transparent p-0 text-start fw-bold"
                        onClick={() => verDetalles(f.id)}>
                        {f.nombre}
                      </button>
                      <small>{f.correo}</small>
                    </div></div></td>
                  <td><span className="etiqueta">{f.rol}</span></td>
                  <td><span className={'etiqueta ' + (f.estado === 'activo' ? 'etiqueta-lima' : 'etiqueta-roja')}>{f.estado}</span></td>
                  <td>{new Date(f.created_at).toLocaleDateString('es-BO')}</td>
                  <td>
                    <div className="d-flex gap-2">
                      {(f.rol === 'deportista' || f.rol === 'patrocinador') && (
                        <Button size="sm" variant="outline-secondary" onClick={() => verDetalles(f.id)}
                          aria-label={`Ver perfil de ${f.nombre}`} title="Ver perfil">
                          <i className="bi bi-eye" />
                        </Button>
                      )}
                      <Button size="sm" variant="outline-primary" disabled={esYo} onClick={() => cambiarEstado(f)}>
                        {f.estado === 'activo' ? 'Bloquear' : 'Reactivar'}
                      </Button>
                      <button type="button" className="btn-borrar" disabled={esYo || f.rol === 'administrador'}
                        onClick={() => eliminar(f)} aria-label={'Eliminar a ' + f.nombre}><i className="bi bi-trash" /></button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {datos && datos.ultima > 1 && (
        <div className="d-flex justify-content-between align-items-center mt-3">
          <Button size="sm" variant="light" disabled={pagina <= 1} onClick={() => setPagina(p => p - 1)}>Anterior</Button>
          <small className="text-secondary">Página {datos.pagina} de {datos.ultima}</small>
          <Button size="sm" variant="light" disabled={pagina >= datos.ultima} onClick={() => setPagina(p => p + 1)}>Siguiente</Button>
        </div>
      )}
    </div>
  )
}