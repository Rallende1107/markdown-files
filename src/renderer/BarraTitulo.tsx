import { FileText, Redo, Save, Undo } from 'lucide-react'

export const NOMBRE_APP = 'MD Editor'

// Los botones Minimizar, Maximizar y Cerrar los dibuja Windows (titleBarOverlay en src/main).
export function BarraTitulo({ documento }: { documento: string }) {
  return (
    <header className="barra-titulo">
      <FileText className="icono-app" />
      <div className="acceso-rapido">
        <button title="Guardar" aria-label="Guardar">
          <Save />
        </button>
        <button title="Deshacer" aria-label="Deshacer">
          <Undo />
        </button>
        <button title="Repetir" aria-label="Repetir">
          <Redo />
        </button>
      </div>
      <span className="titulo-documento">
        {documento} - {NOMBRE_APP}
      </span>
    </header>
  )
}
