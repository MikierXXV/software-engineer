# Revisión visual del rediseño (t-b66d33)

Servidor de vista previa: **http://localhost:4174/** (build de `npm run build`, `vite preview`; el 4173 lo ocupaba otro proceso).
Capturas: `notas/capturas-qa/` (180 ficheros: 1440 y 390 × claro y oscuro). Guion usado: `notas/qa-recorrido.mjs`.

Recorrido: portada (familia, panel Filtros, tipo, chips, buscador, sin resultados, paleta Ctrl+K), 10 conceptos de 10 familias (observer, principios-solid, tabla-hash, cache, indices-de-base-de-datos, contenedores-docker, rag, dom-y-dom-virtual, scrum, terminal-y-bash) y la ruta «cimientos». En 5 máquinas: Reproducir, Pausa, Paso, Atrás, Reiniciar, flechas, parámetros. Además, los 86 conceptos cargados en 1440 buscando minutos, menciones de BettaTech y errores.

## Automático
- `npm run build` (validar + tsc + vite): verde.
- `capturar-sitio.mjs`: verde. `auditar.mjs`: verde (JS crítico 81 kB, LCP 296/528 ms, CLS 0,039 en móvil, 0 contextos WebGL). **Verde no significa limpio**: los defectos de abajo los deja pasar.
- Sin desbordamiento horizontal en ninguna página ni ancho. Sin minutos ni «Ver desde» en la interfaz (86 páginas). BettaTech solo en la línea «Fuente:» y el pie.
- Atajos (←, →), Paso, Atrás, Reiniciar y parámetros: funcionan en las 5 máquinas probadas, ambos anchos.

## Bloquea (a corregir antes de dar por bueno)
1. **Lienzo casi vacío en Principios SOLID, paso 1** (1440 oscuro y claro; 390). Solo hay una caja «Informe» arriba a la izquierda y el resto del lienzo, vacío; no se parece a la composición de la maqueta de visualización. Capturas: `c-principios-solid-1440-oscuro.png`, `m-principios-solid-0-*`. Esperado: encuadre ajustado a lo que hay, o los elementos ya presentes en el paso 1.
2. **DOM y DOM virtual: rótulos pisados** (1440 y 390, ambos temas). «DOM virtual» / «DOM real» cae encima de las líneas que bajan de `ul` y, en 390, tapa el tramo `ul`–`li A`; el rótulo «uno» queda suelto bajo `li B`. Capturas: `m-dom-y-dom-virtual-0-1440-oscuro.png`, `m-dom-y-dom-virtual-0-390-claro.png`.
3. **Caja cortada en el borde del lienzo**: en RAG (1440 oscuro, paso 2) «Modelo» llega al borde derecho sin margen y parece recortada (`m-rag-param-1440-oscuro.png`); en Caché (390) «Base de datos» roza el borde (`m-cache-0-390-claro.png`).

## Importante
4. **Filtros: se puede llegar a un callejón sin salida.** Con una familia elegida, el panel deja marcar tipos con 0 resultados y el botón principal queda activo como «Ver 0 conceptos» (390 y 1440; `portada-panel-tipo-390-claro.png`). Debería desactivar las opciones a 0 o el botón.
5. **Caché en 390: lienzo con un hueco grande** entre la rejilla de ranuras y el texto de estadísticas («Aciertos…»), que además se parte en dos líneas; lienzo demasiado alto para su contenido (`m-cache-0-390-claro.png`). Caché tiene 41 pasos: la pista son 41 puntos minúsculos, objetivos táctiles muy por debajo de lo cómodo.
6. **Pestañas de parámetro cortadas sin indicio de scroll**: en SOLID se ve «I · Segregación de interfa…» en 1440 y «O · Abierto/cerra…» en 390; la «D» ni asoma. El usuario no sabe que hay más (`c-principios-solid-1440-oscuro.png`, `m-principios-solid-paso2-390-oscuro.png`).
7. **Error de consola intermitente** en 1440: `<rect> attribute width: A negative value is not valid ("-5")`. Salió en las dos pasadas completas del guion (claro y oscuro) y no logré reproducirlo aislado; no aparece en 390 ni al cargar los 86 conceptos. Algún `rect` con ancho negativo al recalcular tamaños (probable resize/animación). Capturar-sitio no lo ve.

## Menor
8. Tarjetas de la portada: la maqueta usa pictograma por familia en varias (Backend, Frontend, Bases de datos, Herramientas) y la versión real usa texto (`/api`, `Idx`, `Git`…). Es coherente con la regla «símbolo de texto, nunca emoji», solo difiere de la maqueta (`portada-1440-claro.png` vs `maquetas/capturas/portada-escritorio-1440-claro.png`).
9. La portada real añade «Rutas de aprendizaje» antes del pie; la maqueta no lo tiene. Probablemente intencionado.
10. El símbolo «SOLID» (5 caracteres) es más ancho que el resto y desalinea el título en la lista móvil (`portada-familia-390-oscuro.png`).
11. Paleta Ctrl+K: filas con título en dos líneas alturas distintas («Funciones hash…»); sin fallo funcional.
12. Los datos de minuto (`inicio:"02:02"`, `segundos`) siguen en los bundles JS de los conceptos y la paleta documenta «Mayús + Intro abre el vídeo». No se ven en la interfaz, pero la regla 4 dice que el minuto no se muestra en ninguna parte; confirmar que Mayús+Intro es deseado.
13. «Reiniciar» en modo oscuro se ve atenuado (parece deshabilitado) tras avanzar de paso (`m-rag-param-1440-oscuro.png`): revisar si es disabled real o contraste bajo.

## Lo que está bien
Portada 1440/390 (cabecera, buscador, chips, secciones, filtros), página de ruta, páginas de concepto (migas, índice «En esta página», prosa, relacionados, línea de fuente), paleta, transporte (Reproducir/Paso/Atrás/Reiniciar) y tema oscuro: coherentes con las maquetas y sin desbordes.

---

# Actualización: segunda pasada sobre el build de 15:56:50 (todas las mecánicas)

`dist` se recompiló dos veces durante mi revisión (15:46 y 15:56), así que la primera lista quedó en parte obsoleta. Esta pasada se hizo sobre el build de las 15:56:50. Barrido automático de los 86 conceptos × todos los pasos × 1440 y 390 (`notas/qa-mecanicas.mjs`, log en `notas/qa-mecanicas.log`), medida de cobertura y centrado del contenido en el lienzo, más capturas a ojo de una máquina por mecánica (`notas/capturas-qa/mec/`). Cubiertas: diagrama (observer, solid, dom, cqrs, decorator, websockets, rag…), traza-array (búsqueda binaria), estructura-viva (pilas y colas, árboles, tabla hash), simulador-de-carga (caché, escalado), espacio-vectorial (embeddings), curva-de-coste (notación asintótica), recorrido-grafo (BFS/DFS), indexacion-geoespacial, pila-y-tabla (recursividad).

## Arreglado desde la primera pasada (comprobado en el build nuevo)
- #2 DOM y DOM virtual: rótulos arriba, sin pisar el árbol (`mec/re-dom-y-dom-virtual-390-claro.png`).
- #3 Cajas al borde: «Modelo» (RAG) y «Base de datos» (Caché) ya tienen margen (`mec/re-rag-1440-oscuro.png`, `mec/re-cache-390-claro.png`). «Modelo» sigue a unos 15 px del borde.
- #4 Filtros: las opciones con 0 resultados quedan deshabilitadas; ya no se llega a «Ver 0».
- #5 Caché 390: sin hueco en el lienzo; la pista de 41 pasos es ahora un deslizador.
- #6 Pestañas de SOLID: ahora llevan flechas de desplazamiento (ver #15 abajo).
- #1 SOLID paso 1: la caja «Informe» queda centrada, pero el lienzo sigue casi vacío con un solo nodo (`mec/principios-solid-1440-p1.png`); bajo de gravedad, es lo que dice el paso.

## Defectos que siguen o son nuevos
14. **Pilas y colas, 1440: contenido arrinconado a la izquierda.** Centro del contenido en x=14% en los 8 pasos; las dos estructuras ocupan ~25% del lienzo y el resto está vacío. Es el defecto que señalaste en SOLID, pero en otra máquina (`mec/pilas-y-colas-1440-p5.png`). **Importante.**
15. **Árboles, heaps y tries, 1440: contenido pegado arriba, ~6% del lienzo.** Un árbol de 3 nodos arriba y casi 250 px de lienzo vacío debajo en el paso 1 (cobertura 6%, centro y=0,20; 13% en 390). Se agranda al insertar, pero el estado inicial parece vacío (`mec/x-arboles-heaps-y-tries-1440-p1.png`). **Importante.**
16. **Pestañas con flecha: la flecha izquierda pisa el texto de la pestaña activa** («n anchura (cola)» en BFS/DFS 390; «‹ Única responsabilidad» en SOLID 1440; «‹cómo preparo…» en Embeddings). Menor-importante (`mec/principios-solid-1440-p1.png`, `mec/grafos-bfs-y-dfs-390-p6.png`).
17. **Embeddings (3D), 1440: el bloque de resultados bajo el lienzo va pegado al borde izquierdo de la tarjeta**, sin el margen del resto («Los 5 más cercanos…» y la lista a x≈2 px), y la lista empuja contenido por debajo del borde de la tarjeta (`mec/x-embeddings-1440-p3.png`). Importante.
18. Tabla hash (estructura-viva), 1440: estructura al 37% del lienzo y centrada a la izquierda (x≈0,22); legible pero desequilibrada. Menor. Decorator, CDN, RAG, WebSockets, Tipado, Autenticación: cobertura 14–20% porque el diagrama es una fila fina a todo el ancho del lienzo; correcto, solo mucho aire vertical (lienzo 724×309). Menor.
19. Indexación geoespacial: los rótulos de resultado («Sin índice…», «el conductor más cercano…») se dibujan sobre puntos del mapa, y el de abajo se lee mal (`mec/x-indexacion-geoespacial-1440-p3.png`). Menor.

## Error de consola «<rect> width -5»
**Solo lo vi en el primer guion, con capturas `fullPage` a 1440. No reaparece** ni en el barrido de 86 conceptos × todos los pasos × 1440 y 390 con capturas de elemento, ni al interactuar con parámetros, ni en portada, filtros y paleta. Consistente con que sea del modo `fullPage` de la captura (redimensiona el viewport). Con el build nuevo tampoco apareció, ni en el recorrido original ni en el barrido.

## Avisos de `npm run alineacion`
No los he contado como defecto. En lo visual no vi desalineamientos reales entre elementos hermanos (botones, tarjetas, chips).
