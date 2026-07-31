/**
 * /api/subscribe — alta de suscripción con doble opt-in (Cloudflare Pages Function).
 *
 * Contrato:
 *   POST body {email, nombre?, rol?, plan?, politica_version?}
 *   1. Valida el email y aplica rate-limit best-effort por IP + cap
 *      persistente por email destino (anti mail-bombing, ver abajo).
 *   2. INSERT en D1 tabla `altas` con estado='pendiente_confirmacion', un
 *      token_confirmacion aleatorio y la politica_version aceptada.
 *   3. ENVÍA al USUARIO un correo (Gmail OAuth) con el enlace
 *      {PUBLIC_BASE_URL}/api/confirmar?token=...
 *   4. -> 200 {ok:true, status:"pendiente_confirmacion", message}
 *
 *   Si faltan credenciales Gmail -> 200 {ok:false, status:"email_fallback"}.
 *
 * Anti mail-bombing: el rate-limit en memoria es por isolate (efímero), así
 * que además se aplica un cap PERSISTENTE en D1: máximo 3 correos de
 * confirmación por email destino cada 24 h (columnas envios_24h /
 * envios_24h_ts de `altas`, sumadas por email). Alcanzado el cap se devuelve
 * el MISMO mensaje genérico de éxito sin enviar nada, para no filtrar
 * información sobre qué direcciones existen o están capadas.
 *
 * OJO: requiere la migración 2026-07-07 de schema.sql (politica_version,
 * envios_24h, envios_24h_ts) aplicada ANTES de desplegar esta versión.
 *
 * CORS permisivo (endpoint público, lo llama el navegador).
 */

import {
  EMAIL_RE,
  json,
  preflight,
  rateLimited,
  clientIp,
  uuid,
  tokenAleatorio,
  gmailConfigurado,
  enviarEmail,
  d1Disponible,
  d1Run,
  baseUrl,
  inbox,
} from '../_shared.js';

// Cap persistente de correos de confirmación por email destino.
const MAX_CONFIRMACIONES_24H = 3;
const VENTANA_ENVIOS_MS = 86_400_000; // 24 h

// Copia única del mensaje de éxito: se devuelve igual tanto si se envió el
// correo como si el email está capado (sin filtrar información).
const RESPUESTA_OK = {
  ok: true,
  status: 'pendiente_confirmacion',
  message: 'Te hemos enviado un correo para confirmar tu alta. Revisa tu bandeja (y la carpeta de spam).',
};

export async function onRequestOptions() {
  return preflight();
}

export async function onRequestPost(context) {
  const { request, env } = context;

  // Rate-limit best-effort.
  const ip = clientIp(request);
  if (rateLimited(ip)) {
    return json(
      { ok: false, status: 'rate_limited', message: 'Demasiadas solicitudes. Inténtalo más tarde.' },
      { status: 429, cors: true },
    );
  }

  // Parseo defensivo del body.
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const email = (body?.email || '').trim().toLowerCase();
  const nombre = (body?.nombre || '').slice(0, 120);
  const rol = (body?.rol || '').slice(0, 60);
  const plan = body?.plan === 'pro' ? 'pro' : 'beta';
  const politicaVersion = String(body?.politica_version || '').slice(0, 20);

  if (!EMAIL_RE.test(email)) {
    return json(
      { ok: false, status: 'invalid', message: 'Correo no válido.' },
      { status: 400, cors: true },
    );
  }

  // Sin base de datos no podemos registrar el alta.
  if (!d1Disponible(env)) {
    return json(
      { ok: false, status: 'email_fallback', message: 'Base de datos no configurada; usa el alta por correo.' },
      { status: 200, cors: true },
    );
  }

  // Sin credenciales de correo no podemos enviar el doble opt-in.
  if (!gmailConfigurado(env)) {
    return json(
      { ok: false, status: 'email_fallback', message: 'Backend de correo no configurado; usa el alta por correo.' },
      { status: 200, cors: true },
    );
  }

  const id = uuid();
  const token = tokenAleatorio();
  const ahora = Date.now();

  try {
    // Cap persistente anti mail-bombing: suma los correos de confirmación ya
    // enviados a este email dentro de su ventana de 24 h (todas las filas del
    // email, incluidas las consumidas). El rate-limit en memoria no basta:
    // cada isolate arranca de cero.
    const ventanaInicio = ahora - VENTANA_ENVIOS_MS;
    const agg = await env.DB.prepare(
      `SELECT COALESCE(SUM(envios_24h), 0) AS enviados
         FROM altas
        WHERE email = ? AND envios_24h_ts > ?`,
    )
      .bind(email, ventanaInicio)
      .first();
    if ((agg?.enviados || 0) >= MAX_CONFIRMACIONES_24H) {
      // Misma respuesta genérica de éxito: no se escribe ni se envía nada,
      // pero el llamante no puede distinguirlo (no filtramos el cap).
      return json(RESPUESTA_OK, { status: 200, cors: true });
    }

    // INSERT del alta pendiente de confirmación. Si el correo ya tiene un alta
    // sin consumir, reciclamos esa fila (refrescamos token y datos) para no
    // acumular duplicados ni filtrar a la UI si alguien reintenta.
    const existente = await env.DB.prepare(
      `SELECT id, estado, envios_24h, envios_24h_ts
         FROM altas
        WHERE email = ? AND estado != 'consumida'
        ORDER BY creada_ts DESC LIMIT 1`,
    )
      .bind(email)
      .first();

    let idEnviado = id;
    if (existente) {
      // Ventana de envíos de la fila reciclada: si sigue viva se incrementa
      // el contador; si expiró (>24 h) se abre ventana nueva con 1 envío.
      const ventanaViva = (existente.envios_24h_ts || 0) > ventanaInicio;
      const envios = ventanaViva ? (existente.envios_24h || 0) + 1 : 1;
      const enviosTs = ventanaViva ? existente.envios_24h_ts : ahora;
      idEnviado = existente.id;
      await d1Run(
        env,
        `UPDATE altas
            SET nombre = ?, rol = ?, plan = ?, estado = 'pendiente_confirmacion',
                token_confirmacion = ?, creada_ts = ?, confirmada_ts = NULL,
                politica_version = ?, envios_24h = ?, envios_24h_ts = ?
          WHERE id = ?`,
        [nombre || null, rol || null, plan, token, ahora, politicaVersion || null, envios, enviosTs, existente.id],
      );
    } else {
      await d1Run(
        env,
        `INSERT INTO altas
            (id, email, nombre, rol, plan, estado, token_confirmacion, origen, creada_ts,
             politica_version, envios_24h, envios_24h_ts)
          VALUES (?, ?, ?, ?, ?, 'pendiente_confirmacion', ?, 'web', ?, ?, 1, ?)`,
        [id, email, nombre || null, rol || null, plan, token, ahora, politicaVersion || null, ahora],
      );
    }

    // Enlace de confirmación (doble opt-in) hacia el USUARIO.
    const enlace = `${baseUrl(env)}/api/confirmar?token=${encodeURIComponent(token)}`;
    const consultas = inbox(env);
    await enviarEmail(env, {
      to: email,
      asunto: 'Confirma tu alta en Opicus',
      texto: textoConfirmacion(enlace, plan, consultas),
      htmlBody: htmlConfirmacion(enlace, plan, baseUrl(env), consultas),
    });

    return json(RESPUESTA_OK, { status: 200, cors: true });
  } catch (e) {
    // Cualquier fallo (D1 o Gmail) degrada limpiamente al alta por correo.
    console.error('[api/subscribe]', e);
    return json(
      { ok: false, status: 'email_fallback', message: 'No se pudo completar el alta automáticamente; usa el alta por correo.' },
      { status: 200, cors: true },
    );
  }
}

// ---------------------------------------------------------------------------
// Plantilla fija del correo de confirmación (español, marca Opicus).
// ---------------------------------------------------------------------------

function planNombre(plan) {
  return plan === 'pro' ? 'Profesional' : 'Beta';
}

function textoConfirmacion(enlace, plan, consultas) {
  return [
    'Hola,',
    '',
    `Gracias por solicitar tu acceso a Opicus (plan ${planNombre(plan)}).`,
    '',
    'Para confirmar tu alta, abre este enlace:',
    enlace,
    '',
    `Una vez confirmes tu correo, ya podrás enviar tu primera consulta a ${consultas}.`,
    '',
    'Si no has solicitado este alta, ignora este correo: no se activará nada.',
    '',
    '— Equipo Opicus',
    'Consultoría técnica estructural asistida por IA',
  ].join('\r\n');
}

function htmlConfirmacion(enlace, plan, base, consultas) {
  // Plantilla de marca Opicus (tablas + estilos inline para compatibilidad con
  // Gmail/Outlook/Apple Mail), a juego con las plantillas del agente
  // (respuesta_no_cliente.html / aviso_beta_caducada.html).
  // LOGO: cuando exista, sustituir el contenido del bloque "LOGO-SLOT" por una
  // etiqueta <img> al logo (width/height 40, border-radius 10px), igual que en
  // las plantillas del agente.
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="x-apple-disable-message-reformatting">
<title>Opicus</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f4f5;font-size:1px;line-height:1px;">
  Confirma tu correo para activar tu acceso a Opicus.
</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f4f5;">
  <tr>
    <td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

        <tr>
          <td style="height:4px;line-height:4px;font-size:0;background-color:#06b6d4;background-image:linear-gradient(90deg,#22d3ee 0%,#6366f1 100%);">&nbsp;</td>
        </tr>

        <tr>
          <td style="padding:28px 36px 8px 36px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <!-- LOGO-SLOT -->
                <td valign="middle" style="width:40px;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td align="center" valign="middle" style="width:40px;height:40px;border-radius:10px;background-color:#06b6d4;background-image:linear-gradient(135deg,#22d3ee 0%,#6366f1 100%);font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:bold;color:#000000;">O</td>
                    </tr>
                  </table>
                </td>
                <!-- /LOGO-SLOT -->
                <td valign="middle" style="padding-left:12px;">
                  <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:20px;font-weight:800;letter-spacing:-0.5px;color:#0a0a0a;">Opicus</div>
                  <div style="font-family:'JetBrains Mono','Courier New',monospace;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#71717a;padding-top:2px;">Consultas técnicas de estructuras</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <tr>
          <td style="padding:20px 36px 8px 36px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f2937;">
            <p style="margin:0 0 16px 0;">Hola,</p>
            <p style="margin:0 0 16px 0;">Gracias por solicitar tu acceso a <strong style="color:#0a0a0a;">Opicus</strong> (plan <strong style="color:#0a0a0a;">${planNombre(plan)}</strong>).</p>
            <p style="margin:0 0 8px 0;">Solo queda un paso: confirma que este correo es tuyo para activar el proceso de alta.</p>
          </td>
        </tr>

        <tr>
          <td style="padding:20px 36px 8px 36px;" align="center">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td align="center" style="border-radius:9999px;background-color:#06b6d4;background-image:linear-gradient(135deg,#22d3ee 0%,#06b6d4 100%);">
                  <a href="${enlace}" target="_blank" style="display:inline-block;padding:14px 32px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;color:#000000;text-decoration:none;border-radius:9999px;">Confirmar mi alta &nbsp;&rsaquo;</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <tr>
          <td style="padding:6px 36px 4px 36px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#374151;text-align:center;">
            En cuanto confirmes tu correo, ya podrás enviar tu primera consulta a
            <a href="mailto:${consultas}" style="color:#0e7490;text-decoration:underline;font-weight:600;">${consultas}</a>.
          </td>
        </tr>

        <tr>
          <td style="padding:8px 36px 8px 36px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#6b7280;">
            <p style="margin:0 0 6px 0;">Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
            <p style="margin:0 0 16px 0;word-break:break-all;"><a href="${enlace}" target="_blank" style="color:#0e7490;text-decoration:underline;">${enlace}</a></p>
            <p style="margin:0;color:#6b7280;">Si no has solicitado este alta, ignora este correo: no se activará nada.</p>
          </td>
        </tr>

        <tr><td style="padding:16px 36px 0 36px;"><div style="border-top:1px solid #e5e7eb;font-size:0;line-height:0;">&nbsp;</div></td></tr>

        <tr>
          <td style="padding:0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0a0a0a;">
              <tr>
                <td style="padding:28px 36px;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td valign="middle" style="width:32px;">
                        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                          <tr>
                            <td align="center" valign="middle" style="width:32px;height:32px;border-radius:8px;background-color:#06b6d4;background-image:linear-gradient(135deg,#22d3ee 0%,#6366f1 100%);font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#000000;">O</td>
                          </tr>
                        </table>
                      </td>
                      <td valign="middle" style="padding-left:10px;">
                        <div style="font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:16px;font-weight:800;letter-spacing:-0.3px;color:#ffffff;">Opicus</div>
                        <div style="font-family:'JetBrains Mono','Courier New',monospace;font-size:9px;letter-spacing:2px;text-transform:uppercase;color:#a1a1aa;padding-top:2px;">Seguridad Estructural SL</div>
                      </td>
                    </tr>
                  </table>
                  <div style="font-family:'JetBrains Mono','Courier New',monospace;font-size:11px;line-height:1.8;color:#71717a;padding-top:18px;">
                    <a href="${base}" target="_blank" style="color:#22d3ee;text-decoration:none;">${base}</a><br>
                    <a href="mailto:info@opicus.es" style="color:#a1a1aa;text-decoration:none;">info@opicus.es</a>
                  </div>
                  <div style="border-top:1px solid #27272a;margin-top:18px;padding-top:14px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;color:#52525b;">
                    Mensaje automático de confirmación de alta. Tus datos se tratan de forma aislada y nunca se comparten.
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}
