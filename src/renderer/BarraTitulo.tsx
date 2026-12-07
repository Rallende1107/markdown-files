import { useEditorState, type Editor } from '@tiptap/react'
import { FileText, Redo, Save, Undo } from 'lucide-react'
import { NOMBRE_APP } from './documento'

// Los botones Minimizar, Maximizar y Cerrar los dibuja Windows (titleBarOverlay en src/main).
export function BarraTitulo(props: { editor: Editor; documento: string; alGuardar: () => void }) {
  const { editor } = props
  const historial = useEditorState({
    editor,
    selector: ({ editor }) => ({ deshacer: editor.can().undo(), rehacer: editor.can().redo() })
  })

  return (
    <header className="barra-titulo">
      <FileText className="icono-app" />
      <div className="acceso-rapido">
        <button title="Guardar (Ctrl+S)" aria-label="Guardar" onClick={props.alGuardar}>
          <Save />
        </button>
        <button
          title="Deshacer (Ctrl+Z)"
          aria-label="Deshacer"
          disabled={!historial.deshacer}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo />
        </button>
        <button
          title="Repetir (Ctrl+Y)"
          aria-label="Repetir"
          disabled={!historial.rehacer}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo />
        </button>
      </div>
      <span className="titulo-documento">
        {props.documento} - {NOMBRE_APP}
      </span>
    </header>
  )
}
