// REQ-002 D-02: solo estas cuatro. En este REQ el clic no cambia de pestaña.
const PESTANAS = ['Archivo', 'Inicio', 'Insertar', 'Vista']
const ACTIVA = 'Inicio'

export function FilaPestanas() {
  return (
    <nav className="fila-pestanas">
      {PESTANAS.map((pestana) => (
        <button key={pestana} className={pestana === ACTIVA ? 'pestana activa' : 'pestana'}>
          <span>{pestana}</span>
        </button>
      ))}
    </nav>
  )
}
