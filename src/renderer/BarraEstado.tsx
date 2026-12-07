import { useEditorState, type Editor } from '@tiptap/react'
import { Minus, Plus } from 'lucide-react'
import { contarPalabras } from './documento'
import { acercar, alejar, deslizadorDeZoom, ZOOM_MAXIMO, ZOOM_MINIMO, zoomDeDeslizador } from './zoom'

// Recuento de palabras y zoom (REQ-010; SPEC L4133–4146). El resto de la barra de Word no aplica.
export function BarraEstado(props: { editor: Editor; zoom: number; alCambiarZoom: (zoom: number) => void }) {
  const { editor, zoom, alCambiarZoom } = props
  const palabras = useEditorState({
    editor,
    selector: ({ editor }) => contarPalabras(editor.state.doc.textBetween(0, editor.state.doc.content.size, ' ', ' '))
  })

  return (
    <footer className="barra-estado">
      <span>{palabras === 1 ? '1 palabra' : `${palabras} palabras`}</span>
      {/* preventDefault en los botones: pulsarlos no le quita el foco a la hoja */}
      <div className="zoom">
        <button
          title="Alejar (Ctrl -)"
          aria-label="Alejar"
          disabled={zoom <= ZOOM_MINIMO}
          onMouseDown={(evento) => evento.preventDefault()}
          onClick={() => alCambiarZoom(alejar(zoom))}
        >
          <Minus />
        </button>
        <input
          className="zoom-deslizador"
          type="range"
          min={0}
          max={100}
          step="any"
          aria-label="Zoom"
          value={deslizadorDeZoom(zoom)}
          onChange={(evento) => alCambiarZoom(zoomDeDeslizador(Number(evento.target.value)))}
          onPointerUp={() => editor.commands.focus()}
        />
        <button
          title="Acercar (Ctrl +)"
          aria-label="Acercar"
          disabled={zoom >= ZOOM_MAXIMO}
          onMouseDown={(evento) => evento.preventDefault()}
          onClick={() => alCambiarZoom(acercar(zoom))}
        >
          <Plus />
        </button>
        <span className="zoom-porcentaje">{zoom}%</span>
      </div>
    </footer>
  )
}
