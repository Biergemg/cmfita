import { trackEvent } from "@/lib/analytics";

// Embudo del formulario en Google Analytics. Nunca lleva lo que la persona escribió.
export type FunnelStep = "form_view" | "form_start" | "form_submit" | "form_disqualified" | "form_invalid" | "lead_saved" | "lead_save_failed";

export function trackFunnel(step: FunnelStep, detail?: string): void {
  trackEvent(step, detail ? { detail } : {});
}
