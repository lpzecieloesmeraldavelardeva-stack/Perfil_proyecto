export function hace(fecha: string) {
  const s = Math.max(0, (Date.now() - new Date(fecha.replace(' ', 'T') + 'Z').getTime()) / 1000)
  if (s < 60) return 'hace un momento'
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`
  return `hace ${Math.floor(s / 86400)} d`
}

export const bs = (n: number) => 'Bs ' + n.toLocaleString('es-BO')