import { z } from "zod";

// Solicitud de revisión técnica de Imperpre. Mismos campos que el formulario de la landing (components/imperpre/Valuation).
// Los campos de inmueble, municipio, azotea y goteras ya no se preguntan; se aceptan para no perder solicitudes de versiones anteriores.
const answer = z.string().trim().max(80).optional().or(z.literal(""));

export const imperpreLeadSchema = z.object({
  company: z.string().trim().min(2).max(120),
  who: z.string().trim().min(2).max(120),
  // WhatsApp y correo son obligatorios en el formulario; opcionales aquí para no perder una solicitud de una versión anterior.
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().max(160).email().optional().or(z.literal("")),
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
    `WhatsApp: ${lead.phone || "N/D"}`,
    `Correo: ${lead.email || "N/D"}`,
    `Superficie: ${lead.size || "N/D"}`,
    ...(lead.propertyType ? [`Inmueble: ${lead.propertyType}`] : []),
    ...(lead.municipality ? [`Municipio: ${lead.municipality}`] : []),
    ...(lead.roof ? [`Azotea: ${lead.roof}`] : []),
    ...(lead.active ? [`Goteras: ${lead.active}`] : []),
    `Página: ${lead.page || "N/D"}`,
    `Campaña: ${utm}`,
    "",
    "Confirma la fecha de la visita por WhatsApp o llamada al número de arriba.",
  ].join("\n");
}
