# QA-86 · revisión visual de los 86 conceptos (t-49db48)

**Veredicto: apto para que el humano lo revise en local. Ningún bloqueante.** Hay 3 fallos «importantes» y 5 menores, todos de pulido.

## Qué se ha comprobado
| Comprobación | Resultado |
|---|---|
| `npm run build` (validar + tsc + vite build) | ✅ verde (`build.log`) |
| `npm run auditar` | ✅ todos los presupuestos (JS crítico 97 kB, LCP 276/588 ms, CLS 0,000/0,039, 0 contextos WebGL de más) (`auditar.log`) |
| 86 conceptos × es/en × claro/oscuro × 390/1440 (688 cargas, `auditar-86.mjs` → `resultados.json`, resumen con `analizar.mjs`) | ver abajo |
| Revisión a ojo | 34 capturas completas + 10 recortes en esta carpeta; 22 conceptos de las 10 familias, es/en, ambos temas y anchos, con prioridad a comparativas, código y `paradigmas-de-programacion` |

Automático, 0 casos en: errores de consola (salvo 1 aviso, abajo), fallos de red, desborde horizontal de página, elementos fuera del viewport, bloques vacíos, claves sin traducir (`VIS.`/`BLOQUES.`), `undefined`/`NaN`, español en EN (peor ratio EN 0,08) e inglés en ES (peor ratio ES 0,98), iconos sin pintar (analogía, error, cuándo, pasos, plegables), botones sin nombre, minutos en cabecera, «En una frase» > 180 caracteres, máquinas sin montar, tablas ilegibles a 390 (54 conceptos con comparativa: se convierten en tarjetas por fila, fuente ≥ 14 px, sin desborde), código que sobresale de su caja (32 conceptos con código: la caja nunca pasa de 390; el `pre` lleva `overflow-x:auto`).

## Fallos

### Bloqueantes
Ninguno.

### Importantes
1. **`embeddings` · es/en · claro/oscuro · 390** — la máquina 3D queda en 332×142 px: la nube de puntos y sus rótulos («Cocina», «Programación»…) son ilegibles, y es mucho menos alta que las demás máquinas (332×200–535). Además el botón de alternar 3D/plano muestra solo el glifo «▦», ancho completo, sin texto ni `aria-label`/`title` (el lector de pantalla lee «cuadrado»). Captura: `recorte-embeddings-es-claro-390-maquina.png`. Esperado: lienzo con la proporción móvil de los tokens (`--vis-proporcion-movil`) y botón con nombre. Es la única máquina que no usa Reproducir/Paso/Reiniciar (mecánica `espacio-vectorial`), así que además desentona con el resto.
2. **`git-ramas-y-merge` · es · todos · todos** — «En una frase» y «La idea:» son casi la misma frase (solapamiento 0,87): «Una rama (es) una línea de historial independiente… el merge las une, y solo cuando las dos cambiaron lo mismo Git te pide que decidas» frente a «Una rama permite trabajar sin tocar la principal; el merge las une, y solo cuando…». Es justo el texto repetido que la fase 2 quería evitar. Captura: `git-ramas-y-merge-es-claro-390.png`.
3. **`condiciones-de-carrera` · es · todos · todos** — mismo problema, solapamiento 0,62 («Cuando el resultado depende del orden en que se cruzan operaciones simultáneas, se pierden datos» abre las dos frases). Captura: `condiciones-de-carrera-en-oscuro-1440.png` (versión EN, mismo caso en es).

### Menores
4. **Código a 390 px, 32 conceptos** (los más anchos: `agentes-y-herramientas` +500 px de scroll, `llm-y-tokens` +478, `ai-gateway` y `feature-flags` +463, `prompt-injection` +426, `iam-y-minimo-privilegio` +418). No se sale de la caja (hay scroll interno), pero las líneas se cortan a media palabra sin ninguna pista de que hay más, y las pestañas del código también se recortan («Patrones d…» en `tabla-hash`). Capturas: `recorte-tabla-hash-es-oscuro-390-cod.png`, `recorte-circuit-breaker-y-fallos-en-cascada-en-claro-390-cod.png`. Sugerencia: degradado/sombra en el borde derecho o ajuste de línea en las líneas largas.
5. **`diseno-de-sistemas` · es · claro · 1440 y 390** — en el cilindro «Base de datos» el rótulo queda pegado a la tapa superior, no centrado en el cuerpo. A 1440 la máquina ocupa una franja pequeña del marco con mucho vacío. Capturas: `recorte-diseno-de-sistemas-es-claro-1440-lienzo.png`, `…-390-lienzo.png`.
6. **`diseno-de-sistemas` y `tipos-de-bases-de-datos`** no tienen bloque «Piénsalo así», a diferencia de los otros 84 (saltan de «Qué estás viendo» a «Cómo funciona»). Puede ser deliberado; confirmar. (`busqueda-binaria`, `event-loop` y `pilas-y-colas` no tienen «Para ir más lejos»; ya estaba así en la referencia.)
7. **Comparativa a 390 (tarjetas por fila), p. ej. `monolito-y-microservicios`**: la columna de etiquetas («Monolito», «Microservicios») tiene un ancho distinto en cada fila y casi pega con el texto («Microservicios Cada servicio…», ≈ 8 px). Legible pero poco pulido. Captura: `recorte-monolito-y-microservicios-es-oscuro-390-comp.png`.
8. **`embeddings` · es/en · 1440** — un aviso de consola de Chrome, solo en claro/oscuro 1440 y solo ES: `GPU stall due to ReadPixels` (rendimiento WebGL, no error). Probablemente de la lectura del lienzo para dibujar etiquetas.

## Comparación con los de referencia (a ojo)
- Jerarquía, ritmo y densidad están al nivel de los 9 de referencia en los ~20 conceptos mirados: entradilla serif con barra, tarjeta de analogía, pasos con línea, comparativa/código, error en rojo, dos columnas ✓/✕, plegables, «Para recordar» + matices, relacionados. Ningún lote desentona; la única desviación real es `embeddings` (máquina).
- **`paradigmas-de-programacion` (máquina nueva)**: bien. Selector Imperativo/Declarativo/Lógico, nodo central con el pseudocódigo resaltado, pista de 4 pasos y controles comunes; a 390 todo cabe, el texto del paso se lee solo. Comparativa «Frente a frente» legible en ambos anchos y temas. EN y ES paralelos. Capturas: `paradigmas-de-programacion-es-claro-1440.png`, `paradigmas-de-programacion-en-oscuro-390.png`, `recorte-paradigmas-de-programacion-en-oscuro-390-maquina.png`.
- Las páginas a 1440 con tabla de 3 columnas (`diseno-de-sistemas`, `replicacion-y-sharding`) respiran bien; la nota «Analogía propia» queda discreta.

## Cómo probarlo en local
```bash
cd C:\Users\migue\software-engineer
npm run build && npx vite preview --port 4173
```
Abrir (cambiar idioma/tema con los botones de la cabecera; probar también a 390 px con F12 → modo móvil):
1. http://localhost:4173/#/c/embeddings — fallo 1 (máquina pequeña, botón «▦»), a 390 px.
2. http://localhost:4173/#/c/git-ramas-y-merge — fallo 2 (idea repetida).
3. http://localhost:4173/#/c/condiciones-de-carrera — fallo 3.
4. http://localhost:4173/#/c/paradigmas-de-programacion — máquina nueva; dale a Reproducir y cambia de paradigma, en es y en en.
5. http://localhost:4173/#/c/tabla-hash — código largo a 390 px (fallo 4).
6. http://localhost:4173/#/c/agentes-y-herramientas — el código más ancho.
7. http://localhost:4173/#/c/monolito-y-microservicios — comparativa en tarjetas a 390 px.
8. http://localhost:4173/#/c/diseno-de-sistemas — cilindro y sin analogía.
Contraste con la referencia: `#/c/cache` y `#/c/rag`.

Regenerar la auditoría: `node notas/qa-86/auditar-86.mjs && node notas/qa-86/analizar.mjs` (con el preview en marcha).

## Anexo · `paradigmas-de-programacion`, último paso de cada paradigma a 390 px (petición de Sócrates)
Capturas (es y en, tema claro): `paradigmas-{es,en}-{0,1,2}-<paradigma>-ultimo-390.png`; script `paradigmas-pasos.mjs`.
- Imperativo 4/4, Declarativo 4/4 y Lógico 5/5: todo dentro del lienzo, sin desborde, texto del paso completo y en el idioma correcto, controles intactos. Los pasos finales se leen solos.
- **Menor (9):** en Lógico (5/5, es y en) la caja de código es tan alta que el nodo «Pedido/Order» casi la toca: apenas ~6 px y sin flecha visible entre ambos. Sigue entendiéndose; conviene darle algo de aire arriba o bajar la caja.
