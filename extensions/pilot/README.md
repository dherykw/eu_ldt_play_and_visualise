# Piloto de Municipalities con identidad y base de datos

El servidor local usa las rutas, controladores, modelos, migraciones y proveedor Keycloak de P&V. Sirve la distribución precompilada desde el mismo origen y monta las API necesarias para Municipalities. El resto de los dominios queda fuera del alcance de este servidor de pruebas.

## Política

Con `MUNICIPALITY_ACCESS_MODE=membership`, la identidad verificada aporta el UUID que el servidor busca en `user_municipality`. El listado paginado, el selector y la búsqueda por nombre respetan ese conjunto. Los endpoints de detalle y dependencias comprueban pertenencia. Las mutaciones comprueban pertenencia dentro de la transacción.

- Los roles existentes establecen qué operaciones se pueden intentar. Admin puede provisionar un municipio y recibe su pertenencia en la misma transacción del alta.
- Los administradores pueden editar o borrar municipios de los que son miembros. Si un municipio tiene mapas vinculados, el piloto devuelve un conflicto para que la eliminación se gestione en el dominio correspondiente.
- El modo estándar sigue activo cuando la variable está ausente. El piloto exige el modo de pertenencia al arrancar.
- Usar únicamente una base, un realm y cuentas de prueba. P&V inicializa y migra la base configurada.

## Reproducción

1. Preparar PostgreSQL en el puerto indicado, con un usuario de desarrollo capaz de crear una base y las extensiones `uuid-ossp` y `unaccent`. Preparar una instalación de Keycloak con OpenJDK. Ambos servicios deben escuchar en loopback.
2. Copiar `pilot.env.example` a un fichero privado fuera del repositorio. Generar un secreto de cliente y tres contraseñas distintas. La cuenta `pv-admin-a` usará `PV_PILOT_PASSWORD_A`, la cuenta `pv-admin-b` usará `PV_PILOT_PASSWORD_B` y `pv-usuario` usará `PV_PILOT_PASSWORD_USER`.
3. Desde la raíz de la copia de trabajo, generar el realm. En los comandos siguientes, `PILOT_ENV` es la ruta absoluta de la configuración privada y `KEYCLOAK_HOME` la instalación de Keycloak.

```bash
mkdir -p "$KEYCLOAK_HOME/data/import"
node --env-file="$PILOT_ENV" extensions/pilot/realm.mjs "$KEYCLOAK_HOME/data/import/pv-pilot-realm.json"
"$KEYCLOAK_HOME/bin/kc.sh" start-dev --import-realm --http-port=49080 --http-host=127.0.0.1
```

En otra terminal, compilar el producto y preparar los dos artefactos. `PV_PILOT_DIST` debe apuntar a un directorio dedicado del piloto.

```bash
npm ci --workspace frontend --workspace backend --workspace @ldt-pv/shared --include-workspace-root --ignore-scripts
npm run build --workspace @ldt-pv/shared
npm run build --workspace frontend
npm run build --workspace backend

node extensions/build.mjs extensions/municipalities .artifacts 1.0.0
node extensions/build.mjs extensions/municipalities .artifacts 1.0.1
export PV_PILOT_DIST=/tmp/pv-municipalities-site
mkdir -p "$PV_PILOT_DIST"
cp -a frontend/dist/. "$PV_PILOT_DIST/"
node extensions/compose.mjs "$PV_PILOT_DIST" .artifacts/municipalities/1.0.0

cd backend
node --env-file="$PILOT_ENV" ../extensions/pilot/serve.mjs
```

Abrir `http://127.0.0.1:4180/municipalities`. Use el menú de cuenta o abra `/api/auth/login-url` para entrar en Keycloak. El servidor escucha en loopback y usa una configuración de desarrollo.

## Prueba de aceptación

En la raíz del repositorio, con Chromium y Playwright disponibles:

```bash
PV_PILOT_DIST=/tmp/pv-municipalities-site node --env-file="$PILOT_ENV" extensions/pilot/acceptance.mjs
```

`PV_PLAYWRIGHT` y `PV_CHROME` permiten elegir módulos y binarios ya instalados. La prueba inicia sesión con tres cuentas reales del realm de pruebas, crea registros etiquetados con un sufijo único y verifica lecturas y escrituras propias, rechazos entre municipios y el rollback del módulo con el hash del Core intacto. Los dos municipios de cada pasada se conservan para inspección.
