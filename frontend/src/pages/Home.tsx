import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import type { Disciplina } from '../types/usuarios'

const EMOJIS: Record<string, string> = { Atletismo: '🏃', Fútbol: '⚽', Natación: '🏊', Ciclismo: '🚴', Taekwondo: '🥋' }
const PASOS = [
  ['01', 'Crea tu perfil', 'El deportista cuenta su historia, sus logros y sus objetivos.'],
  ['02', 'Publica lo que necesitas', 'Equipamiento, viajes, entrenamiento: pide el apoyo que te falta.'],
  ['03', 'Recibe ofertas', 'Los patrocinadores te encuentran y te envían su propuesta.'],
]

export default function Home() {
  const { abrir } = useAuth()
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([])

  useEffect(() => { api<Disciplina[]>('/disciplinas').then(setDisciplinas).catch(() => {}) }, [])

  return (
    <>
      <header className="hero text-center">
        <div className="container">
          <span className="badge rounded-pill text-bg-light bg-opacity-25 mb-3">🇧🇴 Plataforma de apoyo deportivo</span>
          <h1>Impulsa el<span>talento boliviano</span></h1>
          <p className="lead my-4 mx-auto" style={{ maxWidth: 560 }}>
            Conectamos deportistas con patrocinadores para que ningún talento se quede sin apoyo.
          </p>
          <div className="d-flex gap-3 justify-content-center flex-wrap">
            <button className="btn btn-lima btn-lg" onClick={() => abrir('registro', 'deportista')}>Soy deportista</button>
            <button className="btn btn-outline-light btn-lg" onClick={() => abrir('registro', 'patrocinador')}>Soy patrocinador</button>
          </div>
        </div>
      </header>

      <section className="container text-center py-5">
        <h2 className="titulo-grande display-5">Elige tu disciplina</h2>
        <p className="mb-4">Empezamos con dos disciplinas y seguiremos sumando más.</p>
        <div className="disc-grid">
          {disciplinas.map(d => (
            <div key={d.id} className="disc-card">
              <span className="emoji">{EMOJIS[d.nombre] ?? '🏅'}</span>
              <h3>{d.nombre}</h3>
              <small>{d.tipo}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="container text-center pb-5">
        <h2 className="titulo-grande display-5 mb-4">¿Cómo funciona?</h2>
        <div className="row g-4 text-start">
          {PASOS.map(([n, t, d]) => (
            <div className="col-md-4" key={n}>
              <div className="paso-card"><div className="n">{n}</div><h3 className="h5 mt-2">{t}</h3><p className="mb-0">{d}</p></div>
            </div>
          ))}
        </div>
      </section>
      <footer className="text-center py-4" style={{ background: '#1e1b4b', color: '#a5b4fc' }}>
        Sistema de Apoyo a Deportistas Bolivianos 🇧🇴
      </footer>
    </>
  )
}
