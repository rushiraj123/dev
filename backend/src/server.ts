import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db/database.js';

try {
  process.loadEnvFile();
} catch {
  // No .env file — fall back to real environment variables / defaults.
}

const config = loadConfig();
const db = openDatabase(config.databasePath);
const app = createApp({
  db,
  jwtSecret: config.jwtSecret,
  jwtExpiresIn: config.jwtExpiresIn,
  corsOrigin: config.corsOrigin,
});

app.listen(config.port, () => {
  console.log(`Event booking API listening on http://localhost:${config.port}`);
});
