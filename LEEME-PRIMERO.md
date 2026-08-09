# AoS ViM — Encargo de desarrollo web

Copia el bloque de abajo y pégalo como primer mensaje en Claude Code,
con esta carpeta completa abierta como proyecto.

---

## MENSAJE PARA CLAUDE CODE

Construye el sitio web de AoS ViM, una firma ecuatoriana de consultoría
técnica en seguridad industrial e ingeniería. Dominio y alojamiento ya
están contratados.

### Fuentes de verdad, en este orden de prioridad

1. `referencia/home-referencia.dc.html` — el diseño aprobado de la home.
   Es la referencia EXACTA: colores, tamaños, espaciados, jerarquía y
   textos salen de ahí. Ábrelo en el navegador para verlo renderizado.
   Está escrito con estilos en línea y un runtime propio (`support.js`);
   no copies esa arquitectura — extrae el diseño y reconstrúyelo en Astro
   con CSS limpio.

2. `BRIEF-TECNICO.pdf` — arquitectura de información, tokens de diseño,
   requisitos de seguridad, cumplimiento legal ecuatoriano, accesibilidad,
   rendimiento y SEO. Es normativo, no orientativo.

3. `MANUAL-DE-IDENTIDAD.pdf` — reglas de marca. Ante cualquier duda de
   color, tipografía, uso del logo o estilo fotográfico, manda este.

### Stack obligatorio

- Astro 5, salida estática
- CSS nativo con variables. Sin Tailwind, sin librerías de UI
- Sin librerías de animación: CSS puro
- Fuentes AUTOALOJADAS en woff2 (Montserrat 700/800/900, Roboto
  300/400/500/700, Roboto Mono 400/500). NO enlaces a Google Fonts:
  transferir la IP del visitante a un tercero es un problema bajo la
  ley ecuatoriana de protección de datos
- Contenido en Markdown dentro del repositorio. Sin base de datos
- Formulario: endpoint serverless propio con validación en servidor,
  límite por IP y campo trampa. Turnstile como antibot
- Analítica sin cookies (Plausible o Umami)

### Alcance de esta primera entrega — Fase 1

- `/` home completa, fiel a la referencia
- `/servicios` índice de las siete líneas
- `/paquetes` los tres paquetes comerciales
- `/nosotros` equipo y método
- `/contacto` formulario operativo
- `/legal/privacidad`, `/legal/terminos`, `/legal/cookies`,
  `/legal/derechos` — como BORRADORES claramente marcados para revisión
  de abogado

### Reglas duras

- Cabeceras de seguridad de la página 08 del brief, completas.
  Sin `unsafe-inline` ni `unsafe-eval` en la CSP
- Casilla de consentimiento SIN marcar por defecto en el formulario
- RUC 0603440660001 visible en el pie de todas las páginas
- Todo el movimiento se desactiva bajo `prefers-reduced-motion: reduce`
- Cero radios de borde. Cero sombras. Se usa borde de 1px
- Área táctil mínima 44 × 44 px en móvil
- Ningún nombre ni logotipo de cliente en el sitio
- No añadas ninguna dependencia, fuente externa ni servicio de terceros
  que reciba datos personales sin preguntarme primero

### Criterio de aceptación

Antes de considerar la Fase 1 entregada:

- Calificación A en securityheaders.com y en SSL Labs
- Lighthouse ≥ 95 en las cuatro categorías, medido en móvil
- Recorrido completo por teclado sin trampas de foco
- Formulario probado con envío legítimo, con bot y con límite de tasa
- Prueba real en Chrome, Safari, Firefox y un Android de gama media

Empieza analizando la referencia y el brief, y muéstrame tu plan antes
de escribir código.

---

## CONTENIDO DE ESTA CARPETA

```
referencia/
  home-referencia.dc.html   Diseño aprobado de la home
  support.js                Runtime que necesita el archivo anterior

assets/
  logos/                    8 SVG + 5 favicons PNG
  fotos/                    6 fotografías reales de campo

BRIEF-TECNICO.pdf           (agrégalo tú: exportado del proyecto)
MANUAL-DE-IDENTIDAD.pdf     (agrégalo tú: exportado del proyecto)
```

## DATOS DE LA EMPRESA

```
Razón social   AoS ViM — Consultorías Técnicas de Ingeniería
               y Seguridad Industrial
RUC            0603440660001
Teléfonos      03 500 1835
               09 8835 5632
               09 8333 9818
Correo         aosvim@outlook.com
Dominio        aosvim.com
Ubicación      Riobamba, Ecuador — cobertura nacional
```

## PALETA

```
Naranja marca   #F47C20    acento, CTA, cifras
Negro marca     #0E0E0E    fondo por defecto
Superficie      #111111    tarjetas y paneles
Superficie 2    #0B0B0B    secciones alternas
Borde           #1E1E1E
Borde fuerte    #2A2A2A
Texto           #FFFFFF
Texto atenuado  #9A9A9A
Texto tenue     #777777
Hover acento    #FF9A4D
Foco            #FFB37A
```

## PENDIENTES QUE NO RESUELVE EL DESARROLLO

- Los textos legales necesitan revisión de un abogado antes de publicar
- Fotografía de vehículo rotulado y roll up (aún no existe)
- Autorización escrita archivada por cada cliente o proyecto que se
  quiera mencionar en el sitio
- Si algún día aparece el archivo .ai original del logo, reemplazar los
  SVG de `assets/logos/` — los actuales están vectorizados desde PNG
