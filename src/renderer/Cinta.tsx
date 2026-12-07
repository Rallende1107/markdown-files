import { ChevronDown } from 'lucide-react'
import { BotonCinta } from './BotonCinta'
import type { Bloque, Grupo } from './cintaInicio'

function BloqueCinta({ bloque }: { bloque: Bloque }) {
  switch (bloque.tipo) {
    case 'grande':
      return <BotonCinta control={bloque.control} grande />
    case 'columna':
      return (
        <div className="cinta-columna">
          {bloque.controles.map((control) => (
            <BotonCinta key={control.id} control={control} />
          ))}
        </div>
      )
    case 'filas':
      return (
        <div className="cinta-filas">
          {bloque.filas.map((fila, i) => (
            <div key={i} className="cinta-fila">
              {fila.map((control) => (
                <BotonCinta key={control.id} control={control} />
              ))}
            </div>
          ))}
        </div>
      )
    case 'galeria':
      return (
        <div className="galeria">
          {bloque.estilos.map((estilo) => (
            <button
              key={estilo.id}
              className={`estilo estilo-${estilo.id}${estilo.seleccionado ? ' seleccionado' : ''}`}
              disabled={estilo.deshabilitado}
              title={estilo.nombre}
            >
              {estilo.nombre}
            </button>
          ))}
          <button className="galeria-expandir" title="Estilos" aria-label="Estilos">
            <ChevronDown className="flecha" />
          </button>
        </div>
      )
  }
}

export function Cinta({ grupos }: { grupos: Grupo[] }) {
  return (
    <div className="cinta">
      {grupos.map((grupo) => (
        <section key={grupo.nombre} className="cinta-grupo">
          <div className="cinta-grupo-cuerpo">
            {grupo.bloques.map((bloque, i) => (
              <BloqueCinta key={i} bloque={bloque} />
            ))}
          </div>
          <div className="cinta-grupo-nombre">{grupo.nombre}</div>
        </section>
      ))}
    </div>
  )
}
