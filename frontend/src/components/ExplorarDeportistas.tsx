import { useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Form } from 'react-bootstrap'
import { api } from '../services/api'
import Avatar from './Avatar'

interface SolicitudAbierta { id: number; tipo_apoyo: string; descripcion: string | null }
interface Deportista {
  id: number
  nombre: string
  foto: string | null
  categoria: string | null
  departamento: string | null
  biografia: string | null
  objetivos: string | null
  disciplinas: string[]
  oro: number
  plata: number
  bronce: number
  solicitudes: SolicitudAbierta[]
}

export default function ExplorarDeportistas() {
  const [lista, setLista] = useState<Deportista[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [disciplina, setDisciplina] = useState('')
  const [ofertaPara, setOfertaPara] = useState<number | null>(null)
  const [monto, setMonto] = useState('')
  const [condiciones, setCondiciones] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [msg, setMsg] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null)

  useEffect(() => {
    api<Deportista[]>('/patrocinador/deportistas')
      .then(setLista)
      .catch(() => setMsg({ tipo: 'danger', texto: 'No se pudieron cargar los deportistas.' }))
      .finally(() => setCargando(false))
  }, [])

  const disciplinas = useMemo(
    () => Array.from(new Set(lista.flatMap(d => d.disciplinas))).sort(),
    [lista],
  )

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return lista.filter(d =>
      (!q || d.nombre.toLowerCase().includes(q)) &&
      (!disciplina || d.disciplinas.includes(disciplina)),
    )
  }, [lista, busqueda, disciplina])

  function abrirOferta(id: number) {
    setOfertaPara(id === ofertaPara ? null : id)
    setMonto(''); setCondiciones(''); setMsg(null)
  }

  async function enviar(e: React.FormEvent, deportista: Deportista) {
    e.preventDefault()
    setEnviando(true); setMsg(null)
    try {
      await api('/patrocinador/ofertas', {
        metodo: 'POST',
        cuerpo: {
          deportista_id: deportista.id,
          monto: Number(monto),
          condiciones: condiciones.trim() || null,
        },
      })
      setOfertaPara(null); setMonto(''); setCondiciones('')
      setMsg({ tipo: 'success', texto: `Oferta enviada a ${deportista.nombre}. Puedes ver su estado en «Mis ofertas».` })
    } catch (err) {
      setMsg({ tipo: 'danger', texto: err instanceof Error ? err.message : 'No se pudo enviar la oferta.' })
    } finally { setEnviando(false) }
  }

  if (cargando) return <p className="text-secondary">Cargando deportistas...</p>

  return (
    <>
      {msg && <Alert variant={msg.tipo} dismissible onClose={() => setMsg(null)}>{msg.texto}</Alert>}

      <div className="panel">
        <h3>Deportistas</h3>

        <div className="d-flex flex-wrap gap-2 mb-4">
          <Form.Control
            style={{ maxWidth: 280 }} placeholder="Buscar por nombre..."
            value={busqueda} onChange={e => setBusqueda(e.target.value)}
          />
          <Form.Select style={{ maxWidth: 220 }} value={disciplina} onChange={e => setDisciplina(e.target.value)}>
            <option value="">Todas las disciplinas</option>
            {disciplinas.map(x => <option key={x} value={x}>{x}</option>)}
          </Form.Select>
        </div>

        {filtrados.length === 0 ? (
          <p className="text-secondary mb-0">No hay deportistas que coincidan con tu búsqueda.</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {filtrados.map(d => (
              <div key={d.id} className="border rounded-3 p-3">
                <div className="d-flex gap-3 align-items-start">
                  <Avatar nombre={d.nombre} foto={d.foto} tamano={56} />

                  <div className="flex-grow-1">
                    <b>{d.nombre}</b>
                    <div className="d-flex flex-wrap gap-1 mt-1">
                      {d.disciplinas.map(x => <Badge key={x} bg="primary">{x}</Badge>)}
                      {d.departamento && <Badge bg="secondary">{d.departamento}</Badge>}
                      {d.categoria && <Badge bg="secondary">{d.categoria}</Badge>}
                    </div>
                    <div className="small text-secondary mt-2">
                      <span>Oro {d.oro} · Plata {d.plata} · Bronce {d.bronce}</span>
                    </div>
                    {d.biografia && <p className="mb-0 mt-2">{d.biografia}</p>}
                    {d.objetivos && <p className="mb-0 mt-1 text-secondary"><b>Objetivos:</b> {d.objetivos}</p>}

                    {d.solicitudes.length > 0 && (
                      <div className="mt-3">
                        <small className="text-secondary d-block mb-1">Solicitudes de apoyo abiertas:</small>
                        {d.solicitudes.map(s => (
                          <div key={s.id} className="small">
                            <b>{s.tipo_apoyo}</b>{s.descripcion ? ` — ${s.descripcion}` : ''}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button size="sm" variant={ofertaPara === d.id ? 'light' : 'primary'} onClick={() => abrirOferta(d.id)}>
                    <span>{ofertaPara === d.id ? 'Cancelar' : 'Enviar oferta'}</span>
                  </Button>
                </div>

                {ofertaPara === d.id && (
                  <Form onSubmit={e => enviar(e, d)} className="mt-3 pt-3 border-top">
                    <Form.Group className="mb-3" style={{ maxWidth: 260 }}>
                      <Form.Label>Monto (Bs)</Form.Label>
                      <Form.Control
                        type="number" min={1} step="0.01" required value={monto}
                        onChange={e => setMonto(e.target.value)}
                      />
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>Condiciones</Form.Label>
                      <Form.Control
                        as="textarea" rows={3} maxLength={2000} value={condiciones}
                        onChange={e => setCondiciones(e.target.value)}
                        placeholder="Ej.: aporte para equipamiento; mencionar a la empresa en redes..."
                      />
                    </Form.Group>
                    <Button type="submit" disabled={enviando || !monto}>
                      <span>{enviando ? 'Enviando...' : 'Enviar oferta'}</span>
                    </Button>
                  </Form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
