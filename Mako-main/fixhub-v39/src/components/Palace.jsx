import React, { useEffect, useState, useRef, useContext, createContext } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Home, Plus, ClipboardList, Wrench, Settings, ChevronRight,
  LayoutDashboard, BarChart3, MoreHorizontal,
  MessageSquare, Calendar, History,
  ChevronLeft, X, Send, Check, Bell, Phone, LogOut,
  Building2, Users, Trash2, Shield, Sun, Moon, BellOff, Info, RefreshCw,
  Megaphone, CheckCheck, Camera, Image, Pencil, CornerUpLeft
} from 'lucide-react'

// Contexto para bloquear la navegación inferior mientras el usuario está
// en un paso crítico (ej: eligiendo proveedor de un aviso recién creado).
// Cualquier página puede tomar el lock con setNavLock({ locked:true, onBlockedAttempt: fn })
// y liberarlo con setNavLock({ locked:false, onBlockedAttempt:null }) al desmontarse.
export const NavLockContext = createContext({ locked:false, onBlockedAttempt:null, setNavLock:()=>{} })

export const PalaceFrame = () => null

// Los adornos (estrellas, rombos) se retiraron en el rediseño: se dejan como componentes vacíos
// para que las pantallas que todavía los importan sigan funcionando sin cambios.
export const OrnamentLine = () => null
export const DiamondRow = () => null

// Título de sección: oración normal, sin mayúsculas ni letras espaciadas
export const SectionLabel = ({children,style={}}) => (
  <p style={{fontSize:15,fontWeight:700,color:'var(--text-primary)',letterSpacing:'-0.005em',...style}}>{children}</p>
)

export const Card = ({children,style={},onClick}) => (
  <div onClick={onClick} className={`card-shadow${onClick?' card-press':''}`} style={{
    borderRadius:20,padding:'16px 17px',cursor:onClick?'pointer':'default',...style
  }}>{children}</div>
)

// Tarjeta con una barra de color a la izquierda (estado). La barra va adentro, con bordes redondeados.
export const AccentCard = ({children,style={},onClick,accentColor='rgba(224,176,94,0.6)'}) => (
  <div onClick={onClick} className={`card-shadow${onClick?' card-press':''}`} style={{
    position:'relative',borderRadius:20,padding:'15px 17px 15px 21px',
    cursor:onClick?'pointer':'default',overflow:'hidden',...style
  }}>
    <span aria-hidden="true" style={{position:'absolute',left:0,top:14,bottom:14,width:5,borderRadius:'0 5px 5px 0',background:accentColor}}/>
    {children}
  </div>
)

export const PrimaryBtn = ({children,onClick,disabled,style={}}) => (
  <button onClick={onClick} disabled={disabled} className="btn-gold" style={style}>{children}</button>
)

export const GhostBtn = ({children,onClick,style={}}) => (
  <button onClick={onClick} className="btn-outline" style={style}>{children}</button>
)

const TONOS = {
  danger:'tone-danger', ok:'tone-ok', warn:'tone-warn', info:'tone-info', violet:'tone-violet', neutral:'tone-neutral'
}
const Badge = ({tono,children}) => <span className={`badge ${TONOS[tono]||TONOS.neutral}`}>{children}</span>

export const StatusBadge = ({estado}) => {
  const map={nuevo:['danger','Nuevo'],en_curso:['warn','En curso'],resuelto:['ok','Resuelto']}
  const [t,label]=map[estado]||['neutral',estado]
  return <Badge tono={t}>{label}</Badge>
}

export const UrgenciaBadge = ({urgencia}) => {
  const map={baja:['ok','Baja'],media:['warn','Media'],alta:['danger','Alta']}
  const [t,label]=map[urgencia]||['neutral',urgencia]
  return <Badge tono={t}>{label}</Badge>
}

export const FaseBadge = ({fase}) => {
  const map={
    pendiente_admin:['warn','Esperando admin'], info_solicitada:['warn','Falta info'], rechazado:['danger','Rechazado'],
    derivado:['info','Derivado'], en_camino:['info','En camino'], finalizado_proveedor:['ok','Por confirmar'], cerrado:['ok','Cerrado'], privado:['violet','Por privado'],
  }
  const [t,label]=map[fase]||['neutral',fase||'—']
  return <Badge tono={t}>{label}</Badge>
}

export const SkeletonCard = ({lines=2}) => (
  <div className="card-shadow" style={{borderRadius:20,padding:'17px'}}>
    {Array.from({length:lines}).map((_,i)=>(
      <div key={i} className="skeleton" style={{height:14,width:i===0?'70%':'45%',marginBottom:i<lines-1?10:0}}/>
    ))}
  </div>
)

export const AnimCounter = ({value,color='var(--text-primary)',size=34}) => {
  const [display,setDisplay]=useState(0)
  useEffect(()=>{
    let start=0;const end=parseInt(value)||0
    if(!end){setDisplay(0);return}
    const step=Math.ceil(end/16)
    const timer=setInterval(()=>{start+=step;if(start>=end){setDisplay(end);clearInterval(timer)}else setDisplay(start)},35)
    return ()=>clearInterval(timer)
  },[value])
  return <p className="font-serif" style={{fontSize:size,color,lineHeight:1}}>{display}</p>
}

// Encabezado de las pantallas internas: navy con fachada, título a la izquierda, volver como botón redondo
export const PageHeader = ({title,subtitle,onBack,extra}) => (
  <div className="ph">
    {onBack&&(
      <button onClick={onBack} className="ph-back" aria-label="Volver">
        <ChevronLeft size={20} strokeWidth={2.2}/>
      </button>
    )}
    <h1 className="ph-title">{title}</h1>
    {subtitle&&<p className="ph-sub">{subtitle}</p>}
    {extra&&<div style={{marginTop:12}}>{extra}</div>}
  </div>
)

// Botón de acceso rápido. Con "icon" (componente de lucide) muestra el ícono en una pastilla dorada.
export const ActionBtn = ({label,sub,onClick,accent=false,icon:Icon,badge}) => (
  <button onClick={onClick} className="tile card-press" style={accent?{background:'var(--gold-faint)',borderColor:'var(--gold-dim)'}:undefined}>
    {Icon&&<span className="tile-ico"><Icon size={21} strokeWidth={1.9}/></span>}
    <span>
      <span className="tile-t" style={{display:'block'}}>{label}</span>
      {sub&&<span className="tile-s" style={{display:'block'}}>{sub}</span>}
    </span>
    {badge>0&&<span className="tile-dot">{badge}</span>}
  </button>
)

// Seguimiento de un reporte en 3 pasos. "paso" es 0, 1 o 2; si "cerrado" está activo, el último queda completo.
export const Tracker = ({paso=0,labels=['Reportado','En curso','Resuelto'],cerrado=false}) => (
  <div className="track" role="img" aria-label={`Etapa: ${labels[Math.min(paso,labels.length-1)]}`}>
    {labels.map((l,i)=>{
      const done = i<paso || (cerrado && i===paso)
      const now = i===paso && !cerrado
      return (
        <div key={l} className={`track-step${done?' done':''}${now?' now':''}`}>
          <span className="track-dot">{done&&<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>}</span>
          <span className="track-l">{l}</span>
        </div>
      )
    })}
  </div>
)

const navConfigs = {
  vecino:[
    {path:'/',         label:'Inicio',    Icon:Home},
    {path:'/aviso',    label:'Reportar',  Icon:Plus},
    {path:'/avisos',   label:'Avisos',    Icon:ClipboardList},
    {path:'/tablon',   label:'Tablón',    Icon:Megaphone},
    {path:'/config',   label:'Ajustes',   Icon:Settings},
  ],
  admin:[
    {path:'/',                  label:'Panel',    Icon:LayoutDashboard},
    {path:'/admin/avisos',      label:'Avisos',   Icon:ClipboardList},
    {path:'/admin/proveedores', label:'Servicios',Icon:Wrench},
    {path:'/admin/stats',       label:'Métricas', Icon:BarChart3},
    {path:'/admin/mas',         label:'Más',      Icon:MoreHorizontal},
  ],
  proveedor:[
    {path:'/',                    label:'Inicio',   Icon:Home},
    {path:'/proveedor/mensajes',  label:'Mensajes', Icon:MessageSquare},
    {path:'/proveedor/agenda',    label:'Agenda',   Icon:Calendar},
    {path:'/proveedor/historial', label:'Historial',Icon:History},
    {path:'/config',              label:'Ajustes',  Icon:Settings},
  ]
}

export const BottomNav = ({rol='vecino'}) => {
  const navigate=useNavigate()
  const location=useLocation()
  const { locked, onBlockedAttempt } = useContext(NavLockContext)
  const items=navConfigs[rol]||navConfigs.vecino

  const handleNavClick = (path) => {
    if (locked) { onBlockedAttempt?.(); return }
    navigate(path)
  }

  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      <div style={{display:'flex',justifyContent:'space-around',alignItems:'flex-start'}}>
        {items.map(({path,label,Icon})=>{
          const active=location.pathname===path
          return (
            <button key={path} onClick={()=>handleNavClick(path)} className={`nav-item${active?' on':''}`}
              aria-current={active?'page':undefined}
              style={{opacity:(locked&&!active)?0.4:1}}>
              <span className="nav-pill"><Icon size={21} strokeWidth={active?2.2:1.8}/></span>
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export const NotifBanner = ({message, onClose}) => (
  <div className="slide-down" role="status" style={{
    position:'sticky', top:0, zIndex:200, padding:'13px 18px',
    background:'var(--bg-card)', backdropFilter:'blur(20px)',
    borderBottom:'1px solid var(--border-strong)', boxShadow:'var(--shadow-pop)',
    display:'flex', justifyContent:'space-between', alignItems:'center', gap:10
  }}>
    <div style={{display:'flex', alignItems:'center', gap:10}}>
      <div style={{width:9, height:9, borderRadius:'50%', background:'var(--gold)', flexShrink:0, boxShadow:'0 0 10px rgba(224,176,94,0.7)'}}/>
      <p style={{fontSize:14.5, color:'var(--text-primary)', fontWeight:600}}>{message}</p>
    </div>
    <button onClick={onClose} aria-label="Cerrar" style={{color:'var(--text-muted)', padding:'4px 8px'}}><X size={18}/></button>
  </div>
)

export { Home, Plus, ClipboardList, Wrench, Settings, LayoutDashboard, BarChart3, MoreHorizontal, MessageSquare, Calendar, History, ChevronLeft, ChevronRight, X, Send, Check, Bell, Phone, LogOut, Building2, Users, Trash2, Shield, Sun, Moon, BellOff, Info, RefreshCw, Megaphone, CheckCheck, Camera, Image, Pencil, CornerUpLeft }
