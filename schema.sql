-- schema.sql — esquema de la base D1 de altas de Opicus.
--
-- Aplicar con:
--   npx wrangler d1 execute DB --file=./schema.sql            (entorno local)
--   npx wrangler d1 execute DB --remote --file=./schema.sql   (D1 en producción)
--
-- La tabla `altas` es el "bucket" del contrato compartido. Una fila por alta;
-- el ciclo de vida del estado es:
--   pendiente_confirmacion --(/api/confirmar)--> confirmada --(/api/altas-ack)--> consumida

CREATE TABLE IF NOT EXISTS altas (
  id                  TEXT PRIMARY KEY,   -- uuid v4 generado en /api/subscribe
  email               TEXT NOT NULL,      -- minúsculas, validado
  nombre              TEXT,
  rol                 TEXT,
  plan                TEXT NOT NULL,      -- 'beta' | 'pro'
  estado              TEXT NOT NULL,      -- 'pendiente_confirmacion' | 'confirmada' | 'consumida'
  token_confirmacion  TEXT,               -- token aleatorio del enlace de doble opt-in
  origen              TEXT NOT NULL,      -- 'web' | 'stripe'
  creada_ts           INTEGER,
  confirmada_ts       INTEGER,
  consumida_ts        INTEGER,
  politica_version    TEXT,               -- versión de la política de privacidad aceptada en el alta
  envios_24h          INTEGER,            -- nº de correos de confirmación enviados en la ventana actual
  envios_24h_ts       INTEGER             -- inicio (ms epoch) de la ventana de 24 h de envíos
);

-- MIGRACIÓN (2026-07-07) — para bases creadas ANTES de esta fecha: el
-- CREATE TABLE IF NOT EXISTS de arriba NO añade columnas a una tabla que ya
-- existe. Ejecutar una vez sobre la D1 de producción:
--   ✅ APLICADA en producción (opicus-altas --remote) el 2026-07-08. Antes de
--      esa fecha faltaban estas 3 columnas y /api/subscribe caía siempre a
--      email_fallback (excepción "no such column"); ya resuelto. No re-ejecutar
--      (un ALTER sobre columna existente da "duplicate column name").
--   npx wrangler d1 execute opicus-altas --remote --command "ALTER TABLE altas ADD COLUMN politica_version TEXT"
--   npx wrangler d1 execute opicus-altas --remote --command "ALTER TABLE altas ADD COLUMN envios_24h INTEGER"
--   npx wrangler d1 execute opicus-altas --remote --command "ALTER TABLE altas ADD COLUMN envios_24h_ts INTEGER"
-- (repetir sin --remote para la copia local si se usa `wrangler pages dev`).
--
-- politica_version: prueba de qué versión de /legal/privacidad.html aceptó el
--   usuario al enviar el alta (consentimiento RGPD).
-- envios_24h / envios_24h_ts: cap persistente anti mail-bombing de
--   /api/subscribe — máximo 3 correos de confirmación por email cada 24 h
--   (ventana que arranca en envios_24h_ts; se suma por email entre filas).
--
-- RETENCIÓN (2026-07-07): purga oportunista al ejecutarse /api/altas-pendientes
-- o /api/altas-ack (corren cada 20 min autenticadas): se borran las altas
-- 'consumida' con más de 90 días y las 'pendiente_confirmacion' con más de
-- 30 días; además /api/confirmar anula token_confirmacion al confirmar.

-- /api/altas-pendientes filtra por estado='confirmada'; el agente sondea seguido.
CREATE INDEX IF NOT EXISTS idx_altas_estado ON altas (estado);

-- /api/confirmar resuelve el alta a partir del token del enlace.
CREATE INDEX IF NOT EXISTS idx_altas_token ON altas (token_confirmacion);

-- /api/subscribe busca altas vivas del mismo email para reciclarlas (anti-duplicado).
CREATE INDEX IF NOT EXISTS idx_altas_email ON altas (email);
