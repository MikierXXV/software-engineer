# Formato de ficha borrador (una por vídeo)

Lee `fuentes/transcripciones/<id>.txt` (un vídeo cada vez) y su `fuentes/metadatos/<id>.json`, que trae los capítulos. Escribe `fuentes/fichas-borrador/<id>.json`:

```json
{
  "video": {
    "id": "<id>",
    "titulo": "<título exacto del vídeo>",
    "url": "https://www.youtube.com/watch?v=<id>",
    "canal": "BettaTech"
  },
  "familia": "<slug de la familia del mapa: ia-agentes | fundamentos-cs | diseno-software | arquitectura | backend | frontend | bases-de-datos | cloud-devops | herramientas | proceso>",
  "conceptos": [
    {
      "id": "<slug-en-minusculas-con-guiones, p. ej. patron-observer>",
      "titulo": "<nombre del concepto>",
      "resumen": "<1–2 frases: qué es y para qué sirve>",
      "desarrollo": "<2–4 párrafos explicándolo con TUS palabras, con un ejemplo propio si ayuda>",
      "puntos_clave": ["<3–6 ideas cortas>"],
      "cita_video": {
        "inicio": "<mm:ss o h:mm:ss donde empieza a explicarlo>",
        "url": "https://www.youtube.com/watch?v=<id>&t=<segundos>s",
        "que_cuenta": "<1 frase: qué aporta el vídeo en ese tramo>"
      },
      "visualizacion": {
        "tecnica": "svg | canvas | 3d",
        "idea": "<qué se vería: diagrama, animación, simulación>",
        "interaccion": "<qué toca el usuario y qué cambia al hacerlo>",
        "por_que_3d": "<solo si tecnica es 3d: por qué no se entiende en 2D>"
      },
      "relacionados": ["<slugs de otros conceptos que menciona>"],
      "avisos_rigor": ["<afirmaciones dudosas, opiniones del autor presentadas como hechos o datos que pueden estar desactualizados; vacío si no hay>"]
    }
  ]
}
```

## Reglas
- **Nada de copiar.** Ninguna frase de la transcripción va literal en resumen, desarrollo ni puntos clave. Explica el concepto como lo haría un buen profesor, no resumas el vídeo ("en el vídeo dice…" no vale).
- **Solo conceptos técnicos que se puedan enseñar.** Fuera las anécdotas, los patrocinios, las autopromociones y la opinión de carrera.
- **De 1 a 6 conceptos por vídeo.** Un vídeo de un solo patrón da un concepto. Un panorama ("todo lo que necesitas saber…") o un curso largo da varios, cada uno con su propio minuto.
- **El minuto, de las marcas [mm:ss] de la transcripción** o de los capítulos, nunca inventado. `t` va en segundos: 3:25 → `t=205s`.
- Si el vídeo corrige o matiza algo que suele explicarse mal, recógelo en el desarrollo.
- `video.titulo` es el `title` exacto de `metadatos/<id>.json`.
- El JSON tiene que ser válido (UTF-8; sin comentarios ni comas finales).
- **Cada ficha se escribe a mano tras leer su transcripción.** Prohibido generar fichas con un script o una plantilla, rellenar con textos genéricos o reescribir de golpe fichas ya hechas. Una ficha de relleno es peor que no tener ficha.
- **Tras escribir cada ficha**, valídala desde `fuentes/`: `node --experimental-strip-types scripts/validar-fichas.ts <id>`. Comprueba que el JSON es válido y el título coincide, y que no hay relleno, desarrollos de menos de 500 caracteres, minutos fuera del vídeo, `&t=` incorrectos ni fragmentos de 8 palabras copiados de la transcripción. Si falla, corrige esa ficha (reescribiendo con tus palabras, no cambiando palabras sueltas) antes de pasar a la siguiente.
