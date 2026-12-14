import { useState } from 'react'
import { Alert, Button, Spinner } from 'react-bootstrap'
import QRCode from 'react-qr-code'
import Avatar from './Avatar'

interface Props {
  codigo: string
  nombre: string
  foto: string | null
  monto: number
  accion: string
  onPagar: () => Promise<void>
  onExito: () => void
  onProcesando: (procesando: boolean) => void
}

export default function PagoSimulado({
  codigo, nombre, foto, monto, accion, onPagar, onExito, onProcesando,
}: Props) {
  const [procesando, setEstaProcesando] = useState(false)
  const [error, setError] = useState('')

  async function pagar() {
    setError('')
    setEstaProcesando(true)
    onProcesando(true)
    try {
      await new Promise<void>(resolve => window.setTimeout(resolve, 3000))
      await onPagar()
      onExito()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el pago.')
    } finally {
      setEstaProcesando(false)
      onProcesando(false)
    }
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
          <QRCode value={codigo} size={176} aria-label="Código QR de pago simulado" />
        </div>
        <p className="small text-secondary">Código QR ficticio para la demostración. No se realizará un cobro real.</p>
        <Button type="button" className="w-100" disabled={procesando} onClick={pagar}>
          {procesando ? (
            <><Spinner size="sm" animation="border" className="me-2" />Procesando pago...</>
          ) : `${accion} Bs ${monto.toFixed(2)}`}
        </Button>
      </div>
    </>
  )
}
