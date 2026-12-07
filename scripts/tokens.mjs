// Genera src/renderer/tokens.css a partir de la SPEC (REQ-001, CAMBIO-02).
// Uso: npm run tokens
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ORIGEN = new URL('../../01_fuente/spec-output/design-tokens.json', import.meta.url)
const DESTINO = new URL('../src/renderer/tokens.css', import.meta.url)
const DESCRIPTIVOS = ['source', 'note', 'approximate', 'estimated', 'fromSystem']

const lineas = []

function valorCss(ruta, valor) {
  if (typeof valor === 'string') return valor.startsWith('#') ? valor : `"${valor}"`
  return ruta.includes('fontWeight') ? String(valor) : `${valor}px`
}

function recorrer(ruta, nodo) {
  if (typeof nodo !== 'object') {
    lineas.push(`  --${ruta.join('-')}: ${valorCss(ruta, nodo)};`)
  } else if ('value' in nodo) {
    recorrer(ruta, nodo.value)
  } else {
    for (const [clave, hijo] of Object.entries(nodo)) {
      if (!DESCRIPTIVOS.includes(clave)) recorrer([...ruta, clave], hijo)
    }
  }
}

const { meta, ...tokens } = JSON.parse(readFileSync(ORIGEN, 'utf8'))
recorrer([], tokens)

writeFileSync(
  DESTINO,
  `/* Generado por scripts/tokens.mjs desde design-tokens.json (${meta.capturedAt}). No editar a mano. */\n:root {\n${lineas.join('\n')}\n}\n`
)
console.log(`${lineas.length} variables escritas en ${fileURLToPath(DESTINO)}`)
