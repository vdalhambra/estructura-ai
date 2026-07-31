import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Mail, ArrowUpRight } from 'lucide-react';
import AmbientBackground from './components/AmbientBackground';
import BrandMark from './components/BrandMark';
import Hero from './components/Hero';
import VideoTrailer from './components/VideoTrailer';
import Ejemplo from './components/Ejemplo';
import HowItWorks from './components/HowItWorks';
import Diferenciacion from './components/Diferenciacion';
import FAQ from './components/FAQ';
import Pricing from './components/Pricing';
import Suscripcion from './components/Suscripcion';
import { MARCA, EMPRESA, CONTACTO_EMPRESA, INBOX_AGENTE, NORMATIVA, DISCLAIMER, LEGAL_URLS } from './lib/config';
import { track } from './lib/analytics';

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

/**
 * Al cargar, si la URL apunta a la suscripción (ruta /suscripcion o
 * hash #suscripcion), lleva la SPA a esa sección. La URL canónica de la
 * página de suscripción es https://opicus.es/suscripcion (a donde dirige
 * el aviso de beta caducada del agente).
 */
function useDeepLinkScroll() {
  React.useEffect(() => {
    const { pathname, hash } = window.location;
    const destino =
      hash === '#suscripcion' || pathname.replace(/\/$/, '').endsWith('/suscripcion')
        ? 'suscripcion'
        : hash.startsWith('#') && hash.length > 1
          ? hash.slice(1)
          : null;
    if (!destino) return;
    // Esperamos a que la sección esté montada antes de hacer scroll.
    const id = window.setTimeout(() => {
      document.getElementById(destino)?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
    return () => window.clearTimeout(id);
  }, []);
}

const NAV = [
  { id: 'video', label: 'Vídeo' },
  { id: 'ejemplo', label: 'Ejemplo' },
  { id: 'como-funciona', label: 'Cómo funciona' },
  { id: 'por-que', label: 'Por qué Opicus' },
  { id: 'faq', label: 'FAQ' },
];

export default function App() {
  const reduced = useReducedMotion();
  useDeepLinkScroll();
  return (
    <div
      style={{ background: 'linear-gradient(180deg, #000000 0%, #080e1a 38%, #121d33 72%, #1b2740 100%)' }}
      className="min-h-screen text-neutral-100 selection:bg-cyan-500/20 selection:text-cyan-200 font-sans relative antialiased isolate"
    >
      <AmbientBackground />

      {/* Header */}
      <header className="sticky top-0 z-50 bg-[var(--ink)]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
          <button onClick={() => scrollTo('top')} aria-label={`${MARCA} — inicio`} className="flex items-center gap-2.5 group">
            <BrandMark className="h-7 w-7 transition-transform duration-300 group-hover:scale-105" />
            <span className="font-display font-extrabold text-sm tracking-tight text-white">{MARCA}</span>
          </button>

          <nav className="hidden sm:flex items-center gap-7 font-sans text-[12px] font-medium text-neutral-400">
            {NAV.map((n) => (
              <button key={n.id} onClick={() => scrollTo(n.id)} className="hover:text-white transition-colors tracking-tight">
                {n.label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => { track('cta_header_beta'); scrollTo('beta'); }}
            className="rounded-full bg-white/95 hover:bg-white text-black px-4 py-1.5 font-sans font-semibold text-xs transition-all hover:shadow-[0_0_24px_-6px_rgba(34,211,238,0.7)]"
          >
            Acceso Beta
          </button>
        </div>
      </header>

      <main id="top" className="relative z-10">
        <Hero />
        <VideoTrailer />
        <Ejemplo />
        <HowItWorks />
        <Diferenciacion />

        {/* Marquee de normativa */}
        <section className="py-8 sm:py-10 border-y border-white/5 overflow-hidden">
          <div className="max-w-5xl mx-auto px-6 mb-5">
            <span className="font-mono text-[9px] text-neutral-500 uppercase tracking-widest block text-center">
              Base documental conforme a normativa oficial
            </span>
          </div>
          <div className="relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
            {/*
              Dos pistas idénticas desplazándose -100%: cuando la primera sale por
              la izquierda, la segunda ocupa exactamente su lugar → bucle exacto, sin
              salto. Cada pista repite la lista lo suficiente para llenar pantallas
              anchas y que nunca quede hueco a la derecha.
            */}
            {[0, 1].map((track) => (
              <motion.div
                key={track}
                aria-hidden={track === 1}
                className="flex shrink-0 items-center gap-10 pr-10"
                animate={reduced ? undefined : { x: ['0%', '-100%'] }}
                transition={reduced ? undefined : { duration: 60, ease: 'linear', repeat: Infinity }}
              >
                {[...NORMATIVA, ...NORMATIVA, ...NORMATIVA].map((n, i) => (
                  <span key={i} className="flex items-center gap-2 font-mono text-[11px] text-neutral-400 whitespace-nowrap">
                    <span className="h-1 w-1 rounded-full bg-cyan-500/60" /> {n}
                  </span>
                ))}
              </motion.div>
            ))}
          </div>
        </section>

        <Pricing />
        <FAQ />
        <Suscripcion />
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-16 px-6 text-neutral-500">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <BrandMark className="h-7 w-7" />
              <span className="font-display font-extrabold text-white text-sm">{MARCA}</span>
            </div>
            <p className="text-xs text-neutral-400 max-w-sm leading-relaxed">
              Consultoría de cálculo estructural por correo. Producto de inteligencia
              artificial con respaldo en normativa oficial y <span className="text-neutral-200">supervisión
              de un técnico</span> en cada respuesta. Un producto de {EMPRESA}.
            </p>
          </div>

          <div className="flex flex-col gap-3 items-start md:items-end md:text-right">
            <span className="font-mono text-[9px] text-neutral-600 tracking-wider uppercase">Consultas técnicas</span>
            <a href={`mailto:${INBOX_AGENTE}`} className="font-mono text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-2 transition-colors break-all">
              <Mail className="h-3.5 w-3.5 shrink-0" />{INBOX_AGENTE}
            </a>
            <span className="font-mono text-[9px] text-neutral-600 tracking-wider uppercase mt-2">Contacto comercial</span>
            <a href={`mailto:${CONTACTO_EMPRESA}`} className="font-mono text-xs text-neutral-400 hover:text-white flex items-center gap-1.5 transition-colors">
              {CONTACTO_EMPRESA} <ArrowUpRight className="h-3 w-3" />
            </a>
            <div className="h-px bg-white/5 w-full md:w-48 my-3" />
            <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-1 md:justify-end">
              <a href={LEGAL_URLS.avisoLegal} className="font-mono text-[9px] text-neutral-500 hover:text-neutral-300 uppercase tracking-widest transition-colors">
                Aviso legal
              </a>
              <a href={LEGAL_URLS.privacidad} className="font-mono text-[9px] text-neutral-500 hover:text-neutral-300 uppercase tracking-widest transition-colors">
                Privacidad
              </a>
              <a href={LEGAL_URLS.condiciones} className="font-mono text-[9px] text-neutral-500 hover:text-neutral-300 uppercase tracking-widest transition-colors">
                Condiciones
              </a>
            </nav>
            <span className="font-mono text-[9px] text-neutral-500 uppercase tracking-widest">
              © 2026 {EMPRESA}
            </span>
          </div>
        </div>
        <div className="max-w-5xl mx-auto mt-12 pt-8 border-t border-white/5">
          <p className="text-[11px] leading-relaxed text-neutral-400 max-w-3xl">
            {DISCLAIMER}
          </p>
        </div>
      </footer>
    </div>
  );
}
