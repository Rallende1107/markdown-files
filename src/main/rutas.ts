/** Guardar como: agrega `.md` si la ruta elegida no termina en `.md` ni `.markdown`. */
export function conExtensionMd(ruta: string): string {
  return /\.(md|markdown)$/i.test(ruta) ? ruta : `${ruta}.md`
}

/** Primer argumento del ejecutable que sea un archivo Markdown (arrastrar sobre el .exe, «Abrir con»). */
export function archivoDeArgumentos(argumentos: string[]): string | undefined {
  return argumentos.slice(1).find((argumento) => /\.(md|markdown)$/i.test(argumento))
}
