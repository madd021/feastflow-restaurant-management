const http = require('http');
const app = require('./app');
const config = require('./config/env');
const prisma = require('./config/db');
const { initSocket } = require('./sockets/socketHandler');

const server = http.createServer(app);
initSocket(server);

async function start() {
  try {
    await prisma.$connect();
    console.log('[Database] Connected to PostgreSQL via Prisma ORM.');

    server.listen(config.port, () => {
      console.log(`[Server] Canteen API listening on http://localhost:${config.port}`);
      console.log(`[Docs] Swagger OpenAPI docs available at http://localhost:${config.port}/api-docs`);
    });
  } catch (err) {
    console.error('[Startup Error] Failed to start backend:', err);
    process.exit(1);
  }
}

start();

const shutdown = async () => {
  console.log('\n[Server] Shutting down gracefully...');
  await prisma.$disconnect();
  server.close(() => process.exit(0));
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
