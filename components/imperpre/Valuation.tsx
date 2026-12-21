"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { footerWhatsappMessage, missingAnswers, valuation } from "@/components/imperpre/content";
import styles from "@/components/imperpre/imperpre.module.css";
import { newEventId, trackLead } from "@/lib/analytics";
import { currentFbclid, writeFbcCookie } from "@/lib/meta-click";
import { contactEmail, contactPhone, getWhatsappUrl } from "@/lib/site";

// Solicitud de revisión en 5 datos: superficie, razón social, persona responsable, WhatsApp y correo.
// Al enviar se registra la solicitud, se abre el WhatsApp del negocio en otra pestaña con un mensaje corto y esta pestaña
// pasa a la página de gracias; el equipo confirma la visita por WhatsApp o llamada.
// Si falta un dato, se indica cuál y no se envía. Antes del formulario no hay WhatsApp.
export function Valuation() {
  const [size, setSize] = useState<string>();
  const [company, setCompany] = useState("");
  const [who, setWho] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const errRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const input = { size, company: company.trim(), who: who.trim(), phone: phone.trim(), email: email.trim() };
  const missing = missingAnswers(input);
  const isMissing = (id: string) => (tried && missing.some((m) => m.id === id) ? true : undefined);

  const onSend = () => {
    if (sending) return;
    if (missing.length) {
      setTried(true);
      requestAnimationFrame(() => errRef.current?.focus());
      return;
    }
    setSending(true);
    // keepalive completa el registro aunque la página cambie a la de gracias.
    const utm: Record<string, string> = {};
    new URLSearchParams(window.location.search).forEach((v, k) => {
      if (k.startsWith("utm_") || k === "fbclid") utm[k] = v.slice(0, 200);
    });
    // Si la persona llegó por un anuncio y luego navegó, el clic sigue en memoria aunque ya no esté en la URL.
    const fbclid = utm.fbclid ?? currentFbclid();
    if (fbclid) utm.fbclid = fbclid;
    writeFbcCookie();
    // El mismo id va al Pixel y a la API de conversiones para que Meta cuente un solo Lead.
    const eventId = newEventId();
    fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, page: window.location.pathname, utm, eventId, consent: true }),
      keepalive: true,
    }).catch(() => undefined);
    trackLead("valoracion", eventId);
    // Dentro del mismo clic, para que el navegador no lo bloquee como ventana emergente. En el celular abre la app.
    window.open(getWhatsappUrl(footerWhatsappMessage), "_blank", "noopener,noreferrer");
    window.setTimeout(() => router.push("/es/gracias"), 400);
  };

  return (
    <section id="valoracion" className={`${styles.valuation} ${styles.granule}`} aria-labelledby="imp-valoracion">
      <form className={styles.label} onSubmit={(e) => e.preventDefault()} noValidate>
        <div>
          <div className={styles.lhead}>
            <Image src="/imperpre/fita-emblema-negro-sobre-blanco.png" alt="" width={96} height={96} />
            <span>
              Imperpre
              <br />
              Operado por FITA
            </span>
          </div>
          <h2 id="imp-valoracion" className={styles.h2}>
            {valuation.title}
          </h2>
          <p className={styles.lead} style={{ marginBottom: 24 }}>
            {valuation.intro}
          </p>

          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>{valuation.sizeLegend}</legend>
            <div className={styles.seg}>
              {valuation.sizes.map((o, i) => (
                <span key={o} className={styles.opt}>
                  <input type="radio" name="imp-size" id={`imp-z-${i}`} checked={size === o} onChange={() => setSize(o)} />
                  <label htmlFor={`imp-z-${i}`}>{o}</label>
                </span>
              ))}
            </div>
          </fieldset>

          <div className={styles.fields}>
            <div className={styles.field}>
              <label htmlFor="imp-company">{valuation.companyLabel}</label>
              <input
                id="imp-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                autoComplete="organization"
                placeholder={valuation.companyPlaceholder}
                required
                aria-invalid={isMissing("imp-company")}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="imp-who">{valuation.whoLabel}</label>
              <input
                id="imp-who"
                value={who}
                onChange={(e) => setWho(e.target.value)}
                autoComplete="name"
                placeholder={valuation.whoPlaceholder}
                required
                aria-invalid={isMissing("imp-who")}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="imp-phone">{valuation.phoneLabel}</label>
              <input
                id="imp-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                placeholder={valuation.phonePlaceholder}
                required
                aria-invalid={isMissing("imp-phone")}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="imp-email">{valuation.emailLabel}</label>
              <input
                id="imp-email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder={valuation.emailPlaceholder}
                required
                aria-invalid={isMissing("imp-email")}
              />
            </div>
          </div>

          <div className={styles.incentive}>
            <h3>{valuation.incentiveTitle}</h3>
            <p>{valuation.incentive}</p>
          </div>
        </div>

        <div className={styles.preview}>
          {tried && missing.length > 0 && (
            <div className={styles.formError} role="alert" tabIndex={-1} ref={errRef}>
              <p>{valuation.missing}</p>
              <ul>
                {missing.map((m) => (
                  <li key={m.id}>
                    <a href={`#${m.id}`}>{m.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button type="button" className={styles.btn} onClick={onSend} disabled={sending}>
            {valuation.cta}
          </button>
          <small className={styles.fine}>{valuation.fine}</small>
          <p className={styles.direct}>
            ¿Prefieres llamar o escribir un correo? <a href={`tel:${contactPhone.replace(/\s/g, "")}`}>{contactPhone}</a> ·{" "}
            <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
          </p>
        </div>
      </form>
    </section>
  );
}
