// Envía cada solicitud de los formularios (FITA e Imperpre) al receptor de Google Apps Script de la cuenta de CM FITA.
// El receptor guarda una fila en la hoja "Solicitudes de sitios web (FITA e Imperpre)" y manda un aviso al Gmail
// de esa cuenta. No necesita correo con dominio ni registros DNS. La dirección (con su clave) va en LEAD_WEBHOOK_URL.

export type WebhookLead = {
  site: "FITA" | "Imperpre";
  subject: string;
  text: string;
  replyTo?: string;
  fields: Record<string, string>;
};

export function hasLeadWebhook(): boolean {
  return Boolean(process.env.LEAD_WEBHOOK_URL);
}

// Devuelve true si el receptor confirmó que guardó la solicitud. Lanza un error si respondió mal.
export async function sendLeadWebhook(payload: WebhookLead): Promise<boolean> {
  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) return false;
  // Apps Script responde con una redirección; fetch la sigue y devuelve el JSON del receptor.
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "follow",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`webhook ${response.status}`);
  const json = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!json?.ok) throw new Error(`webhook rechazó la solicitud: ${json?.error ?? "sin respuesta"}`);
  return true;
}
