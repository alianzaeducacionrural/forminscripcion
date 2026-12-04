import { useEffect, useState } from 'react'
import { getInstituciones, post } from './api.js'
import { CIERRE, CRITERIOS, DATOS, OBJETIVO, ORIENTACION_FINAL, RESPUESTAS, TITULO } from './checklist.js'
import Logos from './Logos.jsx'

const BORRADOR = 'chequeo-metodologias-borrador'

function nuevo(previo = {}) {
  return {
    idEnvio: crypto.randomUUID(),
    institucion: previo.institucion || '', responsable: previo.responsable || '',
    docente: '', area: '', grado: '',
    fecha: new Date().toLocaleDateString('en-CA'), // AAAA-MM-DD en hora local
    criterios: Object.fromEntries(CRITERIOS.map((c) => [c.clave, { respuesta: '', observacion: '' }])),
    fortalezas: '', oportunidad: '', accion: '', evidencia: '',
  }
}

function leerBorrador() {
  try {
    const d = JSON.parse(localStorage.getItem(BORRADOR))
    if (d?.idEnvio) return d
  } catch {
    // Borrador ilegible: se empieza de cero.
  }
  return nuevo()
}

export default function App() {
  const [datos, setDatos] = useState(leerBorrador)
  const [instituciones, setInstituciones] = useState([])
  const [estado, setEstado] = useState({ enviando: false, error: '', enviado: false })

  useEffect(() => {
    getInstituciones().then(setInstituciones).catch(() => {}) // sin catálogo, el campo es de texto libre
  }, [])
  useEffect(() => {
    if (!estado.enviado) localStorage.setItem(BORRADOR, JSON.stringify(datos))
  }, [datos, estado.enviado])

  const poner = (k, v) => setDatos((d) => ({ ...d, [k]: v }))
  const ponerCriterio = (k, campo, v) =>
    setDatos((d) => ({ ...d, criterios: { ...d.criterios, [k]: { ...d.criterios[k], [campo]: v } } }))
  const respondidos = CRITERIOS.filter((c) => datos.criterios[c.clave].respuesta).length

  async function enviar(e) {
    e.preventDefault()
    setEstado({ enviando: true, error: '', enviado: false })
    try {
      await post('enviar', datos)
      localStorage.removeItem(BORRADOR)
      setEstado({ enviando: false, error: '', enviado: true })
      window.scrollTo(0, 0)
    } catch (err) {
      setEstado({ enviando: false, error: err.message, enviado: false })
    }
  }

  function otro() {
    setDatos(nuevo(datos))
    setEstado({ enviando: false, error: '', enviado: false })
  }

  if (estado.enviado) {
    return (
      <main className="hoja centrada">
        <Logos />
        <h1>Registro guardado</h1>
        <p>El seguimiento de <b>{datos.docente}</b> quedó registrado.</p>
        <button className="boton" onClick={otro}>Registrar otro docente</button>
      </main>
    )
  }

  return (
    <form className="hoja" onSubmit={enviar}>
      <header>
        <Logos />
        <p className="sigla">CEPE</p>
        <h1>{TITULO}</h1>
        <p><b>Objetivo del instrumento:</b> {OBJETIVO}</p>
      </header>

      <section>
        <h2>Datos de identificación</h2>
        <div className="campos">
          {DATOS.map((c) => (
            <label key={c.clave}>
              {c.etiqueta}
              {c.clave === 'institucion' && instituciones.length ? (
                <select required value={instituciones.includes(datos.institucion) ? datos.institucion : ''} onChange={(e) => poner(c.clave, e.target.value)}>
                  <option value="">Selecciona…</option>
                  {instituciones.map((i) => <option key={i}>{i}</option>)}
                </select>
              ) : (
                <input type={c.tipo || 'text'} required pattern={c.tipo ? undefined : '.*\\S.*'} maxLength={200} value={datos[c.clave]} onChange={(e) => poner(c.clave, e.target.value)} />
              )}
            </label>
          ))}
        </div>
      </section>

      <section>
        <h2>Criterios de valoración</h2>
        <details>
          <summary>Orientaciones técnicas para la aplicación</summary>
          {RESPUESTAS.map((r) => <p key={r.valor}><b>{r.etiqueta}:</b> {r.ayuda}</p>)}
          <p>{ORIENTACION_FINAL}</p>
        </details>
        {CRITERIOS.map((c) => (
          <fieldset key={c.clave} className="criterio">
            <legend><span className="numero">{c.numero}</span> {c.texto}</legend>
            <div className="opciones">
              {RESPUESTAS.map((r) => (
                <label key={r.valor} className={`opcion r-${r.valor}`} title={r.ayuda}>
                  <input type="radio" required name={c.clave} checked={datos.criterios[c.clave].respuesta === r.valor} onChange={() => ponerCriterio(c.clave, 'respuesta', r.valor)} />
                  {r.etiqueta}
                </label>
              ))}
            </div>
            <label>
              Observaciones
              <textarea rows={2} maxLength={2000} value={datos.criterios[c.clave].observacion} onChange={(e) => ponerCriterio(c.clave, 'observacion', e.target.value)} />
            </label>
          </fieldset>
        ))}
      </section>

      <section>
        <h2>Cierre del seguimiento</h2>
        {CIERRE.map((c) => (
          <label key={c.clave}>
            {c.etiqueta}
            <textarea rows={3} maxLength={2000} value={datos[c.clave]} onChange={(e) => poner(c.clave, e.target.value)} />
          </label>
        ))}
      </section>

      {estado.error && <p className="error" role="alert">{estado.error}</p>}
      <div className="pie">
        <span aria-live="polite">{respondidos} de {CRITERIOS.length} criterios respondidos</span>
        <button className="boton" disabled={estado.enviando}>{estado.enviando ? 'Guardando…' : 'Guardar seguimiento'}</button>
      </div>
    </form>
  )
}
