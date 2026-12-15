import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Wrench, Receipt, LayoutGrid, Building2, ChevronRight } from 'lucide-react'
import { supabase } from '../supabase'
import { AccentCard, Card, FaseBadge, SkeletonCard, AnimCounter, ActionBtn } from '../components/Palace'
import AutorizarCard from '../components/AutorizarCard'

export default function HomeAdmin({ user, onCambiarEdificio }) {
  const navigate = useNavigate()
  const [avisos, setAvisos] = useState([])
  const [stats, setStats] = useState({ nuevo:0, en_curso:0, resuelto:0, promedioDias:0 })
  const [reservas, setReservas] = useState([])
  const [recordatorios, setRecordatorios] = useState([])
  const [loading, setLoading] = useState(true)
  const [pendientes, setPendientes] = useState([])
  const [recarga, setRecarga] = useState(0)

  // Refrescar en vivo cuando llega un reporte nuevo o cambia uno
  useEffect(() => {
    const ch = supabase.channel(`admin-avisos-${user.edificio.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'avisos', filter: `edificio_id=eq.${user.edificio.id}` }, () => setRecarga(n => n + 1))
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [user.edificio.id])

  useEffect(() => {
    const fetch = async () => {
      const [avRes, resRes, recRes] = await Promise.all([
        supabase.from('avisos').select('*, vecinos(nombre,departamento)').eq('edificio_id', user.edificio.id).order('created_at', { ascending:false }),
        supabase.from('reservas').select('*').eq('edificio_id', user.edificio.id).eq('estado','confirmada').order('fecha', { ascending:true }).limit(3),
        supabase.from('recordatorios').select('*').eq('edificio_id', user.edificio.id).eq('completado',false).order('fecha', { ascending:true }).limit(3),
      ])
      const av = avRes.data || []
      setPendientes(av.filter(a => a.fase === 'pendiente_admin').reverse())
      const resueltos = av.filter(a => a.estado==='resuelto')
      let promedioDias = 0
      if (resueltos.length > 0) {
        const total = resueltos.reduce((s,a) => s+(new Date(a.updated_at||a.created_at)-new Date(a.created_at))/86400000, 0)
        promedioDias = Math.round(total/resueltos.length*10)/10
      }
      setAvisos(av.slice(0, 4))
      setStats({ nuevo:av.filter(a=>a.fase==='pendiente_admin' || a.fase==='info_solicitada').length, en_curso:av.filter(a=>a.estado==='en_curso').length, resuelto:av.filter(a=>a.estado==='resuelto').length, promedioDias })
      setReservas(resRes.data || [])
      setRecordatorios(recRes.data || [])
      setLoading(false)
    }
    fetch()
  }, [user.edificio.id, recarga])

  return (
    <div className="page page-enter">
      <div className="hero">
        <p className="hero-eyebrow">Panel de administración</p>
        <h1 className="hero-title" style={{ fontSize: 31 }}>{user.edificio.nombre}</h1>
        {onCambiarEdificio && (
          <button onClick={onCambiarEdificio} className="hero-chip" style={{ cursor: 'pointer' }}>
            <Building2 size={15} strokeWidth={2} /><span>Mis edificios</span><ChevronRight size={15} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* Números del edificio en una sola tarjeta */}
      <div className="overlap sec" style={{ paddingBottom: 22 }}>
        <div className="stats">
          {[{ label: 'Por autorizar', value: stats.nuevo, color: 'var(--red)' }, { label: 'En curso', value: stats.en_curso, color: 'var(--yellow)' }, { label: 'Resueltos', value: stats.resuelto, color: 'var(--green)' }].map(s => (
            <div key={s.label} className="stat">
              <AnimCounter value={s.value} color={s.color} size={38} />
              <p className="stat-l">{s.label}</p>
            </div>
          ))}
        </div>
        {stats.promedioDias > 0 && (
          <p style={{ fontSize: 14, color: 'var(--text-muted)', textAlign: 'center', marginTop: 12, fontWeight: 500 }}>
            Resolución promedio: <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{stats.promedioDias} días</strong>
          </p>
        )}
      </div>

      {/* Filtro del administrador: reportes que esperan tu OK */}
      {pendientes.length > 0 && (
        <div className="sec">
          <div className="sec-head"><h2 className="sec-title">Esperan tu autorización ({pendientes.length})</h2></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {pendientes.slice(0, 5).map(a => (
              <AutorizarCard key={a.id} aviso={a} edificio={user.edificio} onCambio={() => setRecarga(n => n + 1)} />
            ))}
            {pendientes.length > 5 && <button className="btn-link" onClick={() => navigate('/admin/avisos')}><strong>Ver los {pendientes.length - 5} restantes</strong></button>}
          </div>
        </div>
      )}

      {/* Recordatorios */}
      {recordatorios.length > 0 && (
        <div className="sec">
          <div className="sec-head"><h2 className="sec-title">Mantenimiento pendiente</h2></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {recordatorios.map(r => {
              const dias = Math.ceil((new Date(r.fecha) - new Date()) / 86400000)
              const color = dias <= 7 ? 'var(--red)' : dias <= 30 ? 'var(--yellow)' : 'var(--gold)'
              return (
                <AccentCard key={r.id} accentColor={color} onClick={() => navigate('/admin/recordatorios')} style={{ padding: '14px 16px 14px 20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <p style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 700 }}>{r.tipo}</p>
                    <span style={{ fontSize: 14, color, fontWeight: 800 }}>{dias <= 0 ? 'Vencido' : `en ${dias} d`}</span>
                  </div>
                </AccentCard>
              )
            })}
          </div>
        </div>
      )}

      {/* Gestión */}
      <div className="sec">
        <h2 className="sec-title" style={{ marginBottom: 12 }}>Gestión</h2>
        <div className="grid-2">
          <ActionBtn icon={ClipboardList} label="Todos los avisos" sub="Gestionar reportes" onClick={() => navigate('/admin/avisos')} />
          <ActionBtn icon={Wrench} label="Proveedores" sub="Rankings y perfiles" onClick={() => navigate('/admin/proveedores')} />
          <ActionBtn icon={Receipt} label="Gastos" sub="Para expensas y consejo" onClick={() => navigate('/admin/historial')} />
          <ActionBtn icon={LayoutGrid} label="Más opciones" sub="Tablón, votaciones…" onClick={() => navigate('/admin/mas')} />
        </div>
      </div>

      {/* Reservas */}
      {reservas.length > 0 && (
        <div className="sec">
          <div className="sec-head"><h2 className="sec-title">Reservas próximas</h2></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {reservas.map(r => (
              <Card key={r.id} style={{ padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: 15, color: 'var(--text-primary)', fontWeight: 700 }}>{r.espacio_nombre}</p>
                    <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 2, fontWeight: 500 }}>Depto {r.departamento} · {r.hora}</p>
                  </div>
                  <p style={{ fontSize: 14, color: 'var(--gold-ink)', fontWeight: 700, flexShrink: 0 }}>{new Date(r.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Avisos recientes */}
      <div className="sec">
        <div className="sec-head">
          <h2 className="sec-title">Avisos recientes</h2>
          <button className="sec-link" onClick={() => navigate('/admin/avisos')}>Ver todos</button>
        </div>
        {loading ? <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}><SkeletonCard /><SkeletonCard lines={1} /></div> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {avisos.map(a => (
              <AccentCard key={a.id} onClick={() => navigate(`/admin/aviso/${a.id}`)}
                accentColor={a.estado === 'nuevo' ? 'var(--red)' : a.estado === 'en_curso' ? 'var(--yellow)' : 'var(--green)'}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 15.5, color: 'var(--text-primary)', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.titulo}</p>
                    <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 3, fontWeight: 500 }}>{a.vecinos?.nombre} · Depto {a.vecinos?.departamento}</p>
                  </div>
                  <FaseBadge fase={a.fase} />
                </div>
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
