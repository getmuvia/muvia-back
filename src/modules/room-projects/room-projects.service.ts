import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MarketsService } from '../markets/markets.service';
import { RoomProject } from './entities/room-project.entity';
import { SaveProjectDto } from './dto/project.dto';

@Injectable()
export class RoomProjectsService {
  constructor(
    @InjectRepository(RoomProject)
    private readonly projects: Repository<RoomProject>,
    private readonly markets: MarketsService,
  ) {}

  async list(ownerId: string, market: string) {
    await this.markets.requireActive(market);
    return this.projects.find({
      select: { name: true, revision: true },
      where: { ownerId, market },
      order: { updatedAt: 'DESC', name: 'ASC' },
    });
  }

  async read(ownerId: string, market: string, revision: string) {
    await this.markets.requireActive(market);
    const entry = await this.projects.findOneBy({ ownerId, market, revision });
    if (!entry) throw new NotFoundException();
    return entry.project;
  }

  async save(
    ownerId: string,
    market: string,
    { project, revision, base }: SaveProjectDto,
  ) {
    const country = await this.markets.requireActive(market);
    if (
      revision === base ||
      project.name !== project.name.trim() ||
      project.items.some(
        (item) => item.product.currencyCode !== country.currencyCode,
      )
    ) {
      throw new BadRequestException();
    }
    const json = JSON.stringify(project);
    if (Buffer.byteLength(json) > 1_000_000)
      throw new PayloadTooLargeException();
    // Never recreate a deleted project from an outdated update. A retry of
    // the same revision is safe even if the first response was lost.
    const rows = await this.projects.query<{ saved: boolean }[]>(
      `WITH saved AS (
        ${
          base === null
            ? 'INSERT INTO room_projects(owner_id, market, name, revision, project) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT DO NOTHING'
            : 'UPDATE room_projects SET revision = $4, project = $5::jsonb, updated_at = now() WHERE owner_id = $1 AND market = $2 AND name = $3 AND revision = $6'
        }
        RETURNING revision
      )
      SELECT EXISTS (SELECT 1 FROM saved) OR EXISTS (
        SELECT 1 FROM room_projects WHERE owner_id = $1 AND market = $2 AND name = $3 AND revision = $4 AND project = $5::jsonb
      ) AS saved`,
      [
        ownerId,
        market,
        project.name,
        revision,
        json,
        ...(base === null ? [] : [base]),
      ],
    );
    if (!rows[0].saved) throw new ConflictException();
  }

  async remove(ownerId: string, market: string, revision: string) {
    await this.markets.requireActive(market);
    const result = await this.projects.delete({ ownerId, market, revision });
    if (!result.affected) throw new NotFoundException();
  }
}
