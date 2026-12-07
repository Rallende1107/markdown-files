import { useEffect, useState } from 'react'
import { combinacionDe, COMANDOS, deFabrica, fijarTabla, motivoDeRechazo, pausarAtajos, tablaVigente, type Tabla } from './atajos'

// Archivo › Opciones (REQ-021): marco del diálogo «Opciones de Word» (SPEC L3954, screenshots/40-opciones-01-general.png)
// con una sola categoría, «Atajos de teclado» (D-01). Se trabaja sobre una copia: Aceptar la guarda, Cancelar la descarta.
export function Opciones(props: { alCerrar: () => void }) {
  const [tabla, setTabla] = useState<Tabla>(() => ({ ...tablaVigente() }))
  const [editando, setEditando] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  // Mientras el diálogo está abierto, las pulsaciones no ejecutan comandos (p. ej. Ctrl+S al asignarla).
  useEffect(() => {
    pausarAtajos(true)
    return () => pausarAtajos(false)
  }, [])

  function asignar(id: string, combinacion: string): void {
    const motivo = motivoDeRechazo(id, combinacion, tabla)
    setAviso(motivo) // D-03: repetida, se avisa y no se acepta
    if (!motivo) setTabla({ ...tabla, [id]: combinacion })
  }

  // Se escucha en la ventana, no en el diálogo: la combinación llega aunque el foco haya quedado en otro sitio.
  const { alCerrar } = props
  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => {
      if (!editando) {
        if (evento.key === 'Escape') alCerrar()
        return
      }
      evento.preventDefault()
      evento.stopPropagation()
      if (evento.key === 'Escape') return setEditando(null)
      const combinacion = combinacionDe(evento)
      if (!combinacion) return // solo un modificador: se espera la tecla
      asignar(editando, combinacion)
      setEditando(null)
    }
    window.addEventListener('keydown', alTeclear, true)
    return () => window.removeEventListener('keydown', alTeclear, true)
  })

  return (
    <div className="dialogo-fondo">
      <form
        className="opciones"
        role="dialog"
        aria-label="Opciones"
        onSubmit={(evento) => {
          evento.preventDefault()
          fijarTabla(tabla)
          props.alCerrar()
        }}
      >
        <div className="dialogo-titulo">Opciones</div>
        <div className="opciones-cuerpo">
          <nav className="opciones-categorias">
            <button type="button" className="seleccionada">
              Atajos de teclado
            </button>
          </nav>
          <div className="opciones-contenido">
            <table className="tabla-atajos">
              <thead>
                <tr>
                  <th>Comando</th>
                  <th>Atajo</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {COMANDOS.map((comando) => (
                  <tr key={comando.id} className={comando.fijo ? 'fijo' : undefined}>
                    <td>{comando.nombre}</td>
                    <td>
                      <button
                        type="button"
                        className={editando === comando.id ? 'atajo editando' : 'atajo'}
                        disabled={comando.fijo}
                        title={comando.fijo ? 'Atajo del sistema: no se cambia' : 'Pulse y presione la nueva combinación'}
                        onClick={() => {
                          setAviso(null)
                          setEditando(comando.id)
                        }}
                      >
                        {editando === comando.id ? 'Presione la combinación…' : tabla[comando.id] || '—'}
                      </button>
                    </td>
                    <td>
                      {!comando.fijo && tabla[comando.id] !== deFabrica(comando.id) && (
                        <button type="button" className="restablecer" onClick={() => asignar(comando.id, deFabrica(comando.id))}>
                          Restablecer
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="dialogo-botones">
          <span className="opciones-aviso" role="status">
            {aviso}
          </span>
          <button type="submit" className="predeterminado">
            Aceptar
          </button>
          <button type="button" onClick={props.alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  )
}
