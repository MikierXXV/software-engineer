# Revisión F2 · corte 1 (observer, pilas-y-colas, cache) — QA-oro, t-04d0f7

**Veredicto: apto para enseñárselo al humano, con 3 fallos importantes y 5 menores. Ningún bloqueante.**

## Automático
- `npm run build`: verde (validar, cobertura, código ilustrativo [4 fragmentos compilan], contraste, idiomas, tsc, vite).
- `capturar-sitio.mjs`: verde, pero solo recorre la portada (`presupuestos.json` no declara `rutas`). Lo cubro con mi propio recorrido de conceptos (abajo).
- `auditar.mjs`: verde. JS crítico 94 kB, LCP 272/540 ms, CLS 0 / 0,039, 0 contextos WebGL.
- Recorrido propio con Playwright: 3 conceptos × es/en × claro/oscuro × 1440/390 = 24 páginas: **0 errores de consola, 0 peticiones fallidas, 0 desbordamiento horizontal de página, 0 textos «VIS.xxx» sueltos**. Muestra de 8 conceptos sin migrar (diseno-de-sistemas, escalado-horizontal-y-balanceo, notacion-asintotica, arrays-y-listas-enlazadas, grafos-bfs-y-dfs, busqueda-binaria, recursividad, embeddings) × 8 combinaciones: sin errores ni roturas (único aviso: mensajes de rendimiento de WebGL en embeddings, normales; y lo del menor 7).
- `vis.tu_turno`: **comprobado**, es y en. Al tocar la máquina en mitad del guion sale «Tu turno: estás tocando tú» / «Your turn: you're in control», nunca la clave.

## Fallos

### Importantes
1. **Los toques durante una animación se pierden sin avisar.** Observer: pulsa «Reproducir», o toca el Canal y, a los ~300 ms, toca a Eva → no pasa nada (ni se encola ni hay temblor). Caché: toca K1 y vuelve a tocar K1 a los 1,5 s → el segundo toque se ignora (el narrador termina contando solo el primero: «fallo → …»). Pilas: 4 clics seguidos en «Meter el siguiente» sin pausa meten solo 1. En una máquina cuyo lema es «tocar para entender» parece que no responde. Esperado: encolar el último toque o dar señal de «ocupado». Ver `notas/capturas-f2/int-observer-tuturno.png`.
2. **Tres textos dicen lo mismo antes del primer bloque propio.** En la cabecera: `resumen` (entradilla) + «En una frase» (casi la misma frase); tras la máquina, «Qué estás viendo» (con «La idea: …» otra vez). En las maquetas había solo «En una frase». Capturas: `observer-1440-claro-es.png`, `pilas-y-colas-390-claro-es.png`. Sugerencia: ocultar el `resumen` cuando hay `idea` (sigue sirviendo a tarjetas/SEO) y dejar «La idea:» fuera de la alternativa.
3. **Pilas en 390: el selector «Platos y fila / Grafo con pila / Grafo con cola» se corta** (EN: «Graph with a stac…»). La tercera vista queda detrás de un scroll horizontal con un chevron pequeño; quien no lo vea no sabrá que existe el grafo con cola. `mov-pilas-y-colas-claro-es.png`, `…-oscuro-en.png`. Opciones: etiquetas más cortas («Platos», «Pila», «Cola») o que envuelva en dos filas.

### Menores
4. **«Vaciar la caché» justo tras parar el tráfico**: el punto que iba en vuelo se completa después, sobrescribe el narrador («K4: fallo → … guarda la v2») y repuebla la caché recién vaciada. Repro: Soltar tráfico → Parar el tráfico → Vaciar la caché, y esperar 3 s. En reposo funciona bien («Caché vacía: …»).
5. Con el tráfico automático en marcha el rótulo dice «Tu turno: estás tocando tú», pero no estás tocando nada (`mov2-cache-trafico.png`).
6. Los botones chevron de los selectores segmentados (`.vis-seg-menos/-mas`) no tienen nombre accesible (aparecen en las tres máquinas; es el componente común de `controles.ts`).
7. (Ya existía, no es de este corte) La pista de pasos con 13–15 pasos en 390 da botones de < 24 px de ancho (busqueda-binaria, arrays-y-listas-enlazadas); con 8 pasos como estos tres conceptos no pasa.
8. Pilas, paso 3: «Un array o una lista enlazada — Ambas pueden construirse sobre cualquiera de las dos» es ambiguo en es y en (¿ambas qué?). Mejor: «Pila y cola pueden construirse sobre un array o sobre una lista enlazada».

## Interacción (todo probado y funciona salvo lo anterior)
- **Observer**: publicar (pull y push), baja, «Se olvida» → tarjeta fantasma «ya no está · ×1» y la fuga se cuenta bien («en su lista: 3 · presentes: 2»), tocar el fantasma lo limpia, hueco «+ Nuevo suscriptor», tocar a mitad del guion pausa y muestra «Tu turno». Teclado: Enter y Espacio activan canal, suscriptores y huecos; el aro de foco se ve. Táctil 390: objetivos de 40–72 px.
- **Pilas**: meter/sacar con límite, «Salen:» correcto, reto (acierto «¡Eso es!», fallo «No: sale el 3…» con temblor y la extracción igual), tocar el plato por teclado, grafo con pila y con cola: orden de visita correcto (pila A, C, F, E, G…; cola A, B, C, D, E…), tocar un nodo reinicia desde él. Plato ≈ 27 px en 390 (≥ 24).
- **Caché**: acierto/fallo, escribir con «caducar a los 6 s» → «viejo» y contador de lecturas desfasadas, «borrar al escribir» → fresco, tráfico automático estable (≈ 90 elementos SVG constantes durante 24 s: tope de puntos respetado), deslizador de escrituras, guion de 7 pasos con flechas. Claves ≥ 39 px en 390.
- **prefers-reduced-motion**: se apaga el latido del canal/caché, no hay animaciones en curso, y la máquina arranca ya en el estado final del guion («Paso 8 de 8») por diseño (`controles.ts:427`); Reiniciar vuelve al paso 1.

## Rigor
- Técnicamente correcto en lo revisado. Código de Observer: `Seguidor` pull recibe el canal por constructor y consulta `getUltimoVideo()`, push pasa el título; coherente con el texto y compila con tsc estricto.
- Analogías marcadas: cache lleva una nota bajo la tarjeta («Our own analogy: the video does not use it; we added it to anchor the idea.» en la versión en inglés; origen editorial); observer y pilas son de la fuente y no llevan marca. El código lleva su aviso «Código ilustrativo…».
- Tuteo correcto en es (sin «usted/vosotros»); en inglés natural.
- Rótulos citados = rótulos de la máquina: «Se olvida»/«Forgets to», «sube las escrituras»/«raise the writes» ↔ deslizador «Escrituras en el tráfico»/«Writes in the traffic». Coinciden. (Nota: en inglés «Forgets to» solo se entiende junto a su pregunta «When a subscriber leaves».)
- Observación: el «Error típico» de Pilas («una cola sobre un array que saca por delante») es una trampa de implementación más que un error de uso y es cierta solo para arrays ingenuos (un búfer circular no desplaza); el texto está matizado con «una opción razonable», aceptable.

## Cómo probarlo en local
```
cd C:\Users\migue\software-engineer
npm run build
npx vite preview --port 4180
```
(El 4180 está levantado ahora mismo con este build; el 4173/4174 pueden servir builds viejos.)
URLs: http://localhost:4180/#/c/observer · /#/c/pilas-y-colas · /#/c/cache. Idioma: `localStorage.idioma = 'en'` y recargar (o cambiar el idioma del navegador); tema con el botón de la cabecera. Para ver móvil: DevTools, 390 px.
Capturas en `notas/capturas-f2/` (`<id>-<1440|390>-<claro|oscuro>-<es|en>.png`, `int-*` y `mov*-*` en acción) y `notas/capturas-f2/muestra/`.
