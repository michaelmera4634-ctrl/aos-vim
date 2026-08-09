// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://aosvim.com',
  output: 'static',
  trailingSlash: 'never',
  compressHTML: true,
  build: {
    format: 'directory',
    // Nunca insertar <style> en línea en el HTML: mantiene la CSP sin
    // 'unsafe-inline' en style-src (regla dura del brief).
    inlineStylesheets: 'never',
  },
  integrations: [sitemap()],
  security: {
    // Astro inserta un <meta http-equiv="content-security-policy"> por
    // página, con hashes SHA-256 recalculados en cada build para los
    // scripts propios que sí quedan en línea (p. ej. el toggle del menú
    // móvil). Así se evita 'unsafe-inline' sin mantener hashes a mano.
    // frame-ancestors no es válido en <meta>: se envía aparte por cabecera
    // HTTP en public/_headers, junto con X-Frame-Options.
    csp: {
      directives: [
        "default-src 'none'",
        "img-src 'self' data:",
        "media-src 'self'",
        "font-src 'self'",
        "connect-src 'self' https://challenges.cloudflare.com",
        'frame-src https://challenges.cloudflare.com',
        "form-action 'self'",
        "base-uri 'none'",
        "object-src 'none'",
        'upgrade-insecure-requests',
      ],
      scriptDirective: {
        // Turnstile se carga desde el origen de Cloudflare; todo lo demás
        // (scripts propios, procesados por Astro) se autoriza por hash.
        resources: ["'self'", 'https://challenges.cloudflare.com'],
      },
    },
  },
});
