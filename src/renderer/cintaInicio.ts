// Contenido de la cinta de Inicio y lo que hace cada control (REQ-002, REQ-004).
// Nombres según SPEC.md L1258–1330. Esta lista es el catálogo de comandos: no hay otro registro.
import type { Editor } from '@tiptap/core'
import {
  AArrowDown,
  AArrowUp,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  Baseline,
  Bold,
  CaseSensitive,
  ClipboardPaste,
  Copy,
  Grid2x2,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  ListTree,
  MousePointer,
  PaintBucket,
  Paintbrush,
  Pilcrow,
  RemoveFormatting,
  Replace,
  Scissors,
  Search,
  Strikethrough,
  Subscript,
  Superscript,
  Type,
  Underline,
  UnfoldVertical,
  type LucideIcon
} from 'lucide-react'

export type Control = {
  id: string
  nombre: string // nombre accesible y tooltip
  icono?: LucideIcon
  texto?: string // texto visible junto al icono
  flecha?: boolean // abre un menú
  deshabilitado?: boolean // sin equivalente en Markdown (REQ-002 D-01)
  valor?: string // solo desplegables: texto mostrado
  ancho?: number // solo desplegables: ancho en px (SPEC L4203)
  atajo?: string // se muestra en el tooltip
  accion?: (editor: Editor) => void // todo control habilitado tiene una, o abre algo
  abre?: 'tabla' | 'vinculo' // en vez de actuar, abre el menú Tabla o el diálogo de vínculo (REQ-005)
  activo?: (editor: Editor) => boolean // se dibuja activado (p. ej. Negrita sobre texto en negrita)
  disponible?: (editor: Editor) => boolean // false = deshabilitado en este momento
}

export type Estilo = {
  id: string
  nombre: string
  deshabilitado?: boolean
  accion?: (editor: Editor) => void
  activo?: (editor: Editor) => boolean
}

/** Cortar, copiar y pegar los hace el sistema (src/main), igual que con el teclado. */
const portapapeles = (operacion: 'cut' | 'copy' | 'paste') => () => window.archivos?.edicion(operacion)
const haySeleccion = (editor: Editor) => !editor.state.selection.empty

// Sube o baja de nivel el elemento de lista, sea de viñetas, numerada o de tareas.
const ELEMENTOS_DE_LISTA = ['listItem', 'taskItem']
const sangria = (direccion: 'sinkListItem' | 'liftListItem') => ({
  accion: (editor: Editor) => {
    for (const tipo of ELEMENTOS_DE_LISTA) if (editor.chain().focus()[direccion](tipo).run()) return
  },
  disponible: (editor: Editor) => ELEMENTOS_DE_LISTA.some((tipo) => editor.can()[direccion](tipo))
})

export type Bloque =
  | { tipo: 'grande'; control: Control }
  | { tipo: 'columna'; controles: Control[] }
  | { tipo: 'filas'; filas: Control[][] }
  | { tipo: 'galeria'; estilos: Estilo[] }

export type Grupo = { nombre: string; bloques: Bloque[] }

export const CINTA_INICIO: Grupo[] = [
  {
    nombre: 'Portapapeles',
    bloques: [
      { tipo: 'grande', control: { id: 'pegar', nombre: 'Pegar', atajo: 'Ctrl+V', icono: ClipboardPaste, texto: 'Pegar', flecha: true, accion: portapapeles('paste') } },
      {
        tipo: 'columna',
        controles: [
          { id: 'cortar', nombre: 'Cortar', atajo: 'Ctrl+X', icono: Scissors, texto: 'Cortar', accion: portapapeles('cut'), disponible: haySeleccion },
          { id: 'copiar', nombre: 'Copiar', atajo: 'Ctrl+C', icono: Copy, texto: 'Copiar', accion: portapapeles('copy'), disponible: haySeleccion },
          { id: 'copiar-formato', nombre: 'Copiar formato', icono: Paintbrush, texto: 'Copiar formato', deshabilitado: true }
        ]
      }
    ]
  },
  {
    nombre: 'Fuente',
    bloques: [
      {
        tipo: 'filas',
        filas: [
          [
            { id: 'fuente', nombre: 'Fuente', valor: 'Aptos (Cuerpo)', ancho: 125, deshabilitado: true },
            { id: 'tamano-fuente', nombre: 'Tamaño de fuente', valor: '12', ancho: 43, deshabilitado: true },
            { id: 'agrandar-fuente', nombre: 'Agrandar fuente', icono: AArrowUp, deshabilitado: true },
            { id: 'encoger-fuente', nombre: 'Encoger fuente', icono: AArrowDown, deshabilitado: true },
            { id: 'mayusculas', nombre: 'Cambiar mayúsculas y minúsculas', icono: CaseSensitive, flecha: true, deshabilitado: true },
            { id: 'borrar-formato', nombre: 'Borrar formato', icono: RemoveFormatting, accion: (e) => e.chain().focus().unsetAllMarks().run() }
          ],
          [
            { id: 'negrita', nombre: 'Negrita', atajo: 'Ctrl+B', icono: Bold, accion: (e) => e.chain().focus().toggleBold().run(), activo: (e) => e.isActive('bold') },
            { id: 'cursiva', nombre: 'Cursiva', atajo: 'Ctrl+I', icono: Italic, accion: (e) => e.chain().focus().toggleItalic().run(), activo: (e) => e.isActive('italic') },
            { id: 'subrayado', nombre: 'Subrayado', atajo: 'Ctrl+U', icono: Underline, flecha: true, accion: (e) => e.chain().focus().toggleUnderline().run(), activo: (e) => e.isActive('underline') },
            { id: 'tachado', nombre: 'Tachado', icono: Strikethrough, accion: (e) => e.chain().focus().toggleStrike().run(), activo: (e) => e.isActive('strike') },
            { id: 'subindice', nombre: 'Subíndice', icono: Subscript, deshabilitado: true },
            { id: 'superindice', nombre: 'Superíndice', icono: Superscript, deshabilitado: true },
            { id: 'efectos-texto', nombre: 'Efectos de texto y tipografía', icono: Type, flecha: true, deshabilitado: true },
            { id: 'resaltado', nombre: 'Color de resaltado del texto', icono: Highlighter, flecha: true, deshabilitado: true },
            { id: 'color-fuente', nombre: 'Color de fuente', icono: Baseline, flecha: true, deshabilitado: true }
          ]
        ]
      }
    ]
  },
  {
    nombre: 'Párrafo',
    bloques: [
      {
        tipo: 'filas',
        filas: [
          [
            { id: 'vinetas', nombre: 'Viñetas', icono: List, flecha: true, accion: (e) => e.chain().focus().toggleBulletList().run(), activo: (e) => e.isActive('bulletList') },
            { id: 'numeracion', nombre: 'Numeración', icono: ListOrdered, flecha: true, accion: (e) => e.chain().focus().toggleOrderedList().run(), activo: (e) => e.isActive('orderedList') },
            { id: 'lista-multinivel', nombre: 'Lista multinivel', icono: ListTree, flecha: true, deshabilitado: true },
            { id: 'disminuir-sangria', nombre: 'Disminuir sangría', icono: IndentDecrease, ...sangria('liftListItem') },
            { id: 'aumentar-sangria', nombre: 'Aumentar sangría', icono: IndentIncrease, ...sangria('sinkListItem') },
            { id: 'ordenar', nombre: 'Ordenar', icono: ArrowDownAZ, deshabilitado: true },
            { id: 'mostrar-todo', nombre: 'Mostrar todo', icono: Pilcrow, deshabilitado: true }
          ],
          [
            { id: 'alinear-izquierda', nombre: 'Alinear a la izquierda', icono: AlignLeft, deshabilitado: true },
            { id: 'centrar', nombre: 'Centrar', icono: AlignCenter, deshabilitado: true },
            { id: 'alinear-derecha', nombre: 'Alinear a la derecha', icono: AlignRight, deshabilitado: true },
            { id: 'justificar', nombre: 'Justificar', icono: AlignJustify, deshabilitado: true },
            { id: 'interlineado', nombre: 'Espaciado entre líneas y párrafos', icono: UnfoldVertical, flecha: true, deshabilitado: true },
            { id: 'sombreado', nombre: 'Sombreado', icono: PaintBucket, flecha: true, deshabilitado: true },
            // REQ-004 D-04: en Word la línea horizontal está dentro del menú de Bordes; aquí es su acción directa.
            { id: 'bordes', nombre: 'Línea horizontal', icono: Grid2x2, flecha: true, accion: (e) => e.chain().focus().setHorizontalRule().run() }
          ]
        ]
      }
    ]
  },
  {
    nombre: 'Estilos',
    bloques: [
      {
        tipo: 'galeria',
        estilos: [
          // REQ-004 D-02: Título 3 y Cita ocupan el lugar de «Sin espaciado» y «Título» de Word.
          {
            id: 'normal',
            nombre: 'Normal',
            accion: (e) => e.chain().focus().setParagraph().unsetBlockquote().run(),
            activo: (e) => e.isActive('paragraph') && !e.isActive('blockquote')
          },
          ...([1, 2, 3] as const).map((level) => ({
            id: `titulo-${level}`,
            nombre: `Título ${level}`,
            accion: (e: Editor) => e.chain().focus().setHeading({ level }).run(),
            activo: (e: Editor) => e.isActive('heading', { level })
          })),
          {
            id: 'cita',
            nombre: 'Cita',
            accion: (e) => e.chain().focus().toggleBlockquote().run(),
            activo: (e) => e.isActive('blockquote')
          }
        ]
      }
    ]
  },
  {
    nombre: 'Edición',
    bloques: [
      {
        tipo: 'columna',
        controles: [
          { id: 'buscar', nombre: 'Buscar', icono: Search, texto: 'Buscar', flecha: true, deshabilitado: true },
          { id: 'reemplazar', nombre: 'Reemplazar', icono: Replace, texto: 'Reemplazar', deshabilitado: true },
          { id: 'seleccionar', nombre: 'Seleccionar todo', atajo: 'Ctrl+A', icono: MousePointer, texto: 'Seleccionar', flecha: true, accion: (e) => e.chain().focus().selectAll().run() }
        ]
      }
    ]
  }
]

/** Todos los controles y estilos de una cinta, en orden. */
export function controlesDe(grupos: Grupo[]): (Control | Estilo)[] {
  return grupos.flatMap((grupo) =>
    grupo.bloques.flatMap((bloque) => {
      if (bloque.tipo === 'grande') return [bloque.control]
      if (bloque.tipo === 'columna') return bloque.controles
      if (bloque.tipo === 'filas') return bloque.filas.flat()
      return bloque.estilos
    })
  )
}
