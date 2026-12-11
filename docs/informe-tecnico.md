# Informe Técnico — Centro de Salud San Gabriel

## 1. Análisis del problema

El caso Centro de Salud San Gabriel plantea cinco problemas principales:

| Problema | Solución con Azure |
|---|---|
| Registrar/consultar pacientes, citas, atenciones | Azure App Service (API REST) |
| Base de datos relacional para datos clínicos | Azure SQL Database |
| Almacenamiento de archivos (historias clínicas) | Azure Blob Storage |
| Seguridad y control de acceso (médicos/personal) | Microsoft Entra ID + Managed Identity + RBAC |
| Disponibilidad, escalabilidad y respaldo | Autoscale + health checks + SQL PITR + Blob soft delete |
| Control de costos | Azure Cost Management + Budgets |

## 2. Dominio conceptual de Cloud Computing

Se eligió **PaaS** (App Service, Azure SQL Database) en lugar de IaaS (VMs) porque:

- **App Service**: El proveedor gestiona el sistema operativo, parches, escalado y alta disponibilidad. El equipo se enfoca en el código de la API, no en mantener servidores.
- **Azure SQL Database**: Base de datos gestionada con backups automáticos, PITR y escalado sin gestionar instancias de SQL Server.
- **Blob Storage**: Almacenamiento de objetos sin gestionar servidores de archivos.

Alternativa rechazada: IaaS con VMs requeriría gestionar parcheo, escalado manual, backups propios y alta disponibilidad manual, lo cual aumenta la carga operativa y el riesgo.

## 3. Diseño de arquitectura

El diagrama de arquitectura se genera con la skill `azure-resource-visualizer` y se guarda en `docs/diagrama-arquitectura.md`.

Componentes principales:
- **App Service (Linux)**: API REST para pacientes, citas y atenciones.
- **Azure SQL Database**: Datos relacionales de pacientes, citas, atenciones.
- **Blob Storage**: Historias clínicas y archivos adjuntos.
- **Entra ID + Managed Identity**: Autenticación de usuarios y acceso sin secretos al storage.
- **Azure Monitor + Autoscale**: Monitoreo y escalado automático (1-3 instancias).
- **SQL PITR + Blob soft delete**: Respaldo y recuperación.

## 4. Implementación y configuraciones

- Código: `src/` (API Node.js + Express)
- Scripts Azure CLI: `infra/fase0-preparacion.sh` a `infra/fase10-limpieza.sh`
- Despliegue: `az webapp deploy` o GitHub Actions
- Variables de entorno: cadena de conexión en App Service (no en código)

## 5. Pruebas y demostración funcional

- Script: `infra/fase8-pruebas.sh`
- Evidencias: carpeta `evidencias/` con logs y capturas
- Video: demostración del sistema funcionando

## 6. Disponibilidad, escalabilidad y recuperación

- Autoscale: 1-3 instancias del App Service Plan
- Health checks: endpoint de la API
- SQL PITR: restauración punto-en-tiempo
- Blob soft delete: 7 días de retención

## 7. Seguridad, redes y gestión de datos

- Managed Identity: acceso al storage sin secretos en código
- RBAC: rol Storage Blob Data Contributor
- Firewall SQL: acceso desde servicios de Azure
- Entra ID: autenticación de usuarios finales (médicos/personal)

## 8. Costos y optimización

- Azure Cost Management + Budgets
- Tags en todos los recursos: `proyecto=sangabriel`, `entorno=prod`
- Calculadora de precios de Azure para estimación previa

## 9. Pensamiento crítico

Cada elección de servicio y tier se justifica por el equilibrio entre costo, operación y requisitos del caso de salud (datos sensibles, disponibilidad, respaldo).

## 10. Evidencias y documentación

- Carpeta `evidencias/`: logs de pruebas, capturas del portal
- Informe técnico: este documento
- Diagrama: `docs/diagrama-arquitectura.md`
