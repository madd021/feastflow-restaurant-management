/**
 * Local PostgreSQL Runner using embedded-postgres.
 * Starts a real PostgreSQL instance on localhost:5432 for development and testing
 * when a global PostgreSQL service is not installed on the host machine.
 */

const path = require('path');
const fs = require('fs');
const net = require('net');
const { execSync } = require('child_process');
const EmbeddedPostgres = require('embedded-postgres').default;

const BACKEND_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(BACKEND_ROOT, '.pgdata');

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = net.connect(port, host);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function cleanupOrphanedEmbeddedPostgres() {
  if (process.platform !== 'win32') return;
  try {
    // Check if postmaster.pid points to a live process; if not, clean stale pid & orphaned forkchild workers
    const pidFile = path.join(DATA_DIR, 'postmaster.pid');
    let postmasterAlive = false;
    if (fs.existsSync(pidFile)) {
      const firstLine = fs.readFileSync(pidFile, 'utf8').split(/\r?\n/)[0]?.trim();
      const pid = Number(firstLine);
      if (Number.isInteger(pid) && pid > 0) {
        try {
          process.kill(pid, 0);
          postmasterAlive = true;
        } catch {
          postmasterAlive = false;
        }
      }
      if (!postmasterAlive) {
        fs.unlinkSync(pidFile);
      }
    }

    if (!postmasterAlive) {
      const psCmd =
        'Get-CimInstance Win32_Process -Filter "Name = \'postgres.exe\'" | ' +
        'Select-Object ProcessId,ParentProcessId,ExecutablePath | ConvertTo-Json -Compress';
      const raw = execSync(`powershell -NoProfile -Command "${psCmd.replace(/"/g, '\\"')}"`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const normRoot = BACKEND_ROOT.toLowerCase().replace(/\\/g, '/');
      for (const proc of list) {
        const exe = String(proc.ExecutablePath || '').toLowerCase().replace(/\\/g, '/');
        if (!exe.startsWith(normRoot)) continue;
        // Parent postmaster is not alive, so any remaining local postgres.exe worker is orphaned
        try {
          execSync(`taskkill /PID ${Number(proc.ProcessId)} /T /F`, { stdio: 'ignore' });
          console.log(`[PG-Local] Cleaned up orphaned local postgres worker (PID ${proc.ProcessId}).`);
        } catch {
          // ignore if already exited
        }
      }
    }
  } catch {
    // Best-effort cleanup only
  }
}

async function startLocalPostgres({ port = 5432, dbName = 'canteen_db' } = {}) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  cleanupOrphanedEmbeddedPostgres();

  if (await isPortOpen(port)) {
    throw new Error(
      `Port ${port} is already in use. Stop the existing PostgreSQL server on port ${port} or reuse it directly.`
    );
  }

  const recentLogs = [];
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: 'postgres',
    password: 'postgres',
    port,
    persistent: true,
    onLog: (msg) => {
      const text = String(msg || '').trim();
      if (text) {
        recentLogs.push(text);
        if (recentLogs.length > 20) recentLogs.shift();
      }
    },
    onError: (err) => console.error('[PG-Local Error]', err),
  });

  const isInitialized = fs.existsSync(path.join(DATA_DIR, 'PG_VERSION'));
  if (!isInitialized) {
    console.log('[PG-Local] Initializing PostgreSQL data cluster...');
    await pg.initialise();
  }

  console.log(`[PG-Local] Starting PostgreSQL server on port ${port}...`);
  try {
    await pg.start();
  } catch (err) {
    const details = recentLogs.join('\n') || (err && (err.message || String(err))) || 'Unknown embedded-postgres exit';
    throw new Error(details);
  }

  try {
    await pg.createDatabase(dbName);
    console.log(`[PG-Local] Created database '${dbName}'.`);
  } catch (err) {
    // Database likely already exists
    if (!String(err?.message || '').includes('already exists')) {
      console.log(`[PG-Local] Database '${dbName}' ready.`);
    }
  }

  return pg;
}

if (require.main === module) {
  let pgInstance;
  let shuttingDown = false;

  startLocalPostgres()
    .then((pg) => {
      pgInstance = pg;
      console.log('[PG-Local] PostgreSQL is running on postgresql://postgres:postgres@localhost:5432/canteen_db');
      console.log('[PG-Local] Press Ctrl+C to stop gracefully.');
    })
    .catch((err) => {
      console.error('[PG-Local] Failed to start:', err?.message || err);
      process.exitCode = 1;
    });

  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (pgInstance) {
      console.log('\n[PG-Local] Stopping PostgreSQL...');
      try {
        await pgInstance.stop();
      } catch {
        // ignore stop errors on exit
      }
    }
    cleanupOrphanedEmbeddedPostgres();
    process.exitCode = 0;
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = { startLocalPostgres };
