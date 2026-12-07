import { useState } from 'react'
import { CUADRICULA_DE_TABLA } from './cintaInsertar'

// Menú del botón Tabla: solo la cuadrícula de selección (REQ-005 CAMBIO-03, D-02).
// Referencia: screenshots/11-insertar-m03-tabla.png.
export function MenuTabla(props: {
  posicion: { left: number; top: number }
  alElegir: (columnas: number, filas: number) => void
  alCerrar: () => void
}) {
  const [tamano, setTamano] = useState({ columnas: 0, filas: 0 })
  const { columnas, filas } = CUADRICULA_DE_TABLA

  return (
    <>
      <div className="menu-fondo" onMouseDown={(evento) => evento.preventDefault()} onClick={props.alCerrar} />
      <div
        className="menu menu-tabla"
        role="menu"
        style={props.posicion}
        // preventDefault: elegir en la cuadrícula no le quita el foco ni la selección a la hoja
        onMouseDown={(evento) => evento.preventDefault()}
        onMouseLeave={() => setTamano({ columnas: 0, filas: 0 })}
      >
        <div className="menu-encabezado">
          {tamano.columnas ? `Tabla de ${tamano.columnas}x${tamano.filas}` : 'Insertar tabla'}
        </div>
        <div className="cuadricula-tabla" style={{ gridTemplateColumns: `repeat(${columnas}, auto)` }}>
          {Array.from({ length: columnas * filas }, (_, i) => {
            const celda = { columnas: (i % columnas) + 1, filas: Math.floor(i / columnas) + 1 }
            const marcada = celda.columnas <= tamano.columnas && celda.filas <= tamano.filas
            return (
              <button
                key={i}
                role="menuitem"
                className={marcada ? 'marcada' : undefined}
                aria-label={`Tabla de ${celda.columnas}x${celda.filas}`}
                onMouseEnter={() => setTamano(celda)}
                onClick={() => props.alElegir(celda.columnas, celda.filas)}
              />
            )
          })}
        </div>
      </div>
    </>
  )
}
