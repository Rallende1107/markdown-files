import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

export function Hoja() {
  const editor = useEditor({ extensions: [StarterKit], autofocus: true })

  return (
    <main className="lienzo">
      <EditorContent editor={editor} className="hoja" />
    </main>
  )
}
