import { EditorContent, useEditor } from '@tiptap/react'
import { useState } from 'react'
import { BarraEstado } from './BarraEstado'
import { BarraTitulo } from './BarraTitulo'
import { Cinta } from './Cinta'
import { CINTA_INICIO } from './cintaInicio'
import { CINTA_INSERTAR } from './cintaInsertar'
import { nombreDe, useDocumento } from './documento'
import { FilaPestanas, type Pestana } from './FilaPestanas'
import { EXTENSIONES } from './markdown'
import { useZoom } from './zoom'
import { MenuContextualTabla, puntoDeMenuDeTabla, type Punto } from './MenuContextualTabla'

export function App() {
  const editor = useEditor({ extensions: EXTENSIONES, autofocus: true })
  const documento = useDocumento(editor)
  const [pestana, setPestana] = useState<Pestana>('Inicio')
  const [zoom, setZoom] = useZoom()
  // REQ-011: la cinta empieza desplegada y no se recuerda entre sesiones (D-03).
  const [cintaContraida, setCintaContraida] = useState(false)
  const [menuDeTabla, setMenuDeTabla] = useState<Punto | null>(null)

  return (
    <>
      <BarraTitulo editor={editor} documento={nombreDe(documento.ruta)} alGuardar={documento.guardar} />
      <FilaPestanas
        activa={pestana}
        alCambiar={setPestana}
        contraida={cintaContraida}
        alContraer={setCintaContraida}
        menuArchivo={[
          { texto: 'Nuevo', atajo: 'Ctrl+N', accion: documento.nuevo },
          { texto: 'Abrir', atajo: 'Ctrl+O', accion: documento.abrir },
          { texto: 'Guardar', atajo: 'Ctrl+S', accion: documento.guardar },
          { texto: 'Guardar como', atajo: 'Ctrl+Mayús+S', accion: documento.guardarComo }
        ]}
      />
      <Cinta
        grupos={pestana === 'Insertar' ? CINTA_INSERTAR : CINTA_INICIO}
        editor={editor}
        contraida={cintaContraida}
        alContraer={() => setCintaContraida(true)}
      />
      <main
        className="lienzo"
        // Clic derecho sobre una tabla: menú para editarla (REQ-006).
        onContextMenu={(evento) => {
          const punto = puntoDeMenuDeTabla(editor, evento)
          if (!punto) return
          evento.preventDefault()
          setMenuDeTabla(punto)
        }}
      >
        <EditorContent editor={editor} className="hoja" style={{ zoom: zoom / 100 }} />
      </main>
      {menuDeTabla && <MenuContextualTabla editor={editor} punto={menuDeTabla} alCerrar={() => setMenuDeTabla(null)} />}
      <BarraEstado editor={editor} zoom={zoom} alCambiarZoom={setZoom} />
    </>
  )
}
