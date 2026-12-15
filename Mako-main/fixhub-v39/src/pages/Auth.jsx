import React, { useState, useEffect, useRef } from 'react'
import { Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react'
import { supabase } from '../supabase'
import { emailValido, validarClave, TERMINOS_VERSION } from '../lib/validar'
import { AccessShell } from '../components/Brand'

// Detecta si llegamos acá desde el link de "recuperar contraseña" que manda
// Supabase por mail (agrega #access_token=...&type=recovery a la URL).
function esLinkDeRecuperacion() {
  if (typeof window === 'undefined') return false
  return window.location.hash.includes('type=recovery')
}

// Redes sociales: cuando tengas los enlaces, pegalos en "url" (ej: 'https://instagram.com/tu_cuenta').
// Mientras estén vacíos se muestran como "próximamente" y no se pueden tocar.
const REDES = [
  { id: 'instagram', nombre: 'Instagram', url: '', icono: <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none"/></svg> },
  { id: 'facebook', nombre: 'Facebook', url: '', icono: <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.5-3.2h-3.1V8.4c0-.9.4-1.7 1.8-1.7h1.4V3.9S15.4 3.7 14.3 3.7c-2.4 0-3.9 1.4-3.9 4v2.6H7.8v3.2h2.6V21h3.1Z"/></svg> },
]

const TITULOS = {
  login:          ['Hola de nuevo', 'Ingresá para seguir los reportes de tu edificio.'],
  registro:       ['Creá tu cuenta', 'Tu nombre y el código del edificio te los pedimos en el siguiente paso.'],
  verificarCodigo:['Confirmá tu email', null],
  recuperar:      ['Recuperá tu acceso', 'Te mandamos un link a tu email para elegir una contraseña nueva.'],
  nuevaClave:     ['Elegí tu nueva contraseña', null],
}

function Campo({ icono: Icono, trailing, inputRef, ...props }) {
  return (
    <div className="inp-wrap">
      <Icono className="lead" size={19} strokeWidth={1.8} />
      <input ref={inputRef} className="inp" {...props} />
      {trailing}
    </div>
  )
}

export default function Auth({ onAuthed, cargando = false }) {
  const [modo, setModo]         = useState('login') // 'login' | 'registro' | 'verificarCodigo' | 'recuperar' | 'nuevaClave'
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [codigo, setCodigo]     = useState('')
  const [error, setError]       = useState('')
  const [aviso, setAviso]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [acepta, setAcepta]     = useState(false)
  const [espera, setEspera]     = useState(0)
  const inputRef = useRef(null)

  useEffect(() => {
    if (esLinkDeRecuperacion()) setModo('nuevaClave')
  }, [])

  const primerModo = useRef(true)
  const [verClave, setVerClave] = useState(false)
  useEffect(() => {
    if (primerModo.current) { primerModo.current = false; return }
    setTimeout(() => inputRef.current?.focus(), 80)
  }, [modo])
  useEffect(() => { if (espera <= 0) return; const t = setTimeout(() => setEspera(e => e - 1), 1000); return () => clearTimeout(t) }, [espera])

  const handleLogin = async () => {
    if (!email.trim() || !password) { setError('Completá email y contraseña.'); return }
    if (!emailValido(email)) { setError('Ese email no parece válido — revisá que tenga @ y un dominio (ej: nombre@gmail.com).'); return }
    setLoading(true); setError('')
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (err) { setError(err.message === 'Invalid login credentials' ? 'Email o contraseña incorrectos.' : err.message); setLoading(false); return }
      onAuthed(data.user)
    } catch (err) {
      setError('No se pudo conectar. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }


  const handleRegistro = async () => {
    if (!email.trim() || !password) { setError('Completá email y contraseña.'); return }
    if (!emailValido(email)) { setError('Ese email no parece válido — revisá que tenga @ y un dominio (ej: nombre@gmail.com).'); return }
    const errClave = validarClave(password)
    if (errClave) { setError(errClave); return }
    if (!acepta) { setError('Tenés que aceptar los Términos y Condiciones y la Política de Privacidad para crear tu cuenta.'); return }
    setLoading(true); setError('')
    try {
      // El nombre y apellido NO se piden acá — se piden una sola vez, más
      // adelante, al vincular el código del edificio (evita pedirlo 2 veces).
      const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { terminos_version: TERMINOS_VERSION, terminos_aceptados_at: new Date().toISOString() } } })
      if (err) { setError(err.message === 'User already registered' ? 'Ese email ya tiene una cuenta. Iniciá sesión.' : err.message); setLoading(false); return }
      if (data.user && !data.session) {
        // Le pedimos el código de 6 dígitos que le llega por mail, en vez
        // de mandarlo a un link (que además dependía de la configuración
        // del dominio y podía romperse).
        setAviso('')
        setEspera(45)
        setModo('verificarCodigo')
        setLoading(false)
        return
      }
      onAuthed(data.user)
    } catch (err) {
      setError('No se pudo conectar. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }

  const handleVerificarCodigo = async () => {
    if (codigo.trim().length < 6) { setError('Ingresá el código de 6 dígitos que te mandamos por mail.'); return }
    setLoading(true); setError('')
    try {
      const { data, error: err } = await supabase.auth.verifyOtp({
        email: email.trim(), token: codigo.trim(), type: 'signup',
      })
      if (err) { setError('Código incorrecto o vencido. Revisá el mail o pedí uno nuevo.'); setLoading(false); return }
      onAuthed(data.user || data.session?.user)
    } catch (err) {
      setError('No se pudo conectar. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }

  const handleReenviarCodigo = async () => {
    if (espera > 0) return
    setLoading(true); setError('')
    try {
      const { error: err } = await supabase.auth.resend({ type: 'signup', email: email.trim() })
      if (err) { setError(err.message); setLoading(false); return }
      setAviso('Te mandamos un código nuevo por mail.'); setEspera(45)
    } catch (err) {
      setError('No se pudo conectar. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }

  const handleRecuperar = async () => {
    if (!email.trim()) { setError('Ingresá tu email.'); return }
    if (!emailValido(email)) { setError('Ese email no parece válido.'); return }
    setLoading(true); setError('')
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
      if (err) { setError(err.message); setLoading(false); return }
      setAviso('Te mandamos un mail con el link para elegir una contraseña nueva.')
    } catch (err) {
      setError('No se pudo conectar. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }

  const handleNuevaClave = async () => {
    const errClave2 = validarClave(password)
    if (errClave2) { setError(errClave2); return }
    setLoading(true); setError('')
    try {
      const { error: err } = await supabase.auth.updateUser({ password })
      if (err) { setError(err.message); setLoading(false); return }
      window.location.hash = ''
      setAviso('Contraseña actualizada. Iniciá sesión de nuevo.')
      setModo('login')
      setPassword('')
    } catch (err) {
      setError('No se pudo conectar. Revisá tu conexión e intentá de nuevo.')
    }
    setLoading(false)
  }

  const [titulo, sub] = TITULOS[modo] || TITULOS.login
  const volver = () => { setModo('login'); setError(''); setAviso('') }
  const mostrarClave = (
    <button type="button" className="trail" onClick={() => setVerClave(v => !v)} aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
      {verClave ? <EyeOff size={19} strokeWidth={1.8} /> : <Eye size={19} strokeWidth={1.8} />}
    </button>
  )
  const MsgError = error ? <div className="msg msg-error" role="alert"><AlertCircle size={18} />{error}</div> : null

  if (cargando) {
    // Mientras se comprueba la sesión: la misma casita, sin formulario. Así no hay un "salto" de pantallas.
    return (
      <AccessShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '30px 0 60px' }} aria-label="Cargando">
          <div style={{ display: 'flex', gap: 7 }}>
            {[0, 1, 2].map(i => <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--gold)', animation: `bounce 1.1s ${i * 0.16}s ease-in-out infinite` }} />)}
          </div>
        </div>
      </AccessShell>
    )
  }

  return (
    <AccessShell>
      <div>
        <h1 className="access-title">{titulo}</h1>
        {modo === 'verificarCodigo'
          ? <p className="access-sub" style={{ marginTop: 8 }}>Te mandamos un código de 6 dígitos a <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>.</p>
          : sub && <p className="access-sub" style={{ marginTop: 8 }}>{sub}</p>}
      </div>

      {aviso && <div className="msg msg-ok" role="status"><CheckCircle2 size={18} />{aviso}</div>}

      {modo === 'login' && (
        <>
          <Campo icono={Mail} inputRef={inputRef} type="email" autoComplete="email" inputMode="email" value={email} onChange={e => { setEmail(e.target.value); setError('') }} onKeyDown={e => e.key === 'Enter' && handleLogin()} placeholder="Email" />
          <Campo icono={Lock} type={verClave ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => { setPassword(e.target.value); setError('') }} onKeyDown={e => e.key === 'Enter' && handleLogin()} placeholder="Contraseña" trailing={mostrarClave} />
          {MsgError}
          <button className="btn-gold" onClick={handleLogin} disabled={loading} style={{ marginTop: 4 }}>
            {loading ? 'Ingresando...' : <>Iniciar sesión <ArrowRight size={19} strokeWidth={2.4} /></>}
          </button>
          <button className="btn-link" onClick={() => { setModo('recuperar'); setError(''); setAviso('') }}>¿Olvidaste tu contraseña?</button>
          <div style={{ height: 1, background: 'var(--border)', margin: '2px 0' }} />
          <button className="btn-outline" onClick={() => { setModo('registro'); setError(''); setAviso('') }}>Crear una cuenta nueva</button>
        </>
      )}

      {modo === 'registro' && (
        <>
          <Campo icono={Mail} inputRef={inputRef} type="email" autoComplete="email" inputMode="email" value={email} onChange={e => { setEmail(e.target.value); setError('') }} placeholder="Email" />
          <Campo icono={Lock} type={verClave ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={e => { setPassword(e.target.value); setError('') }} onKeyDown={e => e.key === 'Enter' && handleRegistro()} placeholder="Contraseña (mín. 8, letras y números)" trailing={mostrarClave} />
          <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', cursor: 'pointer', padding: '4px 2px' }}>
            <input type="checkbox" checked={acepta} onChange={e => { setAcepta(e.target.checked); setError('') }} style={{ width: 22, height: 22, marginTop: 1, accentColor: '#C98F2B', flexShrink: 0 }} />
            <span style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.5 }}>Leí y acepto los <a href="/terminos.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold-ink)', fontWeight: 700 }}>Términos y Condiciones</a> y la <a href="/privacidad.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold-ink)', fontWeight: 700 }}>Política de Privacidad</a>.</span>
          </label>
          {MsgError}
          <button className="btn-gold" onClick={handleRegistro} disabled={loading}>{loading ? 'Creando cuenta...' : 'Crear mi cuenta'}</button>
          <button className="btn-link" onClick={volver}>Ya tengo cuenta · <strong>Iniciar sesión</strong></button>
        </>
      )}

      {modo === 'verificarCodigo' && (
        <>
          <input ref={inputRef} className="inp" value={codigo} onChange={e => { setCodigo(e.target.value.replace(/[^0-9]/g, '').slice(0, 6)); setError('') }} onKeyDown={e => e.key === 'Enter' && handleVerificarCodigo()} placeholder="------" inputMode="numeric" autoComplete="one-time-code" style={{ textAlign: 'center', letterSpacing: '0.5em', fontSize: 26, fontWeight: 700, height: 64 }} />
          {MsgError}
          <button className="btn-gold" onClick={handleVerificarCodigo} disabled={loading}>{loading ? 'Verificando...' : 'Confirmar cuenta'}</button>
          <button className="btn-link" onClick={handleReenviarCodigo} disabled={loading} style={{ opacity: espera > 0 ? 0.6 : 1 }}>{espera > 0 ? `Reenviar código en ${espera}s` : 'Reenviar código'}</button>
          <button className="btn-link" onClick={volver}>Volver</button>
        </>
      )}

      {modo === 'recuperar' && (
        <>
          <Campo icono={Mail} inputRef={inputRef} type="email" autoComplete="email" inputMode="email" value={email} onChange={e => { setEmail(e.target.value); setError('') }} onKeyDown={e => e.key === 'Enter' && handleRecuperar()} placeholder="Email" />
          {MsgError}
          <button className="btn-gold" onClick={handleRecuperar} disabled={loading}>{loading ? 'Enviando...' : 'Mandar link'}</button>
          <button className="btn-link" onClick={volver}>Volver</button>
        </>
      )}

      {modo === 'nuevaClave' && (
        <>
          <Campo icono={Lock} inputRef={inputRef} type={verClave ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={e => { setPassword(e.target.value); setError('') }} onKeyDown={e => e.key === 'Enter' && handleNuevaClave()} placeholder="Contraseña nueva (mín. 8, letras y números)" trailing={mostrarClave} />
          {MsgError}
          <button className="btn-gold" onClick={handleNuevaClave} disabled={loading}>{loading ? 'Guardando...' : 'Guardar contraseña'}</button>
        </>
      )}

      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <div style={{ display: 'flex', gap: 12 }}>
          {REDES.map(r => {
            const caja = { width: 42, height: 42, borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', opacity: r.url ? 1 : 0.5 }
            return r.url
              ? <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" aria-label={r.nombre} style={caja}>{r.icono}</a>
              : <span key={r.id} aria-label={`${r.nombre} (próximamente)`} title="Próximamente" style={caja}>{r.icono}</span>
          })}
        </div>
        <p style={{ fontSize: 12.5, color: 'var(--text-faint)', textAlign: 'center', lineHeight: 1.6 }}>
          Al usar MAKO aceptás los <a href="/terminos.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold-ink)', fontWeight: 600 }}>Términos y Condiciones</a> y la <a href="/privacidad.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold-ink)', fontWeight: 600 }}>Política de Privacidad</a>.
        </p>
      </div>
    </AccessShell>
  )
}
