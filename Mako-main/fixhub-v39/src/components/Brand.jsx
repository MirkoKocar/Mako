import React from 'react'

// Casita de MAKO. Se dibuja sola en ~1,6 s y al final se "prende la luz" de la ventana.
// animate={false} la muestra ya dibujada (para pantallas donde no hace falta repetir la animación).
export function HouseMark({ animate = true, className = 'mark' }) {
  const d = (dash, t, delay, extra = {}) => ({ '--dash': dash, '--t': `${t}s`, '--d': `${delay}s`, ...extra })
  return (
    <svg className={`${className} ${animate ? '' : 'mk-static'}`} viewBox="0 0 200 190" aria-hidden="true">
      {/* Techo */}
      <path className="mk mk-draw" strokeWidth="2.6" d="M38 92 Q100 34 162 92" style={d(190, 0.5, 0.05)} />
      {/* Cuerpo */}
      <path className="mk mk-draw" strokeWidth="2.6" d="M50 92 L50 150 Q50 158 58 158 L142 158 Q150 158 150 150 L150 92" style={d(280, 0.55, 0.4)} />
      {/* Puerta con arco */}
      <path className="mk mk-draw" strokeWidth="2.4" d="M84 158 L84 140 Q84 130 100 130 Q116 130 116 140 L116 158" style={d(100, 0.4, 0.85)} />
      {/* Piso */}
      <path className="mk mk-draw" strokeWidth="2" opacity="0.5" d="M20 158 L180 158" style={d(160, 0.4, 1.05)} />
      {/* Ventana: se prende al final */}
      <circle className="mk mk-draw" strokeWidth="2.2" cx="100" cy="112" r="16" style={d(101, 0.4, 0.75)} />
      <circle className="mk-lit" cx="100" cy="112" r="10" style={{ '--d': '1.35s' }} />
      {/* Arbolito */}
      <g className="mk-pop" style={{ '--d': '1.2s' }}>
        <path className="mk" strokeWidth="2.2" d="M164 158 L164 138" />
        <circle className="mk" strokeWidth="2.2" cx="164" cy="126" r="12" />
      </g>
      {/* Sol */}
      <g className="mk-pop" style={{ '--d': '1.3s' }}>
        <circle className="mk" strokeWidth="2" cx="46" cy="46" r="7" />
        <path className="mk" strokeWidth="1.8" d="M46 33v-5M46 64v-5M33 46h-5M64 46h-5M36.5 36.5l-3.5-3.5M55.5 55.5l3.5 3.5M55.5 36.5l3.5-3.5M36.5 55.5l-3.5 3.5" />
      </g>
    </svg>
  )
}

export function Wordmark() {
  return (
    <div className="wordmark">
      <b>MAKO</b>
      <span>CONSORCIOS</span>
    </div>
  )
}

// Pantalla de acceso: arriba la casita animada sobre la fachada navy, abajo la hoja con el formulario.
// La hoja es usable desde el primer segundo: la animación nunca bloquea.
export function AccessShell({ compact = false, animate = true, children }) {
  return (
    <div className="access">
      <div className={`access-hero${compact ? ' compact' : ''}`}>
        <HouseMark animate={animate} />
        <Wordmark />
      </div>
      <div className="access-sheet">
        <div className="access-inner">{children}</div>
      </div>
    </div>
  )
}
