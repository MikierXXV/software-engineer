# Referencias de diseño: webs educativas interactivas

Tarea t-0f1f96 · Dedalo-2 (UI/UX) · encargo e-7bea7a.

**Método y límite.** Esto sale de lo que conozco de estas webs, **no de una visita en esta sesión**: no he
medido sus CSS ni las he capturado ahora. Las cifras que doy (anchos de columna, tamaños) son órdenes de
magnitud de lo que se percibe en ellas, no mediciones; los enlaces son a las páginas reales para que
cualquiera las abra y lo contraste. Lo que adoptamos son *principios*, no copias.

Problema de partida (de `notas/diagnostico.md`): titulares de 64 px, buscador de 56 px, 19 pills que en
móvil suman 556 px y empujan la primera baldosa a y = 1115; dos botones «Ver desde 00:31»; BettaTech
repetido en entradilla, sección de vídeo y pie.

---

## 1. Josh Comeau — https://www.joshwcomeau.com/css/ (y su blog)

- **Qué hace bien.** Una sola columna de lectura de unos 650–700 px (≈ 65–70 caracteres), cuerpo de ~18–20 px
  con interlineado generoso (~1,7), titulares que crecen poco respecto al cuerpo. Los demos interactivos
  rompen la columna *hacia fuera* (más anchos que el texto), así que se distinguen del párrafo sin cajas pesadas.
- **Adoptar.** Escala tipográfica contenida (titular de concepto ≈ 40–44 px en escritorio, no 64) y medida de
  texto ya existente `--medida-texto: 68ch`. Máquina más ancha que el texto, centrada.
- **Controles.** Botones con relieve sutil (sombra de 2 capas + desplazamiento al pulsar), pensados para
  ser *apetecibles*; el estado «pulsado» se nota con el cuerpo. Adoptar: botón primario «Reproducir» con
  relieve y pulsación física; secundarios en contorno.
- **Crédito discreto.** Pie con una línea y enlaces; nada de bandas de «cómo lo hice». Adoptar el pie corto.

## 2. Bartosz Ciechanowski — https://ciechanow.ski/ (p. ej. https://ciechanow.ski/lights-and-shadows/)

- **Qué hace bien.** Texto y figura alternan: un párrafo, una figura que se *manipula con el ratón/dedo*
  y donde el texto de al lado habla de lo que ves. Sin barra de reproducción: el control son sliders de un
  parámetro cada uno, rotulados con lo que mueven.
- **Adoptar.** Cada parámetro de una máquina (p. ej. «Principio» en SOLID, «pull / push» en Observer) es un
  control *con rótulo propio y valor visible*, no una fila de pills sin título. Máquina inmediatamente
  después de la entradilla, antes de la explicación larga.
- **Evitar.** Su página es un único scroll larguísimo sin índice; con 86 conceptos necesitamos catálogo y
  navegación (ver 4 y 6).

## 3. Refactoring Guru — https://refactoring.guru/design-patterns

- **Es la referencia directa**: mismos patrones (Observer, Strategy, Decorator…).
- **Catálogo.** Los patrones aparecen agrupados en **3 familias con una descripción corta y una
  tarjeta por patrón (icono + nombre + una línea)**. No hay chips: la familia *es* la sección.
- **Página de concepto.** Orden fijo y predecible: *Intención → Problema → Solución → Estructura → Pseudocódigo
  → Aplicabilidad → Pros y contras → Relaciones*, con índice lateral que sigue al scroll. Adoptar: **mismo
  esqueleto en las 86 páginas** y un índice «En esta página» fijo (escritorio) / colapsado (móvil).
- **Evitar.** Su rejilla de fichas no es filtrable; para 86 conceptos sí hace falta.

## 4. roadmap.sh — https://roadmap.sh/

- **Catálogo y filtrado.** Home con tarjetas-categoría grandes y un **buscador compacto (≈ 40 px)**; los
  roadmaps se eligen de una lista, no de 20 chips. Dentro de cada roadmap, el progreso por nodo
  («hecho / en curso / saltar») es un estado de una pulsación.
- **Adoptar.** (a) Buscador compacto y la lista debajo. (b) **Estado de aprendizaje por concepto**
  («visto»), local, en la línea de la regla de favoritos del navegador — *propuesta opcional*, no entra en
  el rediseño base.
- **Evitar.** Sus diagramas son muy densos; los nuestros son una máquina por concepto.

## 5. VisuAlgo — https://visualgo.net/

- **Controles paso a paso.** Barra inferior fija con: ⏮ reiniciar · ◀ paso atrás · ▶ reproducir/pausa ·
  ▶| paso adelante · **deslizador de velocidad** y, sobre ella, **la frase del paso actual** (equivale a
  nuestro «Paso 3 de 6» + texto). Es el patrón más claro del género.
- **Adoptar.** Agrupar los controles en una sola «barra de transporte» pegada a la máquina (no tres botones
  sueltos): icono + etiqueta, orden reiniciar · atrás · reproducir · paso, **pista de progreso con
  marcas por paso** (clicable) y texto del paso a su lado. Atajos: espacio = reproducir/pausa, ← → = paso.
- **Evitar.** Su estética (panel gris, muchos controles) es de 2011; nos sirve la estructura, no el aspecto.

## 6. Brilliant — https://brilliant.org/ (cursos y «Daily problems»)

- **Qué hace bien.** Pantalla = una idea, un control. Botón de continuar ancho y siempre en el mismo sitio,
  barra de progreso fina arriba, color y tono amables (esquinas redondeadas 12–16 px, contraste alto).
- **Adoptar.** Una **barra de progreso por pasos** dentro de la máquina y un botón primario grande
  (≥ 44 px de alto, táctil) con el verbo del siguiente paso. Esquinas de 12–16 px: ya coinciden con
  `--radio-medio/grande`.
- **Evitar.** Su gamificación (rachas, XP): fuera de alcance y contraria a «sin cuentas».

## 7. The Pudding — https://pudding.cool/

- **Qué hace bien.** Titular grande pero con peso editorial moderado, **bajada de una frase**, y un sistema
  de color pequeño aplicado con coherencia. Crédito y fuentes en una línea pequeña **al final**, con
  enlaces; cada ensayo tiene un bloque «Methods/Sources» muy discreto.
- **Adoptar.** El patrón de crédito: *una línea pequeña* («Fuente: …») al final de la página + el pie. Es
  exactamente lo que pide el encargo para BettaTech.

## 8. Observable / «explorable explanations» — https://observablehq.com/@observablehq/plot · https://explorabl.es/

- **Qué hace bien.** El parámetro y su efecto viven juntos: el slider está *encima* de la figura y el valor
  se ve en la figura. Etiquetas de una sola palabra.
- **Adoptar.** Parámetros encima de la máquina, rótulo + valor, y que cambiar uno **reinicia el ciclo en
  el paso 1** (hoy hay que adivinarlo).

## 9. Stripe Docs / Linear — https://docs.stripe.com/ · https://linear.app/ (filtros)

- **Filtrado.** Linear resuelve «muchos filtros» con **un único botón «Filtrar» que abre un menú con
  buscador** y deja *chips de filtros activos* quitables. Es el patrón estándar cuando hay más de ~6 opciones.
- **Adoptar.** Para móvil: botón **«Filtros (n)»** que abre una hoja inferior (bottom sheet); los filtros
  activos quedan como chips quitables en una línea. En escritorio: una franja de familias desplazable y
  los tipos como menú.

---

## Conclusiones accionables

### A. Escala tipográfica (proporciones)
Razón ~1,25 (tercera mayor) con base 16–17 px; titulares con interlineado ≤ 1,15 y peso 500–600.

| Token | Hoy (1440) | Propuesto 1440 | Propuesto 390 | Uso |
|---|---|---|---|---|
| hero portada | 64 | **44** | 30 | «¿Qué quieres ver funcionar?» |
| titular concepto | 64 | **40** | 28 | `h1` de concepto |
| título de familia | 40 | **24** | 20 | `h2` de bloque |
| buscador | 24 (56 alto) | **16 (44 alto)** | 16 (44) | 16 px mínimo en móvil: evita el zoom de iOS |
| pill / chip | 15 (44 alto) | **14 (32 alto)** | 14 (36 alto táctil) | filtros |
| nombre en baldosa | 18 | **16** | 15 | |
| micro | 13 | 12–13 | 13 | etiquetas |

Los valores de pills/buscador son la corrección directa del «demasiado grandes». El alto táctil mínimo en
móvil se mantiene en 40–44 px por el área de toque, aunque el chip se vea más bajo (relleno invisible).

### B. Filtrado del catálogo (86 conceptos, 10 familias, 7 tipos)
1. **Una sola barra**: buscador compacto + botón «Filtros».
2. **Familias como franja horizontal** desplazable con un punto de color por familia y contador
   («Diseño de software · 13»); con scroll-snap y fundido en los bordes. Una sola línea (≈ 40 px) en lugar de 356 px.
3. **Tipo de máquina** dentro de «Filtros» (menú/hoja), no como segunda fila de pills.
4. **Filtros activos** como chips quitables + «Limpiar»; el recuento («13 conceptos») es un `aria-live`.
5. Mantener la URL en el fragmento y **conservar el scroll** al filtrar.
6. Escritorio: rejilla de **tarjetas de ≈ 240 px, 4–5 columnas**, con borde izquierdo/superior del color de
   familia; **móvil: lista compacta** de una columna con filas de ≈ 56 px (símbolo + nombre + chevron), no
   tarjetas de 338 px — con 86 elementos cambia 18 900 px de página por unos 6 000.

### C. Página de concepto
Esqueleto fijo (Refactoring Guru): cabecera con símbolo, familia y tipo → **máquina** → «Qué estás viendo»
→ explicación → puntos clave → matices → relacionados → «Fuente». Índice «En esta página» a la derecha en
escritorio; en móvil, sin índice. Anterior/Siguiente de la ruta al final.

### D. Controles paso a paso
Barra de transporte única (VisuAlgo + Brilliant): `⟲ Reiniciar · ◀ · ▶ Reproducir · Paso ▶`, pista de
progreso con marcas por paso, texto del paso junto a ella, parámetros *encima* con rótulo (Ciechanowski /
Observable). Botón primario relleno, secundarios fantasma; foco visible; atajos espacio y flechas.

### E. Crédito discreto
Quitar «canal BettaTech» de la entradilla. Un único enlace **«Ver el vídeo ↗»** en la cabecera del concepto,
sin minuto (la URL conserva `&t=`). Al final de la página, una línea pequeña «Fuente: BettaTech, “título”»
(The Pudding) y el pie con una línea de crédito. Sin segundo botón.

### F. Qué NO adoptamos
Gamificación (Brilliant), scroll infinito de un único documento (Ciechanowski), vídeo incrustado
(fuera de alcance; se ofrece como opción aparte en la propuesta).

---

*Verificación pendiente (no hecha aquí):* medir en vivo los CSS de estas webs. Si el humano quiere
contrastar alguna, los enlaces de arriba llevan a la página exacta.
