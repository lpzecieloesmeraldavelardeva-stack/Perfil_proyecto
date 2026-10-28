const BASE = '/api'

export function getToken() { return localStorage.getItem('token') }
export function setToken(t: string | null) {
  if (t) localStorage.setItem('token', t); else localStorage.removeItem('token')
}

export async function api<T>(ruta: string, opciones: { metodo?: string; cuerpo?: unknown } = {}): Promise<T> {
  const token = getToken()
  const r = await fetch(BASE + ruta, {
    method: opciones.metodo ?? 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
  })
  const datos = await r.json().catch(() => ({}))
  if (!r.ok) {
    const errores = datos.errors ? Object.values(datos.errors).flat().join(' ') : ''
    throw new Error(errores || datos.message || 'Ocurrió un error.')
  }
  return datos as T
}
