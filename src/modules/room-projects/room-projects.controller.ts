import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import {
  MarketQuery,
  ProjectRevision,
  SaveProjectDto,
} from './dto/project.dto';
import { RoomProjectsService } from './room-projects.service';

@Controller('room-projects')
@UseGuards(JwtAuthGuard)
export class RoomProjectsController {
  constructor(private readonly projects: RoomProjectsService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  list(@CurrentUser('id') owner: string, @Query() query: MarketQuery) {
    return this.projects.list(owner, query.market);
  }

  @Get(':revision')
  @Header('Cache-Control', 'private, no-store')
  read(
    @CurrentUser('id') owner: string,
    @Query() query: MarketQuery,
    @Param() params: ProjectRevision,
  ) {
    return this.projects.read(owner, query.market, params.revision);
  }

  @Put()
  @HttpCode(204)
  save(
    @CurrentUser('id') owner: string,
    @Query() query: MarketQuery,
    @Body() dto: SaveProjectDto,
  ) {
    return this.projects.save(owner, query.market, dto);
  }

  @Delete(':revision')
  @HttpCode(204)
  remove(
    @CurrentUser('id') owner: string,
    @Query() query: MarketQuery,
    @Param() params: ProjectRevision,
  ) {
    return this.projects.remove(owner, query.market, params.revision);
  }
}
