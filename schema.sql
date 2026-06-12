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
  consumida_ts        INTEGER
);

-- /api/altas-pendientes filtra por estado='confirmada'; el agente sondea seguido.
CREATE INDEX IF NOT EXISTS idx_altas_estado ON altas (estado);

-- /api/confirmar resuelve el alta a partir del token del enlace.
CREATE INDEX IF NOT EXISTS idx_altas_token ON altas (token_confirmacion);

-- /api/subscribe busca altas vivas del mismo email para reciclarlas (anti-duplicado).
CREATE INDEX IF NOT EXISTS idx_altas_email ON altas (email);
