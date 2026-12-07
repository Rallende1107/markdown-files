import { ChevronDown } from 'lucide-react'
import type { Control } from './cintaInicio'

export function BotonCinta({ control, grande }: { control: Control; grande?: boolean }) {
  // Desplegable (Fuente, Tamaño)
  if (control.valor !== undefined) {
    return (
      <button className="combo" style={{ width: control.ancho }} disabled={control.deshabilitado} title={control.nombre}>
        <span>{control.valor}</span>
        <ChevronDown className="flecha" />
      </button>
    )
  }

  const Icono = control.icono
  return (
    <button
      className={grande ? 'boton-cinta grande' : 'boton-cinta'}
      disabled={control.deshabilitado}
      title={control.nombre}
      aria-label={control.nombre}
    >
      {Icono && <Icono className="icono" />}
      {control.texto && <span>{control.texto}</span>}
      {control.flecha && <ChevronDown className="flecha" />}
    </button>
  )
}
