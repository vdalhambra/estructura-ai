import React from 'react';
import { motion } from 'motion/react';
import { ArrowDown, ShieldCheck, BookMarked, Calculator, Gauge, MessageCircleQuestion, Quote } from 'lucide-react';
import BrandMark from './BrandMark';
import { INBOX_AGENTE } from '../lib/config';

/**
 * "Esto es lo que recibes" — la pieza de "mostrar, no contar". Reproduce una
 * consulta normal escrita por correo y la respuesta de Opicus, con los cuatro
 * elementos que trae siempre resaltados (norma citada, fragmento literal, dato
 * concreto, nivel de confianza). Debajo, la anatomía de la respuesta y la
 * escala de confianza: cubre el explicador de confianza + trazabilidad.
 *
 * El ejemplo es ilustrativo pero fiel a norma: CTE DB-SE art. 4.3.3.1, flecha
 * de apariencia ≤ L/300. No se inventa ningún valor.
 */

// Resaltado de "norma citada" (cian).
function Norma({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded bg-cyan-500/15 text-cyan-200 px-1 py-0.5 ring-1 ring-cyan-500/25">
      {children}
    </span>
  );
}

// Resaltado de "dato concreto" (índigo, en negrita).
function Dato({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded bg-indigo-500/15 text-white font-semibold px-1 py-0.5 ring-1 ring-indigo-400/30">
      {children}
    </span>
  );
}

const ANATOMIA = [
  {
    icon: BookMarked,
    title: 'La norma exacta',
    desc: 'Artículo y apartado concretos, no «según el CTE» a secas. Para que vayas a la fuente.',
  },
  {
    icon: Quote,
    title: 'El fragmento literal',
    desc: 'El texto tal cual de la norma, citado entre comillas, para que lo verifiques tú mismo.',
  },
  {
    icon: Calculator,
    title: 'El cálculo resuelto',
    desc: 'Extrae la fórmula del artículo y la resuelve con tus datos: un número, no un rango ambiguo.',
  },
  {
    icon: Gauge,
    title: 'El nivel de confianza',
    desc: 'Alto, medio o bajo. Y si algo no está claro o falta contexto, te lo dice o te pregunta.',
  },
];

const CONFIANZA = [
  { label: 'ALTA', color: 'text-emerald-300 ring-emerald-400/30 bg-emerald-500/10', desc: 'Dato directo de norma vigente.' },
  { label: 'MEDIA', color: 'text-amber-300 ring-amber-400/30 bg-amber-500/10', desc: 'Requiere algún supuesto razonable.' },
  { label: 'BAJA', color: 'text-rose-300 ring-rose-400/30 bg-rose-500/10', desc: 'La base no lo cubre con certeza; te lo decimos.' },
];

export default function Ejemplo() {
  return (
    <section id="ejemplo" className="py-14 sm:py-28 scroll-mt-24 border-t border-white/5">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="mb-12 max-w-2xl"
        >
          <span className="font-mono text-[9px] text-cyan-400/80 uppercase tracking-widest font-semibold">UN EJEMPLO REAL</span>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tighter leading-[1.02] text-white mt-3">
            Esto es exactamente lo que recibes.
          </h2>
          <p className="font-sans text-sm text-neutral-400 mt-5 leading-relaxed max-w-lg">
            Una consulta normal, escrita en un correo. Una respuesta con el dato, la norma citada
            y el nivel de confianza. Sin rodeos y sin teoría de relleno.
          </p>
        </motion.div>

        {/* Hilo: consulta → respuesta */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Consulta del cliente */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5"
          >
            <div className="rounded-2xl bg-neutral-950/60 border border-neutral-800 overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-3.5 border-b border-neutral-800/80 bg-white/[0.02]">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-neutral-700 to-neutral-800 text-[10px] font-bold text-neutral-300">
                  AR
                </div>
                <div className="min-w-0">
                  <p className="font-sans text-xs text-neutral-200 font-semibold truncate">Arquitecta · reforma de vivienda</p>
                  <p className="font-mono text-[10px] text-neutral-500 truncate">para: {INBOX_AGENTE}</p>
                </div>
                <span className="ml-auto font-mono text-[8px] uppercase tracking-widest text-neutral-500 border border-neutral-700 rounded-full px-2 py-0.5 shrink-0">
                  Tú escribes
                </span>
              </div>
              <div className="px-5 py-4">
                <p className="font-mono text-[11px] text-neutral-500 mb-3">
                  Asunto: <span className="text-neutral-300">Flecha máxima de una viga de madera</span>
                </p>
                <p className="font-sans text-[13px] text-neutral-300 leading-relaxed">
                  Tengo una viga de madera de 4,5 m de luz en el forjado de una vivienda.
                  ¿Qué flecha máxima me admite el CTE por apariencia? Es para una reforma.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Flecha de unión: hacia abajo en móvil (tarjetas apiladas), hacia
              la derecha en escritorio (tarjetas en paralelo). */}
          <div className="lg:col-span-2 flex items-center justify-center py-1 lg:py-0 lg:h-full">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-cyan-500/30 bg-cyan-500/10 shadow-[0_0_24px_-8px_rgba(34,211,238,0.8)]">
              <ArrowDown className="h-4 w-4 text-cyan-300 lg:-rotate-90" />
            </div>
          </div>

          {/* Respuesta de Opicus */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="lg:col-span-5"
          >
            <div className="rounded-2xl bg-gradient-to-b from-cyan-950/20 to-neutral-950/70 border border-cyan-500/25 overflow-hidden shadow-[0_0_60px_-25px_rgba(34,211,238,0.5)]">
              <div className="flex items-center gap-3 px-5 py-3.5 border-b border-cyan-500/15 bg-white/[0.02]">
                <BrandMark className="h-7 w-7 shrink-0" />
                <div className="min-w-0">
                  <p className="font-sans text-xs text-white font-semibold truncate">Opicus</p>
                  <p className="font-mono text-[10px] text-cyan-400/80 truncate">{INBOX_AGENTE}</p>
                </div>
                <span className="ml-auto font-mono text-[8px] uppercase tracking-widest text-cyan-300 border border-cyan-500/30 rounded-full px-2 py-0.5 shrink-0">
                  Recibes
                </span>
              </div>
              <div className="px-5 py-4 flex flex-col gap-3">
                <p className="font-sans text-[13px] text-neutral-200 leading-relaxed">
                  Para la apariencia de la obra, el <Norma>CTE DB-SE, art. 4.3.3.1</Norma> limita
                  la flecha a <Dato>L/300</Dato> de la luz.
                </p>
                <p className="font-sans text-[13px] text-neutral-200 leading-relaxed">
                  Para tu viga: 4500 mm / 300 = <Dato>15 mm</Dato> de flecha máxima admisible por apariencia.
                </p>
                <p className="font-sans text-[12px] text-neutral-400 leading-relaxed border-l-2 border-cyan-500/30 pl-3 italic">
                  «…cuando se considere la apariencia de la obra, se admite que la estructura horizontal
                  de un piso o cubierta es suficientemente rígida si […] su flecha relativa es menor que 1/300.»
                </p>
                <p className="font-sans text-[12px] text-neutral-400 leading-relaxed">
                  <span className="text-neutral-300">Nota:</span> si además hay tabiquería frágil o pavimentos
                  rígidos, la flecha de integridad es más restrictiva (L/500 ó L/400). Dime el tipo de tabiquería
                  y lo compruebo.
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide">
                    <Gauge className="h-3 w-3" /> Confianza: alta
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 text-neutral-300 ring-1 ring-white/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide">
                    <ShieldCheck className="h-3 w-3 text-cyan-300" /> Revisado por un técnico
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Anatomía de la respuesta */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
          className="mt-10 sm:mt-14"
        >
          <p className="font-sans text-sm text-neutral-300 mb-5 sm:mb-6">
            <span className="text-white font-semibold">Cada respuesta trae lo mismo.</span>{' '}
            Da igual quién pregunte o sobre qué: este es el contrato.
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {ANATOMIA.map((a) => (
              <div key={a.title} className="p-4 sm:p-5 rounded-2xl bg-neutral-950/50 border border-neutral-900">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 border border-white/10 mb-3 sm:mb-4">
                  <a.icon className="h-4 w-4 text-cyan-300" />
                </div>
                <h3 className="font-display text-sm font-bold text-white leading-tight">{a.title}</h3>
                {/* Descripción larga solo en tablet/desktop: en móvil el título
                    + el email de arriba ya explican cada pieza. */}
                <p className="hidden sm:block font-sans text-xs text-neutral-400 leading-relaxed mt-1.5">{a.desc}</p>
              </div>
            ))}
          </div>

          {/* Escala de confianza + promesa de trazabilidad */}
          <div className="mt-5 p-5 sm:p-6 rounded-2xl bg-neutral-950/50 border border-neutral-900">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
              <div className="flex items-center gap-2.5">
                <MessageCircleQuestion className="h-4 w-4 text-cyan-300 shrink-0" />
                <p className="font-sans text-xs text-neutral-300 leading-relaxed max-w-md">
                  Si un dato no está en nuestra base documental, <span className="text-white">te lo decimos</span>.
                  No inventamos normativa ni números.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {CONFIANZA.map((c) => (
                  <span
                    key={c.label}
                    title={c.desc}
                    className={`inline-flex items-center rounded-full ring-1 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide ${c.color}`}
                  >
                    {c.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
