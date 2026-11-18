import { useEffect, useRef } from 'react'
import { Chart, registerables, type ChartConfiguration } from 'chart.js'

Chart.register(...registerables)
Chart.defaults.font.family = "'Inter', system-ui, sans-serif"
Chart.defaults.color = '#5b6478'

interface Props { id: string; titulo: string; subtitulo?: string; config: ChartConfiguration; alto?: number }

export default function TarjetaGrafico({ id, titulo, subtitulo, config, alto = 260 }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!lienzo.current) return
    const grafico = new Chart(lienzo.current, config)
    return () => grafico.destroy()
  }, [config])

  return (
    <div className="tarjeta-admin h-100" id={id}>
      <div className="tarjeta-cab">
        <h3>{titulo}</h3>
        {subtitulo && <small>{subtitulo}</small>}
      </div>
      <div style={{ height: alto, padding: '0 1.1rem 1.1rem' }}><canvas ref={lienzo} /></div>
    </div>
  )
}