import { useEffect, useMemo, useState } from 'react'
import type { ChartConfiguration } from 'chart.js'
import { api } from '../services/api'
import Avatar from './Avatar'
import Movimientos from './Movimientos'
import TarjetaGrafico from './TarjetaGrafico'
import '../styles/admin.css'

interface Resumen {
  usuarios: number; deportistas: number; patrocinadores: number; bloqueados: number
  solicitudes: { abiertas: number; total: number }
  ofertas: { pendientes: number; aceptadas: number; rechazadas: number; monto_aceptado: number }
  meses: { mes: string; total: number }[]
}
interface Actividad {
  totales: { accesos_hoy: number; usuarios_hoy: number; publicaciones: number; comentarios: number; donado: number }
  accesos: { dia: string; total: number; usuarios: number }[]
  donaciones: { mes: string; total: number }[]
  solicitudes_por_estado: { estado: string; total: number }[]
  solicitudes_por_disciplina: { nombre: string; total: number }[]
  mas_activos: { id: number; nombre: string; rol: string; foto: string | null; accesos: number; publicaciones: number; comentarios: number; donaciones: number; puntos: number }[]
}

const MARINO = '#15336B', CORAL = '#E8573A', MOSTAZA = '#F2A31F', AZUL = '#1D4086', VERDE = '#2FB344', ROJO = '#D63939'
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const mesCorto = (m: string) => MESES[Number(m.slice(5)) - 1]
const sinLeyenda = { legend: { display: false } }

function Cuerpo({ r, a }: { r: Resumen; a: Actividad }) {
  const accesos = useMemo(() => ({
    type: 'line',
    data: {
      labels: a.accesos.map(x => x.dia.slice(8) + '/' + x.dia.slice(5, 7)),
      datasets: [
        { label: 'Inicios de sesión', data: a.accesos.map(x => x.total), borderColor: CORAL, backgroundColor: 'rgba(232,87,58,.12)', fill: true, tension: .35 },
        { label: 'Usuarios distintos', data: a.accesos.map(x => x.usuarios), borderColor: MARINO, tension: .35 },
      ],
    },
    options: { maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
  }) as ChartConfiguration, [a])

  const disciplinas = useMemo(() => ({
    type: 'doughnut',
    data: {
      labels: a.solicitudes_por_disciplina.map(x => x.nombre),
      datasets: [{ data: a.solicitudes_por_disciplina.map(x => x.total), backgroundColor: [CORAL, MARINO, MOSTAZA, AZUL, VERDE] }],
    },
    options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
  }) as ChartConfiguration, [a])

  const estados = useMemo(() => ({
    type: 'bar',
    data: {
      labels: a.solicitudes_por_estado.map(x => x.estado),
      datasets: [{ data: a.solicitudes_por_estado.map(x => x.total), backgroundColor: [VERDE, MOSTAZA, ROJO, AZUL] }],
    },
    options: { maintainAspectRatio: false, plugins: sinLeyenda, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
  }) as ChartConfiguration, [a])

  const registros = useMemo(() => ({
    type: 'line',
    data: { labels: r.meses.map(m => mesCorto(m.mes)), datasets: [{ data: r.meses.map(m => m.total), borderColor: MARINO, backgroundColor: 'rgba(21,51,107,.10)', fill: true, tension: .35 }] },
    options: { maintainAspectRatio: false, plugins: sinLeyenda, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
  }) as ChartConfiguration, [r])

  const donaciones = useMemo(() => ({
    type: 'bar',
    data: { labels: a.donaciones.map(m => mesCorto(m.mes)), datasets: [{ data: a.donaciones.map(m => m.total), backgroundColor: MOSTAZA, borderRadius: 6 }] },
    options: { maintainAspectRatio: false, plugins: sinLeyenda, scales: { y: { beginAtZero: true } } },
  }) as ChartConfiguration, [a])

  const kpis: [string, string, string | number][] = [
    ['bi-people', 'Usuarios', r.usuarios],
    ['bi-person-arms-up', 'Deportistas', r.deportistas],
    ['bi-building', 'Patrocinadores', r.patrocinadores],
    ['bi-box-arrow-in-right', 'Accesos hoy', a.totales.accesos_hoy],
    ['bi-megaphone', 'Solicitudes abiertas', r.solicitudes.abiertas],
    ['bi-cash-coin', 'Donado (Bs)', a.totales.donado.toLocaleString('es-BO')],
  ]

  return (
    <>
      <div className="kpi-grid mb-4">
        {kpis.map(([ico, t, v]) => <div className="kpi" key={t}><i className={'bi ' + ico} /><small>{t}</small><b>{v}</b></div>)}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8"><TarjetaGrafico id="grafico-accesos" titulo="Inicios de sesión" subtitulo="Últimos 14 días" config={accesos} /></div>
        <div className="col-lg-4"><TarjetaGrafico id="grafico-disciplinas" titulo="Solicitudes por disciplina" config={disciplinas} /></div>
      </div>
      <div className="row g-4 mb-4">
        <div className="col-lg-4"><TarjetaGrafico id="grafico-estados" titulo="Estado de las solicitudes" config={estados} /></div>
        <div className="col-lg-4"><TarjetaGrafico id="grafico-usuarios" titulo="Registros por mes" config={registros} /></div>
        <div className="col-lg-4"><TarjetaGrafico id="grafico-donaciones" titulo="Donaciones por mes (Bs)" config={donaciones} /></div>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="tarjeta-admin h-100">
            <div className="tarjeta-cab"><h3>Usuarios más activos</h3><small>Accesos, publicaciones, comentarios y donaciones</small></div>
            <ul className="ranking">
              {a.mas_activos.length === 0 && <li className="text-secondary">Aún no hay actividad.</li>}
              {a.mas_activos.map((u, i) => (
                <li key={u.id}>
                  <span className="pos">{i + 1}</span>
                  <Avatar nombre={u.nombre} foto={u.foto} tamano={36} />
                  <div className="datos"><b>{u.nombre}</b><br /><small>{u.rol} · {u.accesos} accesos · {u.publicaciones} pub. · {u.comentarios} com.</small></div>
                  <span className="puntos">{u.puntos} pts</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="tarjeta-admin h-100">
            <div className="tarjeta-cab"><h3>Últimos movimientos</h3></div>
            <div style={{ padding: '0 1.1rem 1rem' }}><Movimientos limite={8} /></div>
          </div>
        </div>
      </div>
    </>
  )
}

export default function AdminResumen() {
  const [r, setR] = useState<Resumen | null>(null)
  const [a, setA] = useState<Actividad | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api<Resumen>('/admin/resumen'), api<Actividad>('/admin/actividad')])
      .then(([x, y]) => { setR(x); setA(y) })
      .catch(e => setError(e instanceof Error ? e.message : 'No se pudo cargar.'))
  }, [])

  if (error) return <div className="alert alert-danger">{error}</div>
  if (!r || !a) return <p className="text-secondary">Cargando estadísticas...</p>
  return <Cuerpo r={r} a={a} />
}