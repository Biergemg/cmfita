import { beforeEach, describe, expect, it, vi } from 'vitest';

const send = vi.fn().mockResolvedValue({ data: { id: 'email_123' }, error: null });

vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));

const lead = {
  company: 'Bodegas Prueba',
  who: 'Ana, gerente de mantenimiento',
  phone: '833 123 4567',
  email: 'ana@bodegasprueba.mx',
  propertyType: 'Nave industrial o bodega',
  municipality: 'Tampico',
  roof: 'Losa de concreto',
  size: '300 a 1,000 m²',
  active: 'Sí, hay goteras ahora',
  page: '/es',
  utm: { utm_source: 'facebook' },
};

function post(body: unknown, ip: string) {
  return new Request('http://localhost/api/lead', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
  });
}

describe('POST /api/lead (Imperpre)', () => {
  beforeEach(() => {
    vi.resetModules();
    send.mockClear();
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    delete process.env.LEAD_WEBHOOK_URL;
    process.env.RESEND_API_KEY = 'test';
    process.env.CONTACT_TO_EMAIL = 'to@example.com';
    process.env.CONTACT_FROM_EMAIL = 'from@example.com';
  });

  it('rechaza una solicitud sin persona de contacto', async () => {
    const { POST } = await import('@/app/api/lead/route');
    const response = await POST(post({ roof: 'Losa de concreto' }, '10.0.0.1'));
    expect(response.status).toBe(400);
  });

  it('registra la solicitud y avisa por correo', async () => {
    const { POST } = await import('@/app/api/lead/route');
    const response = await POST(post(lead, '10.0.0.2'));
    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.saved).toEqual(['email']);
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]![0].text).toContain('Empresa: Bodegas Prueba');
    expect(send.mock.calls[0]![0].text).toContain('WhatsApp: 833 123 4567');
    expect(send.mock.calls[0]![0].text).toContain('Correo: ana@bodegasprueba.mx');
    expect(send.mock.calls[0]![0].text).toContain('utm_source=facebook');
  });

  it('sin ningún destino configurado NO confirma la solicitud', async () => {
    delete process.env.RESEND_API_KEY;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { POST } = await import('@/app/api/lead/route');
    const response = await POST(post(lead, '10.0.0.3'));
    expect(response.status).toBe(503);
    expect((await response.json()).ok).toBe(false);
  });
});
