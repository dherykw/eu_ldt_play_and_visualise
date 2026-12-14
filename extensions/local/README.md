# Desarrollo local de P&V

El entorno de trabajo sirve un Core compilado de P&V y recompila los módulos que cambian. Arranca PostgreSQL, Keycloak y Fastify en loopback. La primera ejecución crea tres cuentas y dos municipios independientes, con administradores distintos.

## Arrancar, cambiar el perfil y parar

Desde la raíz de la copia de trabajo, con Node 22.18 o posterior y las dependencias instaladas:

```bash
npm run local -- up
```

Abrir `http://127.0.0.1:4181/api/auth/login-url` para entrar. Usar `pv-admin-a`, `pv-admin-b` o `pv-usuario` con sus contraseñas en `.pv-local/credentials.env`. El directorio es privado y está excluido de Git.

En otra terminal:

```bash
npm run local -- status
npm run local -- profile maps
npm run local -- profile municipalities
npm run local -- profile full
npm run local -- down
```

| Perfil | Módulos |
| --- | --- |
| `full` | Municipios, Visualización, Catálogo, Gráficos, Maps, Reporting y compatibilidad de Assets |
| `maps` | Maps y sus dependencias. Retira Reporting, su proceso programado y la API de descarga de documentos |
| `charts` | Gráficos y Catálogo |
| `catalog` | Data Sources, Data Layers y su SSE |
| `municipalities` | Municipios |
| `empty` | Shell, identidad y servicios comunes |

La [página inicial](http://127.0.0.1:4181/) abre Maps si está activo o la primera sección disponible para el usuario. El [mapa de ejemplo](http://127.0.0.1:4181/maps_visualisation/75eb52a3-4f34-434d-82b3-2b9ee2ab0cb5) consulta una fuente GeoJSON local mediante la configuración persistida en PostgreSQL. Los datos se conservan al cambiar de perfil. Con el entorno parado, `npm run local -- reset` archiva el directorio de datos.

## Editar módulos

Editar el código en el directorio del módulo bajo `extensions/`. El supervisor detecta cambios y publica una nueva versión de desarrollo del paquete. El navegador recarga la vista al detectar el nuevo manifiesto. Fastify se reinicia cuando se añade o se retira un módulo servidor o cuando cambia su código. Para cambios del Core, parar y arrancar con:

```bash
npm run local -- up --build
```

Para trabajar con repositorios de módulos en otra ubicación, pasar `PV_LOCAL_MODULES_DIR` con el directorio que reúne los módulos de los perfiles que se quieran utilizar. Los adaptadores nativos aceptan `PV_UPSTREAM_FRONTEND` para indicar el workspace de frontend compatible. El SDK de compatibilidad se empaqueta como biblioteca de tipos. La implementación de las API del host se sirve desde el Core al cargar el módulo en el navegador.

```bash
npm run local:sdk -- /ruta/a/artefactos
npm pack ./extensions/toolkit --pack-destination /ruta/a/artefactos
```

Desde un checkout independiente del módulo:

```bash
npm install --save-dev /ruta/a/artefactos/ldt-pv-extension-host-0.1.0.tgz /ruta/a/artefactos/ldt-pv-extension-toolkit-0.1.0.tgz typescript@6.0.2
npm run typecheck
npx --no-install pv-build-extension . /ruta/a/artefactos
```

## Binarios de desarrollo

Este equipo tiene PostgreSQL, Keycloak y Java preparados en `/tmp/pv-pilot-runtime`. Si esa ruta desaparece, usar binarios locales accesibles con `PV_LOCAL_PG_BIN`, `PV_LOCAL_KEYCLOAK_HOME` y `JAVA_HOME`, o elegir otro directorio de ejecución mediante `PV_LOCAL_RUNTIME`. El supervisor copia Keycloak a su propio directorio y crea bases y credenciales aisladas. Los puertos se pueden cambiar con `PV_LOCAL_PORT`, `PV_LOCAL_PG_PORT` y `PV_LOCAL_ID_PORT`. Si se cambian después del primer arranque, usar un estado nuevo con `PV_LOCAL_STATE` para generar un realm con la nueva URL.

Para miniaturas, exportaciones a imagen y documentos se necesitan los binarios nativos de MapLibre y Skia declarados por P&V. En Linux, MapLibre Native también necesita una sesión gráfica o Xvfb. En este equipo se prepararon las bibliotecas compatibles en `/tmp/pv-pilot-runtime/render/usr/lib/x86_64-linux-gnu`. Pasar esa ubicación mediante `PV_LOCAL_RENDER_LIBS` si la distribución del equipo requiere resolverlas por separado. El supervisor aplica este ajuste a Fastify.

## Pruebas

```bash
node extensions/local/registry.test.mjs
node extensions/local/acceptance.mjs
node extensions/local/acceptance-tenancy.mjs
```

La aceptación necesita Chromium y Playwright. `PV_CHROME` y `PV_PLAYWRIGHT` permiten elegir los binarios y paquetes disponibles. La prueba cambia perfiles, verifica la recarga, ejercita el catálogo y el editor, comprueba los datos SSE y las API y valida la retirada del planificador de Reporting y la persistencia de un PDF. Comprueba el hash del Core antes y después.

La prueba municipal usa el perfil `full`. Inicia sesión con los dos administradores sintéticos y comprueba el catálogo de cada municipio, las URL directas, el acceso público a los mapas y la autorización del selector. El módulo Municipalities puede retirarse del perfil y el selector sigue obteniendo la pertenencia desde un servicio común.

Para componer una política municipal local, arrancar con `PV_LOCAL_MODULE_POLICY` apuntando a un JSON como `{"reporting":["<uuid-del-municipio>"]}`. Los cambios de ese archivo se aplican al entorno sin recompilar el Core. Para probar la retirada y restitución de una política en una instancia de desarrollo, usar un archivo de prueba inicialmente vacío (`{}`) y pasar su ruta también como `PV_LOCAL_TENANCY_TEST_POLICY` al ejecutar la aceptación municipal.
