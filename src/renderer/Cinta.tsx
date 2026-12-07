import { useEditorState, type Editor } from '@tiptap/react'
import { ChevronDown } from 'lucide-react'
import { useEffect, useState, type MouseEvent } from 'react'
import { BarraBuscar } from './BarraBuscar'
import { BotonCinta, type EstadoDeControl } from './BotonCinta'
import { controlesDe, type Bloque, type Control, type Estilo, type Grupo } from './cintaInicio'
import { aplicarVinculo, insertarTabla, quitarVinculo, vinculoActual, type Vinculo } from './cintaInsertar'
import { DialogoVinculo } from './DialogoVinculo'
import { alternarMarcas } from './marcas'
import { cambiarMayusculas, MODOS_DE_MAYUSCULAS } from './mayusculas'
import { MenuTabla } from './MenuTabla'
import { useTema } from './tema'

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
        </div>
      )
  }
}

export function Cinta(props: { grupos: Grupo[]; editor: Editor; contraida: boolean; alContraer: () => void }) {
  const { grupos, editor } = props
  useTema() // el botón «Tema oscuro» no depende del documento: se redibuja al cambiar el tema (REQ-009)
  const estados = useEditorState({
    editor,
    selector: ({ editor }) =>
      Object.fromEntries(controlesDe(grupos).map((control) => [control.id, estadoDe(control, editor)]))
  })
  // Lo único que se abre desde la cinta (REQ-005): el menú Tabla, bajo su botón, y el diálogo de vínculo.
  const [menuTabla, setMenuTabla] = useState<{ left: number; top: number } | null>(null)
  const [menuMayusculas, setMenuMayusculas] = useState<{ left: number; top: number } | null>(null)
  const [vinculo, setVinculo] = useState<Vinculo | null>(null)
  // Barra de buscar (REQ-012): cerrada, solo buscar, o buscar y reemplazar.
  const [buscar, setBuscar] = useState<'buscar' | 'reemplazar' | null>(null)

  // Ctrl+K abre el diálogo de vínculo (REQ-005 D-06); Ctrl+F y Ctrl+H, la barra de buscar (REQ-012 D-02).
  // Ctrl+Mayús+8 (el «Ctrl+(» de la SPEC en teclado español) alterna Mostrar todo (REQ-016 D-02).
  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.ctrlKey && evento.shiftKey && !evento.altKey && evento.code === 'Digit8') {
        evento.preventDefault()
        return alternarMarcas(editor)
      }
      if (!evento.ctrlKey || evento.altKey || evento.shiftKey) return
      const tecla = evento.key.toLowerCase()
      if (tecla !== 'k' && tecla !== 'f' && tecla !== 'h') return
      evento.preventDefault()
      if (tecla === 'k') setVinculo((abierto) => abierto ?? vinculoActual(editor))
      else setBuscar(tecla === 'f' ? (abierta) => abierta ?? 'buscar' : 'reemplazar')
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [editor])

  function alAbrir(control: Control, boton: HTMLElement): void {
    if (control.abre === 'vinculo') return setVinculo(vinculoActual(editor))
    if (control.abre === 'buscar' || control.abre === 'reemplazar') return setBuscar(control.abre)
    const { left, bottom } = boton.getBoundingClientRect()
    if (control.abre === 'mayusculas') setMenuMayusculas({ left, top: bottom })
    else setMenuTabla({ left, top: bottom })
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
      {menuMayusculas && (
        // Menú de Cambiar mayúsculas y minúsculas (REQ-013): las cinco entradas de la SPEC.
        <>
          <div className="menu-fondo" onMouseDown={(evento) => evento.preventDefault()} onClick={() => setMenuMayusculas(null)} />
          <div className="menu menu-de-cinta" role="menu" style={menuMayusculas} onMouseDown={(evento) => evento.preventDefault()}>
            {MODOS_DE_MAYUSCULAS.map((modo) => (
              <button
                key={modo.id}
                role="menuitem"
                onClick={() => {
                  setMenuMayusculas(null)
                  cambiarMayusculas(editor, modo.id)
                }}
              >
                {modo.nombre}
              </button>
            ))}
          </div>
        </>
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
      {buscar && (
        <BarraBuscar
          editor={editor}
          conReemplazo={buscar === 'reemplazar'}
          cintaContraida={props.contraida}
          alCerrar={() => {
            setBuscar(null)
            editor.commands.focus()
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
