import { expect, test } from 'vitest'
import { archivoDeArgumentos, conExtensionMd } from './rutas'

test('guardarComoAgregaExtensionMd', () => {
  expect(conExtensionMd('C:\\docs\\notas')).toBe('C:\\docs\\notas.md')
  expect(conExtensionMd('C:\\docs\\notas.txt')).toBe('C:\\docs\\notas.txt.md')
  expect(conExtensionMd('C:\\docs\\notas.md')).toBe('C:\\docs\\notas.md')
  expect(conExtensionMd('C:\\docs\\NOTAS.MD')).toBe('C:\\docs\\NOTAS.MD')
})

test('ejecutableAbreElMdQueRecibe', () => {
  expect(archivoDeArgumentos(['MD Editor.exe', 'C:\\docs\\a.md'])).toBe('C:\\docs\\a.md')
  expect(archivoDeArgumentos(['electron.exe', '.', '--flag'])).toBeUndefined()
  expect(archivoDeArgumentos(['C:\\apps\\editor.md\\app.exe'])).toBeUndefined()
})
