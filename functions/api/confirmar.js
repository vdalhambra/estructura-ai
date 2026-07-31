/**
 * /api/confirmar?token=... — segundo paso del doble opt-in (Pages Function).
 *
 * Contrato:
 *   GET ?token=...
 *   - Token válido y alta pendiente -> UPDATE estado='confirmada', confirmada_ts;
 *     ENVÍA un segundo correo (bienvenida: "estás dado de alta en la beta") y
 *     devuelve una página HTML amable ("Correo confirmado") que invita a mandar
 *     la primera consulta a consultas@opicus.es.
 *   - Token inválido / ya usado / inexistente -> HTML de error suave (no 500).
 *
 * El correo de bienvenida se manda SOLO en la transición real
 * (pendiente_confirmacion -> confirmada), es best-effort (su fallo no rompe la
 * página) y nunca se duplica si el enlace se abre dos veces.
 *
 * CORS permisivo (endpoint público; aunque se abre desde el navegador como
 * navegación normal, mantenemos CORS por coherencia con subscribe).
 */

import {
  html,
  preflight,
  d1Disponible,
  enviarEmail,
  gmailConfigurado,
  inbox,
  baseUrl,
} from '../_shared.js';

export async function onRequestOptions() {
  return preflight();
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const token = (url.searchParams.get('token') || '').trim();
  const consultas = inbox(env);

  if (!token || !d1Disponible(env)) {
    return html(paginaError(consultas), { status: 400 });
  }

  try {
    const alta = await env.DB.prepare(
      `SELECT id, estado, email, plan FROM altas WHERE token_confirmacion = ? LIMIT 1`,
    )
      .bind(token)
      .first();

    // Token desconocido.
    if (!alta) {
      return html(paginaError(consultas), { status: 404 });
    }

    // Ya confirmada o ya consumida: mensaje amable, idempotente (no reenvía
    // el correo de bienvenida).
    if (alta.estado === 'confirmada' || alta.estado === 'consumida') {
      return html(paginaYaConfirmada(consultas));
    }

    if (alta.estado !== 'pendiente_confirmacion') {
      return html(paginaError(consultas), { status: 409 });
    }

    // Se anula el token_confirmacion al confirmar: es de un solo uso y no debe
    // quedar persistido (si la base se filtrara, un token vivo permitiría
    // "confirmar" altas ajenas). Un segundo clic en el enlace ya usado cae en
    // paginaError, cuyo texto contempla el caso ("ya se usó").
    const upd = await env.DB.prepare(
      `UPDATE altas
          SET estado = 'confirmada', confirmada_ts = ?, token_confirmacion = NULL
        WHERE id = ? AND estado = 'pendiente_confirmacion'`,
    )
      .bind(Date.now(), alta.id)
      .run();

    // ¿Esta petición es la que hizo la transición? (guard de idempotencia: si
    // dos clics corren a la vez, sólo una tiene changes===1 y manda el correo.)
    const transicion = Boolean(upd.meta && upd.meta.changes === 1);

    // Segundo correo: bienvenida / alta confirmada. Best-effort: si Gmail falla
    // NO rompemos la página de confirmación (el usuario ya está confirmado).
    if (transicion && gmailConfigurado(env) && alta.email) {
      try {
        await enviarEmail(env, {
          to: alta.email,
          asunto: 'Ya estás dado de alta en la beta de Opicus',
          texto: textoBienvenida(consultas),
          htmlBody: htmlBienvenida(consultas, baseUrl(env)),
        });
      } catch (e) {
        console.error('[api/confirmar] correo de bienvenida', e);
      }
    }

    return html(paginaConfirmada(consultas));
  } catch (e) {
    console.error('[api/confirmar]', e);
    return html(paginaError(consultas), { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// Páginas HTML (español, marca Opicus). Plantillas fijas.
// ---------------------------------------------------------------------------

function envoltura(titulo, cuerpo, { acento = '#0f172a' } = {}) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${titulo} · Opicus</title>
</head>
<body style="margin:0;background:#f5f6f8;font-family:Arial,Helvetica,sans-serif;color:#1f2937;min-height:100vh;display:flex;align-items:center;justify-content:center;">
  <div style="max-width:480px;margin:24px;padding:36px 28px;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;text-align:center;">
    <div style="font-size:22px;font-weight:700;color:${acento};margin-bottom:20px;">Opicus</div>
    ${cuerpo}
    <p style="font-size:12px;color:#9ca3af;margin:28px 0 0;">
      Consultoría técnica estructural asistida por IA
    </p>
  </div>
</body>
</html>`;
}

function botonConsulta(consultas) {
  // Tres caminos para escribir la primera consulta: copiar la dirección (vale
  // para cualquier webmail/app), redactar en Gmail (la mayoría de la beta usa
  // Gmail) y abrir la app de correo del sistema (mailto:, para quien la usa).
  // Un mailto: a secas abre el cliente predeterminado del SO —a menudo uno que
  // el usuario no usa— por eso ya no es la única vía.
  const su = encodeURIComponent('Consulta técnica estructural');
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(consultas)}&su=${su}`;
  return `
    <div style="margin:0 0 16px;padding:14px 16px;border:1px solid #e5e7eb;border-radius:12px;background:#f9fafb;">
      <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Tu dirección de consultas</div>
      <div style="display:flex;align-items:center;gap:10px;justify-content:center;flex-wrap:wrap;">
        <span style="font-family:'Courier New',monospace;font-size:15px;color:#0f172a;font-weight:700;">${consultas}</span>
        <button type="button" onclick="navigator.clipboard.writeText('${consultas}').then(()=>{this.textContent='¡Copiado!';})" style="cursor:pointer;border:1px solid #d1d5db;background:#ffffff;border-radius:9999px;padding:6px 14px;font-size:12px;font-weight:600;color:#374151;">Copiar</button>
      </div>
    </div>
    <a href="${gmail}" target="_blank" rel="noopener" style="display:inline-block;margin:0 5px 8px;padding:12px 24px;border-radius:9999px;background:#06b6d4;color:#000000;font-weight:700;font-size:14px;text-decoration:none;">Escribir en Gmail &rsaquo;</a>
    <a href="mailto:${consultas}?subject=${su}" style="display:inline-block;margin:0 5px 8px;padding:12px 24px;border-radius:9999px;background:#ffffff;border:1px solid #d1d5db;color:#0f172a;font-weight:600;font-size:14px;text-decoration:none;">Abrir mi app de correo</a>
    <p style="font-size:12px;line-height:1.5;color:#9ca3af;margin:8px 0 0;">¿Usas Outlook, Apple Mail u otro correo? Copia la dirección y escríbenos desde tu bandeja habitual.</p>`;
}

function paginaConfirmada(consultas) {
  return envoltura(
    'Correo confirmado',
    `<h1 style="font-size:20px;margin:0 0 12px;color:#15803d;">¡Correo confirmado!</h1>
     <p style="font-size:15px;line-height:1.6;margin:0 0 20px;color:#374151;">
       Ya estás dado de alta en la beta de Opicus. Puedes enviar tu primera consulta a
       <a href="mailto:${consultas}" style="color:#0e7490;font-weight:600;text-decoration:underline;">${consultas}</a>.
     </p>
     ${botonConsulta(consultas)}`,
    { acento: '#15803d' },
  );
}

function paginaYaConfirmada(consultas) {
  return envoltura(
    'Alta ya confirmada',
    `<h1 style="font-size:20px;margin:0 0 12px;color:#0f172a;">Tu alta ya estaba confirmada</h1>
     <p style="font-size:15px;line-height:1.6;margin:0 0 20px;color:#374151;">
       Ya estás dado de alta en la beta de Opicus. Puedes enviar tu primera consulta a
       <a href="mailto:${consultas}" style="color:#0e7490;font-weight:600;text-decoration:underline;">${consultas}</a>.
     </p>
     ${botonConsulta(consultas)}`,
  );
}

function paginaError(consultas) {
  return envoltura(
    'Enlace no válido',
    `<h1 style="font-size:20px;margin:0 0 12px;color:#b45309;">Este enlace no es válido</h1>
     <p style="font-size:15px;line-height:1.6;margin:0;color:#374151;">
       El enlace de confirmación es incorrecto, ha caducado o ya se usó.
       Si crees que es un error, solicita el alta de nuevo o escríbenos a
       <a href="mailto:${consultas}" style="color:#0e7490;text-decoration:underline;">${consultas}</a>.
     </p>`,
    { acento: '#b45309' },
  );
}

// ---------------------------------------------------------------------------
// Correo de bienvenida (segundo correo: alta confirmada). Marca Opicus.
// ---------------------------------------------------------------------------

function textoBienvenida(consultas) {
  return [
    'Hola,',
    '',
    'Tu correo ya está confirmado: estás dado de alta en la beta de Opicus.',
    '',
    `Puedes hacer tu primera consulta enviando un correo a ${consultas}. Describe tu caso `
      + '(material, geometría, esfuerzos y normativa de referencia) y recibirás una memoria '
      + 'de cálculo con cada dato citado a su artículo de norma.',
    '',
    '— Equipo Opicus',
    'Consultoría técnica estructural asistida por IA',
  ].join('\r\n');
}

function htmlBienvenida(consultas, base) {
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
  Tu correo está confirmado: ya estás dado de alta en la beta de Opicus.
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
                <td valign="middle" style="width:40px;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td align="center" valign="middle" style="width:40px;height:40px;border-radius:10px;background-color:#06b6d4;background-image:linear-gradient(135deg,#22d3ee 0%,#6366f1 100%);font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:bold;color:#000000;">O</td>
                    </tr>
                  </table>
                </td>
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
            <p style="margin:0 0 16px 0;">Tu correo ya está confirmado: <strong style="color:#0a0a0a;">estás dado de alta en la beta de Opicus</strong>.</p>
            <p style="margin:0 0 8px 0;">Ya puedes hacer tu primera consulta. Escríbenos a <a href="mailto:${consultas}" style="color:#0e7490;font-weight:600;text-decoration:underline;">${consultas}</a> describiendo tu caso (material, geometría, esfuerzos y normativa de referencia) y recibirás una memoria de cálculo con cada dato citado a su artículo de norma.</p>
          </td>
        </tr>

        <tr>
          <td style="padding:16px 36px 4px 36px;" align="center">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td align="center" style="border-radius:9999px;background-color:#06b6d4;background-image:linear-gradient(135deg,#22d3ee 0%,#06b6d4 100%);">
                  <a href="https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(consultas)}&su=${encodeURIComponent('Consulta técnica estructural')}" target="_blank" rel="noopener" style="display:inline-block;padding:14px 28px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;color:#000000;text-decoration:none;border-radius:9999px;">Escribir en Gmail &nbsp;&rsaquo;</a>
                </td>
                <td style="width:10px;">&nbsp;</td>
                <td align="center" style="border-radius:9999px;border:1px solid #d1d5db;">
                  <a href="mailto:${consultas}?subject=${encodeURIComponent('Consulta técnica estructural')}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:15px;font-weight:600;color:#0f172a;text-decoration:none;border-radius:9999px;">Abrir mi app de correo</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:0 36px 8px 36px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#9ca3af;text-align:center;">
            ¿Usas Outlook, Apple Mail u otro correo? Escríbenos a <strong style="color:#6b7280;">${consultas}</strong> desde tu bandeja habitual.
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
                    Mensaje automático de alta. Tus datos se tratan de forma aislada y nunca se comparten.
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
