import { useEffect, useState } from 'react'
import { api } from '../services/api'
import type { Rol } from '../types/usuarios'
import Publicar from './Publicar'
import Muro from './Muro'

interface Stats { deportistas: number; patrocinadores: number; ofertas: number; solicitudes: number }

const PASOS: Record<Rol, string[]> = {
  deportista: ['Completa tu perfil con tu historia y objetivos', 'Agrega tus logros y competencias', 'Publica qué apoyo necesitas'],
  patrocinador: ['Explora las publicaciones de los deportistas', 'Dona o comparte para que lleguen a más gente', 'Publica una campaña e invita a donar'],
  administrador: ['Revisa las publicaciones de la comunidad', 'Gestiona usuarios y disciplinas', 'Consulta las estadísticas de la plataforma'],
}

export default function Inicio({ rol }: { rol: Rol }) {
  const [stats, setStats] = useState<Stats>({ deportistas: 0, patrocinadores: 0, ofertas: 0, solicitudes: 0 })
  const [refrescar, setRefrescar] = useState(0)

  useEffect(() => {
    api<Partial<Stats>>('/estadisticas').then(r => setStats(s => ({ ...s, ...r }))).catch(() => {})
  }, [])

  const TARJETAS: [string, string, number][] = [
    ['bi-person-arms-up', 'Deportistas', stats.deportistas],
    ['bi-heart', 'Patrocinadores', stats.patrocinadores],
    ['bi-megaphone', 'Solicitudes abiertas', stats.solicitudes],
    ['bi-envelope-open', 'Ofertas enviadas', stats.ofertas],
  ]

  return (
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

      <div className="row g-4">
        <div className="col-lg-8">
          <h3 className="titulo-sub">Publicaciones de la comunidad</h3>
          {rol !== 'administrador' && <Publicar onPublicado={() => setRefrescar(n => n + 1)} />}
          <Muro refrescar={refrescar} vacio="Aún no hay publicaciones. ¡Sé el primero en compartir algo!" />
        </div>
        <div className="col-lg-4">
          <div className="panel lateral-sticky">
            <h3>Primeros pasos</h3>
            <ol className="pasos-lista">
              {PASOS[rol].map((p, i) => (
                <li key={p}><span className="num">{i + 1}</span>{p}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </>
  )
}
