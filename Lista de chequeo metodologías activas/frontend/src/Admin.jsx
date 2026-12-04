import { useEffect, useState } from 'react'
import { post } from './api.js'
import { aCSV, agrupar, distribucion, porcentaje, porcentajeGrupo, respuestasDe } from './calculos.js'
import { CIERRE, CRITERIOS, DATOS, RESPUESTAS } from './checklist.js'
import Logos from './Logos.jsx'

const ETIQUETA = Object.fromEntries(RESPUESTAS.map((r) => [r.valor, r.etiqueta]))
const VISTAS = ['Resumen', 'Respuestas individuales', 'Instituciones']
const pct = (v) => (v === null ? '—' : `${v}\u00a0%`)
const dia = (r) => String(r.fecha).slice(0, 10)
const porFecha = (a, b) => dia(b).localeCompare(dia(a))

function descargar(registros) {
  const filas = [[
    ...DATOS.map((d) => d.etiqueta), '% aplicación',
    ...CRITERIOS.flatMap((c) => [`Criterio ${c.numero}`, `Observaciones ${c.numero}`]),
    ...CIERRE.map((c) => c.etiqueta),
  ], ...registros.map((r) => [
    ...DATOS.map((d) => r[d.clave]), porcentaje(respuestasDe(r)),
    ...CRITERIOS.flatMap((c) => [ETIQUETA[r[c.clave]], r[`${c.clave}_observacion`]]),
    ...CIERRE.map((c) => r[c.clave]),
  ])]
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([aCSV(filas)], { type: 'text/csv;charset=utf-8' }))
  a.download = 'seguimiento-metodologias-activas.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

function Resumen({ registros }) {
  if (!registros.length) return <p>No hay registros con estos filtros.</p>
  const instituciones = agrupar(registros, 'institucion')
  return (
    <>
      <div className="kpis">
        <div><b>{registros.length}</b><span>seguimientos</span></div>
        <div><b>{agrupar(registros, 'docente').length}</b><span>docentes</span></div>
        <div><b>{instituciones.length}</b><span>instituciones</span></div>
        <div><b>{pct(porcentajeGrupo(registros))}</b><span>aplicación</span></div>
      </div>
      <p className="nota">% de aplicación: Sí = 1, Parcialmente = 0,5, No = 0. “Sin evidencia suficiente” no entra en el cálculo.</p>
      <h2>Por criterio</h2>
      <ul className="leyenda">{RESPUESTAS.map((r) => <li key={r.valor}><i className={`r-${r.valor}`} />{r.etiqueta}</li>)}</ul>
      {CRITERIOS.map((c) => {
        const d = distribucion(registros, c.clave)
        return (
          <div key={c.clave} className="barra-fila">
            <p><b>{c.numero}.</b> {c.texto} <b>({pct(porcentaje(registros.map((r) => r[c.clave])))})</b></p>
            <div className="barra" aria-hidden="true">{d.map((r) => r.n > 0 && <span key={r.valor} className={`r-${r.valor}`} style={{ flexGrow: r.n }}>{r.n}</span>)}</div>
            <p className="sr-only">{d.map((r) => `${r.etiqueta}: ${r.n}`).join(', ')}</p>
          </div>
        )
      })}
      <h2>Por institución</h2>
      <div className="tabla">
        <table>
          <thead><tr><th>Institución</th><th>Seguimientos</th>{CRITERIOS.map((c) => <th key={c.clave} title={c.texto}>C{c.numero}</th>)}<th>Total</th></tr></thead>
          <tbody>
            {instituciones.map((g) => (
              <tr key={g.nombre}>
                <th scope="row">{g.nombre}</th><td>{g.lista.length}</td>
                {CRITERIOS.map((c) => <td key={c.clave}>{pct(porcentaje(g.lista.map((r) => r[c.clave])))}</td>)}
                <td><b>{pct(g.pct)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function Detalle({ r, lista, todos, ocupado, onVolver, onAnular, onAbrir }) {
  const nombre = (x) => String(x.docente).trim().toLowerCase()
  const otros = todos
    .filter((x) => x.id_envio !== r.id_envio && !x.anulado && x.institucion === r.institucion && nombre(x) === nombre(r))
    .sort(porFecha)
  const i = lista.findIndex((x) => x.id_envio === r.id_envio)
  return (
    <article>
      <div className="acciones no-imprimir">
        <button className="boton suave" onClick={onVolver}>← Volver</button>
        <button className="boton suave" onClick={() => window.print()}>Imprimir / PDF</button>
        <button className="boton suave" disabled={ocupado} onClick={() => onAnular(r)}>{r.anulado ? 'Restaurar' : 'Anular registro'}</button>
      </div>
      {i >= 0 && (
        <nav className="acciones paso no-imprimir" aria-label="Recorrer respuestas">
          <button className="boton suave" disabled={i === 0} onClick={() => onAbrir(lista[i - 1].id_envio)}>‹ Anterior</button>
          <span aria-live="polite">Respuesta {i + 1} de {lista.length}</span>
          <button className="boton suave" disabled={i === lista.length - 1} onClick={() => onAbrir(lista[i + 1].id_envio)}>Siguiente ›</button>
        </nav>
      )}
      <h2>{r.docente} · {pct(porcentaje(respuestasDe(r)))}{r.anulado && ' (anulado)'}</h2>
      <dl>{DATOS.map((d) => <div key={d.clave}><dt>{d.etiqueta}</dt><dd>{d.tipo ? dia(r) : r[d.clave]}</dd></div>)}</dl>
      {CRITERIOS.map((c) => (
        <div key={c.clave} className="barra-fila">
          <p><b>{c.numero}.</b> {c.texto}</p>
          <p className="libre"><span className={`marca r-${r[c.clave]}`}>{ETIQUETA[r[c.clave]]}</span> {r[`${c.clave}_observacion`]}</p>
        </div>
      ))}
      {CIERRE.map((c) => <div key={c.clave}><h3>{c.etiqueta}</h3><p className="libre">{r[c.clave] || '—'}</p></div>)}
      {otros.length > 0 && (
        <div className="no-imprimir">
          <h3>Otros seguimientos de este docente</h3>
          {otros.map((o) => <button key={o.id_envio} className="enlace" onClick={() => onAbrir(o.id_envio)}>{dia(o)} · {pct(porcentaje(respuestasDe(o)))}</button>)}
        </div>
      )}
    </article>
  )
}

function Instituciones({ iniciales, ocupado, onGuardar }) {
  const [texto, setTexto] = useState(iniciales.join('\n'))
  return (
    <form onSubmit={(e) => { e.preventDefault(); onGuardar(texto.split('\n')) }}>
      <label>
        Instituciones que aparecen en el formulario (una por línea). Si la lista está vacía, el formulario deja escribir el nombre.
        <textarea rows={16} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <button className="boton" disabled={ocupado}>Guardar lista</button>
    </form>
  )
}

export default function Admin() {
  const [data, setData] = useState(null)
  const [vista, setVista] = useState(VISTAS[0])
  const [filtro, setFiltro] = useState({ institucion: '', texto: '', desde: '', hasta: '', anulados: false })
  const [abierto, setAbierto] = useState('')
  const [aviso, setAviso] = useState({ cargando: true, texto: 'Cargando…' })

  async function ejecutar(accion, datos, mensaje = '') {
    setAviso({ cargando: true, texto: 'Cargando…' })
    try {
      if (accion) await post(accion, datos)
      setData(await post('getRegistros'))
      setAviso({ cargando: false, texto: mensaje })
    } catch (err) {
      setAviso({ cargando: false, texto: err.message })
    }
  }

  useEffect(() => {
    post('getRegistros')
      .then((d) => { setData(d); setAviso({ cargando: false, texto: '' }) })
      .catch((err) => setAviso({ cargando: false, texto: err.message }))
  }, [])

  if (!data) {
    return (
      <main className="hoja centrada">
        <Logos />
        <h1>Panel de administración</h1>
        <p role="status">{aviso.texto}</p>
        {!aviso.cargando && <button className="boton" onClick={() => ejecutar()}>Reintentar</button>}
      </main>
    )
  }

  const q = filtro.texto.trim().toLowerCase()
  const visibles = data.registros.filter((r) =>
    (filtro.anulados || !r.anulado)
    && (!filtro.institucion || r.institucion === filtro.institucion)
    && (!q || `${r.docente} ${r.responsable} ${r.area}`.toLowerCase().includes(q))
    && (!filtro.desde || dia(r) >= filtro.desde)
    && (!filtro.hasta || dia(r) <= filtro.hasta),
  ).sort(porFecha)
  const vigentes = visibles.filter((r) => !r.anulado)
  const detalle = data.registros.find((r) => r.id_envio === abierto)
  const poner = (k, v) => setFiltro((f) => ({ ...f, [k]: v }))
  const anular = (r) => {
    if (r.anulado || window.confirm(`¿Anular el seguimiento de ${r.docente}? Podrás restaurarlo.`)) {
      ejecutar('anular', { id: r.id_envio, anulado: !r.anulado }, r.anulado ? 'Registro restaurado.' : 'Registro anulado.')
    }
  }

  return (
    <main className="hoja ancha">
      <header>
        <Logos />
        <h1>Seguimiento a metodologías activas</h1>
        <nav className="acciones no-imprimir">
          {VISTAS.map((v) => <button key={v} className={`boton ${v === vista ? '' : 'suave'}`} aria-pressed={v === vista} onClick={() => { setVista(v); setAbierto('') }}>{v}</button>)}
          <button className="boton suave" disabled={aviso.cargando} onClick={() => ejecutar()}>Actualizar</button>
          <button className="boton suave" disabled={!vigentes.length} onClick={() => descargar(vigentes)}>Descargar CSV</button>
        </nav>
        <p role="status" className="no-imprimir">{aviso.texto}</p>
      </header>

      {detalle ? (
        <Detalle r={detalle} lista={visibles} todos={data.registros} ocupado={aviso.cargando} onVolver={() => setAbierto('')} onAnular={anular} onAbrir={setAbierto} />
      ) : vista === 'Instituciones' ? (
        <Instituciones key={data.instituciones.join()} iniciales={data.instituciones} ocupado={aviso.cargando} onGuardar={(instituciones) => ejecutar('guardarInstituciones', { instituciones }, 'Lista guardada.')} />
      ) : (
        <>
          <div className="campos no-imprimir">
            <label>Institución<select value={filtro.institucion} onChange={(e) => poner('institucion', e.target.value)}><option value="">Todas</option>{agrupar(data.registros, 'institucion').map((g) => <option key={g.nombre}>{g.nombre}</option>)}</select></label>
            <label>Docente, responsable o área<input type="search" value={filtro.texto} onChange={(e) => poner('texto', e.target.value)} /></label>
            <label>Desde<input type="date" value={filtro.desde} onChange={(e) => poner('desde', e.target.value)} /></label>
            <label>Hasta<input type="date" value={filtro.hasta} onChange={(e) => poner('hasta', e.target.value)} /></label>
          </div>
          {vista === 'Resumen' ? <Resumen registros={vigentes} /> : (
            <>
              <label className="check"><input type="checkbox" checked={filtro.anulados} onChange={(e) => poner('anulados', e.target.checked)} />Mostrar anulados</label>
              <div className="tabla">
                <table>
                  <thead><tr><th>Fecha</th><th>Docente</th><th>Institución</th><th>Área</th><th>Grado</th><th>Responsable</th><th>Aplicación</th><th><span className="sr-only">Acciones</span></th></tr></thead>
                  <tbody>
                    {visibles.map((r) => (
                      <tr key={r.id_envio} className={r.anulado ? 'anulado' : ''}>
                        <td>{dia(r)}</td>
                        <td>{r.docente}</td>
                        <td>{r.institucion}</td><td>{r.area}</td><td>{r.grado}</td><td>{r.responsable}</td>
                        <td>{pct(porcentaje(respuestasDe(r)))}</td>
                        <td><button className="boton suave" onClick={() => setAbierto(r.id_envio)}>Ver respuestas</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!visibles.length && <p>No hay registros con estos filtros.</p>}
            </>
          )}
        </>
      )}
    </main>
  )
}
