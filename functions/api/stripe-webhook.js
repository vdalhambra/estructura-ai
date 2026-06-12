/**
 * /api/stripe-webhook — STUB documentado. NO ACTIVO todavía (Fase E).
 *
 * Cuando se active la pasarela de pago, este endpoint recibirá los eventos
 * de Stripe (firmados con STRIPE_WEBHOOK_SECRET). El contrato previsto:
 *
 *   1. Verificar la firma `Stripe-Signature` contra STRIPE_WEBHOOK_SECRET
 *      usando HMAC-SHA256 (Web Crypto: crypto.subtle.importKey/sign) sobre
 *      el cuerpo crudo. Rechazar (400) si no valida.
 *   2. Solo actuar sobre el evento de pago completado
 *      (p.ej. `checkout.session.completed` / `invoice.paid`).
 *   3. Extraer el email del cliente del objeto del evento.
 *   4. INSERT en D1 tabla `altas` un alta de pago:
 *         plan   = 'pro'
 *         origen = 'stripe'
 *         estado = 'confirmada'      // sin doble opt-in: el pago ya prueba intención
 *         confirmada_ts = Date.now()
 *         id     = crypto.randomUUID()
 *         token_confirmacion = NULL  // no se necesita enlace de confirmación
 *      Idempotente por el id de evento de Stripe (evitar doble alta en reintentos).
 *   5. -> 200 {received:true}. El agente la recogerá vía /api/altas-pendientes.
 *
 * Variables de entorno previstas (Fase E): STRIPE_WEBHOOK_SECRET, STRIPE_SECRET_KEY.
 *
 * Mientras tanto, responde 501 (Not Implemented) para dejar claro que el
 * canal existe pero no está activo. NO toca la base de datos.
 */

import { json } from '../_shared.js';

export async function onRequestPost() {
  // Stub: aún no procesamos pagos. Ver el contrato comentado arriba (Fase E).
  return json(
    { ok: false, status: 'no_activo', message: 'Webhook de Stripe no activo todavía (Fase E).' },
    { status: 501 },
  );
}
