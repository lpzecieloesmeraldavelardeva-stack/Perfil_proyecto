import { useState, type ReactNode } from 'react'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { bs, hace } from '../utils/formato'
import Avatar from './Avatar'
import Comentarios from './Comentarios'
import DonarModal from './DonarModal'
import ToastExito from './ToastExito'
import type { Publicacion } from '../types/publicaciones'

interface Props { p: Publicacion; onEliminar?: (id: number) => void; acciones?: ReactNode }

export default function PostCard({ p, onEliminar, acciones }: Props) {
  const { usuario, abrir } = useAuth()
  const [likes, setLikes] = useState(p.likes)
  const [yoLike, setYoLike] = useState(p.yo_like)
  const [nComs, setNComs] = useState(p.comentarios)
  const [verComs, setVerComs] = useState(false)
  const [menu, setMenu] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [donar, setDonar] = useState(false)
  const [toast, setToast] = useState('')
  const [recaudado, setRecaudado] = useState(p.recaudado)
  const [donantes, setDonantes] = useState(p.donantes)

  const pct = p.meta ? Math.min(100, Math.round((recaudado / p.meta) * 100)) : 0
  const enlace = `${window.location.origin}/#post-${p.id}`
  const mensaje = `Mira la publicación de ${p.autor.nombre} en Apoyo Deportivo`
  const redes: [string, string, string][] = [
    ['bi-whatsapp', 'WhatsApp', `https://wa.me/?text=${encodeURIComponent(mensaje + ' ' + enlace)}`],
    ['bi-facebook', 'Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(enlace)}`],
  ]

  async function like() {
    if (!usuario) { abrir('login'); return }
    try {
      const r = await api<{ yo_like: boolean; likes: number }>(`/publicaciones/${p.id}/like`, { metodo: 'POST' })
      setYoLike(r.yo_like); setLikes(r.likes)
    } catch { /* sin acción */ }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      window.prompt('Copia este enlace:', enlace)
    }
  }

  return (
    <article className="post" id={'post-' + p.id}>
      <div className="post-cab">
        <Avatar nombre={p.autor.nombre} foto={p.autor.foto} tamano={44} />
        <div className="flex-grow-1">
          <b>{p.autor.nombre}</b>
          <small>
            {[p.autor.rol === 'patrocinador' ? 'Patrocinador' : p.autor.disciplinas.join(', '), hace(p.creada)]
              .filter(Boolean).join(' · ')}
          </small>
        </div>
        {onEliminar && (
          <button type="button" className="btn-borrar" onClick={() => onEliminar(p.id)} aria-label="Eliminar publicación">
            <i className="bi bi-trash" />
          </button>
        )}
      </div>

      <p className="texto">{p.texto}</p>
      {p.imagen && <img className="post-img" src={p.imagen} alt={`Imagen publicada por ${p.autor.nombre}`} />}

      {p.meta !== null && (
        <div className="meta-bloque">
          <div className="d-flex justify-content-between align-items-center">
            <span className="chip">{p.tipo_apoyo ?? 'Apoyo'}</span>
            <small className="text-secondary">{donantes} {donantes === 1 ? 'donante' : 'donantes'}</small>
          </div>
          <div className="barra-meta" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
            aria-label={`Meta de apoyo: ${pct}% recaudado`}>
            <span style={{ width: pct + '%' }} />
          </div>
          <div className="d-flex justify-content-between">
            <b>{bs(recaudado)}</b>
            <small className="text-secondary">de {bs(p.meta)} · {pct}%</small>
          </div>
        </div>
      )}

      <div className="post-acciones">
        <button type="button" className={'accion' + (yoLike ? ' activa' : '')} onClick={like}>
          <i className={'bi ' + (yoLike ? 'bi-heart-fill' : 'bi-heart')} />{likes}
          <span className="d-none d-sm-inline">Me gusta</span>
        </button>
        <button type="button" className="accion" onClick={() => setVerComs(v => !v)}>
          <i className="bi bi-chat-dots" />{nComs}<span className="d-none d-sm-inline">Comentar</span>
        </button>
        <div className="compartir">
          <button type="button" className="accion" onClick={() => setMenu(m => !m)}>
            <i className="bi bi-share" /><span className="d-none d-sm-inline">Compartir</span>
          </button>
          {menu && (
            <div className="menu-compartir">
              {redes.map(([ico, nombre, url]) => (
                <a key={nombre} href={url} target="_blank" rel="noreferrer" onClick={() => setMenu(false)}>
                  <i className={'bi ' + ico} />{nombre}
                </a>
              ))}
              <button type="button" onClick={copiar}>
                <i className="bi bi-link-45deg" />{copiado ? '¡Enlace copiado!' : 'Copiar enlace'}
              </button>
            </div>
          )}
        </div>
        {usuario?.rol === 'patrocinador' && p.meta !== null && (
          <button type="button" className="accion donar" onClick={() => setDonar(true)}>
            <i className="bi bi-cash-coin" /><span>Donar</span>
          </button>
        )}
        {acciones && <div className="ms-auto">{acciones}</div>}
      </div>

      {verComs && <Comentarios id={p.id} onTotal={setNComs} />}
      {donar && p.meta !== null && (
        <DonarModal id={p.id} nombre={p.autor.nombre} foto={p.autor.foto} meta={p.meta} recaudado={recaudado}
          onCerrar={() => setDonar(false)}
          onHecho={(r, n) => { setRecaudado(r); setDonantes(n) }}
          onExito={() => setToast('¡Donación exitosa!')} />
      )}
      <ToastExito mensaje={toast} onCerrar={() => setToast('')} />
    </article>
  )
}