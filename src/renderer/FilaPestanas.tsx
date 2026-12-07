import { useRef, useState } from 'react'

// REQ-008 D-04: solo Archivo e Inicio.

export type EntradaDeMenu = { texto: string; atajo: string; accion: () => void }

// «Archivo» abre un menú simple hasta que exista la pantalla de Archivo (REQ-003 D-02).
export function FilaPestanas(props: {
  menuArchivo: EntradaDeMenu[]
  // REQ-011: con la cinta contraída Inicio no se marca; pulsarla la despliega y el doble clic la contrae.
  contraida: boolean
  alContraer: (contraida: boolean) => void
}) {
  const { menuArchivo } = props
  // El primer clic de un doble clic ya desplegó la cinta: ese doble clic no debe volver a contraerla.
  const acabaDeDesplegar = useRef(false)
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
      <button
        className={props.contraida ? 'pestana' : 'pestana activa'}
        // preventDefault: pulsar la pestaña no le quita el foco ni la selección a la hoja
        onMouseDown={(evento) => evento.preventDefault()}
        onClick={(evento) => {
          if (evento.detail <= 1) acabaDeDesplegar.current = props.contraida
          props.alContraer(false)
        }}
        onDoubleClick={() => !acabaDeDesplegar.current && props.alContraer(true)}
      >
        <span>Inicio</span>
      </button>
    </nav>
  )
}
