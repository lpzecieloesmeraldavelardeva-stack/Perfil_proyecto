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

// Subida de archivos (no lleva Content-Type: el navegador lo arma solo)
export async function subirFoto(archivo: File): Promise<{ foto: string }> {
  const datos = new FormData()
  datos.append('foto', archivo)
  const r = await fetch(BASE + '/perfil/foto', {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: `Bearer ${getToken()}` },
    body: datos,
  })
  const json = await r.json().catch(() => ({}))
  if (!r.ok) {
    const errores = json.errors ? Object.values(json.errors).flat().join(' ') : ''
    throw new Error(errores || json.message || 'No se pudo subir la foto.')
  }
  return json
}

// Envío de formularios con archivos (publicaciones con foto)
export async function enviarForm<T>(ruta: string, datos: FormData): Promise<T> {
  const r = await fetch(BASE + ruta, {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: `Bearer ${getToken()}` },
    body: datos,
  })
  const json = await r.json().catch(() => ({}))
  if (!r.ok) {
    const errores = json.errors ? Object.values(json.errors).flat().join(' ') : ''
    throw new Error(errores || json.message || 'Ocurrió un error.')
  }
  return json as T
}