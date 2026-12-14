# Extensiones de Play & Visualise

El ensamblado modular parte de `PV-1.0.0`. El Core registra rutas y navegación a partir del manifiesto. El backend local registra las API y procesos de los artefactos que figuran en ese mismo manifiesto. El [entorno de desarrollo](local/README.md) permite cambiar el conjunto con PostgreSQL y Keycloak en ejecución.

| Artefacto | Funcionalidad | Dependencias del despliegue |
| --- | --- | --- |
| `municipalities` | CRUD municipal | — |
| `visualization` | Servicio de renderizado 2D con MapLibre | — |
| `catalog` | Data Sources, Data Layers, SSE de capas y servicio de notificaciones | — |
| `charts` | Pantalla de Plots, CRUD y exportación de gráficos | Catálogo |
| `maps` | Catálogo de mapas, detalle, editor, embed, comparación, exportación y modos 3D/XR del editor existente | Visualización, Catálogo, Gráficos y Municipios |
| `reporting` | Reports, Instances, descarga de documentos y planificador de informes | Maps |
| `asset-compat` | API de lectura de Assets y rutas originales de Assets y Log Revision | — |

Las dos pantallas de `asset-compat` eran marcadores en upstream. El mantenimiento del linaje de activos en las operaciones de escritura sigue perteneciendo a los servicios de datos que lo generan. Reporting contribuye las acciones de informes en Maps y Charts contribuye la acción de gráficos en el catálogo. Las dependencias de despliegue se validan por adelantado. La carga de JavaScript de una ruta incluye solo el módulo de esa ruta y los módulos que le suministran servicios de navegador.

## Compilación y composición

Usar Node 22.18 o posterior y ejecutar desde la raíz de la copia de trabajo.

```bash
npm ci
npm run build --workspace @ldt-pv/shared
PV_MODULAR_BUILD=1 npm run build --workspace frontend
npm run build --workspace backend

for module in municipalities visualization catalog charts maps reporting asset-compat; do
  PV_UPSTREAM_FRONTEND="$PWD/frontend" node extensions/build.mjs "extensions/$module" .artifacts
done

node extensions/compose.mjs frontend/dist \
  .artifacts/municipalities/1.0.0 .artifacts/visualization/1.0.0 \
  .artifacts/catalog/1.0.0 .artifacts/charts/1.0.0 .artifacts/maps/1.0.0 \
  .artifacts/reporting/1.0.0 .artifacts/asset-compat/1.0.0
```

El compositor verifica los SHA-256, comprueba el grafo y publica un manifiesto de forma atómica. Los recursos de servidor se guardan fuera del directorio web. Para revertir, componer de nuevo con los artefactos de la versión anterior. Para desplegar varias réplicas, preparar la misma revisión en todas antes de promoverla. El ejecutable backend convencional de upstream sigue registrando su API completa. Para integrar esta composición en un despliegue real queda conectar el cargador modular y el ciclo de vida probado en Fastify con la operación de ese entorno.

La compilación del frontend convencional, sin `PV_MODULAR_BUILD`, conserva las rutas estáticas de compatibilidad para instalaciones sin manifiesto. La compilación modular excluye esa implementación. La política opcional `--policy policy.json` controla la disponibilidad municipal en ambos planos. Por ejemplo, asignar a `visualization` el UUID de un municipio habilita Visualización y Maps al seleccionar ese municipio. La autorización y el acceso a los datos siguen comprobándose en el servidor.

## Identidad y aislamiento municipal

Con `MUNICIPALITY_ACCESS_MODE=membership`, Fastify deriva la pertenencia de la identidad verificada y de `user_municipality`. El selector consulta `GET /api/municipal-context`. Cada solicitud de negocio valida el municipio indicado por el cliente e intersecta los filtros con el ámbito permitido antes de paginar. El rol de administrador sigue sujeto a esa pertenencia.

- **Maps.** Un mapa privado requiere pertenencia a un municipio asociado. La edición de mapas compartidos requiere pertenencia a todos sus municipios. La lectura pública de mapas y las capas que publican sigue disponible en los enlaces directos y en embed. Con un municipio seleccionado, el catálogo se limita a ese municipio.
- **Catálogo y gráficos.** Cada fuente y capa tiene un municipio fijado en su activo. Los gráficos heredan la pertenencia de su capa. Las asociaciones cruzadas y las eliminaciones que afectarían a mapas fuera del ámbito se deniegan.
- **Reporting.** Los informes y las instancias heredan el ámbito del mapa y conservan sus propios permisos de lectura. El planificador comprueba que el propietario mantenga acceso a los municipios del mapa antes de admitir trabajo nuevo.
- **Despliegue.** El manifiesto activa módulos y sus dependencias. Para un módulo limitado a municipios, el backend comprueba la misma política sobre el municipio verificado de la solicitud. Los trabajos de Reporting respetan este conjunto.

Las transmisiones de capas activas revalidan el acceso cada 15 segundos. Las peticiones que ya iniciaron una operación conservan su autorización inicial. La opción de compatibilidad sin modo `membership` conserva la política de upstream.

La migración asigna activos anteriores de fuentes y capas cuando el propietario tiene exactamente un municipio. Los activos con pertenencia ambigua y los mapas privados sin municipios quedan fuera del acceso municipal hasta que se asigne su ámbito. Revisar estos registros antes de activar la política con datos reales.

## Repositorios y contratos

Los directorios de los módulos tienen entradas, manifiestos y licencias propios. Se pueden compilar y entregar como repositorios separados. Los módulos introducidos por terceros pueden usar el SDK empaquetado y el compilador Vite con React, Router y MUI compartidos. El contrato de UI está en `frontend/src/extensions/host.ts` y el registro en `frontend/src/extensions/registry.ts`.

Los módulos nativos con `native.json` compilan las pantallas originales desde un checkout compatible de P&V identificado por `PV_UPSTREAM_FRONTEND`. Es un requisito de compilación de esos módulos. El despliegue recibe los artefactos ya compilados. Sus entradas de servidor usan un adaptador privado para llamar a las API, servicios y migraciones de upstream. Los contratos públicos de backend y las actualizaciones del adaptador requieren trabajo adicional antes de admitir módulos de terceros en producción.

Los artefactos ejecutables proceden de una fuente de distribución de confianza. El código derivado y la plantilla se entregan bajo EUPL-1.2.

## Verificación

```bash
node --test --test-reporter spec frontend/tests/extensions/registry.test.mjs extensions/local/registry.test.mjs
node extensions/local/acceptance.mjs
```

La aceptación necesita Chromium, Playwright y el entorno de desarrollo local. Comprueba las rutas sobre las pantallas originales, la desaparición de las API, la reactivación y la conservación del Core compilado y de los datos.
