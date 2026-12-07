import { useEditorState, type Editor } from '@tiptap/react'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { buscarAnterior, buscarSiguiente, coincidencias, fijarBusqueda, reemplazar, reemplazarTodos, textoSeleccionado } from './buscar'

// Barra de buscar y reemplazar (REQ-012). No modal: la hoja sigue activa detrás.
// Extensión declarada: Word usa el panel Navegación y un diálogo de tres pestañas (D-01).
// Textos «Buscar», «Reemplazar con», «Reemplazar» y «Reemplazar todos»: SPEC L4105.
export function BarraBuscar(props: { editor: Editor; conReemplazo: boolean; cintaContraida: boolean; alCerrar: () => void }) {
  const { editor } = props
  const [texto, setTexto] = useState(() => textoSeleccionado(editor))
  const [reemplazo, setReemplazo] = useState('')
  const total = useEditorState({ editor, selector: ({ editor }) => coincidencias(editor) })

  // Lo que se busca vive en el editor, que es quien resalta; al cerrar la barra se quita.
  useEffect(() => fijarBusqueda(editor, texto, reemplazo), [editor, texto, reemplazo])
  useEffect(() => () => fijarBusqueda(editor, ''), [editor])

  const sinCoincidencias = total === 0

  return (
    <div
      className={`barra-buscar${props.cintaContraida ? ' con-cinta-contraida' : ''}`}
      role="search"
      onKeyDown={(evento) => evento.key === 'Escape' && props.alCerrar()}
    >
      {/* Los tres botones de icono tienen tecla propia y quedan fuera del tabulador: de «Buscar» se pasa a «Reemplazar con». */}
      <div className="barra-buscar-fila">
        <input
          aria-label="Buscar"
          placeholder="Buscar"
          value={texto}
          autoFocus
          onFocus={(evento) => evento.target.select()}
          onChange={(evento) => setTexto(evento.target.value)}
          onKeyDown={(evento) => evento.key === 'Enter' && (evento.shiftKey ? buscarAnterior(editor) : buscarSiguiente(editor))}
        />
        <span className="barra-buscar-total">{texto && (sinCoincidencias ? 'Sin coincidencias' : total)}</span>
        <button title="Anterior (Mayús+Entrar)" aria-label="Anterior" tabIndex={-1} disabled={sinCoincidencias} onClick={() => buscarAnterior(editor)}>
          <ChevronUp />
        </button>
        <button title="Siguiente (Entrar)" aria-label="Siguiente" tabIndex={-1} disabled={sinCoincidencias} onClick={() => buscarSiguiente(editor)}>
          <ChevronDown />
        </button>
        <button title="Cerrar (Esc)" aria-label="Cerrar" tabIndex={-1} onClick={props.alCerrar}>
          <X />
        </button>
      </div>
      {props.conReemplazo && (
        <div className="barra-buscar-fila">
          <input
            aria-label="Reemplazar con"
            placeholder="Reemplazar con"
            value={reemplazo}
            onChange={(evento) => setReemplazo(evento.target.value)}
            onKeyDown={(evento) => evento.key === 'Enter' && reemplazar(editor)}
          />
          <button className="con-texto" disabled={sinCoincidencias} onClick={() => reemplazar(editor)}>
            Reemplazar
          </button>
          <button className="con-texto" disabled={sinCoincidencias} onClick={() => reemplazarTodos(editor)}>
            Reemplazar todos
          </button>
        </div>
      )}
    </div>
  )
}
