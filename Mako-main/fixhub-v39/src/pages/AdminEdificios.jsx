import React, { useState } from 'react'
import { supabase } from '../supabase'
import { Building2, Plus, ChevronRight, LogOut, DoorOpen } from 'lucide-react'

export default function AdminEdificios({ session, onSelectEdificio, onLogout, onSalirDelEdificio }) {
  const { edificios = [], pin } = session
  const [agregando, setAgregando] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [lista, setLista] = useState(edificios)

  const handleAgregar = async () => {
    const cod = codigo.trim().toUpperCase()
    if (!cod) { setError('Ingresá el código del edificio.'); return }
    setLoading(true); setError('')

    try {
      // No hace falta comparar el PIN acá: las reglas de seguridad del
      // servidor (RLS) solo devuelven el edificio si su PIN coincide con el
      // de tu sesión — si no coincide, esta consulta simplemente no trae
      // nada, sin exponer nunca el PIN real al navegador.
      const { data, error: e } = await supabase.rpc('fh_agregar_edificio_admin', { p_codigo: cod })
      if (e) throw e
      if (!data?.length) { setError('Código incorrecto o el PIN no coincide con ese edificio.'); setLoading(false); return }

      const edif = data[0]
      if (lista.find(x => x.id === edif.id)) { setError('Ya tenés ese edificio agregado.'); setLoading(false); return }

      setLista(prev => [...prev, edif])
      setCodigo(''); setAgregando(false)
    } catch (err) {
      setError('No se pudo verificar el código. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', position: 'relative', overflow: 'hidden', fontFamily: "'DM Sans', sans-serif" }}>

      <div className="hero" style={{ padding: 'calc(env(safe-area-inset-top, 0px) + 30px) 22px 40px', marginBottom: 22 }}>
        <p className="hero-eyebrow">Panel de administración</p>
        <h1 className="hero-title">Mis edificios</h1>
        <div className="hero-chip"><Building2 size={15} strokeWidth={2} /><span>{lista.length} edificio{lista.length !== 1 ? 's' : ''} bajo tu gestión</span></div>
      </div>

      <div style={{ position: 'relative', zIndex: 1, padding: '0 18px 32px' }}>

        {/* Lista de edificios */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}>
          {lista.map((edif, i) => (
            <button
              key={edif.id}
              onClick={() => onSelectEdificio(edif)}
              className="fade-up"
              style={{
                animationDelay: `${i * 0.08}s`, opacity: 0,
                width: '100%', textAlign: 'left', cursor: 'pointer',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 22, padding: '16px 18px',
                display: 'flex', alignItems: 'center', gap: 14,
                boxShadow: 'var(--shadow-card)',
                position: 'relative', overflow: 'hidden',
              }}
            >

              {/* Ícono edificio */}
              <div style={{
                width: 48, height: 48, borderRadius: 16, flexShrink: 0,
                background: 'var(--gold-faint)',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <Building2 size={23} color="var(--gold-ink)" strokeWidth={1.8}/>
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="font-serif" style={{ fontSize: 20, color: 'var(--text-primary)', marginBottom: 3, lineHeight: 1.2 }}>{edif.nombre}</p>
                {edif.direccion && <p style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{edif.direccion}</p>}
                <p style={{ fontSize: 13, color: 'var(--gold-ink)', fontWeight: 700, marginTop: 4 }}>{edif.codigo_acceso}</p>
              </div>

              {/* Flecha */}
              <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(224,176,94,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <ChevronRight size={18} color="var(--gold-ink)" strokeWidth={2.2}/>
              </div>
            </button>
          ))}
        </div>

        {/* Botón agregar edificio */}
        {!agregando ? (
          <button
            onClick={() => setAgregando(true)}
            className="fade-up-3"
            style={{
              width: '100%', padding: '14px', borderRadius: 999,
              background: 'var(--gold-faint)',
              border: '1px dashed rgba(224,176,94,0.35)',
              color: 'var(--gold)', fontSize: 13, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              letterSpacing: '0.03em'
            }}
          >
            <Plus size={16} strokeWidth={2}/> Agregar otro edificio
          </button>
        ) : (
          <div className="scale-in" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20, padding: '20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', letterSpacing: '0.08em', fontWeight: 600 }}>Código del nuevo edificio</p>
            <input
              value={codigo}
              onChange={e => { setCodigo(e.target.value.toUpperCase()); setError('') }}
              onKeyDown={e => e.key === 'Enter' && handleAgregar()}
              placeholder="EDIFICIO2"
              autoFocus
              style={{
                width: '100%', background: 'var(--input-bg)', border: '1px solid var(--input-border)',
                borderRadius: 999, padding: '12px 20px', color: 'var(--text-primary)',
                fontSize: 15, fontWeight: 700, letterSpacing: '0.1em', textAlign: 'center',
                fontFamily: "'DM Sans',sans-serif"
              }}
            />
            {error && <p style={{ color: 'var(--red)', fontSize: 11, textAlign: 'center', fontWeight: 500 }}>{error}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => { setAgregando(false); setCodigo(''); setError('') }} style={{ flex: 1, padding: '12px', borderRadius: 999, background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-muted)', fontWeight: 600, fontSize: 13 }}>Cancelar</button>
              <button onClick={handleAgregar} disabled={loading || !codigo.trim()} style={{ flex: 2, padding: '12px', borderRadius: 999, background: codigo.trim() ? 'linear-gradient(135deg,#E0B05E,#C9923A)' : 'var(--bg-card)', border: 'none', color: codigo.trim() ? '#0A1428' : 'var(--text-muted)', fontWeight: 700, fontSize: 13, opacity: loading ? 0.6 : 1 }}>
                {loading ? 'Verificando...' : 'Agregar'}
              </button>
            </div>
          </div>
        )}

        {/* Salir del edificio (sin cerrar sesión real) */}
        {onSalirDelEdificio && (
          <button onClick={onSalirDelEdificio} style={{ width: '100%', marginTop: 20, padding: '12px', borderRadius: 999, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
            <DoorOpen size={13} strokeWidth={2}/> Salir del edificio
          </button>
        )}

        {/* Cerrar sesión */}
        <button onClick={onLogout} style={{ width: '100%', marginTop: 10, padding: '12px', borderRadius: 999, background: 'transparent', border: '1px solid rgba(248,113,113,0.2)', color: 'rgba(248,113,113,0.5)', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
          <LogOut size={13} strokeWidth={2}/> Cerrar sesión
        </button>

      </div>
    </div>
  )
}
