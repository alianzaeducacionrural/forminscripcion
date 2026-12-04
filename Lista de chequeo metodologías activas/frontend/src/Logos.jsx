import l1 from './assets/logo-1-evidencia-potencial.png'
import l2 from './assets/logo-2-comite-cafeteros.png'
import l3 from './assets/logo-3-alcaldia-manizales.png'

export default function Logos() {
  return (
    <div className="logos">
      <img src={l1} alt="Evidencia Potencial" />
      <img src={l2} alt="Comité de Cafeteros de Caldas" />
      <img src={l3} alt="Alcaldía de Manizales" />
    </div>
  )
}
