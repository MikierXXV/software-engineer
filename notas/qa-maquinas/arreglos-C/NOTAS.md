# Arreglos-C · t-ebdf14

**Causa de «la regresión»:** no lo era. Ni diagrama.ts, ni lenguaje.ts, ni tokens, ni las fichas cambiaron hoy; el 18-problemas del log de la QA era una pasada parcial. La pasada completa daba 104 problemas en ~40 máquinas de mecánica diagrama, todos a 360 (cuadrado 300×300 con demasiadas cajas/rótulos). Ver `probar-antes.log`. Los arreglos I2/M2/M9 no se tocaron.

**Cambios**
- `diagrama.ts` (solo pantalla estrecha): rótulo de flecha/mensaje busca hueco lateral si no lo hay encima; cuentan para separar las cajas ocultas que un paso muestra y los textos; el subrótulo de fichas/círculos ocupa sitio; entre cajas unidas por flecha con rótulo se exige 24 px; si aun así no caben, el lienzo crece en alto (hasta 1,9×ancho) y luego se baja la holgura de las cajas; tablas con holgura 8 si no caben.
- `visualizacion.css`: botones de acciones en rejilla pueden partirse en dos líneas (antes `…`).
- `espacio-vectorial.ts` (3D): encuadre al grupo seleccionado (gira alrededor de su centro, cámara se acerca), resaltados y aros más pequeños, números 1–5 a juego con la lista, rótulos de tema con tamaño en píxeles constante.
- `scripts/probar-maquinas.mjs`: `ESPERA_PASO` (ms) opcional.

`por-id.sh` pasa probar-maquinas máquina a máquina (86 en verde, `probar-4.log` vacío). build y auditar en verde.
