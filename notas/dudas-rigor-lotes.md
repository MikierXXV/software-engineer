# Dudas de rigor de los lotes (para t-815be9)

Recogidas por el jefe de los informes de cada redactor. El revisor las resuelve una a una: corregir, matizar o dar por buena.

## L1 · estructuras, algoritmos y fundamentos (Redactor-L1)
- Analogías editoriales por aprobar o quitar: ordenación (fila y montones de cartas), arrays y listas (casilleros, búsqueda del tesoro), programación dinámica (libreta), recursividad (muñecas, platos), compiladores (traducir un libro, intérprete de conferencia), condiciones de carrera (pizarra).
- indexacion-geoespacial: una sola fuente; cifras de H3 (122 celdas, 110+12, ~570 billones, «del tamaño de una mesa») sin contrastar.
- funciones-hash-y-colisiones: probColision(23,365)≈0,51 y (50,365)≈0,97; SHA-1 «se creía teórico» antes de 2017; cifras de energía y Ethereum de 2021 (fuera de los bloques).
- grafos-bfs-y-dfs: «Dijkstra usa BFS como base» (matiz del vídeo); BFS con shift() solo ilustrativo.
- p-vs-np: simplificación (sin máquinas de Turing no deterministas).
- condiciones-de-carrera: la fuente usa «clave de idempotencia» para descartar búsquedas viejas; se cambió por AbortController.
- tipado: «con TypeScript necesitas menos tests» es tesis del autor (está en error típico, matizada).

**Decisiones de Rigor-A (t-387f97):**
- Analogías editoriales: **todas aprobadas**. Ordenación (fila por altura / dos montones de cartas), arrays (casilleros / búsqueda del tesoro), programación dinámica (libreta), recursividad (muñecas / platos) y compiladores (traducir un libro / intérprete de conferencia) aclaran sin inducir a error. Se reescribe solo la de los platos, que estaba confusa (ahora: solo se quita el de arriba y cada llamada espera a las apiladas después). La pizarra de condiciones de carrera es el caso del contador y se queda.
- indexacion-geoespacial: **contrastado con la documentación de H3** → 16 resoluciones (0-15), 122 celdas en la 0 (110 hexágonos + 12 pentágonos), 569.707.381.193.162 ≈ 5,7 × 10¹⁴ en la 15 (≈ 570 billones), ~0,9 m² de media («una mesa» vale). Matiz corregido: hay 12 pentágonos en *cada* resolución. Se añade que es la biblioteca abierta de Uber, que lo de la arquitectura interna es versión del autor, y se matiza «no se degrada» (solo si cada celda tiene pocos conductores). El matiz «concepto con una sola fuente» se reescribe para el lector.
- funciones-hash: **comprobado** probColision(23,365) = 0,5073 y (50,365) = 0,9704: el código y los comentarios son correctos. «SHA-1 se creía teórico» no aparece en los bloques (solo en `desarrollo`); se deja. Se añade la colisión de prefijo elegido de 2020 en matices. Las cifras de energía de 2021: el matiz se reescribe porque aludía a algo que no sale en la página («el vídeo, de 2021…; Ethereum pasó a prueba de participación en septiembre de 2022»). «La prueba de trabajo original» → «Hashcash, de la que bebió Bitcoin» (Dwork y Naor la propusieron antes, en 1992). Paso 1: «por principio» → principio del palomar.
- grafos: «Dijkstra usa BFS como base» se da por buena en espíritu y se matiza (es un BFS con cola de prioridad, y ese cambio es lo que lo hace correcto con pesos). `shift()` se avisa en la nota del código (lineal en un array). Se añade que los GPS reales usan A estrella o jerarquías precalculadas.
- p-vs-np: la simplificación se da por buena y el matiz se reescribe: la definición con máquinas no deterministas es **equivalente** a «verificar en tiempo polinomial». Se precisa que la reducción a los NP-completos es polinomial y se añade que la mayoría de especialistas cree P ≠ NP.
- condiciones-de-carrera: AbortController **se da por bueno** (la «clave de idempotencia» del vídeo sigue explicada en matices). Corrección de fondo: una transacción SQL sola, con lectura confirmada por defecto, no evita la actualización perdida si se lee en la app y se escribe después → `UPDATE … SET n = n + 1` o `SELECT … FOR UPDATE`; en MongoDB, con `$inc`. Se añade detalle sobre hilos (`contador++` no es atómico en Java o C).
- tipado: se marca en el propio error típico que es tesis del autor. Corrección: el ejemplo «sumar un número con un texto» era falso para TypeScript (`"5" + 1` es concatenación válida) → «pasar un texto donde se espera un número». Matiz nuevo: estático/dinámico ≠ estricto/laxo.

## L3 · sistemas, APIs y datos (Redactor-L3)
- 13 de 16 analogías son editoriales. Las más discutibles: recepción del edificio (auth), semáforo (idempotencia), biblioteca (diseño de sistemas).
- api-rest-y-metodos-http: «RFC 10008, junio 2026» y el estado del método QUERY sin verificar → COMPROBAR CON FUENTE EXTERNA. «Cacheable» de QUERY escrito como «como GET, pero falta soporte».
- diseno-de-sistemas: 16 GB frente a los 16 TB del vídeo (consta en matices); estimación del autor sin índices.
- teorema-cap: ACID=relacionales / BASE=no relacionales presentado como tendencia.
- tipos-de-bases-de-datos: «amigos de amigos es imposible en clave-valor» sale de la máquina, no del vídeo; «imposible» quizá demasiado fuerte.
- cqrs: atribución a Greg Young y Bertrand Meyer sin contrastar.
- EN: rótulos de máquina en inglés británico («modelling», «Normalised») frente al resto, que puede ir en americano → unificar.
- circuit-breaker: el cortacircuitos del código es mínimo (avisado).

**Decisiones de Rigor-B (t-d2af8d):**
- api-rest: **verificado** en el datatracker del IETF y en rfc-editor.org: RFC 10008, *The HTTP QUERY Method*, Proposed Standard, junio de 2026. QUERY es seguro, idempotente y **cacheable con el cuerpo como parte de la clave** (el RFC avisa de que es más complejo que con GET) y, desde el navegador, exige preflight de CORS. Celda corregida a «Sí, con el cuerpo como parte de la clave; pocas cachés lo soportan aún»; «descrito» → «estandarizado»; matiz nuevo sobre la clave de caché.
- Analogías L3: aprobadas recepción (auth; se añade que cada puerta vuelve a comprobar la tarjeta, que es la autorización por operación), semáforo (idempotencia: es el ejemplo canónico) y las demás. **Quitadas**: biblioteca (diseño de sistemas: repetía las tres capas sin aclarar nada y chocaba con la biblioteca de replicación) y caja de herramientas (tipos de BD: lugar común sin contenido). Quedan 11 editoriales.
- diseno-de-sistemas: 40.000² × 10 B = 16 GB, correcto; «cota superior» era engañoso (sin sobrecarga del motor) → «de datos en bruto». El «fallo de concurrencia» se concreta: dos peticiones simultáneas pueden perder un incremento.
- teorema-cap: la tendencia se da por buena y se refuerza: «se rigen por ACID y priorizan» → «tienden a priorizar»; detalle nuevo «la C de ACID no es la C de CAP»; ampliación PACELC marcada. Definiciones de C/A/P precisadas (lectura o error; nodo que funciona).
- tipos-de-bases-de-datos: «imposible en clave-valor» → «no se puede pedir tal cual; la aplicación tendría que cruzar listas». Corregido un error de fondo: «relacional» **no** viene de enlazar tablas sino de la relación matemática (cada tabla es una). Codd, 1970.
- cqrs: atribución **correcta** (Greg Young hacia 2010 a partir de la CQS de Meyer) y precisada. Matiz nuevo: CQRS no exige dos bases ni eventos.
- circuit-breaker: el aviso del código añade que ese timeout no cancela la petición (AbortSignal.timeout). Caída de AWS de octubre de 2025 contrastada con el informe oficial (aws.amazon.com/message/101925): falló el DNS **de** DynamoDB, no «la base que sostiene los DNS».
- Otras: idempotencia (DELETE también es idempotente; «por ser seguro se cachea» era causalidad falsa); auth (401 se llama «Unauthorized» aunque signifique no autenticado; a veces 404 en vez de 403); modelado (DynamoDB sí filtra por otros atributos, recorriendo la tabla; claves de partición y ordenación bien explicadas); índices (la PK ya lleva índice; quitada una invitación a insertar filas que la máquina no ofrece); websockets («la única forma» → «la más simple»; long polling y SSE); escalado y colas (frontera balanceador/proxy; la cola no es infinita).
- EN: ver más abajo «Rótulos de máquina».

## L5 · IA, testing y proceso (Redactor-L5)
- Analogías editoriales (4): ai-gateway (puente), atención (lupa), prompt-injection (llave), calidad automática (escudo). humano-en-el-bucle y scrum van sin analogía (la fuente no da ninguna): ¿se acepta o se pone una?
- llm-y-tokens: probabilidades del código inventadas (avisado).
- ventana-de-contexto: umbrales del 20 % y el 40 % solo en «Matices» (observaciones de usuarios, no un estudio).
- harness-engineering: «3× más rápido» y «37 % menos de tokens» solo en «Matices» (un artículo de una empresa); «los hooks de Git sustituyen comprobaciones del agente» es opinión del autor.
- spec-driven-development: «lo implementa la IA» en spec-first es inferencia.
- patrones-agenticos: «los agentes adversarios mejoran resultados» no está medido; precios de tokens y sistema multiagente de Anthropic, del vídeo y sin contrastar (en matices).
- piramide-de-testing / cascada-y-agil: opiniones del autor atribuidas como tales.
- Bloques en notas/lotes/L5/<id>.mjs con aplicar.mjs: OJO, si alguien vuelve a ejecutar aplicar.mjs pisa fuentes/redaccion. Avisar o borrar al final.

**Decisiones de Rigor-B (t-d2af8d):**
- Analogías: aprobadas gateway (adaptador de viaje), atención (subrayar), prompt-injection (ventanilla) y calidad (portero). **Añadidas**: humano-en-el-bucle, «el piloto automático» (confirmar cada corrección = en el bucle; programar la ruta y tomar el control en despegue y aterrizaje = sobre el bucle); scrum, «una melé, no una carrera de relevos», que es el origen real del nombre (Takeuchi y Nonaka, 1986), atribuido en matices.
- llm-y-tokens: aviso correcto. El detalle repetía el paso del entrenamiento → sustituido por la temperatura (más probable frente a sorteo, que es lo que enseña la máquina). Matiz: el vídeo describe el preentrenamiento, no el ajuste posterior.
- ventana-de-contexto: los umbrales se quedan solo en matices; se quita un matiz duplicado.
- harness-engineering: cifras **contrastadas**: artículo de Vercel «We removed 80% of our agent's tools» (2025), agente texto-a-SQL, medido con un puñado de consultas; atribuido. Lo de los hooks se queda como opinión del autor.
- spec-driven: «lo implementa la IA» se da por bueno: la clasificación es de Birgitta Böckeler (martinfowler.com, oct. 2025) y en ella spec-first incluye generar el código con IA. Atribuido en matices.
- patrones-agenticos: «adversarios mejoran» ya estaba como no medido en el error típico (se quita el duplicado de matices). Precios y sistema de Anthropic: se dice que no se recogen. Clasificación relacionada con «Building effective agents» (Anthropic, 2024); «planificador» = «orquestador», como dice el título.
- piramide / cascada: opiniones bien atribuidas. Añadido: pirámide de Mike Cohn (2009), trofeo de Kent C. Dodds; cascada atribuida a Royce (1970, que advertía de sus riesgos); el patinete-coche es de Henrik Kniberg.
- Otras: atención (la atención es anterior a 2017; lo nuevo fue quitar la recurrencia; al generar, cada token solo ve los anteriores); embeddings (vectores normalizados: euclídea y coseno ordenan igual; top-k en vez de «radio»); prompt-injection (por qué no hay arreglo como en SQL; OWASP lo pone el primero); agentes (MCP conecta aplicaciones, no «modelos», y la comparación con REST era errónea → `omitido`); cobertura (fórmula de CRAP; quitado un «umbral de seis» que no salía en la página); scrum (la guía de 2020 ya no prescribe las tres preguntas de la daily).
- Scripts de notas/lotes/*: no los he ejecutado. Siguen ahí; conviene borrarlos o dejarles un aviso.

## L2 · diseño, patrones y paradigmas (Redactor-L2)
- Analogías editoriales (7): factory (mostrador), singleton (libro de registro), solid (enchufe), funcional (cadena de montaje), refactor (taller), capas (restaurante), monolito (edificio frente a barrio).
- patrones-de-diseno: fila nueva «Ya tratados en este sitio» con la clasificación GoF (no sale del desarrollo; es estándar, pero va sin marcar).
- Código propio por revisar: números del daño en decorator (30 → 10), la refactorización de dinero (misma salida), los adaptadores de hexagonal.
- POO / refactor: el aviso sobre jerarquías profundas y composición no sale del vídeo.
- programacion-funcional: «pruebas más simples» sin contar el coste de las copias; Church-Turing es una tesis, no una demostración; fechas 1928, 1932-33 y 1936 sin contrastar.
- paradigmas: Casbin funciona «como» lógico (analogía de la fuente; no usa Prolog).
- monolito: caso Prime Video sin la cifra del 90 % (dato de la propia empresa).

**Decisiones de Rigor-A (t-387f97):**
- Analogías editoriales: **aprobadas** singleton (libro de registro), solid (enchufe), funcional (cadena de montaje), refactor (taller) y capas (restaurante). **Cambiadas**: factory, de «mostrador de una tienda que da enemigos» (mezclaba dominios) a «mostrador de una cafetería», que además cubre Abstract Factory («el desayuno, todo de la misma casa»); monolito, de «edificio frente a barrio» (cerrar un edificio para reformar una cocina no se sostiene) a «grandes almacenes frente a mercado». Composite conserva las muñecas rusas porque son de la fuente, pero se avisa de la diferencia (cada muñeca guarda una, un compuesto muchas).
- patrones-de-diseno: la fila queda **marcada** en la intro («las tres familias son las del libro de la Banda de los Cuatro; la última fila la añade este sitio»). Matiz nuevo con el origen contrastado: Alexander, *A Pattern Language* (1977), y GoF (1994, 23 patrones). Se quita el matiz sobre un «movimiento contra la OO», que no salía en la página.
- Código comprobado: decorator 30 → 30/1,5 = 20 → /2 = **10, correcto**. Pero el error típico decía que un decorador que **duplicara** cambiaría el resultado según el orden, y eso es **falso** (multiplicar y dividir conmutan) → se reescribe con resta y división, que es lo que hace la máquina (10 → 4 o 3). Refactor de dinero: **misma salida** (21.77 EUR en ambos). Hexagonal y capas compilan; la nota de «por capas» decía que cambiar la base «solo toca el repositorio» y la máquina dice que toca varias → se concilia (solo si el repositorio conserva su forma; el negocio depende de la clase concreta).
- POO / refactor: el aviso de jerarquías se queda, atribuido al libro GoF («favorece la composición sobre la herencia»). En POO se corrige un anacronismo: «los programas largos en C se volvían inmantenibles y Kay…» (Smalltalk es de 1972, como C) → Kay buscaba un modelo comprensible inspirado en células que se envían mensajes. La cita de Kay se sitúa: OOPSLA 1997.
- programacion-funcional: fechas **contrastadas** (Hilbert y Ackermann 1928, cálculo lambda 1932-33, indecidibilidad 1936; Church dirigió la tesis de Turing). Corregido el matiz, que estaba al revés: la equivalencia lambda/Turing **está demostrada** (Turing, 1937); lo que es tesis es que recojan todo lo calculable. El coste de las copias pasa a «Ojo con» como afirmación propia, no como queja sobre el vídeo.
- paradigmas: Casbin se da por bueno con su matiz. Corregido «un efecto colateral da resultados distintos» → «puede dar» (escribir un log es un efecto y no cambia la salida). Matices recortados de 6 a 4 (repetían el error típico y «Ojo con»).
- monolito: la cifra del 90 % ya estaba en matices atribuida a la empresa; se precisa que afecta al servicio de monitorización. Se quitan dos matices que hablaban de cosas que no salen en la página.
- Otras correcciones de L2 de fondo: SOLID (orígenes: Meyer 1988, Liskov 1987, Martin hacia 2000; anécdota de Xerox atribuida); bridge (matiz: en GoF la «implementación» es la capa de bajo nivel; el reparto del vídeo es libre); builder (matices nuevos: el «director» de GoF y los objetos de opciones); hexagonal (Cockburn 2005, clean de Martin 2012; las críticas, atribuidas); singleton (`private` de TS no existe en el JavaScript compilado).
- **Inglés**: unificado en americano en los 30 (neighbor, color, math, canceled, motorcycle…). Los identificadores del código en inglés estaban en español en 7 conceptos de L1, frente a los de referencia, que los traducen → traducidos; `validar-codigo` compila los 138 fragmentos.
- **Pendiente fuera de mi alcance (máquinas, no las toco):** en EN, `monolito-y-microservicios` muestra los rótulos «Monolito»/«Microservicios» sin traducir (el texto del concepto los cita tal cual para que coincidan); `indexacion-geoespacial` EN usa «neighbours» (británico); `principios-solid` ES dice «patas voladoras» (por «patos»); `funciones-hash` ES «con unas raíz de N»; `tipado` (ES y EN) presenta «sumar un texto a un número» como error de tipos que el estático detecta, y en TypeScript `"5" + 1` es válido.

## L4 · nube, infraestructura, herramientas y frontend (Redactor-L4)
- Analogías editoriales (9): orquestación (termostato), IaC (plano), iam (tarjeta de hotel), nube (piso de alquiler), serverless (taxi), observabilidad (cuadro de mandos), terminal, renderizado (kit/plato/menú), estimación (aeropuerto, con cifras inventadas de 40 min / 2 h).
- Código propio: el evaluador IAM simplifica (exacto o «*»); el hash de feature-flags es inventado; el diff del DOM no es el de React/Vue (avisado).
- Celdas con poco respaldo: devops (entrega continua «y alguien que apruebe»), orquestación («K8s ofrece lo mismo»), nube (contenedores gestionados «entre los dos extremos»).
- Cifras de la fuente sin verificar: nueves (3,65 d / 8,7 h / 52 min), 2,5 c por mil transiciones, Prime Video «vuelta a un servidor», cita de Robert Martin sin fuente primaria, Terraform 0.12 desactualizado, mongo vs mongosh.
- Matizables: «DevOps = quien escribe despliega» (norma del equipo del autor), «shift left abarata el error» (la curva se discute), «el reparto de ingress es gratis».

**Decisiones de Rigor-B (t-d2af8d):**
- Analogías: **todas aprobadas** (termostato, plano, tarjeta de hotel, piso de alquiler —en EN «apartment»—, taxi, cuadro de mandos, conversación escrita, kit/plato/menú, aeropuerto con cifras ilustrativas).
- Celdas: devops «alguien que apruebe» → «alguien que decida cuándo publicar» (eso es entrega continua); orquestación «K8s ofrece lo mismo» → Service + autoescalador horizontal; nube «entre los dos extremos» → «no gestionas las máquinas, pero sí la imagen, sus dependencias y la red».
- Cifras: nueves **correctas** (3,65 d; 8,76 h; 52,6 min al año; por mes, 99,9 % ≈ 43 min, como dice la máquina). 0,025 $ por mil transiciones de Step Functions estándar: correcto, se queda en matices con fecha. Prime Video: la lectura de coste **sí** es la del artículo de 2023 (≈90 %, cifra de la empresa) → atribuido. Cita de Robert Martin: sigue sin fuente primaria, se queda marcada. Terraform 0.12: se queda en detalle; matices nuevos sobre el fichero de estado y la licencia (OpenTofu, 2023). mongo → mongosh: correcto.
- Matizables: «you build it, you run it» atribuido a Werner Vogels (2006) además de a la norma del autor; shift left «abarata» → «suele»; ingress «gratis» → «incluido, pero básico».
- Otras: nube (lo del SLA regional era falso: los compromisos exigen varias zonas y solo dan créditos); contenedores («cerrar la terminal mata el proceso» → Ctrl+C detiene; quitado un «pruébalo» que no correspondía a la máquina); IaC (declarativo ≠ lenguaje específico); git (`push -u` crea la rama y la enlaza; fast-forward; `git switch`); almacenamiento (URL firmada; huella en el nombre en vez de invalidar); DOM (el navegador ya agrupa escrituras; lo caro es intercalar lecturas); renderizado (hidratación; CSR y SSR tenían la misma celda); estimación (fórmula PERT; falacia de la planificación); terminal (zsh en macOS desde 2019); observabilidad (Kálmán, 1960).
- Patrocinios: quitados los matices que solo decían «el vídeo está patrocinado» sin efecto en el contenido; se conserva el de feature-flags, donde el patrocinador vende el producto del que se habla.

**Rótulos de máquina (EN) que no he tocado** — británico: «modelling» (modelado), «Normalised/normalising» (normalización), «prioritised» (teorema-cap), «summarised» (ventana, patrones), «catalogue» (agentes, harness), «behaviour» (del-url), «defences» (prompt-injection), «stabilise» (observabilidad), «towards» (estimación), «neighbours» (embeddings). Sin traducir: idempotencia «pagar + K-7», «¿K-7?»; replicación, websockets, orquestación y serverless «Cliente»/«Servidor»; atención «cruzó», «cansado» y decimales «0,55»; modelado «fecha»; spec-driven «IA»; calidad ««arreglo cosas»»; iam «PutObject fotos», «GetObject facturas»; terminal «proyectos»; DOM «B = uno/dos/tres»; observabilidad «99,9 %». Texto de máquina mejorable: índices dice «unos 20 niveles» para un millón de filas (eso es un árbol binario; un B-tree real tiene 3 o 4); tipos de BD dice «en clave-valor no hay forma de preguntarlo».

## Limpieza al final
- notas/lotes/L1/ tiene dist/, preview.log y scripts sueltos; hay un vite preview vivo en el puerto 4191.
- notas/lotes/L3/bloques/*.mjs y merge.mjs: scripts de trabajo.
