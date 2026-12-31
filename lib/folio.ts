import { createHash, randomUUID } from "node:crypto";

// El mismo envío (mismo eventId) siempre recibe el mismo Id, así un reintento no crea otra solicitud.
export function leadId(eventId: string | undefined): string {
  if (!eventId) return randomUUID().slice(0, 8);
  return createHash("sha256").update(eventId).digest("hex").slice(0, 8);
}

export function folioFor(id: string): string {
  return `IMP-${id.toUpperCase()}`;
}
