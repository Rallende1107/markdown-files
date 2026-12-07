import { useState } from 'react'
import type { Vinculo } from './cintaInsertar'

// Diálogo propio para crear, editar o quitar un vínculo (REQ-005 CAMBIO-05).
// Extensión declarada: el de Word no está en la SPEC (D-05). Aspecto de diálogo clásico (SPEC L4218).
export function DialogoVinculo(props: {
  inicial: Vinculo
  alAceptar: (texto: string, direccion: string) => void
  alQuitar: () => void
  alCancelar: () => void
}) {
  const [texto, setTexto] = useState(props.inicial.texto)
  const [direccion, setDireccion] = useState(props.inicial.direccion)

  return (
    <div className="dialogo-fondo" onKeyDown={(evento) => evento.key === 'Escape' && props.alCancelar()}>
      <form
        className="dialogo"
        role="dialog"
        aria-label="Insertar vínculo"
        onSubmit={(evento) => {
          evento.preventDefault()
          props.alAceptar(texto, direccion)
        }}
      >
        <div className="dialogo-titulo">Insertar vínculo</div>
        <label>
          Texto:
          <input value={texto} onChange={(evento) => setTexto(evento.target.value)} autoFocus={!props.inicial.texto} />
        </label>
        <label>
          Dirección:
          <input
            value={direccion}
            onChange={(evento) => setDireccion(evento.target.value)}
            autoFocus={Boolean(props.inicial.texto)}
          />
        </label>
        <div className="dialogo-botones">
          {props.inicial.existente && (
            <button type="button" className="dialogo-quitar" onClick={props.alQuitar}>
              Quitar vínculo
            </button>
          )}
          <button type="submit" className="predeterminado" disabled={!direccion.trim()}>
            Aceptar
          </button>
          <button type="button" onClick={props.alCancelar}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  )
}
