import { BarraEstado } from './BarraEstado'
import { BarraTitulo } from './BarraTitulo'
import { Cinta } from './Cinta'
import { CINTA_INICIO } from './cintaInicio'
import { FilaPestanas } from './FilaPestanas'
import { Hoja } from './Hoja'

export function App() {
  return (
    <>
      <BarraTitulo documento="Documento1" />
      <FilaPestanas />
      <Cinta grupos={CINTA_INICIO} />
      <Hoja />
      <BarraEstado />
    </>
  )
}
