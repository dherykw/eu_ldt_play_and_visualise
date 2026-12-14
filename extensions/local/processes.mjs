// SPDX-License-Identifier: EUPL-1.2
import { spawn } from 'node:child_process';
import { openSync, closeSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { once } from 'node:events';

export function subprocess(command, args, options = {}) {
  const { log, ...rest } = options;
  const fd = log ? openSync(log, 'a', 0o600) : undefined;
  try {
    const child = spawn(command, args, { stdio: fd ? ['ignore', fd, fd] : 'inherit', ...rest });
    child.on('error', (error) => { child.failure = error; });
    return child;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

export async function run(command, args, options) {
  const child = subprocess(command, args, options);
  const [code] = await once(child, 'close');
  if (code !== 0) throw new Error(`${command} ${args[0]} exited with code ${code}`);
}

export async function stopChild(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null || child.failure) return;
  const closed = once(child, 'close').catch(() => undefined);
  child.kill('SIGTERM');
  await Promise.race([closed, delay(6000, undefined, { ref: false })]);
  if (child.exitCode === null && child.signalCode === null) {
    child.kill('SIGKILL');
    await closed;
  }
}

export async function until(label, probe, child, milliseconds = 60000) {
  const expire = Date.now() + milliseconds;
  while (Date.now() < expire) {
    if (child?.failure) throw child.failure;
    if (child && (child.exitCode !== null || child.signalCode !== null)) throw new Error(`${label} stopped before it was ready`);
    if (await probe()) return;
    await delay(350);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

export async function httpReady(url) {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(1000) })).ok;
  } catch {
    return false;
  }
}
