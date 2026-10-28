interface Props { nombre: string; foto?: string | null; tamano?: number }

export default function Avatar({ nombre, foto, tamano = 48 }: Props) {
  const partes = nombre.trim().split(/\s+/)
  const iniciales = (partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')
  const estilo = { width: tamano, height: tamano, fontSize: tamano * 0.38 }
  return foto
    ? <img src={foto} alt={nombre} className="avatar" style={estilo} />
    : <span className="avatar avatar-iniciales" style={estilo}>{iniciales.toUpperCase()}</span>
}
