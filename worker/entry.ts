/**
 * Punto de entrada del Worker.
 *
 * Esta cuenta de Cloudflare despliega con el modelo unificado de Workers
 * (comando `wrangler deploy`), no con el clásico Cloudflare Pages
 * (`wrangler pages deploy`) — por eso la convención de archivos de Pages
 * Functions (`functions/api/contacto.ts`, ruteo automático por carpetas)
 * no se ejecuta acá. En su lugar, hay un único script de Worker: sirve
 * los archivos estáticos de dist/ (vía el binding "ASSETS") y atiende a
 * mano la única ruta dinámica del sitio, /api/contacto.
 */

interface Env {
  ASSETS: Fetcher;
  /** KV namespace para limitar solicitudes por IP. Opcional: sin binding, no hay límite (ver aviso más abajo). */
  RATE_LIMIT?: KVNamespace;
  /** Clave secreta de Turnstile (dashboard de Cloudflare). */
  TURNSTILE_SECRET_KEY?: string;
  /** Clave de API de Resend (https://resend.com) para el envío del correo. */
  RESEND_API_KEY?: string;
  /** Remitente verificado en Resend, ej. "AoS ViM <formulario@aosvim.com>". */
  CONTACT_FROM_EMAIL?: string;
  /** Bandeja de destino. Por defecto aosvim@outlook.com. */
  CONTACT_TO_EMAIL?: string;
}

const MAX_REQUESTS_PER_WINDOW = 5;
const WINDOW_SECONDS = 60 * 60; // 1 hora

const SECTORES_VALIDOS = new Set([
  'Construcción',
  'Minería',
  'Petróleo',
  'Producción industrial',
  'Servicios',
  'Otro',
]);

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function limpiar(valor: unknown, max: number): string {
  if (typeof valor !== 'string') return '';
  // Sin saltos de línea: este valor puede terminar en el asunto del correo,
  // y un \r\n ahí es la puerta clásica a la inyección de cabeceras.
  const sinSaltos = valor.replace(/[\r\n]+/g, ' ');
  return sinSaltos.trim().slice(0, max);
}

async function manejarContacto(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ ok: false, mensaje: 'Método no permitido.' }, 405);
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return json({ ok: false, mensaje: 'Solicitud inválida.' }, 415);
  }

  const ip = request.headers.get('cf-connecting-ip') ?? 'desconocida';

  // --- Límite por IP -------------------------------------------------
  if (env.RATE_LIMIT) {
    const clave = `rl:${ip}`;
    const actual = Number((await env.RATE_LIMIT.get(clave)) ?? '0');
    if (actual >= MAX_REQUESTS_PER_WINDOW) {
      return json(
        { ok: false, mensaje: 'Demasiadas solicitudes. Intenta de nuevo más tarde.' },
        429,
      );
    }
    await env.RATE_LIMIT.put(clave, String(actual + 1), { expirationTtl: WINDOW_SECONDS });
  }
  // Sin binding RATE_LIMIT configurado, el endpoint funciona pero sin límite
  // por IP: hay que crear el KV namespace y enlazarlo antes de producción
  // (ver README.md).

  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, mensaje: 'Solicitud inválida.' }, 400);
  }

  // --- Campo trampa ----------------------------------------------------
  if (limpiar(payload['sitio-web'], 200) !== '') {
    // No delatamos al bot: respondemos como si hubiera funcionado.
    return json({ ok: true, mensaje: 'Solicitud recibida.' }, 200);
  }

  // --- Validación de servidor -------------------------------------------
  const nombre = limpiar(payload.nombre, 120);
  const empresa = limpiar(payload.empresa, 160);
  const telefono = limpiar(payload.telefono, 20);
  const correo = limpiar(payload.correo, 160);
  const sector = limpiar(payload.sector, 40);
  const mensaje = limpiar(payload.mensaje, 2000);
  const consentimiento = payload.consentimiento === true || payload.consentimiento === 'on';
  const turnstileToken = limpiar(payload['cf-turnstile-response'], 2000);

  const errores: string[] = [];
  if (nombre.length < 3) errores.push('nombre');
  if (empresa.length < 2) errores.push('empresa');
  if (telefono.length < 7) errores.push('telefono');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) errores.push('correo');
  if (!SECTORES_VALIDOS.has(sector)) errores.push('sector');
  if (mensaje.length < 10) errores.push('mensaje');
  if (!consentimiento) errores.push('consentimiento');

  if (errores.length > 0) {
    return json(
      { ok: false, mensaje: 'Revisa los campos marcados.', campos: errores },
      422,
    );
  }

  // --- Turnstile ----------------------------------------------------
  if (env.TURNSTILE_SECRET_KEY) {
    if (!turnstileToken) {
      return json({ ok: false, mensaje: 'Verificación antibot requerida.' }, 400);
    }
    const verificacion = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: env.TURNSTILE_SECRET_KEY,
        response: turnstileToken,
        remoteip: ip,
      }),
    });
    const resultado = await verificacion.json<{ success: boolean }>();
    if (!resultado.success) {
      return json({ ok: false, mensaje: 'No se pudo verificar que eres una persona.' }, 400);
    }
  }
  // Sin TURNSTILE_SECRET_KEY configurada, el paso antibot se omite: hay que
  // configurar la clave antes de producción (ver README.md).

  // --- Envío ----------------------------------------------------------
  const destino = env.CONTACT_TO_EMAIL || 'aosvim@outlook.com';
  if (env.RESEND_API_KEY && env.CONTACT_FROM_EMAIL) {
    const envio = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL,
        to: destino,
        reply_to: correo,
        subject: `Diagnóstico sin costo · ${empresa}`,
        text: [
          `Nombre: ${nombre}`,
          `Empresa: ${empresa}`,
          `Teléfono: ${telefono}`,
          `Correo: ${correo}`,
          `Sector: ${sector}`,
          `IP: ${ip}`,
          '',
          'Situación actual:',
          mensaje,
        ].join('\n'),
      }),
    });
    if (!envio.ok) {
      return json(
        { ok: false, mensaje: 'No se pudo enviar. Escríbenos directamente a aosvim@outlook.com.' },
        502,
      );
    }
  } else {
    // Sin RESEND_API_KEY / CONTACT_FROM_EMAIL configuradas, la solicitud se
    // valida pero no se envía ningún correo. Configura ambas variables antes
    // de producción (ver README.md → "Endpoint de contacto").
    console.log('[contacto] Solicitud validada sin envío (faltan credenciales de correo):', {
      nombre,
      empresa,
      telefono,
      correo,
      sector,
    });
  }

  return json(
    { ok: true, mensaje: 'Solicitud recibida. Te contactamos en menos de 24 horas hábiles.' },
    200,
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/contacto') {
      return manejarContacto(request, env);
    }

    // Todo lo demás: el sitio estático generado por Astro (dist/).
    return env.ASSETS.fetch(request);
  },
};
