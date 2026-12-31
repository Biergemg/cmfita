import { z } from "zod";

import { cleanFbclid } from "@/lib/meta-click";

// Solicitud de revisión técnica de Imperpre. Mismos campos que el formulario de la landing (components/imperpre/Valuation).
// Los campos de inmueble, municipio, azotea y goteras ya no se preguntan; se aceptan para no perder solicitudes de versiones anteriores.
const answer = z.string().trim().max(80).optional().or(z.literal(""));

export const imperpreLeadSchema = z.object({
  // Opcional: una casa no tiene razón social.
  company: z.string().trim().max(120).optional().or(z.literal("")),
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
  utm: z
    .record(z.string(), z.string())
    .optional()
    // Un parámetro raro nunca debe rechazar la solicitud: fbclid se conserva entero o se descarta; lo demás se acota.
    .transform((utm) => {
      if (!utm) return utm;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(utm).slice(0, 12)) {
        const value = k === "fbclid" ? cleanFbclid(v) : v.slice(0, 200);
        if (value) out[k.slice(0, 40)] = value;
      }
      return out;
    }),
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
    `Empresa: ${lead.company || "N/D"}`,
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
