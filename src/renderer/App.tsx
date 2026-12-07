import { EditorContent, useEditor } from '@tiptap/react'
import { useState } from 'react'
import { atajoDe, useAcciones, useAtajos, useTeclado } from './atajos'
import { BarraEstado } from './BarraEstado'
import { Opciones } from './Opciones'
import { BarraTitulo } from './BarraTitulo'
import { Cinta } from './Cinta'
import { CINTA_INICIO } from './cintaInicio'
import { nombreDe, useDocumento } from './documento'
import { aplicarPendiente } from './copiarFormato'
import { FilaPestanas } from './FilaPestanas'
import { irAlTitulo } from './indice'
import { EXTENSIONES } from './markdown'
import { useZoom } from './zoom'
import { MenuContextualTabla, puntoDeMenuDeTabla, type Punto } from './MenuContextualTabla'

export function App() {
  const editor = useEditor({ extensions: EXTENSIONES, autofocus: true })
  const documento = useDocumento(editor)
  const [zoom, setZoom] = useZoom()
  // REQ-011: la cinta empieza desplegada y no se recuerda entre sesiones (D-03).
  const [cintaContraida, setCintaContraida] = useState(false)
  const [menuDeTabla, setMenuDeTabla] = useState<Punto | null>(null)
  const [opciones, setOpciones] = useState(false)
  // REQ-021: un solo manejador de teclado y una sola tabla de atajos.
  useTeclado(editor)
  useAtajos() // el menú Archivo muestra los atajos vigentes
  useAcciones({
    nuevo: () => void documento.nuevo(),
    abrir: () => void documento.abrir(),
    guardar: () => void documento.guardar(),
    'guardar-como': () => void documento.guardarComo()
  })

  return (
    <>
      <BarraTitulo editor={editor} documento={nombreDe(documento.ruta)} alGuardar={documento.guardar} />
      <FilaPestanas
        contraida={cintaContraida}
        alContraer={setCintaContraida}
        menuArchivo={[
          { texto: 'Nuevo', atajo: atajoDe('nuevo'), accion: documento.nuevo },
          { texto: 'Abrir', atajo: atajoDe('abrir'), accion: documento.abrir },
          { texto: 'Guardar', atajo: atajoDe('guardar'), accion: documento.guardar },
          { texto: 'Guardar como', atajo: atajoDe('guardar-como'), accion: documento.guardarComo },
          // REQ-021 CAMBIO-01: al final del menú, como en Word (SPEC L141).
          { texto: 'Opciones', atajo: '', accion: () => setOpciones(true) }
        ]}
      />
      <Cinta
        grupos={CINTA_INICIO}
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
        <EditorContent
          editor={editor}
          className="hoja"
          style={{ zoom: zoom / 100 }}
          // Ctrl+clic en un vínculo `#…`: salta a su título (REQ-017 D-03).
          onClick={(evento) => {
            const vinculo = (evento.target as HTMLElement).closest('a')
            const href = vinculo?.getAttribute('href') ?? ''
            if (!evento.ctrlKey || !href.startsWith('#')) return
            evento.preventDefault()
            irAlTitulo(editor, href)
          }}
          // Copiar formato pendiente: se aplica al soltar el ratón sobre el destino (REQ-020). Se espera a
          // que el editor lea la selección recién hecha con el ratón.
          onMouseUp={() => setTimeout(() => aplicarPendiente(editor))}
        />
      </main>
      {menuDeTabla && <MenuContextualTabla editor={editor} punto={menuDeTabla} alCerrar={() => setMenuDeTabla(null)} />}
      <BarraEstado editor={editor} zoom={zoom} alCambiarZoom={setZoom} />
      {opciones && (
        <Opciones
          alCerrar={() => {
            setOpciones(false)
            editor.commands.focus()
          }}
        />
      )}
    </>
  )
}
