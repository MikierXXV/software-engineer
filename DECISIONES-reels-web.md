# Reels en la web · decisiones y fichas de ejecución

Fecha: 2026-12-04 · autor: Diseño-reels-web (arquitecto) · encargo e-b7a24e / tarea t-351666.
Este documento **no cambia código**. Fija qué reels entran en el sitio, cómo llegan, dónde se ven y cómo se comprueba.
Lo marcado **[Migue]** espera su decisión; mientras no la dé, vale la opción recomendada.

---

## Decisiones de Migue (04-12) · mandan sobre lo que sigue

1. **Las dos versiones**: la A (mentalista) es la principal y la B (juego) la alternativa, en el concepto («Ver versión juego»)
   y en la sección Reels. El carrusel usa solo la A.
2. **Entran los que vaya aprobando, por tandas**: la lista es `aprobados` en `fuentes/reels.json` (un solo fichero de datos);
   añadir un id y ejecutar `npm run importar-reels` basta, sin tocar código. **Ahora está vacía** y así se publica.
3. **Carrusel encima de la tabla de temas.**
4. **Solo en la versión española.**

Cambian respecto al diseño: §4 «Peso» cuenta ya las dos versiones; la pregunta 2 queda contestada con «sí»; en vez de un
`aprobado` por fila hay una lista aparte, y las reglas de W2 viven en `scripts/validar-reels.mjs` (parte de `npm run validar`).

---

## 1. Inventario

21 conceptos con reel, cada uno en dos versiones con **la misma voz** (sha1 idéntico): **A** = mentalista (subtítulo quemado,
plano 3D) y **B** = juego (caja de diálogo y cartas, sin subtítulo). 42 MP4 en
`C:/Users/migue/videos-cortos/reel/reels/<carpeta>/salida/<carpeta>.mp4`, con `<carpeta>-portada.png`, `post.md` y `guion.json`.
La carpeta B es la de A con `-juego`. **Ninguno está publicado ni visto entero por Migue**: todos siguen en PARADA.

| Lote | Carpeta A (`se-…`) | Concepto del sitio (`#/c/<id>`) | Familia | Dur. | Estado (según INDICE / VISIONADO) |
|---|---|---|---|---|---|
| piloto | `condiciones-de-carrera` | `condiciones-de-carrera` | backend | 55,56 | Pendiente de visionado. B con nombres de carta recuperados |
| 1 | `idempotencia` | `idempotencia` | backend | 52,43 | Pendiente de visionado (sin VISIONADO.md; `ESCUCHAR.md` por reel) |
| 1 | `event-loop` | `event-loop` | frontend | 55,10 | Ídem |
| 1 | `busqueda-binaria` | `busqueda-binaria` | fundamentos-cs | 53,30 | Ídem; Migue aprobó la excepción Q1 de la frase 6 |
| 1 | `circuit-breaker` | `circuit-breaker-y-fallos-en-cascada` | arquitectura | 50,82 | Ídem; excepción Q1 de la frase 10 **provisional**, a confirmar al verlo |
| 1 | `prompt-injection` | `prompt-injection` | ia-agentes | 51,52 | Ídem; escuchar la «t» de «prompt» |
| 2 | `autenticacion-y-autorizacion` | `autenticacion-y-autorizacion` | backend | 57,42 | QA: Vale A y B. Pendiente de Migue |
| 2 | `indices-de-base-de-datos` | `indices-de-base-de-datos` | bases-de-datos | 52,47 | Vale A y B. Pregunta abierta: ¿3,41 pal/s suena rápido? |
| 2 | `programacion-dinamica` | `programacion-dinamica` | fundamentos-cs | 56,48 | Vale A y B (B: índices pequeños, retoque opcional) |
| 2 | `mutation-testing` | `cobertura-y-mutation-testing` | proceso | 54,97 | Vale A y B (B retocado) |
| 2 | `feature-flags` | `feature-flags` | cloud-devops | 53,83 | Vale A y B |
| 3 | `git-ramas-y-merge` | `git-ramas-y-merge` | herramientas | 58,30 | Vale A y B. Pregunta abierta: pronunciación de «Git», «merge» |
| 3 | `maquinas-de-estado` | `maquinas-de-estado` | diseno-software | 51,85 | Vale A y B (portada B retocada) |
| 3 | `escalado-horizontal` | `escalado-horizontal-y-balanceo` | arquitectura | 54,91 | Vale A y B |
| 3 | `ventana-de-contexto` | `ventana-de-contexto` | ia-agentes | 54,18 | Vale A y B |
| 3 | `observabilidad-y-slo` | `observabilidad-y-slo` | cloud-devops | 55,55 | Vale A y B (B retocado). Frases 7 y 12 aprobadas por Migue; 5 pausas > 0,4 s por decidir |
| 4 | `normalizacion` | `normalizacion` | bases-de-datos | 57,15 | Vale (A retocado). **Falta su fila en `reels/INDICE.md`** |
| 4 | `estimacion-de-tareas` | `estimacion-de-tareas` | proceso | 52,52 | Vale (B retocado) |
| 4 | `contenedores-docker` | `contenedores-docker` | cloud-devops | 51,36 | Vale (A y B retocados) |
| 4 | `dom-y-dom-virtual` | `dom-y-dom-virtual` | frontend | 54,13 | Vale (B retocado) |
| 4 | `llm-y-tokens` | `llm-y-tokens` | ia-agentes | 55,54 | Vale (B retocado) |

Tres carpetas no se llaman como su concepto (`circuit-breaker`, `mutation-testing`, `escalado-horizontal`): el importador lleva
una tabla carpeta → concepto, como el de mentalista. «Vale» es el veredicto de la QA automática y de los subagentes, **no** el
de Migue: en ningún lote se ha oído el audio.

## 2. Cómo enlaza hoy la web al vídeo de BettaTech

- Cada concepto trae `video: { url, titulo }` (la URL con `&t=`) en `content/<idioma>/conceptos/<id>.json`, compuesto desde
  `fuentes/`.
- `src/main.ts:453`: botón «Ver el vídeo ↗» en la cabecera del concepto (`.cab-acc`), que abre YouTube fuera.
- `src/main.ts:468`: línea «Fuente: BettaTech, «título»» al final; y `tambien_en` debajo.
- `src/app/paleta.ts:115`: en la paleta ⌘K, Mayús+Intro abre el vídeo.
- Regla 4 de `CLAUDE.md`: un único «Ver el vídeo ↗» en la cabecera, sin minutos; BettaTech solo en la línea de fuente y el pie.

## 3. Qué se reutiliza de mentalista (sin reinventar)

| Pieza de mentalista | Qué hace | Cómo se trae |
|---|---|---|
| `scripts/importar-reels.mjs` | Transcodifica a 720×1280 H.264 (`crf 23`, `-preset slow`, tope por vídeo con bitrate calculado por duración, AAC 96 k, `+faststart`), saca `póster.webp` (720) y `-mini.webp` (360) de la portada PNG, salta lo que no ha cambiado (huella tamaño+fecha) y escribe el manifiesto | **Se copia** y se cambia solo: la tabla carpeta → concepto (sale de `fuentes/reels.json`, ver W1), el título (de `guion.json.portada`, no del post) y la ruta del manifiesto |
| `src/ui/carrusel.ts` + `carrusel.css` | Carrusel con scroll-snap nativo; **un solo `<video>` con `src` a la vez** (`preload="none"`, el resto sin `src`); en táctil **nada se descarga ni arranca hasta el primer toque**; en escritorio arranca en silencio la diapositiva centrada si es visible; respeta `prefers-reduced-motion`; se calla fuera de pantalla (IntersectionObserver) y con la pestaña oculta; al acabar pasa al siguiente; `desmontarCarrusel()` para el router | **Se porta** a `src/reels/carrusel.ts` con la misma lógica, línea por línea |
| `src/ui/reel.ts` | Fachada: un `<button>` con el póster y ▶; el `<video>` **no existe hasta el clic** (por eso puede sonar sin chocar con el autoplay). Modo `linea` (se reproduce en su sitio) y `dialogo` (`<dialog>` modal que al cerrar retira el vídeo). Un manejador delegado y «solo suena uno a la vez». Bloque «Qué se ve y qué se dice» con descripción y transcripción | **Se porta** a `src/reels/reel.ts` |
| `src/ui/pagina-reels.ts` | Página `#/reels` con todos | **Se porta** como vista nueva |

Lo que **cambia** al portarlo (reglas del proyecto, no negociables):
1. **Ningún texto en el código** (regla 2): «Activar sonido», «Reproducir el reel», «Ver todos los reels →», «n de N»,
   «Qué se ve y qué se dice», «Transcripción», etc. pasan a claves `reels.*` en `content/es/ui.json` y `content/en/ui.json`.
2. **Tokens** (regla 5): `carrusel.css` usa medidas propias y clases Tailwind (`scroll-mt-20`, `text-xs`…). Aquí no hay
   Tailwind: se reescribe en `src/estilos/reels.css` con `var(--…)` de `design/tokens.css`. Si falta un token (ancho de diapositiva,
   proporción 9:16), se añade a `design/tokens.json` y `tokens.css`, no se pone suelto.
3. **El acento de la familia** sale de `acentoDe(familia_id)` (como `--acento` en el concepto), no de `data-fam` con CSS propio.
4. **BettaTech fuera del reel**: el `post.md` dice «Fuente: BettaTech…» en singular; el importador de mentalista solo lee
   `Fuentes:` (plural), así que no lo recoge. Se mantiene así a propósito y W2 lo comprueba.

**Descartado**: escribir un reproductor propio, usar `<iframe>` de YouTube/Instagram (rastreo y peso de terceros) y un
`<video preload="metadata">` por tarjeta (descarga cabeceras de 21 vídeos al abrir la portada).

## 4. Alojamiento y peso

| Medida | Valor |
|---|---|
| Los 42 originales | 385,7 MB (media 9,2 MB, máx. 11,7): **no se publican tal cual** |
| Mentalista tras recomprimir (16 reels, 720×1280) | 55,5 MB, media 3,47 MB; pósteres 479 KB en total |
| SE, solo la versión principal (21) | **≈ 75 MB** estimados (21 × 3,5) · pósteres ≈ 0,6 MB |
| SE, A y B (42) | ≈ 150 MB |
| `dist/` hoy | 3,1 MB |

- **Recomprimir sí, siempre**, con el importador (paso W1). Tope por vídeo **6,5 MB** como en mentalista; se espera 3-4 MB.
- **GitHub Pages**: sitio publicado ≤ 1 GB, fichero ≤ 100 MB (límite de git), ancho de banda orientativo 100 GB/mes. 75 MB caben de
  sobra; 150 MB también, pero dobla el repo y cada retoque que se reimporta queda en el historial para siempre.
- **Dónde viven**: en `public/reels/` del repo, como mentalista. Descartados: Git LFS (Pages no lo sirve sin configurar el
  checkout, y la cuota gratis es 1 GB/mes de descarga), *releases* de GitHub (se sirven como descarga, sin garantía de rangos para
  `<video>`) y un CDN externo (coste y otra cuenta).
- **LCP de la portada**: hoy lo marca el título/la rejilla. El carrusel no puede empeorarlo: el póster de la primera diapositiva
  es un webp de ~30 KB con `width/height` puestos (CLS 0); ningún MP4 se pide al cargar (en táctil, ni al hacer scroll hasta el
  primer toque). Presupuesto nuevo en `presupuestos.json`: **`reels_bytes_video_en_carga: 0`** y **`reels_total_mb: 100`**.
- **Tope total, historial**: 100 → 200 MB al publicar A y juego (lotes 1-5, 177 MB) → **300 MB** con el lote 6 (2026-12-08,
  límite fijado por Migue). Lo comprueba `scripts/validar-reels.mjs` con `reels_total_mb` de `presupuestos.json`.

## 5. Diseño de los tres sitios

### 5.1 Página «Reels» (`#/reels`)
- Vista nueva en `src/app/rutas.ts` (`vista: 'reels'`), enlazada desde la cabecera y el pie, y desde «Ver todos los reels →».
- Rejilla de fachadas en modo `linea` (columna), agrupadas por familia en el orden de `familias.json`; cada una con su título
  (la portada del reel: «Pagas una vez y cobran dos»), el concepto y «Leer el concepto →», y «Qué se ve y qué se dice».
- Si Migue quiere publicar también la otra versión: un conmutador «Versión mentalista / juego» por reel, solo en esta página.

### 5.2 Concepto con reel (la «tarjeta» de `#/c/<id>`)
- **Cabecera**: en `.cab-acc`, donde hoy está «Ver el vídeo ↗», va la **fachada del reel principal en modo `dialogo`**: un póster
  mini (≈ 72 px de ancho, 9:16) con ▶, «Ver el reel» y la duración. Abre el `<dialog>`; no empuja la máquina hacia abajo ni carga
  nada hasta el clic. El concepto sigue empezando por la máquina.
- **BettaTech al final, como sugerencia complementaria**: la línea «Fuente: BettaTech, «título»» se convierte en un bloque
  «Para ir más a fondo» con el enlace «Ver el vídeo de BettaTech ↗» (la misma URL con `&t=`, sin mostrar el minuto). Sigue
  siendo **una** mención de BettaTech en el concepto (más el pie): la regla 4 cambia de sitio el botón, no las menciones.
- **Concepto sin reel** (65 de 86): igual que hoy.
- Paleta ⌘K: Mayús+Intro sigue abriendo el vídeo de BettaTech (no cambia).
- En la tarjeta de la rejilla de la portada, una marca pequeña «▶ reel» (pictograma + texto oculto), para que se sepa cuáles
  tienen. Opcional; sin filtro nuevo.

### 5.3 Carrusel en la portada
- Entre la presentación (`ponerPortada`) y la barra de búsqueda, **solo en la portada sin filtros ni búsqueda** (con `?q`, `?f`
  o `?m` se oculta: quien filtra quiere la Tabla). Título «Reels», subtítulo «Menos de un minuto cada uno. Empiezan en silencio.»
  y «Ver todos los reels →».
- Orden: el de las familias y, dentro, el del concepto (como mentalista).
- Comportamiento: el de mentalista sin tocar (ver §3). `desmontarCarrusel()` se llama en `pintar()` al cambiar de vista,
  junto a `soltarMaquina()`; `cerrarDialogoReel()` también.

### 5.4 Idiomas
Los reels están en español. **[Migue]** Recomendado: en `/en` **no se muestran** (ni carrusel, ni página, ni fachada; el
concepto queda como hoy). Las claves `reels.*` existen igual en `en/ui.json` porque `check-idiomas` lo exige.

## 6. Fichas de ejecución

Orden: W1 → W2 → (W3 ∥ W4 ∥ W5 tras W3) → W6. Nada de esto se publica hasta que Migue apruebe la lista de W1.
Reparto propuesto: W1-W2 un agente de contenido/scripts; W3-W5 **Cierre-piloto** (frontend); W6 un `auditor-visual`.

### W1 · Lista de publicación e importador
- **Ficheros**: `fuentes/reels.json` (nuevo), `scripts/importar-reels.mjs` (nuevo, copia del de mentalista), `public/reels/*`
  (generado), `content/reels.json` (generado, sin idioma: los reels son solo `es`), `package.json` (`"importar-reels"`).
- **`fuentes/reels.json`**: `{ "variante_principal": "A", "reels": [{ "carpeta": "se-idempotencia", "concepto": "idempotencia", "aprobado": false }, …] }`
  con las 21 filas de §1. **Solo se importan las `aprobado: true`**, y ese campo lo pone el jefe cuando Migue da el visto bueno.
- **Manifiesto** por reel: `concepto`, `titulo` (= `guion.json.portada` sin `|`), `descripcion` (alt text de `post.md`),
  `transcripcion` (frases de `guion.json`), `duracion`, `video`, `poster`, `miniatura`, `bytes`, `huella`, `variante`.
- El importador necesita `ffmpeg`: **no** entra en `npm run validar` ni en CI; se corre a mano y se suben sus salidas.
- **Aceptación**: con 3 reels marcados, `npm run importar-reels` deja 3 × (mp4 ≤ 6,5 MB, 720×1280, `faststart`; webp 720 y 360)
  y el manifiesto; reejecutarlo sin cambios no transcodifica nada («iguales: 3»).
- **Comprobar**: `ffprobe` de un mp4 (dimensiones, `moov` al principio), tamaño de `public/reels/`.

### W2 · Validación (bloquea el despliegue, regla 6)
- **Ficheros**: una regla para `content/reels.json` en `content/reglas.json`, `scripts/validar-contenido.mjs`
  (solo si la regla no se puede expresar en `reglas.json`), `presupuestos.json`.
- **Reglas**: cada `concepto` existe; cada fichero de `video/poster/miniatura` existe en `public/`; `bytes` ≤ 6,5 MB; suma ≤
  `reels_total_mb`; ningún texto del manifiesto contiene «BettaTech» ni un minuto (`\d+:\d\d`); no hay dos reels del mismo concepto.
- **Aceptación**: quitar un webp o poner un concepto inexistente hace fallar `npm run validar`.

### W3 · Módulo de reels (port de mentalista)
- **Ficheros**: `src/reels/{reel.ts, carrusel.ts, pagina.ts}`, `src/app/contenido.ts` (tipo `Reel` y `reelDeConcepto`),
  `src/estilos/reels.css`, `content/{es,en}/ui.json` (claves `reels.*`), `design/tokens.{json,css}` si falta algún valor.
- **Aceptación**: la lógica de §3 intacta (un solo `src`, primer toque en táctil, movimiento reducido, desmontaje); ningún texto
  literal (`check-idiomas` en verde); ningún valor suelto en el CSS; 44 px de objetivo táctil en ▶, sonido y flechas.

### W4 · Concepto con reel
- **Ficheros**: `src/main.ts` (`pintarConcepto`: fachada en `.cab-acc` y bloque «Para ir más a fondo»; `pintar`: desmontajes),
  `src/estilos/app.css`, `content/{es,en}/ui.json`, **`CLAUDE.md`** (regla 4 reescrita: «con reel, el vídeo de BettaTech va al
  final como sugerencia; sin reel, en la cabecera»).
- **Aceptación**: en `#/c/idempotencia` la máquina sigue siendo lo primero bajo la cabecera; el reel abre en diálogo y al cerrarlo
  no queda ningún `<video>` en el DOM; BettaTech aparece una vez en el artículo; el minuto no se ve; en `#/c/observer` nada cambia.

### W5 · Portada y página Reels
- **Ficheros**: `src/main.ts` (`armarPortada`/`rellenarPortada`: carrusel solo sin filtros; vista `reels`), `src/app/rutas.ts`
  (`#/reels`), cabecera y pie (enlace), `src/estilos/app.css`, `ui.json`.
- **Aceptación**: con `?f=backend` el carrusel no está; `#/reels` lista los reels aprobados por familia; en `/en` no aparece nada
  de reels (si Migue acepta §5.4).

### W6 · Comprobación en navegador
- **Ficheros**: `presupuestos.json` (`rutas` + `"#/reels"` y `"#/c/idempotencia"`; claves de §4), `scripts/auditar.mjs` (contar bytes
  de `video/mp4` pedidos en la carga de cada ruta y compararlos con `reels_bytes_video_en_carga`).
- **Correr**: `npm run build && npx vite preview --port 4173`, luego `npm run capturar` y `npm run auditar` (o el agente
  `auditor-visual`). Con la RAM justa, **uno cada vez** y sin otros Chromium abiertos.
- **Aceptación**: `capturar` sin errores mudos, sin rótulos recortados ni objetivos táctiles < 44 px en las rutas nuevas, en 2 temas
  × 2 anchos; `auditar`: LCP de la portada ≤ 2500 ms en «móvil de gama baja», CLS ≤ 0,1, 0 bytes de MP4 en la carga de todas las
  rutas; el carrusel visible en las capturas de portada y el diálogo abierto en una captura del concepto (revisadas por subagente).

## 7. Riesgos
1. **Publicar sin visto bueno**: todos están en PARADA. Mitigación: `aprobado` en W1, que solo pone el jefe tras Migue.
2. **Peso del historial**: cada reimportación de un reel retocado deja ~3,5 MB más en git. Mitigación: importar después de los
   retoques, no antes.
3. **Regla 4 de CLAUDE.md**: el diseño la cambia; W4 la reescribe en el mismo cambio para que no se contradigan.
4. **Autoplay en escritorio**: arranca en silencio la diapositiva centrada si es visible; si molesta, se quita con una línea
   (`esperaToque = true` siempre).

## Preguntas para Migue (con la recomendación)
1. **¿Versión principal A (mentalista) o B (juego)?** → **A**: se lee mejor en el móvil (rótulos de B pequeños, según la QA del
   Lote 2) y lleva subtítulo, que en la web se ve en silencio.
2. **¿Se publica también la otra versión?** → **No**: dobla el peso (≈ 150 MB) y el historial; B queda para redes.
3. **¿Qué reels entran?** → **Los que veas y apruebes**, por tandas; basta ver la A de cada concepto (la voz es la misma).
4. **¿BettaTech al final solo en los conceptos con reel, o en los 86?** → **Solo con reel**; los demás, como hoy.
5. **¿Carrusel encima de la Tabla (solo sin filtros) o debajo?** → **Encima**: debajo de 86 tarjetas no lo ve nadie.
6. **¿En inglés?** → **No se muestran** (están en español).
