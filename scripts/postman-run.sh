#!/usr/bin/env bash
# Ejecuta la colección Postman con Newman contra una app ya levantada (ver postman/README.md).
# Uso: scripts/postman-run.sh [ambiente] [opciones extra de newman, p. ej. --folder "09 - ..."]
# Sale con código distinto de 0 si falla cualquier aserción. Deja un reporte JUnit en postman/reports/.
set -euo pipefail
cd "$(dirname "$0")/.."

ENVIRONMENT="${1:-postman/RedSalud-Andina.local.postman_environment.json}"
shift || true

if [[ ! -f "$ENVIRONMENT" ]]; then
  echo "No existe $ENVIRONMENT. Genéralo con: node scripts/postman-jwt.mjs --serve" >&2
  exit 1
fi

mkdir -p postman/reports
# --working-dir postman resuelve el archivo de prueba de la carpeta 06 (fixtures/adjunto-prueba.txt).
npx --yes newman@6 run postman/RedSalud-Andina.postman_collection.json \
  --environment "$ENVIRONMENT" \
  --working-dir postman \
  --reporters cli,junit \
  --reporter-junit-export postman/reports/newman-junit.xml \
  --reporter-cli-no-success-assertions \
  "$@"
