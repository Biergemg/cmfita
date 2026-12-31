// Clic en un anuncio de Meta (parámetro fbclid de la URL de llegada).
// Antes del permiso de medición solo se recuerda en memoria mientras la página está abierta; la cookie _fbc
// se escribe únicamente cuando el visitante acepta la medición, igual que el Pixel. Así el clic no se pierde si la
// persona navega dentro del sitio o acepta el aviso de cookies después, y el servidor lo envía como fbc a Meta.

const FBC_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

// Meta pide no modificar el fbclid. Un valor absurdamente largo se descarta entero: recortado no sirve.
export const MAX_FBCLID = 1000;

export function cleanFbclid(value: string | null | undefined): string | undefined {
  const v = value?.trim();
  return v && v.length <= MAX_FBCLID && /^[A-Za-z0-9._-]+$/.test(v) ? v : undefined;
}

let captured: string | undefined;

// Lee fbclid de la URL actual (o de la que se pase) y lo recuerda; devuelve el último clic visto en esta página.
export function captureFbclid(search?: string): string | undefined {
  const query = search ?? (typeof window === "undefined" ? "" : window.location.search);
  const value = cleanFbclid(new URLSearchParams(query).get("fbclid"));
  if (value) captured = value;
  return captured;
}

export function currentFbclid(): string | undefined {
  return captured;
}

// Valor de _fbc con el formato de Meta (fb.1.<milisegundos>.<fbclid>). Si la cookie ya es de ese mismo clic se conserva;
// si es de otro clic, o no existe, se arma una nueva.
export function fbcValue(existing: string | undefined, fbclid: string | undefined, now = Date.now()): string | undefined {
  if (!fbclid) return existing;
  if (existing && existing.endsWith(`.${fbclid}`)) return existing;
  return `fb.1.${now}.${fbclid}`;
}

// Mismo dominio que usa el Pixel (el principal), para que no queden dos cookies _fbc distintas.
export function cookieDomain(hostname: string): string | undefined {
  return hostname === "cmfita.com" || hostname.endsWith(".cmfita.com") ? ".cmfita.com" : undefined;
}

function readBrowserCookie(name: string): string | undefined {
  for (const part of document.cookie.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) {
      try {
        return decodeURIComponent(v.join("=")) || undefined;
      } catch {
        return v.join("=") || undefined;
      }
    }
  }
  return undefined;
}

// Escribe _fbc para el clic recordado. Llamar solo con permiso de medición.
export function writeFbcCookie(now = Date.now()): string | undefined {
  if (typeof document === "undefined" || !captured) return undefined;
  const existing = readBrowserCookie("_fbc");
  const value = fbcValue(existing, captured, now);
  if (!value || value === existing) return value;
  const domain = cookieDomain(window.location.hostname);
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `_fbc=${value}; Max-Age=${FBC_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ""}${secure}`;
  return value;
}
