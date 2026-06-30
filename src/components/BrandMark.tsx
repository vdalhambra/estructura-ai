import React from 'react';

/**
 * Marca Opicus — anillo hexagonal ("O") con nodo estructural central.
 * Chip en gradiente cian->indigo con apertura transparente: se adapta a
 * cualquier fondo (negro de la web, blanco del correo). Fuente única de la
 * geometría: 00_sistema/branding/mark-chip.svg.
 */
export default function BrandMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 256 256" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="opmark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#6366f1" />
        </linearGradient>
        <mask id="opmask" maskUnits="userSpaceOnUse">
          <polygon
            points="128,50 195.55,89 195.55,167 128,206 60.45,167 60.45,89"
            fill="#fff" stroke="#fff" strokeWidth="30" strokeLinejoin="round"
          />
          <polygon
            points="128,87 163.51,107.5 163.51,148.5 128,169 92.49,148.5 92.49,107.5"
            fill="none" stroke="#000" strokeWidth="15" strokeLinejoin="round"
          />
          <circle cx="128" cy="128" r="12.5" fill="#fff" />
        </mask>
      </defs>
      <polygon
        points="128,50 195.55,89 195.55,167 128,206 60.45,167 60.45,89"
        fill="url(#opmark)" stroke="url(#opmark)" strokeWidth="30"
        strokeLinejoin="round" mask="url(#opmask)"
      />
    </svg>
  );
}
