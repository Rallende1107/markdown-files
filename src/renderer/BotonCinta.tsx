import { ChevronDown } from 'lucide-react'
import type { MouseEvent } from 'react'
import { atajoDe } from './atajos'
import type { Control } from './cintaInicio'

export type EstadoDeControl = { activo: boolean; deshabilitado: boolean }

/** Información del botón con el atajo vigente (REQ-021), p. ej. «Negrita (Ctrl+B)». */
export function conAtajo(id: string, nombre: string): string {
  const atajo = atajoDe(id)
  return atajo ? `${nombre} (${atajo})` : nombre
}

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
      title={conAtajo(control.id, control.nombre)}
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
