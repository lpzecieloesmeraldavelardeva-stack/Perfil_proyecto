import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function Navbar() {
  const { usuario, abrir, salir } = useAuth()
  const navigate = useNavigate()
  return (
    <nav className="navbar navbar-dark navbar-indigo sticky-top">
      <div className="container">
        <Link to="/" className="navbar-brand fw-bold">🏅 Apoyo Deportivo</Link>
        <div className="d-flex gap-2 align-items-center">
          {usuario ? (
            <>
              <Link to="/panel" className="btn btn-outline-light btn-sm">Mi panel</Link>
              <button className="btn btn-lima btn-sm" onClick={async () => { await salir(); navigate('/') }}>Salir ({usuario.nombre})</button>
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
