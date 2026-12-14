import { useState, type FormEvent } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'
import { api } from '../services/api'
import { bs } from '../utils/formato'
import PagoSimulado from './PagoSimulado'

interface Props {
  id: number; nombre: string; foto: string | null; meta: number; recaudado: number
  onCerrar: () => void; onHecho: (recaudado: number, donantes: number) => void
  onExito: () => void
}
const MONTOS = [20, 50, 100, 200]

export default function DonarModal({ id, nombre, foto, meta, recaudado, onCerrar, onHecho, onExito }: Props) {
  const [monto, setMonto] = useState('50')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [procesando, setProcesando] = useState(false)

  function continuar(e: FormEvent) {
    e.preventDefault()
    setError('')
    setConfirmando(true)
  }

  async function pagar() {
    const r = await api<{ recaudado: number; donantes: number }>(`/publicaciones/${id}/donar`, {
      metodo: 'POST', cuerpo: { monto: Number(monto), mensaje: mensaje || null },
    })
    onHecho(r.recaudado, r.donantes)
  }

  return (
    <Modal show onHide={() => { if (!procesando) onCerrar() }} backdrop={procesando ? 'static' : true}
      keyboard={!procesando} centered>
      <Modal.Header closeButton={!procesando}>
        <Modal.Title>{confirmando ? 'Confirmar pago' : `Apoyar a ${nombre}`}</Modal.Title>
      </Modal.Header>
      {confirmando ? (
        <>
          <Modal.Body>
            <PagoSimulado
              codigo={`APOYO-DEPORTIVO|SIMULADO|DONACION|${id}|${Number(monto).toFixed(2)}`}
              nombre={nombre} foto={foto} monto={Number(monto)} accion="Donar"
              onPagar={pagar} onProcesando={setProcesando}
              onExito={() => { onExito(); onCerrar() }}
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" disabled={procesando} onClick={() => setConfirmando(false)}>
              Volver
            </Button>
          </Modal.Footer>
        </>
      ) : (
        <Form onSubmit={continuar}>
          <Modal.Body>
            {error && <Alert variant="danger">{error}</Alert>}
            <p className="text-secondary">Llevan {bs(recaudado)} de {bs(meta)}.</p>
            <div className="d-flex gap-2 mb-3 flex-wrap">
              {MONTOS.map(m => (
                <Button key={m} type="button" variant={Number(monto) === m ? 'primary' : 'outline-primary'}
                  onClick={() => setMonto(String(m))}>Bs {m}</Button>
              ))}
            </div>
            <Form.Group className="mb-3">
              <Form.Label>Otro monto (Bs)</Form.Label>
              <Form.Control type="number" min={1} max={1000000} required value={monto} onChange={e => setMonto(e.target.value)} />
            </Form.Group>
            <Form.Group>
              <Form.Label>Mensaje (opcional)</Form.Label>
              <Form.Control as="textarea" rows={2} maxLength={300} placeholder="Unas palabras de ánimo..."
                value={mensaje} onChange={e => setMensaje(e.target.value)} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="flex-column">
            <Button type="submit" className="w-100" disabled={!Number(monto)}>
              Continuar al pago
            </Button>
          </Modal.Footer>
        </Form>
      )}
    </Modal>
  )
}