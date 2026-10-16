# Revisión de rigor y fusión de conceptos (t-edd3ef)

Revisor-rigor, 2026-10-06. He leído las 400 fichas de concepto de las 88 fichas, he cotejado con la transcripción los puntos dudosos y he consultado fuentes externas cuando hacía falta.
- **Validador:** `validar-fichas.ts` → 88/88 correctas tras las correcciones.
- **Catálogo:** `fuentes/catalogo.json` → **86 conceptos** en 10 familias: IA 12, fundamentos 16, diseño 13, arquitectura 10, backend 5, frontend 4, bases de datos 7, cloud/DevOps 10, herramientas 3, proceso 6.
- **Qué pasa con los 400 conceptos de origen:** 185 quedan como fichas de origen de los 86 (es decir, **99 fusionados** con un duplicado), **191 absorbidos** en otro concepto y **24 descartados**. El script de construcción comprueba que no sobre ni falte ninguno.

## 1. Correcciones de hecho aplicadas en las fichas

| Ficha / concepto | Error | Corrección |
|---|---|---|
| J1_UIf17p7I / colisiones-de-hash | SHA-1 «128 bits» | SHA-1 produce 160 bits; SHA-256 y SHA-512, 256 y 512 |
| J1_UIf17p7I / sha1-roto | Presentaba la colisión de 2017 (SHAttered) como si permitiera falsificar un hash ya existente | Se aclara que es una colisión, no una preimagen: el atacante fabrica los dos ficheros. SHA-1 se publicó en 1995, así que la colisión llega «más de veinte años» después |
| GehWsIr6oFo / origen-de-la-orientacion-a-objetos | «La POO nació con Smalltalk», que habría introducido las clases | Las clases y los objetos vienen de Simula 67 (Dahl y Nygaard). Kay acuñó el término, y lo propio de Smalltalk es el paso de mensajes |
| GehWsIr6oFo / church-y-turing | La crisis de fundamentos «en los años treinta» | Viene de principios del siglo XX (paradojas de la teoría de conjuntos) |
| GehWsIr6oFo / origen-del-paradigma-logico-prolog | Faltaban los autores (aviso del redactor) | Prolog lo crearon Colmerauer y Roussel en Marsella en 1972, a partir de la idea de Kowalski |
| o-RE0qBGRRA / church-turing-equivalencia | Turing «atacó el problema de la parada», y Church y Turing «trabajaron juntos» | Turing atacó en 1936 el mismo problema de decisión, apoyándose en lo que hoy llamamos problema de la parada. Church dirigió su tesis en Princeton |
| o-RE0qBGRRA / calculo-lambda | Aviso: «¿1933?» | Comprobado: Church publicó el cálculo lambda en 1932-33 y la indecidibilidad en 1936. La fecha del vídeo es aceptable, así que se actualiza el aviso |
| C240g6_Dsl4 / subproblemas-repetidos | «Las llamadas se duplican en cada incremento» | Crecen un factor de unos 1,6 (la razón áurea); O(2^n) es solo una cota |
| HoT3y-L2t20 / conteo-cuadratico | Cifra trabucada («con cien mil comparaciones, cinco mil») | Con 100 palabras salen unas 5.000 comparaciones |
| t1fif2x-Dmk / ingredientes-de-los-paradigmas | «Los cierres guardan estado» y frase sin sentido | Un cierre captura el entorno en que se definió; se arregla la frase |
| eOow74IMTpc / quicksort | «Subyace en muchas librerías estándar» | Se matiza: C++ usa introsort y Java lo usa para tipos primitivos; Python y V8 usan Timsort |
| q3YQy1lJutw / cqrs | Daba como definición de CQRS la mensajería asíncrona con identificadores | Definición clásica (Young, a partir de Meyer): un modelo para escribir y otro para leer. Se añade un aviso |
| s0zSaM-oeZM / indexacion-geoespacial-h3 | «Quinientos trillones» (calco de *trillion*) y «un centenar» | Unos 570 billones (5,7 × 10¹⁴) celdas en el nivel más fino; 122 celdas (110 hexágonos y 12 pentágonos) en el más grueso |
| RPEM2Kx5-JE / step-functions | «Una fracción de céntimo por cada mil transiciones» | Unos 2,5 céntimos de dólar por cada mil transiciones en los flujos estándar |
| l3HJsXA-Fa4 / transacciones-y-acid | Llamaba lectura sucia al ejemplo de los dos ingresos | Ese ejemplo es una actualización perdida; se distingue de la lectura sucia |
| l3HJsXA-Fa4 / idempotencia | «GET se cachea porque es idempotente» | Se puede cachear porque es seguro; PUT es idempotente y no se cachea |
| ZBLYVbG4beg / metodo-http-query | El vídeo dice «RFC 100008» y «1008» | Es el **RFC 10008**, *The HTTP QUERY Method*, de junio de 2026 y Standards Track. Además, fetch admite métodos arbitrarios: lo que falta es soporte en cachés y servidores |
| Rla0IMxIlNc / dom-virtual | Metía a Angular entre los que usan DOM virtual | Angular no usa DOM virtual: detecta cambios y actualiza el DOM de forma incremental |
| Rla0IMxIlNc / event-loop | Contaba el renderizado como una macrotarea | El repintado es un paso propio del bucle, entre tareas |
| dbLQ_0Ivg4U / patrones-de-acceso | Daba *fan out* = lecturas y *fan in* = escrituras como terminología estándar | Se marca como uso propio del vídeo y se da el sentido habitual de *fan-out* |
| PG4q3zEkzw0 / formateador-prettier | «Prettier reordena funciones» | Prettier no reordena código; se elimina |
| Rdcv7tJGAtU / prueba-de-trabajo | «El receptor verificaba la firma» | Lo que se verifica es el sello de Hashcash, con un único hash |
| rqOaZf4xMlI / patron-decorator | Presentaba los decoradores de Python y TS como el patrón | Aplican la misma idea de envolver, pero no son exactamente el patrón GoF; se cita también Proxy |
| 3qTmBcxGlWk / composite | «Los hijos dependen del ciclo de vida del padre» como regla del patrón | Es una decisión del juego del ejemplo, no del patrón |
| lBimeKh88OU / metricas-de-distancia, evaluacion | Confundía similitud coseno con distancia; «inverso» de la precisión | Distancia coseno = 1 − similitud; «inverso» pasa a «complemento» |
| tBBfsM_0hrE / clase-np | El viajante como NP-completo sin más | Es NP-completo en su versión de decisión |
| 5k2DWMRTXMM / tabla-hash | Coste constante sin matizar | Es constante de media |
| DT2NEBCAPHw / scrum | «Dos profesores japoneses» (el nombre salía mal en la transcripción) | Takeuchi y Nonaka, HBR 1986; Schwaber y Sutherland lo adaptaron al software en 1995. Aviso sobre la Guía de 2020 («Developers») |
| QvmjNtrFiuk / algebra-booleana | «Evaluación perezosa» | Es evaluación en cortocircuito |
| Z6xkNTDQwmE / almacenamiento-de-mensajes | «El servidor solo intermedia» | El servidor guarda los mensajes pendientes hasta entregarlos |
| K--Lmy8qUCQ / diseno-dirigido-por-tipos | «En JavaScript o TypeScript» | Solo TypeScript |
| Ab9HxiPLryg / decorator-en-java-io | Aviso: nombres de clases dudosos | Comprobados: InputStream, FilterInputStream y BufferedInputStream |

## 2. Avisos de los redactores: resultado

- **Sc-rjCODBDY (16 TB):** la ficha ya decía 16 GB; el aviso es correcto y se mantiene. No hace falta corregir nada.
- **o-RE0qBGRRA (1933):** la fecha es aceptable; ver la tabla.
- **Z6xkNTDQwmE (WhatsApp):** se completa el desarrollo y el concepto se descarta (ver §4).
- **Uu49ID0NBRQ (Docker 18, consola mongo) y PnjZcRvEo0o (Terraform 0.12):** **se avisa, no se actualiza**. Los conceptos (contenedor frente a VM, imagen, puerto; *plan/apply/destroy*) no han cambiado, y los avisos ya citan mongosh y la versión. Al redactar la página hay que usar comandos actuales y no copiar los del vídeo.
- **Loop y graph engineering:** fusionados en `patrones-agenticos`. La página debe presentarlos como etiquetas recientes sin definición estable, sobre ideas que ya existían (orquestación, grafos, máquinas de estado).
- **Nombres mal reconocidos:** Product Owner y Scrum Master ya estaban bien en las fichas, Haskell Curry también, y las clases de Java están verificadas.
- **Patrocinios (PYHSDl3Ru54, WP2yXIEDJ9c, tyFclVYKVuw):** ningún producto entra como concepto. tyFclVYKVuw no tiene ficha. Las ideas de OpenClaw pasan a `prompt-injection` (API de solo lectura, mínimo privilegio), `api-rest` (HATEOAS) y `ai-gateway` (modelo de respaldo). De WP2yXIEDJ9c solo queda el concepto de feature flags.
- **Dudas del mapa (opinión o práctica):** n8n y los Advent of Code se descartan. SDD (ElGlTv2A_bM) se queda como concepto, porque XSFxZ5cf5xo lo respalda y lo define en tres niveles. MgMDhF8K3F4 se reparte (tabla hash, recursividad, tabla de despacho en Strategy) y el truco de las excepciones se descarta. Las fichas de opinión ya estaban fuera.

## 3. Matices sin corrección (quedan en `avisos_rigor`)

Los ~320 avisos de las fichas son pertinentes. Los que más condicionan la redacción de las páginas:
- cifras de IA que caducan (precios, porcentajes de degradación del contexto);
- opiniones del autor presentadas como regla (mocks frente a contenedores, «serverless siempre más caro», «menos tests con TypeScript», el TDD estricto);
- arquitecturas de empresas reconstruidas por el autor y no documentadas (TikTok, Netflix, Twitter, Uber).

Recomendación: en la página, estos puntos van como «según el vídeo» o con su matiz, nunca como hecho.

## 4. Fusiones, absorciones y descartes

El detalle por concepto está en `catalogo.json`: `fichas_origen` son los duplicados fusionados y `absorbe` los conceptos menores. Las fusiones principales (duplicados entre vídeos):
- **Agentes:** ventana de contexto ×4; agente y herramientas ×5; patrones agénticos ×7 (4 patrones + orquestación multiagente + loop + graph); harness ×2; SDD ×2; humano en el bucle ×2.
- **Fundamentos:** tabla hash ×5; grafos y BFS/DFS ×4; paradigmas ×3; programación dinámica ×4.
- **Diseño:** decorator ×5; factory y abstract factory ×4; composite ×3; strategy ×3; refactorización y code smells ×3; observer, singleton y builder ×2 cada uno.
- **Arquitectura y bases de datos:** CDN ×5; escalado y balanceo ×4; monolito y microservicios ×6; caché ×2; colas ×3; bases de datos relacionales y no relacionales ×5; CAP ×2.
- **Cloud y proceso:** IaC ×2; TDD ×3; mutation testing ×2 (con cobertura).

Los absorbidos más relevantes:
- los 5 principios SOLID, en una sola página;
- los 4 pilares de la POO;
- Prototype, Flyweight y Chain of Responsibility, en `patrones-de-diseno`;
- Dijkstra, en grafos;
- el cálculo lambda y Church-Turing, en programación funcional;
- strangler fig, en monolito y microservicios;
- QUERY, HATEOAS y tRPC, en `api-rest-y-metodos-http`;
- disponibilidad y SLO, en observabilidad;
- canary y A/B, en feature flags;
- EARS y Gherkin, en SDD;
- prueba de trabajo, como aplicación de las funciones hash.

**Descartados (24), con motivo en el catálogo:**
- n8n ×5: curso de una herramienta concreta.
- Advent of Code ×11 (dGY1e_ebn4w, fC-JHrqhsYY, r7HNZReHvFE, la suma de tres de HYsJyI2z2sQ): ejercicios concretos. La «ventana deslizante» además no tiene respaldo en el vídeo.
- Tinder ×2: lógica de producto y demostración de Flutter.
- PoS y ataque del 51 %: tangenciales y con datos de 2021.
- Almacenamiento de WhatsApp en el móvil: dato de producto simplificado.
- Excepciones como control de flujo: antipatrón.
- Normalización de texto: detalle de un ejercicio.
- Álgebra booleana: iniciación tratada de pasada.

**Por qué 86 y no 75.** Ya fusioné todo lo que era tema repetido. Bajar a 75 obligaría a juntar conceptos que se consultan por separado («¿qué era MCP / CQRS / CAP?»), o a quitar patrones GoF con vídeo propio. Si se quiere bajar, estos son los candidatos más débiles:
- `indexacion-geoespacial`: una sola fuente;
- `builder`;
- `ai-gateway`;
- `cqrs`: su fuente tenía la definición mal;
- `terminal-y-bash`: de nivel iniciación.

## 5. Fuentes externas consultadas

- RFC 10008, *The HTTP QUERY Method*: https://www.rfc-editor.org/info/rfc10008 (y el borrador draft-ietf-httpbis-safe-method-w-body en datatracker.ietf.org).
- Las demás comprobaciones (SHA-1/SHAttered, Simula 67, Prolog, H3, precios de Step Functions, Guía Scrum, java.io) se hicieron sobre hechos de referencia estables.
