import { useEffect, useState } from 'react'
import { Alert, Button, Table } from 'react-bootstrap'
import { api } from '../services/api'
import { bs } from '../utils/formato'
import Avatar from './Avatar'

interface Donante {
  id: number
  nombre: string
  correo: string
  empresa: string | null
  foto: string | null
  total_donado: number
  cantidad_donaciones: number
  ultima_donacion: string | null
}
interface Respuesta {
  total_general: number
  cantidad_donaciones: number
  data: Donante[]
  total: number
  pagina: number
  ultima: number
}

function fechaLocal(fecha: string | null) {
  return fecha ? new Date(fecha.replace(' ', 'T')).toLocaleDateString('es-BO') : '—'
}

export default function AdminDonantes() {
  const [datos, setDatos] = useState<Respuesta | null>(null)
  const [pagina, setPagina] = useState(1)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setCargando(true)
    api<Respuesta>(`/admin/donantes?page=${pagina}`)
      .then(setDatos)
      .catch(err => setError(err instanceof Error ? err.message : 'No se pudo cargar el registro de donantes.'))
      .finally(() => setCargando(false))
  }, [pagina])

  function verDetalle(id: number) {
    window.dispatchEvent(new CustomEvent('persona:detalle', { detail: id }))
  }

  return (
    <>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      <p className="small text-secondary">
        Resumen basado en los registros de donaciones vinculados a cuentas de patrocinador. El proceso de pago actual es simulado.
      </p>
      {datos && (
        <div className="kpi-grid mb-4">
          <div className="kpi"><i className="bi bi-cash-coin" /><small>Total de donaciones registradas</small><b>{bs(datos.total_general)}</b></div>
          <div className="kpi"><i className="bi bi-receipt" /><small>Aportes registrados</small><b>{datos.cantidad_donaciones}</b></div>
          <div className="kpi"><i className="bi bi-people" /><small>Cuentas donantes</small><b>{datos.total}</b></div>
        </div>
      )}
      <div className="panel">
        <h3>Donantes registrados</h3>
        {cargando && <p className="text-secondary">Cargando donantes...</p>}
        {!cargando && datos?.data.length === 0 && <p className="text-secondary mb-0">No hay donaciones registradas.</p>}
        {datos && datos.data.length > 0 && (
          <div className="tabla-scroll">
            <Table responsive hover className="mb-0 align-middle">
              <thead><tr><th>Donante</th><th>Contacto</th><th>Aportes</th><th>Total donado</th><th>Última donación</th><th>Detalle</th></tr></thead>
              <tbody>{datos.data.map(d => (
                <tr key={d.id}>
                  <td><div className="d-flex gap-2 align-items-center">
                    <Avatar nombre={d.nombre} foto={d.foto} tamano={40} />
                    <div><b>{d.nombre}</b><small className="d-block text-secondary">{d.empresa || 'Patrocinador'}</small></div>
                  </div></td>
                  <td>{d.correo}</td><td>{d.cantidad_donaciones}</td><td><b>{bs(d.total_donado)}</b></td>
                  <td>{fechaLocal(d.ultima_donacion)}</td>
                  <td><Button size="sm" variant="outline-primary" onClick={() => verDetalle(d.id)}>Ver perfil</Button></td>
                </tr>
              ))}</tbody>
            </Table>
          </div>
        )}
        {datos && datos.ultima > 1 && (
          <div className="d-flex justify-content-between align-items-center mt-3">
            <Button size="sm" variant="light" disabled={pagina <= 1} onClick={() => setPagina(n => n - 1)}>Anterior</Button>
            <small className="text-secondary">Página {datos.pagina} de {datos.ultima}</small>
            <Button size="sm" variant="light" disabled={pagina >= datos.ultima} onClick={() => setPagina(n => n + 1)}>Siguiente</Button>
          </div>
        )}
      </div>
    </>
  )
}
