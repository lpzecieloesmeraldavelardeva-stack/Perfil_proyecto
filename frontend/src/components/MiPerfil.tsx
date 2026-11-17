import { useEffect, useRef, useState } from 'react'
import { Alert, Button } from 'react-bootstrap'
import { api, subirFoto } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import Avatar from './Avatar'
import Campo from './Campo'
import Medallero from './Medallero'

const DEPARTAMENTOS = ['La Paz', 'Cochabamba', 'Santa Cruz', 'Oruro', 'Potosí', 'Chuquisaca', 'Tarija', 'Beni', 'Pando']
const CATEGORIAS = ['Infantil', 'Juvenil', 'Adulto', 'Máster']
const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp']

interface PerfilApi {
  departamento: string | null; categoria: string | null; trayectoria: string | null
  biografia: string | null; objetivos: string | null; disciplinas: string[]
}
interface Logro { id: number; competencia: string; medalla: string | null; anio: number | null }
interface Datos { departamento: string; categoria: string; trayectoria: string; biografia: string; objetivos: string }

const VACIO: Datos = { departamento: 'La Paz', categoria: 'Juvenil', trayectoria: '', biografia: '', objetivos: '' }
const claseMedalla = (m: string | null) =>
  m === 'Oro' ? 'oro' : m === 'Plata' ? 'plata' : m === 'Bronce' ? 'bronce' : 'otra'

export default function MiPerfil() {
  const { usuario, actualizarFoto } = useAuth()
  const [datos, setDatos] = useState<Datos>(VACIO)         // lo guardado
  const [borrador, setBorrador] = useState<Datos>(VACIO)   // lo que se está editando
  const [editando, setEditando] = useState(false)
  const [disciplinas, setDisciplinas] = useState<string[]>([])
  const [logros, setLogros] = useState<Logro[]>([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [msg, setMsg] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null)

  // --- Foto de perfil ---
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null)
  const [subiendoFoto, setSubiendoFoto] = useState(false)
  const inputFoto = useRef<HTMLInputElement>(null)

  async function cambiarFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    e.target.value = '' // permite elegir la misma imagen otra vez
    if (!archivo) return

    if (!TIPOS_FOTO.includes(archivo.type)) {
      setMsg({ tipo: 'danger', texto: 'La foto debe ser JPG, PNG o WEBP.' }); return
    }
    if (archivo.size > 2 * 1024 * 1024) {
      setMsg({ tipo: 'danger', texto: 'La foto no puede pesar más de 2 MB.' }); return
    }

    const url = URL.createObjectURL(archivo)
    setVistaPrevia(url) // se ve al instante mientras sube
    setSubiendoFoto(true); setMsg(null)
    try {
      const r = await subirFoto(archivo)
      actualizarFoto(r.foto) // actualiza Navbar, barra lateral y este perfil
      setMsg({ tipo: 'success', texto: 'Foto actualizada.' })
    } catch (err) {
      setMsg({ tipo: 'danger', texto: err instanceof Error ? err.message : 'No se pudo subir la foto.' })
    } finally {
      setVistaPrevia(null)
      URL.revokeObjectURL(url)
      setSubiendoFoto(false)
    }
  }

  useEffect(() => {
    Promise.all([api<PerfilApi>('/perfil'), api<Logro[]>('/logros')])
      .then(([r, l]) => {
        setDatos({
          departamento: r.departamento ?? 'La Paz', categoria: r.categoria ?? 'Juvenil',
          trayectoria: r.trayectoria ?? '', biografia: r.biografia ?? '', objetivos: r.objetivos ?? '',
        })
        setDisciplinas(r.disciplinas ?? [])
        setLogros(l)
      })
      .catch(() => setMsg({ tipo: 'danger', texto: 'No se pudo cargar tu perfil.' }))
      .finally(() => setCargando(false))
  }, [])

  const actual = editando ? borrador : datos
  const poner = (campo: keyof Datos) => (v: string) => setBorrador({ ...borrador, [campo]: v })
  const empezar = () => { setBorrador(datos); setMsg(null); setEditando(true) }

  async function guardar() {
    setMsg(null); setGuardando(true)
    try {
      await api('/perfil', { metodo: 'PUT', cuerpo: borrador })
      setDatos(borrador); setEditando(false)
      setMsg({ tipo: 'success', texto: 'Perfil guardado correctamente.' })
    } catch (err) {
      setMsg({ tipo: 'danger', texto: err instanceof Error ? err.message : 'Ocurrió un error.' })
    } finally { setGuardando(false) }
  }

  if (!usuario) return null
  if (cargando) return <p className="text-secondary">Cargando tu perfil...</p>

  const cuenta = (m: string) => logros.filter(l => l.medalla === m).length

  return (
    <>
      {msg && <Alert variant={msg.tipo} dismissible onClose={() => setMsg(null)}>{msg.texto}</Alert>}

      <div className="row g-4">
        <div className="col-lg-4">
          <aside className="tarjeta-perfil">
            <div style={{ position: 'relative', width: 'fit-content', margin: '0 auto' }}>
              <div
                className="anillo"
                style={{ cursor: 'pointer', opacity: subiendoFoto ? 0.6 : 1 }}
                onClick={() => inputFoto.current?.click()}
                title="Cambiar foto"
              >
                <Avatar nombre={usuario.nombre} foto={vistaPrevia ?? usuario.foto} tamano={110} />
              </div>
              <button
                type="button"
                aria-label="Cambiar foto de perfil"
                disabled={subiendoFoto}
                onClick={() => inputFoto.current?.click()}
                style={{
                  position: 'absolute', right: 0, bottom: 0, width: 34, height: 34,
                  borderRadius: '50%', background: '#c5f04a', color: '#1e1b4b',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '2px solid #fff', padding: 0,
                }}
              >
                <i className={subiendoFoto ? 'bi bi-hourglass-split' : 'bi bi-camera-fill'} />
              </button>
              <input ref={inputFoto} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={cambiarFoto} />
            </div>

            <h2>{usuario.nombre}</h2>
            <span className="correo">{usuario.correo}</span>
            <div className="chips justify-content-center mt-3">
              {disciplinas.map(d => <span className="chip" key={d}>{d}</span>)}
              <span className="chip suave">{datos.departamento}</span>
              <span className="chip suave">{datos.categoria}</span>
            </div>
            <Medallero oro={cuenta('Oro')} plata={cuenta('Plata')} bronce={cuenta('Bronce')} />
          </aside>
        </div>

        <div className="col-lg-8">
          <div className="panel mb-4">
            <div className="panel-cab">
              <h3>Sobre mí</h3>
              {editando ? (
                <div className="d-flex gap-2">
                  <Button variant="light" size="sm" onClick={() => setEditando(false)} disabled={guardando}>Cancelar</Button>
                  <Button size="sm" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar'}</Button>
                </div>
              ) : (
                <Button size="sm" onClick={empezar}><i className="bi bi-pencil me-1" />Editar perfil</Button>
              )}
            </div>

            <Campo etiqueta="Biografía" tipo="area" filas={4} editando={editando} valor={actual.biografia}
              onCambio={poner('biografia')} placeholder="Cuenta tu historia como deportista..." />
            <Campo etiqueta="Objetivos" tipo="area" filas={3} editando={editando} valor={actual.objetivos}
              onCambio={poner('objetivos')} placeholder="¿Qué quieres lograr en los próximos años?" />
            <Campo etiqueta="Trayectoria" tipo="area" filas={3} editando={editando} valor={actual.trayectoria}
              onCambio={poner('trayectoria')} placeholder="Clubes, entrenadores, años de práctica..." />
            <div className="fila-2">
              <Campo etiqueta="Departamento" tipo="select" opciones={DEPARTAMENTOS} editando={editando}
                valor={actual.departamento} onCambio={poner('departamento')} />
              <Campo etiqueta="Categoría" tipo="select" opciones={CATEGORIAS} editando={editando}
                valor={actual.categoria} onCambio={poner('categoria')} />
            </div>
          </div>

          <div className="panel">
            <h3>Mis logros</h3>
            {logros.length === 0 ? (
              <p className="text-secondary mb-0">Aún no tienes logros. Agrégalos en la sección Logros.</p>
            ) : (
              <ul className="logros-lista">
                {logros.slice(0, 5).map(l => (
                  <li key={l.id}>
                    <span className={'medalla ' + claseMedalla(l.medalla)}><i className="bi bi-award-fill" /></span>
                    <div className="flex-grow-1">
                      <b>{l.competencia}</b>
                      <small>{[l.medalla, l.anio].filter(Boolean).join(' · ')}</small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  )
}