import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../../../products/entities/product.entity';
import {
  ROOM_DESIGNER,
  type RoomDesigner,
  type DesignContext,
} from '../../interfaces/room-designer.interface';
import { DesignRequest } from './design.dto';
import { validateProposal } from './validate-proposal';

@Injectable()
export class RoomDesignService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @Inject(ROOM_DESIGNER) private readonly designer: RoomDesigner,
    private readonly config: ConfigService,
  ) {}

  async generate(userId: string, request: DesignRequest) {
    const { room, existing, instruction, budget } = request;
    if (
      new Set(existing.map((p) => p.instanceId)).size !== existing.length ||
      room.openings.some(
        (o) =>
          o.width + o.offset >
            (['left', 'right'].includes(o.wall) ? room.depth : room.width) +
              1e-6 || o.height + o.sill > room.height + 1e-6,
      )
    )
      throw new BadRequestException('Invalid room');
    const catalog = await this.catalog(request);
    if (
      !catalog.length ||
      existing.some(
        (p) => p.locked && !catalog.some((c) => c.id === p.productId),
      )
    )
      throw new UnprocessableEntityException('No eligible layout');
    const remaining = await this.reserve(userId);
    const context: DesignContext = {
      room,
      existing,
      instruction,
      catalog,
      budget: budget ?? undefined,
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      let raw: unknown;
      try {
        raw = await this.designer.propose(context);
      } catch {
        throw new ServiceUnavailableException('Designer unavailable');
      }
      try {
        return {
          ...validateProposal(
            raw,
            { ...request, budget: context.budget ?? null },
            catalog,
          ),
          remaining,
        };
      } catch (error) {
        // A repair must not relax a spending limit extracted from the first instruction.
        if (
          raw &&
          typeof raw === 'object' &&
          'budget' in raw &&
          typeof raw.budget === 'number' &&
          Number.isFinite(raw.budget) &&
          raw.budget >= 0
        ) {
          context.budget = Math.min(context.budget ?? Infinity, raw.budget);
        }
        context.correction = {
          previous: raw,
          error: error instanceof Error ? error.message : 'Invalid layout',
        };
      }
    }
    throw new UnprocessableEntityException('No valid layout');
  }

  private async reserve(userId: string) {
    const limit = Number(this.config.get('ROOM_DESIGN_DAILY_LIMIT') ?? 10);
    if (!Number.isSafeInteger(limit) || limit < 1)
      throw new ServiceUnavailableException();
    const rows = await this.products.query<{ used: number }[]>(
      `
 INSERT INTO room_design_quota AS q (user_id,usage_day,used)
 VALUES ($1,(CURRENT_TIMESTAMP AT TIME ZONE 'America/La_Paz')::date,1)
 ON CONFLICT (user_id) DO UPDATE SET usage_day=excluded.usage_day,
 used=CASE WHEN q.usage_day=excluded.usage_day THEN q.used+1 ELSE 1 END
 WHERE q.usage_day<>excluded.usage_day OR q.used<$2 RETURNING used`,
      [userId, limit],
    );
    if (!rows.length)
      throw new HttpException(
        'Daily limit reached',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    return limit - rows[0].used;
  }

  private async catalog(request: DesignRequest) {
    const ids = request.existing.map((p) => p.productId);
    const query = this.products
      .createQueryBuilder('p')
      .innerJoinAndSelect(
        'p.listings',
        'l',
        'l.marketCode = :market AND l.isActive = true',
        { market: request.marketCode },
      )
      .innerJoin(
        'l.market',
        'm',
        'm.isActive = true AND m.currencyCode = l.currencyCode',
      )
      .where("(l.stock > 0 OR p.availabilityMode = 'MADE_TO_ORDER')")
      .andWhere(
        "EXISTS (SELECT 1 FROM product_assets a WHERE a.product_id=p.id AND a.type='model_3d' AND a.metadata->>'format' IN ('glb','gltf'))",
      )
      .orderBy('p.id', 'ASC')
      .limit(100);
    if (ids.length)
      query
        .orderBy('CASE WHEN p.id IN (:...ids) THEN 0 ELSE 1 END', 'ASC')
        .addOrderBy('p.id', 'ASC')
        .setParameter('ids', ids);
    const products = await query.getMany();
    return products.flatMap((p) => {
      const d = p.specifications?.dimensions;
      const unit = d?.unit?.toLowerCase() ?? 'cm';
      const factor =
        unit === 'cm' ? 0.01 : unit === 'm' ? 1 : unit === 'in' ? 0.0254 : 0;
      const listing = p.listings[0];
      if (
        !d ||
        !factor ||
        ![d.width, d.depth, d.height].every(
          (n) => Number.isFinite(Number(n)) && n > 0,
        ) ||
        !(Number(listing.price) >= 0)
      )
        return [];
      return [
        {
          id: p.id,
          title: p.title.slice(0, 120),
          price: Number(listing.price),
          currencyCode: listing.currencyCode,
          stock: p.availabilityMode === 'MADE_TO_ORDER' ? null : listing.stock,
          width: d.width * factor,
          height: d.height * factor,
          depth: d.depth * factor,
        },
      ];
    });
  }
}
