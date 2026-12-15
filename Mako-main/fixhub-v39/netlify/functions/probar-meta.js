// ============================================================================
// probar-meta — PRUEBA TEMPORAL. BORRAR este archivo y las variables PRUEBA_* cuando termines.
//
// Sirve para probar el número de prueba de Meta sin pasar por Supabase ni por el flujo de reportes.
// Se abre desde el navegador:
//
//   https://TU-SITIO/.netlify/functions/probar-meta?clave=TU_CLAVE&paso=0   -> revisa la configuración y si el token sirve
//   https://TU-SITIO/.netlify/functions/probar-meta?clave=TU_CLAVE&paso=1   -> manda la plantilla "hello_world" (viene lista en el panel de Meta)
//   https://TU-SITIO/.netlify/functions/probar-meta?clave=TU_CLAVE&paso=2   -> manda el aviso real "trabajo_nuevo" por el código de la app
//        (opcional: &plantilla=mensaje_nuevo | acuerdo_novedad | recordatorio_trabajo | recordatorio_finalizar)
//
// Variables de Netlify:
//   WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN   (del panel de Meta: API Setup)
//   PRUEBA_META_CLAVE y PRUEBA_META_TO  (si no existen, usa las PRUEBA_TWILIO_CLAVE y PRUEBA_TWILIO_TO que ya cargaste)
//
// Solo le manda mensajes al celular de PRUEBA_*_TO. Nunca muestra claves ni tokens.
// ============================================================================
const crypto = require('crypto')

const GRAPH = 'https://graph.facebook.com/v20.0'
const limpiar = (v) => String(v ?? '').trim().replace(/^["']+|["']+$/g, '').trim()
const ultimos4 = (v) => { const s = String(v || ''); return s ? `…${s.slice(-4)}` : '(vacío)' }

function claveValida(dada) {
  const clave = process.env.PRUEBA_META_CLAVE || process.env.PRUEBA_TWILIO_CLAVE
  if (!clave || !dada) return false
  const a = Buffer.from(String(dada)), b = Buffer.from(String(clave))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

const respuesta = (obj) => ({
  statusCode: 200,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj, null, 2),
})

// Traduce los errores más comunes de Meta a lenguaje simple
function explicar(er = {}) {
  const c = Number(er.code), sub = Number(er.error_subcode)
  if (c === 190) return 'El token venció o es inválido. El token de prueba dura 24 horas: generá uno nuevo en Meta (API Setup) y actualizá WHATSAPP_ACCESS_TOKEN en Netlify.'
  if (c === 131030) return 'Ese celular NO está en la lista de destinatarios de prueba. En Meta: WhatsApp > API Setup > "To" > Manage phone number list: agregalo y poné el código que te llega. Si ya lo agregaste, probá agregarlo escrito con y sin el 9 después del 54.'
  if (c === 132001) return 'La plantilla no existe con ese nombre e idioma en tu cuenta de Meta. Revisá el nombre exacto y que el idioma sea Spanish (ARG), es_AR.'
  if (c === 132000) return 'La cantidad de variables no coincide con la plantilla creada en Meta.'
  if (c === 131047) return 'Pasaron más de 24 h desde que ese celular te escribió: solo se pueden mandar plantillas.'
  if (c === 100) return 'Meta no reconoce el WHATSAPP_PHONE_NUMBER_ID, o el token no tiene permiso sobre ese número.'
  if (sub === 2655007) return 'Ese celular no está en la lista de destinatarios de prueba (ver 131030).'
  return 'Buscá el código en la documentación de errores de la WhatsApp Cloud API de Meta.'
}

async function graph(path, token, body) {
  const res = await fetch(`${GRAPH}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

exports.handler = async (event) => {
  const q = event.queryStringParameters || {}
  if (!claveValida(q.clave)) return { statusCode: 404, body: 'Not found' }

  const paso = String(q.paso ?? '0')
  const phoneId = limpiar(process.env.WHATSAPP_PHONE_NUMBER_ID), token = limpiar(process.env.WHATSAPP_ACCESS_TOKEN)
  const destino = limpiar(process.env.PRUEBA_META_TO || process.env.PRUEBA_TWILIO_TO).replace(/\D/g, '')

  // ---- Paso 0: configuración + chequeo del token contra Meta (sin mostrar secretos)
  if (paso === '0') {
    const salida = {
      paso: 0,
      WHATSAPP_PROVIDER: process.env.WHATSAPP_PROVIDER ?? '(no definida: la app usa twilio)',
      phone_number_id: phoneId ? `cargado (${ultimos4(phoneId)})` : '(VACÍO)',
      access_token: token ? `cargado (${token.length} caracteres)` : '(VACÍO)',
      destino_de_la_prueba: destino ? `+…${destino.slice(-4)}` : '(falta PRUEBA_META_TO)',
      SITE_URL: process.env.SITE_URL ? 'cargada' : '(vacía)',
      WHATSAPP_TEMPLATE_LANG: process.env.WHATSAPP_TEMPLATE_LANG ?? '(no definida: es_AR)',
    }
    if (phoneId && token) {
      try {
        const r = await graph(`${phoneId}?fields=display_phone_number,verified_name,quality_rating`, token)
        if (r.ok) {
          salida.token_funciona = true
          salida.numero_de_prueba_de_meta = r.data.display_phone_number || '(sin dato)'
          salida.nombre = r.data.verified_name || '(sin dato)'
        } else {
          salida.token_funciona = false
          salida.error_meta = { codigo: r.data?.error?.code, mensaje: r.data?.error?.message }
          salida.que_significa = explicar(r.data?.error)
        }
      } catch (e) { salida.token_funciona = false; salida.error_red = String(e.message || e) }
    }
    salida.siguiente = 'Si token_funciona es true, probá ?paso=1'
    return respuesta(salida)
  }

  if (!phoneId || !token) return respuesta({ paso, ok: false, problema: 'Faltan WHATSAPP_PHONE_NUMBER_ID o WHATSAPP_ACCESS_TOKEN en Netlify.' })
  if (!destino || destino.length < 8) return respuesta({ paso, ok: false, problema: 'Falta PRUEBA_META_TO (o PRUEBA_TWILIO_TO): tu celular con código de país, ej: 5491133694162' })

  // ---- Paso 1: plantilla "hello_world", la que Meta deja lista en las cuentas de prueba
  if (paso === '1') {
    try {
      const r = await graph(`${phoneId}/messages`, token, {
        messaging_product: 'whatsapp', to: destino, type: 'template',
        template: { name: 'hello_world', language: { code: 'en_US' } },
      })
      if (r.ok) return respuesta({ paso: 1, ok: true, id_mensaje: r.data?.messages?.[0]?.id || null,
        lectura: 'Meta ACEPTÓ el mensaje. Mirá tu WhatsApp (el texto viene en inglés, es normal). Si te llegó, el número de prueba, el token y tu celular están bien.', siguiente: 'Probá ?paso=2' })
      return respuesta({ paso: 1, ok: false, codigo_meta: r.data?.error?.code ?? null, subcodigo: r.data?.error?.error_subcode ?? null,
        mensaje: r.data?.error?.message, que_significa: explicar(r.data?.error) })
    } catch (e) { return respuesta({ paso: 1, ok: false, error_red: String(e.message || e) }) }
  }

  // ---- Paso 2: el aviso real, por el MISMO código que usa la app (obliga al modo Meta solo en esta función)
  if (paso === '2') {
    try {
      process.env.WHATSAPP_PROVIDER = 'meta'
      const { enviarPlantilla } = require('./lib/whatsapp')
      const { plantillas } = require('./lib/plantillas')
      const nombre = plantillas[q.plantilla] ? q.plantilla : 'trabajo_nuevo'
      const ejemplo = ['Mirko', 'electricidad', 'Edificio de prueba', '3B', 'Media', 'Prueba del sistema MAKO']
      const variables = Array.from({ length: plantillas[nombre].variables }, (_, i) => ejemplo[i] || 'prueba')
      const r = await enviarPlantilla({ numero: destino, plantilla: nombre, variables, sufijoBoton: 'prueba-no-es-un-link-real' })
      return respuesta({ paso: 2, plantilla: nombre, resultado: r,
        lectura: r.ok
          ? 'El código de la app FUNCIONA con Meta. Mirá tu WhatsApp: tiene que llegar el aviso con el botón.'
          : 'Falló. Copiá el "error" completo: empieza con el código de Meta entre corchetes.' })
    } catch (e) { return respuesta({ paso: 2, ok: false, error_inesperado: String(e.message || e) }) }
  }

  return respuesta({ problema: 'Paso desconocido. Usá paso=0, 1 o 2.' })
}
