import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildEvent, fbcFrom, normalizePhone, readCookie, sha256 } from '@/lib/meta-capi';
import { parseAmount, parseStageDate, planRow } from '@/lib/qualified-leads';

describe('datos para la API de conversiones', () => {
  it('normaliza teléfonos mexicanos con lada 52', () => {
    expect(normalizePhone('833 518 1171')).toBe('528335181171');
    expect(normalizePhone('+52 1 833 518 1171')).toBe('528335181171');
    expect(normalizePhone('123')).toBeUndefined();
  });

  it('cifra teléfono e id y no manda IP desconocida', () => {
    const e = buildEvent({ eventName: 'Lead', eventId: 'abc', user: { ip: 'unknown', phone: '8335181171', externalId: 'x1' } });
    expect(e.user_data.ph).toEqual([sha256('528335181171')]);
    expect(e.user_data.external_id).toEqual([sha256('x1')]);
    expect(e.user_data.client_ip_address).toBeUndefined();
    expect(e.event_id).toBe('abc');
    expect(e.action_source).toBe('website');
  });

  it('arma fbc desde fbclid si no hay cookie', () => {
    expect(fbcFrom(undefined, 'ABC', 1000)).toBe('fb.1.1000.ABC');
    expect(fbcFrom('fb.1.5.X', undefined)).toBe('fb.1.5.X');
    expect(fbcFrom('fb.1.5.ABC', 'ABC', 1000)).toBe('fb.1.5.ABC');
    expect(fbcFrom('fb.1.5.X', 'ABC', 1000)).toBe('fb.1.1000.ABC');
    expect(fbcFrom(undefined, undefined)).toBeUndefined();
    expect(readCookie('a=1; _fbp=fb.1.2.3', '_fbp')).toBe('fb.1.2.3');
  });

});

const NOW = Date.parse('2027-01-10T15:00:00-06:00');
const meta = '{"fbp":"fb.1.2.3","ua":"UA"}';
const events = (row: Parameters<typeof planRow>[0]) => planRow(row, NOW).filter((p) => p.event).map((p) => p.event!);

describe('etapas comerciales', () => {
  it('decide los eventos según la fila', () => {
    expect(events({ row: 2, id: 'a1', calificado: 'Sí, calificado', datosMeta: meta }).map((e) => e.eventName)).toEqual(['ProspectoCalificado']);
    expect(events({ row: 2, id: 'a1', calificado: 'Cerrado (ganado)', datosMeta: meta, cierre: '2027-01-09', importe: '$48,500.00 MXN' })[0]).toMatchObject({
      eventName: 'ClienteCerrado',
      eventId: 'ClienteCerrado-a1',
      customData: { value: 48500, currency: 'MXN' },
    });
    expect(events({ row: 2, id: 'a1', calificado: 'No calificado', visita: '2027-01-09', datosMeta: meta })).toEqual([]);
    expect(events({ row: 2, id: 'a1', datosMeta: meta })).toEqual([]);
  });

  it('usa la fecha real de cada etapa en hora de Monterrey', () => {
    const [e] = events({ row: 2, id: 'a1', visita: '05/01/2027 13:00', datosMeta: meta });
    expect(e!.eventName).toBe('VisitaRealizada');
    expect(e!.eventTime).toBe(Date.parse('2027-01-05T19:00:00Z') / 1000);
    expect(parseStageDate('2027-01-10', Date.parse('2027-01-10T08:00:00-06:00'))).toBe(Date.parse('2027-01-10T08:00:00-06:00') / 1000);
    expect(parseStageDate('31/02/2027', NOW)).toBe('invalid');
    expect(parseStageDate('2027-02-01', NOW)).toBe('future');
  });

  it('no manda fechas viejas, futuras ni ilegibles', () => {
    expect(planRow({ row: 2, id: 'a1', visita: '2026-12-24', datosMeta: meta }, NOW)[0]!.result!.status).toContain('7 días');
    expect(planRow({ row: 2, id: 'a1', visita: '2027-02-01', datosMeta: meta }, NOW)).toEqual([]);
    expect(planRow({ row: 2, id: 'a1', visita: 'ayer', datosMeta: meta }, NOW)[0]!.problem).toContain('fecha');
    expect(planRow({ row: 2, id: 'a1', calificado: 'Cerrado (ganado)', datosMeta: meta }, NOW)[0]!.problem).toContain('Contrato cerrado');
  });

  it('no repite lo ya enviado, ni con la columna anterior', () => {
    const base = { row: 2, id: 'a1', calificado: 'Sí', datosMeta: meta };
    expect(events({ ...base, enviados: 'ProspectoCalificado: 2027-01-09 09:00 enviado' })).toEqual([]);
    expect(events({ ...base, enviadoMeta: '2027-01-09 09:00 · enviado como ProspectoCalificado' })).toEqual([]);
  });

  it('no manda nada de visitantes sin permiso de medición', () => {
    for (const datosMeta of ['', 'no-es-json']) {
      expect(events({ row: 2, id: 'a1', calificado: 'Sí', datosMeta })).toEqual([]);
    }
  });

  it('interpreta importes y rechaza los dudosos', () => {
    expect(parseAmount('48500')).toBe(48500);
    expect(parseAmount('aprox 40 mil')).toBeUndefined();
    expect(parseAmount('0')).toBeUndefined();
  });
});

const lead = {
  company: 'Bodegas Prueba',
  who: 'Ana, gerente de mantenimiento',
  propertyType: 'Bodega o nave',
  size: '300 a 1,000 m²',
  roof: 'Sí',
  page: '/es',
  eventId: '11111111-2222-3333-4444-555555555555',
};

function post(body: unknown, ip: string) {
  return new Request('https://imperpre.cmfita.com/api/lead', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, cookie: '_fbp=fb.1.9.9', 'user-agent': 'UA', host: 'imperpre.cmfita.com' },
  });
}

describe('/api/lead con la API de conversiones', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.resetModules();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) =>
      String(url).includes('graph.facebook.com')
        ? new Response(JSON.stringify({ events_received: 1 }), { status: 200 })
        : new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    process.env.LEAD_WEBHOOK_URL = 'https://script.example.com/exec?k=test';
    process.env.META_CAPI_TOKEN = 'token-de-prueba';
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.LEAD_WEBHOOK_URL;
    delete process.env.META_CAPI_TOKEN;
  });

  it('con permiso manda el Lead con el mismo event_id y guarda los datos en la hoja', async () => {
    const { POST } = await import('@/app/api/lead/route');
    const res = await POST(post({ ...lead, consent: true }, '10.2.0.1'));
    expect((await res.json()).saved).toEqual(expect.arrayContaining(['meta', 'sheet']));
    const metaCall = fetchMock.mock.calls.find((c) => String(c[0]).includes('graph.facebook.com'))!;
    const sent = JSON.parse(metaCall[1].body).data[0];
    expect(sent.event_name).toBe('Lead');
    expect(sent.event_id).toBe(lead.eventId);
    expect(sent.user_data.fbp).toBe('fb.1.9.9');
    const sheetCall = fetchMock.mock.calls.find((c) => String(c[0]).includes('script.example.com'))!;
    expect(JSON.parse(sheetCall[1].body).fields.datosMeta).toContain('fb.1.9.9');
  });

  it('sin permiso no manda nada a Meta ni guarda datos para Meta', async () => {
    const { POST } = await import('@/app/api/lead/route');
    await POST(post({ ...lead, consent: false }, '10.2.0.2'));
    expect(fetchMock.mock.calls.some((c) => String(c[0]).includes('graph.facebook.com'))).toBe(false);
    const sheetCall = fetchMock.mock.calls.find((c) => String(c[0]).includes('script.example.com'))!;
    expect(JSON.parse(sheetCall[1].body).fields.datosMeta).toBe('');
  });
});

describe('envío diario de etapas', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.META_CAPI_TOKEN;
  });

  const receiver = (rows: unknown[], metaStatus = 200, version: number | undefined = 2) =>
    vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes('graph.facebook.com')) return new Response(JSON.stringify({ events_received: 1 }), { status: metaStatus });
      if (init?.method === 'POST') return new Response(JSON.stringify({ ok: true }), { status: 200 });
      return new Response(JSON.stringify({ ok: true, version, rows }), { status: 200 });
    });
  const marks = (fetchMock: ReturnType<typeof receiver>) =>
    fetchMock.mock.calls.filter((c) => c[1]?.method === 'POST' && String(c[0]).includes('script.example.com')).flatMap((c) => JSON.parse(String(c[1]!.body)).results);

  const run = async (fetchMock: ReturnType<typeof receiver>, send = true) => {
    process.env.META_CAPI_TOKEN = 'token-de-prueba';
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { syncQualifiedLeads } = await import('@/lib/qualified-leads');
    return syncQualifiedLeads('https://script.example.com/exec?k=test', { send });
  };

  it('manda lo que tiene permiso y anota el resultado', async () => {
    const fetchMock = receiver([
      { row: 3, id: 'a1', calificado: 'Sí, calificado', datosMeta: '{"fbp":"fb.1.2.3"}' },
      { row: 4, id: 'b2', calificado: 'Sí, calificado', datosMeta: '' },
    ]);
    expect(await run(fetchMock)).toMatchObject({ rows: 2, sent: 1, skipped: 1, failed: 0 });
    expect(marks(fetchMock)).toHaveLength(2);
  });

  it('sin autorización solo lista: no transmite ni anota', async () => {
    const fetchMock = receiver([{ row: 3, id: 'a1', calificado: 'Sí', datosMeta: '{"fbp":"fb.1.2.3"}' }]);
    expect(await run(fetchMock, false)).toMatchObject({ sent: 0, dryRun: true, pending: [{ eventId: 'ProspectoCalificado-a1' }] });
    expect(fetchMock.mock.calls).toHaveLength(1);
  });

  it('si Meta falla no marca como enviado, para reintentar mañana', async () => {
    const fetchMock = receiver([{ row: 3, id: 'a1', calificado: 'Sí', datosMeta: '{"fbp":"fb.1.2.3"}' }], 500);
    expect(await run(fetchMock)).toMatchObject({ sent: 0, failed: 1 });
    expect(marks(fetchMock)).toEqual([]);
  });

  it('avisa si la hoja todavía tiene el receptor anterior', async () => {
    await expect(run(receiver([], 200, 1))).rejects.toThrow('desactualizado');
  });
});
