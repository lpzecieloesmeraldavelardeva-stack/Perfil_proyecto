import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import PostCard from './PostCard'
import type { Publicacion } from '../types/publicaciones'

interface Props { deportistaId?: number; refrescar?: number; vacio?: string; limite?: number }

export default function Muro({ deportistaId, refrescar = 0, vacio = 'Aún no hay publicaciones.', limite = 20 }: Props) {
  const { usuario } = useAuth()
  const [lista, setLista] = useState<Publicacion[]>([])
  const [cargando, setCargando] = useState(true)
  const [cambio, setCambio] = useState(0)

  useEffect(() => {
    const q = new URLSearchParams({ limite: String(limite) })
    if (deportistaId) q.set('deportista', String(deportistaId))
    api<Publicacion[]>('/publicaciones?' + q)
      .then(d => setLista(Array.isArray(d) ? d : []))
      .catch(() => { /* si falla, se muestra vacío */ })
      .finally(() => setCargando(false))
  }, [deportistaId, refrescar, cambio, limite, usuario?.id])

  useEffect(() => {
    const actualizar = () => setCambio(n => n + 1)
    window.addEventListener('solicitud:recaudacion-actualizada', actualizar)
    return () => window.removeEventListener('solicitud:recaudacion-actualizada', actualizar)
  }, [])

  useEffect(() => {
    if (!lista.length) return
    const h = window.location.hash
    if (h.startsWith('#post-')) {
      document.getElementById(h.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [lista])

  async function eliminar(id: number) {
    if (!window.confirm('¿Eliminar esta publicación?')) return
    try {
      await api(`/publicaciones/${id}`, { metodo: 'DELETE' })
      setCambio(n => n + 1)
    } catch { /* sin acción */ }
  }

  if (cargando) return <p className="text-secondary">Cargando publicaciones...</p>
  if (lista.length === 0) return <p className="text-secondary">{vacio}</p>

  return (
    <>
      {lista.map(p => (
        <PostCard key={p.id} p={p}
          onEliminar={usuario && (usuario.id === p.autor.id || usuario.rol === 'administrador') ? eliminar : undefined} />
      ))}
    </>
  )
}