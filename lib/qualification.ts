// Filtro de la revisión sin costo de Imperpre. Lo usan el formulario y el servidor para que no puedan divergir.
// Mercado: inmuebles no residenciales, con losa de concreto, de 100 m² o más.
//   descartada:    residencial u otro inmueble, menos de 100 m², sin losa o respuesta ausente/desconocida al catálogo.
//   por_confirmar: no sabe la superficie o la losa. Se recibe, pero no cuenta como conversión hasta confirmarlo.
//   calificada:    cumple todo. Es la única que envía el evento Lead (Pixel y CAPI).
export const RESIDENTIAL_TYPE = "Casa o vivienda";
export const BUSINESS_TYPES = ["Empresa o industria", "Escuela", "Plaza o local", "Oficinas", "Bodega o nave"] as const;
export const PROPERTY_TYPES = [...BUSINESS_TYPES, RESIDENTIAL_TYPE] as const;

export const ROOF_YES = "Sí";
export const ROOF_NO = "No";
export const UNKNOWN = "No lo sé";
export const ROOFS = [ROOF_YES, ROOF_NO, UNKNOWN] as const;

export const SMALL_SIZE = "Menos de 100 m²";
export const QUALIFYING_SIZES = ["100 a 300 m²", "300 a 1,000 m²", "Más de 1,000 m²"] as const;
export const SIZES = [SMALL_SIZE, ...QUALIFYING_SIZES, UNKNOWN] as const;

export type Qualification = "calificada" | "por_confirmar" | "descartada";
export type QualificationInput = { propertyType?: string; roof?: string; size?: string };

const includes = (list: readonly string[], value: string | undefined) => Boolean(value) && list.includes(value!);

// Una sola respuesta excluyente basta para descartar, aunque falten las demás.
export function isRejected({ propertyType, roof, size }: QualificationInput): boolean {
  return (
    (Boolean(propertyType) && !includes(BUSINESS_TYPES, propertyType)) ||
    roof === ROOF_NO ||
    (Boolean(size) && size !== UNKNOWN && !includes(QUALIFYING_SIZES, size))
  );
}

export function qualify(input: QualificationInput): Qualification {
  if (isRejected(input) || !input.propertyType || !input.size) return "descartada";
  // Sin respuesta de losa: versiones de la página anteriores a este filtro. No se pierden, pero no cuentan.
  return input.size === UNKNOWN || input.roof !== ROOF_YES ? "por_confirmar" : "calificada";
}
