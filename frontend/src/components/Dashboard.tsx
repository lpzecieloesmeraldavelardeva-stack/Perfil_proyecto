import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { api } from '../services/api'
import type { Rol } from '../types/usuarios'
import Avatar from './Avatar'
import Inicio from './Inicio'
import MisDonaciones from './MisDonaciones'
import MiPerfilPatrocinador from './MiPerfilPatrocinador'
import MisPublicaciones from './MisPublicaciones'
import ExplorarDeportistas from './ExplorarDeportistas'
import Rendimiento from './Rendimiento'

import Movimientos from './Movimientos'
import MiPerfil from './MiPerfil'
import Logros from './Logros'
import MisSolicitudes from './MisSolicitudes'
import OfertasRecibidas from './OfertasRecibidas'
import AdminResumen from './AdminResumen'
import AdminUsuarios from './AdminUsuarios'
import AdminDisciplinas from './AdminDisciplinas'
import Notificaciones from './Notificaciones'
import AdminReportes from './AdminReportes'
import AdminDonantes from './AdminDonantes'
import AdminCampanas from './AdminCampanas'
import AdminPersonas from './AdminPersonas'

const MENU: Record<Rol, [string, string][]> = {
  deportista: [
    ['bi-house', 'Inicio'], ['bi-clock-history', 'Movimientos'], ['bi-bell', 'Notificaciones'], ['bi-person-vcard', 'Mi perfil'], ['bi-activity', 'Rendimiento'], ['bi-megaphone', 'Mis solicitudes'],
    ['bi-envelope-open', 'Ofertas recibidas'], ['bi-award', 'Logros'],
  ],
  patrocinador: [
    ['bi-house', 'Inicio'], ['bi-clock-history', 'Movimientos'], ['bi-bell', 'Notificaciones'], ['bi-person-vcard', 'Mi perfil'], ['bi-people', 'Deportistas'], ['bi-heart', 'Mis donaciones'], ['bi-newspaper', 'Publicaciones'],
  ],
  administrador: [
    ['bi-house', 'Inicio'], ['bi-clock-history', 'Movimientos'], ['bi-bell', 'Notificaciones'], ['bi-bar-chart-line', 'Estadísticas'], ['bi-people', 'Usuarios'],
    ['bi-trophy', 'Disciplinas'], ['bi-cash-coin', 'Donantes'], ['bi-megaphone', 'Marketing'], ['bi-file-earmark-bar-graph', 'Reportes'],
  ],
}

const SUBTITULO: Record<Rol, string> = {
  deportista: 'Comparte tu camino, pide el apoyo que necesitas y mira lo que publica la comunidad.',
  patrocinador: 'Descubre a los deportistas, dona o ayuda a que sus publicaciones lleguen a más gente.',
  administrador: 'Supervisa las publicaciones y gestiona usuarios y disciplinas.',
}

function contenido(rol: Rol, seccion: string, onNoLeidasChange: (cantidad: number) => void): ReactNode {
  if (seccion === 'Inicio') return <Inicio rol={rol} />
  if (seccion === 'Movimientos') return <Movimientos />
  if (seccion === 'Notificaciones') return (
    <Notificaciones
      onNoLeidasChange={onNoLeidasChange}
      esAdministrador={rol === 'administrador'}
    />
  )
  if (rol === 'deportista') {
    if (seccion === 'Mi perfil') return <MiPerfil />
    if (seccion === 'Rendimiento') return <Rendimiento />
    if (seccion === 'Logros') return <Logros />
    if (seccion === 'Mis solicitudes') return <MisSolicitudes />
    if (seccion === 'Ofertas recibidas') return <OfertasRecibidas />
  }
  if (rol === 'patrocinador') {
    if (seccion === 'Mi perfil') return <MiPerfilPatrocinador />
    if (seccion === 'Deportistas') return <ExplorarDeportistas />
    if (seccion === 'Mis donaciones') return <MisDonaciones />
    if (seccion === 'Publicaciones') return <MisPublicaciones />
  }
  if (rol === 'administrador') {
    if (seccion === 'Estadísticas') return <AdminResumen />
    if (seccion === 'Usuarios') return <AdminUsuarios />
    if (seccion === 'Disciplinas') return <AdminDisciplinas />
    if (seccion === 'Donantes') return <AdminDonantes />
    if (seccion === 'Marketing') return <AdminCampanas />
    if (seccion === 'Reportes') return <AdminReportes />
  }
  return (
    <div className="panel vacio">
      <i className="bi bi-hourglass-split" />
      <h3 className="mt-3">{seccion}</h3>
      <p className="text-secondary mb-0">Esta sección estará disponible pronto.</p>
    </div>
  )
}

export default function Dashboard() {
  const { usuario, cargando, salir } = useAuth()
  const navigate = useNavigate()
  const [seccion, setSeccion] = useState('Inicio')
  const [noLeidas, setNoLeidas] = useState(0)
  const [errorNotificaciones, setErrorNotificaciones] = useState('')
  const usuarioId = usuario?.id

  useEffect(() => {
    if (!usuarioId) return
    api<{ no_leidas: number }>('/notificaciones')
      .then(r => { setNoLeidas(r.no_leidas); setErrorNotificaciones('') })
      .catch(err => setErrorNotificaciones(err instanceof Error ? err.message : 'No se pudo consultar el contador de notificaciones.'))
  }, [usuarioId])

  if (cargando) return <p className="text-center my-5">Cargando...</p>
  if (!usuario) return <Navigate to="/" replace />

  const primerNombre = usuario.nombre.split(' ')[0]

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="marca"><i className="bi bi-trophy-fill me-2" />Apoyo Deportivo</div>

        {MENU[usuario.rol].map(([ico, nombre]) => (
          <button key={nombre} type="button"
            className={'item' + (seccion === nombre ? ' activo' : '')}
            onClick={() => setSeccion(nombre)}>
            <i className={'bi ' + ico} />{nombre}
            {nombre === 'Notificaciones' && noLeidas > 0 && <span className="badge rounded-pill bg-danger ms-auto">{noLeidas}</span>}
          </button>
        ))}

        <div className="usuario-caja">
          <Avatar nombre={usuario.nombre} foto={usuario.foto} tamano={40} />
          <div>
            <b>{usuario.nombre}</b>
            <small>{usuario.rol}</small>
          </div>
        </div>
        <button type="button" className="item" onClick={async () => { await salir(); navigate('/') }}>
          <i className="bi bi-box-arrow-right" />Cerrar sesión
        </button>
      </aside>

      <main className="contenido">
        <h1 className="titulo-panel">¡Hola, {primerNombre}!</h1>
        <p className="text-secondary mb-4">{SUBTITULO[usuario.rol]}</p>
        {errorNotificaciones && <p className="small text-warning" role="status">{errorNotificaciones}</p>}
        {contenido(usuario.rol, seccion, setNoLeidas)}
        {usuario.rol === 'administrador' && <AdminPersonas />}
      </main>
    </div>
  )
}