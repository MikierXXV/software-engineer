# Propuesta de rediseño · software-engineer

Tarea t-d83b91 · Dedalo-2 (UI/UX) · encargo e-7bea7a. **Es una parada: nada se implementa hasta que el humano dé el visto bueno.**
Referencias en `fuentes/referencias-diseno.md` (basadas en conocimiento previo de esas webs, no en visita en vivo). Diagnóstico de partida: `notas/diagnostico.md`.

## Qué se ve

| Pantalla | Fichero | Qué enseña |
|---|---|---|
| Portada | `maquetas/portada.html` | Buscador + «Filtros» + franja de familias. **Funciona**: filtra los 86 conceptos reales, abre el panel de tipos, quita filtros. |
| Concepto | `maquetas/concepto.html` | Observer con su texto real, la máquina funcionando (pull/push, 6 pasos), índice lateral, relacionados, ruta. |
| Visualización | `maquetas/visualizacion.html` | Dos máquinas reales (Observer y SOLID con sus 5 principios) y una hoja de estados de botones (hover, pulsado, foco, desactivado). |

Son HTML autocontenidos (CSS, JS y las dos tipografías del sitio incrustados): se abren con doble clic. Tema: se elige con el botón o con `?tema=claro|oscuro`. Capturas en `maquetas/capturas/` (24 PNG: 3 pantallas × 2 anchos × 2 temas, más portada filtrada por familia, panel de filtros y paso 4 de la máquina). Nombre: `<pantalla>-<escritorio-1440|movil-390>-<claro|oscuro>.png`.

Las maquetas **no tocan `src/` ni `content/`**: los datos salen de lectura de `content/es/`.

## Medidas: antes y después (1440 / 390, tema oscuro)

| | Hoy | Propuesta |
|---|---|---|
| Titular de portada | 64 / 40 px | **44 / 30 px** |
| Buscador | 56 px alto, 24 px letra | **44 px, 16 px** |
| Pills de filtro | 44 px alto, 15 px; **19 pills = 556 px** en móvil | **34 px, 14 px; una sola franja de 42 px** (desplazable) + botón «Filtros» |
| Título de familia | 40 / 29 px | **24 / 20 px** |
| Primera tarjeta, móvil | y = 1115 | **y = 461** (cabe en la primera pantalla) |
| Altura de página | 7 801 / 18 917 px | **4 114 / 4 525 px** |
| Titular de concepto | 64 / 38 px | **40 / 28 px** |

(Las medidas propuestas están tomadas del DOM de las maquetas; las de «hoy», de `notas/diagnostico.md`.)

## Tokens propuestos

Están al principio del CSS de cada maqueta. Paleta, acentos por familia y espaciado de 4 px **no cambian**; cambia la escala tipográfica y se añaden tres alturas.

| Token | Valor (móvil → escritorio) | Uso |
|---|---|---|
| `--t-xs` | 12 px | contadores, etiquetas |
| `--t-sm` | 14 px | chips, botones, meta |
| `--t-base` | 16 px | interfaz y buscador (≥ 16 px evita el zoom de iOS) |
| `--t-lectura` | 16 → 17 px | cuerpo de lectura |
| `--t-md` | 17 → 19 px | título de tarjeta, entradilla |
| `--t-lg` | 20 → 24 px | título de familia y de sección |
| `--t-xl` | 28 → 40 px | titular de concepto |
| `--t-hero` | 30 → 44 px | titular de portada |
| `--alto-ui` | 44 px | buscador, botón primario (objetivo táctil) |
| `--alto-chip` | 34 px | chip visible; el área táctil llega a 44 px con un pseudo-elemento invisible |
| `--medida` | 68ch | ancho del texto (ya existía) |

Escala de razón ≈ 1,25. El espaciado es la escala de 4 px actual (`--e1`…`--e16`).

## Decisiones y su porqué

### 1. Filtrado: una barra, una franja, un panel
**Hoy** 19 pills en dos bloques. **Propuesta**: buscador compacto + botón «Filtros» (con insignia si hay filtro de tipo) y debajo **una franja de familias** desplazable con punto de color y contador; los **7 tipos van dentro del panel** (popover en escritorio, hoja inferior en móvil). Lo activo aparece como píldoras quitables con «Limpiar», y el recuento («13 conceptos») se anuncia con `aria-live`.
*Porqué.* Más de ~6 opciones de un mismo nivel se resuelven con un menú (Linear, roadmap.sh); las familias se conservan visibles porque son la forma natural de explorar el catálogo y el contador evita pulsar a ciegas. Libera 514 px verticales en móvil.
*Se conserva*: filtros como enlaces en el fragmento (`#/?f=…&m=…`), combinación familia + tipo + búsqueda.
*Añadido*: conservar la posición de scroll al filtrar (hoy salta arriba).

### 2. Portada: «vista previa» por familia en vez de las 86 baldosas
En «Todas» cada familia enseña **4 conceptos y un enlace «Ver los 13 →»** que activa su filtro; con cualquier filtro se ven todos. La página baja de 18 917 a 4 525 px en móvil. *Porqué:* con 86 elementos, listar todo es lo que hace «poco atractivo» y lo que oculta la estructura. Es una decisión de producto: **ver pregunta 2** abajo.

### 3. Tarjeta de concepto: tarjeta en escritorio, fila en móvil
Escritorio: símbolo + título (serif) + **una frase del resumen** (2 líneas) + tipo; 4 columnas de ≈ 270 px. Móvil: **filas de 64–72 px** agrupadas en una lista con chevron, sin resumen. *Porqué:* la frase y el tipo dan algo que leer antes de entrar (hoy solo hay nombre y minuto); en móvil la lista es lo más denso que sigue siendo tocable. El resumen es la primera frase del `resumen` ya existente: sin texto nuevo en contenido.

### 4. Controles de la máquina: una barra de transporte
Orden y jerarquía (VisuAlgo + Brilliant): **pista de progreso con marca por paso (clicable)** → «PASO 4 DE 6» + texto del paso → `[▶ Reproducir]` primario relleno con relieve · `[◀]` `[▶| Paso]` secundarios · `[⟲ Reiniciar]` fantasma. En móvil el primario ocupa todo el ancho (48 px). Los parámetros van **encima del lienzo con rótulo** y son un control segmentado; con cinco opciones (SOLID) **se desplaza en horizontal en vez de apilarse en cuatro filas**. Cambiar un parámetro **reinicia en el paso 1**. Atajos: espacio y flechas con el lienzo enfocado. Se respeta `prefers-reduced-motion` (los mensajes aparecen sin viajar).
*Porqué:* hoy los tres botones son del mismo peso y el avance no se ve; el botón apetecible (relieve, pulsación física: Comeau) invita a empezar.
*Textos nuevos*: «Paso anterior» (solo etiqueta accesible). Resto: los de `ui.json` (`reproducir`, `pausa`, `paso_siguiente`, `reiniciar`).

### 5. Vídeo y crédito
**Un único** botón secundario «Ver el vídeo ↗» (abre en otra pestaña; texto oculto lo anuncia) en la cabecera del concepto. **Sin minuto en ninguna parte**: ni en tarjetas, ni en el botón, ni en la línea de fuente, ni en la paleta ⌘K. La URL puede seguir llevando `&t=`. Se elimina la sección «Míralo en BettaTech» y el capítulo entre paréntesis. BettaTech queda en una línea pequeña al final de la página («Fuente: BettaTech, «título».», estilo The Pudding) y en el pie; **fuera de la entradilla**. Entradilla nueva: «86 conceptos de ingeniería de software, explicados paso a paso y con máquinas que se tocan.»
*Porqué:* es lo que pide el encargo y quita las 3 repeticiones por página.
*Efecto en datos* (a implementar, no hecho): `video.inicio` deja de mostrarse; sigue en los datos para la URL.

### 6. Página de concepto: esqueleto fijo
Migas (← La Tabla / familia) → símbolo + tipo → titular → resumen → «Ver el vídeo» → **máquina** → «Qué estás viendo» (la alternativa textual + la idea) → explicación → puntos → matices → relacionados → fuente → ruta anterior/siguiente. **Índice «En esta página» fijo a la derecha** desde 1100 px (Refactoring Guru). La máquina sube sobre la explicación larga (Ciechanowski): la gente viene a verla.

### 7. Tono y color
Sin cambios de paleta ni de acentos. El acento de familia ahora aparece en el punto, el símbolo, la marca del paso y el borde al pasar el ratón; el color naranja de acción queda **solo para lo accionable** (Reproducir, enlaces, insignia). El estado activo no depende del color (borde + peso + fondo).

## Preguntas para el humano (decisiones)

1. **¿Aprobáis la dirección general** (franja de familias + panel «Filtros», tarjetas/filas, barra de transporte)?
2. **Portada «4 por familia + Ver los N»** frente a listar las 86 siempre. Lo primero es mucho más ligero y se ve; lo segundo no cambia la lógica actual. Recomiendo lo primero.
3. **Resumen de una frase en las tarjetas de escritorio**: ¿sí (recomendado) o solo título?
4. **Vídeo incrustado (opción aparte, no incluida en las maquetas).** Si se quisiera, iría como una sección «Vídeo» *debajo* de la explicación, con un póster y carga solo al pulsar (`youtube-nocookie.com` + `start=`), sin tocar el rendimiento de la página ni el crédito. Costes: cambia el presupuesto de rendimiento/JS y trae el aviso de privacidad de un tercero; contradice parcialmente «sin tiempos» si se quiere abrir en el minuto. **No lo recomiendo** ahora: la intención es dejar el vídeo como crédito discreto.
5. **Estado «visto»** por concepto, local en el navegador (idea de roadmap.sh): fuera del alcance base; ¿se quiere en una fase posterior?

## Lo que no he comprobado
- Contraste AA medido con `npm run validar:contraste`: no lo he ejecutado. Los colores de texto y acento son los actuales (ya validados), y los nuevos usos son texto sobre fondo elevado con mezcla del acento al 10–16 %; **hay que medirlos** al implementar.
- Pruebas con lector de pantalla y teclado completo: solo he cuidado la semántica (roles, `aria-pressed`, `aria-live`, foco visible), no la he probado.
- Rendimiento y CLS: la maqueta incrusta fuentes en base64; en el sitio real seguirán servidas por `font-face` con sus métricas de respaldo.
- Rótulos de la máquina «sin vídeos»/«sin ver» son contenido existente; no se tocan.
- La paleta ⌘K y las páginas de ruta no están maquetadas (se les aplica lo mismo: sin minuto, filas compactas).
- Los símbolos de algunas tarjetas son emoji (p. ej. «🔑»): vienen de los datos y desentonan con los monoespaciados; revisar en contenido.
