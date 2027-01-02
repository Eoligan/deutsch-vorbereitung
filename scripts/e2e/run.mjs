#!/usr/bin/env node
/**
 * Ejecuta la suite E2E contra un servidor local y un Firefox headless propios.
 * Uso: pnpm test:e2e  (o FIREFOX_BIN=/ruta/firefox node scripts/e2e/run.mjs)
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runSuite } from './suite.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FIREFOX_BIN = process.env.FIREFOX_BIN || 'firefox';

function puertoLibre() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function esperarTcp(port, timeoutMs = 20000) {
  const inicio = Date.now();
  return new Promise((resolve, reject) => {
    const intento = () => {
      const sock = net.connect({ host: '127.0.0.1', port });
      sock.once('connect', () => {
        sock.destroy();
        resolve();
      });
      sock.once('error', () => {
        sock.destroy();
        if (Date.now() - inicio > timeoutMs) reject(new Error(`Timeout esperando puerto ${port}`));
        else setTimeout(intento, 150);
      });
    };
    intento();
  });
}

async function crearServidor(port) {
  const base = `http://127.0.0.1:${port}/`;
  let proc = null;
  let logs = '';
  const startServer = async () => {
    if (proc) return;
    logs = '';
    proc = spawn(process.execPath, ['scripts/serve.mjs'], {
      cwd: ROOT,
      env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const append = (chunk) => {
      logs = (logs + chunk.toString()).slice(-4000);
    };
    proc.stdout.on('data', append);
    proc.stderr.on('data', append);
    proc.once('exit', () => {
      proc = null;
    });
    const inicio = Date.now();
    while (Date.now() - inicio < 20000) {
      try {
        const r = await fetch(base, { cache: 'no-store' });
        if (r.status === 200) return;
      } catch {}
      if (!proc) throw new Error('El servidor local terminó antes de arrancar:\n' + logs);
      await new Promise((r) => setTimeout(r, 120));
    }
    throw new Error('Timeout esperando el servidor local:\n' + logs);
  };
  const stopServer = async () => {
    if (!proc) return;
    const actual = proc;
    const salida = (ms) =>
      Promise.race([
        once(actual, 'exit').then(() => true),
        new Promise((resolve) => setTimeout(() => resolve(false), ms)),
      ]);
    actual.kill('SIGTERM');
    const termino = await salida(3000);
    if (!termino) {
      actual.kill('SIGKILL');
      await salida(2000);
    }
    proc = null;
    const inicio = Date.now();
    while (Date.now() - inicio < 5000) {
      try {
        await fetch(base, { cache: 'no-store' });
        await new Promise((r) => setTimeout(r, 100));
      } catch {
        return;
      }
    }
  };
  return { base, startServer, stopServer };
}

async function main() {
  const webPort = await puertoLibre();
  const bidiPort = await puertoLibre();
  const servidor = await crearServidor(webPort);
  const perfil = await mkdtemp(path.join(os.tmpdir(), 'dv-e2e-ff-'));
  let firefox = null;
  let ffLogs = '';
  let codigo = 0;

  try {
    await servidor.startServer();
    firefox = spawn(
      FIREFOX_BIN,
      [
        '--headless',
        '--no-remote',
        '--profile',
        perfil,
        `--remote-debugging-port=${bidiPort}`,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );
    firefox.stderr.on('data', (c) => {
      ffLogs = (ffLogs + c.toString()).slice(-4000);
    });
    firefox.once('exit', () => {
      firefox = null;
    });
    await esperarTcp(bidiPort, 25000);

    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('La suite E2E superó el tiempo máximo (240 s)')), 240000);
    });
    const resultado = await Promise.race([
      runSuite({
        BASE: servidor.base,
        PORT: String(bidiPort),
        services: { startServer: servidor.startServer, stopServer: servidor.stopServer },
      }),
      timeout,
    ]);
    clearTimeout(timer);
    const total = resultado.results.length;
    console.log(`\n${total - resultado.fails}/${total} PASS, ${resultado.fails} FAIL`);
    codigo = resultado.fails > 0 ? 1 : 0;
  } catch (err) {
    console.error('Error en la suite E2E:', err?.stack || err);
    if (ffLogs) console.error('--- Firefox ---\n' + ffLogs);
    codigo = 1;
  } finally {
    try {
      await servidor.stopServer();
    } catch {}
    const ff = firefox;
    if (ff) {
      const salida = (ms) =>
        Promise.race([
          once(ff, 'exit').then(() => true),
          new Promise((resolve) => setTimeout(() => resolve(false), ms)),
        ]);
      ff.kill('SIGTERM');
      const termino = await salida(2500);
      if (!termino) {
        ff.kill('SIGKILL');
        await salida(2000);
      }
    }
    await rm(perfil, { recursive: true, force: true }).catch(() => {});
  }
  process.exit(codigo);
}

main();
