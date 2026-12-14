import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import Publicar from './Publicar'
import Muro from './Muro'

export default function MisPublicaciones() {
  const { usuario } = useAuth()
  const [refrescar, setRefrescar] = useState(0)
  if (!usuario) return null
  return (
    <div className="row justify-content-center">
      <div className="col-lg-8">
        <Publicar onPublicado={() => setRefrescar(n => n + 1)} />
        <Muro deportistaId={usuario.id} refrescar={refrescar} vacio="Aún no has publicado nada." />
      </div>
    </div>
  )
}