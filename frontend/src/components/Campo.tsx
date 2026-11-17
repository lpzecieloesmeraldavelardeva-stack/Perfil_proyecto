import { Form } from 'react-bootstrap'

interface Props {
  etiqueta: string
  valor: string
  editando: boolean
  onCambio: (v: string) => void
  tipo?: 'texto' | 'area' | 'select'
  opciones?: string[]
  filas?: number
  placeholder?: string
}

export default function Campo({ etiqueta, valor, editando, onCambio, tipo = 'texto', opciones = [], filas = 3, placeholder }: Props) {
  return (
    <Form.Group className="mb-3">
      <Form.Label>{etiqueta}</Form.Label>
      {!editando ? (
        <div className={'campo-lectura' + (valor.trim() ? '' : ' vacio-txt')}>
          {valor.trim() || 'Aún no lo has escrito.'}
        </div>
      ) : tipo === 'select' ? (
        <Form.Select value={valor} onChange={e => onCambio(e.target.value)}>
          {opciones.map(o => <option key={o}>{o}</option>)}
        </Form.Select>
      ) : tipo === 'area' ? (
        <Form.Control as="textarea" rows={filas} maxLength={2000} placeholder={placeholder}
          value={valor} onChange={e => onCambio(e.target.value)} />
      ) : (
        <Form.Control maxLength={200} placeholder={placeholder}
          value={valor} onChange={e => onCambio(e.target.value)} />
      )}
    </Form.Group>
  )
}