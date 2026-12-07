import { expect, test } from 'vitest'
import { abrirMarkdown, compactarTabla, contenidoNoSoportado, guardarMarkdown, rutaDeImagen } from './markdown'

/** Abre y guarda sin editar. */
function idaYVuelta(texto: string): string {
  const { documento, envoltura } = abrirMarkdown(texto)
  return guardarMarkdown(documento, envoltura)
}

test('titulosYParrafosSeConservan', () => {
  const md = '# Título 1\n\n## Título 2\n\n###### Título 6\n\nUn párrafo.\n\nOtro párrafo\ncon dos líneas.\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('formatoEnLineaSeConserva', () => {
  const md = 'Con **negrita**, *cursiva*, ~~tachado~~, `código` y [vínculo](https://example.com "título").\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('listasAnidadasYDeTareasSeConservan', () => {
  const md = '- uno\n- dos\n  - anidado\n    1. numerado\n    2. otro\n\n- [ ] pendiente\n  - [x] hecha\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('tablaSeConserva', () => {
  const md = '| Col A | Col B |\n|:------|------:|\n| a1 | b1 |\n| a2 **x** | `b2` |\n'
  // Se conservan las celdas y la alineación de columnas; el separador queda con tres guiones.
  expect(idaYVuelta(md)).toBe('| Col A | Col B |\n| :--- | ---: |\n| a1 | b1 |\n| a2 **x** | `b2` |\n')
})

// REQ-007: la tabla no se rellena con espacios ni lleva líneas en blanco de más.
test('tablaSeGuardaCompacta', () => {
  const md =
    'Antes.\n\n| Campo | Valor |\n| --- | --- |\n| **Versión** | 0.2 (reemplaza a la 0.1 del mismo día) |\n|  | celda anterior vacía |\n\nDespués.\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('tablaCompactaConservaLasTresAlineaciones', () => {
  const md = '| a | b | c |\n| :--- | ---: | :---: |\n| 1 | 2 | 3 |\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('barraDentroDeUnaCeldaNoLaParte', () => {
  const md = '| a | b |\n| --- | --- |\n| `x \\| y` | z \\| w |\n'
  expect(idaYVuelta(md)).toBe(md)
  expect(compactarTabla('| a \\| b   | c    |\n| ------- | ---- |')).toBe('| a \\| b | c |\n| --- | --- |')
})

test('tablaAlFinalDeUnaListaODeUnaCitaSigueSiendoTabla', () => {
  const md = '> | a | b |\n> | --- | --- |\n> | 1 | 2 |\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('bloqueDeCodigoYCitaSeConservan', () => {
  const md = '> cita\n> segunda línea\n\n```js\nconst a = 1 < 2 && "x"\n```\n\n---\n\nfin\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('imagenConservaSuRuta', () => {
  const md = '![texto alternativo](img/foto.png "título")\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('saltoDeLineaDuroSeConserva', () => {
  const md = 'primera  \nsegunda\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('frontMatterSeReponeIgual', () => {
  const md = '---\ntitulo: "Prueba: con *asteriscos*"\netiquetas: [a, b]\n---\n# Hola\n'
  expect(idaYVuelta(md)).toBe(md)
})

test('saltoDeLineaCrlfSeConserva', () => {
  const md = '# Hola\r\n\r\nTexto.\r\n'
  expect(idaYVuelta(md)).toBe(md)
  expect(idaYVuelta('# Hola\n\nTexto.\n')).not.toContain('\r')
})

test('segundaPasadaNoCambiaNada', () => {
  // Entrada con sintaxis que se normaliza: la segunda pasada debe dar lo mismo que la primera.
  const md = '* uno\n* dos\n\n_cursiva_ y __negrita__\n\nTítulo\n======\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nQ&A, 2 < 3\n'
  const primera = idaYVuelta(md)
  expect(idaYVuelta(primera)).toBe(primera)
  for (const palabra of ['uno', 'dos', 'cursiva', 'negrita', 'Título']) expect(primera).toContain(palabra)
})

test('documentoVacioSeGuardaVacio', () => {
  expect(idaYVuelta('')).toBe('')
})

test('avisaDeHtmlYNotasAlPie', () => {
  expect(contenidoNoSoportado('Texto con <kbd>Ctrl</kbd>.\n')).toEqual(['HTML incrustado (etiquetas o comentarios)'])
  expect(contenidoNoSoportado('antes\n\n<!-- nota -->\n')).toHaveLength(1)
  expect(contenidoNoSoportado('Texto[^1].\n\n[^1]: La nota.\n')).toEqual(['Notas al pie'])
  expect(contenidoNoSoportado('# Normal\n\n2 < 3 y **negrita**\n')).toEqual([])
})

test('imagenRelativaSeResuelveContraLaCarpetaDelArchivo', () => {
  expect(rutaDeImagen('img/mi foto.png', 'C:\\docs\\notas')).toBe('file:///C:/docs/notas/img/mi%20foto.png')
  expect(rutaDeImagen('https://example.com/a.png', 'C:\\docs')).toBe('https://example.com/a.png')
  expect(rutaDeImagen('img/a.png', '')).toBe('img/a.png')
})
