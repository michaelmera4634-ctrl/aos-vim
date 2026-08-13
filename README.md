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

## Despliegue: Cloudflare Workers (no Pages) + dominio en Hostinger

El dominio se compró en Hostinger, pero el hosting web del sitio es **Cloudflare**. Hostinger
solo se usa como registrador del dominio: el DNS apunta hacia Cloudflare.

Se pasó por varias rutas antes de llegar a esta — vale la pena dejarlo escrito para no repetir el
mismo camino:

1. Se armó pensando en **Cloudflare Pages** (`functions/api/contacto.ts`, convención de Pages
   Functions).
2. Se creyó que el hosting también iba a ser el compartido de Hostinger, y se reescribió el
   formulario en PHP nativo para eso. Se confirmó que no se va a contratar (no quieren pagarlo) —
   la versión en PHP no quedó en el repo.
3. Al conectar el repo de GitHub desde el dashboard de Cloudflare, la cuenta creó el recurso como
   **Worker** (modelo unificado), no como proyecto de Pages — `wrangler pages project list` lo
   confirma: no existe ningún proyecto de Pages en la cuenta. El comando de deploy que el
   dashboard tiene fijado para este recurso es `npx wrangler deploy` (el de Workers), así que la
   convención de Pages Functions (`functions/`, ruteo automático por carpetas) **nunca se
   ejecutó** — quedó como código muerto sin que fallara nada visible hasta el primer intento real
   de deploy, que sí falló (`Missing entry-point to Worker script or to assets directory`).
4. Corregido: `wrangler.jsonc` ahora declara `"main": "worker/entry.ts"` y
   `"assets": { "directory": "./dist", "binding": "ASSETS" }` — el modelo real de Workers con
   assets estáticos. `worker/entry.ts` (que ya existía sin comitear, escrito como plan B en la
   sesión anterior) sirve `dist/` vía el binding `ASSETS` y atiende `/api/contacto` a mano. Se
   borró `functions/api/contacto.ts`: es la misma lógica pero en la convención de Pages, que no
   aplica a este recurso — mantener las dos copias es lo que generó la confusión en primer lugar.

**Estado actual: desplegado y verificado.** `npx wrangler deploy` corrió con éxito desde esta
máquina (autenticada por OAuth vía `wrangler login`) — el sitio responde en
**https://aos-vim.michaelmera4634.workers.dev** (home 200, cabeceras de `public/_headers`
presentes, `/api/contacto` valida y responde `ok:true` en un POST de prueba). El push a GitHub
del fix también dispara el build automático del lado de Cloudflare (Deployments del recurso
`aos-vim`), que hasta ahora estaba en rojo (`Latest build failed`) desde el primer intento el
2026-08-09.

**Pasos que faltan:**

1. **Dominio propio (`aosvim.com`):** el sitio vive hoy en el subdominio `*.workers.dev`. Falta
   en el dashboard de Cloudflare → el Worker `aos-vim` → pestaña Domains → Add custom domain, y
   apuntar el DNS de Hostinger hacia Cloudflare (mover los nameservers en hPanel → Dominios →
   aosvim.com → Nameservers, a los que dé Cloudflare). El dominio sigue siendo propiedad de
   Hostinger (el registro), solo cambia quién resuelve el DNS.
2. **Variables de entorno / bindings** (dashboard → el Worker → Settings → Variables and
   Secrets / Bindings): `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`,
   opcionalmente `CONTACT_TO_EMAIL`, y un KV namespace enlazado como `RATE_LIMIT`. Sin ellas el
   formulario funciona igual (ya verificado) pero sin antibot, sin envío de correo real y sin
   límite por IP — ver los comentarios en `worker/entry.ts` para el detalle de cada una.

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
  puerta clásica a la inyección de cabeceras de correo. `limpiar()` en `worker/entry.ts`
  ahora los quita.

## Pendiente antes de producción (necesita datos que no vinieron en la carpeta)

1. **`BRIEF-TECNICO.pdf` nunca se subió.** `LEEME-PRIMERO.md` lo listaba como fuente de verdad
   normativa (arquitectura de información, cumplimiento legal detallado, accesibilidad,
   rendimiento, SEO) pero decía "agrégalo tú: exportado del proyecto" — no estaba en la carpeta.
   Todo lo que se construyó sale de `LEEME-PRIMERO.md`, la referencia HTML, el manual de
   identidad y el portafolio de servicios. Si el brief técnico tiene requisitos adicionales o
   distintos, hay que revisar el sitio contra él.
2. **Dominio propio y variables de entorno sin configurar.** El sitio ya está desplegado (ver
   "Despliegue" arriba) pero en el subdominio `workers.dev`, sin `aosvim.com` apuntado todavía y
   sin las claves de Turnstile/Resend ni el KV de rate-limit.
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

## Todavía sin verificar

- El sitio ya está desplegado de verdad (https://aos-vim.michaelmera4634.workers.dev) y el
  formulario valida y responde correctamente, pero **sin** Turnstile ni envío real de correo
  (faltan las claves — ver "Despliegue" arriba). El flujo completo con antibot y correo real no
  se ha probado de punta a punta.
- Calificación A en securityheaders.com y SSL Labs — se puede probar ya contra el subdominio
  `workers.dev`, pero el resultado definitivo depende del dominio propio.
- Prueba manual en Chrome, Safari, Firefox y un Android de gama media.
- Recorrido completo por teclado en el sitio ya desplegado (se siguieron las prácticas de foco
  visible y sin trampas, pero falta el paso manual final).
