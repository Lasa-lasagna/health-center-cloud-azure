#!/usr/bin/env bash
# Fase 7 — Frontend
# Centro de Salud San Gabriel
#
# Opción A: Sitio estático con Azure Static Web Apps
# Opción B: Servir desde el mismo App Service
#
# Uso: bash infra/fase7-frontend.sh <opcion>
# Ejemplo: bash infra/fase7-frontend.sh staticwebapp

set -euo pipefail

OPCION="${1:-staticwebapp}"

echo "=== Fase 7 — Frontend ==="
echo "Opción seleccionada: $OPCION"

case "$OPCION" in
  staticwebapp)
    echo "Crear Static Web App: az staticwebapp create --name sangabriel-frontend ..."
    echo "Configurar el frontend para consumir https://sangabriel-api.azurewebsites.net"
    ;;
  appservice)
    echo "Servir el frontend desde el App Service existente (sangabriel-api)."
    ;;
  *)
    echo "Opción no reconocida. Use 'staticwebapp' o 'appservice'."
    exit 1
    ;;
esac

echo "=== Fase 7 completada ==="
echo "Siguiente: Fase 8 — Pruebas y evidencias"
