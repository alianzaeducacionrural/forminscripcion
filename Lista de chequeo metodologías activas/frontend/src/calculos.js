import { CRITERIOS, RESPUESTAS } from './checklist.js'

const PUNTOS = Object.fromEntries(RESPUESTAS.map((r) => [r.valor, r.puntos]))

/** % de aplicación. "Sin evidencia" se excluye (no equivale a incumplimiento). null si nada es verificable. */
export function porcentaje(valores) {
  const p = valores.map((v) => PUNTOS[v]).filter((x) => typeof x === 'number')
  return p.length ? Math.round((p.reduce((a, b) => a + b, 0) / p.length) * 100) : null
}

export const respuestasDe = (r) => CRITERIOS.map((c) => r[c.clave])

export const porcentajeGrupo = (registros) => porcentaje(registros.flatMap(respuestasDe))

export function agrupar(registros, campo) {
  const g = new Map()
  for (const r of registros) {
    const k = String(r[campo]).trim()
    if (!g.has(k)) g.set(k, [])
    g.get(k).push(r)
  }
  return [...g].map(([nombre, lista]) => ({ nombre, lista, pct: porcentajeGrupo(lista) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

export function distribucion(registros, clave) {
  return RESPUESTAS.map((r) => ({ ...r, n: registros.filter((x) => x[clave] === r.valor).length }))
}

export function aCSV(filas) {
  const celda = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}` // evita fórmulas al abrir en Excel
    return `"${s.replace(/"/g, '""')}"`
  }
  return '﻿' + filas.map((f) => f.map(celda).join(';')).join('\r\n')
}
