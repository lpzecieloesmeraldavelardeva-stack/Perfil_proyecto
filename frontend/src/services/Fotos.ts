// Busca fotos opcionales en src/assets/img (futbol.jpg, atletismo.jpg, portada.jpg)
const archivos = import.meta.glob('../assets/img/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function foto(nombre: string): string | null {
  const clave = normalizar(nombre)
  const hallada = Object.keys(archivos).find(ruta => normalizar(ruta).includes('/' + clave + '.'))
  return hallada ? archivos[hallada] : null
}