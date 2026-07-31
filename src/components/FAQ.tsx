import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, ArrowRight } from 'lucide-react';
import { track } from '../lib/analytics';
import { LEGAL_URLS } from '../lib/config';

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

/**
 * Preguntas frecuentes: resuelve las objeciones reales de compra antes del
 * cierre. Respuestas honestas y alineadas con lo que el producto hace de
 * verdad hoy (beta), sin prometer de más. Acordeón controlado y accesible
 * (aria-expanded + región asociada).
 */
const PREGUNTAS = [
  {
    q: '¿Cuánto tarda en llegar la respuesta?',
    a: 'No es inmediata, y es a propósito. Cada respuesta la revisa y valida un técnico antes de salir, así que prima el rigor sobre la velocidad. Normalmente la recibes el mismo día laborable, en el mismo hilo del correo. No tienes que volver a escribir: te llega allí.',
  },
  {
    q: '¿Y si no sabe responder mi caso con certeza?',
    a: 'Te lo dice. No inventa normativa ni números. Si nuestra base documental no cubre tu caso, lo declara abiertamente; y si le falta un dato para resolverlo, te lo pregunta. Preferimos un «esto no lo tengo con certeza» a un dato impreciso que te haga perder tiempo.',
  },
  {
    q: '¿Qué normativa cubre?',
    a: 'CTE (DB-SE, DB-SE-AE, DB-SE-C, DB-SE-A), Código Estructural, EHE-08 y EAE, con los Eurocódigos 2 y 3 como respaldo. La base documental crece de forma continua a medida que incorporamos más normativa y precedentes.',
  },
  {
    q: '¿La respuesta tiene validez oficial?',
    a: 'No. La respuesta la redacta un sistema de inteligencia artificial y la revisa un técnico antes de enviarla; está pensada para apoyar tu trabajo y ahorrarte tiempo de búsqueda, pero no sustituye a un proyecto, informe o certificado firmado. Si necesitas documentación certificada, Seguridad Estructural SL la emite (info@opicus.es).',
  },
  {
    q: '¿Mis consultas y datos son confidenciales?',
    a: (
      <>
        Sí. Cada cliente es un universo cerrado: tus consultas y datos se tratan de forma
        aislada y nunca se cruzan con los de otro cliente. Para redactar las respuestas, el
        texto de tu consulta se procesa con un proveedor de IA (Anthropic) bajo compromiso
        contractual de no usarlo para entrenar sus modelos; la base documental de normativa y
        la búsqueda sobre ella se ejecutan en servidores propios. Tienes el detalle en nuestra{' '}
        <a href={LEGAL_URLS.privacidad} className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 transition-colors">
          política de privacidad
        </a>.
      </>
    ),
  },
  {
    q: '¿Tengo que instalar algo o aprender un software?',
    a: 'No. Tu única herramienta es el correo que ya usas cada día. Escribes tu duda como se la escribirías a un compañero —material, geometría, esfuerzos, norma de referencia— y respondemos en ese mismo hilo.',
  },
  {
    q: '¿Puedo adjuntar planos o documentos?',
    a: 'Durante la beta trabajamos sobre todo con consultas descritas por texto. Los adjuntos (PDF, planos, DWG/DXF), las memorias completas y el histórico por proyecto forman parte del plan Profesional, que llegará próximamente.',
  },
  {
    q: '¿Cuánto cuesta?',
    a: 'La beta es gratuita, con plazas y número de consultas limitados. El plan Profesional —consultas ilimitadas y prioritarias, adjuntos y memoria por proyecto— se abrirá más adelante; puedes dejar tu correo para que te avisemos al lanzarlo.',
  },
];

function Item({ q, a, open, onToggle, id }: { q: string; a: React.ReactNode; open: boolean; onToggle: () => void; id: string }) {
  return (
    <div className="border-b border-neutral-900">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`faq-panel-${id}`}
        className="w-full flex items-center justify-between gap-4 py-5 text-left group"
      >
        <span className="font-display text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
          {q}
        </span>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
            open ? 'border-cyan-500/40 bg-cyan-500/10 rotate-45' : 'border-neutral-700 group-hover:border-neutral-500'
          }`}
        >
          <Plus className={`h-4 w-4 transition-colors ${open ? 'text-cyan-300' : 'text-neutral-400'}`} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`faq-panel-${id}`}
            role="region"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <p className="font-sans text-[13px] text-neutral-400 leading-relaxed pb-5 pr-10 max-w-2xl">
              {a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQ() {
  const [abierta, setAbierta] = useState<number | null>(0);

  return (
    <section id="faq" className="py-14 sm:py-28 scroll-mt-24 border-t border-white/5">
      <div className="max-w-3xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="mb-10"
        >
          <span className="font-mono text-[9px] text-cyan-400/80 uppercase tracking-widest font-semibold">PREGUNTAS FRECUENTES</span>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tighter text-white mt-3">
            Lo que seguro te preguntas.
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
          className="border-t border-neutral-900"
        >
          {PREGUNTAS.map((p, i) => (
            <div key={i}>
              <Item
                id={String(i)}
                q={p.q}
                a={p.a}
                open={abierta === i}
                onToggle={() => setAbierta(abierta === i ? null : i)}
              />
            </div>
          ))}
        </motion.div>

        {/* Cierre: recoge al usuario que ya resolvió sus dudas */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
          className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-b from-cyan-950/20 to-neutral-950/60 border border-cyan-500/20"
        >
          <p className="font-sans text-sm text-neutral-300 leading-relaxed">
            <span className="text-white font-semibold">¿Resuelto?</span> La beta es gratuita. Pídela y prueba con una consulta tuya.
          </p>
          <button
            onClick={() => { track('cta_faq_beta'); scrollTo('beta'); }}
            className="group inline-flex w-fit items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-cyan-50 text-black font-sans font-semibold text-sm transition-all shrink-0"
          >
            Solicitar acceso Beta
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
