import { Minus, Plus } from 'lucide-react'

// Texto fijo y zoom sin acción: el recuento y el zoom reales llegan en el REQ de cierre del MVP.
export function BarraEstado() {
  return (
    <footer className="barra-estado">
      <span>0 palabras</span>
      <div className="zoom">
        <Minus />
        <span className="zoom-deslizador" />
        <Plus />
        <span>100%</span>
      </div>
    </footer>
  )
}
