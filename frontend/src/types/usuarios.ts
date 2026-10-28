export type Rol = 'deportista' | 'patrocinador' | 'administrador'
export interface Usuario { id: number; nombre: string; correo: string; rol: Rol; foto: string | null }
export interface Disciplina { id: number; nombre: string; tipo: string | null }
