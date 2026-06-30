import React from 'react';
import { motion } from 'motion/react';
import { Check, X } from 'lucide-react';

/**
 * "No es un chatbot genérico" — diferenciación honesta frente a un LLM de
 * propósito general. Cada fila contrasta lo que hace Opicus con lo que hace
 * un chatbot cualquiera. Sin exagerar: son diferencias reales del producto
 * (trazabilidad, normativa vigente, revisión humana, no inventa, aislamiento).
 */
const FILAS = [
  {
    opicus: 'Cita el artículo, el apartado y el fragmento literal de la norma',
    generico: 'Responde de memoria, sin una fuente que puedas verificar',
  },
  {
    opicus: 'Trabaja sobre normativa española oficial y vigente (CTE, Código Estructural…)',
    generico: 'Entrenado con datos de fecha incierta, a menudo desfasados',
  },
  {
    opicus: 'Un técnico revisa cada respuesta antes de que te llegue',
    generico: 'Nadie revisa lo que te dice antes de dártelo',
  },
  {
    opicus: 'Si no lo sabe con certeza, te lo dice o te pregunta',
    generico: 'Improvisa una respuesta plausible aunque sea falsa (alucina)',
  },
  {
    opicus: 'Tus datos quedan aislados y no entrenan ningún modelo',
    generico: 'Lo que escribes puede acabar alimentando el modelo',
  },
];

export default function Diferenciacion() {
  return (
    <section className="py-20 sm:py-28">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="mb-12 max-w-2xl"
        >
          <span className="font-mono text-[9px] text-cyan-400/80 uppercase tracking-widest font-semibold">POR QUÉ OPICUS</span>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tighter leading-[1.02] text-white mt-3">
            No es un chatbot genérico.
          </h2>
          <p className="font-sans text-sm text-neutral-400 mt-5 leading-relaxed max-w-lg">
            Un asistente de propósito general puede darte una respuesta convincente y equivocada,
            sin fuente y sin que nadie la mire. En estructuras, eso no vale. Esta es la diferencia.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
          className="rounded-2xl border border-neutral-800 overflow-hidden"
        >
          {/* Cabecera de columnas */}
          <div className="grid grid-cols-1 sm:grid-cols-2">
            <div className="px-5 py-4 bg-cyan-500/[0.06] border-b border-cyan-500/20 sm:border-r">
              <span className="font-display text-sm font-bold text-white">Opicus</span>
            </div>
            <div className="px-5 py-4 bg-white/[0.02] border-b border-neutral-800">
              <span className="font-display text-sm font-bold text-neutral-400">Un chatbot genérico</span>
            </div>
          </div>

          {FILAS.map((f, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-2 border-t border-neutral-800/70 first:border-t-0">
              <div className="flex items-start gap-3 px-5 py-4 sm:border-r border-neutral-800/70 bg-cyan-500/[0.02]">
                <Check className="h-4 w-4 text-cyan-300 mt-0.5 shrink-0" />
                <span className="font-sans text-[13px] text-neutral-200 leading-relaxed">{f.opicus}</span>
              </div>
              <div className="flex items-start gap-3 px-5 py-4">
                <X className="h-4 w-4 text-neutral-600 mt-0.5 shrink-0" />
                <span className="font-sans text-[13px] text-neutral-500 leading-relaxed">{f.generico}</span>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
