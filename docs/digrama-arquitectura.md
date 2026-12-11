# Diagrama de Arquitectura — Centro de Salud San Gabriel

**Grupo de recursos:** `sangabriel-rg-prod` (a crear en Fase 0)  
**Región:** brazilsouth (a confirmar)  
**Estado:** Diseño (se actualiza con recursos reales tras Fases 0-6)

## Resumen

Arquitectura PaaS para el Centro de Salud San Gabriel: API REST en App Service, base de datos relacional en Azure SQL, almacenamiento de historias clínicas en Blob Storage, autenticación con Entra ID y Managed Identity, monitoreo con Azure Monitor y autoscale, respaldo con SQL PITR y Blob soft delete.

## Inventario de recursos (planeado)

| Recurso | Tipo | SKU/Tier | Propósito |
|---|---|---|---|
| sangabriel-rg-prod | Resource Group | — | Agrupamiento lógico |
| sangabriel-sql-srv | Microsoft.Sql/servers | — | Servidor de base de datos |
| sangabriel-db | Microsoft.Sql/databases | Basic | Datos pacientes/citas/atenciones |
| sangabrielstorage | Microsoft.Storage/storageAccounts | Standard_LRS | Historias clínicas |
| historias-clinicas | Blob container | — | Archivos adjuntos |
| sangabriel-plan | Microsoft.Web/serverfarms | P0v3 Linux | Plan de App Service |
| sangabriel-api | Microsoft.Web/sites | NODE:18 | API REST |

## Diagrama de arquitectura (Mermaid)

```mermaid
graph TB
    subgraph USUARIOS["Usuarios (médicos, personal)"]
        USU[Usuario final / navegador]
    end

    subgraph FRONTEND["Frontend (opcional)"]
        WEB[Página web / Static Web App]
    end

    subgraph RG["sangabriel-rg-prod (brazilsouth)"]
        subgraph COMPUTE["Compute"]
            APP[sangabriel-api<br/>App Service Linux<br/>NODE:18<br/>P0v3]
            AUTOSCALE[Autoscale<br/>1-3 instancias<br/>Azure Monitor]
        end

        subgraph DATA["Datos"]
            SQL[sangabriel-db<br/>Azure SQL Database<br/>Basic<br/>PITR activado]
            SQLSRV[sangabriel-sql-srv<br/>SQL Server<br/>Firewall: 0.0.0.0-0.0.0.0]
        end

        subgraph STORAGE["Almacenamiento"]
            ST[sangabrielstorage<br/>StorageV2<br/>Standard_LRS]
            CONT[contenedor: historias-clinicas<br/>Soft delete: 7 días]
        end

        subgraph SEGURIDAD["Seguridad e identidad"]
            ID[Entra ID<br/>App registration]
            MI[Managed Identity<br/>App Service]
            RBAC[Rol: Storage Blob Data Contributor]
        end

        subgraph MONITOR["Monitoreo"]
            MON[Azure Monitor<br/>Logs + Métricas]
        end
    end

    USU -->|HTTPS| WEB
    WEB -->|API REST| APP
    APP ==>|Conexión SQL<br/>Variable de entorno| SQL
    SQL --> SQLSRV
    APP -->|Managed Identity| MI
    MI -->|RBAC| RBAC
    RBAC -->|Acceso a blobs| ST
    ST --> CONT
    APP -->|Métricas/Logs| MON
    AUTOSCALE --> APP
    ID -->|Autenticación| APP

    classDef compute fill:#e1f5fe,stroke:#01579b,stroke-width:2px
    classDef data fill:#fff3e0,stroke:#e65100,stroke-width:2px
    classDef storage fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    classDef seguridad fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    classDef monitor fill:#eceff1,stroke:#37474f,stroke-width:2px

    class APP,AUTOSCALE compute
    class SQL,SQLSRV data
    class ST,CONT storage
    class ID,MI,RBAC seguridad
    class MON monitor
```

## Flujo de datos

1. **Usuario** accede al frontend o consume la API directamente.
2. **App Service** recibe peticiones REST (pacientes, citas, atenciones).
3. **App Service** consulta/escribe en **Azure SQL Database** usando cadena de conexión segura.
4. **App Service** sube/descarga historias clínicas en **Blob Storage** usando **Managed Identity** (sin secretos en código).
5. **Entra ID** autentica usuarios finales; **RBAC** controla acceso al storage.
6. **Azure Monitor** recopila métricas y logs; **Autoscale** ajusta instancias (1-3).
7. **Respaldo:** SQL PITR para restauración punto-en-tiempo; Blob soft delete para recuperación de archivos eliminados.

## Notas

- Los valores secretos (contraseñas, cadenas de conexión) no se incluyen en este diagrama.
- Se actualizará con nombres reales de recursos tras ejecutar las Fases 0-6.
- Para generar el diagrama con recursos reales, usar la skill `azure-resource-visualizer` una vez creados los recursos en Azure.
