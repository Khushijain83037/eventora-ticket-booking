import { PrismaClient } from '@prisma/client';
import { config as loadEnv } from 'dotenv';
import { buildDeps } from './composition.js';
import { loadConfig } from './config.js';
import { createApp } from './http/app.js';

loadEnv({ quiet: true });
const config = loadConfig(process.env);
const db = new PrismaClient({ datasourceUrl: config.databaseUrl });
const app = createApp(buildDeps(db, config));

const server = app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port} (${config.env})`);
});

function shutdown(signal: string) {
  console.log(`${signal} received, closing`);
  server.close(() => {
    void db.$disconnect().finally(() => process.exit(0));
  });
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
