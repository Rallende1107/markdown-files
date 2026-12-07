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
src/main/              proceso principal: crea la ventana
src/preload/           puente con el renderer (vacío)
src/renderer/          interfaz React: un archivo por región (BarraTitulo, FilaPestanas, Cinta, Hoja, BarraEstado)
                       cintaInicio.ts: contenido de la cinta de Inicio
                       tokens.css (generado) y app.css
```

Colores y medidas se usan siempre como variables de `tokens.css` (`var(--color-background-titlebar)`),
nunca escritos a mano.

## Estado actual (2026-12-06)

| Ítem | Estado |
|------|--------|
| REQ implementados | REQ-001 (fundaciones), REQ-002 (ventana principal) |
| Interfaz | Barra de título, pestañas, cinta de Inicio, hoja editable (texto simple) y barra de estado. Solo apariencia: los botones de la cinta aún no actúan; sin abrir/guardar |
| Tests | 6/6 |
| Ejecutable | Portable x64, 108 MB, sin icono propio ni firma |
