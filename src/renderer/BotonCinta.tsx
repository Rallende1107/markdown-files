import { ChevronDown } from 'lucide-react'
import type { MouseEvent } from 'react'
import type { Control } from './cintaInicio'

export type EstadoDeControl = { activo: boolean; deshabilitado: boolean }

export function BotonCinta(props: {
  control: Control
  estado: EstadoDeControl
  alPulsar: (evento: MouseEvent<HTMLButtonElement>) => void
  grande?: boolean
}) {
  const { control, estado } = props

  const Icono = control.icono
  const clases = ['boton-cinta', props.grande && 'grande', estado.activo && 'activo'].filter(Boolean).join(' ')
  return (
    <button
      className={clases}
      disabled={estado.deshabilitado}
      title={control.atajo ? `${control.nombre} (${control.atajo})` : control.nombre}
      aria-label={control.nombre}
      aria-pressed={control.activo ? estado.activo : undefined}
      onClick={props.alPulsar}
    >
      {Icono && <Icono className="icono" />}
      {control.texto && <span>{control.texto}</span>}
      {control.flecha && <ChevronDown className="flecha" />}
    </button>
  )
}
