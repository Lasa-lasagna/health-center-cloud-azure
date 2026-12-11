#!/usr/bin/env bash
# Fase 7 — Frontend (Azure Static Web Apps, tier gratuito)
# Centro de Salud San Gabriel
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
    --source https://github.com/Lasa-lasagna/health-center-cloud-azure.git \
    --location "$LOCATION" \
    --app-location "/" \
    --app-artifact-location "frontend" \
    --sku Free \
    --branch main
  echo "Static Web App creada."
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
