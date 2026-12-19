import { PGlite } from '@electric-sql/pglite';
import {
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { json } from 'express';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import type { QueryRunner } from 'typeorm';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import configuredSource from '../../database/data-source';
import { PostgresTestSource } from '../../database/testing/postgres-test-source';
import { RoomProjects1795129200000 } from '../../database/migrations/1795129200000-room-projects';
import { MarketsService } from '../markets/markets.service';
import { RoomProject } from './entities/room-project.entity';
import { RoomProjectsService } from './room-projects.service';
import { RoomProjectsController } from './room-projects.controller';
import { SaveProjectDto } from './dto/project.dto';

describe('Private room project sync', () => {
  const owner = randomUUID();
  const other = randomUUID();
  const db = new PGlite();
  const source = new PostgresTestSource({
    ...configuredSource.options,
    logging: false,
  });
  const runner = {
    query: (sql: string) => db.exec(sql),
  } as unknown as QueryRunner;
  const migration = new RoomProjects1795129200000();
  let app: INestApplication<Server>;
  const room = {
    width: 4,
    depth: 3,
    height: 2.6,
    floorColor: 'line',
    wallColor: 'canvas',
    floorType: 'tile',
    openings: [],
  };
  const project = {
    format: 'muvia.project.v1',
    name: 'Sala',
    room,
    original: room,
    items: [],
    budget: null,
  };
  const revision = 'a'.repeat(32);
  const next = 'b'.repeat(32);
  const body = { project, revision, base: null };
  const url = '/room-projects';
  const client = () => request(app.getHttpServer());
  const save = (payload: object) =>
    client()
      .put(url + '?market=BO')
      .set('actor', owner)
      .send(payload);

  beforeAll(async () => {
    await db.exec(
      "CREATE TABLE users(id uuid PRIMARY KEY); CREATE TABLE markets(code char(2) PRIMARY KEY); INSERT INTO markets VALUES ('BO'), ('PE')",
    );
    await db.query('INSERT INTO users VALUES ($1), ($2)', [owner, other]);
    await source.connectTo(db);
    await migration.up(runner);
    const module = await Test.createTestingModule({
      controllers: [RoomProjectsController],
      providers: [
        RoomProjectsService,
        {
          provide: getRepositoryToken(RoomProject),
          useValue: source.getRepository(RoomProject),
        },
        {
          provide: MarketsService,
          useValue: { requireActive: () => ({ currencyCode: 'BOB' }) },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate(context: ExecutionContext) {
          const req = context.switchToHttp().getRequest<{
            headers: { actor?: string };
            user?: { id: string };
          }>();
          if (!req.headers.actor) throw new UnauthorizedException();
          req.user = { id: req.headers.actor };
          return true;
        },
      })
      .compile();
    app = module.createNestApplication<INestApplication<Server>>();
    app.use(url, json({ limit: 1_001_024 }));
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  }, 30000);
  beforeEach(async () => {
    await db.exec('TRUNCATE room_projects');
  });
  afterAll(async () => {
    await app?.close();
    await db.close();
  });

  it('round trips a validated partial scan and protects concurrent edits in PostgreSQL', async () => {
    const service = app.get(RoomProjectsService);
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
    const wall = { a: { x: 0, z: 0 }, b: { x: 1, z: 1 }, height: 2.6 };
    const scan = { ...room, measuredWalls: [wall], scanned: [] };
    const input = { ...body, project: { ...project, room: scan } };
    const dto: unknown = await pipe.transform(input, {
      type: 'body',
      metatype: SaveProjectDto,
    });
    if (!(dto instanceof SaveProjectDto))
      throw new Error('Expected a validated project');
    await service.save(owner, 'BO', dto);
    await service.save(owner, 'BO', dto);
    expect(await service.list(owner, 'BO')).toEqual([
      { name: 'Sala', revision },
    ]);
    expect(await service.read(owner, 'BO', revision)).toEqual(input.project);
    expect(await service.list(other, 'BO')).toEqual([]);
    await expect(service.remove(other, 'BO', revision)).rejects.toMatchObject({
      status: 404,
    });
    await service.save(owner, 'BO', { ...dto, base: revision, revision: next });
    await expect(service.save(owner, 'BO', dto)).rejects.toMatchObject({
      status: 409,
    });
    await service.remove(owner, 'BO', next);
    expect(await service.list(owner, 'BO')).toEqual([]);
  });

  it('isolates plans by account and market and lists only metadata', async () => {
    await client()
      .get(url + '?market=BO')
      .expect(401);
    await save(body).expect(204);
    await client()
      .get(url + '?market=BO')
      .set('actor', owner)
      .expect('Cache-Control', 'private, no-store')
      .expect(200, [{ name: 'Sala', revision }]);
    await client()
      .get(url + '?market=PE')
      .set('actor', owner)
      .expect(200, []);
    await client()
      .get(url + '?market=BO')
      .set('actor', other)
      .expect(200, []);
    const item = url + '/' + revision + '?market=BO';
    await client().get(item).set('actor', other).expect(404);
    await client().delete(item).set('actor', other).expect(404);
    await client().get(item).set('actor', owner).expect(200, project);
  });

  it('accepts retries but prevents stale updates, deletes and recreation', async () => {
    await save(body).expect(204);
    await save(body).expect(204);
    const edit = {
      ...body,
      base: revision,
      revision: next,
      project: { ...project, budget: 150 },
    };
    await save(edit).expect(204);
    await save(edit).expect(204);
    await save({ ...edit, revision: 'c'.repeat(32) }).expect(409);
    await save(body).expect(409);
    await client()
      .delete(url + '/' + revision + '?market=BO')
      .set('actor', owner)
      .expect(404);
    await client()
      .get(url + '/' + next + '?market=BO')
      .set('actor', owner)
      .expect(200, edit.project);
    await client()
      .delete(url + '/' + next + '?market=BO')
      .set('actor', owner)
      .expect(204);
    await save(edit).expect(409);
  });

  it('rejects forged ownership, invalid geometry and unrecognized nested data', async () => {
    await save({ ...body, ownerId: other }).expect(400);
    await save({
      ...body,
      project: { ...project, room: { ...room, width: -1 } },
    }).expect(400);
    await save({
      ...body,
      project: { ...project, room: { ...room, secret: true } },
    }).expect(400);
    await save({ ...body, project: { ...project, items: [{}] } }).expect(400);
    await save({ ...body, project: { ...project, items: [null] } }).expect(400);
  });

  it('persists a large draft and can reverse the migration without removing users', async () => {
    const piece = {
      product: {
        id: 'chair',
        title: 'x'.repeat(500),
        price: 10,
        currencyCode: 'BOB',
      },
      position: [0, 0, 0],
      rotation: 0,
      locked: false,
      scale: 1,
    };
    await save({
      ...body,
      project: { ...project, name: '', items: Array(180).fill(piece) },
    }).expect(204);
    await migration.down(runner);
    expect((await db.query('SELECT * FROM users')).rows).toHaveLength(2);
    await migration.up(runner);
  });
});
