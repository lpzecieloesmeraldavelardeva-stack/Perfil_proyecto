import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import type { Rol } from '../types/usuarios'
import Avatar from './Avatar'
import MiPerfil from './MiPerfil'
import Logros from './Logros'
import MisSolicitudes from './MisSolicitudes'
import OfertasRecibidas from './OfertasRecibidas'

interface Stats { deportistas: number; patrocinadores: number; ofertas: number; solicitudes: number }

const MENU: Record<Rol, [string, string][]> = {
  deportista: [
    ['bi-house', 'Inicio'], ['bi-person-vcard', 'Mi perfil'], ['bi-megaphone', 'Mis solicitudes'],
    ['bi-envelope-open', 'Ofertas recibidas'], ['bi-award', 'Logros'],
  ],
  patrocinador: [
    ['bi-house', 'Inicio'], ['bi-people', 'Deportistas'], ['bi-heart', 'Mis donaciones'], ['bi-newspaper', 'Publicaciones'],
  ],
  administrador: [
    ['bi-house', 'Inicio'], ['bi-people', 'Usuarios'], ['bi-trophy', 'Disciplinas'], ['bi-file-earmark-bar-graph', 'Reportes'],
  ],
}

const SUBTITULO: Record<Rol, string> = {
  deportista: 'Aquí estarán tu perfil, tus logros y tus solicitudes de apoyo.',
  patrocinador: 'Aquí verás a los deportistas que puedes apoyar.',
  administrador: 'Aquí gestionarás disciplinas, usuarios y reportes.',
}

const PASOS: Record<Rol, string[]> = {
  deportista: ['Completa tu perfil con tu historia y objetivos', 'Agrega tus logros y competencias', 'Publica una solicitud de apoyo'],
  patrocinador: ['Explora los deportistas de cada disciplina', 'Revisa sus solicitudes de apoyo', 'Haz una donación o difunde su publicación'],
  administrador: ['Revisa los usuarios registrados', 'Administra las disciplinas', 'Genera reportes de actividad'],
}

const SALUDO: Record<Rol, string> = {
  deportista: 'Deportista',
  patrocinador: 'Patrocinador',
  administrador: 'Administrador',
}

export default function Dashboard() {
  const { usuario, cargando, salir } = useAuth()
  const navigate = useNavigate()
  const [seccion, setSeccion] = useState('Inicio')
  const [stats, setStats] = useState<Stats>({ deportistas: 0, patrocinadores: 0, ofertas: 0, solicitudes: 0 })

  useEffect(() => {
    api<Partial<Stats>>('/estadisticas').then(r => setStats(s => ({ ...s, ...r }))).catch(() => {})
  }, [])

  if (cargando) return <p className="text-center my-5">Cargando...</p>
  if (!usuario) return <Navigate to="/" replace />

  const menu = MENU[usuario.rol]
  const primerNombre = usuario.nombre.split(' ')[0]

  const TARJETAS: [string, string, number][] = [
    ['bi-person-arms-up', 'Deportistas', stats.deportistas],
    ['bi-heart', 'Patrocinadores', stats.patrocinadores],
    ['bi-megaphone', 'Solicitudes abiertas', stats.solicitudes],
    ['bi-envelope-open', 'Ofertas enviadas', stats.ofertas],
  ]

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="marca"><i className="bi bi-trophy-fill me-2" />Apoyo Deportivo</div>

        {menu.map(([ico, nombre]) => (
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
        <h1 className="titulo-panel">¡Hola {SALUDO[usuario.rol]}, {primerNombre}!</h1>
        <p className="text-secondary mb-4">{SUBTITULO[usuario.rol]}</p>

        {seccion === 'Inicio' ? (
          <>
            <div className="stats-grid mb-4">
              {TARJETAS.map(([ico, titulo, valor]) => (
                <div className="stat-card" key={titulo}>
                  <div className="ico"><i className={'bi ' + ico} /></div>
                  <small>{titulo}</small>
                  <b>{valor}</b>
                </div>
              ))}
            </div>

            <div className="panel">
              <h3>Primeros pasos</h3>
              <ol className="pasos-lista">
                {PASOS[usuario.rol].map((p, i) => (
                  <li key={p}><span className="num">{i + 1}</span>{p}</li>
                ))}
              </ol>
            </div>
          </>
        ) : seccion === 'Mi perfil' && usuario.rol === 'deportista' ? (
          <MiPerfil />
        ) : seccion === 'Mis solicitudes' && usuario.rol === 'deportista' ? (
          <MisSolicitudes />
        ) : seccion === 'Ofertas recibidas' && usuario.rol === 'deportista' ? (
          <OfertasRecibidas />
        ) : seccion === 'Logros' && usuario.rol === 'deportista' ? (
          <Logros />
        ) : (
          <div className="panel vacio">
            <i className="bi bi-hourglass-split" />
            <h3 className="mt-3">{seccion}</h3>
            <p className="text-secondary mb-0">Esta sección estará disponible pronto.</p>
          </div>
        )}
      </main>
    </div>
  )
}