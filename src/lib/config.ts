/**
 * Configuración central del producto. Un único sitio para los datos
 * "de verdad" del agente de Seguridad Estructural SL, para no dispersar
 * direcciones de correo ni textos por los componentes.
 */

// Dirección pública del agente (FASE 5). Las consultas técnicas llegan aquí;
// Cloudflare Email Routing las reenvía al buzón Gmail que sondea el polling,
// que las identifica, redacta y deja borrador (saliente desde esta misma
// dirección vía alias 'Enviar como').
export const INBOX_AGENTE = 'consultas@opicus.es';

// Contacto humano de soporte al cliente (no automatizado). De momento la
// dirección operativa de la empresa; cambiará a info@opicus.es cuando exista
// la cuenta de soporte compartida (aplazada). Distinto de consultas@ (el agente).
export const CONTACTO_EMPRESA = 'info@seguridadestructural.com';

export const MARCA = 'Opicus';
export const EMPRESA = 'Seguridad Estructural SL';

// Aviso legal sobre el alcance de las respuestas. Fuente única de verdad: se
// usa en la web (Hero + footer) y debe coincidir con el pie de los correos y
// PDF de respuesta técnica del agente. Texto fijado por el Chairman (24-jun).
export const DISCLAIMER =
  'Respuesta asistida por un técnico. En ningún caso tiene validez como ' +
  'certificado o informe oficial. En caso de requerir documentación ' +
  'certificada contactar con info@seguridadestructural.com.';

// Base del backend de suscripción. En local/desarrollo y en el túnel se
// sirve desde el mismo origen (''). En un host estático (GitHub Pages)
// se puede apuntar a un backend externo vía VITE_API_BASE.
export const API_BASE: string =
  (import.meta as any).env?.VITE_API_BASE?.replace(/\/$/, '') ?? '';

// Destino del CTA de la sección de suscripción (Fase D).
// PLACEHOLDER: hoy apunta a "#" (sin pasarela). Cuando exista el
// Stripe Payment Link, sustituir por su URL. Override por entorno vía
// VITE_SUBSCRIBE_URL para no tocar código al activar el pago.
export const SUBSCRIBE_URL: string =
  (import.meta as any).env?.VITE_SUBSCRIBE_URL ?? '#';

// Normativa que cubre la base documental (real: CTE, Código Estructural,
// EHE-08, EAE, Eurocódigos).
export const NORMATIVA = [
  'CTE DB-SE-A',
  'CTE DB-SE-AE',
  'CTE DB-SE-C',
  'Código Estructural',
  'EHE-08',
  'EAE',
  'Eurocódigo 2',
  'Eurocódigo 3',
];
