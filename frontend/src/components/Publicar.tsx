import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { api, enviarForm } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import Avatar from './Avatar'

const TIPOS = ['Equipamiento', 'Viajes', 'Entrenamiento', 'Competencia', 'Salud', 'Otro']

interface Solicitud {
  id: number
  tipo_apoyo: string
  estado: 'abierta' | 'cerrada'
  publicacion_id: number | null
}

export default function Publicar({ onPublicado }: { onPublicado: () => void }) {
  const { usuario } = useAuth()
  const [texto, setTexto] = useState('')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState<string | null>(null)
  const [pedir, setPedir] = useState(false)
  const [tipo, setTipo] = useState('Equipamiento')
  const [meta, setMeta] = useState('')
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([])
  const [solicitudId, setSolicitudId] = useState('')
  const [errorSolicitudes, setErrorSolicitudes] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => () => { if (vista) URL.revokeObjectURL(vista) }, [vista])

  useEffect(() => {
    if (usuario?.rol !== 'deportista') return
    api<Solicitud[]>('/solicitudes')
      .then(lista => setSolicitudes(lista.filter(s => s.estado === 'abierta' && !s.publicacion_id)))
      .catch(err => setErrorSolicitudes(err instanceof Error ? err.message : 'No se pudieron cargar las solicitudes.'))
  }, [usuario?.id, usuario?.rol])

  function elegir(f: File | null) {
    setArchivo(f)
    setVista(f ? URL.createObjectURL(f) : null)
    if (!f && input.current) input.current.value = ''
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(''); setEnviando(true)
    try {
      const d = new FormData()
      d.append('texto', texto)
      if (archivo) d.append('imagen', archivo)
      if (pedir && usuario?.rol === 'deportista') {
        d.append('tipo_apoyo', tipo)
        if (meta) d.append('meta', meta)
        if (solicitudId) d.append('solicitud_id', solicitudId)
      }
      await enviarForm('/publicaciones', d)
      setTexto(''); setMeta(''); setPedir(false); setSolicitudId(''); elegir(null)
      onPublicado()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.')
    } finally { setEnviando(false) }
  }

  if (!usuario) return null
  const esDeportista = usuario.rol === 'deportista'

  return (
    <Form className="publicar" onSubmit={enviar}>
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="fila-pub">
        <Avatar nombre={usuario.nombre} foto={usuario.foto} tamano={44} />
        <Form.Control as="textarea" rows={3} maxLength={1500} required
          placeholder={esDeportista
            ? '¿Qué quieres compartir? Cuenta tus logros o qué apoyo necesitas...'
            : 'Comparte una campaña, invita a donar o cuenta cómo apoyas a los deportistas...'}
          value={texto} onChange={e => setTexto(e.target.value)} />
      </div>

      {vista && (
        <div className="vista-previa">
          <img src={vista} alt="Vista previa" />
          <button type="button" onClick={() => elegir(null)} aria-label="Quitar foto"><i className="bi bi-x-lg" /></button>
        </div>
      )}

      <div className="acciones">
        <label className="btn-foto">
          <i className="bi bi-image" />Foto
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden
            onChange={e => elegir(e.target.files?.[0] ?? null)} />
        </label>
        {esDeportista && (
          <Form.Check type="switch" id="pedir-apoyo" label="Pedir apoyo" checked={pedir}
            onChange={e => setPedir(e.target.checked)} />
        )}
        <Button type="submit" className="ms-auto"
          disabled={enviando || !texto.trim() || Boolean(pedir && solicitudId && !Number(meta))}>
          {enviando ? 'Publicando...' : 'Publicar'}
        </Button>
      </div>

      {esDeportista && pedir && (
        <div className="extra">
          <Form.Group>
            <Form.Label>¿Qué necesitas?</Form.Label>
            <Form.Select value={tipo} onChange={e => setTipo(e.target.value)}>
              {TIPOS.map(t => <option key={t}>{t}</option>)}
            </Form.Select>
          </Form.Group>
          <Form.Group>
            <Form.Label>Meta (Bs)</Form.Label>
            <Form.Control type="number" min={1} placeholder="Ej. 800" value={meta} onChange={e => setMeta(e.target.value)} />
          </Form.Group>
          <Form.Group>
            <Form.Label>Vincular solicitud para sumar ofertas pagadas (opcional)</Form.Label>
            <Form.Select value={solicitudId} onChange={e => setSolicitudId(e.target.value)}>
              <option value="">Solo contar donaciones</option>
              {solicitudes.map(s => (
                <option key={s.id} value={s.id}>{s.tipo_apoyo} · solicitud #{s.id}</option>
              ))}
            </Form.Select>
            {errorSolicitudes && <Form.Text className="text-danger">{errorSolicitudes}</Form.Text>}
            {!errorSolicitudes && solicitudes.length === 0 && (
              <Form.Text className="text-secondary">No tienes solicitudes abiertas para vincular.</Form.Text>
            )}
          </Form.Group>
        </div>
      )}
    </Form>
  )
}