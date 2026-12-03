import type { PrismaService } from '../prisma/prisma.service.js';
import { HealthService } from './health.service.js';

describe('HealthService', () => {
  const queryRaw = vi.fn();
  const service = new HealthService({ $queryRaw: queryRaw } as unknown as PrismaService);

  it('reports the database as up when SELECT 1 succeeds', async () => {
    queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    await expect(service.check()).resolves.toEqual({ status: 'ok', db: 'up' });
  });

  it('reports the database as down when the query fails', async () => {
    queryRaw.mockRejectedValue(new Error('connection refused'));
    await expect(service.check()).resolves.toEqual({ status: 'error', db: 'down' });
  });
});
