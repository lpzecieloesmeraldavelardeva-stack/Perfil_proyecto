import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, getToken, setToken } from '../services/api'
import type { Usuario } from '../types/usuarios'

type Vista = 'login' | 'registro' | null
type RolRegistro = 'deportista' | 'patrocinador'

interface Ctx {
  usuario: Usuario | null
  cargando: boolean
  modal: Vista
  rolInicial: RolRegistro
  abrir: (v: Exclude<Vista, null>, rol?: RolRegistro) => void
  cerrar: () => void
  entrar: (correo: string, contrasena: string) => Promise<void>
  registrar: (datos: Record<string, unknown>) => Promise<void>
  salir: () => Promise<void>
  actualizarFoto: (foto: string | null) => void
  actualizarDatos: (datos: Partial<Pick<Usuario, 'nombre' | 'correo'>>) => void
}

const AuthContext = createContext<Ctx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [cargando, setCargando] = useState(!!getToken())
  const [modal, setModal] = useState<Vista>(null)
  const [rolInicial, setRolInicial] = useState<RolRegistro>('deportista')

  useEffect(() => {
    if (!getToken()) return
    api<{ usuario: Usuario }>('/me')
      .then(r => setUsuario(r.usuario))
      .catch(() => setToken(null))
      .finally(() => setCargando(false))
  }, [])

  const guardar = (r: { token: string; usuario: Usuario }) => { setToken(r.token); setUsuario(r.usuario) }

  const valor: Ctx = {
    usuario, cargando, modal, rolInicial,
    abrir: (v, rol) => { if (rol) setRolInicial(rol); setModal(v) },
    cerrar: () => setModal(null),
    entrar: async (correo, contrasena) =>
      guardar(await api('/login', { metodo: 'POST', cuerpo: { correo, contrasena } })),
    registrar: async datos =>
      guardar(await api('/registro', { metodo: 'POST', cuerpo: datos })),
    salir: async () => {
      try { await api('/logout', { metodo: 'POST' }) } catch { /* si el token ya venció, igual salimos */ }
      setToken(null); setUsuario(null)
    },
    actualizarFoto: foto => setUsuario(u => (u ? { ...u, foto } : u)),
    actualizarDatos: datos => setUsuario(u => (u ? { ...u, ...datos } : u)),
  }
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const c = useContext(AuthContext)
  if (!c) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return c
}