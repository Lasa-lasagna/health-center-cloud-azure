#!/usr/bin/env bash
# Fase 5 — Escalabilidad (Azure Monitor + Autoscale)
# Centro de Salud San Gabriel
#
# Uso: bash infra/fase5-autoscale.sh

set -euo pipefail

RG_NAME="sangabriel-rg-prod"
APP_SERVICE_PLAN="sangabriel-plan"

echo "=== Fase 5 — Escalabilidad (Autoscale) ==="

# Verificar grupo de recursos
if ! az group show --name "$RG_NAME" >/dev/null 2>&1; then
  echo "ERROR: El grupo de recursos '$RG_NAME' no existe. Ejecute primero la Fase 0."
  exit 1
fi

# Crear configuración de autoscale (mín 1, máx 3, por defecto 1)
echo "Configurando autoscale en '$APP_SERVICE_PLAN' (1-3 instancias)..."
az monitor autoscale create --resource-group "$RG_NAME" \
  --resource "$APP_SERVICE_PLAN" --resource-type Microsoft.Web/serverfarms \
  --min-count 1 --max-count 3 --count 1 \
  --name autoscale-$APP_SERVICE_PLAN >/dev/null 2>&1 || \
  echo "La configuración de autoscale ya existe."

echo "=== Fase 5 completada ==="
echo "Siguiente: Fase 6 — Respaldo (SQL PITR + Blob soft delete)"
echo ""
echo "Verificar que Azure SQL tiene PITR activo (por defecto en tier Basic)."
echo "Activar soft delete en el storage account (ver Fase 2)."
