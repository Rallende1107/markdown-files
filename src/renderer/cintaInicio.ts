// Contenido de la cinta de Inicio y lo que hace cada control (REQ-002, REQ-004).
// REQ-008: solo lo que Markdown permite, más el grupo Insertar. REQ-009: grupo Tema.
// Nombres según SPEC.md L1258–1330. Esta lista es el catálogo de comandos: no hay otro registro.
import type { Editor } from '@tiptap/core'
import { GRUPO_INSERTAR } from './cintaInsertar'
import { alternarCopiarFormato, formatoPendiente } from './copiarFormato'
import { alternarMarcas, marcasVisibles } from './marcas'
import { ordenar, puedeOrdenar } from './ordenar'
import { alternarTema, temaActual } from './tema'
import {
  ArrowDownAZ,
  Bold,
  CaseSensitive,
  ClipboardPaste,
  Copy,
  Grid2x2,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListChecks,
  ListOrdered,
  Moon,
  MousePointer,
  Paintbrush,
  Pilcrow,
  RemoveFormatting,
  Replace,
  Scissors,
  Search,
  Strikethrough,
  Underline,
  type LucideIcon
} from 'lucide-react'

export type Control = {
  id: string
  nombre: string // nombre accesible y tooltip
  icono?: LucideIcon
  texto?: string // texto visible junto al icono
  flecha?: boolean // abre un menú
  deshabilitado?: boolean // posible en Markdown, pero espera su REQ (REQ-008 D-02: REQ-014 a REQ-016)
  atajo?: string // se muestra en el tooltip
  accion?: (editor: Editor) => void // todo control habilitado tiene una, o abre algo
  abre?: 'tabla' | 'mayusculas' | 'vinculo' | 'buscar' | 'reemplazar' // en vez de actuar, abre el menú Tabla, el de mayúsculas (REQ-013), el diálogo de vínculo (REQ-005) o la barra de buscar (REQ-012)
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
      { tipo: 'grande', control: { id: 'pegar', nombre: 'Pegar', atajo: 'Ctrl+V', icono: ClipboardPaste, texto: 'Pegar', accion: portapapeles('paste') } },
      {
        tipo: 'columna',
        controles: [
          { id: 'cortar', nombre: 'Cortar', atajo: 'Ctrl+X', icono: Scissors, texto: 'Cortar', accion: portapapeles('cut'), disponible: haySeleccion },
          { id: 'copiar', nombre: 'Copiar', atajo: 'Ctrl+C', icono: Copy, texto: 'Copiar', accion: portapapeles('copy'), disponible: haySeleccion },
          // REQ-020: vuelve a la cinta (cambia REQ-008 D-01); sin los atajos Alt+Ctrl+C/V de la SPEC (D-03).
          { id: 'copiar-formato', nombre: 'Copiar formato', icono: Paintbrush, texto: 'Copiar formato', accion: alternarCopiarFormato, activo: (e) => formatoPendiente(e) !== null }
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
            { id: 'negrita', nombre: 'Negrita', atajo: 'Ctrl+B', icono: Bold, accion: (e) => e.chain().focus().toggleBold().run(), activo: (e) => e.isActive('bold') },
            { id: 'cursiva', nombre: 'Cursiva', atajo: 'Ctrl+I', icono: Italic, accion: (e) => e.chain().focus().toggleItalic().run(), activo: (e) => e.isActive('italic') },
            { id: 'subrayado', nombre: 'Subrayado', atajo: 'Ctrl+U', icono: Underline, accion: (e) => e.chain().focus().toggleUnderline().run(), activo: (e) => e.isActive('underline') },
            { id: 'tachado', nombre: 'Tachado', icono: Strikethrough, accion: (e) => e.chain().focus().toggleStrike().run(), activo: (e) => e.isActive('strike') }
          ],
          [
            { id: 'borrar-formato', nombre: 'Borrar formato', icono: RemoveFormatting, accion: (e) => e.chain().focus().unsetAllMarks().clearNodes().run() },
            { id: 'mayusculas', nombre: 'Cambiar mayúsculas y minúsculas', icono: CaseSensitive, flecha: true, abre: 'mayusculas', disponible: haySeleccion }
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
            { id: 'vinetas', nombre: 'Viñetas', icono: List, accion: (e) => e.chain().focus().toggleBulletList().run(), activo: (e) => e.isActive('bulletList') },
            { id: 'numeracion', nombre: 'Numeración', icono: ListOrdered, accion: (e) => e.chain().focus().toggleOrderedList().run(), activo: (e) => e.isActive('orderedList') },
            // REQ-014: ocupa el lugar de «Lista multinivel» de Word; extensión declarada respecto de la SPEC.
            { id: 'lista-de-tareas', nombre: 'Lista de tareas', icono: ListChecks, accion: (e) => e.chain().focus().toggleTaskList().run(), activo: (e) => e.isActive('taskList') }
          ],
          [
            { id: 'disminuir-sangria', nombre: 'Disminuir sangría', icono: IndentDecrease, ...sangria('liftListItem') },
            { id: 'aumentar-sangria', nombre: 'Aumentar sangría', icono: IndentIncrease, ...sangria('sinkListItem') },
            { id: 'ordenar', nombre: 'Ordenar', icono: ArrowDownAZ, accion: (e) => ordenar(e), disponible: puedeOrdenar },
            // REQ-016: solo de vista; no cambia el documento.
            { id: 'mostrar-todo', nombre: 'Mostrar todo', atajo: 'Ctrl+Mayús+8', icono: Pilcrow, accion: alternarMarcas, activo: marcasVisibles },
            // REQ-004 D-04: en Word la línea horizontal está dentro del menú de Bordes; aquí es su acción directa.
            { id: 'bordes', nombre: 'Línea horizontal', icono: Grid2x2, accion: (e) => e.chain().focus().setHorizontalRule().run() }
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
  GRUPO_INSERTAR,
  {
    nombre: 'Edición',
    bloques: [
      {
        tipo: 'columna',
        controles: [
          { id: 'buscar', nombre: 'Buscar', atajo: 'Ctrl+F', icono: Search, texto: 'Buscar', abre: 'buscar' },
          { id: 'reemplazar', nombre: 'Reemplazar', atajo: 'Ctrl+H', icono: Replace, texto: 'Reemplazar', abre: 'reemplazar' },
          { id: 'seleccionar', nombre: 'Seleccionar todo', atajo: 'Ctrl+A', icono: MousePointer, texto: 'Seleccionar', accion: (e) => e.chain().focus().selectAll().run() }
        ]
      }
    ]
  },
  {
    // REQ-009 D-02: extensión declarada respecto de la SPEC. No depende del documento.
    nombre: 'Tema',
    bloques: [
      {
        tipo: 'grande',
        control: { id: 'tema-oscuro', nombre: 'Tema oscuro', icono: Moon, texto: 'Tema oscuro', accion: alternarTema, activo: () => temaActual() === 'oscuro' }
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
