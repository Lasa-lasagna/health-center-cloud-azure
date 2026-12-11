# CI/CD — Centro de Salud San Gabriel

Pipeline automático con GitHub Actions que despliega:

| Job | Qué hace | Destino |
|-----|----------|---------|
| `build-backend` | Construye imagen Docker y la sube al ACR | `sangabrielacr.azurecr.io` |
| `deploy-backend` | Despliega el contenedor en App Service | `sangabriel-api.azurewebsites.net` |
| `deploy-frontend` | Despliega el frontend en Static Web Apps | `sangabriel-frontend.azurestaticapps.net` |

---

## 1. Prerrequisitos en Azure

Antes de configurar GitHub, necesitas un **Service Principal** de Azure con permisos sobre el grupo de recursos:

```bash
# 1. Crear service principal con rol Contributor sobre el RG
az ad sp create-for-rbac --name "sangabriel-ci-cd" \
  --role Contributor \
  --scopes /subscriptions/<SUBSCRIPTION_ID>/resourceGroups/sangabriel-rg-prod \
  --sdk-auth
```

El comando anterior devuelve un JSON como este:

```json
{
  "clientId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "clientSecret": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "subscriptionId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "tenantId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  ...
}
```

**Copia todo ese JSON** — lo necesitas para el secreto `AZURE_CREDENTIALS`.

---

## 2. Secretos en GitHub

Ve a tu repositorio en GitHub → **Settings** → **Secrets and variables** → **Actions** y crea los siguientes secretos:

| Secreto | Valor | Cómo obtenerlo |
|---------|-------|----------------|
| `AZURE_CREDENTIALS` | JSON completo del service principal | `az ad sp create-for-rbac --sdk-auth` |
| `REGISTRY_LOGIN_SERVER` | `sangabrielacr.azurecr.io` | Login server de tu ACR |
| `REGISTRY_USERNAME` | Nombre de usuario del ACR | `az acr credential show --name sangabrielacr --query username -o tsv` |
| `REGISTRY_PASSWORD` | Contraseña del ACR | `az acr credential show --name sangabrielacr --query "passwords[0].value" -o tsv` |
| `AZURE_SWA_TOKEN` | Token de despliegue de Static Web Apps | Azure Portal → SWA → Manage deployment token |

> **Nota:** `GITHUB_TOKEN` se provee automáticamente por GitHub Actions, no necesitas crearlo.

---

## 3. Habilitar GitHub Actions

1. En GitHub, ve a tu repositorio → **Actions**
2. Si aparece un mensaje solicitando permisos, haz clic en **"I understand my workflows, go ahead and enable them"**
3. Haz un `git push` a `main` y el pipeline se ejecutará automáticamente

---

## 4. Estructura del workflow

Archivo: `.github/workflows/deploy.yml`

```text
push a main
    │
    ├─► build-backend        (Docker build + push a ACR)
    │       │
    │       └─► deploy-backend   (App Service contenedor)
    │
    └─► deploy-frontend      (Static Web Apps)
```

---

## 5. Verificación

Después de que el workflow termine:

- **Backend:** `https://sangabriel-api.azurewebsites.net/api/pacientes`
- **Frontend:** `https://sangabriel-frontend.azurestaticapps.net`

Puedes ver los logs en GitHub → **Actions** → selecciona el run correspondiente.

---

## 6. Solución de problemas comunes

| Problema | Solución |
|----------|----------|
| `401 Unauthorized` al hacer push a ACR | Verifica `REGISTRY_USERNAME` y `REGISTRY_PASSWORD` en los secretos |
| `403 Forbidden` en Azure | Verifica que `AZURE_CREDENTIALS` tenga rol Contributor sobre el RG |
| SWA no despliega | Verifica `AZURE_SWA_TOKEN` en Azure Portal → SWA → Manage deployment token |
| App Service no arranca | Revisa logs: `az webapp log tail -g sangabriel-rg-prod -n sangabriel-api` |

---

## 7. Comandos útiles para administrar

```bash
# Ver logs del contenedor en App Service
az webapp log tail -g sangabriel-rg-prod -n sangabriel-api

# Reiniciar el App Service
az webapp restart -g sangabriel-rg-prod -n sangabriel-api

# Ver configuración del contenedor
az webapp config container show -g sangabriel-rg-prod -n sangabriel-api

# Listar imágenes en el ACR
az acr repository list --name sangabrielacr --output table
```
