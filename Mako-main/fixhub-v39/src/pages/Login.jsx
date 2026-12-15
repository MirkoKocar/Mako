import React, { useState, useRef, useEffect } from 'react'
import { supabase } from '../supabase'
import { validarNombre } from '../lib/validar'
import { AccessShell } from '../components/Brand'
import { Building2, KeyRound, ArrowRight, AlertCircle, ChevronLeft } from 'lucide-react'

function parseInput(raw) {
  const upper = raw.trim().toUpperCase()
  if (upper === 'INFRA') return { rol: 'infra', codigo: '' }
  if (upper.startsWith('VEC-')) return { rol: 'vecino', codigo: upper.slice(4) }
  if (upper.startsWith('ADM-')) return { rol: 'admin', codigo: upper.slice(4) }
  if (upper.startsWith('PRO-')) return { rol: 'proveedor', codigo: upper.slice(4) }
  return null
}

const rolColors = { vecino: '#34d399', admin: '#fbbf24', proveedor: '#60a5fa' }
const rolLabels = { vecino: 'Vecino', admin: 'Administrador', proveedor: 'Proveedor' }

export default function Login({ onLogin, authUserId }) {
  const [step, setStep]       = useState(1)
  const [input, setInput]     = useState('')
  const [pin, setPin]         = useState('')
  const [nombre, setNombre]   = useState('')
  const [tipoUnidad, setTipoUnidad] = useState('depto') // 'depto' | 'lote' | 'otro'
  const [piso, setPiso]       = useState('')
  const [letraUnidad, setLetraUnidad] = useState('')
  const [lote, setLote]       = useState('')
  const [otroUnidad, setOtroUnidad] = useState('')
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const [parsed, setParsed]   = useState(null)
  const [edificio, setEdificio] = useState(null)
  const inputRef = useRef(null)

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 80) }, [step])

  // STEP 1: validar código de acceso
  const handleCode = async () => {
    const p = parseInput(input)
    if (!p) { setError('Usá VEC-, ADM-, PRO- o el código especial'); return }

    if (p.rol === 'infra') {
      setLoading(true); setError('')
      try {
        const { data: esInfra, error: e } = await supabase.rpc('fh_es_infra')
        if (e) { setError('No se pudo verificar el acceso. Probá de nuevo.'); setLoading(false); return }
        if (!esInfra) { setError('Esta cuenta no tiene acceso al panel INFRA.'); setLoading(false); return }
        onLogin({ _infra: true })
      } catch (err) {
        setError('No se pudo verificar el acceso. Revisá tu conexión.')
      }
      setLoading(false)
      return
    }

    setLoading(true); setError('')
    try {
      // Ya no se hace SELECT * a edificios (ahí vivía el PIN expuesto):
      // se usa una función del servidor que solo devuelve nombre/dirección.
      const { data, error: e } = await supabase.rpc('fh_buscar_edificio', { p_codigo: p.codigo })
      if (e) { setError('No se pudo verificar el código. Probá de nuevo.'); setLoading(false); return }
      if (!data?.length) { setError('Código no encontrado.'); setLoading(false); return }
      if (data[0].estado_pago === 'moroso') {
        setError('El acceso de este edificio está suspendido temporalmente. Pedile al administrador que se contacte con MAKO para regularizarlo.')
        setLoading(false); return
      }
      setParsed(p); setEdificio(data[0])
      setStep(p.rol === 'admin' ? 'pin' : 2)
    } catch (err) {
      setError('No se pudo conectar. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }

  // STEP pin: validar PIN del admin y buscar todos sus edificios
  const handlePin = async () => {
    // IMPORTANTE: esto tiene que ser lo primero que se ejecuta en el handler
    // del click, sin ningún "await" antes. Así el navegador lo reconoce como
    // originado por un toque real del usuario y sí muestra el cartel nativo.
    // Si se dispara después de una espera (ej: después de consultar Supabase),
    // muchos Chrome lo ignoran en silencio y el cartel nunca aparece.
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission()
    }

    if (pin.length !== 6) { setError('El PIN debe tener 6 dígitos.'); return }
    setLoading(true); setError('')
    try {
      // El PIN se verifica en el servidor (con freno: 5 intentos cada 15 minutos).
      // El navegador nunca ve ni compara el PIN real.
      const { data: misEdificios, error: e } = await supabase.rpc('fh_vincular_admin', { p_edificio: edificio.id, p_pin: pin })
      if (e) { setError(e.message?.includes('Demasiados') ? e.message.replace(/^.*?:\s*/, '') : 'No se pudo verificar el PIN. Probá de nuevo.'); setLoading(false); return }
      if (!misEdificios?.length) { setError('PIN incorrecto.'); setLoading(false); return }

      const activos = misEdificios.filter(ed => ed.estado_pago !== 'moroso')
      if (activos.length === 0) {
        setError('El acceso de tus edificios está suspendido temporalmente. Contactate con MAKO para regularizarlo.')
        setLoading(false); return
      }

      // Pasar directo al panel multi-edificio
      onLogin({ rol: 'admin', pin, edificios: activos, edificio: activos[0], nombre: 'Administrador', id: edificio.id })
    } catch (err) {
      setError('No se pudo conectar. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }

  // Arma y valida el valor final de "unidad" según el tipo elegido, para
  // evitar que alguien cargue cualquier cosa en vez de su depto real
  // (control anti-trampa: si es depto, exige número + letra; si es lote,
  // exige un número de lote; si es "otro", queda libre).
  const construirUnidad = () => {
    if (tipoUnidad === 'depto') {
      const p = piso.trim()
      const l = letraUnidad.trim().toUpperCase()
      if (!p || !/^\d{1,3}$/.test(p)) return { error: 'Ingresá el piso, solo números (ej: 4).' }
      if (!l || !/^[A-Za-z]{1,2}$/.test(l)) return { error: 'Ingresá la unidad, solo letras (ej: B).' }
      return { valor: `${p}${l}` }
    }
    if (tipoUnidad === 'lote') {
      const n = lote.trim()
      if (!n || !/^\d{1,4}$/.test(n)) return { error: 'Ingresá el número de lote, solo números (ej: 12).' }
      return { valor: `LOTE ${n}` }
    }
    const o = otroUnidad.trim()
    if (!o) return { error: 'Ingresá tu unidad o identificación dentro del edificio.' }
    return { valor: o }
  }

  // STEP 2: nombre/depto para vecino y proveedor
  const handleEnter = async () => {
    // Ídem: disparado ANTES de cualquier await, pegado al toque real.
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission()
    }

    const errNombre = validarNombre(nombre)
    if (errNombre) { setError(errNombre); return }
    let deptoNorm = ''
    if (parsed.rol === 'vecino') {
      const resultado = construirUnidad()
      if (resultado.error) { setError(resultado.error); return }
      deptoNorm = resultado.valor
    }
    setLoading(true); setError('')

    try {
      if (parsed.rol === 'vecino') {
        const { data: v, error: eV } = await supabase.rpc('fh_vincular_vecino', {
          p_edificio: edificio.id, p_departamento: deptoNorm, p_nombre: nombre.trim().replace(/\s+/g, ' ')
        })
        if (eV || !v?.[0]) { setError('No se pudo completar el registro. Probá de nuevo.'); setLoading(false); return }
        const vecino = v[0]
        onLogin({ ...vecino, edificio, rol: 'vecino' })
      } else {
        const { data: prov, error: eP } = await supabase.rpc('fh_vincular_proveedor', { p_edificio: edificio.id, p_nombre: nombre.trim() })
        if (eP) { setError(eP.message?.includes('ya tiene una cuenta') ? 'Este proveedor ya tiene una cuenta vinculada. Pedile al administrador que la desvincule o que te mande el link del trabajo.' : 'No se pudo verificar el proveedor. Probá de nuevo.'); setLoading(false); return }
        if (!prov?.[0]) { setError('Proveedor no encontrado en este edificio. Revisá que el nombre sea exactamente igual al que cargó el admin.'); setLoading(false); return }
        onLogin({ ...prov[0], edificio, rol: 'proveedor' })
      }
    } catch (err) {
      setError('No se pudo conectar. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }

  const rolColor = { vecino: 'var(--green)', admin: 'var(--yellow)', proveedor: 'var(--blue)' }
  const MsgError = error ? <div className="msg msg-error" role="alert"><AlertCircle size={18} />{error}</div> : null
  const Volver = ({ onClick }) => <button className="btn-link" onClick={onClick} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}><ChevronLeft size={17} strokeWidth={2.2} />Volver</button>

  // Tarjeta con el edificio encontrado y el rol con el que se entra
  const EdificioEncontrado = ({ rol }) => (
    <div className="on-navy" style={{ background: 'var(--grad-navy)', borderRadius: 22, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14, position: 'relative', overflow: 'hidden' }}>
      <span style={{ width: 46, height: 46, borderRadius: 15, background: 'rgba(232,185,95,0.16)', color: '#E8C27A', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Building2 size={23} strokeWidth={1.8} /></span>
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: '#E8C27A' }}>{rolLabels[rol]}</p>
        <p className="font-serif" style={{ fontSize: 22, color: '#F6EBD6', lineHeight: 1.15, marginTop: 1 }}>{edificio?.nombre}</p>
        {edificio?.direccion && <p style={{ fontSize: 13.5, color: 'rgba(214,222,240,0.7)', marginTop: 2 }}>{edificio.direccion}</p>}
      </div>
    </div>
  )

  return (
    <AccessShell compact animate={false}>
      {/* PASO 1: código del edificio */}
      {step === 1 && (
        <>
          <div>
            <h1 className="access-title">Código de tu edificio</h1>
            <p className="access-sub" style={{ marginTop: 8 }}>Te lo da tu administración. Elegí cómo vas a entrar y escribilo.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[['VEC-', 'Vecino', 'var(--green)'], ['ADM-', 'Administrador', 'var(--yellow)'], ['PRO-', 'Proveedor', 'var(--blue)']].map(([p, l, c]) => (
              <button key={p} className="chip" style={{ '--c': c, borderColor: input.toUpperCase().startsWith(p) ? 'var(--gold)' : undefined }} onClick={() => { setInput(p); inputRef.current?.focus() }}><i />{l}</button>
            ))}
          </div>
          <div className="inp-wrap">
            <KeyRound className="lead" size={19} strokeWidth={1.8} />
            <input ref={inputRef} className="inp keep-caps" value={input}
              onChange={e => { setInput(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && handleCode()}
              placeholder="VEC-EDIFICIO1" autoCapitalize="characters" autoComplete="off"
              style={{ fontWeight: 700, letterSpacing: '0.06em', caretColor: '#C98F2B' }} />
          </div>
          {MsgError}
          <button className="btn-gold" onClick={handleCode} disabled={loading || !input.trim()}>
            {loading ? 'Verificando...' : <>Continuar <ArrowRight size={19} strokeWidth={2.4} /></>}
          </button>
        </>
      )}

      {/* PASO PIN: administrador */}
      {step === 'pin' && (
        <>
          <EdificioEncontrado rol="admin" />
          <p style={{ fontSize: 15, color: 'var(--text-muted)', textAlign: 'center', marginTop: 4 }}>Ingresá tu PIN de 6 dígitos</p>
          <input ref={inputRef} className="inp" value={pin}
            onChange={e => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setPin(v); setError('') }}
            onKeyDown={e => e.key === 'Enter' && handlePin()}
            placeholder="● ● ● ● ● ●" type="password" inputMode="numeric" maxLength={6}
            style={{ fontSize: 24, letterSpacing: '0.45em', textAlign: 'center', fontWeight: 700, height: 64 }} />
          {MsgError}
          <button className="btn-gold" onClick={handlePin} disabled={loading || pin.length !== 6}>{loading ? 'Verificando...' : 'Ingresar'}</button>
          <Volver onClick={() => { setStep(1); setPin(''); setError('') }} />
        </>
      )}

      {/* PASO 2: nombre y unidad (vecino) o nombre (proveedor) */}
      {step === 2 && (
        <>
          <EdificioEncontrado rol={parsed?.rol} />
          <input ref={inputRef} className="inp" value={nombre} onChange={e => { setNombre(e.target.value); setError('') }} placeholder="Nombre completo" autoComplete="name" style={{ marginTop: 4 }} />
          {parsed?.rol === 'vecino' && (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                {[{ id: 'depto', label: 'Depto' }, { id: 'lote', label: 'Lote' }, { id: 'otro', label: 'Otro' }].map(t => (
                  <button key={t.id} onClick={() => { setTipoUnidad(t.id); setError('') }}
                    style={{ flex: 1, height: 46, borderRadius: 14, fontSize: 15, fontWeight: 700,
                      background: tipoUnidad === t.id ? 'var(--nav-pill)' : 'var(--bg-card)',
                      color: tipoUnidad === t.id ? 'var(--nav-active)' : 'var(--text-secondary)',
                      border: `1.5px solid ${tipoUnidad === t.id ? 'transparent' : 'var(--border-strong)'}` }}>
                    {t.label}
                  </button>
                ))}
              </div>
              {tipoUnidad === 'depto' && (
                <div style={{ display: 'flex', gap: 10 }}>
                  <input className="inp" value={piso} onChange={e => { setPiso(e.target.value.replace(/[^0-9]/g, '')); setError('') }}
                    onKeyDown={e => e.key === 'Enter' && handleEnter()} placeholder="Piso (ej: 4)" inputMode="numeric" style={{ flex: 1, minWidth: 0 }} />
                  <input className="inp keep-caps" value={letraUnidad} onChange={e => { setLetraUnidad(e.target.value.replace(/[^A-Za-z]/g, '').slice(0, 2)); setError('') }}
                    onKeyDown={e => e.key === 'Enter' && handleEnter()} placeholder="Unidad (ej: B)" style={{ flex: 1, minWidth: 0 }} />
                </div>
              )}
              {tipoUnidad === 'lote' && (
                <input className="inp" value={lote} onChange={e => { setLote(e.target.value.replace(/[^0-9]/g, '')); setError('') }}
                  onKeyDown={e => e.key === 'Enter' && handleEnter()} placeholder="N° de lote (ej: 12)" inputMode="numeric" />
              )}
              {tipoUnidad === 'otro' && (
                <input className="inp" value={otroUnidad} onChange={e => { setOtroUnidad(e.target.value); setError('') }}
                  onKeyDown={e => e.key === 'Enter' && handleEnter()} placeholder="Tu identificación dentro del edificio" />
              )}
              <p style={{ fontSize: 13.5, color: 'var(--text-faint)', paddingLeft: 2 }}>El piso y la unidad se piden por separado para evitar errores de carga.</p>
            </>
          )}
          {MsgError}
          <button className="btn-gold" onClick={handleEnter} disabled={loading}>{loading ? 'Ingresando...' : 'Ingresar'}</button>
          <Volver onClick={() => { setStep(1); setError(''); setParsed(null); setEdificio(null); setPiso(''); setLetraUnidad(''); setLote(''); setOtroUnidad('') }} />
        </>
      )}
    </AccessShell>
  )
}
