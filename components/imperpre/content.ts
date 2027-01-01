import { PROPERTY_TYPES, ROOFS, SIZES } from "@/lib/qualification";
import { contactEmail, contactPhone } from "@/lib/site";

// Texto de la landing de Imperpre para empresas e instituciones (B2B). Alcance: solo losa de concreto y solo membrana
// prefabricada termofusionada. Mercado exclusivo: empresas, escuelas, plazas, oficinas, bodegas y naves de 100 m² o más. Sin lámina en esta página. La página vende solo la revisión técnica (el diagnóstico).
// Recorrido: reconocer la situación, entender por qué el agua no gotea donde entra, la oferta, obras, solicitar la revisión;
// después, cómo se corrige y preguntas frecuentes (niveles de membrana y garantía van ahí).
// No se publican marcas, clientes ni metros ejecutados.

export const CTA = "Pedir mi revisión sin costo";
export const CTA_SHORT = "Pedir revisión";

export const nav = [
  { href: "#revision", label: "La revisión" },
  { href: "#obras", label: "Obras" },
  { href: "#metodo", label: "Cómo se corrige" },
  { href: "#preguntas", label: "Preguntas" },
];

export const hero = {
  kicker: "Para escuelas, plazas, oficinas, bodegas y naves en Tampico, Ciudad Madero y Altamira",
  title: "Impermeabilización con membrana prefabricada: primero encontramos por dónde entra el agua.",
  body: "Nuestra especialidad es la membrana prefabricada termofusionada para losas de concreto. Para empresas e instituciones con losa de 100 m² o más, revisamos sin costo y te entregamos una Ficha de Hallazgos con fotos por zona: por dónde entra el agua, qué requiere atención y qué conviene hacer.",
  primary: CTA,
  secondary: "Ver qué incluye",
  note: "La ficha se queda contigo, contrates o no.",
  hint: "Especialistas en membrana prefabricada",
  before: "Losa en preparación · obra de Imperpre",
  after: "Membrana prefabricada instalada · obra de Imperpre",
};

export const recognition = {
  title: "Cuando llueve, la operación se acomoda a la gotera",
  intro: "En naves, oficinas y edificios, la temporada de lluvias se reconoce así:",
  items: [
    "Cubetas y plásticos en el mismo punto, cada temporada.",
    "Mercancía, archivo o equipo movido «mientras tanto».",
    "Áreas que no se usan los días de lluvia y pisos mojados donde camina el personal.",
    "Plafones manchados o caídos en oficinas y pasillos.",
    "La misma reparación, pagada otra vez al año siguiente.",
  ],
  closing: "No es descuido. La gotera se atiende donde aparece, y no siempre aparece donde entra el agua.",
};

export const discovery = {
  title: "El agua no gotea donde entra",
  paragraphs: [
    "Sobre una losa, el agua viaja. Entra por una grieta, por una unión junto al pretil o por una zona donde se encharca. Luego avanza entre capas viejas de impermeabilizante y gotea lejos de donde entró. Por eso un parche encima de la mancha aguanta una temporada y falla la siguiente: tapó el lugar equivocado.",
    "Un precio por metro cuadrado responde a «¿cuánto cuesta cubrir?», no a «¿por qué entra el agua?». Antes de aprobar el gasto, conviene saber qué está fallando y dónde.",
  ],
  listTitle: "Dónde suele empezar una filtración",
  list: [
    "Grietas y juntas de la losa",
    "Uniones con pretiles y chaflanes",
    "Zonas donde el agua se encharca",
    "Bajantes tapadas o insuficientes",
    "Impermeabilizante viejo despegado",
    "Bases de equipos, domos y tuberías",
  ],
  photo: "/imperpre/obra-proceso-equipo.jpg",
  photoAlt: "Personal de Imperpre preparando una losa de concreto deteriorada antes de impermeabilizar",
  caption: "Losa deteriorada en preparación · obra de Imperpre",
};

// La oferta vende solo la revisión.
export const offer = {
  title: "Revisión técnica de azotea, sin costo",
  lead: "Personal técnico de nuestro equipo, no un vendedor, recorre la azotea y, cuando hace falta, las áreas donde aparece el agua. La visita dura de 40 minutos a una hora. En menos de 48 horas recibes la Ficha de Hallazgos de tu azotea.",
  card: {
    title: "Ficha de Hallazgos de la Azotea",
    sub: "Documento digital con fotografías y referencias por zona",
    rows: [
      { n: "1", title: "Lo que se observó", body: "Con fotografía y ubicación en la azotea." },
      { n: "2", title: "Lo que requiere atención", body: "Y lo que puede programarse." },
      { n: "3", title: "Lo que necesita otro especialista", body: "Estructura o electricidad, anotado aparte." },
      { n: "4", title: "Trabajos a considerar", body: "Explicados sin tecnicismos." },
    ],
    foot: "Es una revisión visual de las zonas accesibles. No es un dictamen estructural.",
  },
  value: "Puedes usar la ficha para comparar cualquier propuesta, la nuestra o la de otra empresa.",
  next: "Si decides corregir, recibes una propuesta escrita con alcance, etapas y presupuesto, y nada se hace sin tu autorización. El trabajo lleva factura y 3 años de garantía por escrito en mano de obra, con una visita gratis de mantenimiento preventivo el primer año. Los términos completos van en cada presupuesto personalizado.",
  season: "Una azotea mojada no se impermeabiliza bien, por eso conviene revisarla en meses secos, antes de la temporada de lluvias.",
  cta: CTA,
  eligibility:
    "Para escuelas, plazas comerciales, empresas, oficinas, bodegas y naves en Tampico, Ciudad Madero y Altamira. La revisión sin costo es solo para azoteas de losa de concreto de 100 m² o más; no aplica a casas ni vivienda.",
};

export const method = {
  title: "Si decides corregir, la membrana es la última capa",
  intro: "El trabajo sigue el orden que marcan los hallazgos de tu azotea.",
  steps: [
    {
      n: "1",
      title: "Corrección",
      body: "Grietas, juntas, chaflanes, remates y material deteriorado.",
      img: "/imperpre/obra-proceso-equipo.jpg",
      alt: "Personal de Imperpre resanando una losa de concreto antes de impermeabilizar",
    },
    {
      n: "2",
      title: "Manejo del agua",
      body: "Pendientes y bajantes para que el agua salga de la losa.",
      img: "/imperpre/obra-resultado-panoramica-hero.jpg",
      alt: "Azotea con membrana prefabricada instalada y coladera pluvial",
    },
    {
      n: "3",
      title: "Cobertura",
      body: "Membrana prefabricada termofusionada sobre la superficie ya preparada.",
      img: "/imperpre/obra-instalacion-altura.jpg",
      alt: "Técnico de Imperpre termofusionando membrana prefabricada sobre un pretil",
    },
  ],
  afterTitle: "Al terminar",
  after: [
    { title: "Entrega documentada", body: "Relación de zonas intervenidas, con fotos y recomendaciones de mantenimiento." },
  ],
  closing: "",
};

// Prueba: fotos originales de varios proyectos. Sin nombres de clientes, por decisión de FITA.
export const works = {
  title: "Obras de Imperpre",
  intro: "Fotos originales de varios proyectos: antes, durante y terminado.",
  photos: [
    { src: "/imperpre/obra-resultado-atardecer.jpg", alt: "Azotea con membrana prefabricada instalada hasta los pretiles", tag: "Terminado: membrana hasta los pretiles" },
    { src: "/imperpre/obra-antes-azotea-desgastada.jpg", alt: "Azotea con el impermeabilizante anterior desgastado y con parches", tag: "Antes: impermeabilizante viejo desgastado y con parches" },
    { src: "/imperpre/obra-progreso-skyline.jpg", alt: "Membrana prefabricada en instalación con rollos y tanque de gas sobre la azotea", tag: "En instalación: piso y pretiles" },
    { src: "/imperpre/obra-terminado-granulado.jpg", alt: "Personal de Imperpre termofusionando membrana prefabricada con acabado granulado sobre la azotea", tag: "En instalación: membrana con acabado granulado" },
    { src: "/imperpre/obra-instalacion-altura.jpg", alt: "Instalación de membrana prefabricada en pretil a altura", tag: "Remates: la membrana sube por el pretil, donde suelen empezar las filtraciones" },
    { src: "/imperpre/obra-antes-paneles-solares.jpg", alt: "Losa deteriorada debajo de una estructura de paneles solares antes del trabajo", tag: "Antes: losa deteriorada bajo los paneles solares" },
    { src: "/imperpre/obra-terminado-paneles-solares.jpg", alt: "Membrana prefabricada instalada debajo de una estructura de paneles solares", tag: "Terminado: membrana bajo los paneles, alrededor de los soportes" },
    { src: "/imperpre/obra-resultado-panoramica-hero.jpg", alt: "Azotea con membrana prefabricada instalada y coladera libre", tag: "Coladera libre para que el agua salga" },
  ],
  operatedBy: {
    title: "Quién responde por el servicio",
    body: "Imperpre es el servicio de impermeabilización de Construcción y Mantenimientos FITA, S.A. de C.V. Propuestas, contratos y facturas se emiten a su nombre.",
    rows: [
      ["Razón social", "Construcción y Mantenimientos FITA, S.A. de C.V."],
      ["RFC", "CMF140509C49"],
      ["Domicilio", "Paseo de los Mexicas 126-D, col. 16 de Septiembre, Ciudad Madero, Tamps."],
      ["Teléfono", contactPhone],
      ["Correo", contactEmail],
    ] as const,
  },
};

export const faqTitle = "Antes de solicitar la revisión";

// Solicitud en dos pasos. Primero el filtro (inmueble, losa y superficie, ver lib/qualification); solo si pasa aparecen
// los datos de contacto: persona y WhatsApp obligatorios; situación, empresa y correo opcionales.
export const valuation = {
  title: "Solicita la revisión técnica de tu azotea",
  intro: "Solo para empresas e instituciones con losa de concreto de 100 m² o más. Responde tres preguntas antes de dejar tus datos.",
  roofLegend: "¿La azotea es de losa de concreto?",
  roofs: ROOFS,
  pendingNote: "Puedes enviar tus datos. Antes de agendar confirmamos la superficie y el tipo de losa.",
  stepNote: "Responde inmueble, losa y superficie para continuar.",
  rejectedTitle: "La revisión sin costo no aplica a este inmueble",
  rejected: "Es solo para empresas, escuelas, plazas comerciales, oficinas, bodegas y naves con losa de concreto de 100 m² o más. No atendemos casas ni vivienda en este programa.",
  typeLegend: "¿Qué inmueble es?",
  types: PROPERTY_TYPES,
  situationLegend: "¿Qué está pasando? (opcional)",
  situations: ["Hay filtraciones", "Ya se reparó y volvió", "Quiero prevenir o presupuestar"],
  sizeLegend: "Superficie aproximada de la azotea",
  sizes: SIZES,
  companyLabel: "Empresa o institución (si aplica)",
  companyPlaceholder: "Nombre de la empresa o escuela",
  whoLabel: "Nombre de la persona responsable",
  whoPlaceholder: "A quién nos dirigimos",
  phoneLabel: "Número de WhatsApp",
  phonePlaceholder: "10 dígitos",
  emailLabel: "Correo (opcional)",
  emailPlaceholder: "nombre@correo.com",
  missing: "Para enviar la solicitud falta:",
  incentiveTitle: "Lo que recibes",
  incentive: "Después de la visita, la Ficha de Hallazgos de tu azotea. Se queda contigo, contrates o no.",
  cta: CTA,
  fine: "Sin costo y sin compromiso. Sujeta a cobertura y agenda.",
  sending: "Enviando…",
  errors: {
    offline: "No hay conexión. Tus datos siguen en el formulario: revisa tu internet y vuelve a intentar.",
    rejected: "No pudimos aceptar la solicitud. Revisa los datos o escríbenos por WhatsApp.",
    too_many: "Hubo demasiados intentos. Espera unos minutos o escríbenos por WhatsApp.",
    failed: "No pudimos guardar tu solicitud. Vuelve a intentar o envíanos tus datos por WhatsApp.",
  },
  retry: "Volver a intentar",
  fallback: "Enviar mis datos por WhatsApp",
};

export type ValuationInput = {
  propertyType?: string;
  roof?: string;
  active?: string;
  size?: string;
  company: string;
  who: string;
  phone?: string;
  email?: string;
};

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

// Datos necesarios para agendar la visita.
export function missingAnswers(input: ValuationInput): Array<{ id: string; label: string }> {
  const out: Array<{ id: string; label: string }> = [];
  if (!input.propertyType) out.push({ id: "imp-t-0", label: "tipo de inmueble" });
  if (!input.roof) out.push({ id: "imp-r-0", label: "tipo de losa" });
  if (!input.size) out.push({ id: "imp-z-0", label: "superficie aproximada" });
  if (!input.who.trim()) out.push({ id: "imp-who", label: "nombre de la persona responsable" });
  if ((input.phone ?? "").replace(/\D/g, "").length < 10) out.push({ id: "imp-phone", label: "número de WhatsApp (10 dígitos)" });
  const email = (input.email ?? "").trim();
  if (email && !isEmail(email)) out.push({ id: "imp-email", label: "correo válido" });
  return out;
}

export const footerWhatsappMessage = "Hola, Imperpre. Ya llené mi formulario de revisión.";

export const isFolio = (value: string | undefined | null): value is string => /^IMP-[0-9A-F]{8}$/.test(value ?? "");

export const whatsappMessage = (folio?: string | null) =>
  isFolio(folio) ? `${footerWhatsappMessage} Folio ${folio}.` : footerWhatsappMessage;

// Recuperación cuando el formulario no pudo guardarse: la persona manda sus datos ella misma.
export const fallbackWhatsappMessage = (input: ValuationInput) =>
  [
    "Hola, Imperpre. El formulario no se pudo enviar. Quiero una revisión.",
    `Nombre: ${input.who}`,
    ...(input.company ? [`Empresa: ${input.company}`] : []),
    `Inmueble: ${input.propertyType ?? "N/D"}`,
    `Losa de concreto: ${input.roof ?? "N/D"}`,
    `Superficie: ${input.size ?? "N/D"}`,
    ...(input.active ? [`Situación: ${input.active}`] : []),
    `WhatsApp: ${input.phone ?? "N/D"}`,
  ].join("\n");

