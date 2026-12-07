import { useState } from 'react'

// REQ-002 D-02: solo estas cuatro. Vista aún no tiene cinta: no cambia de pestaña.
export type Pestana = 'Inicio' | 'Insertar'
const PESTANAS = ['Inicio', 'Insertar', 'Vista'] as const

export type EntradaDeMenu = { texto: string; atajo: string; accion: () => void }

// «Archivo» abre un menú simple hasta que exista la pantalla de Archivo (REQ-003 D-02).
export function FilaPestanas(props: { menuArchivo: EntradaDeMenu[]; activa: Pestana; alCambiar: (pestana: Pestana) => void }) {
  const { menuArchivo } = props
  const [abierto, setAbierto] = useState(false)

  return (
    <nav className="fila-pestanas">
      <button className="pestana" aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        <span>Archivo</span>
      </button>
      {abierto && (
        <>
          <div className="menu-fondo" onClick={() => setAbierto(false)} />
          <div className="menu" role="menu" onKeyDown={(e) => e.key === 'Escape' && setAbierto(false)}>
            {menuArchivo.map((entrada) => (
              <button
                key={entrada.texto}
                role="menuitem"
                onClick={() => {
                  setAbierto(false)
                  entrada.accion()
                }}
              >
                <span>{entrada.texto}</span>
                <span className="menu-atajo">{entrada.atajo}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {PESTANAS.map((pestana) => (
        <button
          key={pestana}
          className={pestana === props.activa ? 'pestana activa' : 'pestana'}
          // preventDefault: cambiar de pestaña no le quita el foco ni la selección a la hoja
          onMouseDown={(evento) => evento.preventDefault()}
          onClick={() => pestana !== 'Vista' && props.alCambiar(pestana)}
        >
          <span>{pestana}</span>
        </button>
      ))}
    </nav>
  )
}
