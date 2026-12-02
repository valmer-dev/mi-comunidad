/**
 * Logo de Mi Comunidad: dos torres de viviendas con un sello naranja que
 * lleva un portapapeles con tareas hechas (comunidad + gestión).
 * Es el mismo dibujo que public/iconos/icono.svg, con las esquinas redondeadas.
 */
export function LogoSimbolo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden focusable="false">
      <rect width="512" height="512" rx="112" fill="#0f766e" />
      <path d="M100 418 V222 a16 16 0 0 1 16 -16 H196 V418 Z" fill="#99f6e4" />
      <path
        d="M188 418 V112 a18 18 0 0 1 18 -18 H338 a18 18 0 0 1 18 18 V418 Z"
        fill="#fff"
        stroke="#0f766e"
        strokeWidth="16"
      />
      <g fill="#0f766e">
        <rect x="124" y="236" width="32" height="32" rx="8" />
        <rect x="124" y="290" width="32" height="32" rx="8" />
        <rect x="124" y="344" width="32" height="32" rx="8" />
        <rect x="222" y="128" width="36" height="36" rx="8" />
        <rect x="286" y="128" width="36" height="36" rx="8" />
        <rect x="222" y="186" width="36" height="36" rx="8" />
        <rect x="286" y="186" width="36" height="36" rx="8" />
        <rect x="222" y="244" width="36" height="36" rx="8" />
        <path d="M222 418 V352 a22 22 0 0 1 44 0 V418 Z" />
      </g>
      <circle cx="356" cy="364" r="84" fill="#fb923c" stroke="#0f766e" strokeWidth="18" />
      <rect x="318" y="320" width="76" height="92" rx="10" fill="#fff" />
      <path d="M338 326 L356 310 L374 326 Z" fill="#0f766e" stroke="#0f766e" strokeWidth="8" strokeLinejoin="round" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="8">
        <path d="M330 350 l7 7 l13 -13 M330 382 l7 7 l13 -13" stroke="#0f766e" />
        <path d="M360 352 H382 M360 384 H382" stroke="#fb923c" />
      </g>
    </svg>
  );
}
