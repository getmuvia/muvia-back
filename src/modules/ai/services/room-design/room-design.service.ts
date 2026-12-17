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
import { VectorService } from '../vector/vector.service';
import { PRODUCT_EMBEDDING_CONTENT_VERSION } from '../../constants/ai.constants';
import { AI_ENV_KEYS } from '../../../../config/ai.config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../../../products/entities/product.entity';
import {
  ROOM_DESIGNER,
  type RoomDesigner,
  type DesignContext,
} from '../../interfaces/room-designer.interface';
import { DesignRequest } from './design.dto';
import { DesignError } from './design-error';
import { validateProposal } from './validate-proposal';

@Injectable()
export class RoomDesignService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @Inject(ROOM_DESIGNER) private readonly designer: RoomDesigner,
    private readonly config: ConfigService,
    private readonly vectors: VectorService,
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
    const query = this.candidates(request);
    const products = await query.limit(101).getMany();
    let catalog = this.catalog(products.slice(0, 100));
    if (!catalog.length && products.length <= 100)
      throw new UnprocessableEntityException('ROOM_CATALOG');
    if (
      existing.some(
        (p) => p.locked && !catalog.some((c) => c.id === p.productId),
      )
    )
      throw new UnprocessableEntityException('ROOM_LOCKED');
    const remaining = await this.reserve(userId);
    // Small catalogs fit the prompt without an additional paid retrieval call.
    if (products.length > 100 && this.vectors.isAvailable()) {
      const vector = await this.vectors
        .generateEmbedding(instruction, 'RETRIEVAL_QUERY')
        .catch(() => null);
      if (vector) {
        const ranked = await query
          .addOrderBy(
            'CASE WHEN p.embedding_model = :model AND p.embedding_revision = p.search_revision AND p.embedding_content_version = :version THEN p.embedding <=> CAST(:vector AS vector) END',
            'ASC',
            'NULLS LAST',
          )
          .setParameters({
            model: this.config.getOrThrow(AI_ENV_KEYS.embeddingModel),
            version: PRODUCT_EMBEDDING_CONTENT_VERSION,
            vector: JSON.stringify(vector),
          })
          .addOrderBy('p.id', 'ASC')
          .limit(100)
          .getMany();
        catalog = this.catalog(ranked);
      }
    }
    if (!catalog.length) throw new UnprocessableEntityException('ROOM_CATALOG');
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
        if (attempt === 1)
          throw new UnprocessableEntityException(
            error instanceof DesignError ? error.reason : 'ROOM_PROPOSAL',
          );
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
    throw new UnprocessableEntityException('ROOM_PROPOSAL');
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

  private candidates(request: DesignRequest) {
    const ids = request.existing.map((p) => p.productId);
    const query = this.products
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'category')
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
      .andWhere("p.specifications -> 'dimensions' IS NOT NULL");
    if (ids.length)
      query
        .orderBy('CASE WHEN p.id IN (:...ids) THEN 0 ELSE 1 END', 'ASC')
        .setParameter('ids', ids);
    return query;
  }

  private catalog(products: Product[]) {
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
          category: p.category?.name,
          description: p.description?.slice(0, 240),
          material: p.specifications.material,
          color: p.specifications.color,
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
