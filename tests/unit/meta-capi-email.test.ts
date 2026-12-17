import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { buildEvent } from '@/lib/meta-capi';

const hash = (v: string) => createHash('sha256').update(v).digest('hex');

describe('buildEvent con correo y WhatsApp', () => {
  it('manda correo y teléfono normalizados y hasheados, con el mismo event_id', () => {
    const e = buildEvent({ eventName: 'Lead', eventId: 'abc-123', user: { email: '  Ana@Empresa.MX ', phone: '833 123 4567' } });
    expect(e.user_data.em).toEqual([hash('ana@empresa.mx')]);
    expect(e.user_data.ph).toEqual([hash('528331234567')]);
    expect(e.event_id).toBe('abc-123');
  });
});
