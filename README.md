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
| `npm run tokens` | Regenera `src/renderer/tokens.css` desde `../01_fuente/spec-output/design-tokens.json` y `../03_contratos/tokens_tema_oscuro_v1.0.json` (colores del tema oscuro). Solo si cambia alguno de los dos |

## Estructura

```
scripts/tokens.mjs     genera tokens.css
src/main/              proceso principal: ventana, diálogos y lectura/escritura de archivos
src/preload/           puente con el renderer: lo único del sistema que ve la interfaz (window.archivos)
src/renderer/          interfaz React: un archivo por región (BarraTitulo, FilaPestanas, Cinta, BarraEstado)
                       markdown.ts: conversión .md <-> documento (sin interfaz)
                       documento.ts: archivo abierto y comandos Nuevo, Abrir, Guardar, Guardar como
                       cintaInicio.ts, cintaInsertar.ts: controles de la cinta (el grupo Insertar va aparte) y lo que hace cada uno
                       MenuTabla.tsx, DialogoVinculo.tsx: cuadrícula de tabla y diálogo de vínculo
                       tabla.ts, MenuContextualTabla.tsx: comandos para editar una tabla y su menú (clic derecho)
                       mayusculas.ts: cambiar mayúsculas y minúsculas del texto seleccionado
                       ordenar.ts: ordenar la lista del cursor o los párrafos seleccionados
                       buscar.ts, BarraBuscar.tsx: buscar y reemplazar (librería prosemirror-search) y su barra
                       tema.ts: tema claro u oscuro; se recuerda entre sesiones
                       indice.ts: tabla de contenido (anclas con github-slugger) y salto al título
                       copiarFormato.ts: copiar formato (formato pendiente en el estado del editor)
                       atajos.ts, Opciones.tsx: tabla única de atajos, único manejador de teclado y diálogo Archivo › Opciones
                       zoom.ts: zoom de la hoja (Ctrl + rueda; sus atajos de teclado están en atajos.ts)
                       tokens.css (generado; un bloque por tema) y app.css
```

Colores y medidas se usan siempre como variables de `tokens.css` (`var(--color-background-titlebar)`),
nunca escritos a mano.

## Estado actual (2026-12-07)

| Ítem | Estado |
|------|--------|
| REQ implementados | REQ-001 (fundaciones), REQ-002 (ventana principal), REQ-003 (archivo), REQ-004 (formato desde Inicio), REQ-005 (insertar tabla, imagen y vínculo), REQ-006 (edición de tabla), REQ-007 (tablas compactas al guardar), REQ-008 (limpieza de la cinta), REQ-009 (tema oscuro), REQ-010 (recuento de palabras y zoom), REQ-011 (ocultar y desplegar la cinta), REQ-012 (buscar y reemplazar), REQ-013 (cambiar mayúsculas y minúsculas), REQ-014 (lista de tareas), REQ-015 (ordenar), REQ-016 (mostrar todo), REQ-018 (borrar formato a texto normal), REQ-019 (ordenar filas de tabla), REQ-017 (tabla de contenido), REQ-020 (copiar formato), REQ-021 (opciones y atajos) |
| Interfaz | Barra de título, pestañas Archivo e Inicio, cinta de Inicio, hoja editable y barra de estado. Abre, muestra y guarda `.md` (menú Archivo, Ctrl+N/O/S). Archivo › Opciones abre un diálogo para cambiar los atajos de teclado de cualquier comando (salvo Copiar, Cortar, Pegar, Deshacer y Rehacer); se recuerdan entre sesiones. La cinta de Inicio da formato (negrita, cursiva, subrayado, tachado, listas de viñetas, numeradas y de tareas, sangría, títulos, cita, línea horizontal) y trae el grupo Insertar: Tabla (cuadrícula), Imágenes (desde el equipo), Vínculo (diálogo, Ctrl+K) y Tabla de contenido (índice de los títulos 1 a 3 con vínculos `#ancla` al estilo GitHub; el mismo botón lo actualiza; Ctrl+clic en un vínculo interno salta a su título). Buscar (Ctrl+F) y Reemplazar (Ctrl+H) abren una barra sobre la hoja que resalta las coincidencias, las recorre y reemplaza una o todas. Copiar formato (Portapapeles) recuerda las marcas y el tipo de bloque del cursor y los aplica una vez al texto donde se suelte el ratón; Esc cancela. Cambiar mayúsculas y minúsculas abre un menú de cinco opciones sobre el texto seleccionado. Ordenar deja de la A a la Z (y con otro clic de la Z a la A) la lista del cursor o los párrafos seleccionados. Mostrar todo (Ctrl+Mayús+8) dibuja las marcas de párrafo. Clic derecho sobre una tabla: insertar y eliminar filas y columnas, eliminar tabla y ordenar las filas por la columna del cursor (A a Z o Z a A). Barra de estado con recuento de palabras y zoom de 10 a 500 % (botones, deslizador, Ctrl +, Ctrl -, Ctrl+0, Ctrl + rueda). La cinta se contrae con la flecha de su esquina inferior derecha o con doble clic en la pestaña Inicio, y se despliega pulsándola. Tema oscuro (paleta propia basada en Night Owl) con el botón «Tema oscuro» del grupo Tema de Inicio; se recuerda entre sesiones y la primera vez sigue el modo de Windows |
| Tests | 144/144 |
| Markdown | CommonMark + GFM; ver `../03_contratos/dialecto_markdown_v1.3.md` y `mapeo_comando_markdown_v1.15.md`. HTML incrustado y notas al pie no se conservan (se avisa al abrir) |
| Ejecutable | Portable x64, 108 MB, sin icono propio ni firma |
