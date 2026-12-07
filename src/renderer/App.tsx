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

export function App() {
  const editor = useEditor({ extensions: EXTENSIONES, autofocus: true })
  const documento = useDocumento(editor)
  const [pestana, setPestana] = useState<Pestana>('Inicio')

  return (
    <>
      <BarraTitulo editor={editor} documento={nombreDe(documento.ruta)} alGuardar={documento.guardar} />
      <FilaPestanas
        activa={pestana}
        alCambiar={setPestana}
        menuArchivo={[
          { texto: 'Nuevo', atajo: 'Ctrl+N', accion: documento.nuevo },
          { texto: 'Abrir', atajo: 'Ctrl+O', accion: documento.abrir },
          { texto: 'Guardar', atajo: 'Ctrl+S', accion: documento.guardar },
          { texto: 'Guardar como', atajo: 'Ctrl+Mayús+S', accion: documento.guardarComo }
        ]}
      />
      <Cinta grupos={pestana === 'Insertar' ? CINTA_INSERTAR : CINTA_INICIO} editor={editor} />
      <main className="lienzo">
        <EditorContent editor={editor} className="hoja" />
      </main>
      <BarraEstado />
    </>
  )
}
