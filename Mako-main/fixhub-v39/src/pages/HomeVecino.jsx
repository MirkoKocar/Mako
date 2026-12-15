import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, ClipboardList, Megaphone, MessageSquare, Clock, Phone, ChevronRight, Building2 } from 'lucide-react'
import { supabase } from '../supabase'
import { Card, AccentCard, FaseBadge, SkeletonCard, NotifBanner, ActionBtn, Tracker } from '../components/Palace'

function getSaludo() {
  const h = new Date().getHours()
  if (h >= 6 && h < 13) return 'Buenos días'
  if (h >= 13 && h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

// Etapa de cada fase para el seguimiento de 3 pasos: Reportado / En curso / Resuelto
const PASO = { pendiente_admin: 0, info_solicitada: 0, rechazado: 0, derivado: 1, en_camino: 1, finalizado_proveedor: 2, cerrado: 2 }
const COLOR_FASE = (f) => ['pendiente_admin','info_solicitada','rechazado'].includes(f) ? 'var(--red)' : ['derivado','en_camino'].includes(f) ? 'var(--yellow)' : 'var(--green)'

export default function HomeVecino({ user }) {
  const navigate = useNavigate()
  const [avisos, setAvisos] = useState([])
  const [anuncios, setAnuncios] = useState([])
  const [emergencias, setEmergencias] = useState([])
  const [loading, setLoading] = useState(true)
  const [notif, setNotif] = useState(null)

  useEffect(() => {
    const fetch = async () => {
      const ahora = new Date().toISOString()
      const [avRes, anRes, emRes] = await Promise.all([
        supabase.from('avisos').select('*').eq('vecino_id', user.id).order('created_at', { ascending: false }).limit(3),
        supabase.from('anuncios').select('*').eq('edificio_id', user.edificio.id).lte('fecha_publicacion', ahora).order('created_at', { ascending: false }).limit(2),
        supabase.from('emergencias').select('*').eq('edificio_id', user.edificio.id).limit(4),
      ])
      setAvisos(avRes.data || [])
      setAnuncios(anRes.data || [])
      setEmergencias(emRes.data || [])
      setLoading(false)
    }
    fetch()
    const channel = supabase.channel(`notif-${user.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'avisos', filter: `vecino_id=eq.${user.id}` },
        payload => {
          const labels = { info_solicitada: 'El administrador pidió más información', rechazado: 'Reporte rechazado', derivado: 'Autorizado y enviado al proveedor', en_camino: 'Proveedor en camino', finalizado_proveedor: 'Trabajo finalizado — falta tu confirmación', cerrado: 'Reporte cerrado', privado: 'El administrador te pasó el contacto de un proveedor' }
          if (labels[payload.new.fase] && payload.new.fase !== payload.old?.fase) {
            setNotif(labels[payload.new.fase])
            setTimeout(() => setNotif(null), 5000)
          }
          setAvisos(prev => prev.map(a => a.id === payload.new.id ? payload.new : a))
        })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [user.id])

  const principal = avisos[0]
  const resto = avisos.slice(1)

  return (
    <div className="page page-enter">
      {notif && <NotifBanner message={notif} onClose={() => setNotif(null)} />}

      <div className="hero">
        <p className="hero-eyebrow">{getSaludo()}</p>
        <h1 className="hero-title">{user.nombre.split(' ')[0]}</h1>
        <div className="hero-chip"><Building2 size={15} strokeWidth={2} /><span>Depto {user.departamento} · {user.edificio.nombre}</span></div>
      </div>

      <div className="overlap sec" style={{ paddingBottom: 24 }}>
        <button className="cta-card card-press" onClick={() => navigate('/aviso')}>
          <span className="cta-ico"><Plus size={26} strokeWidth={2.4} /></span>
          <span style={{ flex: 1 }}>
            <span className="cta-t" style={{ display: 'block' }}>Reportar un problema</span>
            <span className="cta-s" style={{ display: 'block' }}>Sumá una foto y le llega al administrador</span>
          </span>
          <ChevronRight size={22} strokeWidth={2.4} style={{ opacity: 0.6, flexShrink: 0 }} />
        </button>
      </div>

      {/* Reporte más reciente, con su seguimiento */}
      <div className="sec">
        <div className="sec-head">
          <h2 className="sec-title">{principal ? 'Tu último reporte' : 'Tus reportes'}</h2>
          {avisos.length > 0 && <button className="sec-link" onClick={() => navigate('/avisos')}>Ver todos</button>}
        </div>
        {loading ? (
          <SkeletonCard lines={3} />
        ) : !principal ? (
          <Card style={{ textAlign: 'center', padding: '26px 20px' }}>
            <p style={{ fontSize: 16, color: 'var(--text-primary)', fontWeight: 700 }}>Todavía no reportaste nada</p>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 5 }}>Cuando algo falle en el edificio, lo cargás acá y lo seguís paso a paso.</p>
          </Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Card onClick={() => navigate(`/chat/${principal.id}`)} style={{ padding: '18px 18px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 18 }}>
                <p style={{ fontSize: 17, color: 'var(--text-primary)', fontWeight: 700, lineHeight: 1.25, flex: 1, minWidth: 0 }}>{principal.titulo}</p>
                <FaseBadge fase={principal.fase} />
              </div>
              <Tracker paso={PASO[principal.fase] ?? 0} cerrado={principal.fase === 'cerrado'} />
            </Card>
            {resto.map(a => (
              <AccentCard key={a.id} onClick={() => navigate(`/chat/${a.id}`)} accentColor={COLOR_FASE(a.fase)} style={{ padding: '14px 16px 14px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <p style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 700, flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.titulo}</p>
                  <FaseBadge fase={a.fase} />
                </div>
              </AccentCard>
            ))}
          </div>
        )}
      </div>

      {/* Novedades del edificio */}
      {anuncios.length > 0 && (
        <div className="sec">
          <div className="sec-head">
            <h2 className="sec-title">Novedades del edificio</h2>
            <button className="sec-link" onClick={() => navigate('/tablon')}>Ver tablón</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {anuncios.map(a => (
              <AccentCard key={a.id} accentColor={a.prioridad === 'urgente' ? 'var(--red)' : 'var(--gold)'}>
                <p style={{ fontSize: 15.5, color: 'var(--text-primary)', fontWeight: 700 }}>{a.titulo}</p>
                <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.5 }}>{a.contenido}</p>
              </AccentCard>
            ))}
          </div>
        </div>
      )}

      {/* Accesos */}
      <div className="sec">
        <h2 className="sec-title" style={{ marginBottom: 12 }}>Accesos</h2>
        <div className="grid-2">
          <ActionBtn icon={Clock} label="En curso" sub="Seguí cada reporte" onClick={() => navigate('/avisos', { state: { filtro: 'En curso' } })} />
          <ActionBtn icon={ClipboardList} label="Mis avisos" sub="Historial completo" onClick={() => navigate('/avisos')} />
          <ActionBtn icon={Megaphone} label="Tablón" sub="Novedades" onClick={() => navigate('/tablon')} />
          <ActionBtn icon={MessageSquare} label="Administración" sub="Mensaje privado" onClick={() => navigate('/chat-admin')} />
        </div>
      </div>

      {/* Emergencias */}
      {emergencias.length > 0 && (
        <div className="sec">
          <h2 className="sec-title" style={{ marginBottom: 12 }}>Emergencias</h2>
          <div className="grid-2" style={{ '--gap': '10px' }}>
            {emergencias.map(e => (
              <a key={e.id} href={`tel:${e.telefono}`} className="card-shadow card-press" style={{ display: 'flex', alignItems: 'center', gap: 11, textDecoration: 'none', borderRadius: 18, padding: '13px 14px' }}>
                <span style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--danger-bg)', color: 'var(--danger-fg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Phone size={18} strokeWidth={2} /></span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, color: 'var(--text-primary)', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.nombre}</span>
                  <span style={{ display: 'block', fontSize: 14, color: 'var(--danger-fg)', fontWeight: 700 }}>{e.telefono}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      <div style={{ textAlign: 'center' }}>
        <button onClick={() => navigate('/guia')} className="btn-link">Ver la guía de MAKO</button>
      </div>
    </div>
  )
}
