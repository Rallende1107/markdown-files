# MD Editor — código

Editor de archivos `.md` con vista tipo procesador de textos. Electron + React + TypeScript.
Specs y reglas de trabajo: `../CLAUDE.md` y `../08_requerimientos/`.

## Comandos

| Comando | Qué hace |
|---------|----------|
| `npm install` | Instala dependencias. El binario de Electron se descarga la primera vez que se ejecuta `npm run dev` |
| `npm run dev` | Abre la aplicación en modo desarrollo |
| `npm test` | Tests |
| `npm run typecheck` | Revisión de tipos |
| `npm run build:exe` | Genera `dist/MD Editor <versión>.exe` (portable, un solo archivo) |
| `npm run tokens` | Regenera `src/renderer/tokens.css` desde `../01_fuente/spec-output/design-tokens.json`. Solo si cambia la SPEC |

## Estructura

```
scripts/tokens.mjs     genera tokens.css
src/main/              proceso principal: ventana, diálogos y lectura/escritura de archivos
src/preload/           puente con el renderer: lo único del sistema que ve la interfaz (window.archivos)
src/renderer/          interfaz React: un archivo por región (BarraTitulo, FilaPestanas, Cinta, BarraEstado)
                       markdown.ts: conversión .md <-> documento (sin interfaz)
                       documento.ts: archivo abierto y comandos Nuevo, Abrir, Guardar, Guardar como
                       cintaInicio.ts: controles de la cinta de Inicio y lo que hace cada uno
                       tokens.css (generado) y app.css
```

Colores y medidas se usan siempre como variables de `tokens.css` (`var(--color-background-titlebar)`),
nunca escritos a mano.

## Estado actual (2026-12-06)

| Ítem | Estado |
|------|--------|
| REQ implementados | REQ-001 (fundaciones), REQ-002 (ventana principal), REQ-003 (archivo), REQ-004 (formato desde Inicio) |
| Interfaz | Barra de título, pestañas, cinta de Inicio, hoja editable y barra de estado. Abre, muestra y guarda `.md` (menú Archivo, Ctrl+N/O/S). La cinta de Inicio da formato (negrita, cursiva, subrayado, tachado, listas, sangría, títulos, cita, línea horizontal); sin menús desplegables |
| Tests | 34/34 |
| Markdown | CommonMark + GFM; ver `../03_contratos/dialecto_markdown_v1.1.md` y `mapeo_comando_markdown_v1.0.md`. HTML incrustado y notas al pie no se conservan (se avisa al abrir) |
| Ejecutable | Portable x64, 108 MB, sin icono propio ni firma |
