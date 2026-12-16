import { Route, Routes } from 'react-router-dom'
import AuthModal from './components/AuthModal'
import Dashboard from './components/Dashboard'
import Navbar from './components/Navbar'
import RegisterModal from './components/RegisterModal'
import Home from './pages/Home'
import ReciboPago from './pages/ReciboPago'
import RestablecerContrasena from './pages/RestablecerContrasena'

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/panel" element={<Dashboard />} />
        <Route path="/recibo" element={<ReciboPago />} />
        <Route path="/restablecer-contrasena" element={<RestablecerContrasena />} />
      </Routes>
      <AuthModal />
      <RegisterModal />
    </>
  )
}
