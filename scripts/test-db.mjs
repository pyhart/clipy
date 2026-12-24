/* Gives a test its own empty database: a file, or with TEST_DATABASE_URL a new database on that Postgres server, which is removed after the test. */
import path from 'node:path';
import { openFile, openPostgres } from '../server/database.js';

const server = process.env.TEST_DATABASE_URL;
export async function testDb(dir) {
  if (!server) return { DATABASE_URL: '', open: () => openFile(path.join(dir, 'clipy.db')), remove: async () => {} };
  const name = `clipy_test_${process.pid}`;
  const url = new URL(server);
  url.pathname = `/${name}`;
  const ask = async (sql) => { const db = await openPostgres(server); try { await db.exec(sql); } finally { await db.close(); } };
  await ask(`CREATE DATABASE ${name}`);
  return { DATABASE_URL: url.href, open: () => openPostgres(url.href), remove: () => ask(`DROP DATABASE ${name} WITH (FORCE)`) };
}
