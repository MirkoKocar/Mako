import React, { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'

// ---------- Contenido de cada guía, uno por rol ----------

const PASOS_VECINO = [
  { icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    titulo: 'Bienvenido a MAKO', desc: 'La plataforma de gestión de tu edificio. Todo lo que necesitás, en un solo lugar.' },
  { icon: 'M12 4v16m8-8H4',
    titulo: 'Reportá un problema', desc: 'Tocá "Reportar", elegí la categoría y sumá una foto o un video corto. Tu reporte le llega primero al administrador, que lo autoriza, lo rechaza o te pide más información.' },
  { icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.8L3 20l1.3-3.9A7.9 7.9 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
    titulo: 'Chat en tiempo real', desc: 'Cuando el administrador autoriza tu reporte, se deriva a un proveedor y te avisamos. Cada aviso tiene su chat con la administración y el proveedor asignado.' },
  { icon: 'M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2',
    titulo: 'Tablón de novedades', desc: 'Enterate de comunicados, avisos importantes y novedades que publica la administración de tu edificio.' },
  { icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
    titulo: 'Seguí tu reporte', desc: 'Ves en qué etapa está: reportado, autorizado, proveedor en camino y finalizado. Al terminar el trabajo, confirmás que quedó resuelto.' },
  { icon: 'M5 13l4 4L19 7',
    titulo: 'Todo bajo control', desc: 'Desde "Mis avisos" ves el historial completo con el estado de cada reporte. Cuando quieras volver a ver esta guía, la encontrás en tu inicio.' },
]

const PASOS_ADMIN = [
  { icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    titulo: 'Bienvenido a MAKO', desc: 'El panel de administración de tu edificio. Gestioná avisos, vecinos, proveedores y comunicados desde un solo lugar.' },
  { icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    titulo: 'Panel de estadísticas', desc: 'Mirá de un vistazo cómo está tu edificio: avisos abiertos, tiempos de resolución y actividad reciente.' },
  { icon: 'M12 4v16m8-8H4',
    titulo: 'Gestioná los avisos', desc: 'Cada reclamo te llega como una tarjeta: tocás Autorizar y Derivar, o Rechazar / Pedir más info. Después ves el historial de gastos para armar las expensas.' },
  { icon: 'M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 10-4-4 4 4 0 004 4zm6 0a4 4 0 10-4-4',
    titulo: 'Vecinos y proveedores', desc: 'Administrá el padrón de vecinos del edificio y la lista de proveedores habilitados para trabajar en él.' },
  { icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.8L3 20l1.3-3.9A7.9 7.9 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
    titulo: 'Comunicación directa', desc: 'Respondé el chat de cada aviso, mandá mensajes privados a un vecino puntual y publicá comunicados en el tablón.' },
  { icon: 'M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z',
    titulo: 'Recordatorios y emergencias', desc: 'Programá recordatorios (pagos, mantenimiento) y tené a mano un sector de emergencias para actuar rápido.' },
  { icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
    titulo: 'Registro de actividad', desc: 'Todo queda auditado: quién hizo qué y cuándo. Si administrás más de un edificio, podés cambiar entre ellos cuando quieras. Volvés a ver esta guía tocando "Ver guía" en tu inicio.' },
]

const PASOS_PROVEEDOR = [
  { icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    titulo: 'Bienvenido a MAKO', desc: 'Tu espacio de trabajo con los edificios que administrás. Recibí trabajos, coordiná visitas y llevá tu historial ordenado.' },
  { icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.8L3 20l1.3-3.9A7.9 7.9 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
    titulo: 'Recibí y respondé avisos', desc: 'Cuando te asignan un trabajo, te llega un link que entra directo, sin usuario ni contraseña. Ves la dirección, el problema y las fotos, y tocás Aceptar trabajo o No puedo ir.' },
  { icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
    titulo: 'Tu agenda', desc: 'Organizá tus visitas y trabajos programados por fecha, para no perderte ninguno.' },
  { icon: 'M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2',
    titulo: 'Historial de trabajos', desc: 'Al terminar, subís el remito firmado o una foto de cómo quedó. Todo lo que resolviste queda guardado en tu historial.' },
  { icon: 'M5 13l4 4L19 7',
    titulo: 'Todo en un solo lugar', desc: 'Mensajes, agenda e historial sin cambiar de app. Cuando quieras repasar esta guía, la encontrás tocando "Ver guía" en tu inicio.' },
]

const CONTENIDO_ROL = { vecino: PASOS_VECINO, admin: PASOS_ADMIN, proveedor: PASOS_PROVEEDOR }

export default function Onboarding({ onFinish, rol = 'vecino' }) {
  const pasos = CONTENIDO_ROL[rol] || PASOS_VECINO
  const [paso, setPaso] = useState(0)
  const [dir, setDir] = useState(1) // 1 = avanzando, -1 = retrocediendo (para la animación de slide)
  const actual = pasos[paso]
  const esUltimo = paso === pasos.length - 1

  const ir = (nuevoPaso) => {
    setDir(nuevoPaso > paso ? 1 : -1)
    setPaso(nuevoPaso)
  }

  return (
    <div className="hero" style={{ height: '100dvh', borderRadius: 0, padding: 'calc(env(safe-area-inset-top, 0px) + 18px) 26px calc(26px + env(safe-area-inset-bottom, 0px))', display: 'flex', flexDirection: 'column', maxWidth: 430, margin: '0 auto' }}>
      <style>{`
        @keyframes onbSlideIn { from { opacity:0; transform: translateX(var(--slideFrom)); } to { opacity:1; transform: translateX(0); } }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>{paso + 1} de {pasos.length}</span>
        {!esUltimo && <button onClick={onFinish} style={{ fontSize: 15, color: 'var(--text-secondary)', fontWeight: 700, padding: '10px 4px' }}>Saltar</button>}
      </div>

      <div key={paso} style={{
        flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center',
        '--slideFrom': dir > 0 ? '28px' : '-28px', animation: 'onbSlideIn 0.35s cubic-bezier(.22,1,.36,1) both'
      }}>
        <div style={{ width: 84, height: 84, borderRadius: 28, marginBottom: 30, background: 'rgba(232,185,95,0.14)', border: '1.5px solid rgba(232,185,95,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 40px -6px rgba(232,185,95,0.45)' }}>
          <svg width="38" height="38" fill="none" stroke="#EBC77F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d={actual.icon} /></svg>
        </div>
        <h2 className="font-serif" style={{ fontSize: 36, color: 'var(--text-primary)', marginBottom: 14, lineHeight: 1.08, letterSpacing: '-0.01em' }}>{actual.titulo}</h2>
        <p style={{ fontSize: 17, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 340 }}>{actual.desc}</p>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'flex-start', gap: 4, marginBottom: 18, marginLeft: -6 }}>
          {pasos.map((_, i) => (
            <button key={i} onClick={() => ir(i)} aria-label={`Ir al paso ${i + 1}`} style={{ padding: '10px 6px' }}>
              <div style={{ width: i === paso ? 26 : 8, height: 8, borderRadius: 999, background: i === paso ? 'var(--gold)' : 'rgba(255,255,255,0.26)', transition: 'all 0.3s' }} />
            </button>
          ))}
        </div>
        <button className="btn-gold" onClick={() => (esUltimo ? onFinish() : ir(paso + 1))}>
          {esUltimo ? <>Entrar a MAKO <Check size={20} strokeWidth={2.6} /></> : <>Siguiente <ArrowRight size={19} strokeWidth={2.4} /></>}
        </button>
      </div>
    </div>
  )
}
