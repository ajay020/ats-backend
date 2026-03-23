import { prisma } from '@/config/database';
import { env } from '@/config/env';
import app from './app';

const startServer = async (): Promise<void> => {
  try {
    // Verify DB connection before accepting traffic
    await prisma.$connect();
    console.info('✅ Database connected');

    const server = app.listen(env.PORT, () => {
      console.info(`🚀 Server running on port ${env.PORT} [${env.NODE_ENV}]`);
    });

    // ─── Graceful shutdown ─────
    const shutdown = async (signal: string): Promise<void> => {
      console.info(`\n${signal} received — shutting down gracefully`);
      server.close(async () => {
        await prisma.$disconnect();
        console.info('Server closed. Goodbye.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => void shutdown('SIGTERM'));
    process.on('SIGINT', () => void shutdown('SIGINT'));
  } catch (error) {
    console.error('Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

void startServer();