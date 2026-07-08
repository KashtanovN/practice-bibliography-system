import { createApp } from './app';
import { config } from './config';
import { runMigrations } from './db';

async function bootstrap() {
  await runMigrations();

  createApp().listen(config.port, () => {
    console.log(`Practice Bibliography System API started on http://localhost:${config.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Backend startup failed:', error);
  process.exit(1);
});
