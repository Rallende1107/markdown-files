import { useEditorState, type Editor } from '@tiptap/react'
import { ChevronDown } from 'lucide-react'
import { useEffect, useState, type MouseEvent } from 'react'
import { BotonCinta, type EstadoDeControl } from './BotonCinta'
import { controlesDe, type Bloque, type Control, type Estilo, type Grupo } from './cintaInicio'
import { aplicarVinculo, insertarTabla, quitarVinculo, vinculoActual, type Vinculo } from './cintaInsertar'
import { DialogoVinculo } from './DialogoVinculo'
import { MenuTabla } from './MenuTabla'

/** Estado de un control según dónde está el cursor (REQ-004, CAMBIO-02). */
export function estadoDe(control: Control | Estilo, editor: Editor): EstadoDeControl {
  const disponible = !('disponible' in control) || control.disponible?.(editor) !== false
  return {
    activo: control.activo?.(editor) ?? false,
    deshabilitado: Boolean(control.deshabilitado) || !disponible
  }
}

type Props = {
  editor: Editor
  estados: Record<string, EstadoDeControl>
  alAbrir: (control: Control, boton: HTMLElement) => void
}

function BloqueCinta({ bloque, editor, estados, alAbrir }: Props & { bloque: Bloque }) {
  const boton = (control: Control, grande?: boolean) => (
    <BotonCinta
      key={control.id}
      control={control}
      estado={estados[control.id] ?? estadoDe(control, editor)}
      alPulsar={(evento: MouseEvent<HTMLButtonElement>) =>
        control.abre ? alAbrir(control, evento.currentTarget) : control.accion?.(editor)
      }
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

export function Cinta(props: { grupos: Grupo[]; editor: Editor; contraida: boolean; alContraer: () => void }) {
  const { grupos, editor } = props
  const estados = useEditorState({
    editor,
    selector: ({ editor }) =>
      Object.fromEntries(controlesDe(grupos).map((control) => [control.id, estadoDe(control, editor)]))
  })
  // Lo único que se abre desde la cinta (REQ-005): el menú Tabla, bajo su botón, y el diálogo de vínculo.
  const [menuTabla, setMenuTabla] = useState<{ left: number; top: number } | null>(null)
  const [vinculo, setVinculo] = useState<Vinculo | null>(null)

  // Ctrl+K abre el diálogo de vínculo desde cualquier pestaña (REQ-005 D-06).
  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => {
      if (!evento.ctrlKey || evento.altKey || evento.shiftKey || evento.key.toLowerCase() !== 'k') return
      evento.preventDefault()
      setVinculo((abierto) => abierto ?? vinculoActual(editor))
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [editor])

  function alAbrir(control: Control, boton: HTMLElement): void {
    if (control.abre === 'vinculo') return setVinculo(vinculoActual(editor))
    const { left, bottom } = boton.getBoundingClientRect()
    setMenuTabla({ left, top: bottom })
  }

  function cerrarVinculo(accion?: () => void): void {
    setVinculo(null)
    if (accion) accion()
    else editor.commands.focus()
  }

  return (
    <>
      {/* Contraída (REQ-011) no se dibuja, pero Ctrl+K y el diálogo de vínculo siguen funcionando. */}
      {!props.contraida && (
        // preventDefault en mousedown: pulsar un botón no le quita el foco ni la selección a la hoja.
        <div className="cinta-marco" onMouseDown={(evento) => evento.preventDefault()}>
          <div className="cinta">
            {grupos.map((grupo) => (
              <section key={grupo.nombre} className="cinta-grupo">
                <div className="cinta-grupo-cuerpo">
                  {grupo.bloques.map((bloque, i) => (
                    <BloqueCinta key={i} bloque={bloque} editor={editor} estados={estados} alAbrir={alAbrir} />
                  ))}
                </div>
                <div className="cinta-grupo-nombre">{grupo.nombre}</div>
              </section>
            ))}
          </div>
          <button
            className="cinta-contraer"
            title="Opciones de presentación de la cinta"
            aria-label="Opciones de presentación de la cinta"
            onClick={props.alContraer}
          >
            <ChevronDown className="flecha" />
          </button>
        </div>
      )}
      {menuTabla && (
        <MenuTabla
          posicion={menuTabla}
          alCerrar={() => setMenuTabla(null)}
          alElegir={(columnas, filas) => {
            setMenuTabla(null)
            insertarTabla(editor, columnas, filas)
          }}
        />
      )}
      {vinculo && (
        <DialogoVinculo
          inicial={vinculo}
          alAceptar={(texto, direccion) => cerrarVinculo(() => aplicarVinculo(editor, texto, direccion, vinculo.texto))}
          alQuitar={() => cerrarVinculo(() => quitarVinculo(editor))}
          alCancelar={() => cerrarVinculo()}
        />
      )}
    </>
  )
}
