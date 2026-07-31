import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Play } from 'lucide-react';
import { track } from '../lib/analytics';

/**
 * "Opicus en 35 segundos" — el tráiler de marca. Póster estático (la tarjeta de
 * respuesta real) con botón de play; el vídeo (con sonido) se carga solo al
 * pulsar (preload="none") para no penalizar la carga de la página. Al pulsar,
 * aparecen los controles nativos; al terminar, vuelve el póster.
 */
export default function VideoTrailer() {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const play = () => {
    const v = ref.current;
    if (!v) return;
    v.play();
    setStarted(true);
    track('video_play');
  };

  return (
    <section id="video" className="py-14 sm:py-28 scroll-mt-24 border-t border-white/5">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="mb-10 sm:mb-12 max-w-2xl"
        >
          <span className="font-mono text-[9px] text-cyan-400/80 uppercase tracking-widest font-semibold">En 35 segundos</span>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tighter text-white mt-3">
            Opicus, en acción.
          </h2>
          <p className="font-sans text-sm text-neutral-400 mt-4 leading-relaxed max-w-lg">
            Una consulta de cálculo, resuelta por correo: la norma citada, el cálculo con tus datos y el
            nivel de confianza. Dale al play.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
        >
          <div className="relative rounded-2xl overflow-hidden border border-cyan-500/20 bg-neutral-950 shadow-[0_0_90px_-30px_rgba(34,211,238,0.5)]">
            <video
              ref={ref}
              className="block w-full aspect-video bg-black"
              poster="/trailer-poster.jpg"
              preload="none"
              playsInline
              controls={started}
              onEnded={() => setStarted(false)}
            >
              <source src="/trailer.mp4" type="video/mp4" />
            </video>

            {!started && (
              <button
                onClick={play}
                aria-label="Reproducir el vídeo de Opicus (con sonido)"
                className="absolute inset-0 flex items-center justify-center group cursor-pointer bg-gradient-to-t from-black/40 via-transparent to-black/10 hover:from-black/25 transition-colors"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white/95 text-black shadow-[0_0_50px_-6px_rgba(34,211,238,0.9)] transition-transform duration-300 group-hover:scale-105">
                  <Play className="h-8 w-8 translate-x-0.5 fill-black" />
                </span>
              </button>
            )}
          </div>
          <p className="font-mono text-[10px] text-neutral-500 mt-3 text-center">Vídeo con sonido · 35 s</p>
        </motion.div>
      </div>
    </section>
  );
}
