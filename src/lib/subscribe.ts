import { API_BASE, INBOX_AGENTE, CONTACTO_EMPRESA } from './config';

export interface SubscribePayload {
  email: string;
  nombre?: string;
  rol?: string;
  plan?: 'beta' | 'pro';
  /** Versión de la política de privacidad aceptada en el formulario (config.POLITICA_VERSION). */
  politica_version?: string;
}

export type SubscribeStatus =
  | 'pendiente_confirmacion'
  | 'created'
  | 'received'
  | 'exists'
  | 'email_fallback'
  | 'rate_limited'
  | 'invalid';

export interface SubscribeResult {
  ok: boolean;
  status: SubscribeStatus;
  message: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailValido(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

/**
 * Construye un mailto de "alta por correo": la red de seguridad para cuando el
 * alta automática por API falla (backend caído, host estático sin API…).
 *
 * Va a `info@opicus.es` (soporte HUMANO del equipo de Seguridad Estructural),
 * NO a consultas@. El agente automático ya no procesa altas por correo: el
 * canal `[ALTA WEB]` está desactivado por seguridad (el asunto de un correo se
 * puede falsificar), así que un correo a consultas@ acabaría en la
 * auto-respuesta de "no cliente" — un callejón sin salida. Enviándolo a info@,
 * un humano recibe la solicitud (bandeja SOPORTE) y da de alta a la persona.
 */
export function mailtoAlta(p: SubscribePayload): string {
  const asunto = `Solicitud de alta en Opicus — ${p.email}`;
  const cuerpo = [
    'Hola, quiero solicitar acceso al servicio de consultoría estructural por correo.',
    '',
    `Email: ${p.email}`,
    p.nombre ? `Nombre / empresa: ${p.nombre}` : '',
    p.rol ? `Perfil: ${p.rol}` : '',
    `Plan de interés: ${p.plan === 'pro' ? 'Profesional' : 'Beta'}`,
    '',
    'Gracias.',
  ].filter(Boolean).join('\n');
  return `mailto:${CONTACTO_EMPRESA}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}

const CONSULTA_ASUNTO = 'Consulta técnica estructural';

function consultaCuerpo(email?: string): string {
  return [
    'Hola, tengo una consulta técnica:',
    '',
    '(Describe aquí tu caso: material, geometría, esfuerzos, normativa de referencia...)',
    '',
    email ? `— Enviado desde ${email}` : '',
  ].filter(Boolean).join('\n');
}

export function mailtoConsulta(email?: string): string {
  return `mailto:${INBOX_AGENTE}?subject=${encodeURIComponent(CONSULTA_ASUNTO)}&body=${encodeURIComponent(consultaCuerpo(email))}`;
}

/**
 * Enlace de "redactar" directo a Gmail web. La mayoría de usuarios de la beta
 * leen su correo en Gmail; un mailto: abre el cliente de correo PREDETERMINADO
 * del SO (con frecuencia uno que el usuario no usa ni tiene configurado), de
 * ahí el "me abre un correo que no es el mío". Este enlace abre la ventana de
 * redacción de Gmail ya con destinatario, asunto y cuerpo prerrellenados.
 */
export function gmailComposeConsulta(email?: string): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: INBOX_AGENTE,
    su: CONSULTA_ASUNTO,
    body: consultaCuerpo(email),
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

/**
 * Enlace de "redactar" a Outlook/Hotmail web (el otro gran webmail). Cubre a
 * quien no usa Gmail ni un cliente de escritorio. Para cualquier otro proveedor
 * queda el camino universal: copiar la dirección y escribir desde su bandeja.
 */
export function outlookComposeConsulta(email?: string): string {
  const params = new URLSearchParams({
    to: INBOX_AGENTE,
    subject: CONSULTA_ASUNTO,
    body: consultaCuerpo(email),
  });
  return `https://outlook.live.com/mail/0/deeplink/compose?${params.toString()}`;
}

/**
 * Registra la suscripción en el backend real (que llama a
 * clientes.crear_cliente). Si el backend no responde, devuelve
 * 'email_fallback' para que la UI ofrezca el alta por correo.
 */
export async function suscribir(p: SubscribePayload): Promise<SubscribeResult> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    const res = await fetch(`${API_BASE}/api/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    const data = await res.json().catch(() => null);
    if (res.status === 429) {
      return { ok: false, status: 'rate_limited', message: (data && data.message) || 'Demasiadas solicitudes; inténtalo en unos minutos.' };
    }
    if (res.status === 400) {
      return { ok: false, status: 'invalid', message: (data && data.message) || 'Correo no válido.' };
    }
    if (data && typeof data.ok === 'boolean') {
      const status: SubscribeStatus =
        (data.status as SubscribeStatus) ?? (data.ok ? 'received' : 'email_fallback');
      // Doble opt-in: el backend ha creado el alta como pendiente y ha
      // enviado el correo de confirmación. Si no manda mensaje propio,
      // usamos esta copia para que el usuario sepa que debe revisar su bandeja.
      const message =
        data.message ??
        (status === 'pendiente_confirmacion'
          ? 'Te hemos enviado un correo de confirmación; revisa tu bandeja para activar la beta.'
          : '');
      return { ok: data.ok, status, message };
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { ok: true, status: 'received', message: '' };
  } catch {
    return {
      ok: false,
      status: 'email_fallback',
      message: 'No hemos podido registrarte automáticamente; confírmanos tu alta por correo.',
    };
  }
}
