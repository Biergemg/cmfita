import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { folioFor, leadId } from '@/lib/folio';
import { readCookie } from '@/lib/meta-capi';
import { captureFbclid, cleanFbclid } from '@/lib/meta-click';
import { imperpreLeadSchema } from '@/lib/lead';
import { submitLead } from '@/lib/submit-lead';

vi.mock('resend', () => ({ Resend: class { emails = { send: vi.fn() }; } }));

const lead = { propertyType: 'Bodega o nave', roof: 'Sí', company: '', who: 'Persona de Prueba', phone: '000 000 0000', size: '300 a 1,000 m²', page: '/es', eventId: 'evento-de-prueba-1', consent: true };
const PROD = 'imperpre.cmfita.com';
let ip = 0;
function post(body: unknown, { host = PROD, headers = {} }: { host?: string; headers?: Record<string, string> } = {}) {
  ip += 1;
  return new Request(`https://${host}/api/lead`, {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.9.0.${ip}`, host, 'user-agent': 'UA', ...headers },
  });
}
const ok = (extra: object = {}) => new Response(JSON.stringify({ ok: true, ...extra }), { status: 200 });
const isMeta = (c: unknown[]) => String(c[0]).includes('graph.facebook.com');

describe('/api/lead ante fallos', () => {
  const fetchMock = vi.fn();
  const logs: string[] = [];
  beforeEach(() => {
    vi.resetModules();
    logs.length = 0;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) => (String(url).includes('graph.facebook.com') ? new Response('{"events_received":1}') : ok()));
    vi.stubGlobal('fetch', fetchMock);
    for (const level of ['info', 'error'] as const) vi.spyOn(console, level).mockImplementation((...a) => void logs.push(a.join(' ')));
    process.env.LEAD_WEBHOOK_URL = 'https://script.example.com/exec?k=test';
    process.env.META_CAPI_TOKEN = 'token-de-prueba';
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.LEAD_WEBHOOK_URL;
    delete process.env.META_CAPI_TOKEN;
    delete process.env.VERCEL_ENV;
  });
  const call = async (request: Request) => {
    const { POST } = await import('@/app/api/lead/route');
    const response = await POST(request);
    return { status: response.status, json: await response.json() };
  };

  it.each([
    ['Sheets responde 500', async () => new Response('x', { status: 500 })],
    ['Sheets responde HTML', async () => new Response('<html>', { status: 200 })],
    ['Sheets rechaza', async () => new Response('{"ok":false,"error":"sheet"}')],
    ['se corta la conexión', async () => Promise.reject(new TypeError('fetch failed'))],
  ])('%s: responde 503 y no manda Lead a Meta', async (_name, impl) => {
    fetchMock.mockImplementation(impl);
    const r = await call(post(lead));
    expect(r.status).toBe(503);
    expect(r.json.ok).toBe(false);
    expect(fetchMock.mock.calls.some(isMeta)).toBe(false);
    expect(logs.join()).toContain('ALERTA');
  });

  it('el mismo envío repetido conserva folio e Id y la hoja reporta duplicado', async () => {
    const first = await call(post(lead));
    fetchMock.mockImplementation(async () => ok({ duplicate: true }));
    const second = await call(post(lead));
    expect(second.json.folio).toBe(first.json.folio);
    expect(first.json.folio).toMatch(/^IMP-[0-9A-F]{8}$/);
    expect(second.json.duplicate).toBe(true);
  });

  it('CAPI caída: la solicitud se confirma igual y se reintenta una vez con el mismo event_id', async () => {
    fetchMock.mockImplementation(async (url: string) => (String(url).includes('graph') ? new Response('{}', { status: 500 }) : ok()));
    const r = await call(post(lead));
    expect(r.status).toBe(200);
    expect(r.json.saved).toEqual(['sheet']);
    const sent = fetchMock.mock.calls.filter(isMeta).map((c) => JSON.parse(c[1].body).data[0].event_id);
    expect(sent).toEqual([lead.eventId, lead.eventId]);
  });

  it.each([
    ['casa', { propertyType: 'Casa o vivienda' }],
    ['casa con el nombre anterior', { propertyType: 'Casa' }],
    ['otro inmueble', { propertyType: 'Otro' }],
    ['sin tipo', { propertyType: '' }],
    ['menos de 100 m²', { size: 'Menos de 100 m²' }],
    ['sin superficie', { size: '' }],
    ['superficie inventada', { size: '20 m²' }],
    ['sin losa', { roof: 'No' }],
    ['marcada como calificada por el cliente', { propertyType: 'Casa o vivienda', qualified: true, outOfScope: false }],
  ])('descarta %s: 422, sin hoja, sin correo y sin Meta', async (_name, extra) => {
    const r = await call(post({ ...lead, ...extra }));
    expect(r.status).toBe(422);
    expect(r.json).toEqual({ ok: false, error: 'not_qualified' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['no sabe la superficie', { size: 'No lo sé' }],
    ['no sabe la losa', { roof: 'No lo sé' }],
    ['página anterior sin pregunta de losa', { roof: '' }],
  ])('%s: se guarda como por confirmar y no manda Lead', async (_name, extra) => {
    const r = await call(post({ ...lead, ...extra }));
    expect(r.status).toBe(200);
    expect(r.json.qualified).toBe(false);
    const sheet = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(sheet.fields.fueraDeAlcance).toBe('por confirmar');
    expect(sheet.subject).toContain('[POR CONFIRMAR]');
    expect(fetchMock.mock.calls.some(isMeta)).toBe(false);
  });

  it('calificada sin empresa ni correo: se guarda y manda un Lead', async () => {
    const r = await call(post(lead));
    expect(r.json.qualified).toBe(true);
    expect(fetchMock.mock.calls.filter(isMeta)).toHaveLength(1);
  });

  it('un fbclid de 600 caracteres llega completo a la hoja y a Meta', async () => {
    const fbclid = 'A'.repeat(600);
    await call(post({ ...lead, utm: { fbclid } }));
    const sheet = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(sheet.fields.utm).toContain(fbclid);
    expect(JSON.parse(sheet.fields.datosMeta).fbc.endsWith(`.${fbclid}`)).toBe(true);
  });

  it('parámetros enormes o raros no rechazan la solicitud', async () => {
    const r = await call(post({ ...lead, utm: { fbclid: 'A'.repeat(5000), utm_content: 'x'.repeat(900) } }, { headers: { cookie: '_fbp=%E0%A4%A' } }));
    expect(r.status).toBe(200);
    const sheet = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(sheet.fields.utm).toBe(`utm_content=${'x'.repeat(200)}`);
  });

  it.each([
    ['localhost', 'localhost', undefined],
    ['vista previa', 'cmfita-abc.vercel.app', 'preview'],
    ['dominio de producción servido por una vista previa', PROD, 'preview'],
  ])('%s: no contamina Meta', async (_n, host, env) => {
    if (env) process.env.VERCEL_ENV = env;
    if (env === 'preview') vi.stubEnv('LEAD_WEBHOOK_TEST_URL', 'https://prueba.invalid/hoja');
    await call(post(lead, { host }));
    expect(fetchMock.mock.calls.some(isMeta)).toBe(false);
    const sheet = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(sheet.fields.datosMeta).toBe('');
    expect(sheet.site).toBe(env === 'preview' ? 'PRUEBA Imperpre' : 'Imperpre');
  });

  it('rechaza otro origen, JSON roto y trampa de robots sin tocar la hoja', async () => {
    expect((await call(post(lead, { headers: { origin: 'https://atacante.example' } }))).status).toBe(403);
    expect((await call(post('{rotisimo'))).status).toBe(400);
    expect((await call(post({ ...lead, website: 'spam' }))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('limita ráfagas desde una IP', async () => {
    const { POST } = await import('@/app/api/lead/route');
    const statuses = [];
    for (let i = 0; i < 22; i++) statuses.push((await POST(post(lead, { headers: { 'x-forwarded-for': '10.8.8.8' } }))).status);
    expect(statuses).toEqual([...Array(20).fill(200), 429, 429]);
  });

  it('los registros del servidor no llevan datos personales', async () => {
    fetchMock.mockResolvedValue(new Response('x', { status: 500 }));
    await call(post({ ...lead, who: 'Nombre Secreto', phone: '999 888 7777', email: 'secreto@example.com' }));
    expect(logs.join()).not.toMatch(/Secreto|999 888|secreto@/);
  });
});

describe('reintentos del formulario', () => {
  const quick = { delays: [0, 1, 1], isOnline: () => true };
  const res = (status: number, body: object) => new Response(JSON.stringify(body), { status });

  it('reintenta tras un fallo y manda el mismo eventId', async () => {
    const f = vi.fn().mockRejectedValueOnce(new TypeError('x')).mockResolvedValueOnce(res(503, { ok: false })).mockResolvedValueOnce(res(200, { ok: true, folio: 'IMP-0A0A0A0A' }));
    expect(await submitLead(lead, { ...quick, fetchImpl: f })).toEqual({ ok: true, folio: 'IMP-0A0A0A0A' });
    expect(new Set(f.mock.calls.map((c) => c[1].body)).size).toBe(1);
    expect(f).toHaveBeenCalledTimes(3);
  });

  it('nunca da éxito sin confirmación del servidor', async () => {
    for (const reply of [res(200, {}), res(200, { ok: false }), res(502, { ok: true })]) {
      const f = vi.fn(async () => reply.clone());
      expect(await submitLead(lead, { ...quick, fetchImpl: f })).toEqual({ ok: false, reason: 'failed' });
    }
  });

  it('no insiste ante rechazo, límite o sin conexión', async () => {
    const f = vi.fn(async () => res(429, {}));
    expect(await submitLead(lead, { ...quick, fetchImpl: f })).toEqual({ ok: false, reason: 'too_many' });
    expect(f).toHaveBeenCalledOnce();
    expect(await submitLead(lead, { ...quick, fetchImpl: vi.fn(async () => res(400, {})) })).toEqual({ ok: false, reason: 'rejected' });
    expect(await submitLead(lead, { ...quick, isOnline: () => false })).toEqual({ ok: false, reason: 'offline' });
  });

  it('corta un envío que no responde', async () => {
    const f = vi.fn((_u: unknown, init?: RequestInit) => new Promise<Response>((_r, reject) => init!.signal!.addEventListener('abort', () => reject(new Error('abort')))));
    expect(await submitLead(lead, { ...quick, timeoutMs: 5, fetchImpl: f as typeof fetch })).toEqual({ ok: false, reason: 'failed' });
  });
});

describe('identificadores', () => {
  it('fbclid entero o nada, folio estable', () => {
    expect(captureFbclid(`fbclid=${'b'.repeat(500)}`)).toHaveLength(500);
    expect(cleanFbclid('b'.repeat(1001))).toBeUndefined();
    expect(cleanFbclid('<script>')).toBeUndefined();
    expect(leadId('x-1')).toBe(leadId('x-1'));
    expect(folioFor('0a0b0c0d')).toBe('IMP-0A0B0C0D');
    expect(readCookie('_fbc=%E0%A4%A', '_fbc')).toBe('%E0%A4%A');
    expect(imperpreLeadSchema.safeParse({ who: 'Al', company: '' }).success).toBe(true);
  });
});

describe('/api/meta/calificados', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.resetModules();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ ok: true, version: 2, rows: [] })));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    process.env.LEAD_WEBHOOK_URL = 'https://script.example.com/exec?k=test';
    process.env.META_CAPI_TOKEN = 'token-de-prueba';
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.CRON_SECRET;
    delete process.env.LEAD_WEBHOOK_URL;
    delete process.env.META_CAPI_TOKEN;
  });
  const get = async (authorization?: string) => {
    ip += 1;
    const { GET } = await import('@/app/api/meta/calificados/route');
    return (await GET(new Request(`https://${PROD}/api/meta/calificados`, { headers: { 'x-forwarded-for': `10.7.0.${ip}`, ...(authorization ? { authorization } : {}) } }))).status;
  };

  it('sin CRON_SECRET configurado no ejecuta nada', async () => {
    expect(await get('Bearer undefined')).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('solo acepta la clave correcta', async () => {
    process.env.CRON_SECRET = 'clave-de-prueba';
    for (const h of [undefined, 'Bearer mala', 'clave-de-prueba', 'Bearer clave-de-prueba-x']) expect(await get(h)).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await get('Bearer clave-de-prueba')).toBe(200);
  });
});
