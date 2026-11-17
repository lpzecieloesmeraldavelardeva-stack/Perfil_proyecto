import { useEffect, useState } from 'react'
import { api } from '../services/api'
import Avatar from './Avatar'
import Medallero from './Medallero'

interface Dep {
  id: number; nombre: string; foto: string | null; disciplinas: string[]
  departamento: string | null; categoria: string | null; biografia: string | null
  oro: number; plata: number; bronce: number
}

export default function DeportistasDestacados() {
  const [lista, setLista] = useState<Dep[]>([])

  useEffect(() => {
    api<Dep[]>('/deportistas').then(d => setLista(Array.isArray(d) ? d : [])).catch(() => {})
  }, [])

  if (lista.length === 0) return null

  return (
    <section className="container seccion text-center">
      <h2 className="titulo-seccion">Deportistas que necesitan tu apoyo</h2>
      <p className="intro">Conoce a quienes ya forman parte de la comunidad.</p>

      <div className="row g-4 text-start justify-content-center">
        {lista.map(d => (
          <div className="col-md-6 col-lg-4" key={d.id}>
            <article className="card-dep">
              <div className="banda" />
              <div className="avatar-dep"><Avatar nombre={d.nombre} foto={d.foto} tamano={88} /></div>
              <h3>{d.nombre}</h3>
              <p className="sub">{[d.disciplinas.join(', '), d.departamento].filter(Boolean).join(' · ')}</p>
              {d.biografia && <p className="bio">{d.biografia}</p>}
              <Medallero oro={d.oro} plata={d.plata} bronce={d.bronce} />
            </article>
          </div>
        ))}
      </div>
    </section>
  )
}