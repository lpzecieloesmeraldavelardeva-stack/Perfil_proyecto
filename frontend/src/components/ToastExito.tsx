import { Toast, ToastContainer } from 'react-bootstrap'

interface Props { mensaje: string; onCerrar: () => void }

export default function ToastExito({ mensaje, onCerrar }: Props) {
  return (
    <ToastContainer position="top-end" className="p-3" style={{ position: 'fixed', zIndex: 1090 }}>
      <Toast show={Boolean(mensaje)} onClose={onCerrar} delay={4000} autohide>
        <Toast.Header>
          <strong className="me-auto">Apoyo Deportivo</strong>
        </Toast.Header>
        <Toast.Body>{mensaje}</Toast.Body>
      </Toast>
    </ToastContainer>
  )
}
