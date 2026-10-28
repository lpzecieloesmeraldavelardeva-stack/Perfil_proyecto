import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const TEXTOS = {
  deportista: 'Aquí estarán tu perfil, tus logros y tus solicitudes de apoyo.',
  patrocinador: 'Aquí verás a los deportistas que puedes apoyar.',
  administrador: 'Aquí gestionarás disciplinas, usuarios y reportes.',
}

export default function Dashboard() {
  const { usuario, cargando } = useAuth()
  if (cargando) return <p className="text-center my-5">Cargando...</p>
  if (!usuario) return <Navigate to="/" replace />
  return (
    <div className="container my-5">
      <div className="card shadow-sm border-0 rounded-4 p-4">
        <h2>¡Hola, {usuario.nombre}! 🎉</h2>
        <p>Has ingresado como <strong>{usuario.rol}</strong>.</p>
        <p className="mb-0">{TEXTOS[usuario.rol]}</p>
      </div>
    </div>
  )
}
