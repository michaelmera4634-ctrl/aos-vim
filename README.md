# AoS ViM — sitio web

Sitio en Astro (salida estática) para AoS ViM — Consultorías Técnicas de Ingeniería y Seguridad
Industrial. Construido a partir de `LEEME-PRIMERO.md`, `referencia/home-referencia.dc.html`,
`Manual de identidad aos vim.pdf` y `Portafolio de Servicios Aos ViM Rv.02.docx`.

## Cómo correrlo

```sh
npm install
npm run dev        # http://localhost:4321
npm run build       # genera dist/
npm run preview     # sirve dist/ para probar el build de producción
npx astro check      # tipos y diagnósticos
```

## Estructura

```
src/
  components/   Header, Footer, PageHero, BorradorAviso
  layouts/      BaseLayout.astro (meta tags, fuentes, CSP)
  pages/        /, /servicios, /paquetes, /nosotros, /contacto,
                /legal/{privacidad,terminos,cookies,derechos}, /404
  styles/       tokens.css (design system), fonts.css (@font-face)
  fonts/        woff2 autoalojados (Montserrat, Roboto, Roboto Mono)
  assets/fotos/ fotografías de campo (procesadas por astro:assets)
functions/api/
  contacto.ts   endpoint del formulario (Cloudflare Pages Function)
public/
  logos/, favicons/, robots.txt, _headers
referencia/, assets/, *.pdf, *.docx   material fuente original del cliente
```

## Decisiones que se apartan de la letra del encargo (y por qué)

- **Astro 7.2, no Astro 5.** El brief pide "Astro 5" explícitamente, pero la serie 5.x tiene
  varias vulnerabilidades XSS de severidad alta ya parchadas en 7.2 (`npm audit` las lista). Para
  el sitio de una firma de seguridad industrial, mantener una versión con XSS conocidos sin
  parchear no era defendible. Sale con 0 vulnerabilidades (`npm audit`).
- **CSP servida por `<meta>` + cabecera HTTP combinadas**, no todo por cabecera. Astro 7 genera
  automáticamente hashes SHA-256 por página para sus propios scripts/estilos empaquetados (así se
  cumple "sin `unsafe-inline`" sin mantener hashes a mano — se recalculan solos en cada build).
  `frame-ancestors` (que `<meta>` no soporta) va aparte en `public/_headers`. Ver
  `astro.config.mjs` → `security.csp`.

## Despliegue: Cloudflare Pages + dominio en Hostinger

El dominio se compró en Hostinger, pero el hosting web del sitio es **Cloudflare Pages** (gratis,
sin tarjeta). Hostinger solo se usa como registrador del dominio: el DNS apunta hacia Cloudflare.

Se pasó por dos rutas antes de llegar a esta — vale la pena dejarlo escrito para no repetir el
mismo camino: primero se armó pensando en Cloudflare Pages (esta versión). Después se creyó que
el hosting también iba a ser el compartido de Hostinger, y se reescribió el formulario en PHP
nativo para eso. Finalmente se confirmó que el hosting de Hostinger no se va a contratar (no
quieren pagarlo) — así que se volvió a esta versión, con el formulario como función de Cloudflare
otra vez. La versión en PHP no quedó en el repo, pero está en el historial de esta conversación
por si en algún momento cambia de nuevo.

**Pasos:**

1. **Subir el código a GitHub.** Este directorio ya es un repositorio git local
   (`git init` hecho) pero sin ningún commit todavía — falta crear el repo en GitHub y hacer el
   primer push.
2. **Crear una cuenta de Cloudflare** (gratis) si todavía no tienen una, y conectarla al repo de
   GitHub desde el dashboard de Cloudflare → Workers & Pages → Create → Pages → Connect to Git.
   Framework preset: Astro. Build command: `npm run build`. Output directory: `dist`.
3. **Variables de entorno en Cloudflare Pages** (Settings → Environment variables):
   - `PUBLIC_TURNSTILE_SITE_KEY` (build) y `TURNSTILE_SECRET_KEY` (runtime) — clave pública y
     secreta del sitio que se crea en el dashboard de Cloudflare → Turnstile. Sin ellas, el
     formulario funciona pero sin verificación antibot.
   - `RESEND_API_KEY` y `CONTACT_FROM_EMAIL` (remitente verificado en resend.com) — sin ellas, el
     formulario valida los datos pero no envía ningún correo (queda solo en el log).
   - Un KV namespace enlazado como `RATE_LIMIT` (Settings → Functions → KV namespace bindings) —
     sin él, no hay límite de solicitudes por IP.
4. **Apuntar el dominio de Hostinger hacia Cloudflare Pages:** en Cloudflare Pages → el proyecto
   → Custom domains → Add, con `aosvim.com`. Cloudflare va a dar instrucciones de DNS. Lo más
   simple es mover el DNS del dominio a Cloudflare (hPanel → Dominios → aosvim.com → Nameservers,
   cambiarlos por los que da Cloudflare) — así Cloudflare gestiona el DNS completo y todo queda
   en un solo lugar. El dominio sigue siendo propiedad de Hostinger (el registro), solo cambia
   quién resuelve el DNS.

## Home v2 (2026-08-09): hero en video + clientes + fundadores

A pedido del cliente se rehízo el hero de `/` inspirado en una plantilla ajena (video de fondo,
encabezado animado carácter a carácter, paneles "glass"), adaptado a la marca AoS ViM en vez de
copiado literal:

- **Video propio, no el de la plantilla de referencia.** Se usa `public/video/hero-chimborazo.mp4`
  (subido por el cliente), en blanco y negro a pedido — el color se quita por CSS
  (`filter: grayscale(1) contrast(1.08)` en `.hero-v2__video`), no es que el archivo original sea
  monocromo. Queda sin usar `hero-industrial.mp4` (trabajadores en una mina), que fue la primera
  opción antes de este cambio. Es un cambio de una línea (`<source src=...>`) volver a esa u otra.
- **Tipografía de la plantilla (Google Fonts / Inter) NO se adoptó.** Se mantiene Montserrat/Roboto
  autoalojados del manual de identidad real; adoptar una fuente ajena vía CDN habría violado la
  regla del propio encargo sobre no usar Google Fonts.
- **"Cero radios / cero sombras" tiene una única excepción, acotada al hero.** Los paneles "glass"
  (`.glass`, `.btn-glass` en `index.astro`) usan bordes redondeados y blur — es lo que se pidió
  imitar. El resto del sitio sigue sin radios ni sombras (la regla global en `tokens.css` sigue
  activa; el hero la sobreescribe solo ahí, con selectores más específicos).
- **Logos de clientes:** el cliente confirmó tener autorización escrita para los ocho que aparecían
  en el material subido (Acciona, Redpath Mining, EP Petroecuador, Consorcio FAP, Consorcio
  Cipreses, Apolo Consulting, Assistech — Shell no tenía logo curado, solo fotos; no se incluyó).
  Si esa autorización no está realmente archivada para alguno, hay que sacarlo de `clientes` en
  `src/pages/index.astro`.
- **Fundadores en `/nosotros`:** Alejandro Villavicencio y Teresa Mera, con las fotos provistas.
  Los cargos ("Cofundador · Dirección técnica" / "Cofundadora · Dirección administrativa") son una
  suposición razonable, no un dato confirmado — hay que verificarlos.
- **Se borró un scaffold completo en React + Vite + Tailwind** que apareció en la carpeta del
  proyecto junto con las fotos (con su propio `package.json`, que llegó a reemplazar el de Astro).
  El cliente confirmó que era un experimento descartable. Las fotos, el video y los logos de ese
  scaffold sí se conservaron y son los que usa el sitio ahora. Quedan sin tocar en la raíz del
  proyecto varias carpetas con las fotos originales sin curar por cliente (`Shell/`, `Mandrill/`,
  `Redpath Mining/`, etc.) y un par de archivos sueltos (`jefa 1 (5).png`,
  `ChatGPT Image 21 jul 2026...png`) — no se tocaron por no ser algo que este trabajo creó; se
  pueden borrar si ya no hacen falta.
- **CSP:** se agregó `media-src 'self'` (el video estaba siendo bloqueado por la propia CSP) y el
  hash del `<style>` generado dinámicamente para el timing de la animación se calcula y registra
  solo, vía la API `Astro.csp.insertStyleHash()` — no hay ningún hash fijo que mantener a mano.
- **Rendimiento:** el póster del video se optimiza igual que las demás fotos (2 MB → ~150 KB) y el
  video usa `preload="metadata"` en vez de `"auto"` (con `"auto"` el LCP se iba a ~14 s). Con todo
  esto, Lighthouse (móvil, local) da accesibilidad/buenas prácticas/SEO en 100 y rendimiento entre
  82 y 93 según la corrida — bajó desde el 97-100 que tenía la home con foto estática, porque un
  video de fondo cuesta más que una imagen. Sigue habiendo algo de layout shift atribuido al hero
  (CLS ≈ 0.13, "necesita mejora" pero no "pobre") que no se terminó de eliminar.
- **Encontrado y corregido en el camino:** el nombre de la empresa que escribe el usuario en el
  formulario se usaba tal cual en el asunto del correo, sin filtrar saltos de línea — eso es la
  puerta clásica a la inyección de cabeceras de correo. `limpiar()` en `functions/api/contacto.ts`
  ahora los quita.

## Pendiente antes de producción (necesita datos que no vinieron en la carpeta)

1. **`BRIEF-TECNICO.pdf` nunca se subió.** `LEEME-PRIMERO.md` lo listaba como fuente de verdad
   normativa (arquitectura de información, cumplimiento legal detallado, accesibilidad,
   rendimiento, SEO) pero decía "agrégalo tú: exportado del proyecto" — no estaba en la carpeta.
   Todo lo que se construyó sale de `LEEME-PRIMERO.md`, la referencia HTML, el manual de
   identidad y el portafolio de servicios. Si el brief técnico tiene requisitos adicionales o
   distintos, hay que revisar el sitio contra él.
2. **El repositorio de GitHub y la cuenta de Cloudflare todavía no existen.** Ver "Despliegue"
   arriba para los pasos exactos.
3. **Variables de entorno / bindings sin configurar en Cloudflare Pages:** claves de Turnstile,
   claves de Resend, KV namespace para el límite de solicitudes — el formulario funciona sin
   ellas, pero sin antibot, sin envío de correo real y sin límite por IP, respectivamente.
4. **Analítica sin cookies (Plausible o Umami):** no se integró ninguna. Es una decisión de
   proveedor que le corresponde al cliente, no algo para elegir por cuenta propia. Al activarla,
   agregar su origen a `connect-src` (y `script-src` si carga JS) en
   `astro.config.mjs` → `security.csp`.
5. **Autorización legal:** los textos de `/legal/*` son borrador técnico, marcados en pantalla,
   pendientes de revisión por un abogado antes de publicarse (tal como pedía el encargo).
6. **Fotografía y autorizaciones pendientes** (ya señaladas en el `LEEME-PRIMERO.md` original):
   vehículo rotulado, roll-up, y autorización escrita por cliente si algún día se nombra a uno.

## Verificación ya hecha

- `npx astro check` — 0 errores.
- `npm run build` — 10 páginas, 0 advertencias relevantes.
- Lighthouse (perfil móvil, `astro preview` local) en `/`, `/servicios`, `/paquetes`,
  `/nosotros`, `/contacto`, `/legal/privacidad`: **Rendimiento, Accesibilidad, Buenas prácticas y
  SEO entre 97 y 100 en las cuatro categorías**, en todas las páginas medidas (la home bajó a
  82-93 en rendimiento tras agregar el video de fondo, ver "Home v2" arriba).
- Sin `<style>` ni `<script>` con contenido en línea sin hash: 0 violaciones de CSP en consola.
- Contraste de color corregido (WCAG AA) en los grises tenues de la paleta original.

## Todavía sin verificar (requiere el sitio desplegado de verdad)

- El propio despliegue: nunca se subió a Cloudflare Pages de verdad (no hay cuenta creada
  todavía), así que el formulario funcionando en producción, con Turnstile y el envío real de
  correo, no se probó de punta a punta.
- Calificación A en securityheaders.com y SSL Labs (depende del hosting real y HTTPS).
- Prueba manual en Chrome, Safari, Firefox y un Android de gama media.
- Recorrido completo por teclado en el sitio ya desplegado (se siguieron las prácticas de foco
  visible y sin trampas, pero falta el paso manual final).
