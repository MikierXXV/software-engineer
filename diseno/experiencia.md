# Diseño de la experiencia — software-engineer

Parada 2. Propuesta para aprobar antes de construir. Maqueta navegable en `diseno/maqueta/index.html`
y catálogo de mecánicas en `diseno/visualizaciones.md`.

## 1. El problema del usuario

Llega alguien que ha oído «Observer», «RAG» o «Big O» y quiere **entenderlo ya**, no recorrer una
web. Hay ~70 conceptos en 10 familias, que salen de unos 100 vídeos de BettaTech. Dos usos dominan:

1. **Consulta**: «¿qué era X?» → tiene que estar en X en dos pulsaciones o tres segundos.
2. **Inmersión**: «quiero entenderlo de verdad» → ver X funcionando, tocarlo y, si quiere más, ir al
   minuto exacto del vídeo.

Y uno secundario: **estudiar un bloque** (preparar una entrevista de diseño de sistemas, aprender
patrones en una tarde). Para eso están las rutas.

## 2. Concepto rector: «Ábrelo y míralo funcionar»

Cada concepto es **una máquina pequeña que se puede poner en marcha**. La página no empieza
explicando: empieza con el mecanismo encendido y la explicación lo acompaña. Lo rupturista no está en
el adorno, está en el orden: **primero ves, luego lees**, al revés que un apunte.

**Tono visual: manual técnico + banco de pruebas.**

- Titulares en serif (Newsreader, ya en la plantilla): la voz de un profesor, editorial y calmada.
- Texto en Inter. **Se añade una monoespaciada** (JetBrains Mono, subset latin, ~25 KB woff2) para
  símbolos, rótulos de la máquina, minutos y código. *Salida de la plantilla justificada:* en un sitio
  sobre software el mono no es adorno, es el idioma de los objetos (nombres de clase, mensajes,
  `t=36s`). Se limita a dos pesos.
- Fondo neutro frío de la plantilla (tema oscuro como principal, claro completo). Rejilla de puntos
  muy tenue solo detrás de las visualizaciones: marca «esto es el banco de pruebas», no decora el texto.
- **Un solo color vivo por pantalla**: el acento de la familia del concepto. El naranja de `accion`
  queda para lo que se pulsa (reproducir, buscar, abrir vídeo). Regla de tres colores de
  `lenguaje.ts`: neutro = estructura, acento = familia, señal = lo que hay que mirar ahora.

## 3. Navegación: llegar rápido

### 3.1 Portada = buscador + Tabla

Sin cubierta a sangre ni animación de entrada: el LCP es el campo de búsqueda.

1. **Cabecera mínima**: nombre, ES/EN, tema, botón «Buscar  ⌘K».
2. **Una frase y el buscador grande** («¿Qué quieres ver funcionar?»), con 4 sugerencias tocables.
3. **La Tabla**: todos los conceptos como **baldosas con símbolo** de dos o tres letras (`Ob`
   Observer, `RAG`, `Bfs`, `O(n)`), agrupadas por familia en bloques de su color. Es la seña de
   identidad del sitio y a la vez el mapa completo: de un vistazo se ve qué hay, cuánto hay de cada
   familia y dónde está lo que buscas. Cada baldosa lleva símbolo, nombre, minutos de vídeo y un
   pictograma de la mecánica (flujo, estructura, espacio 3D…). Al pasar o enfocar, la baldosa muestra
   el resumen en una línea.
   - Filtros por familia (chips) y por **tipo de máquina** («los que se ven en 3D», «los de
     algoritmos paso a paso»).
   - *Honestidad:* no es una tabla periódica; las columnas no significan nada químico. Se llama «la
     Tabla» y punto.
4. **Rutas de aprendizaje** (4–5 tarjetas) y pie con créditos a BettaTech.

**Por qué no un grafo de fuerza como mapa principal**: con 70 nodos es bonito y lento de leer; no se
escanea, se persigue. El grafo vive dentro de cada concepto, en pequeño (vecinos inmediatos), donde
sí ayuda.

### 3.2 Buscador universal (⌘K / Ctrl+K / `/`)

- Paleta modal accesible (`role="dialog"`, foco atrapado, `Esc` cierra, ↑↓ + Enter).
- Busca en título, símbolo, resumen y **sinónimos ES/EN** declarados en la ficha
  (`pub/sub`, `listener`, `event emitter` → Observer; `vector search`, `semantic search` → RAG).
  Ignora tildes y mayúsculas.
- Cada resultado: símbolo con el color de su familia, título, familia y minuto del vídeo.
  `Enter` abre el concepto; `Shift+Enter` abre directamente el vídeo en el minuto.
- Sin resultados: «No está en la Tabla. ¿Querías decir…?» + las 3 coincidencias parciales y enlace a
  la Tabla. Nunca una pantalla vacía.
- Índice generado en build (~15 KB), carga perezosa al abrir la paleta la primera vez.

### 3.3 Rutas de aprendizaje

Secuencias cortas (5–8 conceptos) que **reutilizan** las páginas; no duplican contenido.
Propuesta inicial: *Programar desde los cimientos*, *Patrones en una tarde*, *Diseño de sistemas
para la entrevista*, *IA aplicada: de embeddings a agentes*, *Del código a producción*.
Dentro de un concepto aparece una barra fina «Ruta: IA aplicada · 2 de 6 → Siguiente». Si se llega
sin ruta, no aparece.

### 3.4 Direcciones

`#/` portada · `#/c/<id>` concepto · `#/r/<id>` ruta · `#/f/<id>` familia (la Tabla filtrada).
El idioma va en la ruta base (`/es/`, `/en/`) para que cada página sea enlazable y compartible.

## 4. Anatomía de una página de concepto

De arriba abajo; en escritorio la explicación y los puntos clave van en dos columnas.

| # | Bloque | Qué hace | Por qué ahí |
|---|---|---|---|
| 1 | **Cabecera** | Miga (familia), símbolo, título, resumen en una frase y botón secundario «▶ BettaTech · 0:36» | Quien solo quería recordar, ya lo tiene, y el vídeo está a un toque |
| 2 | **La máquina** | Visualización interactiva en el marco 7/3 con controles debajo: ▶/❚❚, paso a paso, reiniciar y 1–2 parámetros | Es el corazón: primero ves |
| 3 | **Qué estás viendo** | Resolución de la pieza (lo que hay que entender) y, plegada, la alternativa textual | Exigido por `lenguaje.ts`; la alternativa sirve también como subtítulo para lectores de pantalla |
| 4 | **Explicación** | 2–4 párrafos con palabras propias, ejemplo propio | Lectura después de ver |
| 5 | **Puntos clave** | 3–6 viñetas, columna lateral (abajo en móvil) | Repaso rápido, lo que se copia a los apuntes |
| 6 | **Míralo en BettaTech** | Línea de capítulos del vídeo con el tramo citado resaltado, minuto exacto, qué cuenta ese tramo y botón «Ver desde 0:36» | La cita es parte del diseño, no una nota al pie |
| 7 | **Relacionados** | Mini-grafo de vecinos (máx. 6) + anterior/siguiente en la familia o en la ruta | Seguir tirando del hilo |

**Bloque «Míralo en BettaTech», detalle**:
- Texto: «Fuente: BettaTech — *OBSERVER (El patrón que lo ve todo)*, de 0:36 a 3:13 (Teoría del
  patrón).» con enlace `youtube.com/watch?v=…&t=36s`.
- Los capítulos vienen de `fuentes/metadatos/<id>.json`; si el vídeo no tiene, la línea muestra solo
  la marca del minuto.
- **Fachada, no iframe**: no se carga nada de YouTube hasta que se pulsa (rendimiento y privacidad).
  Al pulsar, se abre en pestaña nueva; en una fase 2 podría incrustarse `youtube-nocookie` bajo
  demanda.
- Aviso fijo y breve en el pie del sitio y en cada bloque: «Explicación propia. El vídeo es la fuente
  y la recomendación para ir más allá». Nunca frases del vídeo copiadas (regla de citas de la plantilla,
  máx. 15 palabras).

**Estados**: carga → el hueco de la máquina reserva su proporción (CLS 0) con un rótulo «Preparando la
máquina…»; error de la pieza → la alternativa textual se despliega sola y aparece «La visualización no
ha podido arrancar; aquí tienes lo que mostraba»; sin JS → página entera legible, con la alternativa
visible.

## 5. Cuándo 3D y cuándo 2D

Se aplica el criterio de la plantilla al pie de la letra: 3D solo si entender depende de
**profundidad, oclusión o punto de vista**. Presupuesto: `presupuesto_3d: 6`; se proponen **2**, y
un tercero solo si el primero demuestra que se usa.

| Pieza | 3D | Justificación |
|---|---|---|
| Espacio de embeddings (RAG, búsqueda vectorial, distancias) | **Sí** | El concepto *es* geométrico: girar el espacio enseña que dos puntos que en una proyección parecen vecinos están lejos, y que el coseno mide ángulo y no distancia. La maqueta ofrece «Ver en 2D» precisamente para enseñar ese engaño. |
| Composite en un motor de juego (jerarquía de transformaciones) | **Candidato** | Mover un padre mueve a sus hijos en el espacio; la composición de transformaciones se ve mejor desde varios ángulos. Si en 2D se entiende igual, se queda en 2D. |
| Infraestructura global (Netflix, CDN, caídas) | **No** | Un mapa plano compara distancias mejor que un globo que tapa medio planeta. |
| Grafo de conceptos, Docker, capas, clases | **No** | Relacional o jerárquico: SVG. |

Reglas operativas: la escena 3D nunca está en la portada; se monta al entrar en pantalla y se destruye
al salir (un contexto WebGL vivo); siempre hay **alternativa 2D** (botón «Ver en 2D») que además es la
versión con `prefers-reduced-motion` y la de móvil de gama baja si no hay WebGL; las rutas 3D se
declaran en `presupuestos.rutas_3d` para que `auditar.mjs` las mida.

## 6. Encaje con la plantilla y dónde se sale

| Decisión | Encaje |
|---|---|
| Rutas por concepto, buscador, catálogo | **Variante `app`** (rutas hash, catálogo, ficha). El recorrido único con scroll de la base no sirve para 70 conceptos de consulta. |
| Visualizaciones declaradas en la ficha | **De la base**: `src/vis/` (lenguaje, registro, mecánicas, escena3d). ⚠ La variante `app` pone `"visualizacion": null` en las reglas: hay que **reactivar el registro de visualización en la combinación app** y pasarle las comprobaciones. Es el principal cambio a la plantilla y conviene decidirlo ya. |
| Escenografía (cubiertas, paralaje, franjas) | **No se usa.** El movimiento vive dentro de las máquinas. Solo entrada `velo` corta en los bloques de la página de concepto. |
| Proporción 7/3 | Se mantiene en ≥ 720 px. **Salida:** en móvil, 7/3 deja la máquina en ~150 px de alto. Se propone una segunda proporción `4/3` bajo 720 px y que cada mecánica tenga disposición vertical (los nodos se apilan). Va a `lenguaje.ts` como regla común, no como excepción por pieza. |
| Tipografía | Se añade monoespaciada (ver §2). |
| Ficha | Campos nuevos sobre `pieza.schema.json`: `simbolo`, `sinonimos[]`, `puntos_clave[]`, `video {id, inicio, fin, que_cuenta}`, `relacionados[]`, `rutas[]`. `fuentes[]` se mantiene para fuentes extra. |

## 7. ES/EN, móvil, accesibilidad

- **Idiomas**: `idiomas: ["es","en"]` con paridad de ids. Los vídeos son en español: en inglés el
  bloque dice «Watch it on BettaTech (Spanish) · 0:36» y no se esconde. Los rótulos de las máquinas
  salen de `textos` de la ficha, nunca del código.
- **Móvil (360 px)**: la Tabla pasa a una lista por familia con cabecera plegable y baldosas en dos
  columnas; el buscador vive en una barra inferior fija («Buscar» al alcance del pulgar); la máquina
  usa la proporción 4/3 y los controles van debajo, con objetivos ≥ 44 px; los puntos clave bajan
  después de la explicación.
- **Accesibilidad**: todo lo interactivo de las máquinas es SVG enfocable con rótulo; cada paso
  anuncia su estado en una región `aria-live="polite"` («El sujeto notifica a 3 observadores»);
  teclado completo (espacio = reproducir, → = siguiente paso); `prefers-reduced-motion` muestra los
  estados finales y deja el paso a paso manual; contraste AA verificado en los dos temas; los colores
  de familia nunca son el único indicador (siempre van con nombre o símbolo).

## 8. Paleta por familia

Mismo método que la plantilla: tono fijo, luminosidad ajustada hasta ~4,8:1 sobre `fondo` (claro) y
≥ 5:1 sobre `fondo_elevado` (oscuro). Separación mínima de 15° entre tonos, y ninguno en 20–35°, que
es el naranja de `accion`.

| Familia | Tono | Claro | Oscuro |
|---|---|---|---|
| IA y agentes | 285° | `#A839CE` | `#BA62D8` |
| Fundamentos de CS | 215° | `#256CD0` | `#4987DF` |
| Diseño de software y patrones | 155° | `#207E57` | `#54D49F` |
| Arquitectura y sistemas | 345° | `#D02C55` | `#DC5B7B` |
| Backend y APIs | 188° | `#187A89` | `#49CBDF` |
| Frontend y web | 52° | `#7E6F0E` | `#EAD33E` |
| Bases de datos | 100° | `#457C29` | `#82C95E` |
| Cloud y DevOps | 240° | `#5C5CD6` | `#7C7CDE` |
| Herramientas | 312° | `#BA369F` | `#CF5BB8` |
| Proceso | 75° | `#5F7715` | `#B9DF49` |

Con diez familias los tonos quedan a 20–30° unos de otros: se distinguen, pero el color **orienta**,
no identifica por sí solo. Por eso la familia siempre se nombra. Se pasarán por
`check-contraste.mjs -- --sugerir` al construir.

## 9. Preguntas para el humano

1. ¿Variante `app` con el registro de visualizaciones reactivado (recomendado) o sitio de contenido
   con un índice enorme?
2. ¿Vale añadir la monoespaciada?
3. ¿Incrustar el vídeo bajo demanda (`youtube-nocookie`) o solo enlazar? Propuesta: solo enlazar en v1.
4. ¿Las rutas de aprendizaje entran en v1 o se dejan para después?
