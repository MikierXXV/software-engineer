#!/bin/sh
# Reconstruye el sitio de prueba de M4 (puerto 5194, preview) sin depender de lo que editen los demás.
SP="C:/Users/migue/AppData/Local/Temp/claude/C--Users-migue-software-engineer/30ecc31d-23dd-4a89-968b-09500ea2e59b/scratchpad"
npx vite build --outDir "$SP/dist4" --emptyOutDir 2>&1 | tail -2
