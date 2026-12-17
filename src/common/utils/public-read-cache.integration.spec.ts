import {
  ExecutionContext,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { Request } from 'express';
import type { Server } from 'node:http';
import request from 'supertest';
import { CategoriesController } from '../../modules/categories/categories.controller';
import { CategoriesService } from '../../modules/categories/categories.service';
import { Market } from '../../modules/markets/entities/market.entity';
import { MarketsController } from '../../modules/markets/markets.controller';
import { MarketsService } from '../../modules/markets/markets.service';
import { ProductsController } from '../../modules/products/products.controller';
import { ProductsService } from '../../modules/products/products.service';
import { UserRole } from '../enums/user-role.enum';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

describe('Storefront read cache headers (HTTP)', () => {
  let app: INestApplication<Server>;
  const catalogUrl = '/products?page=1&limit=10&marketCode=BO';
  const categoriesUrl = '/categories/selectable?locale=es-BO';
  const bootstrapUrl = '/markets/bootstrap?countryCode=BO';
  const origin = 'https://app.getmuvia.com';
  const products = { data: [], total: 0, page: 1, limit: 10 };
  const get = (url: string) => request(app.getHttpServer()).get(url);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [
        ProductsController,
        CategoriesController,
        MarketsController,
      ],
      providers: [
        MarketsService,
        {
          provide: getRepositoryToken(Market),
          useValue: {
            find: jest.fn().mockResolvedValue([
              {
                code: 'BO',
                isDefault: true,
                defaultLocale: 'es-BO',
                supportedLocales: ['es-BO'],
                timeZones: ['America/La_Paz'],
              },
              {
                code: 'PE',
                defaultLocale: 'es-PE',
                supportedLocales: ['es-PE'],
                timeZones: ['America/Lima'],
              },
            ] satisfies Partial<Market>[]),
          },
        },
        {
          provide: ProductsService,
          useValue: {
            findAll: jest.fn().mockResolvedValue(products),
            findBySeller: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: CategoriesService,
          useValue: { findSelectable: jest.fn().mockResolvedValue([]) },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          Object.assign(context.switchToHttp().getRequest<Request>(), {
            user: { id: 'seller-id', role: UserRole.VENDOR },
          });
          return true;
        },
      })
      .compile();

    app = module.createNestApplication<INestApplication<Server>>();
    app.enableCors({ origin: [origin], credentials: true });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('keeps the catalog payload and ETag while adding a 30-second public policy', async () => {
    const response = await get(catalogUrl)
      .set('Origin', origin)
      .expect(200, products)
      .expect('Cache-Control', 'public, max-age=30, must-revalidate')
      .expect('Access-Control-Allow-Origin', origin)
      .expect('Vary', 'Origin, Authorization, Cookie')
      .expect('ETag', /.+/);

    await get(catalogUrl)
      .set('If-None-Match', response.get('ETag'))
      .expect(304)
      .expect('Cache-Control', 'public, max-age=30, must-revalidate');
  });

  it('lets anonymous category reads revalidate in the background', async () => {
    await get(categoriesUrl)
      .expect(200, [])
      .expect('Cache-Control', 'public, max-age=30, stale-while-revalidate=30');
  });

  it('caches bootstrap when a valid explicit market takes precedence over geo headers', async () => {
    await get(bootstrapUrl)
      .set('CF-IPCountry', 'PE')
      .expect(200)
      .expect('Cache-Control', 'public, max-age=30, must-revalidate');
  });

  it.each(['/markets/bootstrap', '/markets/bootstrap?countryCode=ZZ'])(
    'keeps bootstrap private when there is no valid explicit market at %s',
    async (url) => {
      await get(url)
        .set('CF-IPCountry', 'PE')
        .expect(200)
        .expect('Cache-Control', 'private, no-store');
    },
  );

  describe.each([catalogUrl, categoriesUrl, bootstrapUrl])('%s', (url) => {
    it.each([
      ['Authorization', 'Bearer example'],
      ['Cookie', 'session=example'],
    ])('keeps responses private with %s', async (header, value) => {
      await get(url)
        .set(header, value)
        .expect(200)
        .expect('Cache-Control', 'private, no-store');
    });
  });

  it('keeps the seller catalog private', async () => {
    await get('/products/my-products')
      .expect(200, [])
      .expect('Cache-Control', 'private, no-store');
  });

  it('does not attach the public policy to an invalid catalog query', async () => {
    const response = await get('/products?limit=101').expect(400);
    expect(response.get('Cache-Control')).toBeUndefined();
  });
});
