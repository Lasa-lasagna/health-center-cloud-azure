# Centro de Salud San Gabriel — API Backend

API REST para registro de pacientes, gestión de citas y atenciones, desplegada en Azure App Service.

## Arquitectura

| Componente | Servicio Azure |
|---|---|
| API | App Service (Linux, Node.js) |
| Base de datos | Azure SQL Database |
| Archivos (historias clínicas) | Blob Storage |
| Autenticación | Microsoft Entra ID + Managed Identity |
| Monitoreo | Azure Monitor + Application Insights |
| Escalabilidad | Autoscale (1–3 instancias) |
| Respaldo | SQL PITR + Blob soft delete |

## Estructura

```
src/          Código fuente de la API (Express)
infra/        Scripts de Azure CLI por fase (0–10)
docs/         Informe técnico y diagrama de arquitectura
evidencias/   Evidencias del examen (capturas, logs)
```

## Ejecución local

```bash
cd src
npm install
npm start
```

La API estará en `http://localhost:3000`.

## Despliegue en Azure

Ver `infra/` para los scripts de cada fase. Antes de ejecutar cualquiera, revisar `plan-azure-agente-sangabriel.md` y confirmar región, suscripción y presupuesto.

## Endpoints

- `GET /api/pacientes` — listar pacientes
- `POST /api/pacientes` — registrar paciente
- `GET /api/citas` — listar citas
- `POST /api/citas` — agendar cita
- `GET /api/atenciones` — listar atenciones
- `POST /api/atenciones` — registrar atención
