import type { Editor } from '@tiptap/react'
import { useEffect, type CSSProperties } from 'react'
import { COMANDOS_DE_TABLA } from './tabla'

export type Punto = { x: number; y: number }

/** Clic derecho dentro de una tabla de la hoja: deja el cursor en esa celda y dice dónde abrir el menú. */
export function puntoDeMenuDeTabla(editor: Editor, evento: { target: EventTarget; clientX: number; clientY: number }): Punto | null {
  if (!(evento.target instanceof Element) || !evento.target.closest('.ProseMirror table')) return null
  const posicion = editor.view.posAtCoords({ left: evento.clientX, top: evento.clientY })?.pos
  const { from, to } = editor.state.selection
  // Si el clic cae fuera de lo seleccionado, el cursor va a la celda pulsada.
  if (posicion !== undefined && (posicion < from || posicion > to)) editor.commands.setTextSelection(posicion)
  return { x: evento.clientX, y: evento.clientY }
}

// Menú contextual de una tabla (REQ-006 D-01). Aspecto del menú desplegable (SPEC L4206).
export function MenuContextualTabla(props: { editor: Editor; punto: Punto; alCerrar: () => void }) {
  const { punto, alCerrar } = props

  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => evento.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [alCerrar])

  // Se abre hacia el lado de la ventana donde hay más sitio.
  const posicion: CSSProperties = {
    ...(punto.x > window.innerWidth / 2 ? { right: window.innerWidth - punto.x } : { left: punto.x }),
    ...(punto.y > window.innerHeight / 2 ? { bottom: window.innerHeight - punto.y } : { top: punto.y })
  }

  return (
    <>
      <div
        className="menu-fondo"
        onMouseDown={(evento) => evento.preventDefault()}
        onClick={alCerrar}
        onContextMenu={(evento) => {
          evento.preventDefault()
          alCerrar()
        }}
      />
      {/* preventDefault en mousedown: elegir no le quita el foco ni la selección a la hoja */}
      <div className="menu menu-contextual" role="menu" style={posicion} onMouseDown={(evento) => evento.preventDefault()}>
        {COMANDOS_DE_TABLA.map((comando) => (
          <button
            key={comando.id}
            role="menuitem"
            className={comando.separadorAntes ? 'con-separador' : undefined}
            onClick={() => {
              alCerrar()
              comando.accion(props.editor)
            }}
          >
            {comando.texto}
          </button>
        ))}
      </div>
    </>
  )
}
