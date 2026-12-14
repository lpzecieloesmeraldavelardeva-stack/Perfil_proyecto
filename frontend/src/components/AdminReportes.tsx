import { Fragment, useEffect, useState } from 'react'
import { Alert, Badge, Button, Form, Tab, Table, Tabs } from 'react-bootstrap'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx-js-style'
import { api } from '../services/api'
import { bs } from '../utils/formato'
import Avatar from './Avatar'

interface Reporte {
  id: number
  tipo_reporte: string
  fecha_generacion: string
}

interface Transaccion {
  id: string
  fecha: string | null
  patrocinador: string
  deportista: string
  monto: number
  tipo: string
  estado: string
}

interface ReporteDeportista {
  id: number
  nombre: string
  foto: string | null
  disciplina: string
  disciplinas: string[]
  departamento: string | null
  categoria: string | null
  biografia: string | null
  objetivos: string | null
  trayectoria: string | null
  total_recaudado: number
  total_donaciones: number
  total_ofertas_completadas: number
  recibio_apoyo: boolean
  estado: string
  fecha: string | null
  logros: { competencia: string; medalla: string | null; anio: number | null }[]
  registros: {
    id: number; disciplina: string; competencia: string; evento: string | null; fecha: string
    partidos: number | null; goles: number | null; asistencias: number | null
    marca: string | null; unidad: string | null; puesto: number | null
  }[]
  estadisticas_futbol: { partidos: number; goles: number; asistencias: number; registros: number } | null
}

const COLUMNAS_TRANSACCIONES = [
  'Fecha de la donación/oferta',
  'Nombre del Patrocinador',
  'Nombre del Deportista',
  'Monto (Bs)',
  'Tipo de transacción',
  'Estado',
]
const NOMBRES_TIPO_REPORTE: Record<string, string> = {
  general: 'Resumen general',
  usuarios: 'Usuarios por rol',
  solicitudes: 'Solicitudes por estado',
  ofertas: 'Ofertas por estado',
  donaciones: 'Resumen de donaciones',
}
const FECHA_REPORTE = new Intl.DateTimeFormat('es-BO', { dateStyle: 'short' })
const MONEDA = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function fechaLocal(fecha: string | null) {
  return fecha ? FECHA_REPORTE.format(new Date(fecha)) : '—'
}

function fechaTransaccion(fecha: string | null) {
  return fecha ? fechaLocal(fecha) : 'No registrada'
}

function normalizar(valor: string) {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-BO')
}

function logoDataUrl() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="480" height="120" viewBox="0 0 480 120">
      <rect x="2" y="2" width="116" height="116" rx="24" fill="#172b4d"/>
      <path d="M37 24h46v10h15v14c0 25-13 42-31 50v9h22v11H31v-11h22v-9C35 90 22 73 22 48V34h15zm-15 20v5c0 15 7 26 21 32-4-7-6-18-6-32v-5zm76 0v5c0 15-7 26-21 32 4-7 6-18 6-32v-5z" fill="#f3c64e"/>
      <text x="142" y="72" font-family="Arial, sans-serif" font-size="35" font-weight="700" fill="#172b4d">Apoyo Deportivo</text>
    </svg>
  `
  const imagen = new Image()
  const lienzo = document.createElement('canvas')
  lienzo.width = 480
  lienzo.height = 120
  const contexto = lienzo.getContext('2d')
  if (!contexto) throw new Error('No se pudo preparar el logo para el PDF.')
  return new Promise<string>((resolve, reject) => {
    imagen.onload = () => {
      contexto.drawImage(imagen, 0, 0)
      resolve(lienzo.toDataURL('image/png'))
    }
    imagen.onerror = () => reject(new Error('No se pudo cargar el logo del reporte.'))
    imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}

export default function AdminReportes() {
  const [reportes, setReportes] = useState<Reporte[]>([])
  const [transacciones, setTransacciones] = useState<Transaccion[]>([])
  const [deportistas, setDeportistas] = useState<ReporteDeportista[]>([])
  const [disciplina, setDisciplina] = useState<'futbol' | 'atletismo'>('futbol')
  const [busqueda, setBusqueda] = useState('')
  const [apoyo, setApoyo] = useState('')
  const [categoria, setCategoria] = useState('')
  const [region, setRegion] = useState('')
  const [detalle, setDetalle] = useState<number | null>(null)
  const [cargandoTransacciones, setCargandoTransacciones] = useState(true)
  const [cargandoDetalle, setCargandoDetalle] = useState(true)
  const [error, setError] = useState('')

  async function cargar() {
    try { setReportes(await api<Reporte[]>('/admin/reportes')) }
    catch (err) { setError(err instanceof Error ? err.message : 'No se pudieron cargar los reportes.') }
  }

  useEffect(() => {
    let activo = true
    api<Transaccion[]>('/admin/reportes/transacciones')
      .then(datos => {
        if (activo) setTransacciones(datos)
      })
      .catch(err => {
        if (activo) setError(err instanceof Error ? err.message : 'No se pudo cargar el historial global de transacciones.')
      })
      .finally(() => {
        if (activo) setCargandoTransacciones(false)
      })
    return () => { activo = false }
  }, [])

  useEffect(() => {
    let activo = true
    setCargandoDetalle(true)
    api<ReporteDeportista[]>('/admin/reportes/deportistas')
      .then(datos => {
        if (activo) setDeportistas(datos)
      })
      .catch(err => {
        if (activo) setError(err instanceof Error ? err.message : 'No se pudo cargar el detalle por deportista.')
      })
      .finally(() => {
        if (activo) setCargandoDetalle(false)
      })
    return () => { activo = false }
  }, [])

  useEffect(() => {
    void cargar()
  }, [])

  const deportistasObjetivo = deportistas.filter(deportista =>
    deportista.disciplinas.some(nombre => ['futbol', 'atletismo'].includes(normalizar(nombre))),
  )
  const deportistasDeDisciplina = deportistasObjetivo.filter(deportista =>
    deportista.disciplinas.some(nombre => normalizar(nombre) === disciplina),
  )
  const categorias = [...new Set(deportistasDeDisciplina.map(d => d.categoria).filter((valor): valor is string => Boolean(valor)))]
    .sort((a, b) => a.localeCompare(b, 'es-BO'))
  const regiones = [...new Set(deportistasDeDisciplina.map(d => d.departamento).filter((valor): valor is string => Boolean(valor)))]
    .sort((a, b) => a.localeCompare(b, 'es-BO'))
  const termino = normalizar(busqueda.trim())
  const deportistasFiltrados = deportistasDeDisciplina.filter(deportista =>
    (!termino || normalizar(deportista.nombre).includes(termino))
    && (!categoria || deportista.categoria === categoria)
    && (!region || deportista.departamento === region)
    && (!apoyo || deportista.recibio_apoyo === (apoyo === 'con')),
  )
  const totalRecaudado = deportistasObjetivo.reduce((total, d) => total + d.total_recaudado, 0)
  const atletasConApoyo = deportistasObjetivo.filter(d => d.recibio_apoyo).length
  const nombreDisciplina = disciplina === 'futbol' ? 'Fútbol' : 'Atletismo'
  const filtrosAplicados = [
    `Disciplina: ${nombreDisciplina}`,
    busqueda.trim() && `Nombre: ${busqueda.trim()}`,
    categoria && `Categoría: ${categoria}`,
    region && `Región: ${region}`,
    apoyo && `Apoyo: ${apoyo === 'con' ? 'registrado' : 'sin registrar'}`,
  ].filter(Boolean).join(' · ')

  function filasTransacciones(): (string | number)[][] {
    return transacciones.map(transaccion => [
      fechaTransaccion(transaccion.fecha),
      transaccion.patrocinador,
      transaccion.deportista,
      transaccion.monto,
      transaccion.tipo,
      transaccion.estado,
    ])
  }

  function descargarExcelTransacciones() {
    try {
      const hoja = XLSX.utils.aoa_to_sheet([
        COLUMNAS_TRANSACCIONES,
        ...filasTransacciones(),
      ])
      hoja['!cols'] = [
        { wch: 25 }, { wch: 30 }, { wch: 30 },
        { wch: 18 }, { wch: 34 }, { wch: 18 },
      ]
      hoja['!rows'] = [{ hpt: 28 }]
      const estiloEncabezado = {
        font: { bold: true, color: { rgb: 'FFFFFF' } },
        fill: { fgColor: { rgb: '172B4D' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      }
      COLUMNAS_TRANSACCIONES.forEach((_, columna) => {
        const celda = hoja[XLSX.utils.encode_cell({ r: 0, c: columna })]
        if (celda) celda.s = estiloEncabezado
      })
      for (let fila = 1; fila <= transacciones.length; fila++) {
        const celda = hoja[XLSX.utils.encode_cell({ r: fila, c: 3 })]
        if (celda) celda.z = '"Bs" #,##0.00'
      }
      const libro = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(libro, hoja, 'Transacciones')
      XLSX.writeFile(libro, `reporte-transacciones-${new Date().toISOString().slice(0, 10)}.xlsx`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo descargar el Excel de transacciones.')
    }
  }

  async function descargarPdfTransacciones() {
    try {
      setError('')
      const documento = new jsPDF({ orientation: 'landscape' })
      documento.addImage(await logoDataUrl(), 'PNG', 14, 10, 72, 18)
      documento.setFont('helvetica', 'bold')
      documento.setFontSize(19)
      documento.text('Reporte consolidado de transacciones', 14, 38)
      documento.setFont('helvetica', 'normal')
      documento.setFontSize(9)
      documento.text(
        `Fecha de generación: ${fechaLocal(new Date().toISOString())}`,
        documento.internal.pageSize.getWidth() - 14,
        20,
        { align: 'right' },
      )
      autoTable(documento, {
        startY: 46,
        head: [COLUMNAS_TRANSACCIONES],
        body: transacciones.map(transaccion => [
          fechaTransaccion(transaccion.fecha),
          transaccion.patrocinador,
          transaccion.deportista,
          `Bs ${MONEDA.format(transaccion.monto)}`,
          transaccion.tipo,
          transaccion.estado,
        ]),
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [23, 43, 77], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 247, 250] },
      })
      const paginas = documento.getNumberOfPages()
      for (let pagina = 1; pagina <= paginas; pagina++) {
        documento.setPage(pagina)
        const ancho = documento.internal.pageSize.getWidth()
        const alto = documento.internal.pageSize.getHeight()
        documento.setDrawColor(210, 216, 226)
        documento.line(14, alto - 13, ancho - 14, alto - 13)
        documento.setFontSize(8)
        documento.setTextColor(95, 105, 120)
        documento.text(`Página ${pagina} de ${paginas}`, ancho - 14, alto - 7, { align: 'right' })
      }
      documento.save(`reporte-transacciones-${new Date().toISOString().slice(0, 10)}.pdf`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo descargar el PDF de transacciones.')
    }
  }

  function filasExportacion(): (string | number)[][] {
    return deportistasFiltrados.map(d => [
      d.foto ? 'Registrada' : 'No registrada',
      d.nombre,
      d.disciplina,
      d.categoria || 'Sin dato',
      d.departamento || 'Sin dato',
      d.recibio_apoyo ? 'Con apoyo registrado' : 'Sin apoyo registrado',
      d.total_recaudado,
      fechaLocal(d.fecha),
    ])
  }

  function descargarExcel() {
    const filaEncabezadoDetalle = 10
    const hoja = XLSX.utils.aoa_to_sheet([
      ['Reporte gerencial de deportistas'],
      ['Fecha de generación', new Date().toLocaleString('es-BO')],
      ['Cobertura', 'Fútbol y atletismo'],
      ['Filtros aplicados', filtrosAplicados],
      [],
      ['Indicador', 'Valor'],
      ['Total de atletas (Fútbol y Atletismo)', deportistasObjetivo.length],
      ['Total recaudado general (Bs)', totalRecaudado],
      ['Atletas con apoyo registrado', atletasConApoyo],
      [],
      ['Foto registrada', 'Nombre', 'Disciplina', 'Categoría', 'Región', 'Estado de apoyo', 'Total recaudado (Bs)', 'Fecha de registro'],
      ...filasExportacion(),
    ])
    hoja['!cols'] = [
      { wch: 36 }, { wch: 28 }, { wch: 22 }, { wch: 18 },
      { wch: 20 }, { wch: 25 }, { wch: 22 }, { wch: 20 },
    ]
    hoja['!rows'] = [{ hpt: 30 }]
    const estiloEncabezado = {
      font: { bold: true, color: { rgb: 'FFFFFF' } },
      fill: { fgColor: { rgb: '172B4D' } },
      alignment: { horizontal: 'center', vertical: 'center' },
    }
    const estiloTitulo = { font: { bold: true, color: { rgb: '172B4D' }, sz: 16 } }
    const titulo = hoja[XLSX.utils.encode_cell({ r: 0, c: 0 })]
    if (titulo) titulo.s = estiloTitulo
    for (const fila of [5, filaEncabezadoDetalle]) {
      for (let columna = 0; columna < (fila === 5 ? 2 : 8); columna++) {
        const celda = hoja[XLSX.utils.encode_cell({ r: fila, c: columna })]
        if (celda) celda.s = estiloEncabezado
      }
    }
    hoja['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }]
    for (const fila of [7, ...Array.from({ length: deportistasFiltrados.length }, (_, i) => filaEncabezadoDetalle + 1 + i)]) {
      const celda = hoja[XLSX.utils.encode_cell({ r: fila, c: fila === 7 ? 1 : 6 })]
      if (celda) celda.z = '"Bs" #,##0.00'
    }
    const libro = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(libro, hoja, 'Reporte gerencial')
    XLSX.writeFile(libro, `reporte-gerencial-deportistas-${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  async function descargarPdf() {
    try {
      setError('')
      const documento = new jsPDF({ orientation: 'landscape' })
      documento.addImage(await logoDataUrl(), 'PNG', 14, 10, 72, 18)
      documento.setFont('helvetica', 'bold')
      documento.setFontSize(19)
      documento.text('Reporte Gerencial de Deportistas', 14, 38)
      documento.setFont('helvetica', 'normal')
      documento.setFontSize(9)
      documento.text(
        `Fecha de generación: ${fechaLocal(new Date().toISOString())}`,
        documento.internal.pageSize.getWidth() - 14,
        20,
        { align: 'right' },
      )
      const anchoPagina = documento.internal.pageSize.getWidth()
      const textoFiltros = documento.splitTextToSize(
        `${filtrosAplicados} · Totales generales para fútbol y atletismo`,
        anchoPagina - 28,
      )
      documento.text(textoFiltros, 14, 44)
      const yKpis = 48 + (textoFiltros.length - 1) * 4
      const anchoTarjeta = (anchoPagina - 28 - 12) / 3
      const kpis = [
        ['Total de atletas (Fútbol y Atletismo)', String(deportistasObjetivo.length)],
        ['Total recaudado general', `Bs ${MONEDA.format(totalRecaudado)}`],
        ['Atletas con apoyo registrado', String(atletasConApoyo)],
      ]
      kpis.forEach(([etiqueta, valor], indice) => {
        const x = 14 + indice * (anchoTarjeta + 6)
        documento.setFillColor(245, 247, 250)
        documento.setDrawColor(220, 226, 234)
        documento.roundedRect(x, yKpis, anchoTarjeta, 18, 2, 2, 'FD')
        documento.setFontSize(8)
        documento.setTextColor(95, 105, 120)
        documento.text(etiqueta, x + 4, yKpis + 6)
        documento.setFont('helvetica', 'bold')
        documento.setFontSize(13)
        documento.setTextColor(23, 43, 77)
        documento.text(valor, x + 4, yKpis + 14)
        documento.setFont('helvetica', 'normal')
      })
      const filasPdf = filasExportacion().map(([foto, nombre, disciplina, categoria, region, estado, total, fecha]) => [
        foto,
        nombre,
        disciplina,
        categoria,
        region,
        estado,
        `Bs ${MONEDA.format(Number(total))}`,
        fecha,
      ])
      autoTable(documento, {
        startY: yKpis + 23,
        head: [['Foto registrada', 'Nombre', 'Disciplina', 'Categoría', 'Región', 'Estado de apoyo', 'Total recaudado (Bs)', 'Fecha de registro']],
        body: filasPdf,
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [23, 43, 77], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 247, 250] },
      })
      const paginas = documento.getNumberOfPages()
      for (let pagina = 1; pagina <= paginas; pagina++) {
        documento.setPage(pagina)
        const ancho = documento.internal.pageSize.getWidth()
        const alto = documento.internal.pageSize.getHeight()
        documento.setDrawColor(210, 216, 226)
        documento.line(14, alto - 13, ancho - 14, alto - 13)
        documento.setFontSize(8)
        documento.setTextColor(95, 105, 120)
        documento.text(`Página ${pagina} de ${paginas}`, ancho - 14, alto - 7, { align: 'right' })
      }
      documento.save(`reporte-gerencial-deportistas-${new Date().toISOString().slice(0, 10)}.pdf`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo descargar el PDF.')
    }
  }

  return (
    <>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      <div className="kpi-grid mb-4">
        <div className="kpi"><i className="bi bi-person-arms-up" /><small>Total de atletas (Fútbol y Atletismo)</small>
          <b>{cargandoDetalle ? '—' : deportistasObjetivo.length}</b></div>
        <div className="kpi"><i className="bi bi-cash-coin" /><small>Total recaudado general</small>
          <b>{cargandoDetalle ? '—' : bs(totalRecaudado)}</b></div>
        <div className="kpi"><i className="bi bi-heart-fill" /><small>Atletas con apoyo registrado</small>
          <b>{cargandoDetalle ? '—' : atletasConApoyo}</b></div>
      </div>
      <p className="small text-secondary mt-n3 mb-4">
        Los totales abarcan fútbol y atletismo. El apoyo registrado se calcula con donaciones y ofertas completadas.
      </p>
      <div className="panel mb-4">
        <div className="panel-cab flex-wrap">
          <div>
            <h3>Resumen general de transacciones</h3>
            <small className="text-secondary">Donaciones registradas y ofertas de patrocinio del sistema.</small>
          </div>
          <div className="d-flex gap-2">
            <Button variant="outline-primary" onClick={() => void descargarPdfTransacciones()}
              disabled={cargandoTransacciones || transacciones.length === 0}>
              <i className="bi bi-file-earmark-pdf me-1" />Descargar PDF
            </Button>
            <Button variant="outline-success" onClick={descargarExcelTransacciones}
              disabled={cargandoTransacciones || transacciones.length === 0}>
              <i className="bi bi-file-earmark-spreadsheet me-1" />Descargar Excel
            </Button>
          </div>
        </div>
        {cargandoTransacciones ? (
          <p className="text-secondary">Cargando historial de transacciones...</p>
        ) : transacciones.length === 0 ? (
          <p className="text-secondary mb-0">No hay donaciones u ofertas registradas.</p>
        ) : (
          <Table responsive hover className="mb-0 align-middle">
            <thead>
              <tr>{COLUMNAS_TRANSACCIONES.map(columna => <th key={columna}>{columna}</th>)}</tr>
            </thead>
            <tbody>
              {transacciones.map(transaccion => (
                <tr key={transaccion.id}>
                  <td>{fechaTransaccion(transaccion.fecha)}</td>
                  <td>{transaccion.patrocinador}</td>
                  <td>{transaccion.deportista}</td>
                  <td><b>{bs(transaccion.monto)}</b></td>
                  <td>{transaccion.tipo}</td>
                  <td><Badge bg={transaccion.estado === 'Completada' ? 'success' : 'warning'} text={transaccion.estado === 'Completada' ? undefined : 'dark'}>
                    {transaccion.estado}
                  </Badge></td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>

      <div className="panel mb-4">
        <div className="panel-cab flex-wrap">
          <div>
            <h3>Detalle por deportista</h3>
            <small className="text-secondary">Datos de perfiles, competencias y aportes registrados en la plataforma.</small>
          </div>
          <div className="d-flex gap-2">
            <Button variant="outline-primary" onClick={() => void descargarPdf()}
              disabled={cargandoDetalle || deportistasObjetivo.length === 0}>
              <i className="bi bi-file-earmark-pdf me-1" />PDF
            </Button>
            <Button variant="outline-success" onClick={descargarExcel}
              disabled={cargandoDetalle || deportistasObjetivo.length === 0}>
              <i className="bi bi-file-earmark-spreadsheet me-1" />Excel
            </Button>
          </div>
        </div>
        <Tabs
          activeKey={disciplina}
          className="mb-3"
          onSelect={key => {
            if (key === 'futbol' || key === 'atletismo') {
              setDisciplina(key)
              setCategoria('')
              setRegion('')
              setDetalle(null)
            }
          }}
        >
          <Tab eventKey="futbol" title="Fútbol" />
          <Tab eventKey="atletismo" title="Atletismo" />
        </Tabs>
        <div className="d-flex flex-wrap gap-2 mb-3">
          <Form.Control style={{ maxWidth: 250 }} placeholder="Buscar deportista..." maxLength={150}
            value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          <Form.Select style={{ maxWidth: 200 }} value={categoria} onChange={e => setCategoria(e.target.value)}>
            <option value="">Todas las categorías</option>
            {categorias.map(opcion => <option key={opcion} value={opcion}>{opcion}</option>)}
          </Form.Select>
          <Form.Select style={{ maxWidth: 200 }} value={region} onChange={e => setRegion(e.target.value)}>
            <option value="">Todas las regiones</option>
            {regiones.map(opcion => <option key={opcion} value={opcion}>{opcion}</option>)}
          </Form.Select>
          <Form.Select style={{ maxWidth: 200 }} value={apoyo} onChange={e => setApoyo(e.target.value)}>
            <option value="">Todos los estados de apoyo</option>
            <option value="con">Con apoyo registrado</option>
            <option value="sin">Sin apoyo registrado</option>
          </Form.Select>
        </div>
        {cargandoDetalle ? (
          <p className="text-secondary">Cargando detalle de deportistas...</p>
        ) : deportistasFiltrados.length === 0 ? (
          <p className="text-secondary mb-0">No hay deportistas que coincidan con los filtros de {nombreDisciplina}.</p>
        ) : (
          <Table responsive hover className="mb-0 align-middle">
            <thead>
              <tr>
                <th>Foto</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Región</th>
                <th>Estado de apoyo</th>
                <th>Total recaudado</th>
                <th>Fecha de registro</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {deportistasFiltrados.map(d => (
                <Fragment key={d.id}>
                  <tr>
                    <td><Avatar nombre={d.nombre} foto={d.foto} tamano={38} /></td>
                    <td><b>{d.nombre}</b></td>
                    <td>{d.categoria || '—'}</td>
                    <td>{d.departamento || '—'}</td>
                    <td><Badge bg={d.recibio_apoyo ? 'success' : 'secondary'}>
                      {d.recibio_apoyo ? 'Con apoyo registrado' : 'Sin apoyo registrado'}
                    </Badge></td>
                    <td><b>{bs(d.total_recaudado)}</b></td>
                    <td>{fechaLocal(d.fecha)}</td>
                    <td><Button size="sm" variant="outline-primary"
                      onClick={() => setDetalle(actual => actual === d.id ? null : d.id)}>
                      {detalle === d.id ? 'Ocultar' : 'Ver'}
                    </Button></td>
                  </tr>
                  {detalle === d.id && (
                    <tr>
                      <td colSpan={8}>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <b>Perfil deportivo</b>
                            <p className="small text-secondary mb-1">
                              {[d.categoria, d.departamento].filter(Boolean).join(' · ') || 'Sin datos de categoría o departamento'}
                            </p>
                            {d.biografia && <p className="small mb-1">{d.biografia}</p>}
                            {d.objetivos && <p className="small mb-1"><b>Objetivos:</b> {d.objetivos}</p>}
                            {d.trayectoria && <p className="small mb-1"><b>Trayectoria:</b> {d.trayectoria}</p>}
                            <p className="small mb-0">
                              Donaciones: {bs(d.total_donaciones)} · Ofertas completadas: {bs(d.total_ofertas_completadas)}
                            </p>
                          </div>
                          <div className="col-md-6">
                            <b>Rendimiento deportivo registrado</b>
                            {d.estadisticas_futbol && (
                              <p className="small mb-1">
                                Fútbol: {d.estadisticas_futbol.partidos} partidos · {d.estadisticas_futbol.goles} goles · {d.estadisticas_futbol.asistencias} asistencias
                              </p>
                            )}
                            {d.registros.length === 0 ? (
                              <p className="small text-secondary mb-0">No hay resultados deportivos registrados para este filtro.</p>
                            ) : (
                              <ul className="small mb-0 ps-3">
                                {d.registros.map(r => (
                                  <li key={r.id}>
                                    {r.fecha} · {r.disciplina} · {r.competencia}
                                    {r.evento ? ` · ${r.evento}` : ''}
                                    {r.marca ? ` · ${r.marca} ${r.unidad}` : ''}
                                    {r.partidos !== null ? ` · ${r.partidos} partidos, ${r.goles ?? 0} goles, ${r.asistencias ?? 0} asistencias` : ''}
                                    {r.puesto ? ` · puesto ${r.puesto}` : ''}
                                  </li>
                                ))}
                              </ul>
                            )}
                            {d.logros.length > 0 && <p className="small mt-2 mb-0"><b>Logros:</b> {d.logros.map(l =>
                              `${l.competencia}${l.medalla ? ` (${l.medalla})` : ''}${l.anio ? `, ${l.anio}` : ''}`,
                            ).join(' · ')}</p>}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </Table>
        )}
      </div>

      <div className="tarjeta-admin">
        <div className="tarjeta-cab"><h3>Historial de reportes</h3></div>
        {reportes.length === 0 ? (
          <p className="text-secondary px-3 pb-3 mb-0">Aún no has generado reportes.</p>
        ) : (
          <ul className="mov-lista px-3 pb-3">
            {reportes.map(r => (
              <li key={r.id}>
                <span className="mov-ico"><i className="bi bi-file-earmark-bar-graph" /></span>
                <div className="flex-grow-1"><b>{NOMBRES_TIPO_REPORTE[r.tipo_reporte] ?? r.tipo_reporte}</b>
                  <small>{new Date(r.fecha_generacion).toLocaleString('es-BO')}</small></div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
