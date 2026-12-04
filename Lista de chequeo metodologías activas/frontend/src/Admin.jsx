import { useEffect, useState } from 'react'
import { post } from './api.js'
import { aCSV, agrupar, distribucion, porcentaje, porcentajeGrupo, respuestasDe } from './calculos.js'
import { CIERRE, CRITERIOS, DATOS, RESPUESTAS } from './checklist.js'
import Logos from './Logos.jsx'

const ETIQUETA = Object.fromEntries(RESPUESTAS.map((r) => [r.valor, r.etiqueta]))
const VISTAS = ['Resumen', 'Respuestas individuales', 'Instituciones']
const pct = (v) => (v === null ? '—' : `${v} %`)
const dia = (r) => String(r.fecha).slice(0, 10)
const porFecha = (a, b) => dia(b).localeCompare(dia(a))
const fechaLarga = (r) => new Date(`${dia(r)}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const iniciales = (n) => String(n).trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
const nivel = (v) => (v === null ? 'n-nulo' : v >= 75 ? 'n-alto' : v >= 50 ? 'n-medio' : 'n-bajo')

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

function Anillo({ valor, grande }) {
  return (
    <span className={`anillo ${nivel(valor)}${grande ? ' grande' : ''}`} style={{ '--v': valor ?? 0 }}>
      <b>{pct(valor)}</b>
    </span>
  )
}

function Barra({ registros, clave }) {
  const d = distribucion(registros, clave)
  return (
    <>
      <div className="barra" aria-hidden="true">{d.map((r) => r.n > 0 && <span key={r.valor} className={`r-${r.valor}`} style={{ flexGrow: r.n }}>{r.n}</span>)}</div>
      <p className="sr-only">{d.map((r) => `${r.etiqueta}: ${r.n}`).join(', ')}</p>
    </>
  )
}

function Leyenda() {
  return <ul className="leyenda">{RESPUESTAS.map((r) => <li key={r.valor}><i className={`r-${r.valor}`} />{r.etiqueta}</li>)}</ul>
}

function Resumen({ registros }) {
  const instituciones = agrupar(registros, 'institucion').sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1))
  const global = porcentajeGrupo(registros)
  const conteo = RESPUESTAS.map((r) => ({ ...r, n: registros.flatMap(respuestasDe).filter((v) => v === r.valor).length }))
  return (
    <>
      <div className="tablero">
        <section className="tarjeta destacada">
          <Anillo valor={global} grande />
          <div>
            <h2>Aplicación general</h2>
            <p>Sí = 1, Parcialmente = 0,5, No = 0. “Sin evidencia suficiente” no entra en el cálculo.</p>
          </div>
        </section>
        <div className="kpis">
          {[[registros.length, 'Seguimientos'], [agrupar(registros, 'docente').length, 'Docentes'], [instituciones.length, 'Instituciones']].map(([n, t]) => (
            <div key={t} className="tarjeta"><b>{n}</b><span>{t}</span></div>
          ))}
        </div>
      </div>

      <div className="respuestas-totales">
        {conteo.map((r) => <div key={r.valor} className={`tarjeta r-${r.valor}`}><b>{r.n}</b><span>{r.etiqueta}</span></div>)}
      </div>

      <section className="tarjeta">
        <div className="titulo"><h2>Resultados por criterio</h2><Leyenda /></div>
        <ol className="criterios">
          {CRITERIOS.map((c) => {
            const v = porcentaje(registros.map((r) => r[c.clave]))
            return (
              <li key={c.clave}>
                <Anillo valor={v} />
                <div>
                  <p><b>Criterio {c.numero}.</b> {c.texto}</p>
                  <Barra registros={registros} clave={c.clave} />
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="tarjeta">
        <div className="titulo"><h2>Comparativo por institución</h2><span className="nota">De mayor a menor aplicación</span></div>
        <div className="tabla">
          <table className="calor">
            <thead><tr><th>Institución</th><th>Registros</th>{CRITERIOS.map((c) => <th key={c.clave} title={c.texto}>C{c.numero}</th>)}<th>Total</th></tr></thead>
            <tbody>
              {instituciones.map((g) => (
                <tr key={g.nombre}>
                  <th scope="row">{g.nombre}</th><td>{g.lista.length}</td>
                  {CRITERIOS.map((c) => {
                    const v = porcentaje(g.lista.map((r) => r[c.clave]))
                    return <td key={c.clave}><span className={`celda ${nivel(v)}`}>{pct(v)}</span></td>
                  })}
                  <td className="total"><div className={`medidor ${nivel(g.pct)}`}><i style={{ width: `${g.pct ?? 0}%` }} /></div><b>{pct(g.pct)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

function Tarjetas({ registros, onAbrir }) {
  return (
    <ul className="fichas">
      {registros.map((r) => (
        <li key={r.id_envio} className={`tarjeta ficha${r.anulado ? ' anulado' : ''}`}>
          <div className="cabeza">
            <span className="avatar" aria-hidden="true">{iniciales(r.docente)}</span>
            <div>
              <h3>{r.docente}{r.anulado && ' (anulado)'}</h3>
              <p>{r.institucion}</p>
            </div>
            <Anillo valor={porcentaje(respuestasDe(r))} />
          </div>
          <p className="etiquetas"><span>{r.area}</span><span>Grado {r.grado}</span><span>{fechaLarga(r)}</span></p>
          <ul className="puntos" aria-label="Respuestas por criterio">
            {CRITERIOS.map((c) => (
              <li key={c.clave} className={`r-${r[c.clave]}`} title={`Criterio ${c.numero}: ${ETIQUETA[r[c.clave]]}`}>
                C{c.numero}<span className="sr-only">: {ETIQUETA[r[c.clave]]}</span>
              </li>
            ))}
          </ul>
          <div className="pie-ficha">
            <span>Responsable: {r.responsable}</span>
            <button className="boton" onClick={() => onAbrir(r.id_envio)}>Ver respuestas</button>
          </div>
        </li>
      ))}
    </ul>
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
      <div className="barra-detalle no-imprimir">
        <button className="boton suave" onClick={onVolver}>← Volver</button>
        {i >= 0 && (
          <nav className="acciones paso" aria-label="Recorrer respuestas">
            <button className="boton suave" disabled={i === 0} onClick={() => onAbrir(lista[i - 1].id_envio)}>‹ Anterior</button>
            <span aria-live="polite">Respuesta {i + 1} de {lista.length}</span>
            <button className="boton suave" disabled={i === lista.length - 1} onClick={() => onAbrir(lista[i + 1].id_envio)}>Siguiente ›</button>
          </nav>
        )}
        <div className="acciones">
          <button className="boton" onClick={() => window.print()}>Imprimir / PDF</button>
          <button className="boton suave peligro" disabled={ocupado} onClick={() => onAnular(r)}>{r.anulado ? 'Restaurar' : 'Anular registro'}</button>
        </div>
      </div>

      <section className="tarjeta destacada">
        <Anillo valor={porcentaje(respuestasDe(r))} grande />
        <div>
          <h2>{r.docente}{r.anulado && ' (anulado)'}</h2>
          <p>{r.institucion} · {r.area} · Grado {r.grado}</p>
        </div>
      </section>
      <dl className="tarjeta">{DATOS.map((d) => <div key={d.clave}><dt>{d.etiqueta}</dt><dd>{d.tipo ? fechaLarga(r) : r[d.clave]}</dd></div>)}</dl>

      <section className="tarjeta">
        <div className="titulo"><h2>Criterios de observación</h2></div>
        <ol className="criterios detalle">
          {CRITERIOS.map((c) => (
            <li key={c.clave} className={`r-${r[c.clave]}`}>
              <span className="numero">{c.numero}</span>
              <div>
                <p>{c.texto}</p>
                <span className="marca">{ETIQUETA[r[c.clave]]}</span>
                {r[`${c.clave}_observacion`] && <blockquote className="libre">{r[`${c.clave}_observacion`]}</blockquote>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="cierre">
        {CIERRE.map((c) => <section key={c.clave} className="tarjeta"><h3>{c.etiqueta}</h3><p className="libre">{r[c.clave] || '—'}</p></section>)}
      </div>

      {otros.length > 0 && (
        <section className="tarjeta no-imprimir">
          <h3>Otros seguimientos de este docente</h3>
          <div className="acciones">{otros.map((o) => <button key={o.id_envio} className="boton suave" onClick={() => onAbrir(o.id_envio)}>{fechaLarga(o)} · {pct(porcentaje(respuestasDe(o)))}</button>)}</div>
        </section>
      )}
    </article>
  )
}

function Instituciones({ iniciales: lista, ocupado, onGuardar }) {
  const [texto, setTexto] = useState(lista.join('\n'))
  return (
    <form className="tarjeta estrecha" onSubmit={(e) => { e.preventDefault(); onGuardar(texto.split('\n')) }}>
      <div className="titulo"><h2>Instituciones del formulario</h2><span className="nota">{texto.split('\n').filter((l) => l.trim()).length} en la lista</span></div>
      <label>
        Escribe una por línea. Si la lista está vacía, el formulario deja escribir el nombre.
        <textarea rows={16} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <button className="boton" disabled={ocupado}>Guardar lista</button>
    </form>
  )
}

const SIN_FILTRO = { institucion: '', texto: '', desde: '', hasta: '', anulados: false }

export default function Admin() {
  const [data, setData] = useState(null)
  const [vista, setVista] = useState(VISTAS[0])
  const [filtro, setFiltro] = useState(SIN_FILTRO)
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
  const filtrando = Object.keys(SIN_FILTRO).some((k) => filtro[k] !== SIN_FILTRO[k])
  const anular = (r) => {
    if (r.anulado || window.confirm(`¿Anular el seguimiento de ${r.docente}? Podrás restaurarlo.`)) {
      ejecutar('anular', { id: r.id_envio, anulado: !r.anulado }, r.anulado ? 'Registro restaurado.' : 'Registro anulado.')
    }
  }
  const ir = (v) => { setVista(v); setAbierto('') }
  const abrir = (id) => { setAbierto(id); window.scrollTo(0, 0) }

  return (
    <div className="panel">
      <header className="cabecera">
        <div className="franja"><Logos /></div>
        <div className="portada">
          <div>
            <p>CEPE · Panel de administración</p>
            <h1>Seguimiento a metodologías activas</h1>
          </div>
          <div className="acciones no-imprimir">
            <button className="boton claro" disabled={aviso.cargando} onClick={() => ejecutar()}>↻ Actualizar</button>
            <button className="boton claro" disabled={!vigentes.length} onClick={() => descargar(vigentes)}>↓ Descargar CSV</button>
          </div>
        </div>
        <nav className="pestanas no-imprimir">
          {VISTAS.map((v) => <button key={v} aria-current={v === vista ? 'page' : undefined} onClick={() => ir(v)}>{v}</button>)}
        </nav>
      </header>

      <main>
        <p role="status" className="aviso no-imprimir">{aviso.texto}</p>
        {detalle ? (
          <Detalle r={detalle} lista={visibles} todos={data.registros} ocupado={aviso.cargando} onVolver={() => setAbierto('')} onAnular={anular} onAbrir={abrir} />
        ) : vista === 'Instituciones' ? (
          <Instituciones key={data.instituciones.join()} iniciales={data.instituciones} ocupado={aviso.cargando} onGuardar={(instituciones) => ejecutar('guardarInstituciones', { instituciones }, 'Lista guardada.')} />
        ) : (
          <>
            <div className="tarjeta filtros no-imprimir">
              <div className="campos">
                <label>Institución<select value={filtro.institucion} onChange={(e) => poner('institucion', e.target.value)}><option value="">Todas</option>{agrupar(data.registros, 'institucion').map((g) => <option key={g.nombre}>{g.nombre}</option>)}</select></label>
                <label>Buscar<input type="search" placeholder="Docente, responsable o área" value={filtro.texto} onChange={(e) => poner('texto', e.target.value)} /></label>
                <label>Desde<input type="date" value={filtro.desde} onChange={(e) => poner('desde', e.target.value)} /></label>
                <label>Hasta<input type="date" value={filtro.hasta} onChange={(e) => poner('hasta', e.target.value)} /></label>
              </div>
              <div className="pie-filtros">
                <span aria-live="polite">{visibles.length} {visibles.length === 1 ? 'registro' : 'registros'}</span>
                {vista !== 'Resumen' && <label className="check"><input type="checkbox" checked={filtro.anulados} onChange={(e) => poner('anulados', e.target.checked)} />Mostrar anulados</label>}
                {filtrando && <button className="enlace" onClick={() => setFiltro(SIN_FILTRO)}>Limpiar filtros</button>}
              </div>
            </div>
            {!(vista === 'Resumen' ? vigentes : visibles).length ? <p className="tarjeta vacio">No hay registros con estos filtros.</p>
              : vista === 'Resumen' ? <Resumen registros={vigentes} />
                : <Tarjetas registros={visibles} onAbrir={abrir} />}
          </>
        )}
      </main>
    </div>
  )
}
