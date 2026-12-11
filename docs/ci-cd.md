# CI/CD — Centro de Salud San Gabriel

Pipeline automático con GitHub Actions que construye una **imagen Docker única** conteniendo tanto el backend (Node.js/Express) como el frontend estático (HTML/CSS/JS), y la despliega en **Azure App Service** (contenedor Linux).

| Job | Qué hace | Destino |
|-----|----------|---------|
| `build-backend` | Construye imagen Docker (backend + frontend estático) y la sube al ACR | `sangabrielacr.azurecr.io` |
| `deploy` | Despliega el contenedor en App Service | `sangabriel-api.azurewebsites.net` |

El frontend se sirve desde el mismo dominio que la API (`https://sangabriel-api.azurewebsites.net`), por lo que no se necesita Static Web Apps ni CORS complejo.

---

## 1. Prerrequisitos en Azure

Antes de configurar GitHub, necesitas un **Service Principal** de Azure con permisos sobre el grupo de recursos:

```bash
# Crear service principal con rol Contributor sobre el RG
az ad sp create-for-rbac --name "sangabriel-ci-cd" \
  --role Contributor \
  --scopes /subscriptions/<SUBSCRIPTION_ID>/resourceGroups/sangabriel-rg-prod \
  --sdk-auth
```

El comando devuelve un JSON. **Copia todo ese JSON** — lo necesitas para el secreto `AZURE_CREDENTIALS`.

---

## 2. Secretos en GitHub

Ve a tu repositorio en GitHub → **Settings** → **Secrets and variables** → **Actions** y crea los siguientes secretos:

| Secreto | Valor | Cómo obtenerlo |
|---------|-------|----------------|
| `AZURE_CREDENTIALS` | JSON completo del service principal | `az ad sp create-for-rbac --sdk-auth` |
| `REGISTRY_LOGIN_SERVER` | `sangabrielacr.azurecr.io` | Login server de tu ACR |
| `REGISTRY_USERNAME` | Usuario del ACR | `az acr credential show --name sangabrielacr --query username -o tsv` |
| `REGISTRY_PASSWORD` | Contraseña del ACR | `az acr credential show --name sangabrielacr --query "passwords[0].value" -o tsv` |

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
    ├─► build-backend   (Docker build: backend + frontend estático, push a ACR)
    │       │
    │       └─► deploy      (App Service contenedor Linux)
```

---

## 5. Verificación

Después de que el workflow termine:

- **Frontend + Backend:** `https://sangabriel-api.azurewebsites.net`
- **API:** `https://sangabriel-api.azurewebsites.net/api/pacientes`

Puedes ver los logs en GitHub → **Actions** → selecciona el run correspondiente.

---

## 6. Comandos útiles para administrar

```bash
# Ver logs del contenedor en App Service
az webapp log tail -g sangabriel-rg-prod -n sangabriel-api

# Reiniciar el App Service
az webapp restart -g sangabriel-rg-prod -n sangabriel-api

# Ver configuración del contenedor
az webapp config container show -g sangabriel-rg-prod -n sangabriel-api

# Listar imágenes en el ACR
az acr repository list --name sangabrielacr --output table

# Ver variables de entorno del App Service
az webapp config appsettings list -g sangabriel-rg-prod -n sangabriel-api
```
