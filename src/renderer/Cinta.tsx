import { useEditorState, type Editor } from '@tiptap/react'
import { ChevronDown } from 'lucide-react'
import { BotonCinta, type EstadoDeControl } from './BotonCinta'
import { controlesDe, type Bloque, type Control, type Estilo, type Grupo } from './cintaInicio'

/** Estado de un control según dónde está el cursor (REQ-004, CAMBIO-02). */
export function estadoDe(control: Control | Estilo, editor: Editor): EstadoDeControl {
  const disponible = !('disponible' in control) || control.disponible?.(editor) !== false
  return {
    activo: control.activo?.(editor) ?? false,
    deshabilitado: Boolean(control.deshabilitado) || !disponible
  }
}

type Props = { editor: Editor; estados: Record<string, EstadoDeControl> }

function BloqueCinta({ bloque, editor, estados }: Props & { bloque: Bloque }) {
  const boton = (control: Control, grande?: boolean) => (
    <BotonCinta
      key={control.id}
      control={control}
      estado={estados[control.id]}
      alPulsar={() => control.accion?.(editor)}
      grande={grande}
    />
  )

  switch (bloque.tipo) {
    case 'grande':
      return boton(bloque.control, true)
    case 'columna':
      return <div className="cinta-columna">{bloque.controles.map((control) => boton(control))}</div>
    case 'filas':
      return (
        <div className="cinta-filas">
          {bloque.filas.map((fila, i) => (
            <div key={i} className="cinta-fila">
              {fila.map((control) => boton(control))}
            </div>
          ))}
        </div>
      )
    case 'galeria':
      return (
        <div className="galeria">
          {bloque.estilos.map((estilo) => (
            <button
              key={estilo.id}
              className={`estilo estilo-${estilo.id}${estados[estilo.id].activo ? ' seleccionado' : ''}`}
              disabled={estados[estilo.id].deshabilitado}
              title={estilo.nombre}
              onClick={() => estilo.accion?.(editor)}
            >
              {estilo.nombre}
            </button>
          ))}
          <button className="galeria-expandir" title="Estilos" aria-label="Estilos" disabled>
            <ChevronDown className="flecha" />
          </button>
        </div>
      )
  }
}

export function Cinta({ grupos, editor }: { grupos: Grupo[]; editor: Editor }) {
  const estados = useEditorState({
    editor,
    selector: ({ editor }) =>
      Object.fromEntries(controlesDe(grupos).map((control) => [control.id, estadoDe(control, editor)]))
  })

  return (
    // preventDefault en mousedown: pulsar un botón no le quita el foco ni la selección a la hoja.
    <div className="cinta" onMouseDown={(evento) => evento.preventDefault()}>
      {grupos.map((grupo) => (
        <section key={grupo.nombre} className="cinta-grupo">
          <div className="cinta-grupo-cuerpo">
            {grupo.bloques.map((bloque, i) => (
              <BloqueCinta key={i} bloque={bloque} editor={editor} estados={estados} />
            ))}
          </div>
          <div className="cinta-grupo-nombre">{grupo.nombre}</div>
        </section>
      ))}
    </div>
  )
}
