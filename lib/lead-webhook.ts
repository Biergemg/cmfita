// Envía cada solicitud de los formularios (FITA e Imperpre) al receptor de Google Apps Script de la cuenta de CM FITA.
// El receptor guarda una fila en la hoja "Solicitudes de sitios web (FITA e Imperpre)" y manda un aviso al Gmail
// de esa cuenta. No necesita correo con dominio ni registros DNS. La dirección (con su clave) va en LEAD_WEBHOOK_URL.

import { isPreview } from "@/lib/environment";

export type WebhookLead = {
  site: "FITA" | "Imperpre" | "PRUEBA Imperpre";
  subject: string;
  text: string;
  replyTo?: string;
  fields: Record<string, string>;
};

// Las vistas previas nunca escriben en la hoja real: usan LEAD_WEBHOOK_TEST_URL y, si no existe, solo simulan.
function webhookUrl(): string | undefined {
  return isPreview() ? process.env.LEAD_WEBHOOK_TEST_URL : process.env.LEAD_WEBHOOK_URL;
}

export function hasLeadWebhook(): boolean {
  return isPreview() || Boolean(process.env.LEAD_WEBHOOK_URL);
}

// Resuelve solo si el receptor confirmó que la solicitud está guardada. Lanza un error en cualquier otro caso.
export async function sendLeadWebhook(payload: WebhookLead): Promise<{ duplicate: boolean }> {
  const url = webhookUrl();
  if (!url) {
    if (isPreview()) {
      console.info("Vista previa: solicitud de prueba simulada, no se guardó en la hoja.");
      return { duplicate: false };
    }
    throw new Error("webhook sin configurar");
  }
  // Apps Script responde con una redirección; fetch la sigue y devuelve el JSON del receptor.
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`webhook ${response.status}`);
  const json = (await response.json().catch(() => null)) as { ok?: boolean; duplicate?: boolean; error?: string } | null;
  if (!json?.ok) throw new Error(`webhook rechazó la solicitud: ${json?.error ?? "sin respuesta"}`);
  return { duplicate: Boolean(json.duplicate) };
}
