# Diagnóstico del sitio actual

Encargo e-7bea7a · tarea t-7ef3b1 · Aristóteles (analista). Solo lectura: no se ha editado código ni contenido.

**Método.** `npx tsc --noEmit` y `npx vite build` (sin `npm run validar`, porque encadena `componer-*`, que reescribe `content/`). Servido con `vite preview` en `http://localhost:4173/`. Capturas y mediciones con Playwright, con un script en el directorio de trabajo de la sesión, fuera del proyecto. La compilación no tuvo errores; la consola no emitió errores ni `pageerror` en las 6 páginas recorridas.

**Nota de desvío.** `scripts/capturar-sitio.mjs` usa 1280 y 360 px, no 1440 y 390, y escribe en `capturas/` sobreescribiendo lo existente. No lo usé; las capturas de esta tarea están en `notas/capturas/`.

Etiquetas: **[H]** hecho medido o leído en el código · **[I]** interpretación · **[R]** recomendación.

---

## 1. Capturas

| Fichero | Qué muestra |
|---|---|
| `notas/capturas/portada-escritorio-1440.png` | Portada, tema oscuro |
| `notas/capturas/portada-movil-390.png` | Portada en móvil |
| `notas/capturas/concepto-observer-escritorio-1440.png` | Concepto Observer, escritorio |
| `notas/capturas/concepto-observer-movil-390.png` | Concepto Observer, móvil |
| `notas/capturas/concepto-solid-escritorio-1440.png` | Concepto SOLID, escritorio |
| `notas/capturas/concepto-solid-movil-390.png` | Concepto SOLID, móvil |
| `notas/capturas/vis-concepto-observer-escritorio-1440.png` | Visualización Observer (recorte del hueco) |
| `notas/capturas/vis-concepto-observer-movil-390.png` | Visualización Observer, móvil |
| `notas/capturas/vis-concepto-solid-escritorio-1440.png` | Visualización SOLID, escritorio |
| `notas/capturas/vis-concepto-solid-movil-390.png` | Visualización SOLID, móvil |

Solo se capturó el tema oscuro (es el que aparece por defecto). El claro queda sin capturar.

---

## 2. Tipografía, buscador, pills y proporciones

Medido en el DOM (computed style y `getBoundingClientRect`), no a ojo.

| Elemento (selector · fichero:línea) | 1440 px | 390 px | Origen |
|---|---|---|---|
| Titular de portada `.portada h1` (`app.css:18`) | 64 px | 40 px | `--t-hero` = `clamp(2.5rem, 1.6rem + 3.2vw, 4rem)` |
| Buscador `.buscador input` (`app.css:21`) | 24 px, alto 56 px | 20,35 px, alto 56 px | `--t-medio` |
| Pills `.chip` (`app.css:24`) | 15 px, alto 44 px | 14,07 px, alto 44 px | `--t-pequeno` |
| Título de familia `.bloque h3` (`app.css:28`) | 40 px | 28,7 px | `--t-grande` |
| Nombre en baldosa `.baldosa .nombre` | 18 px | 16,1 px | heredado (base) |
| Minuto `.minuto` (`app.css:38`) | 13 px | 12,1 px | `--t-micro` |
| Titular de concepto `.concepto header h1` (`app.css:53`) | 64 px | 37,7 px | `--t-titulo` |

**Hechos sobre la disposición [H]**
- En 390 px hay 19 pills de filtro en dos bloques `.chips` que ocupan **356 px + 200 px = 556 px**. En móvil quedan una pill por fila.
- La primera baldosa de la Tabla está en **y = 675 px** a 1440 y **y = 1115 px** a 390. En un móvil de 844 px de alto, el contenido aparece después de la primera pantalla completa.
- La Tabla pasa de **5 columnas** de 210 px (`.tabla`, `repeat(auto-fill, minmax(11rem, 1fr))`) a **1 columna** de 338 px.
- Altura total de página: **7 801 px** a 1440 y **18 917 px** a 390 (86 baldosas, 10 bloques).

**Interpretación [I]**
- El buscador (56 px de alto, 24 px de letra) y los titulares de 64 px son proporcionados en escritorio. El problema es el móvil: el bloque de filtros ocupa más de media pantalla antes de la Tabla.
- En móvil el nombre de la baldosa (16 px) es bastante mayor que el minuto (12 px, monoespaciado). La jerarquía es razonable, pero el minuto queda en el límite de lo legible.

**Recomendación [R]**
- Filtros en móvil: un solo desplegable o una franja horizontal desplazable para familias y tipos (`app.css:23-24`, `.chips`). Hoy 19 pills apiladas empujan la Tabla fuera de la primera pantalla.
- Subir `.minuto` a un mínimo de 13 px en móvil.
- En escritorio, la Tabla de 5 columnas con 86 baldosas hace 7 800 px de página; valorar agrupar por familia con más densidad.

---

## 3. Filtros de familias y tipos

Código: `src/main.ts:95-125`, `src/app/rutas.ts`.

**Hechos [H]**
- Son **enlaces** (`<a class="chip">`), no botones. Cada pulsación cambia el fragmento (`#/?f=…&m=…&q=…`) y repinta la portada (`alCambiarRuta`, `main.ts:296`), que vuelve arriba (`scrollTo(0,0)`).
- Familia y tipo **se combinan** (AND): `main.ts:101-102` filtra `c.familia_id === familia` y `c.tipo === tipo`, y la búsqueda `q` se añade encima.
- Hay 10 familias más «Todas» y 7 tipos más «Todos los tipos». Solo aparecen los tipos con al menos un concepto (`main.ts:119`).
- Con búsqueda activa, los bloques por familia desaparecen: todo va en un único grupo «N resultados» ordenado por puntuación (`main.ts:107-108`).
- Un tipo inexistente en la URL se ignora en silencio (`main.ts:98`).
- Los chips «Todas…» y «Todos los tipos» marcan el estado activo con `aria-current="true"`, pero visualmente solo con borde y peso; el color no es la única señal.
- El buscador escribe la búsqueda en el fragmento con `history.replaceState` tras 200 ms (`main.ts:156-161`) y repinta a mano, porque `replaceState` no dispara `hashchange`.

**Interpretación [I]**
- Los filtros funcionan bien en escritorio. Su coste visual está en móvil (§2).
- Como cada filtro recarga la portada, la posición de scroll se pierde; en móvil, el usuario tiene que volver a bajar hasta la Tabla tras cada toque.

**Recomendación [R]**
- Mantener los chips como enlaces (son navegables y compartibles por URL), pero reducir su cantidad visible en móvil.
- Si se quiere conservar la posición, guardar el scroll antes de repintar.

---

## 4. Reproductor de vídeo y visualizaciones

### 4.1 Vídeo

**Hechos [H]**
- **No hay reproductor embebido.** No hay `<iframe>`, `youtube` ni `embed` en `src/`. El «reproductor» es un enlace externo a YouTube (`target="_blank" rel="noopener"`, `main.ts:214` y `main.ts:231`) que abre el vídeo en el minuto indicado con `&t=…s` (p. ej. `content/es/conceptos/serverless.json`: `&t=6965s`).
- En la página de concepto hay **dos botones idénticos** «▶ Ver desde 00:31»: uno en la cabecera (`main.ts:214`) y otro en la sección de vídeo (`main.ts:231`). Medido en el DOM: 2 elementos con el mismo texto, en los dos anchos.
- La sección de vídeo muestra además la línea «Fuente: BettaTech, «…», desde 00:31» (`main.ts:229`, `ui.json:50`) y, si el minuto cae dentro de un capítulo, el título de ese capítulo entre paréntesis (`main.ts:203,230`).
- Ningún elemento indica que el enlace sale a otra pestaña o aplicación, salvo el texto «Míralo en BettaTech».
### 4.2 Visualizaciones

**Hechos [H]**
- Proporción declarada: `--vis-proporcion` valor 7 entre 3 (`design/tokens.css:113`), aplicada a `.vis-lienzo` (`visualizacion.css:23`).
  - A 1440 px: lienzo de **1088 × 466 px** (ratio 2,33), como se espera.
  - A 390 px: lienzo de **342 × 410 px** (ratio 0,83). **La proporción declarada no se aplica en móvil**, pero no he encontrado dónde se cambia: el comentario de `visualizacion.css:188` («en pantallas estrechas el lienzo es más alto») acompaña a una regla que solo quita el radio del borde. La altura real sale de otra parte, que no he localizado.
- Los controles (Reproducir, Paso, Reiniciar) y el texto del paso van bajo el lienzo, dentro del mismo hueco (`.vis-hueco`: 701 px de alto a 1440 y 698 px a 390).
- En móvil, los parámetros de la máquina de SOLID («Principio», 5 opciones) ocupan **4 filas** de pills, y el texto del paso queda debajo.
- Los rótulos de nodos son legibles en ambos anchos según las capturas. No he ejecutado la comprobación de tamaño mínimo de capturar-sitio.
- Estilo: nodos rectangulares de fondo verde oscuro con borde claro grueso (`observer.json:39-41`), aristas grises finas y fondo punteado con `--fondo-hundido`. Se entiende bien.
- Rótulos de estado de la máquina Observer: «Canal — sin videos», «Ana — sin ver». Es texto de contenido. «sin videos» dentro de una visualización de un patrón puede confundir, aunque no es un fallo funcional.

**Recomendación [R]**
- Reducir la altura de la visualización en móvil: hoy el lienzo sale con ratio 0,83 sin que ningún token lo declare, y la pieza ocupa más de media pantalla. Documentar la regla o fijarla en `tokens.css`.
- Unificar los dos botones de vídeo de la página de concepto en uno (o dejar solo el de la cabecera).
- Medir el contraste de los rótulos sobre los nodos verdes en tema oscuro con `npm run validar:contraste` antes de cambiar nada. No lo he medido.
---

## 5. Minutos y tiempos de vídeo

### 5.1 En los datos

- Cada concepto tiene `video.inicio` (texto), `video.segundos` (entero) y `video.url` con `&t=Ns`. Fuente: `content/<idioma>/conceptos/*.json`, copiada a `content/indices/<idioma>.json` por `scripts/componer-indices.mjs:41`.
- `video.capitulos[]` (21 conceptos de 86) tiene `inicio` en **segundos enteros** y `titulo`.
- **Formato inconsistente [H]**: 82 conceptos tienen `inicio` en `mm:ss` (p. ej. `02:35`) y **4 en `h:mm:ss`**:
  - `content/es/conceptos/iam-y-minimo-privilegio.json`: `3:36:03` (12 963 s)
  - `content/es/conceptos/modelado-por-patrones-de-acceso.json`: `2:37:09` (9 429 s)
  - `content/es/conceptos/serverless.json`: `1:56:05` (6 965 s)
  - `content/es/conceptos/nube-regiones-y-responsabilidad-compartida.json`: `0:22:35` (1 355 s)
  - Los segundos coinciden con `inicio` en los cuatro. El fallo es el formato: se muestran tal cual en la baldosa y en el botón, y el resto del sitio usa `mm:ss`.
- Ningún script que he leído comprueba el formato de `inicio` (grep en `validar-contenido.mjs`, `validar-enlaces.mjs`, `componer-indices.mjs` y `componer-conceptos.mjs`). **No he ejecutado `npm run validar`**, así que no sé qué dice ese comando.
- `diseno/experiencia.md` (líneas 92, 97 y 101) habla de «0:36» y «de 0:36 a 3:13», es decir, sin cero delante de los minutos. La implementación usa `mm:ss` con cero: discrepancia entre diseño e implementación.

### 5.2 En la interfaz (dónde aparece)

| Lugar | Fichero:línea | Forma |
|---|---|---|
| Baldosa de la Tabla y de relacionados | `main.ts:88` (clase `.minuto`) | `c.video.inicio` |
| Paleta ⌘K | `paleta.ts:81` | `c.video.inicio` |
| Botón de cabecera de concepto | `main.ts:214` | «Ver desde {minuto}» (`ui.json:49`) |
| Botón de sección de vídeo | `main.ts:231` | igual, duplicado |
| Línea de fuente | `main.ts:229`, `ui.json:50` | «Fuente: BettaTech, «…», desde {minuto}.» |
| Capítulo actual | `main.ts:203,230` | título del capítulo en `<em>` |

Medido en `#/c/observer`: **3 apariciones de «Ver desde 00:31» o «Míralo»** (dos botones y la línea de fuente), más los minutos de las baldosas relacionadas.
---

## 6. Apariciones de BettaTech

**En la página (medido con `innerText`, en ambos anchos)** [H]
- **Portada: 2.** Entradilla (`content/es/ui.json:4`, `sitio.entradilla`) y créditos del pie (`ui.json:68`).
- **Página de concepto: 3.** Título de la sección de vídeo «Míralo en BettaTech» (`ui.json:48`), línea «Fuente: BettaTech, …» (`ui.json:50`) y créditos del pie (`ui.json:68`).
- **Títulos de capítulo**: 6 capítulos de `content/es/conceptos/algoritmos-de-ordenacion.json` (líneas 46-66) se llaman «…BETTATECH» en mayúsculas. Se muestran entre paréntesis si el minuto cae en ellos. Es texto copiado del vídeo, no de la interfaz.

**Fuera de la página (fuentes y metadatos)** [H]
- `index.html:7` (meta description) y `index.html:49` (texto estático de la portada, previo a JS).
- `package.json:6` y `README.md:3` (descripción del proyecto).
- `content/en/ui.json` (equivalentes en inglés: «Watch it on BettaTech», «Source: BettaTech»).
- `CLAUDE.md:3`.
- `content/en/conceptos/algoritmos-de-ordenacion.json` (mismos 6 capítulos, en mayúsculas).

**Interpretación [I]**
- BettaTech aparece en el pie, en la entradilla y en el texto del vídeo. Los créditos del pie y la línea de fuente son necesarios para atribuir. La entradilla («Los conceptos del canal BettaTech explicados…») repite lo que dice el pie.
- Los títulos de capítulo en mayúsculas con «BETTATECH» son lo más visible y lo menos controlado: no se editan en el sitio, sino que salen de los datos del vídeo.

**Recomendación [R]**
- Dejar la atribución en el pie y en la línea de fuente. Quitar la repetición de la entradilla si el pie ya lo dice.
- Decidir si los títulos de capítulo se muestran tal cual o se limpian (p. ej. quitar el sufijo «BETTATECH») en `componer-conceptos.mjs`.
---

## 7. Restos de la plantilla del gimnasio

Verificado con grep sobre `scripts/`, `src/`, `.github/`, `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` y `content/reglas.json`.

| Fichero | Lo referencia algo que importa | Veredicto para borrar |
|---|---|---|
| `content/es/fichas/ejemplo-sentadilla.json` | Solo `scripts/generar-carteles.mjs:26` (lee `content/<idioma>/fichas`). Ese script no está en `package.json`. | **Borrable.** Lo único que lo usa es el generador de carteles, que no tiene script ni workflow. |
| `content/en/fichas/` | Vacío. | **Borrable** (carpeta vacía). |
| `content/movimientos/ejemplo-sentadilla.json` | Solo `content/es/fichas/ejemplo-sentadilla.json` (`movimiento_id`). Ningún script lee `content/movimientos/`. | **Borrable** junto con la ficha. |
| `content/schema/ficha.schema.json` | `content/reglas.json` no lo lista: `colecciones` usa `familia`, `concepto` y `ruta`. `validar-contenido.mjs:194` carga solo el `schema` de cada colección. | **Borrable.** Sin referencias. |
| `content/schema/grupo.schema.json` | Igual que el anterior. | **Borrable.** Sin referencias. |
| `content/es/grupos.json` | Ningún script lo lee. La palabra `grupos` aparece en `check-contraste.mjs`, `validar-contenido.mjs` y `src/main.ts` solo como nombre de variable local. `check-contraste.mjs:109` dice que los acentos salen de `reglas.acentos`, no de grupos. Su propio `$comment` dice «Ejemplo de la plantilla». | **Borrable.** No tiene lector. |
| `scripts/generar-carteles.mjs` | No está en `package.json` ni en workflows. Necesita `public/carteles/` (no existe) y un módulo `figura` (no existe en `src/`). | **Borrable.** Sin llamadas desde build, validadores ni CI. |

**Fuera de la lista pero del mismo origen [H]**
- `CLAUDE.md` entero describe el proyecto de gimnasio (fichas, maniquí 3D, `figura`, `hoja`, `carteles`, `movimientos`). **No corresponde a este sitio**, que es de conceptos. Quien lo lea, incluido un agente, se pondrá reglas que no existen. Recomiendo reescribirlo antes de cualquier otro cambio.
- `README.md:30-34`: bloque «El movimiento se declara desde el contenido» con un JSON `"escena"`. Es una plantilla de escenografía, no del sitio actual. Revisar.
- `docs/DECISION-VARIANTE-APP.md` describe una variante `app` del proyecto de gimnasio. Sin referencias desde el código.
- `create_fichas.py` (raíz) escribe en `fuentes/fichas-borrador/`, de la fase de contenido de conceptos. No es de gimnasio, pero ningún script de `package.json` lo usa.

**Qué sí es del sitio actual [H]:** `content/*/conceptos/`, `content/*/familias.json`, `content/*/rutas.json`, `content/*/ui.json`, `content/indices/`, `content/schema/{concepto,familia,ruta}.schema.json`, `content/reglas.json`, `content/*/maquinas/`.

---

## 8. Conclusiones (las que importan)

1. **[H]** En móvil (390 px) los 19 filtros ocupan 556 px y la primera baldosa empieza en y = 1115 px; la página mide 18 917 px. **[R]** Compactar los filtros en móvil es lo que más cambia la primera impresión.
2. **[H]** No hay reproductor embebido: el «vídeo» es un enlace externo a YouTube en el minuto `&t=`. **[R]** Si el diseño pide reproducir dentro de la página, es un cambio de alcance y tiene que decidirlo quien encargue el rediseño.
3. **[H]** 4 conceptos tienen el inicio en `h:mm:ss` y el resto en `mm:ss`; ningún validador que he leído lo comprueba. **[R]** Normalizar el formato y añadir la comprobación a `reglas.json`.
4. **[H]** BettaTech aparece 2 veces en la portada y 3 en cada concepto, y 6 títulos de capítulo lo llevan en mayúsculas. **[R]** Decidir si los títulos de capítulo se limpian.
5. **[H]** Restos de gimnasio borrables sin romper build, validadores ni CI: `content/es/fichas/`, `content/en/fichas/`, `content/movimientos/`, `content/schema/{ficha,grupo}.schema.json`, `content/es/grupos.json` y `scripts/generar-carteles.mjs`. **[R]** Borrarlos en un cambio aparte, y antes reescribir `CLAUDE.md`, que sigue describiendo el proyecto de gimnasio.

---

## 9. Lo que no he comprobado

- `npm run validar`, `npm run validar:contraste` y `npm run capturar`: no ejecutados (ver nota del método).
- Contraste de los rótulos de nodos en tema oscuro: no medido.
- Tema claro: no capturado.
- Mecanismo que da 410 px de alto al lienzo en móvil: no localizado.

El servidor de vista previa (`vite preview`) sigue corriendo en el puerto 4173 por si el auditor lo necesita.