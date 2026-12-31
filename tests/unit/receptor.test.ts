import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const source = readFileSync('apps-script/receptor.gs', 'utf8');

// Hoja en memoria con lo justo de la API de Apps Script que usa el receptor.
function setup(initial: unknown[][] = []) {
  const grid: unknown[][] = initial.map((r) => [...r]);
  const mails: { subject: string }[] = [];
  const fail = { append: false, mail: false };
  let maxColumns = Math.max(26, grid[0]?.length ?? 0);
  const width = () => Math.max(0, ...grid.map((r) => r.length));
  const range = (row: number, col: number, rows = 1, cols = 1) => ({
    getValues: () => Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => grid[row - 1 + i]?.[col - 1 + j] ?? '')),
    getValue: () => grid[row - 1]?.[col - 1] ?? '',
    setValue: (v: unknown) => { grid[row - 1]![col - 1] = v; },
    setValues: (v: unknown[][]) => v.forEach((line, i) => line.forEach((x, j) => { grid[row - 1 + i] ??= []; grid[row - 1 + i]![col - 1 + j] = x; })),
  });
  const sheet = {
    appendRow: (r: unknown[]) => { if (fail.append) throw new Error('Sheets caída'); grid.push([...r]); },
    getLastRow: () => grid.length,
    getLastColumn: width,
    getMaxColumns: () => maxColumns,
    insertColumnsAfter: (_c: number, n: number) => { maxColumns += n; },
    setFrozenRows: () => undefined,
    getRange: range,
  };
  const context = createContext({
    console: { error: () => undefined },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'clave-de-prueba' }) },
    SpreadsheetApp: { openById: () => ({ getSheets: () => [sheet] }), flush: () => undefined },
    LockService: { getScriptLock: () => ({ waitLock: () => undefined, releaseLock: () => undefined }) },
    MailApp: { sendEmail: (m: { subject: string }) => { if (fail.mail) throw new Error('cuota'); mails.push(m); } },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'dueno@example.com' }) },
    Utilities: { formatDate: () => '2027-01-10 09:00' },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t: string) => ({ setMimeType: () => t }) },
    Logger: { log: () => undefined },
  });
  runInContext(source, context);
  const g = context as unknown as { doPost: (e: unknown) => string; doGet: (e: unknown) => string };
  const post = (body: unknown, k = 'clave-de-prueba') => JSON.parse(g.doPost({ parameter: { k }, postData: { contents: JSON.stringify(body) } }));
  const get = (action: string, k = 'clave-de-prueba') => JSON.parse(g.doGet({ parameter: { k, action } }));
  return { grid, mails, fail, post, get };
}

const request = { site: 'Imperpre', subject: 'prueba', text: 'prueba', fields: { id: 'a1b2c3d4', contacto: '=CMD()', telefono: '0000000000', datosMeta: '{"fbp":"fb.1.2.3"}' } };

describe('receptor de la hoja', () => {
  it('guarda una vez aunque el sitio repita el envío', () => {
    const s = setup();
    expect(s.post(request)).toMatchObject({ ok: true, duplicate: false });
    expect(s.post(request)).toMatchObject({ ok: true, duplicate: true });
    expect(s.grid).toHaveLength(2);
    expect(s.mails).toHaveLength(1);
    expect(s.grid[1]![3]).toBe("'=CMD()");
    expect(s.grid[1]![s.grid[0]!.indexOf('Folio')]).toBe('IMP-A1B2C3D4');
  });

  it('si falla el correo la solicitud sigue confirmada', () => {
    const s = setup();
    s.fail.mail = true;
    expect(s.post(request)).toMatchObject({ ok: true, mail: false });
    expect(s.grid).toHaveLength(2);
  });

  it('si falla la hoja responde error y avisa por correo', () => {
    const s = setup();
    s.post({ ...request, fields: { ...request.fields, id: 'otro' } });
    s.fail.append = true;
    expect(s.post(request)).toEqual({ ok: false, error: 'sheet' });
    expect(s.mails.at(-1)!.subject).toContain('NO QUEDÓ');
  });

  it('agrega las columnas nuevas al final sin mover las que ya hay', () => {
    const old = ['Fecha', 'Sitio', 'Empresa', 'Contacto', 'Correo', 'Teléfono', 'Tipo', 'Ubicación', 'Superficie', 'Detalle', 'Fuera de alcance', 'Página', 'Origen (UTM)', 'Id', 'Calificado', 'Enviado a Meta', 'Datos para Meta', 'Mi columna'];
    const s = setup([old]);
    s.post(request);
    expect(s.grid[0]!.slice(0, 18)).toEqual(old);
    expect(s.grid[0]![18]).toBe('Folio');
  });

  it('entrega las etapas y anota cada evento una sola vez', () => {
    const s = setup();
    s.post(request);
    const h = s.grid[0]!;
    s.grid[1]![h.indexOf('Visita realizada')] = '2027-01-09';
    const { rows, version } = s.get('stages');
    expect(version).toBe(2);
    expect(rows).toEqual([expect.objectContaining({ row: 2, id: 'a1b2c3d4', visita: '2027-01-09' })]);
    const mark = { action: 'markStages', results: [{ row: 99, id: 'a1b2c3d4', event: 'VisitaRealizada', status: 'enviado' }] };
    s.post(mark);
    s.post(mark);
    expect(String(s.grid[1]![h.indexOf('Eventos enviados a Meta')]).match(/VisitaRealizada/g)).toHaveLength(1);
  });

  it('no entrega ni escribe nada sin la clave', () => {
    const s = setup();
    expect(s.post(request, 'mala')).toEqual({ ok: false, error: 'unauthorized' });
    expect(s.get('stages', 'mala')).toEqual({ ok: false, error: 'unauthorized' });
    expect(s.grid).toHaveLength(0);
  });
});
