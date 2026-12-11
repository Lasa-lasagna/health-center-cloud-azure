#!/usr/bin/env bash
# Fase 3 — Backend (Azure App Service Linux)
# Centro de Salud San Gabriel
#
# Requisito previo: ejecutar azure-quotas para verificar capacidad antes de crear el plan.
# Uso: bash infra/fase3-appservice.sh <connection-string-sql>
# Ejemplo: bash infra/fase3-appservice.sh "Server=tcp:sangabriel-sql-srv.database.windows.net,1433;Initial Catalog=sangabriel-db;User Id=admin;Password=..."

set -euo pipefail

CONNECTION_STRING="${1:-}"

if [ -z "$CONNECTION_STRING" ]; then
  echo "ERROR: Debe proporcionar la cadena de conexión de SQL Azure."
  echo "Uso: bash infra/fase3-appservice.sh '<cadena-de-conexion>'"
  exit 1
fi

RG_NAME="sangabriel-rg-prod"
APP_NAME="sangabriel-api"
APP_SERVICE_PLAN="sangabriel-plan"
LOCATION="brazilsouth"
RUNTIME="NODE:18"

echo "=== Fase 3 — Backend Azure App Service (tier gratuito F1) ==="

echo "ADVERTENCIA CUOTA: El plan F1 gratuito incluye 60 min de CPU/día. No crear múltiples planes."

# Verificar grupo de recursos
if ! az group show --name "$RG_NAME" >/dev/null 2>&1; then
  echo "ERROR: El grupo de recursos '$RG_NAME' no existe. Ejecute primero la Fase 0."
  exit 1
fi

# 1. Crear App Service Plan (idempotente, F1 Free tier)
if az appservice plan show --name "$APP_SERVICE_PLAN" --resource-group "$RG_NAME" >/dev/null 2>&1; then
  echo "El plan '$APP_SERVICE_PLAN' ya existe. No se crea uno nuevo (ahorra cuota)."
else
  echo "Creando App Service Plan '$APP_SERVICE_PLAN' (F1 Free, Linux)..."
  az appservice plan create --name "$APP_SERVICE_PLAN" --resource-group "$RG_NAME" \
    --location "$LOCATION" --sku F1 --is-linux
  echo "App Service Plan creado (tier gratuito F1)."
fi

# 2. Crear Web App (idempotente)
if az webapp show --name "$APP_NAME" --resource-group "$RG_NAME" >/dev/null 2>&1; then
  echo "La web app '$APP_NAME' ya existe."
else
  echo "Creando web app '$APP_NAME' (runtime $RUNTIME)..."
  az webapp create --resource-group "$RG_NAME" --plan "$APP_SERVICE_PLAN" \
    --name "$APP_NAME" --runtime "$RUNTIME"
  echo "Web app creada."
fi

# 3. Configurar connection string (tipo SQLAzure)
echo "Configurando cadena de conexión DefaultConnection..."
az webapp config connection-string set --resource-group "$RG_NAME" \
  --name "$APP_NAME" --settings DefaultConnection="$CONNECTION_STRING" \
  --connection-string-type SQLAzure --output none

echo "=== Fase 3 completada ==="
echo "Siguiente: Fase 4 — Identidad y seguridad (Managed Identity + RBAC)"
echo ""
echo "Despliegue del código: usar 'az webapp deploy' o GitHub Actions."
echo "URL de la API: https://$APP_NAME.azurewebsites.net"
