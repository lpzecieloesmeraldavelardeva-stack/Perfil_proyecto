import { Alert } from 'react-bootstrap'
import { useSearchParams } from 'react-router-dom'

export default function ReciboPago() {
  const [parametros] = useSearchParams()
  const nombre = parametros.get('nombre')?.trim() ?? ''
  const monto = Number(parametros.get('monto'))
  const accion = parametros.get('accion')?.trim() ?? ''
  const reciboValido = nombre.length > 0 && Number.isFinite(monto) && monto > 0 && accion.length > 0

  return (
    <main className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">
          <section className="card border-0 shadow-sm p-4 p-md-5">
            <header className="text-center mb-4">
              <i className="bi bi-trophy-fill fs-2 text-warning" aria-hidden="true" />
              <h1 className="h3 fw-bold mt-2">Apoyo Deportivo</h1>
              <p className="text-secondary mb-0">Recibo de Pago / Donación Exitosa</p>
            </header>

            {reciboValido ? (
              <>
                <div className="text-center mb-4">
                  <i className="bi bi-check-circle-fill fs-1 text-success" aria-hidden="true" />
                  <h2 className="h5 mt-2">{accion}</h2>
                </div>
                <dl className="row mb-0">
                  <dt className="col-5">Deportista</dt>
                  <dd className="col-7 text-break">{nombre}</dd>
                  <dt className="col-5">Monto</dt>
                  <dd className="col-7">Bs {monto.toFixed(2)}</dd>
                </dl>
              </>
            ) : (
              <Alert variant="warning" className="mb-0">
                El enlace no contiene los datos necesarios para mostrar el recibo.
              </Alert>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
