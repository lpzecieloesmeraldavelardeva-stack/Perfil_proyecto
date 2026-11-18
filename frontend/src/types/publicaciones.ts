export interface Publicacion {
  id: number
  texto: string
  imagen: string | null
  tipo_apoyo: string | null
  meta: number | null
  recaudado: number
  donantes: number
  likes: number
  yo_like: boolean
  comentarios: number
  creada: string
  autor: { id: number; nombre: string; foto: string | null; rol: string; disciplinas: string[] }
}