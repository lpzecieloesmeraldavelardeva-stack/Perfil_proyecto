import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Avatar from './Avatar'

export default function Navbar() {
  const { usuario, abrir, salir } = useAuth()
  const navigate = useNavigate()
  return (
    <nav className="navbar nav-apoyo sticky-top">
      <div className="container">
        <Link to="/" className="marca"><i className="bi bi-trophy-fill" />Apoyo Deportivo</Link>
        <div className="d-flex gap-2 align-items-center">
          {usuario ? (
            <>
              <Avatar nombre={usuario.nombre} foto={usuario.foto} tamano={36} />
              <Link to="/panel" className="btn btn-outline-light btn-sm"><i className="bi bi-grid me-1" />Mi panel</Link>
              <button className="btn btn-lima btn-sm" onClick={async () => { await salir(); navigate('/') }}>
                <i className="bi bi-box-arrow-right me-1" />Salir
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-outline-light btn-sm" onClick={() => abrir('login')}>Ingresar</button>
              <button className="btn btn-lima btn-sm" onClick={() => abrir('registro', 'deportista')}>Registrarse</button>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}