import { useEffect, useState } from 'react'
import { api } from './services/api'
import type { Disciplina } from './types/usuarios'

export default function App() {
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    api<Disciplina[]>('/disciplinas').then(setDisciplinas).catch(e => setError(e.message))
  }, [])

  return (
    <>
      <nav className="navbar navbar-dark navbar-indigo">
        <div className="container"><span className="navbar-brand fw-bold">🏅 Apoyo Deportivo</span></div>
      </nav>
      <header className="hero text-center">
        <div className="container">
          <h1>Impulsa el<span>talento boliviano</span></h1>
          <p className="lead my-4">React + Laravel + PostgreSQL funcionando juntos.</p>
        </div>
      </header>
      <main className="container my-5 text-center">
        <h2 className="mb-3">Disciplinas desde la API</h2>
        {error && <div className="alert alert-danger">{error}</div>}
        {disciplinas.map(d => <span key={d.id} className="badge bg-primary fs-6 m-1">{d.nombre}</span>)}
      </main>
    </>
  )
}
