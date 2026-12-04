const API_URL = import.meta.env.VITE_API_URL

async function pedir(consulta, opciones) {
  if (!API_URL) throw new Error('Falta configurar VITE_API_URL (URL del Web App de Apps Script).')
  let res
  try {
    res = await fetch(API_URL + consulta, { ...opciones, signal: AbortSignal.timeout(90000) })
  } catch {
    throw new Error('No hay conexión con el servidor. Revisa la señal e intenta de nuevo: lo escrito sigue aquí.')
  }
  const cuerpo = await res.json().catch(() => null)
  if (!cuerpo?.success) throw new Error(cuerpo?.error || 'El servidor respondió algo inesperado. Intenta de nuevo.')
  return cuerpo.data
}

// 'text/plain' evita el preflight OPTIONS que los Web Apps de Apps Script no responden.
export const post = (action, datos) =>
  pedir('', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...datos }),
  })

export const getInstituciones = () => pedir('?action=getInstituciones')
