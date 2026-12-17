import { PGlite } from '@electric-sql/pglite';
import { ConfigService } from '@nestjs/config';
import type { QueryRunner, Repository } from 'typeorm';
import { RoomDesignQuota1795042800000 } from '../../../../database/migrations/1795042800000-room-design-quota';
import type { Product } from '../../../products/entities/product.entity';
import { RoomDesignService } from './room-design.service';

it('reserves a single daily credit for a corrected design and rolls back the migration', async () => {
  const db = new PGlite();
  try {
    const id = '347a4a0f-b6d9-4b52-90bf-1cf709fba8d0';
    await db.exec(
      `CREATE TABLE users(id uuid PRIMARY KEY); INSERT INTO users VALUES ('${id}')`,
    );
    const runner = {
      query: (sql: string) => db.exec(sql),
    } as unknown as QueryRunner;
    const migration = new RoomDesignQuota1795042800000();
    await migration.up(runner);
    const qb = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      getMany: async () => [
        {
          id,
          title: 'Chair',
          specifications: { dimensions: { width: 50, depth: 50, height: 90 } },
          listings: [{ price: '23.50', currencyCode: 'BOB', stock: 1 }],
        },
      ],
    };
    const repository = {
      createQueryBuilder: () => qb,
      query: async (sql: string, args: unknown[]) =>
        (await db.query(sql, args)).rows,
    } as unknown as Repository<Product>;
    const propose = jest
      .fn()
      .mockResolvedValueOnce({ budget: 30 })
      .mockResolvedValue({
        explanation: 'Chair',
        budget: null,
        placements: [
          { productId: id, instanceId: null, x: 0, z: 0, rotation: 0 },
        ],
      });
    const service = new RoomDesignService(
      repository,
      { propose },
      new ConfigService({ ROOM_DESIGN_DAILY_LIMIT: 1 }),
      {
        isAvailable: () => false,
      } as import('../vector/vector.service').VectorService,
    );
    const request = {
      marketCode: 'BO',
      instruction: 'chair',
      budget: null,
      room: { width: 3, depth: 3, height: 3, openings: [] },
      existing: [],
    };
    await expect(service.generate(id, request)).resolves.toMatchObject({
      remaining: 0,
      budget: 30,
      total: 23.5,
    });
    await expect(service.generate(id, request)).rejects.toMatchObject({
      status: 429,
    });
    expect(propose).toHaveBeenCalledTimes(2);
    await db.exec('UPDATE room_design_quota SET usage_day = usage_day - 1');
    await expect(
      service.generate(id, { ...request, budget: 10 }),
    ).rejects.toMatchObject({
      status: 422,
      message: 'ROOM_BUDGET',
    });
    await migration.down(runner);
  } finally {
    await db.close();
  }
}, 30000);
