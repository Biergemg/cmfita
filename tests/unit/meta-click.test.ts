import { describe, expect, it } from 'vitest';

import { captureFbclid, cookieDomain, currentFbclid, fbcValue } from '@/lib/meta-click';

describe('clic de anuncio de Meta (fbclid -> _fbc)', () => {
  it('recuerda el fbclid de la URL de llegada aunque luego la URL ya no lo tenga', () => {
    expect(captureFbclid('?utm_source=meta&fbclid=IwAR123')).toBe('IwAR123');
    expect(captureFbclid('')).toBe('IwAR123');
    expect(currentFbclid()).toBe('IwAR123');
    expect(captureFbclid('?fbclid=NUEVO')).toBe('NUEVO');
  });

  it('arma _fbc con el formato de Meta y respeta la cookie del mismo clic', () => {
    expect(fbcValue(undefined, 'ABC', 1700000000000)).toBe('fb.1.1700000000000.ABC');
    expect(fbcValue('fb.1.5.ABC', 'ABC', 9)).toBe('fb.1.5.ABC');
    expect(fbcValue('fb.1.5.OTRO', 'ABC', 9)).toBe('fb.1.9.ABC');
    expect(fbcValue('fb.1.5.OTRO', undefined)).toBe('fb.1.5.OTRO');
  });

  it('usa el dominio principal en cmfita.com', () => {
    expect(cookieDomain('imperpre.cmfita.com')).toBe('.cmfita.com');
    expect(cookieDomain('cmfita.com')).toBe('.cmfita.com');
    expect(cookieDomain('algo.vercel.app')).toBeUndefined();
  });
});
