// SPDX-License-Identifier: EUPL-1.2
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { access, cp, mkdir, open, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { backendModules, deploymentFor, devVersion } from './profile.mjs';
import { httpReady, run, stopChild, subprocess, until } from './processes.mjs';
import { subjects } from './identities.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const state = path.resolve(process.env.PV_LOCAL_STATE ?? path.join(root, '.pv-local'));
const site = path.join(state, 'site');
const artifacts = path.join(state, 'artifacts');
const modulePolicy = process.env.PV_LOCAL_MODULE_POLICY && path.resolve(process.env.PV_LOCAL_MODULE_POLICY);
const source = path.resolve(process.env.PV_LOCAL_MODULES_DIR ?? path.join(root, 'extensions'));
const statusFile = path.join(state, 'status.json');
const profileFile = path.join(state, 'profile');
const lockFile = path.join(state, 'supervisor');
const stopFile = path.join(state, 'stop');
const privateEnv = path.join(state, 'credentials.env');
const runtime = path.resolve(process.env.PV_LOCAL_RUNTIME ?? '/tmp/pv-pilot-runtime');
const node = process.execPath;
const fromRoot = (args, options) => run(node, args, { cwd: root, ...options });
const text = (file) => readFile(file, 'utf8').catch((error) => {
  if (error.code === 'ENOENT') return '';
  throw error;
});

async function moduleFiles(directory, prefix = '') {
  const relative = [];
  for (const entry of await readdir(path.join(directory, prefix), { withFileTypes: true })) {
    if (entry.name.startsWith('.') || ['node_modules', 'dist', 'coverage'].includes(entry.name)) continue;
    const name = path.join(prefix, entry.name);
    if (entry.isDirectory()) relative.push(...await moduleFiles(directory, name));
    if (entry.isFile() && /\.(?:[cm]?[jt]sx?|json|css|scss|svg|png|jpe?g|woff2?)$/.test(name)) {
      relative.push(name);
    }
  }
  return relative;
}

const [command, option] = process.argv.slice(2);
if (!['up', 'down', 'status', 'profile', 'reset'].includes(command)) {
  throw new Error('npm run local -- up [--build] | down | status | profile <full|municipalities|catalog|charts|maps|empty> | reset');
}

if (command === 'status') {
  console.log((await text(statusFile)) || 'Entorno local parado.');
} else if (command === 'down') {
  const owner = await text(lockFile);
  if (!owner) {
    console.log('Entorno local parado.');
  } else {
    await writeFile(stopFile, owner);
    await until('local shutdown', async () => !(await text(lockFile)));
    console.log('Entorno local parado.');
  }
} else if (command === 'reset') {
  if (await text(lockFile)) throw new Error('Stop the local environment before resetting it');
  const archive = state + '.backup-' + new Date().toISOString().replaceAll(':', '-');
  try {
    await rename(state, archive);
    console.log(`Estado anterior archivado en ${archive}. El siguiente arranque creará datos nuevos.`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    console.log('Todavía no hay datos locales.');
  }
} else if (command === 'profile') {
  deploymentFor(option);
  await mkdir(state, { recursive: true, mode: 0o700 });
  const pending = `${profileFile}.${process.pid}.tmp`;
  await writeFile(pending, option, { flag: 'wx' });
  await rename(pending, profileFile);
  if (await text(lockFile)) {
    await until(`profile ${option}`, async () => {
      const current = JSON.parse((await text(statusFile)) || '{}');
      return current.ready && current.profile === option;
    }, undefined, 90000);
  }
  console.log(`Perfil local: ${option}`);
} else {
  await start();
}

async function start() {
  await mkdir(state, { recursive: true, mode: 0o700 });
  const owner = randomUUID();
  let lock;
  try {
    lock = await open(lockFile, 'wx', 0o600);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error(`Another local supervisor owns ${state}`);
    throw error;
  }
  let pg;
  let keycloak;
  let api;
  let stopping = false;
  process.once('SIGINT', () => { stopping = true; });
  process.once('SIGTERM', () => { stopping = true; });
  const log = (id) => path.join(state, `${id}.log`);
  try {
    await lock.writeFile(owner);
    await lock.close();
    if (option === '--build' || !(await text(path.join(site, 'index.html')))) {
      for (const workspace of ['@ldt-pv/shared', 'backend', 'frontend']) {
        await run('npm', ['run', 'build', '--workspace', workspace], { cwd: root, env: { ...process.env, PV_MODULAR_BUILD: '1' } });
      }
      await rm(path.join(site, 'assets'), { recursive: true, force: true });
      await cp(path.join(root, 'frontend', 'dist'), site, {
        recursive: true,
        filter: (entry) => entry !== path.join(root, 'frontend', 'dist', 'extensions'),
      });
    } else {
      await access(path.join(root, 'backend', 'dist', 'config', 'db.js'));
    }
    const pgBin = process.env.PV_LOCAL_PG_BIN ?? path.join(runtime, 'root/usr/lib/postgresql/18/bin');
    const keycloakSource = process.env.PV_LOCAL_KEYCLOAK_HOME ?? path.join(runtime, 'keycloak-26.8.2');
    const keycloakHome = path.join(state, 'keycloak');
    const java = process.env.JAVA_HOME ?? path.join(runtime, 'root/usr/lib/jvm/java-21-openjdk-amd64');
    await Promise.all([access(path.join(pgBin, 'postgres')), access(path.join(keycloakSource, 'bin/kc.sh')), access(path.join(java, 'bin/java'))]);
    const pgDirectory = path.join(state, 'postgres');
    const pgPort = Number(process.env.PV_LOCAL_PG_PORT ?? 55433);
    const idPort = Number(process.env.PV_LOCAL_ID_PORT ?? 49081);
    const appPort = Number(process.env.PV_LOCAL_PORT ?? 4181);
    if (![pgPort, idPort, appPort].every((port) => Number.isInteger(port) && port > 1023 && port <= 65535)
        || new Set([pgPort, idPort, appPort]).size !== 3) throw new Error('Local ports must be different and between 1024 and 65535');
    const appUrl = `http://127.0.0.1:${appPort}`;
    const idUrl = `http://127.0.0.1:${idPort}`;
    const env = {
      PORT: String(appPort), DB_DIALECT: 'postgres', DB_HOST: '127.0.0.1', DB_PORT: String(pgPort),
      DB_USERNAME: 'pv_local', DB_NAME: 'pv_local', MUNICIPALITY_ACCESS_MODE: 'membership',
      AUTH_PROVIDER: 'KEYCLOAK', OAUTH2_REALM: 'pv-pilot', OAUTH2_CLIENT_ID: 'tool1',
      OAUTH2_BASE_URL: idUrl, OAUTH2_CALLBACK_URL: `${appUrl}/api/auth/callback`,
      FRONTEND_URL: `${appUrl}/`, ENABLE_INSECURE_COOKIE: '1',
      PV_LOCAL_DEV: '1', PV_PILOT_DIST: site, PV_LOCAL_SEED_MARKER: path.join(state, 'seeded'),
      PV_LOCAL_SUBJECT_A: subjects.a, PV_LOCAL_SUBJECT_B: subjects.b, PV_LOCAL_SUBJECT_USER: subjects.user,
    };
    const secretKeys = ['DB_PASSWORD', 'OAUTH2_CLIENT_SECRET', 'PV_PILOT_PASSWORD_A', 'PV_PILOT_PASSWORD_B', 'PV_PILOT_PASSWORD_USER'];
    if (!(await text(privateEnv))) {
      for (const key of secretKeys) env[key] = randomBytes(24).toString('base64url');
      await writeFile(privateEnv, secretKeys.map((key) => `${key}=${env[key]}\n`).join(''), { mode: 0o600, flag: 'wx' });
    } else {
      Object.assign(env, Object.fromEntries((await text(privateEnv)).trim().split('\n').map((line) => line.split('='))));
    }
    const apiEnvironment = { ...process.env, ...env };
    if (process.env.PV_LOCAL_RENDER_LIBS) {
      apiEnvironment.LD_LIBRARY_PATH = [process.env.PV_LOCAL_RENDER_LIBS, process.env.LD_LIBRARY_PATH]
        .filter(Boolean).join(':');
    }
    const binEnvironment = { ...process.env };
    if (!process.env.PV_LOCAL_PG_BIN) {
      binEnvironment.LD_LIBRARY_PATH = [path.join(runtime, 'root/usr/lib/x86_64-linux-gnu'), process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
    }
    if (!(await text(path.join(pgDirectory, 'PG_VERSION')))) {
      const pass = path.join(state, 'pg-init-pass');
      await writeFile(pass, env.DB_PASSWORD + '\n', { mode: 0o600 });
      try {
        await run(path.join(pgBin, 'initdb'), [
          '-D', pgDirectory, '-U', 'pv_local', '--pwfile', pass, '--auth=scram-sha-256', '--encoding=UTF8', '--locale=C',
        ], { env: binEnvironment, log: log('postgres') });
      } finally {
        await rm(pass, { force: true });
      }
    }
    if (!(await text(path.join(keycloakHome, 'bin/kc.sh')))) {
      await cp(keycloakSource, keycloakHome, {
        recursive: true,
        filter: (entry) => entry !== path.join(keycloakSource, 'data'),
      });
    }
    const realmFile = path.join(keycloakHome, 'data', 'import', 'pv-pilot-realm.json');
    await mkdir(path.dirname(realmFile), { recursive: true });
    await fromRoot(['extensions/pilot/realm.mjs', realmFile], { env: { ...process.env, ...env } });

    pg = subprocess(path.join(pgBin, 'postgres'), ['-D', pgDirectory, '-h', '127.0.0.1', '-p', String(pgPort), '-k', ''],
      { env: binEnvironment, log: log('postgres') });
    await until('PostgreSQL', async () => {
      try {
        await run(path.join(pgBin, 'pg_isready'), ['-h', '127.0.0.1', '-p', String(pgPort), '-U', 'pv_local', '-d', 'postgres'],
          { env: binEnvironment, stdio: 'ignore' });
        return true;
      } catch {
        return false;
      }
    }, pg);
    const keycloakEnv = { ...process.env, JAVA_HOME: java };
    try {
      await access(path.join(runtime, 'truststore.p12'));
      keycloakEnv.JAVA_OPTS_APPEND = [
        process.env.JAVA_OPTS_APPEND,
        `-Djavax.net.ssl.trustStore=${path.join(runtime, 'truststore.p12')}`,
        '-Djavax.net.ssl.trustStorePassword=changeit',
      ].filter(Boolean).join(' ');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    keycloak = subprocess(path.join(keycloakHome, 'bin/kc.sh'), [
      'start-dev', '--import-realm', '--http-host=127.0.0.1', `--http-port=${idPort}`,
    ], { env: keycloakEnv, log: log('keycloak') });
    const identityReady = until('Keycloak', () => httpReady(`${idUrl}/realms/pv-pilot/.well-known/openid-configuration`), keycloak, 120000);

    const frontend = path.resolve(process.env.PV_UPSTREAM_FRONTEND ?? path.join(root, 'frontend'));
    const frontendSource = path.join(frontend, 'src');
    const toolkit = path.join(root, 'extensions', 'toolkit');

    async function hashInputs(directory, hash) {
      for (const name of (await moduleFiles(directory)).sort()) {
        hash.update(name).update(await readFile(path.join(directory, name)));
      }
    }

    let active;
    let previous;
    async function reconcile(profile) {
      const ids = deploymentFor(profile);
      const buildInputs = createHash('sha256');
      await hashInputs(toolkit, buildInputs);
      const built = [];
      let upstreamDigest;
      for (const id of ids) {
        const directory = path.join(source, id);
        const hash = buildInputs.copy();
        await hashInputs(directory, hash);
        if (await text(path.join(directory, 'native.json'))) {
          if (!upstreamDigest) {
            const upstream = createHash('sha256');
            await hashInputs(frontendSource, upstream);
            upstream.update(await readFile(path.join(root, 'package-lock.json')));
            upstreamDigest = upstream.digest();
          }
          hash.update(upstreamDigest);
        }
        const content = hash.digest('hex');
        const manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
        const version = devVersion(manifest.version, content);
        built.push({ id, directory, version, output: path.join(artifacts, id, version) });
      }
      const policy = modulePolicy ? await readFile(modulePolicy, 'utf8') : '';
      const signature = JSON.stringify([profile, policy, built.map(({ version }) => version)]);
      if (active === signature) return;
      for (const item of built) {
        if (!(await text(path.join(item.output, 'artifact.json')))) {
          await fromRoot(['extensions/build.mjs', item.directory, artifacts, item.version], {
            env: { ...process.env, PV_UPSTREAM_FRONTEND: frontend },
          });
        }
      }
      const metadata = await Promise.all(built.map(({ output }) => readFile(path.join(output, 'artifact.json'), 'utf8').then(JSON.parse)));
      const backend = JSON.stringify([policy, backendModules(metadata).map(({ id, files }) => [id, files['server.mjs']])]);
      const policySnapshot = path.join(state, `policy.${process.pid}.json`);
      try {
        if (policy) await writeFile(policySnapshot, policy, { mode: 0o600 });
        await fromRoot(['extensions/compose.mjs', site,
          ...(policy ? ['--policy', policySnapshot] : []),
          ...built.map(({ output }) => output),
        ]);
      } finally {
        if (policy) await rm(policySnapshot, { force: true });
      }
      if (backend !== previous) {
        await identityReady;
        await stopChild(api);
        api = subprocess(node, ['../extensions/pilot/serve.mjs'], {
          cwd: path.join(root, 'backend'), env: apiEnvironment, log: log('api'),
        });
        await until('Fastify', () => httpReady(`${appUrl}/pilot-ready`), api);
      }
      previous = backend;
      active = signature;
      const status = `${statusFile}.${process.pid}.tmp`;
      await writeFile(status, JSON.stringify({
        ready: true, profile, url: appUrl,
        modules: Object.fromEntries(built.map(({ id, version }) => [id, version])),
      }, null, 2) + '\n');
      await rename(status, statusFile);
      console.log(`Perfil ${profile} listo en ${appUrl}`);
    }

    console.log(`Registros: ${state}. Credenciales de desarrollo: ${privateEnv}`);
    await reconcile((await text(profileFile)).trim() || 'full');
    while (!stopping && (await text(stopFile)) !== owner) {
      if ([pg, keycloak, api].some((child) => child?.failure || child?.exitCode !== null || child?.signalCode !== null)) {
        throw new Error(`A local service stopped. See the logs under ${state}`);
      }
      try {
        await reconcile((await text(profileFile)).trim() || 'full');
      } catch (error) {
        console.error('Error actualizando módulos:', error.message);
      }
      await delay(800);
    }
  } finally {
    await stopChild(api);
    await stopChild(keycloak);
    await stopChild(pg);
    await Promise.all([rm(statusFile, { force: true }), rm(lockFile, { force: true }), rm(stopFile, { force: true })]);
  }
}
