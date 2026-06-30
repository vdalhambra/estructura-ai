import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Mail, ShieldCheck, Sparkles, Lock } from 'lucide-react';
import { SUBSCRIBE_URL, INBOX_AGENTE } from '../lib/config';
import { track } from '../lib/analytics';

// Argumentos de valor del plan de pago (Profesional). Texto de cara al
// usuario, alineado con PRO_FEATURES de Pricing.tsx.
const VENTAJAS = [
  {
    icon: Mail,
    title: 'Consultas ilimitadas y prioritarias',
    desc: 'Resuelve todo tu cálculo estructural por correo, sin límite de consultas y con respuesta preferente.',
  },
  {
    icon: ShieldCheck,
    title: 'Memorias completas y trazables',
    desc: 'Memorias de cálculo completas, con cada dato citado a su artículo de norma y revisadas por un técnico.',
  },
  {
    icon: Sparkles,
    title: 'Histórico y memoria por proyecto',
    desc: 'Adjunta planos y documentos (PDF, DWG/DXF) y conserva el histórico de cada proyecto de forma aislada.',
  },
];

export default function Suscripcion() {
  // PLACEHOLDER: mientras SUBSCRIBE_URL sea "#" no hay pasarela activa.
  // En ese caso el CTA cae al alta por correo (canal siempre disponible).
  const pasarelaActiva = SUBSCRIBE_URL !== '#';
  const href = pasarelaActiva
    ? SUBSCRIBE_URL
    : `mailto:${INBOX_AGENTE}?subject=${encodeURIComponent('[SUSCRIPCIÓN] Plan Profesional')}`;

  return (
    <section id="suscripcion" className="py-20 sm:py-28 scroll-mt-20 border-t border-white/5">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl mb-12"
        >
          <span className="font-mono text-[9px] text-cyan-400/80 uppercase tracking-widest font-semibold">SUSCRIPCIÓN</span>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tighter text-white mt-3">
            Sigue calculando sin pausa.
          </h2>
          <p className="font-sans text-sm text-neutral-400 leading-relaxed mt-4 max-w-lg">
            ¿Se te ha acabado la beta o necesitas más? El plan Profesional mantiene tu
            ventanilla de cálculo estructural por correo abierta, con consultas ilimitadas y
            memorias completas y trazables a norma. Sin software, sin instalar nada.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
          {VENTAJAS.map((v, i) => (
            <motion.div
              key={v.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.55, delay: i * 0.1 }}
            >
              <div className="h-full p-6 rounded-2xl bg-neutral-950/60 border border-neutral-900 hover:border-neutral-700/80 transition-colors duration-300">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/15 to-indigo-500/10 border border-cyan-500/20 mb-6">
                  <v.icon className="h-5 w-5 text-cyan-300" />
                </div>
                <h3 className="font-display text-base font-bold text-white">{v.title}</h3>
                <p className="font-sans text-xs text-neutral-400 leading-relaxed mt-2.5">{v.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          aria-disabled={!pasarelaActiva}
          className={`flex flex-col items-start gap-4 p-6 sm:p-8 rounded-2xl bg-gradient-to-b from-cyan-950/20 to-neutral-950/60 border border-cyan-500/25 relative overflow-hidden ${
            pasarelaActiva ? '' : 'opacity-60 grayscale'
          }`}
        >
          <div className="absolute -top-24 -right-24 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col gap-1">
            <span className="font-mono text-[10px] text-cyan-300 uppercase tracking-widest">Profesional</span>
            <p className="font-sans text-sm text-neutral-300 leading-relaxed max-w-md">
              {pasarelaActiva
                ? 'Activa tu suscripción y recupera el acceso al instante.'
                : 'Los planes de pago aún no están abiertos.'}
            </p>
          </div>
          {pasarelaActiva ? (
            <a
              href={href}
              onClick={() => track('cta_suscripcion', { pasarela_activa: true })}
              className="group relative inline-flex w-fit items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-cyan-50 text-black font-sans font-semibold text-sm transition-all duration-300 hover:shadow-[0_0_40px_-5px_rgba(34,211,238,0.5)]"
            >
              Suscribirme al plan Profesional
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          ) : (
            <span
              aria-disabled="true"
              className="relative inline-flex w-fit items-center gap-2 px-6 py-3 rounded-full bg-neutral-800/70 text-neutral-400 font-sans font-semibold text-sm border border-neutral-700/60 cursor-not-allowed select-none pointer-events-none"
            >
              <Lock className="h-4 w-4" />
              Planes de pago — próximamente
            </span>
          )}
          {!pasarelaActiva && (
            <p className="relative font-mono text-[9px] text-neutral-600 leading-relaxed">
              {/* PLACEHOLDER: al fijar SUBSCRIBE_URL (Stripe Payment Link) en lib/config.ts, el plan se activa solo. */}
              Estamos por abrir la suscripción. Hasta pasar a producción, los planes no están disponibles.
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
