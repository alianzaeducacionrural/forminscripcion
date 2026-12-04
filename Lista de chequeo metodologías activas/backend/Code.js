/**
 * Backend API — CEPE · Lista de chequeo para el monitoreo de la aplicación de metodologías
 * activas en educación media. Google Apps Script (Web App) BOUND a una Google Sheet (clasp).
 *
 *   GET  ?action=ping
 *   GET  ?action=getInstituciones                       → data: [nombre]
 *   POST { action:'enviar', idEnvio, institucion, docente, area, grado, fecha, responsable,
 *          criterios:{ c1:{respuesta:'SI'|'PARCIAL'|'NO'|'SE', observacion} … c5 },
 *          fortalezas, oportunidad, accion, evidencia }
 *   Panel (sin clave, por decisión del usuario: enlace no listado):
 *   POST { action:'getRegistros' }
 *   POST { action:'anular', id, anulado: bool }
 *   POST { action:'guardarInstituciones', instituciones:[nombre] }
 *
 * Ejecutar `setup` una vez desde el editor: crea las hojas.
 */

var SHEET_REGISTROS = 'Registros';
var SHEET_INSTITUCIONES = 'Instituciones';
var NUM_CRITERIOS = 5;
var RESPUESTAS = ['SI', 'PARCIAL', 'NO', 'SE'];
var CORTOS = ['institucion', 'docente', 'area', 'grado', 'responsable'];
var LARGOS = ['fortalezas', 'oportunidad', 'accion', 'evidencia'];
var MAX_CORTO = 200;
var MAX_LARGO = 2000;

function headers() {
  var h = ['timestamp', 'id_envio', 'anulado', 'fecha'].concat(CORTOS);
  for (var i = 1; i <= NUM_CRITERIOS; i++) h.push('c' + i, 'c' + i + '_observacion');
  return h.concat(LARGOS);
}

function hoja(nombre, h) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(nombre);
  if (!s) {
    s = ss.insertSheet(nombre);
    s.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold');
    s.setFrozenRows(1);
  }
  return s;
}

function setup() {
  hoja(SHEET_REGISTROS, headers());
  hoja(SHEET_INSTITUCIONES, ['institucion']);
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function ok(data) {
  return json({ success: true, data: data });
}

function fail(mensaje) {
  return json({ success: false, error: mensaje });
}

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action === 'ping') return ok('ok');
  if (action === 'getInstituciones') return ok(leerInstituciones());
  return fail('Acción no válida.');
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return fail('Solicitud inválida.');
  }
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
  } catch (err) {
    return fail('El servidor está ocupado. Intenta de nuevo en unos segundos.');
  }
  try {
    if (body.action === 'enviar') return enviar(body);
    if (body.action === 'getRegistros') return ok({ registros: leerRegistros(), instituciones: leerInstituciones() });
    if (body.action === 'anular') return anular(body);
    if (body.action === 'guardarInstituciones') return guardarInstituciones(body);
    return fail('Acción no válida.');
  } catch (err) {
    console.error(err);
    return fail('No se pudo completar. Intenta de nuevo.');
  } finally {
    lock.releaseLock();
  }
}

function texto(valor, max) {
  return String(valor == null ? '' : valor).trim().slice(0, max);
}

function leerInstituciones() {
  var s = hoja(SHEET_INSTITUCIONES, ['institucion']);
  if (s.getLastRow() <= 1) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, 1).getValues()
    .map(function (f) { return String(f[0]).trim(); })
    .filter(Boolean);
}

function leerRegistros() {
  var h = headers();
  var s = hoja(SHEET_REGISTROS, h);
  if (s.getLastRow() <= 1) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, h.length).getValues().map(function (fila) {
    var o = {};
    h.forEach(function (k, i) {
      o[k] = fila[i] instanceof Date ? fila[i].toISOString() : fila[i];
    });
    return o;
  });
}

function enviar(b) {
  var id = texto(b.idEnvio, 64);
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return fail('Identificador de envío no válido.');
  var fecha = texto(b.fecha, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || isNaN(new Date(fecha + 'T12:00:00').getTime())) {
    return fail('Escribe una fecha válida.');
  }
  var cortos = CORTOS.map(function (k) { return texto(b[k], MAX_CORTO); });
  if (cortos.some(function (v) { return !v; })) return fail('Completa todos los datos de identificación.');
  var lista = leerInstituciones();
  if (lista.length && lista.indexOf(cortos[0]) === -1) return fail('Selecciona una institución de la lista.');
  var criterios = [];
  for (var i = 1; i <= NUM_CRITERIOS; i++) {
    var c = (b.criterios || {})['c' + i] || {};
    if (RESPUESTAS.indexOf(c.respuesta) === -1) return fail('Responde los 5 criterios.');
    criterios.push(c.respuesta, texto(c.observacion, MAX_LARGO));
  }
  var largos = LARGOS.map(function (k) { return texto(b[k], MAX_LARGO); });

  var s = hoja(SHEET_REGISTROS, headers());
  // Idempotencia: reintentar un envío ya recibido no duplica.
  if (s.getLastRow() > 1) {
    var ids = s.getRange(2, 2, s.getLastRow() - 1, 1).getValues();
    if (ids.some(function (f) { return f[0] === id; })) return ok({ duplicado: true });
  }
  var fila = [new Date(), id, '', fecha].concat(cortos, criterios, largos);
  var n = s.getLastRow() + 1;
  // Texto plano: un valor que empiece con "=" nunca se ejecuta como fórmula.
  s.getRange(n, 2, 1, fila.length - 1).setNumberFormat('@');
  s.getRange(n, 1, 1, fila.length).setValues([fila]);
  return ok({});
}

/** Anulación reversible: la fila nunca se borra. */
function anular(b) {
  var s = hoja(SHEET_REGISTROS, headers());
  if (s.getLastRow() > 1) {
    var ids = s.getRange(2, 2, s.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (ids[i][0] === b.id) {
        s.getRange(i + 2, 3).setValue(b.anulado ? 'SI' : '');
        return ok({});
      }
    }
  }
  return fail('No se encontró el registro.');
}

function guardarInstituciones(b) {
  if (!Array.isArray(b.instituciones) || b.instituciones.length > 500) return fail('Lista no válida.');
  var vistas = {};
  var lista = b.instituciones
    .map(function (v) { return texto(v, MAX_CORTO); })
    .filter(function (v) { if (!v || vistas[v]) return false; vistas[v] = true; return true; });
  var s = hoja(SHEET_INSTITUCIONES, ['institucion']);
  if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, 1).clearContent();
  if (lista.length) {
    s.getRange(2, 1, lista.length, 1).setNumberFormat('@').setValues(lista.map(function (v) { return [v]; }));
  }
  return ok(lista);
}
