import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import type { Publicacion } from '../types/publicaciones'
import '../styles/wix.css'

export default function SeccionComunidad() {
  const { abrir } = useAuth()
  const [fotos, setFotos] = useState<string[]>([])

  useEffect(() => {
    api<Publicacion[]>('/publicaciones?limite=40')
      .then(l => setFotos((Array.isArray(l) ? l : []).filter(p => p.imagen).slice(0, 4).map(p => p.imagen as string)))
      .catch(() => {})
  }, [])

  return (
    <section className="comunidad">
      <div className="container">
        <div className="comunidad-grid">
          <div className="comunidad-texto">
            <span className="script">Síguenos</span>
            <h2>#Apoyo<br />Deportivo</h2>
            <p>Las fotos y novedades que publican nuestros deportistas aparecen aquí.</p>
            <button type="button" className="btn btn-lima align-self-start" onClick={() => abrir('registro', 'deportista')}>
              Quiero publicar
            </button>
          </div>
          <div className="comunidad-fotos">
            {[0, 1, 2, 3].map(i => fotos[i]
              ? <img key={i} src={fotos[i]} alt="" />
              : <div key={i} className="celda-vacia"><i className="bi bi-camera" /></div>)}
          </div>
        </div>
      </div>
    </section>
  )
}
