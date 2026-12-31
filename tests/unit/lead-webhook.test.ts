import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendLeadWebhook } from '../../lib/lead-webhook';

const send = vi.fn().mockResolvedValue({ data: { id: 'email_123' }, error: null });

vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));

function post(url: string, body: unknown, ip: string) {
  return new Request(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
  });
}

const fitaLead = {
  name: 'Luis Pérez',
  company: 'Planta Norte',
  email: 'luis@example.com',
  phone: '8331234567',
  projectType: 'maintenance-reinforcement',
  message: 'Necesitamos reforzar una estructura de nave industrial.',
  locale: 'es',
};

const imperpreLead = {
  company: 'Bodegas Prueba',
  who: 'Ana, gerente de mantenimiento',
  propertyType: 'Nave industrial o bodega',
  municipality: 'Tampico',
  roof: 'Losa de concreto',
  size: '300 a 1,000 m²',
  active: 'Sí, hay goteras ahora',
};

describe('receptor de la hoja (LEAD_WEBHOOK_URL)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    send.mockClear();
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    process.env.LEAD_WEBHOOK_URL = 'https://script.example.com/exec?k=test';
    process.env.RESEND_API_KEY = 'test';
    process.env.CONTACT_TO_EMAIL = 'to@example.com';
    process.env.CONTACT_FROM_EMAIL = 'from@example.com';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.LEAD_WEBHOOK_URL;
  });

  it('FITA: guarda en la hoja y no usa Resend', async () => {
    const { POST } = await import('@/app/api/contact/route');
    const response = await POST(post('http://localhost/api/contact', fitaLead, '10.1.0.1'));
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    const payload = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(payload.site).toBe('FITA');
    expect(payload.replyTo).toBe('luis@example.com');
    expect(payload.fields.empresa).toBe('Planta Norte');
    expect(send).not.toHaveBeenCalled();
  });

  it('FITA: si el receptor falla, usa Resend como respaldo', async () => {
    fetchMock.mockResolvedValue(new Response('error', { status: 500 }));
    const { POST } = await import('@/app/api/contact/route');
    const response = await POST(post('http://localhost/api/contact', fitaLead, '10.1.0.2'));
    expect(response.status).toBe(200);
    expect(send).toHaveBeenCalledOnce();
  });

  it('Imperpre: guarda en la hoja y avisa a Gmail sin duplicar correo', async () => {
    const { POST } = await import('@/app/api/lead/route');
    const response = await POST(post('http://localhost/api/lead', imperpreLead, '10.1.0.3'));
    expect(response.status).toBe(200);
    expect((await response.json()).saved).toEqual(['sheet']);
    const payload = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(payload.site).toBe('Imperpre');
    expect(payload.fields.ubicacion).toBe('Tampico');
    expect(send).not.toHaveBeenCalled();
  });
});

describe('aislamiento de vistas previas', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('en vista previa sin receptor de prueba no llama a la hoja real', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('LEAD_WEBHOOK_URL', 'https://real.invalid/hoja');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(sendLeadWebhook({ site: 'PRUEBA Imperpre', subject: 's', text: 't', fields: {} })).resolves.toEqual({ duplicate: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('en vista previa con receptor de prueba usa solo ese', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('LEAD_WEBHOOK_URL', 'https://real.invalid/hoja');
    vi.stubEnv('LEAD_WEBHOOK_TEST_URL', 'https://prueba.invalid/hoja');
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal('fetch', fetchMock);
    await sendLeadWebhook({ site: 'PRUEBA Imperpre', subject: 's', text: 't', fields: {} });
    expect(fetchMock.mock.calls[0]![0]).toBe('https://prueba.invalid/hoja');
  });
});
