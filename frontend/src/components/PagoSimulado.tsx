import { useState } from 'react'
import { Alert, Button, Spinner } from 'react-bootstrap'
import QRCode from 'react-qr-code'
import { useNavigate } from 'react-router-dom'
import Avatar from './Avatar'

interface Props {
  nombre: string
  foto: string | null
  monto: number
  accion: string
  onPagar: () => Promise<void>
  onExito: () => void
  onProcesando: (procesando: boolean) => void
}

export default function PagoSimulado({
  nombre, foto, monto, accion, onPagar, onExito, onProcesando,
}: Props) {
  const [procesando, setEstaProcesando] = useState(false)
  const [error, setError] = useState('')
  const parametrosRecibo = new URLSearchParams({
    nombre, monto: monto.toFixed(2), accion,
  })
  // El QR usa la URL pública (ngrok) para abrirse desde otro dispositivo.
  const reciboUrl = new URL(
    `/recibo?${parametrosRecibo}`,
    import.meta.env.VITE_PUBLIC_FRONTEND_URL || window.location.origin,
  )
  // Tras pagar se navega al recibo dentro de la misma pestaña.
  const reciboLocalUrl = `/recibo?${parametrosRecibo}`
  const navigate = useNavigate()

  async function pagar() {
    setError('')
    setEstaProcesando(true)
    onProcesando(true)
    let pagado = false
    try {
      await new Promise<void>(resolve => window.setTimeout(resolve, 3000))
      await onPagar()
      onExito()
      pagado = true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el pago.')
    } finally {
      setEstaProcesando(false)
      onProcesando(false)
    }
    // Solo se navega si el pago se registró; "Atrás" vuelve a la página anterior.
    if (pagado) navigate(reciboLocalUrl)
  }

  return (
    <>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="text-center">
        <div className="d-flex justify-content-center align-items-center gap-3">
          <Avatar nombre={nombre} foto={foto} tamano={64} />
          <div className="text-start">
            <b>{nombre}</b>
            <div className="text-secondary">Monto: Bs {monto.toFixed(2)}</div>
          </div>
        </div>
        <div className="d-flex justify-content-center my-4">
          <QRCode value={reciboUrl.toString()} size={176} aria-label="Código QR de recibo de pago simulado" />
        </div>
        <p className="small text-secondary">Código QR de demostración. No se realizará un cobro real.</p>
        <Button type="button" className="w-100" disabled={procesando} onClick={pagar}>
          {procesando ? (
            <><Spinner size="sm" animation="border" className="me-2" />Procesando pago...</>
          ) : `${accion} Bs ${monto.toFixed(2)}`}
        </Button>
      </div>
    </>
  )
}
