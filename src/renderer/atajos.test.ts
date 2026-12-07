import { Editor } from '@tiptap/core'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  combinacionDe,
  comandoDeTecla,
  COMANDOS,
  deFabrica,
  ejecutarAtajo,
  fijarTabla,
  iniciarAtajos,
  motivoDeRechazo,
  paraGuardar,
  tablaDesde,
  tablaVigente
} from './atajos'
import { abrirMarkdown, EXTENSIONES, guardarMarkdown } from './markdown'

const LF = { frontMatter: '', saltoDeLinea: '\n' } as const
const FABRICA = tablaDesde(null)

// El equipo (localStorage) se simula: en los tests no hay navegador.
let guardado: Record<string, string> = {}
beforeEach(() => {
  guardado = {}
  vi.stubGlobal('localStorage', {
    getItem: (clave: string) => guardado[clave] ?? null,
    setItem: (clave: string, valor: string) => {
      guardado[clave] = valor
    }
  })
  iniciarAtajos()
})
afterEach(() => vi.unstubAllGlobals())

function editorCon(markdown: string): Editor {
  const editor = new Editor({ element: null, extensions: EXTENSIONES, content: abrirMarkdown(markdown).documento })
  editor.commands.selectAll()
  return editor
}

const tecla = (key: string, mods: { ctrl?: boolean; shift?: boolean; alt?: boolean; code?: string } = {}) => ({
  key,
  code: mods.code ?? '',
  ctrlKey: Boolean(mods.ctrl),
  shiftKey: Boolean(mods.shift),
  altKey: Boolean(mods.alt)
})

test('atajosDeFabricaSonLosDeHoyYNoSeRepiten', () => {
  expect(FABRICA).toMatchObject({
    nuevo: 'Ctrl+N',
    abrir: 'Ctrl+O',
    guardar: 'Ctrl+S',
    'guardar-como': 'Ctrl+Mayús+S',
    negrita: 'Ctrl+B',
    cursiva: 'Ctrl+I',
    subrayado: 'Ctrl+U',
    'mostrar-todo': 'Ctrl+Mayús+8',
    buscar: 'Ctrl+F',
    reemplazar: 'Ctrl+H',
    vinculo: 'Ctrl+K',
    acercar: 'Ctrl++',
    alejar: 'Ctrl+-',
    'zoom-normal': 'Ctrl+0'
  })
  const usados = Object.values(FABRICA).filter(Boolean)
  expect(new Set(usados).size).toBe(usados.length)
  expect(new Set(COMANDOS.map((c) => c.id)).size).toBe(COMANDOS.length)
})

test('soloQuedanFijosLosDelSistema', () => {
  expect(COMANDOS.filter((c) => c.fijo).map((c) => c.id)).toEqual(['pegar', 'cortar', 'copiar', 'deshacer', 'repetir'])
  expect(comandoDeTecla('Ctrl+C', FABRICA)).toBeNull() // lo atiende el sistema
})

test('combinacionDeUsaLosNombresDeLaSpec', () => {
  expect(combinacionDe(tecla('s', { ctrl: true }))).toBe('Ctrl+S')
  expect(combinacionDe(tecla('S', { ctrl: true, shift: true }))).toBe('Ctrl+Mayús+S')
  expect(combinacionDe(tecla('(', { ctrl: true, shift: true, code: 'Digit8' }))).toBe('Ctrl+Mayús+8')
  expect(combinacionDe(tecla('+', { ctrl: true }))).toBe('Ctrl++')
  expect(combinacionDe(tecla('F5'))).toBe('F5')
  expect(combinacionDe(tecla('Control', { ctrl: true }))).toBeNull()
})

test('atajoCambiadoEjecutaElComando', () => {
  fijarTabla({ ...FABRICA, negrita: 'Ctrl+Mayús+N' })
  const editor = editorCon('texto')
  expect(ejecutarAtajo(editor, 'Ctrl+Mayús+N')).toBe(true)
  expect(guardarMarkdown(editor.getJSON(), LF)).toBe('**texto**\n')
})

test('atajoAnteriorDejaDeFuncionar', () => {
  fijarTabla({ ...FABRICA, negrita: 'Ctrl+Mayús+N' })
  expect(comandoDeTecla('Ctrl+B', tablaVigente())).toBe('bloquear') // también se le quita al editor
  const editor = editorCon('texto')
  expect(ejecutarAtajo(editor, 'Ctrl+B')).toBe(true)
  expect(guardarMarkdown(editor.getJSON(), LF)).toBe('texto\n')
})

test('atajoDeLaCintaNoActuaMientrasSeEscribeEnUnCampo', () => {
  const editor = editorCon('texto')
  expect(ejecutarAtajo(editor, 'Ctrl+B', true)).toBe(false)
  expect(guardarMarkdown(editor.getJSON(), LF)).toBe('texto\n')
})

test('guardarComoYaNoTachaElTexto', () => {
  // La librería del editor usa Ctrl+Mayús+S para tachar; el manejador central la reserva para Guardar como.
  expect(comandoDeTecla('Ctrl+Mayús+S', FABRICA)).toBe('guardar-como')
})

test('restablecerVuelveAlDeFabrica', () => {
  const cambiada = { ...FABRICA, negrita: 'Ctrl+Mayús+N', 'titulo-1': 'Ctrl+Alt+1' }
  const restablecida = { ...cambiada, negrita: deFabrica('negrita'), 'titulo-1': deFabrica('titulo-1') }
  expect(motivoDeRechazo('titulo-1', deFabrica('titulo-1'), cambiada)).toBeNull() // de fábrica no tiene atajo
  expect(restablecida).toEqual(FABRICA)
  expect(paraGuardar(restablecida)).toBe('{}')
})

test('combinacionRepetidaSeRechaza', () => {
  expect(motivoDeRechazo('cursiva', 'Ctrl+B', FABRICA)).toBe('Ya la usa «Negrita»')
  expect(motivoDeRechazo('negrita', 'Ctrl+C', FABRICA)).toBe('Ya la usa «Copiar»')
  expect(motivoDeRechazo('negrita', 'N', FABRICA)).toMatch(/Ctrl o Alt/)
  expect(motivoDeRechazo('negrita', 'Ctrl+B', FABRICA)).toBeNull() // la suya
  expect(motivoDeRechazo('titulo-1', 'Ctrl+Alt+1', FABRICA)).toBeNull()
})

test('atajosSeRecuerdanEntreSesiones', () => {
  fijarTabla({ ...FABRICA, negrita: 'Ctrl+Mayús+N' })
  expect(guardado.atajos).toBe('{"negrita":"Ctrl+Mayús+N"}') // solo lo cambiado
  iniciarAtajos() // otra sesión
  expect(tablaVigente().negrita).toBe('Ctrl+Mayús+N')
  expect(tablaDesde('no es json')).toEqual(FABRICA)
  expect(tablaDesde('{"copiar":"Ctrl+Q","inexistente":"Ctrl+J"}')).toEqual(FABRICA) // fijos y desconocidos se ignoran
})
