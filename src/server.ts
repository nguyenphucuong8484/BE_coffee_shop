import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function bootstrap() {
  await prisma.$connect();
  console.log('Kết nối MySQL thành công.');

  app.listen(env.port, () => {
    console.log(`Server chạy tại http://localhost:${env.port} (Timezone: ${env.timezone})`);
  });
}

bootstrap().catch((err) => {
  console.error('Không thể khởi động server:', err);
  process.exit(1);
});