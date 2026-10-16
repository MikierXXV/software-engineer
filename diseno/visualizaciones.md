# Catálogo de mecánicas — software-engineer

Objetivo: que los ~70 conceptos se cubran con **14 mecánicas parametrizadas** en
`src/vis/mecanicas/`, declaradas desde la ficha (`"visualizacion": { "mecanica": …, "parametros": … }`),
y que las piezas propias sean la excepción (meta: ≤ 5).

Todas pasan por `src/vis/lenguaje.ts`: tres grosores de trazo, tres roles de color (neutro, acento
de familia, señal), `RADIO_TACTIL`, rótulos a 15 px reales, alternativa textual y resolución
obligatorias. Y todas comparten **los mismos controles**, que es lo que hace que el sitio se aprenda
una sola vez:

```
[▶ Reproducir] [⏭ Paso] [↺ Reiniciar]   ·   parámetros propios (máx. 2)   ·   Paso 3/7 — texto del paso (aria-live)
```

Complejidad: **S** ≤ 1 día · **M** 2–3 días · **L** ≥ 4 días (incluye móvil, teclado y alternativa).

## Resumen

| # | Mecánica | Técnica | Cmpl. | Conceptos que cubre (aprox.) |
|---|---|---|---|---|
| 1 | `flujo-mensajes` | SVG | M | 11 |
| 2 | `recomponer-clases` | SVG | L | 13 |
| 3 | `estructura-viva` | SVG | L | 9 |
| 4 | `recorrido-grafo` | SVG | M | 4 |
| 5 | `traza-array` | SVG | M | 4 |
| 6 | `pila-y-tabla` | SVG | M | 3 |
| 7 | `curva-de-coste` | SVG | S | 4 |
| 8 | `simulador-de-carga` | canvas 2D | L | 8 |
| 9 | `tuberia` | SVG | M | 7 |
| 10 | `capas` | SVG | S | 6 |
| 11 | `espacio-vectorial` | 3D (+2D) | L | 3 |
| 12 | `bucle` | SVG | M | 6 |
| 13 | `codigo-vivo` | SVG + DOM | M | 6 |
| 14 | `eje` (de la plantilla, ampliada a línea de tiempo) | SVG | S | 3 |

Las cifras se solapan un poco (un panorama puede usar dos mecánicas en dos bloques). Total cubierto:
~70 de 70 ✔.

---

## 1. `flujo-mensajes` — nodos que se hablan · SVG · M

- **Cubre**: Observer, pub/sub y eventos, API HTTP / REST, ciclo petición-respuesta, microservicio,
  serverless (invocación por evento), monolito vs microservicios (llamada interna vs red),
  WhatsApp (mensajería y colas), Uber (eventos de viaje), backend en panorama, DNS/CDN (resolución).
- **Qué se ve**: nodos con nombre (cliente, servidor, sujeto, observador, cola…) y mensajes que
  viajan como pastillas con etiqueta (`GET /users`, `notify(precio)`). El mensaje que viaja ahora es
  el único en color señal.
- **Interacción**: lanzar un evento o una petición; añadir/quitar nodos (suscribir, desuscribir);
  cortar un enlace para ver el error; paso a paso.
- **Parámetros**: `nodos[]`, `enlaces[]`, `guion[]` (secuencia de mensajes), `editable` (qué nodos se
  pueden añadir o quitar).
- **Móvil**: disposición vertical (emisor arriba, receptores en columna).

## 2. `recomponer-clases` — el diagrama que se reordena al aplicar el patrón · SVG · L

- **Cubre**: Strategy, Decorator, Bridge, Factory, Abstract Factory, Singleton, Composite (2D),
  SOLID (cada principio un «antes/después»), POO (abstracción, encapsulación, herencia,
  polimorfismo), refactorización, malos olores, «sin if ni bucles» (polimorfismo).
- **Qué se ve**: cajas de clase simplificadas (nombre + 2–3 miembros) y flechas de herencia,
  composición y uso. Un interruptor **Antes ⇄ Después** recompone el diagrama con una transición de
  posiciones (solo `transform`): el `if` gigante se reparte en estrategias, la clase que crecía se
  envuelve en decoradores…
- **Interacción**: interruptor antes/después; en el «después», añadir una variante nueva (otra
  estrategia, otro decorador) y ver que **no se toca** ninguna clase existente: el cambio aparece en
  color señal, el resto se queda quieto. Es la lección del patrón.
- **Parámetros**: `antes{clases, relaciones}`, `despues{…}`, `ampliacion` (qué se puede añadir).

## 3. `estructura-viva` — estructura de datos con operaciones · SVG · L

- **Cubre**: array, lista enlazada, pila, cola, tabla hash (con colisiones), árbol / BST, heap,
  grafo (representación), las 8 estructuras del panorama, paradoja del cumpleaños (tabla hash
  llenándose).
- **Qué se ve**: la estructura dibujada con sus celdas, nodos y punteros; cada operación (`push`,
  `insert(k)`, `get(k)`) anima solo lo que toca y cuenta pasos.
- **Interacción**: botones de operación con valor editable; contador de pasos visible (puente
  directo a Big O).
- **Parámetros**: `tipo` (array|lista|pila|cola|hash|arbol|heap), `inicial[]`, `operaciones[]`
  permitidas.

## 4. `recorrido-grafo` · SVG · M

- **Cubre**: grafos, BFS, DFS, (y sirve a Graph Engineering: contexto como grafo).
- **Qué se ve**: grafo fijo; la frontera (cola o pila) dibujada al lado, que es lo que diferencia BFS
  de DFS.
- **Interacción**: elegir nodo de inicio tocándolo; alternar BFS/DFS y comparar el orden de visita.

## 5. `traza-array` — punteros sobre un array · SVG · M

- **Cubre**: búsqueda binaria vs lineal, los 5 algoritmos básicos (ordenaciones), dos punteros.
- **Qué se ve**: barras o celdas con punteros `lo/mid/hi`; lo descartado se atenúa (forma, no
  rótulo).
- **Interacción**: tamaño de n, valor buscado, paso a paso, carrera lineal vs binaria con contador.

## 6. `pila-y-tabla` — llamadas y memoria · SVG · M

- **Cubre**: recursividad (pila de llamadas que crece y se deshace), programación dinámica (tabla
  de memoización que se rellena), Fibonacci ingenuo vs memoizado.
- **Interacción**: n; activar/desactivar memo y ver cuántas llamadas se ahorran.

## 7. `curva-de-coste` · SVG · S

- **Cubre**: análisis de algoritmos y Big O, P vs NP (polinómico vs exponencial), paradoja del
  cumpleaños (probabilidad de colisión), estimación (incertidumbre que crece).
- **Qué se ve**: curvas O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ) con un deslizador de n y la
  lectura del valor en cada curva.

## 8. `simulador-de-carga` — tráfico, escalado y caída · canvas 2D · L

- **Cubre**: diseño de sistemas, balanceo y escalado horizontal, caché/CDN, caída en cadena
  (Cloudflare, AWS), chaos engineering (Netflix), Twitter/TikTok (fan-out), monolito vs
  microservicios bajo carga, despliegue con feature flags.
- **Por qué canvas**: cientos de peticiones como partículas; la acumulación y las colas *son* el
  argumento. Los nodos y sus rótulos siguen en una capa SVG encima (enfocables); solo las partículas
  van a canvas.
- **Interacción**: deslizador de tráfico, «+ servidor», «tirar un servidor» (el mono del caos),
  activar caché. Indicadores: latencia p95 y % de errores.
- **Accesibilidad**: la región `aria-live` narra el estado («Servidor B caído: el balanceador reparte
  entre A y C; errores 0 %»).

## 9. `tuberia` — etapas en cadena · SVG · M

- **Cubre**: compilador (léxico → sintáctico → semántico → código), CI/CD y DevOps, indexado de RAG
  (trocear → vectorizar → guardar), consulta de RAG, Docker build, desarrollo con IA (flujo de
  trabajo), SDD (spec → plan → tareas → código).
- **Interacción**: meter una entrada (una línea de código, un documento) y verla transformarse
  etapa a etapa; romper una etapa y ver dónde se para.

## 10. `capas` — pila de capas · SVG · S

- **Cubre**: Docker (capas de imagen y caché), patrones de arquitectura (capas, hexagonal),
  frontend (HTML/CSS/JS/framework), harness engineering (modelo → arnés → herramientas), infra como
  código, terminal (shell sobre SO).
- **Interacción**: tocar una capa para ver qué contiene y qué depende de ella; cambiar una capa y ver
  qué se reconstruye.

## 11. `espacio-vectorial` — embeddings · 3D con alternativa 2D · L

- **Cubre**: embeddings, búsqueda vectorial y RAG, distancias L1 / L2 / coseno, chunking (qué pasa
  con trozos grandes o pequeños).
- **Qué se ve**: frases como puntos en un espacio, agrupadas por tema; una consulta aparece como
  punto nuevo y se trazan los k vecinos más cercanos.
- **Interacción**: girar (arrastrar), escribir/elegir consulta, k, métrica; botón **Ver en 2D**
  (proyección) que muestra cómo la proyección junta puntos que en el espacio están lejos.
- **`justificacion_3d`**: «La similitud es geométrica: cercanía y ángulo. Una proyección plana fija
  oculta qué puntos están realmente cerca; girar el espacio y compararlo con su proyección es
  justamente lo que hay que entender».
- **Presupuesto**: ≤ 200 puntos, `InstancedMesh`, sin texturas ni sombras; un contexto WebGL;
  destruido al salir.

## 12. `bucle` — ciclos con estado · SVG · M

- **Cubre**: bucle de agente (pensar → actuar → observar), loop engineering, los 4 patrones
  agénticos (reflexión, herramientas, planificación, multiagente), Scrum (sprint), TDD
  rojo-verde-refactor, despliegue continuo.
- **Interacción**: avanzar vuelta a vuelta; inyectar un fallo (herramienta que falla, test rojo) y
  ver cómo el bucle lo corrige o se detiene por límite de vueltas.

## 13. `codigo-vivo` — código con ejecución y salida · SVG + DOM · M

- **Cubre**: rarezas de JavaScript (coerción), TypeScript vs JavaScript, tipos vs tests, linters y
  formato, hash de contraseñas (sal + hash lento vs MD5), comandos de terminal y git.
- **Qué se ve**: un fragmento de código real (texto seleccionable, no imagen) con la línea en
  ejecución resaltada y la salida al lado; para TS, el error de tipo aparece antes de ejecutar.
- **Interacción**: cambiar un valor de entrada y ver el resultado; alternar JS/TS.

## 14. `eje` / línea de tiempo · SVG · S (ya existe en la plantilla)

- **Cubre**: paradigmas de programación (en el tiempo y en un eje imperativo ↔ declarativo),
  historia de la programación funcional, HTTP/1.1 → 2 → 3.
- **Ampliación**: varias marcas en el eje y tocar cada una para ver su tarjeta.

---

## Lo que queda fuera de las mecánicas (piezas propias, ≤ 5)

- **Curso de introducción a la programación (164 min)** y **curso de AWS (249 min)**: no son un
  concepto, son un índice. Se tratan como páginas de *ruta* con capítulos, sin máquina propia.
- **Grafo de conceptos relacionados** (bloque 7 de la página de concepto): componente de interfaz,
  no visualización de contenido.
- **Composite 3D** (jerarquía de transformaciones en un motor de juegos): solo si `recomponer-clases`
  no lo explica bien.

## Orden de construcción propuesto

1. `flujo-mensajes` y `recomponer-clases` (cubren ~24 conceptos y los dos de diseño).
2. `estructura-viva`, `traza-array`, `curva-de-coste` (Fundamentos).
3. `tuberia`, `capas`, `bucle` (IA, DevOps, arquitectura).
4. `simulador-de-carga` y `espacio-vectorial` (las dos L más vistosas, cuando la base esté probada).
