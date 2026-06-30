import React, { useState } from 'react';
import { Mail, Copy, Check, ArrowRight, Clock } from 'lucide-react';
import { INBOX_AGENTE } from '../lib/config';
import { mailtoConsulta, gmailComposeConsulta, outlookComposeConsulta } from '../lib/subscribe';
import { track } from '../lib/analytics';

/**
 * Bloque "envía tu primera consulta". Sustituye el botón mailto: solitario
 * —que abría el cliente de correo predeterminado del SO, a menudo uno que el
 * usuario no usa— por tres caminos que SÍ funcionan en cualquier escenario:
 *   1. Copiar la dirección (vale para cualquier webmail o app).
 *   2. Redactar en Gmail (la mayoría de la beta usa Gmail).
 *   3. Abrir la app de correo del sistema (mailto:, para quien sí la usa).
 */
export default function PrimeraConsulta({ email }: { email?: string }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(INBOX_AGENTE);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2200);
      track('consulta_copiar');
    } catch {
      setCopiado(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Dirección destacada + copiar */}
      <div className="flex items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2.5">
        <Mail className="h-4 w-4 text-cyan-400 shrink-0" />
        <span className="font-mono text-xs text-slate-200 break-all flex-1">{INBOX_AGENTE}</span>
        <button
          type="button"
          onClick={copiar}
          aria-label="Copiar la dirección de consultas"
          className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 px-3 py-1.5 font-sans text-[11px] font-semibold text-neutral-200 transition-all shrink-0"
        >
          {copiado ? (
            <><Check className="h-3.5 w-3.5 text-cyan-300" /> Copiado</>
          ) : (
            <><Copy className="h-3.5 w-3.5" /> Copiar</>
          )}
        </button>
      </div>

      {/* Acciones: Gmail (webmail) + app de correo del sistema (mailto) */}
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={gmailComposeConsulta(email)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('consulta_gmail')}
          className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-cyan-50 text-black font-sans font-semibold text-xs transition-all"
        >
          Escribir en Gmail
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </a>
        <a
          href={outlookComposeConsulta(email)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('consulta_outlook')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 hover:border-white/40 text-white font-sans font-medium text-xs transition-all"
        >
          Outlook
        </a>
        <a
          href={mailtoConsulta(email)}
          onClick={() => track('consulta_mailto')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 hover:border-white/40 text-white font-sans font-medium text-xs transition-all"
        >
          Mi app de correo
        </a>
      </div>

      {/* Aviso: la respuesta no es inmediata — la revisa un técnico antes de salir */}
      <div className="flex items-start gap-2.5 rounded-xl border border-cyan-500/20 bg-cyan-500/[0.04] px-3.5 py-3">
        <Clock className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
        <p className="font-sans text-[11px] text-neutral-300 leading-relaxed">
          <span className="text-white font-semibold">La respuesta no es inmediata.</span>{' '}
          Cada consulta la revisa y valida un técnico antes de enviártela, así que tarda un poco.
          Te responderemos en este mismo hilo en cuanto esté lista; no necesitas volver a escribir. Gracias por la paciencia.
        </p>
      </div>

      <p className="font-mono text-[10px] text-neutral-500 leading-relaxed">
        ¿Usas otro correo (Apple Mail, Yahoo…)? Copia la dirección de arriba y escríbenos desde tu bandeja habitual: funciona con cualquier proveedor.
      </p>
    </div>
  );
}
