import React from 'react';
import { motion } from 'motion/react';
import { Check, X, Minus, BookMarked, BadgeCheck, UserCheck, ShieldQuestion, Lock } from 'lucide-react';
import BrandMark from './BrandMark';

/**
 * "No es un chatbot genérico" — comparación VISUAL frente a la IA generalista
 * (ChatGPT · Claude · Gemini), con sus logos monocromos agrupados y checks
 * grandes por capacidad. Estado "parcial" (ámbar) donde el genérico a veces
 * acierta, para no exagerar.
 *
 * Deliberadamente SIN gráfico de barras con porcentajes: no existe un
 * benchmark numérico real de Opicus y fabricarlo contradiría el propio
 * producto (trazabilidad, no inventar). Si algún día hay medición real, se
 * añade como barras.
 */

// --- Logos monocromos simplificados (currentColor). Agrupados en gris porque
// representan "el montón generalista", no marcas destacadas. ---
function LogoOpenAI({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.4" fill="none">
        <ellipse cx="12" cy="12" rx="9.6" ry="4.1" />
        <ellipse cx="12" cy="12" rx="9.6" ry="4.1" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9.6" ry="4.1" transform="rotate(120 12 12)" />
      </g>
    </svg>
  );
}
function LogoClaude({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <line x1="12" y1="3.5" x2="12" y2="20.5" />
        <line x1="4.6" y1="7.75" x2="19.4" y2="16.25" />
        <line x1="4.6" y1="16.25" x2="19.4" y2="7.75" />
      </g>
    </svg>
  );
}
function LogoGemini({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2c.5 5.2 4.8 9.5 10 10-5.2.5-9.5 4.8-10 10-.5-5.2-4.8-9.5-10-10C7.2 11.5 11.5 7.2 12 2Z"
      />
    </svg>
  );
}

type Estado = { kind: 'yes' | 'no' | 'partial'; note: string };

const CAPACIDADES: { icon: React.ComponentType<{ className?: string }>; label: string; opicus: Estado; generico: Estado }[] = [
  {
    icon: BookMarked,
    label: 'Cita el artículo, el apartado y el fragmento literal',
    opicus: { kind: 'yes', note: 'Siempre, con fuente que puedes verificar' },
    generico: { kind: 'no', note: 'Responde de memoria, sin fuente comprobable' },
  },
  {
    icon: BadgeCheck,
    label: 'Normativa española oficial y vigente',
    opicus: { kind: 'yes', note: 'CTE, Código Estructural, EHE-08, EAE…' },
    generico: { kind: 'partial', note: 'Datos de fecha incierta, a veces desfasados' },
  },
  {
    icon: UserCheck,
    label: 'Un técnico revisa antes de enviar',
    opicus: { kind: 'yes', note: 'Revisión humana en cada respuesta' },
    generico: { kind: 'no', note: 'Nadie revisa lo que te dice' },
  },
  {
    icon: ShieldQuestion,
    label: 'Si no lo sabe con certeza, lo dice',
    opicus: { kind: 'yes', note: 'Declara la laguna o te pregunta' },
    generico: { kind: 'no', note: 'Improvisa aunque sea falso (alucina)' },
  },
  {
    icon: Lock,
    label: 'Tus datos quedan aislados',
    opicus: { kind: 'yes', note: 'No entrenan ningún modelo' },
    generico: { kind: 'partial', note: 'Pueden acabar entrenando el modelo' },
  },
];

function Badge({ kind }: { kind: string }) {
  if (kind === 'yes') {
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-400 text-black shrink-0 shadow-[0_0_18px_-4px_rgba(34,211,238,0.9)]">
        <Check className="h-4 w-4" strokeWidth={3} />
      </span>
    );
  }
  if (kind === 'partial') {
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-300 shrink-0">
        <Minus className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-700 text-neutral-600 shrink-0">
      <X className="h-4 w-4" />
    </span>
  );
}

function Cell({ data, accent }: { data: Estado; accent?: boolean }) {
  return (
    <div className={`flex items-start gap-2.5 px-4 py-4 ${accent ? 'bg-cyan-500/[0.03]' : ''}`}>
      <Badge kind={data.kind} />
      {/* La nota de texto se oculta en móvil: allí basta el check/✗ como
          comparación visual. En escritorio (sm+) se muestra completa. */}
      <span className={`hidden sm:block font-sans text-[11px] leading-relaxed ${accent ? 'text-neutral-300' : 'text-neutral-500'}`}>
        {data.note}
      </span>
    </div>
  );
}

export default function Diferenciacion() {
  return (
    <section id="por-que" className="py-14 sm:py-28 scroll-mt-24">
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
          <p className="font-sans text-sm text-neutral-400 mt-5 leading-relaxed max-w-xl">
            Un asistente generalista puede darte una respuesta convincente y equivocada, sin fuente y
            sin que nadie la mire. En un proyecto real, una respuesta inventada no es un fallo técnico:
            es tu responsabilidad. Por eso Opicus está diseñado para no inventar.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
          className="rounded-2xl border border-neutral-800 overflow-hidden bg-neutral-950/40"
        >
          {/* Cabecera de marcas */}
          <div className="grid grid-cols-2 sm:grid-cols-[1.5fr_1fr_1fr]">
            <div className="hidden sm:block" />
            <div className="flex items-center gap-2 px-4 py-4 bg-cyan-500/[0.06] border-b border-cyan-500/20">
              <BrandMark className="h-6 w-6 shrink-0" />
              <span className="font-display text-sm font-bold text-white">Opicus</span>
            </div>
            <div className="px-4 py-4 bg-white/[0.02] border-b border-neutral-800">
              <div className="flex items-center gap-2.5 text-neutral-400 mb-1.5">
                <LogoOpenAI className="h-[18px] w-[18px]" />
                <LogoClaude className="h-[18px] w-[18px]" />
                <LogoGemini className="h-[18px] w-[18px]" />
              </div>
              <span className="font-sans text-[11px] text-neutral-500 leading-tight">ChatGPT · Claude · Gemini</span>
            </div>
          </div>

          {/* Filas de capacidades */}
          {CAPACIDADES.map((c, i) => (
            <div key={i} className="grid grid-cols-2 sm:grid-cols-[1.5fr_1fr_1fr] border-t border-neutral-800/70">
              <div className="col-span-2 sm:col-span-1 flex items-center gap-3 px-4 py-4 sm:py-4 border-b sm:border-b-0 border-neutral-800/50 bg-white/[0.015]">
                <c.icon className="h-4 w-4 text-cyan-300/80 shrink-0" />
                <span className="font-sans text-[13px] text-neutral-200 leading-snug font-medium">{c.label}</span>
              </div>
              <Cell data={c.opicus} accent />
              <Cell data={c.generico} />
            </div>
          ))}
        </motion.div>

        <p className="font-mono text-[10px] text-neutral-600 mt-4 leading-relaxed max-w-xl">
          Logos de OpenAI, Anthropic y Google, propiedad de sus titulares. Comparación frente al uso
          directo de un asistente generalista, sin base documental ni revisión técnica.
        </p>
      </div>
    </section>
  );
}
