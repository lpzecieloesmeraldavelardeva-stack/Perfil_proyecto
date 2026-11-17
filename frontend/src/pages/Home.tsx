import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { api } from '../services/api'
import { foto } from '../services/Fotos'
import { useAuth } from '../hooks/useAuth'
import type { Disciplina } from '../types/usuarios'
import '../styles/portada.css'
import DeportistasDestacados from '../components/DeportistasDestacados'

interface Stats { deportistas: number; patrocinadores: number; ofertas: number; solicitudes: number }

const PASOS = [
  ['bi-person-vcard', '01', 'Crea tu perfil', 'El deportista cuenta su historia, sus logros y sus objetivos.'],
  ['bi-megaphone', '02', 'Publica lo que necesitas', 'Equipamiento, viajes, entrenamiento: pide el apoyo que te falta.'],
  ['bi-envelope-open', '03', 'Recibe ofertas', 'Los patrocinadores te encuentran y te envían su propuesta.'],
]

const FONDO = 'linear-gradient(135deg, #1e1b4b, #312e81 60%, #4338ca)'

function useContador(meta: number) {
  const [valor, setValor] = useState(0)
  useEffect(() => {
    if (!meta) { setValor(0); return }
    let actual = 0
    const paso = Math.max(1, Math.ceil(meta / 40))
    const t = setInterval(() => {
      actual = Math.min(meta, actual + paso)
      setValor(actual)
      if (actual >= meta) clearInterval(t)
    }, 40)
    return () => clearInterval(t)
  }, [meta])
  return valor
}

export default function Home() {
  const { abrir } = useAuth()
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([])
  const [stats, setStats] = useState<Stats>({ deportistas: 0, patrocinadores: 0, ofertas: 0, solicitudes: 0 })
  const [activa, setActiva] = useState(0)

  useEffect(() => {
    api<Disciplina[]>('/disciplinas').then(setDisciplinas).catch(() => {})
    api<Stats>('/estadisticas').then(setStats).catch(() => {})
  }, [])

  // La palabra gigante cambia de disciplina cada 4 segundos
  useEffect(() => {
    if (disciplinas.length < 2) return
    const t = setInterval(() => setActiva(a => (a + 1) % disciplinas.length), 4000)
    return () => clearInterval(t)
  }, [disciplinas.length])

  // Carrusel arrastrable
  const carrusel = useRef<HTMLDivElement>(null)
  const caja = useRef<HTMLDivElement>(null)
  const drag = useRef({ abajo: false, x: 0, left: 0 })
  const [cursor, setCursor] = useState({ x: 0, y: 0, ver: false })

  const alBajar = (e: MouseEvent) => { drag.current = { abajo: true, x: e.pageX, left: carrusel.current!.scrollLeft } }
  const alSoltar = () => { drag.current.abajo = false }
  const alMover = (e: MouseEvent) => {
    const r = caja.current!.getBoundingClientRect()
    setCursor({ x: e.clientX - r.left, y: e.clientY - r.top, ver: true })
    if (drag.current.abajo) carrusel.current!.scrollLeft = drag.current.left - (e.pageX - drag.current.x)
  }

  const dActiva = disciplinas[activa]
  const fondoPortada = (dActiva && foto(dActiva.nombre)) ?? foto('portada')
  const nDep = useContador(stats.deportistas)
  const nPat = useContador(stats.patrocinadores)
  const nSol = useContador(stats.solicitudes)
  const nOfe = useContador(stats.ofertas)

  return (
    <>
      <header className="portada" style={{ backgroundImage: fondoPortada
        ? `linear-gradient(135deg, rgba(30,27,75,.92), rgba(67,56,202,.7)), url(${fondoPortada})` : FONDO }}>
        {dActiva && <div className="palabra" key={dActiva.id}>{dActiva.nombre}</div>}
        <div className="container position-relative">
          <span className="etiqueta-vidrio"><i className="bi bi-geo-alt-fill" />Plataforma de apoyo deportivo en Bolivia</span>
          <h1>Impulsa el<span>talento boliviano</span></h1>
          <p className="lead my-4" style={{ maxWidth: 540 }}>
            Conectamos deportistas con patrocinadores para que ningún talento se quede sin apoyo.
          </p>
          <div className="d-flex gap-3 flex-wrap">
            <button className="btn btn-lima btn-lg" onClick={() => abrir('registro', 'deportista')}>Soy deportista <i className="bi bi-arrow-right ms-1" /></button>
            <button className="btn btn-outline-light btn-lg" onClick={() => abrir('registro', 'patrocinador')}>Soy patrocinador</button>
          </div>
          <div className="pildora">
            <div><b>{nDep}</b><small>Deportistas</small></div>
            <div><b>{nPat}</b><small>Patrocinadores</small></div>
            <div><b>{disciplinas.length}</b><small>Disciplinas</small></div>
          </div>
        </div>
      </header>

      <section className="seccion text-center">
        <div className="container">
          <h2 className="titulo-seccion">Elige tu disciplina</h2>
          <p className="intro">Empezamos con dos disciplinas y seguiremos sumando más.</p>
        </div>
        <div className="carrusel-caja" ref={caja}
             onMouseLeave={() => { alSoltar(); setCursor(c => ({ ...c, ver: false })) }}>
          <div className="carrusel" ref={carrusel} onMouseDown={alBajar} onMouseUp={alSoltar} onMouseMove={alMover}>
            {disciplinas.map(d => {
              const f = foto(d.nombre)
              return (
                <div key={d.id} className="disc" style={{ backgroundImage: f
                  ? `linear-gradient(to top, rgba(30,27,75,.92), rgba(30,27,75,.15)), url(${f})`
                  : 'linear-gradient(160deg, #6366f1, #312e81)' }}>
                  <span className="gigante">{d.nombre.slice(0, 3)}</span>
                  {d.tipo && <span className="etiqueta etiqueta-lima etq">{d.tipo}</span>}
                  <h3>{d.nombre}</h3>
                  <small>Deportistas y patrocinadores</small>
                </div>
              )
            })}
          </div>
          <div className={'cursor-arrastra' + (cursor.ver ? '' : ' oculto')} style={{ left: cursor.x, top: cursor.y }}>ARRASTRA</div>
        </div>
      </section>

      <section className="container seccion text-center">
        <h2 className="titulo-seccion mb-4">¿Cómo funciona?</h2>
        <div className="row g-4 text-start">
          {PASOS.map(([ico, n, t, d]) => (
            <div className="col-md-4" key={n}>
              <div className="paso-card">
                <div className="icono"><i className={'bi ' + ico} /></div>
                <div className="n">{n}</div><h3 className="h4 mt-2">{t}</h3><p className="mb-0">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <DeportistasDestacados />

      <section className="container py-4">
        <div className="escenario">
          <div className="texto">
            <h2>El deporte boliviano necesita aliados</h2>
            <p className="mb-2">Mira cómo crece nuestra comunidad día a día.</p>
            <button className="btn btn-lima" onClick={() => abrir('registro', 'deportista')}>Unirme ahora <i className="bi bi-arrow-right ms-1" /></button>
          </div>
          <div className="stats">
            <div><b>{nSol}</b>Solicitudes abiertas</div>
            <div><b>{nOfe}</b>Ofertas enviadas</div>
            <div><b>{nDep + nPat}</b>Miembros</div>
          </div>
        </div>
      </section>

      <footer className="pie text-center">
        <div className="container">Sistema de Apoyo a Deportistas Bolivianos</div>
      </footer>
    </>
  )
}