// Receptor de solicitudes de cmfita.com e imperpre.cmfita.com (Google Apps Script, versión 2).
// Guarda cada solicitud en la hoja y avisa al Gmail de la cuenta. La clave NO va en el código:
// Configuración del proyecto > Propiedades de la secuencia de comandos > TOKEN y SHEET_ID (el repositorio es público).
var SHEET_ID = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
var TOKEN = PropertiesService.getScriptProperties().getProperty('TOKEN');

// Columnas originales, en orden fijo. KEYS llena de la 2 a la 17.
var HEADERS = ['Fecha', 'Sitio', 'Empresa', 'Contacto', 'Correo', 'Teléfono', 'Tipo', 'Ubicación', 'Superficie', 'Detalle', 'Fuera de alcance', 'Página', 'Origen (UTM)', 'Id', 'Calificado', 'Enviado a Meta', 'Datos para Meta'];
var KEYS = ['site', 'empresa', 'contacto', 'correo', 'telefono', 'tipo', 'ubicacion', 'superficie', 'detalle', 'fueraDeAlcance', 'pagina', 'utm', 'id', 'calificado', 'enviadoMeta', 'datosMeta'];
// Seguimiento comercial. Se agregan al final; si ya tienes columnas propias, no se tocan.
var EXTRA = ['Folio', 'Conversación WhatsApp', 'Calificado el', 'Cita confirmada', 'Visita realizada', 'Reporte enviado', 'Propuesta enviada', 'Contrato cerrado', 'Importe contratado (MXN)', 'Cobrado (MXN)', 'Fecha de cobro', 'Eventos enviados a Meta'];

function doPost(e) {
  if (!authorized_(e)) return json_({ ok: false, error: 'unauthorized' });
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'bad json' });
  }
  if (data.action === 'markStages') return markStages_(data.results || []);
  if (data.action === 'markMeta') return markMeta_(data.results || []);
  var f = data.fields || {};
  f.site = data.site || '';
  var duplicate = false;
  var stored = false;
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    try {
      var sh = sheet_();
      var col = ensureHeaders_(sh);
      duplicate = exists_(sh, col, f.id, f.site);
      if (!duplicate) {
        sh.appendRow([new Date()].concat(KEYS.map(function (k) { return clean_(f[k]); })));
        SpreadsheetApp.flush();
        stored = true;
        if (f.id && String(f.site).indexOf('Imperpre') !== -1) sh.getRange(sh.getLastRow(), col['Folio']).setValue('IMP-' + String(f.id).toUpperCase());
      }
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    if (stored) {
      console.error('Fila guardada, pero falló un paso posterior: ' + err);
    } else {
    // La hoja falló: se avisa con los datos para no perder a la persona y se responde que NO quedó guardada.
    mail_('[NO QUEDÓ EN LA HOJA] ' + String(data.subject || f.site), String(data.text || JSON.stringify(f, null, 2)), data.replyTo);
    return json_({ ok: false, error: 'sheet' });
    }
  }
  // La fila ya está guardada: un fallo del correo no debe hacer que el sitio reintente ni muestre error.
  var mailed = duplicate ? false : mail_(data.subject || ('Nueva solicitud: ' + f.site), data.text || JSON.stringify(f, null, 2), data.replyTo);
  return json_({ ok: true, duplicate: duplicate, mail: mailed });
}

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action === 'stages' || action === 'pending') {
    if (!authorized_(e)) return json_({ ok: false, error: 'unauthorized' });
    if (action === 'stages') return json_({ ok: true, version: 2, rows: stages_() });
    return json_({ ok: true, rows: pending_() });
  }
  return json_({ ok: true, service: 'solicitudes' });
}

// Correr una vez a mano desde el editor después de pegar esta versión.
function prepararHoja() {
  if (!TOKEN || !SHEET_ID) throw new Error('Faltan las propiedades TOKEN y SHEET_ID');
  ensureHeaders_(sheet_());
  Logger.log('Filas con etapas anotadas: ' + stages_().length);
}

function authorized_(e) {
  return Boolean(TOKEN) && Boolean(e && e.parameter) && e.parameter.k === TOKEN;
}

function sheet_() {
  return SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
}

// Devuelve {encabezado: número de columna} y agrega al final los que falten.
function ensureHeaders_(sh) {
  if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
  var width = Math.max(sh.getLastColumn(), HEADERS.length);
  var current = sh.getRange(1, 1, 1, width).getValues()[0].map(String);
  var col = {};
  for (var i = 0; i < current.length; i++) if (current[i]) col[current[i]] = i + 1;
  HEADERS.forEach(function (h, i) { col[h] = i + 1; });
  var missing = EXTRA.filter(function (h) { return !col[h]; });
  if (missing.length) {
    var need = width + missing.length - sh.getMaxColumns();
    if (need > 0) sh.insertColumnsAfter(sh.getMaxColumns(), need);
    sh.getRange(1, width + 1, 1, missing.length).setValues([missing]);
    missing.forEach(function (h, i) { col[h] = width + 1 + i; });
    sh.setFrozenRows(1);
  }
  return col;
}

function exists_(sh, col, id, site) {
  var last = sh.getLastRow();
  if (!id || last < 2) return false;
  var ids = sh.getRange(2, col['Id'], last - 1, 1).getValues();
  var sites = sh.getRange(2, col['Sitio'], last - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(id) && String(sites[i][0]) === String(site)) return true;
  }
  return false;
}

function mail_(subject, body, replyTo) {
  try {
    var mail = {
      to: Session.getEffectiveUser().getEmail(),
      subject: String(subject).slice(0, 200),
      body: String(body).slice(0, 20000)
    };
    if (replyTo && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(replyTo)) mail.replyTo = replyTo;
    MailApp.sendEmail(mail);
    return true;
  } catch (err) {
    console.error('No se pudo mandar el aviso: ' + err);
    return false;
  }
}

function text_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'America/Monterrey', 'yyyy-MM-dd HH:mm').replace(' 00:00', '');
  return String(v === null || v === undefined ? '' : v).trim();
}

// Filas de Imperpre con alguna etapa anotada. La app decide cuáles faltan de enviar.
function stages_() {
  var sh = sheet_();
  var col = ensureHeaders_(sh);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var values = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues();
  var rows = [];
  values.forEach(function (r, i) {
    var get = function (h) { return text_(r[col[h] - 1]); };
    if (get('Sitio') !== 'Imperpre') return;
    var row = {
      row: i + 2, id: get('Id'), telefono: get('Teléfono'), datosMeta: get('Datos para Meta'),
      calificado: get('Calificado'), calificadoEl: get('Calificado el'), visita: get('Visita realizada'),
      cierre: get('Contrato cerrado'), importe: get('Importe contratado (MXN)'),
      enviados: get('Eventos enviados a Meta'), enviadoMeta: get('Enviado a Meta')
    };
    if (row.calificado || row.calificadoEl || row.visita || row.cierre) rows.push(row);
  });
  return rows;
}

function markStages_(results) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = sheet_();
    var col = ensureHeaders_(sh);
    var stamp = Utilities.formatDate(new Date(), 'America/Monterrey', 'yyyy-MM-dd HH:mm');
    results.forEach(function (x) {
      var row = rowFor_(sh, col, x);
      if (!row) return;
      var cell = sh.getRange(row, col['Eventos enviados a Meta']);
      var log = String(cell.getValue() || '');
      var event = String(x.event).replace(/[^A-Za-z]/g, '').slice(0, 40);
      if (!event || log.indexOf(event + ':') !== -1) return;
      cell.setValue((log ? log + '; ' : '') + event + ': ' + stamp + ' ' + String(x.status).slice(0, 80));
    });
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

// La fila puede haberse movido (ordenar o borrar filas): se confirma por Id.
function rowFor_(sh, col, x) {
  var last = sh.getLastRow();
  var row = Number(x.row);
  if (row >= 2 && row <= last && String(sh.getRange(row, col['Id']).getValue()) === String(x.id)) return row;
  if (last < 2 || !x.id) return 0;
  var ids = sh.getRange(2, col['Id'], last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(x.id)) return i + 2;
  return 0;
}

// Compatibilidad con la versión anterior del sitio (por si hay que revertir el despliegue).
function pending_() {
  return stages_().filter(function (r) { return r.calificado && !r.enviadoMeta && !r.enviados; }).map(function (r) {
    return { row: r.row, id: r.id, calificado: r.calificado, telefono: r.telefono, datosMeta: r.datosMeta };
  });
}

function markMeta_(results) {
  var sh = sheet_();
  var col = ensureHeaders_(sh);
  var stamp = Utilities.formatDate(new Date(), 'America/Monterrey', 'yyyy-MM-dd HH:mm');
  results.forEach(function (x) {
    var row = rowFor_(sh, col, x);
    if (row) sh.getRange(row, col['Enviado a Meta']).setValue(clean_(stamp + ' · ' + String(x.status).slice(0, 120)));
  });
  return json_({ ok: true });
}

// Evita que un texto que empieza con = + - @ se lea como fórmula en la hoja.
function clean_(v) {
  if (v === null || v === undefined) return '';
  var s = String(v).slice(0, 5000);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
