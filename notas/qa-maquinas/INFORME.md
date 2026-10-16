# QA · 10 máquinas propias (+ embeddings y diseno-de-sistemas)

Tarea t-067d56 · 2026-10-12 · QA-maquinas. Sin tocar código ni contenido.
Entorno: `npm run build` (EXIT 0, `build.log`) servido con `vite preview` en :4173 · Playwright/Chromium 1.62.
Cada máquina: 390 y 1440 px, ES claro y EN oscuro (más ES claro 390 y EN oscuro 1440 en el recorrido por pasos).
Scripts y capturas en esta carpeta (`crawl.mjs`, `inter.mjs`, `libre.mjs`, `r*.mjs`, `cap/`, `crawl-*.json`).

## Veredicto

**Apto para publicar con reservas.** Ningún fallo bloqueante: las 10 máquinas cargan sin errores de consola, el guion completo se reproduce y cuadra con los números (verificados contra el algoritmo), el modo libre encola los toques y pone «Tu turno», los retos responden bien a acierto y fallo, no hay desborde horizontal a 360/390, `prefers-reduced-motion` arranca en el estado final en todas, y ES/EN tienen paridad de pasos y medidores. `npm run build` y `npm run auditar` en verde.
Hay **5 fallos importantes** (el principal: `busqueda-binaria` rompe `scripts/probar-maquinas.mjs` con 18 problemas y recorta sus títulos a 360 px) y una lista de menores.

## Fallos

### Bloqueantes
Ninguno.

### Importantes

| # | Máquina | Idioma/tema/ancho | Qué pasa | Esperado | Captura |
|---|---|---|---|---|---|
| I1 | busqueda-binaria | ES+EN, claro/oscuro, 360 y 1100/1440 | A 360 px los títulos «Búsqueda binaria · N comparaciones» y «Búsqueda lineal · N comparaciones» se salen del lienzo (también la última casilla, «77»); «izq=der» se pisa con «der» (y «Búsqueda lineal · 3 comparac…» con «der») desde el paso 4. `node scripts/probar-maquinas.mjs …` falla con 18 problemas, 16 de esta máquina y 2 de balanceo (`probar-maquinas.log`). A 390 el título cabe por poco. Repro: `#/c/busqueda-binaria`, ancho 360, paso 5. | Sin recortes ni rótulos pisados | `cap/bb-360-p5.png`, `cap/busqueda-binaria-es-claro-390-p4.png` |
| I2 | programacion-dinamica, circuit-breaker, escalado-balanceo | ES+EN, 390 | Los marcadores de la pista de pasos (control común) miden 17×24, 19×24 y 23×24 px: por debajo de 24 px de ancho en cuanto hay 12–16 pasos. Con 8 pasos (las de oro) no ocurre. | Objetivo táctil ≥ 24 px (pista con scroll, agrupada o más ancha) | `crawl-programacion-dinamica.json` (`med0`) |
| I3 | grafos-bfs-y-dfs | ES, claro, 1440 | En modo reto el narrador pregunta «¿qué nodo sale ahora? Toca el nodo en el grafo o su ficha», pero cada nodo sigue anunciándose «Nodo A: pulsa para empezar el recorrido desde aquí». Un lector de pantalla recibe la instrucción contraria a la pregunta. Ordenación, hash y arrays sí cambian el aria-label en reto («Pulsa para responder»). | aria-label de nodo/ficha = «pulsa para responder» mientras haya pregunta | `cap/r5-grafo.png` |
| I4 | algoritmos-de-ordenacion, busqueda-binaria | ES+EN | Conviven dos botones casi iguales: «Paso» (del guion, común) y «Siguiente paso» (acción propia, modo libre). El texto del paso 1 dice «Pulsa “Siguiente paso”», con «Paso» justo al lado. Hacen cosas distintas (uno marca «Paso 2 de 6», el otro pone «Tu turno»). | Nombre distinto («Siguiente partición», «Siguiente ronda»…) o texto que remita al botón correcto | `cap/algoritmos-de-ordenacion-es-claro-1440-p6.png` |
| I5 | embeddings | ES+EN, 1440 y 390 | Confirmado: los puntos resaltados del vecino más cercano se solapan entre sí (2–3 círculos morados casi encima) y el rótulo «Música»/«Music» cae pegado a ellos y al rombo de la consulta, lejos de su grupo (en 2D «Música» y «Programación» casi se tocan y las líneas discontinuas cruzan el rótulo). La consola solo avisa de «GPU stall due to ReadPixels» (driver de Chromium sin GPU; no es del sitio). | Puntos resaltados distinguibles y rótulos de grupo que no queden bajo la selección | `cap/embeddings-es-claro-1440-0.png`, `cap/emb-guitarra.png`, `cap/emb-mi.png` |

### Menores

- **M1 · ordenación (confirmado):** los medidores se parten en 2–3 líneas a 1440 («19 comp. · 11 interc.», y la etiqueta «Quicksort (pivote: el último)») y a 390. Legible, pero feo. `cap/algoritmos-de-ordenacion-es-claro-1440-p6.png`.
- **M2 · balanceo móvil (confirmado):** columna de controles de 360 px (3 parámetros + deslizador + 4 botones), máquina de 1416 px a 390; del lienzo al último botón hay 998 px, nunca caben juntos en pantalla (ordenación 1008, árboles 1001, circuit-breaker 930; cache de oro 859, observer de oro 699). Quien pulsa «+ Servidor» no ve el efecto sin hacer scroll.
- **M3 · grafos (confirmado, leve):** lienzo de 419 px a 390 y 381 a 360 (el resto, 255–332). Sin desborde; solo ocupa más. `cap/grafos-bfs-y-dfs-en-oscuro-390-p10.png`.
- **M4 · reduced-motion (descartado como fallo):** probado con `reducedMotion: reduce`: las 10 + 3 de oro arrancan en el último paso («Paso N de N») sin animar; «Reproducir» reinicia desde el paso 1 y reproduce. Sin errores.
- **M5 · balanceo, sesión/autoescalado (confirmado, por diseño):** en el guion la sesión de Ana es siempre «En la réplica» y el autoescalado no sale; ambos solo se ven en modo libre. En libre funcionan: 6 peticiones a /users con sesión en réplica = 5 sesiones perdidas; con «Compartida» ya no suben; «Automático» a 8 pet/s añade S4 en ~5 s. «Tu turno» no aparece al soltar tráfico (mando sin rótulo, a propósito).
- **M6 · recursividad:** el guion salta del paso 5 («factorial(2) llama a factorial(1)») al 6 («factorial(0) es el caso base…»): no se narra la llamada factorial(1)→factorial(0), aunque la pila ya muestra 5 cajas.
- **M7 · arrays y listas:** al final del guion el rótulo «cabeza» queda cruzado por la flecha 8→7 y la lista en zigzag (8 bajo 7) cuesta de leer. `cap/arrays-y-listas-enlazadas-rm.png`.
- **M8 · grafos BFS/DFS:** enumeración «B y C y D» (ES) / «B and C and D» (EN): mejor «B, C y D» / «B, C, and D».
- **M9 · busqueda-binaria 390:** el valor del deslizador («63») cae en una línea propia bajo el deslizador.
- **M10 · EN, apóstrofos:** circuit-breaker y balanceo usan comilla recta (Ana's…) y las otras 8 máquinas la curva. Las comillas dobles son “” en todas.
- **M11 · balanceo 360:** `probar-maquinas` marca «/users»/«ligera» y «/orders»/«pesada» como pisados (cajas de texto que se tocan); en captura se leen bien: probable falso positivo de medida; convendría un pequeño margen.

## Lo que sí funciona (comprobado)

- **Guion:** Reproducir / Paso / Paso anterior / Reiniciar, pista de pasos y teclado (flechas, espacio) en las 10; foco visible en botones y en nodos del lienzo (anillo naranja/azul) en claro y oscuro (`cap/foco-*.png`).
- **Modo libre:** toques rápidos (6 clics en ~40 ms) se encolan y ejecutan en orden (hash: 6 inserciones → 4 casillas ocupadas, 2 colisiones; BFS: 6 visitados…). Aparece «Tu turno: estás tocando tú» / “Your turn: you're in control”.
- **Retos** (solo estructuras de datos y algoritmos; circuit-breaker y balanceo no lo tienen, correcto): hash (casilla), arrays (array/lista/igual), árbol (izq/der), ordenación (posición del pivote), búsqueda (hacia dónde), recursión (valor devuelto), DP (casilla reutilizada; el botón solo existe en memoización y tabla), grafos (nodo que sale). Acierto y fallo dan veredicto distinto con explicación; el marcador cuenta («Llevas 1 de 2»).
- **Números verificados** contra el algoritmo: hash(«ana»)=5, luis=7, eva=1, pablo=7, marta=4, jorge=5, sara=1; 3 colisiones, 4 de 8 casillas, búsqueda de «sara» = 2 pasos de 7. Árbol: 8 nodos, altura 4, 3 comparaciones para el 45. Trie: 3→5 palabras, 8→11 nodos, letras ahorradas 3→5→7. Ordenación sobre [7,3,9,1,10,5,2,8,4,6]: pivote-último 19 comparaciones (mi simulación: 19), merge 24 comp./34 copias (idéntica), mediana de tres 31 (cuenta 3 por mediana: decisión de diseño). Búsqueda de 63: binaria 4 comparaciones (pos 8→12→14→13), lineal 13. Recursión: factorial(4)=24, pila de 5, «Han devuelto 1 1 2 6 24». fib(5) ingenua: 15 llamadas. BFS A→B→C→D→E→F→G→H→I, DFS A→D→G→I→H→F→E→B→C, Dijkstra con distancias correctas (H baja de 12 a 11).
- **Texto del concepto vs máquina:** todas las frases «Pruébalo en la máquina: elige “X”» coinciden con rótulos reales (ES y EN) y con el comportamiento (hash «Mala», ordenación «Ya ordenada», búsqueda «Desordenada», recursión «Sin caso base», circuit-breaker «Ninguna», balanceo «En la réplica»→«Compartida»).
- **EN:** sin restos de español en las máquinas ni en los conceptos (salvo los títulos de los vídeos de BettaTech, que son suyos). Mismos pasos, medidores y estructuras.
- **Accesibilidad básica:** narrador `role="status"` + `aria-live="polite"` en las 13 máquinas revisadas; lienzo `role="group"` con aria-label genérico; nodos tocables con `role="button"`, `tabindex` y aria-label descriptivo (excepto I3); alternativa «Qué estás viendo» presente y legible sin el dibujo.
- **Sin desborde horizontal** a 360 y 390 en ninguna. **Consola:** 0 errores en 10 máquinas × 4 configuraciones (embeddings: solo el aviso de driver GPU).
- `npm run build` EXIT 0 · `npm run auditar` EXIT 0 (presupuestos cumplidos, 0 contextos WebGL de más) · `auditar.log`.

## Tabla resumen

| Máquina | Guion | Libre/cola | Reto | Teclado/foco | Reduced-motion | 390 sin desborde | ES/EN | Números | Fallos |
|---|---|---|---|---|---|---|---|---|---|
| tabla-hash | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| arrays-y-listas-enlazadas | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | M7 |
| arboles-heaps-y-tries (3 pestañas) | ✓ | ✓ | ✓ (árbol) | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| algoritmos-de-ordenacion | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | I4, M1, M2 |
| busqueda-binaria | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (360 recorta) | ✓ | ✓ | **I1**, I4, M9 |
| recursividad | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | M6 |
| programacion-dinamica | ✓ | ✓ | ✓ (memo/tabla) | ✓ | ✓ | ✓ | ✓ | ✓ | I2 |
| grafos-bfs-y-dfs (BFS/DFS/Dijkstra) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | I3, M3, M8 |
| circuit-breaker-y-fallos-en-cascada | ✓ | ✓ | n/a | ✓ | ✓ | ✓ | ✓ | ✓ | I2, M10 |
| escalado-horizontal-y-balanceo | ✓ | ✓ | n/a | ✓ | ✓ | ✓ | ✓ | ✓ | I2, M2, M5, M10, M11 |
| embeddings | n/a | ✓ | n/a | ✓ | ✓ | ✓ | ✓ | — | I5 |
| diseno-de-sistemas (1440) | ✓ | n/a | n/a | ✓ | ✓ | ✓ | ✓ | — | — (sin solapes en ambas escalas) |

## Comparación a ojo con las 3 de oro (observer, pilas-y-colas, cache)

Las nuevas encajan en el mismo lenguaje: mismas tarjetas de medidor, marco punteado, botones, pista y voz del narrador. Rastro: ordenación («Pivotes»), búsqueda («Candidatas: 15 → 7 → 3 → 1»), recursión («Han devuelto») y grafos («Orden de visita») lo tienen al nivel del «Salen:» de pilas-y-colas; hash, arrays, circuit-breaker y balanceo dependen de medidores y del propio dibujo (como cache, que tampoco lo lleva). Por debajo de las de oro: busqueda-binaria (I1) y ordenación (medidores partidos, botón duplicado). Por encima en densidad de información: grafos y balanceo. Las de oro son más cortas en móvil (observer 912 px, pilas 948 px, frente a 1000–1400 de balanceo/ordenación/árboles).

## Pendientes conocidos

| Pendiente | Resultado |
|---|---|
| Medidor de ordenación partido a 1440 | Confirmado (M1) |
| Controles de balanceo largos en móvil | Confirmado (M2) |
| Panel de grafos alto a 360/390 | Confirmado leve (M3): 381–419 px |
| M4 sin probar reduced-motion | Probado, descartado (M4) |
| Sesión/autoescalado solo en libre | Confirmado y funcionan (M5) |
| Lector de pantalla | Narrador y nodos correctos salvo I3 |

## Limitaciones

Chromium headless sin GPU (embeddings 3D en software GL). No probé VoiceOver/NVDA reales: solo atributos ARIA. Las lecturas de narrador/medidores en los recorridos automáticos se tomaron 1,1 s tras cada clic y a veces pillan la animación a medias; los valores finales se contrastaron con reduced-motion y con esperas largas.
