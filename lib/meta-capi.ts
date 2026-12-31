import { createHash } from "node:crypto";

import { fbcValue } from "@/lib/meta-click";
import { imperpreMetaPixelId } from "@/lib/meta-pixel-id";

// API de conversiones de Meta para Imperpre (conjunto de datos IMPERMEABILIZACIÓN).
// Manda desde el servidor los mismos eventos que el Pixel del navegador, solo de visitantes que aceptaron la medición.
// El Lead lleva el mismo event_id que el del Pixel, así Meta lo cuenta una sola vez.
// Variables de entorno:
// - META_CAPI_TOKEN: token de acceso que se genera en el Administrador de eventos (secreto; solo en Vercel).
// - META_CAPI_TEST_CODE: opcional, código de "Probar eventos" para ver los eventos de prueba en Meta.
// - META_GRAPH_VERSION: opcional, versión de la API (por omisión v26.0).

export type MetaUserData = {
  ip?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
  phone?: string;
  email?: string;
  externalId?: string;
};

export type MetaEvent = {
  eventName: string;
  eventId?: string;
  eventTime?: number;
  sourceUrl?: string;
  user: MetaUserData;
  customData?: Record<string, string | number>;
};

export function hasMetaCapi(): boolean {
  return Boolean(process.env.META_CAPI_TOKEN);
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// Teléfono como lo pide Meta: solo dígitos con lada de país. Un número mexicano de 10 dígitos recibe el 52.
export function normalizePhone(raw: string): string | undefined {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 10) return undefined;
  if (digits.length === 10) return `52${digits}`;
  if (digits.length === 13 && digits.startsWith("521")) return `52${digits.slice(3)}`;
  return digits;
}

// Cookie _fbc: si no existe pero la visita llegó con fbclid (clic en un anuncio), se arma con el formato de Meta.
// Si la cookie es de un clic anterior y llega uno nuevo, gana el nuevo.
export function fbcFrom(cookieFbc: string | undefined, fbclid: string | undefined, now = Date.now()): string | undefined {
  return fbcValue(cookieFbc, fbclid, now);
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k !== name) continue;
    // Una cookie mal formada no debe tumbar el registro de la solicitud; un valor recortado no sirve a Meta.
    let value = v.join("=");
    try {
      value = decodeURIComponent(value);
    } catch {
      // Se usa tal cual llegó.
    }
    return value && value.length <= 1100 ? value : undefined;
  }
  return undefined;
}

export function buildEvent(e: MetaEvent) {
  const user: Record<string, string | string[]> = {};
  if (e.user.ip && e.user.ip !== "unknown") user.client_ip_address = e.user.ip;
  if (e.user.userAgent) user.client_user_agent = e.user.userAgent;
  if (e.user.fbp) user.fbp = e.user.fbp;
  if (e.user.fbc) user.fbc = e.user.fbc;
  const phone = e.user.phone ? normalizePhone(e.user.phone) : undefined;
  if (phone) user.ph = [sha256(phone)];
  const email = e.user.email?.trim().toLowerCase();
  if (email) user.em = [sha256(email)];
  if (e.user.externalId) user.external_id = [sha256(e.user.externalId)];
  return {
    event_name: e.eventName,
    event_time: e.eventTime ?? Math.floor(Date.now() / 1000),
    action_source: "website",
    ...(e.eventId ? { event_id: e.eventId } : {}),
    ...(e.sourceUrl ? { event_source_url: e.sourceUrl } : {}),
    user_data: user,
    ...(e.customData ? { custom_data: e.customData } : {}),
  };
}

// Devuelve cuántos eventos recibió Meta. Lanza un error si Meta respondió mal.
export async function sendMetaEvents(events: MetaEvent[]): Promise<number> {
  const token = process.env.META_CAPI_TOKEN;
  if (!token || events.length === 0) return 0;
  const version = process.env.META_GRAPH_VERSION || "v26.0";
  const body: Record<string, unknown> = { data: events.map(buildEvent) };
  if (process.env.META_CAPI_TEST_CODE) body.test_event_code = process.env.META_CAPI_TEST_CODE;
  const response = await fetch(
    `https://graph.facebook.com/${version}/${imperpreMetaPixelId}/events?access_token=${encodeURIComponent(token)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    },
  );
  const json = (await response.json().catch(() => null)) as { events_received?: number; error?: { message?: string } } | null;
  if (!response.ok) throw new Error(`meta ${response.status}: ${json?.error?.message ?? "sin detalle"}`);
  return json?.events_received ?? 0;
}
