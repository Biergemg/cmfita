import { z } from "zod";

// Solicitud de revisión técnica de Imperpre. Mismos campos que el formulario de la landing (components/imperpre/Valuation).
const answer = z.string().trim().max(80).optional().or(z.literal(""));

export const imperpreLeadSchema = z.object({
  company: z.string().trim().min(2).max(120),
  who: z.string().trim().min(2).max(120),
  propertyType: answer,
  municipality: answer,
  roof: answer,
  size: answer,
  active: answer,
  outOfScope: z.boolean().optional(),
  page: z.string().trim().max(200).optional(),
  utm: z.record(z.string(), z.string().max(200)).optional(),
  website: z.string().max(0).optional().or(z.literal("")),
  // Mismo identificador que el evento Lead del Pixel, para que Meta no lo cuente dos veces.
  eventId: z.string().trim().max(64).regex(/^[A-Za-z0-9-]+$/).optional(),
  // true solo si el visitante aceptó la medición (banner de cookies). Sin esto no se manda nada a Meta.
  consent: z.boolean().optional(),
});

export type ImperpreLead = z.infer<typeof imperpreLeadSchema>;

export function leadSummary(lead: ImperpreLead, id: string, receivedAt: string): string {
  const utm = lead.utm && Object.keys(lead.utm).length ? Object.entries(lead.utm).map(([k, v]) => `${k}=${v}`).join(" ") : "N/D";
  return [
    `Solicitud ${id} · ${receivedAt}`,
    `Empresa: ${lead.company}`,
    `Contacto: ${lead.who}`,
    `Inmueble: ${lead.propertyType || "N/D"}`,
    `Municipio: ${lead.municipality || "N/D"}`,
    `Azotea: ${lead.roof || "N/D"}`,
    `Superficie: ${lead.size || "N/D"}`,
    `Goteras: ${lead.active || "N/D"}`,
    `Fuera de alcance: ${lead.outOfScope ? "sí" : "no"}`,
    `Página: ${lead.page || "N/D"}`,
    `Campaña: ${utm}`,
    "",
    "El contacto continúa por WhatsApp; su número llega con el mensaje.",
  ].join("\n");
}
