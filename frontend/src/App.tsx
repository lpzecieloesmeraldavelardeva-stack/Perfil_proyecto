import { Route, Routes } from 'react-router-dom'
import AuthModal from './components/AuthModal'
import Dashboard from './components/Dashboard'
import Navbar from './components/Navbar'
import RegisterModal from './components/RegisterModal'
import Home from './pages/Home'

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/panel" element={<Dashboard />} />
      </Routes>
      <AuthModal />
      <RegisterModal />
    </>
  )
}
