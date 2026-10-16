#!/bin/bash
# Pasa probar-maquinas máquina a máquina, con tope de tiempo por máquina, para localizar cuelgues.
cd /c/Users/migue/software-engineer
: > notas/qa-maquinas/arreglos-C/probar-4.log
for f in content/es/maquinas/*.json; do
  id=$(basename "$f" .json)
  out=$(URL_BASE=http://localhost:4180/ timeout 240 node scripts/probar-maquinas.mjs "$id" 2>&1); rc=$?
  if [ $rc -ne 0 ]; then echo "### $id (rc=$rc)" >> notas/qa-maquinas/arreglos-C/probar-4.log; echo "$out" | grep -E "✗|Timeout" | cut -c1-170 >> notas/qa-maquinas/arreglos-C/probar-4.log; fi
done
echo fin >> notas/qa-maquinas/arreglos-C/probar-4.log
