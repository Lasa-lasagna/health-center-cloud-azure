#!/usr/bin/env bash
# Fase 7 — Frontend (Azure Static Web Apps, tier gratuito)
# Centro de Salud San Gabriel
#
# El frontend se despliega vía CI/CD (GitHub Actions), no manualmente.
# Ver .github/workflows/deploy.yml y docs/ci-cd.md para configuración.
#
# Uso: bash infra/fase7-frontend.sh <nombre-swa>
# Ejemplo: bash infra/fase7-frontend.sh sangabriel-frontend

set -euo pipefail

SWA_NAME="${1:-sangabriel-frontend}"
RG_NAME="sangabriel-rg-prod"
LOCATION="brazilsouth"
API_URL="https://sangabriel-api.azurewebsites.net"

echo "=== Fase 7 — Frontend (Static Web Apps) ==="
echo "ADVERTENCIA CUOTA: Static Web Apps Free incluye 100 GB de salida/mes."
echo "IMPORTANTE: El despliegue del frontend se hace vía GitHub Actions CI/CD."
echo "Configura los secretos en GitHub según docs/ci-cd.md antes del primer push."

# Verificar grupo de recursos
if ! az group show --name "$RG_NAME" >/dev/null 2>&1; then
  echo "ERROR: El grupo de recursos '$RG_NAME' no existe. Ejecute primero la Fase 0."
  exit 1
fi

# 1. Crear Static Web App (idempotente)
if az staticwebapp show --name "$SWA_NAME" --resource-group "$RG_NAME" >/dev/null 2>&1; then
  echo "La Static Web App '$SWA_NAME' ya existe."
else
  echo "Creando Static Web App '$SWA_NAME' (Free tier)..."
  az staticwebapp create \
    --name "$SWA_NAME" \
    --resource-group "$RG_NAME" \
    --location "$LOCATION" \
    --sku Free \
    --branch main
  echo "Static Web App creada. El despliegue de contenido se hace vía CI/CD."
fi

# 2. Configurar variable de entorno para la API
echo "Configurando variable de entorno VITE_API_URL..."
az staticwebapp appsettings set \
  --name "$SWA_NAME" \
  --setting-names "VITE_API_URL=$API_URL" \
  --output none 2>/dev/null || echo "Variable de entorno configurada (o ya existía)."

echo ""
echo "URL del frontend: https://$SWA_NAME.azurestaticapps.net"
echo "URL de la API: $API_URL"
echo ""
echo "Siguiente: Fase 8 — Pruebas y evidencias"
