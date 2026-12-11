/**
 * Seeds the database configured in .env:
 *   - ensures the admin account from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD exists;
 *   - creates a demo user (demo@example.com / Demo@12345) if missing;
 *   - loads a demo event catalogue if there are no events yet.
 *
 * Usage: npm run seed
 */
import { loadConfig } from '../config.js';
import { createServices } from '../container.js';
import { openDatabase } from '../db/database.js';
import { demoEvents } from './demoData.js';

try {
  process.loadEnvFile();
} catch {
  // No .env file: use defaults.
}

const config = loadConfig();
const db = openDatabase(config.databasePath);
const services = createServices({ db, jwtSecret: config.jwtSecret });

const admin = await services.auth.ensureAdmin({
  name: process.env.ADMIN_NAME ?? 'Admin',
  email: process.env.ADMIN_EMAIL ?? 'admin@example.com',
  password: process.env.ADMIN_PASSWORD ?? 'Admin@12345',
});
console.log(`✔ Admin ready: ${admin.email}`);

try {
  await services.auth.register({ name: 'Demo User', email: 'demo@example.com', password: 'Demo@12345' });
  console.log('✔ Demo user created: demo@example.com');
} catch {
  console.log('• Demo user already exists: demo@example.com');
}

const existing = services.events.search({ from: '1970-01-01T00:00:00.000Z' });
if (existing.length === 0) {
  for (const event of demoEvents(new Date())) {
    services.events.create(event);
  }
  console.log(`✔ Created ${demoEvents(new Date()).length} demo events`);
} else {
  console.log(`• ${existing.length} events already exist, demo catalogue skipped`);
}

db.close();
