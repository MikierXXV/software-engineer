# Catálogo de iconos de «Piénsalo así»

Se elige con `"icono": "<nombre>"` en cada elemento de `analogia.items` (`fuentes/redaccion/<id>.json`).
El mismo valor va en `content/en/conceptos/<id>.json` (el validador exige que `icono` sea igual en es y en).
Un nombre fuera de esta lista **rompe `npm run validar`**. Si ninguno encaja, `idea` es el comodín, pero
conviene usarlo poco: la gracia es que el icono evoque la analogía.

Los trazos viven en `ICONOS_ANALOGIA` (`src/app/bloques.ts`): 24×24, trazo de 1,75, `currentColor` (siguen
el acento de la familia y los dos temas). Para añadir uno, se añade allí (nombre solo a–z, una línea) y aquí.
Galería para verlos: `notas/iconos-capturas/galeria-claro.png` y `galeria-oscuro.png`
(`node notas/iconos-capturas/galeria.mjs` las regenera).

| Icono | Qué dibuja | Úsalo para analogías de… |
|---|---|---|
| `canal` | pantalla de vídeo con «play» | emisión, streaming, un canal por donde fluye algo |
| `platos` | pila de platos | pilas, apilar, último en entrar primero en salir |
| `fila` | dos personas en fila | colas, turnos, espera, varios usuarios o clientes |
| `nevera` | nevera | guardar y recuperar, almacén doméstico, memoria cercana |
| `idea` | bombilla | comodín: idea general, «imagina que…» sin objeto concreto |
| `tienda` | tienda con toldo | tienda de barrio, comercio, caché frente al almacén central, punto de venta |
| `libro` | libro abierto | buscar en un libro, examen a libro abierto, documentación, diccionario, índice |
| `examen` | hoja con líneas y un check | pruebas, examen, checklist, validar, tests, criterios de aceptación |
| `llave` | llave | credenciales, claves, acceso, cifrado |
| `candado` | candado | seguridad, bloqueos, permisos, exclusión mutua, algo cerrado |
| `semaforo` | semáforo | turnos de paso, control de acceso concurrente, estados rojo/verde, límites de tasa |
| `sobre` | sobre de carta | mensajes, correo, cartero, notificaciones, colas de mensajes |
| `fabrica` | fábrica con chimenea | producción, pipeline, construcción, línea de montaje, build |
| `receta` | olla en el fuego | receta, procedimiento paso a paso, cocinar, ingredientes y pasos |
| `mapa` | mapa plegado | rutas, navegación, grafos, geografía, orientarse |
| `caja` | caja / paquete 3D | contenedor, paquete, empaquetar, aislar, objeto con contenido |
| `arbol` | árbol de nodos | jerarquías, árboles, ramificación, organigrama, directorios |
| `red` | nodos conectados | redes, grafos, sistemas distribuidos, microservicios, relaciones |
| `reloj` | reloj | tiempo, plazos, caducidad, latencia, periodicidad, planificación |
| `balanza` | balanza de dos platos | compromisos, equilibrio, comparar, coste frente a beneficio, justicia |
| `puente` | puente | conectar dos lados, adaptadores, interfaces, intermediario |
| `capas` | tres capas apiladas | capas, niveles, abstracción, pila de tecnología, pirámide |
| `engranaje` | engranaje | mecanismo, configuración, automatización, piezas que encajan, motor |
| `escudo` | escudo con check | protección, defensa, seguridad, permisos mínimos, garantías |
| `robot` | cabeza de robot | IA, agentes, modelos de lenguaje, automatismos, asistentes |
| `persona` | una persona | un usuario o un actor, personaje, rol, «tú» en la analogía, humano en el bucle |
| `mensaje` | bocadillo de texto | conversación, petición y respuesta, prompt, comunicación |
| `datos` | cilindro de base de datos | almacenamiento, tablas, registros, archivo, datos persistentes |
| `lupa` | lupa | buscar, inspeccionar, depurar, observar, recuperar |
| `ramas` | ramas que se separan y se unen | versiones, bifurcar y fusionar, alternativas, flujos paralelos |
| `bucle` | dos flechas circulares | repetición, ciclos, iteración, ciclo de feedback, intercalar tareas |
| `camion` | camión de reparto | transporte, reparto, envío, distribución, entrega, red de entrega |
| `nube` | nube | nube, servicios remotos, alojar fuera, regiones |
| `rayo` | rayo | velocidad, eventos, disparadores, reacción inmediata, energía |
| `trueque` | dos flechas opuestas | intercambio, transferencia entre dos partes, ida y vuelta, trueque, sincronizar |
| `sombrero` | sombrero | roles que se alternan («ponerse el sombrero»), disfraz, perspectiva |

## Asignados en la muestra

| Concepto | Icono | Por qué |
|---|---|---|
| `cdn` | `tienda` | «La tienda de la esquina» |
| `event-loop` | `persona` | dar órdenes a un personaje |
| `transacciones-acid` | `trueque` | transferencia entre cuentas |
| `busqueda-binaria` | `libro` | buscar la página 859 en un libro |
| `tdd` | `sombrero` | tres sombreros |
| `rag` | `libro` | examen a libro abierto |
| `pilas-y-colas` | `platos` y `fila` | ya estaban |

## Revisión de rigor (transacciones-acid y rag)

**transacciones-acid** (es y en; fuente y `desarrollo`):
- «PostgreSQL y MySQL cumplen ACID por diseño» → «MySQL (con InnoDB, su motor por defecto)»: con otros motores
  históricos (MyISAM) no hay transacciones.
- Aislamiento «con bloqueos» → «con bloqueos o versiones de los datos»: PostgreSQL aísla sobre todo con versiones
  (MVCC), no con bloqueos.
- «Más aislamiento implica bloqueos y menos velocidad» → «suele implicar bloqueos o esperas»: no siempre hay
  bloqueo (cuando.no[0] y último punto clave).
- Sin tocar: el ejemplo de los dos ingresos (cuentas bien: 11.000 sin aislamiento, 12.000 con él), la distinción
  actualización perdida / lectura sucia, y la mención al teorema CAP (algo laxa, pero con el matiz ya escrito).

**rag** (es y en):
- Pasos reordenados, sin perder contenido y dentro del máximo de 5 pasos: problema → trocear (con solapamiento) →
  vectorizar y guardar → al preguntar, recuperar por cercanía → meter en el prompt y generar. «Recuperar» y
  «Se buscan por cercanía» se fundieron en un paso; «Generar» se fundió con la inserción en el prompt.
- Recall, precisión, k y falsos positivos: correctos. No hay nada más que corregir; el texto de «Recuperar» dejaba
  ambiguo cuándo se calculan los vectores de los documentos (ahora: al indexar, no al preguntar).
