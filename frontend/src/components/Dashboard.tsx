import { useState, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import type { Rol } from '../types/usuarios'
import Avatar from './Avatar'
import Inicio from './Inicio'
import Movimientos from './Movimientos'
import MiPerfil from './MiPerfil'
import Logros from './Logros'
import MisSolicitudes from './MisSolicitudes'
import OfertasRecibidas from './OfertasRecibidas'
import AdminResumen from './AdminResumen'
import AdminUsuarios from './AdminUsuarios'
import AdminDisciplinas from './AdminDisciplinas'

const MENU: Record<Rol, [string, string][]> = {
  deportista: [
    ['bi-house', 'Inicio'], ['bi-clock-history', 'Movimientos'], ['bi-person-vcard', 'Mi perfil'], ['bi-megaphone', 'Mis solicitudes'],
    ['bi-envelope-open', 'Ofertas recibidas'], ['bi-award', 'Logros'],
  ],
  patrocinador: [
    ['bi-house', 'Inicio'], ['bi-clock-history', 'Movimientos'], ['bi-people', 'Deportistas'], ['bi-heart', 'Mis donaciones'], ['bi-newspaper', 'Publicaciones'],
  ],
  administrador: [
    ['bi-house', 'Inicio'], ['bi-clock-history', 'Movimientos'], ['bi-bar-chart-line', 'Estadísticas'], ['bi-people', 'Usuarios'],
    ['bi-trophy', 'Disciplinas'], ['bi-file-earmark-bar-graph', 'Reportes'],
  ],
}

const SUBTITULO: Record<Rol, string> = {
  deportista: 'Comparte tu camino, pide el apoyo que necesitas y mira lo que publica la comunidad.',
  patrocinador: 'Descubre a los deportistas, dona o ayuda a que sus publicaciones lleguen a más gente.',
  administrador: 'Supervisa las publicaciones y gestiona usuarios y disciplinas.',
}

function contenido(rol: Rol, seccion: string): ReactNode {
  if (seccion === 'Inicio') return <Inicio rol={rol} />
  if (seccion === 'Movimientos') return <Movimientos />
  if (rol === 'deportista') {
    if (seccion === 'Mi perfil') return <MiPerfil />
    if (seccion === 'Logros') return <Logros />
    if (seccion === 'Mis solicitudes') return <MisSolicitudes />
    if (seccion === 'Ofertas recibidas') return <OfertasRecibidas />
  }
  if (rol === 'administrador') {
    if (seccion === 'Estadísticas') return <AdminResumen />
    if (seccion === 'Usuarios') return <AdminUsuarios />
    if (seccion === 'Disciplinas') return <AdminDisciplinas />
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
        {contenido(usuario.rol, seccion)}
      </main>
    </div>
  )
}