import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, History, MapPin, ChevronRight } from 'lucide-react'
import { supabase } from '../supabase'
import { AccentCard, Card, FaseBadge, AnimCounter, ActionBtn } from '../components/Palace'

export default function HomeProveedor({ user }) {
  const navigate = useNavigate()
  const [disponible, setDisponible] = useState(user.disponible ?? true)
  const [activos, setActivos] = useState([])
  const [stats, setStats] = useState({ total: 0, completados: 0, pendientes: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data, error } = await supabase.from('avisos').select('*, vecinos(nombre,departamento)')
          .eq('proveedor_id', user.id).order('created_at', { ascending: false })
        if (error) throw error
        const todos = data || []
        const abiertos = todos.filter(a => ['derivado', 'en_camino', 'finalizado_proveedor'].includes(a.fase))
        abiertos.sort((x, y) => (x.fase === 'derivado' ? 0 : 1) - (y.fase === 'derivado' ? 0 : 1))
        setActivos(abiertos.slice(0, 10))
        setStats({ total: todos.length, completados: todos.filter(a => ['finalizado_proveedor', 'cerrado'].includes(a.fase)).length, pendientes: todos.filter(a => ['derivado', 'en_camino'].includes(a.fase)).length })
      } catch (err) {
        console.error('Error cargando avisos del proveedor:', err)
      }
      setLoading(false)
    }
    fetch()
    const ch = supabase.channel(`prov-avisos-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'avisos', filter: `proveedor_id=eq.${user.id}` }, () => fetch())
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [user.id])

  const toggleDisponible = async () => {
    const next = !disponible
    setDisponible(next)
    try {
      const { error } = await supabase.from('proveedores').update({ disponible: next }).eq('id', user.id)
      if (error) throw error
    } catch (err) {
      setDisponible(!next) // revertir si no se pudo guardar
    }
  }

  return (
    <div className="page page-enter">
      <div className="hero">
        <p className="hero-eyebrow">{user.especialidad}</p>
        <h1 className="hero-title" style={{ fontSize: 32 }}>{user.nombre}</h1>
        <div className="hero-chip"><MapPin size={15} strokeWidth={2} /><span>{user.edificio.nombre}</span></div>
      </div>

      {/* Disponibilidad */}
      <div className="overlap sec" style={{ paddingBottom: 18 }}>
        <button onClick={toggleDisponible} role="switch" aria-checked={disponible} className="card-shadow card-press" style={{ width: '100%', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, borderRadius: 22, padding: '16px 18px', boxShadow: 'var(--shadow-card), 0 20px 36px -22px rgba(15,27,61,0.4)' }}>
          <div>
            <p style={{ fontSize: 17, fontWeight: 800, color: disponible ? 'var(--green)' : 'var(--red)' }}>{disponible ? 'Disponible' : 'No disponible'}</p>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 2, fontWeight: 500 }}>{disponible ? 'Estás recibiendo solicitudes' : 'No te llegan solicitudes'}</p>
          </div>
          <span style={{ width: 54, height: 32, borderRadius: 999, background: disponible ? 'var(--green)' : 'var(--border-strong)', position: 'relative', transition: 'background 0.25s', flexShrink: 0 }}>
            <span style={{ width: 26, height: 26, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: disponible ? 25 : 3, transition: 'left 0.25s', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }} />
          </span>
        </button>
      </div>

      {/* Números */}
      <div className="sec">
        <div className="stats">
          {[{ label: 'Total', value: stats.total, color: 'var(--text-primary)' }, { label: 'Pendientes', value: stats.pendientes, color: 'var(--yellow)' }, { label: 'Completados', value: stats.completados, color: 'var(--green)' }].map(s => (
            <div key={s.label} className="stat">
              <AnimCounter value={s.value} color={s.color} size={36} />
              <p className="stat-l">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="sec">
        <div className="grid-2">
          <ActionBtn icon={Calendar} label="Mi agenda" sub="Trabajos programados" onClick={() => navigate('/proveedor/agenda')} />
          <ActionBtn icon={History} label="Historial" sub="Trabajos completados" onClick={() => navigate('/proveedor/historial')} />
        </div>
      </div>

      {/* Trabajos activos */}
      <div className="sec">
        <div className="sec-head"><h2 className="sec-title">Trabajos activos</h2></div>
        {loading ? (
          <p style={{ fontSize: 14, color: 'var(--text-faint)', textAlign: 'center', padding: '20px 0' }}>Cargando…</p>
        ) : activos.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '26px 20px' }}>
            <p style={{ fontSize: 16, color: 'var(--text-primary)', fontWeight: 700 }}>Sin trabajos activos</p>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 5 }}>Cuando te asignen uno, aparece acá.</p>
          </Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {activos.map(a => (
              <AccentCard key={a.id} onClick={() => navigate(`/proveedor/chat/${a.id}`)}
                accentColor={a.fase === 'derivado' ? 'var(--red)' : a.fase === 'en_camino' ? 'var(--yellow)' : 'var(--green)'}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <p style={{ fontSize: 15.5, color: 'var(--text-primary)', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.titulo}</p>
                  <FaseBadge fase={a.fase} />
                </div>
                <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 4, fontWeight: 500 }}>{a.categoria} · Depto {a.vecinos?.departamento}{a.urgencia === 'alta' ? ' · Urgente' : ''}</p>
                {a.fase === 'derivado' && <p style={{ fontSize: 14, color: 'var(--danger-fg)', fontWeight: 700, marginTop: 7, display: 'flex', alignItems: 'center', gap: 4 }}>Esperando tu respuesta <ChevronRight size={16} strokeWidth={2.4} /></p>}
              </AccentCard>
            ))}
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center' }}>
        <button onClick={() => navigate('/guia')} className="btn-link">Ver la guía de MAKO</button>
      </div>
    </div>
  )
}
