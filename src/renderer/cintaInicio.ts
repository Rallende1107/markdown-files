// Contenido de la cinta de Inicio (REQ-002, CAMBIO-03). Nombres según SPEC.md L1258–1330.
// Solo apariencia: ningún control ejecuta acciones todavía.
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
}

export type Estilo = {
  id: string
  nombre: string
  seleccionado?: boolean
  deshabilitado?: boolean
}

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
      { tipo: 'grande', control: { id: 'pegar', nombre: 'Pegar', icono: ClipboardPaste, texto: 'Pegar', flecha: true } },
      {
        tipo: 'columna',
        controles: [
          { id: 'cortar', nombre: 'Cortar', icono: Scissors, texto: 'Cortar' },
          { id: 'copiar', nombre: 'Copiar', icono: Copy, texto: 'Copiar' },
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
            { id: 'mayusculas', nombre: 'Cambiar mayúsculas y minúsculas', icono: CaseSensitive, flecha: true },
            { id: 'borrar-formato', nombre: 'Borrar formato', icono: RemoveFormatting }
          ],
          [
            { id: 'negrita', nombre: 'Negrita', icono: Bold },
            { id: 'cursiva', nombre: 'Cursiva', icono: Italic },
            { id: 'subrayado', nombre: 'Subrayado', icono: Underline, flecha: true },
            { id: 'tachado', nombre: 'Tachado', icono: Strikethrough },
            { id: 'subindice', nombre: 'Subíndice', icono: Subscript },
            { id: 'superindice', nombre: 'Superíndice', icono: Superscript },
            { id: 'efectos-texto', nombre: 'Efectos de texto y tipografía', icono: Type, flecha: true, deshabilitado: true },
            { id: 'resaltado', nombre: 'Color de resaltado del texto', icono: Highlighter, flecha: true },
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
            { id: 'vinetas', nombre: 'Viñetas', icono: List, flecha: true },
            { id: 'numeracion', nombre: 'Numeración', icono: ListOrdered, flecha: true },
            { id: 'lista-multinivel', nombre: 'Lista multinivel', icono: ListTree, flecha: true },
            { id: 'disminuir-sangria', nombre: 'Disminuir sangría', icono: IndentDecrease },
            { id: 'aumentar-sangria', nombre: 'Aumentar sangría', icono: IndentIncrease },
            { id: 'ordenar', nombre: 'Ordenar', icono: ArrowDownAZ },
            { id: 'mostrar-todo', nombre: 'Mostrar todo', icono: Pilcrow }
          ],
          [
            { id: 'alinear-izquierda', nombre: 'Alinear a la izquierda', icono: AlignLeft, deshabilitado: true },
            { id: 'centrar', nombre: 'Centrar', icono: AlignCenter, deshabilitado: true },
            { id: 'alinear-derecha', nombre: 'Alinear a la derecha', icono: AlignRight, deshabilitado: true },
            { id: 'justificar', nombre: 'Justificar', icono: AlignJustify, deshabilitado: true },
            { id: 'interlineado', nombre: 'Espaciado entre líneas y párrafos', icono: UnfoldVertical, flecha: true, deshabilitado: true },
            { id: 'sombreado', nombre: 'Sombreado', icono: PaintBucket, flecha: true, deshabilitado: true },
            { id: 'bordes', nombre: 'Bordes', icono: Grid2x2, flecha: true }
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
          { id: 'normal', nombre: 'Normal', seleccionado: true },
          { id: 'sin-espaciado', nombre: 'Sin espaciado', deshabilitado: true },
          { id: 'titulo-1', nombre: 'Título 1' },
          { id: 'titulo-2', nombre: 'Título 2' },
          { id: 'titulo', nombre: 'Título', deshabilitado: true }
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
          { id: 'buscar', nombre: 'Buscar', icono: Search, texto: 'Buscar', flecha: true },
          { id: 'reemplazar', nombre: 'Reemplazar', icono: Replace, texto: 'Reemplazar' },
          { id: 'seleccionar', nombre: 'Seleccionar', icono: MousePointer, texto: 'Seleccionar', flecha: true }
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
