import { execFileSync } from 'node:child_process';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';

declare global {
  var __PG_CONTAINER__: StartedPostgreSqlContainer | undefined;
}

export default async function globalSetup(): Promise<void> {
  let url = process.env.TEST_DATABASE_URL;
  if (!url) {
    const container = await new PostgreSqlContainer('postgres:16-alpine').start();
    globalThis.__PG_CONTAINER__ = container;
    url = container.getConnectionUri();
  }
  process.env.DATABASE_URL = url;
  execFileSync('npx', ['prisma', 'db', 'push'], {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url },
  });
}
