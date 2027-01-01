import { devices, expect, test, type Page } from '@playwright/test';

// El formulario en móviles y navegadores internos (emulados con Chromium: no sustituye una prueba en el teléfono).
// /api/lead se intercepta: ninguna prueba guarda filas ni manda eventos.
const PORT = new URL(process.env.PW_BASE_URL ?? 'http://127.0.0.1:3000').port || '3000';
const URL_ = `http://imperpre.localhost:${PORT}/es`;
const BUTTON = /Pedir mi revisión sin costo|Volver a intentar|Enviando/;

const profiles = {
  'Android Chrome': devices['Pixel 7'],
  'iPhone (motor Chromium)': { ...devices['iPhone 13'], defaultBrowserType: 'chromium' as const },
  'Facebook Android': { ...devices['Pixel 7'], userAgent: `${devices['Pixel 7'].userAgent} [FB_IAB/FB4A;FBAV/480.0.0;]` },
  'Instagram iOS': { ...devices['iPhone 13'], defaultBrowserType: 'chromium' as const, userAgent: `${devices['iPhone 13'].userAgent} Instagram 360.0.0` },
};

const send = (page: Page) => page.locator('#valoracion button', { hasText: BUTTON });
async function fill(page: Page) {
  // Se centra cada opción antes de tocarla: el aviso de cookies fijo tapa la parte baja de la pantalla.
  for (const id of ['#imp-t-0', '#imp-r-0', '#imp-z-1']) {
    await page.locator(id).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.check(id, { force: true });
  }
  await page.fill('#imp-who', 'Persona de Prueba');
  await page.fill('#imp-phone', '000 000 0000');
}
async function load(page: Page, query = '') {
  // Sin ventanas externas: se registra la dirección que se intentó abrir.
  await page.addInitScript(() => {
    (window as unknown as { opened: string[] }).opened = [];
    window.open = (u?: string | URL) => { (window as unknown as { opened: string[] }).opened.push(String(u)); return null; };
  });
  await page.goto(URL_ + query, { waitUntil: 'load' });
}

for (const [name, profile] of Object.entries(profiles)) {
  const device: Record<string, unknown> = { ...profile };
  delete device.defaultBrowserType;
  test.describe(name, () => {
    test.use(device);

    test('confirmada: folio en WhatsApp y en gracias, fbclid completo', async ({ page }) => {
      const bodies: { eventId: string; utm: { fbclid: string } }[] = [];
      await page.route('**/api/lead', async (route) => {
        bodies.push(route.request().postDataJSON());
        await route.fulfill({ json: { ok: true, folio: 'IMP-0A1B2C3D' } });
      });
      const fbclid = 'Z'.repeat(450);
      await load(page, `?fbclid=${fbclid}&utm_source=facebook`);
      await fill(page);
      await send(page).dblclick();
      await page.waitForURL('**/es/gracias?folio=IMP-0A1B2C3D');
      expect(bodies).toHaveLength(1);
      expect(bodies[0]!.utm.fbclid).toBe(fbclid);
      await expect(page.getByText('IMP-0A1B2C3D')).toBeVisible();
      expect(await page.locator('a[href*="wa.me"], a[href*="api.whatsapp"]').first().getAttribute('href')).toContain('IMP-0A1B2C3D');
    });

    test('falla el guardado: no confirma, conserva datos y permite recuperar', async ({ page }) => {
      const ids: string[] = [];
      let up = false;
      await page.route('**/api/lead', async (route) => {
        ids.push(route.request().postDataJSON().eventId);
        await route.fulfill(up ? { json: { ok: true, folio: 'IMP-0A1B2C3D' } } : { status: 503, json: { ok: false } });
      });
      await load(page);
      await fill(page);
      await send(page).click();
      const alert = page.locator('#valoracion [role="alert"]');
      await expect(alert).toContainText('No pudimos guardar', { timeout: 20000 });
      expect(page.url()).not.toContain('gracias');
      await expect(page.locator('#imp-who')).toHaveValue('Persona de Prueba');
      expect(await alert.getByRole('link').getAttribute('href')).toContain('Persona');
      expect(await page.evaluate(() => (window as unknown as { opened: string[] }).opened)).toEqual([]);
      up = true;
      await send(page).click();
      await page.waitForURL('**/es/gracias?folio=*');
      expect(ids.length).toBe(4);
      expect(new Set(ids).size).toBe(1);
    });

    test('recargar tras un fallo conserva datos e id del envío', async ({ page }) => {
      const ids: string[] = [];
      await page.route('**/api/lead', async (route) => {
        ids.push(route.request().postDataJSON().eventId);
        await route.fulfill({ status: 400, json: { ok: false } });
      });
      await load(page);
      await fill(page);
      await send(page).click();
      await expect(page.locator('#valoracion [role="alert"]')).toBeVisible();
      await page.reload({ waitUntil: 'load' });
      await expect(page.locator('#imp-who')).toHaveValue('Persona de Prueba');
      await send(page).click();
      await expect(page.locator('#valoracion [role="alert"]')).toBeVisible();
      expect(new Set(ids).size).toBe(1);
      expect(ids).toHaveLength(2);
    });

    test('sin conexión: lo dice y no navega', async ({ page, context }) => {
      await load(page);
      await fill(page);
      await context.setOffline(true);
      await send(page).click();
      await expect(page.locator('#valoracion [role="alert"]')).toContainText('No hay conexión');
      expect(page.url()).not.toContain('gracias');
    });

    test('el formulario no desborda la pantalla', async ({ page }) => {
      await load(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  });
}

// Filtro: lo descartado no ve datos de contacto, no llama al servidor y no dispara Lead.
async function filtro(page: Page) {
  const calls: string[] = [];
  await page.route('**/api/lead', async (route) => { calls.push('api'); await route.fulfill({ json: { ok: true, folio: 'IMP-0A1B2C3D' } }); });
  await page.addInitScript(() => {
    const w = window as unknown as { pixel: unknown[][]; fbq: (...a: unknown[]) => void };
    w.pixel = [];
    w.fbq = (...a) => void w.pixel.push(a);
  });
  await load(page);
  return { calls, leads: () => page.evaluate(() => (window as unknown as { pixel: unknown[][] }).pixel.filter((a) => a[1] === 'Lead').length) };
}
const pick = async (page: Page, ...ids: string[]) => {
  for (const id of ids) {
    await page.locator(id).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.check(id, { force: true });
  }
};

test.describe('filtro previo al contacto', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const [name, ids] of [
    ['casa', ['#imp-t-5']],
    ['menos de 100 m²', ['#imp-t-1', '#imp-r-0', '#imp-z-0']],
    ['sin losa', ['#imp-t-4', '#imp-r-1', '#imp-z-2']],
  ] as const) {
    test(`${name}: sin contacto, sin envío y sin Lead`, async ({ page }) => {
      const spy = await filtro(page);
      await expect(page.locator('#imp-phone')).toHaveCount(0);
      await pick(page, ...ids);
      await expect(page.getByText('La revisión sin costo no aplica a este inmueble')).toBeVisible();
      await expect(page.locator('#imp-phone')).toHaveCount(0);
      await expect(send(page)).toHaveCount(0);
      await expect(page.locator('#valoracion a[href^="tel:"], #valoracion a[href^="mailto:"]')).toHaveCount(0);
      expect(spy.calls).toEqual([]);
      expect(await spy.leads()).toBe(0);
    });
  }

  for (const [name, size, leads, url] of [
    ['calificada', '#imp-z-1', 1, /gracias\?folio=IMP-0A1B2C3D$/],
    ['superficie desconocida', '#imp-z-4', 0, /revision=1/],
  ] as const) {
    test(`${name}: envía y cuenta ${leads} Lead`, async ({ page }) => {
      const spy = await filtro(page);
      await pick(page, '#imp-t-1', '#imp-r-0', size);
      await page.fill('#imp-who', 'Persona de Prueba');
      await page.fill('#imp-phone', '000 000 0000');
      await send(page).click();
      await page.waitForURL(url);
      expect(spy.calls).toHaveLength(1);
      expect(await spy.leads()).toBe(leads);
    });
  }
});

test('gracias ignora un folio inventado', async ({ page }) => {
  await page.goto(`${URL_}/gracias?folio=%3Cscript%3E`);
  await expect(page.getByText('Tu folio es')).toHaveCount(0);
});
