# software-engineer

86 conceptos de ingeniería de software, explicados paso a paso y con máquinas que se tocan. Basado
en el canal BettaTech. Vite + TypeScript estricto, sin framework. Se publica en GitHub Pages.

## Las reglas que no se negocian

1. **El contenido es datos, no código.** Cada concepto es un JSON en `content/<idioma>/conceptos/`
   y su máquina otro en `content/<idioma>/maquinas/`. Añadir un concepto no debe tocar TypeScript.
2. **Ningún texto visible dentro del código.** Sale de `content/<idioma>/ui.json` vía `t()`. Lo
   vigila `check-idiomas.mjs` y bloquea el despliegue. Español e inglés llevan las mismas claves.
3. **Las máquinas se declaran, no se programan.** Una máquina es una mecánica de `src/vis/mecanicas/`
   más sus parámetros en JSON. Los controles (parámetros, pista de pasos, Reproducir/Paso/Reiniciar,
   espacio y flechas) son comunes y viven en `src/vis/controles.ts`: una mecánica no los reinventa.
4. **Sin minutos y casi sin BettaTech en la interfaz.** Sin reel, el vídeo es un único «Ver el vídeo ↗»
   en la cabecera del concepto; **con reel**, la cabecera es del reel y el vídeo de BettaTech va al final
   como sugerencia («Para ir más a fondo»). La URL puede llevar `&t=`; el minuto no se muestra en ninguna
   parte. BettaTech aparece dos veces: al final del concepto (línea «Fuente:» o ese enlace) y en el pie.
5. **Los valores de diseño salen de los tokens.** `design/tokens.json` y `tokens.css`; nada de
   `2.3rem` sueltos. Dos temas (claro y oscuro) y un acento por familia en cada uno.
6. **Las comprobaciones bloquean el despliegue.** Un aviso que no bloquea acaba ignorándose.

## Mapa

| Dónde | Qué |
|---|---|
| `content/<idioma>/conceptos/*.json` | Un concepto por fichero. **Los compone `componer-conceptos.mjs`** desde `fuentes/redaccion/` y `fuentes/catalogo.json`: para cambiar un texto o un símbolo se edita la fuente (y `content/en/` a mano), no el compuesto. |
| `content/<idioma>/maquinas/*.json` | La máquina de cada concepto: mecánica, elementos, pasos. El `tipo` de la máquina alimenta el filtro de la portada. |
| `content/<idioma>/familias.json` | Las 10 familias y sus **dos** acentos (claro y oscuro). |
| `content/<idioma>/rutas.json` | Las rutas de aprendizaje. |
| `content/<idioma>/ui.json` | Todo el texto de interfaz. |
| `fuentes/reels.json` | Reels: `aprobados` (ids de concepto, solo esos se publican) y la carpeta de cada uno en videos-cortos. Añadir uno: meter el id y `npm run importar-reels` (ffmpeg). |
| `content/reels.json` · `public/reels/` | Generados por `importar-reels.mjs`; los vigila `validar-reels.mjs`. Solo en español. |
| `src/reels/` | Reel (fachada y diálogo), carrusel de la portada y página `#/reels`; port de mentalista. |
| `content/indices/*.json` | Índice ligero para la portada y la paleta. Generado por `componer-indices.mjs`. |
| `content/reglas.json` | Qué valida `validar-contenido.mjs`. **Se edita esto, no el guion.** |
| `src/main.ts` | Portada (cáscara + filtros), concepto, rutas y cabecera. |
| `src/app/` | Contenido, rutas en el fragmento (`#/c/<id>`, `#/?f=…&m=…&q=…`), tema, textos, paleta ⌘K. |
| `src/estilos/` | `sitio.css` (base y botones), `app.css` (portada, concepto, paleta), `visualizacion.css` (marco de la máquina). |
| `src/vis/` | Lenguaje gráfico, controles comunes, montaje y mecánicas. |
| `design/tokens.json` · `tokens.css` | Sistema de diseño: escala tipográfica, alturas, radios, proporción del lienzo en móvil (`--vis-proporcion-movil`). |

## Comandos

```bash
npm run dev                   # desarrollo
npm run validar               # componer + máquinas + contenido + enlaces + contraste + idiomas. Es lo que corre CI.
npm run build                 # validar + tsc --noEmit + vite build
npm run capturar              # recorre el sitio en 2 temas × 2 anchos y caza errores mudos
npm run auditar               # presupuestos de rendimiento, sobre el build servido
```

`capturar` y `auditar` necesitan el sitio compilado y servido: `npm run build && npx vite preview --port 4173`.
**`npm run validar` reescribe `content/<idioma>/conceptos` e `indices`**: revisar el diff después.

## Al añadir un concepto

1. Redacción en `fuentes/redaccion/<id>.json` y entrada en `fuentes/catalogo.json`; `npm run componer`.
2. Traducción en `content/en/conceptos/<id>.json` (mismos ids y estructura).
3. Máquina en `content/es/maquinas/<id>.json` y `content/en/maquinas/<id>.json`: la traducción cambia
   textos y nada más (mismos ids, posiciones y pasos). `validar-maquinas.mjs` lo comprueba.
4. `npm run validar`. El símbolo (≤ 5 caracteres, texto, nunca emoji) es la etiqueta de la tarjeta.
5. El texto de cada paso y la alternativa de la máquina («Qué estás viendo») tienen que bastar por sí
   solos para quien no ve el dibujo.

## Al añadir una familia

Dos acentos, uno por tema —el modo oscuro no es invertir—, con al menos 15° de separación de tono
respecto a los demás. `npm run validar:contraste -- --sugerir` da valores que pasan AA sin cambiar el
tono. El contraste también se mide sobre el tinte del símbolo y el chip activo de cada familia.
