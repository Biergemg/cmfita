import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildEvent, fbcFrom, normalizePhone, readCookie, sha256 } from '@/lib/meta-capi';
import { eventFor, toMetaEvent } from '@/lib/qualified-leads';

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

  it('decide el evento según la columna Calificado', () => {
    expect(eventFor('Sí, calificado')).toBe('ProspectoCalificado');
    expect(eventFor('Cerrado (ganado)')).toBe('ClienteCerrado');
    expect(eventFor('No calificado')).toBeNull();
    expect(eventFor('')).toBeNull();
  });

  it('no manda calificados de visitantes sin permiso de medición', () => {
    expect(toMetaEvent({ row: 5, id: 'a1', calificado: 'Sí', datosMeta: '' }).event).toBeUndefined();
    const ok = toMetaEvent({ row: 5, id: 'a1', calificado: 'Sí', telefono: '8331112233', datosMeta: '{"fbp":"fb.1.2.3","ua":"UA"}' });
    expect(ok.event?.eventName).toBe('ProspectoCalificado');
    expect(ok.event?.user.fbp).toBe('fb.1.2.3');
  });
});

const lead = {
  company: 'Bodegas Prueba',
  who: 'Ana, gerente de mantenimiento',
  roof: 'Losa de concreto',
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

describe('envío diario de calificados', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('manda los calificados con permiso y anota el resultado en la hoja', async () => {
    process.env.META_CAPI_TOKEN = 'token-de-prueba';
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes('graph.facebook.com')) return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
      if (init?.method === 'POST') return new Response(JSON.stringify({ ok: true }), { status: 200 });
      return new Response(
        JSON.stringify({
          ok: true,
          rows: [
            { row: 3, id: 'a1', calificado: 'Sí, calificado', datosMeta: '{"fbp":"fb.1.2.3"}' },
            { row: 4, id: 'b2', calificado: 'Sí, calificado', datosMeta: '' },
          ],
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    const { syncQualifiedLeads } = await import('@/lib/qualified-leads');
    const r = await syncQualifiedLeads('https://script.example.com/exec?k=test');
    expect(r).toEqual({ pending: 2, sent: 1, skipped: 1 });
    expect(String(fetchMock.mock.calls[0]![0])).toContain('action=pending');
    const mark = fetchMock.mock.calls.find((c) => c[1]?.method === 'POST' && String(c[0]).includes('script.example.com'))!;
    const body = JSON.parse(String(mark[1]!.body));
    expect(body.action).toBe('markMeta');
    expect(body.results).toHaveLength(2);
    delete process.env.META_CAPI_TOKEN;
  });
});
