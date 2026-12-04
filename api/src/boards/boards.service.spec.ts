import { NotFoundException } from '@nestjs/common';
import type { Board } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { BoardEventsService } from '../realtime/board-events.service.js';
import { BoardsService } from './boards.service.js';

interface BoardWhere {
  id?: string;
  ownerId?: string;
}

describe('BoardsService.findOwned', () => {
  const ann = '0190a6f0-0000-7000-8000-00000000000a';
  const bob = '0190a6f0-0000-7000-8000-00000000000b';
  const annBoard: Board = {
    id: '0190a6f0-0000-7000-8000-0000000000b1',
    title: 'Ann board',
    ownerId: ann,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const boards = [annBoard];
  const matches = (board: Board, where: BoardWhere) =>
    (where.id === undefined || board.id === where.id) && (where.ownerId === undefined || board.ownerId === where.ownerId);

  const prisma = {
    board: {
      findUnique: vi.fn(({ where }: { where: BoardWhere }) => Promise.resolve(boards.find((b) => matches(b, where)) ?? null)),
      findFirst: vi.fn(({ where }: { where: BoardWhere }) => Promise.resolve(boards.find((b) => matches(b, where)) ?? null)),
    },
  };
  const service = new BoardsService(prisma as unknown as PrismaService, new BoardEventsService());

  it('returns the board when the user owns it', async () => {
    await expect(service.findOwned(ann, annBoard.id)).resolves.toEqual(annBoard);
  });

  it('responds 404 when the board does not exist', async () => {
    await expect(service.findOwned(ann, '0190a6f0-0000-7000-8000-0000000000ff')).rejects.toThrow(NotFoundException);
  });

  it("responds 404 for someone else's board, same as for a missing one", async () => {
    const foreign = await service.findOwned(bob, annBoard.id).catch((e: unknown) => e);
    const missing = await service.findOwned(bob, '0190a6f0-0000-7000-8000-0000000000ff').catch((e: unknown) => e);

    expect(foreign).toBeInstanceOf(NotFoundException);
    expect((foreign as NotFoundException).getResponse()).toEqual((missing as NotFoundException).getResponse());
  });
});
