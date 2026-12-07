// Genera src/renderer/tokens.css a partir de la SPEC (REQ-001, CAMBIO-02)
// y de la paleta del tema oscuro (REQ-009), que solo trae colores.
// Uso: npm run tokens
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ORIGEN = new URL('../../01_fuente/spec-output/design-tokens.json', import.meta.url)
const ORIGEN_OSCURO = new URL('../../03_contratos/tokens_tema_oscuro_v1.0.json', import.meta.url)
const DESTINO = new URL('../src/renderer/tokens.css', import.meta.url)
const DESCRIPTIVOS = ['source', 'note', 'approximate', 'estimated', 'fromSystem']

function valorCss(ruta, valor) {
  if (typeof valor === 'string') return valor.startsWith('#') ? valor : `"${valor}"`
  return ruta.includes('fontWeight') ? String(valor) : `${valor}px`
}

function recorrer(lineas, ruta, nodo) {
  if (typeof nodo !== 'object') {
    lineas.push(`  --${ruta.join('-')}: ${valorCss(ruta, nodo)};`)
  } else if ('value' in nodo) {
    recorrer(lineas, ruta, nodo.value)
  } else {
    for (const [clave, hijo] of Object.entries(nodo)) {
      if (!DESCRIPTIVOS.includes(clave)) recorrer(lineas, [...ruta, clave], hijo)
    }
  }
  return lineas
}

const { meta, ...tokens } = JSON.parse(readFileSync(ORIGEN, 'utf8'))
const claro = recorrer([], [], tokens)
const oscuro = recorrer([], ['color'], JSON.parse(readFileSync(ORIGEN_OSCURO, 'utf8')).color)

writeFileSync(
  DESTINO,
  `/* Generado por scripts/tokens.mjs desde design-tokens.json (${meta.capturedAt}). No editar a mano. */\n:root {\n${claro.join('\n')}\n}\n\n` +
    `/* Tema oscuro (REQ-009): desde 03_contratos/tokens_tema_oscuro_v1.0.json. Solo colores. */\n:root[data-tema='oscuro'] {\n${oscuro.join('\n')}\n}\n`
)
console.log(`${claro.length} variables y ${oscuro.length} del tema oscuro escritas en ${fileURLToPath(DESTINO)}`)
