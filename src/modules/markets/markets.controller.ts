import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import type { IncomingHttpHeaders } from 'node:http';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import {
  READ_CACHE_CONTROL,
  setReadCacheControl,
} from '../../common/utils/public-read-cache';
import { UpdateExchangeRateDto } from './dto/update-exchange-rate.dto';
import { MarketsService } from './markets.service';
import { StorefrontContextDto } from './dto/storefront-context.dto';

@Controller('markets')
export class MarketsController {
  constructor(private readonly marketsService: MarketsService) {}

  @Patch(':code/exchange-rates')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  updateExchangeRate(
    @Param('code') code: string,
    @Body() dto: UpdateExchangeRateDto,
  ) {
    return this.marketsService.updateExchangeRate(code, dto);
  }

  @Get()
  findActive() {
    return this.marketsService.findActive();
  }

  @Get('context')
  context(
    @Query() dto: StorefrontContextDto,
    @Headers() headers: Record<string, string | string[] | undefined>,
  ) {
    return this.marketsService.resolveContext(dto, headers);
  }

  @Get('bootstrap')
  async bootstrap(
    @Query() dto: StorefrontContextDto,
    @Headers() headers: IncomingHttpHeaders,
    @Res({ passthrough: true }) response: Response,
  ) {
    const bootstrap = await this.marketsService.storefrontBootstrap(
      dto,
      headers,
    );
    setReadCacheControl(
      response,
      headers,
      bootstrap.context.source === 'selection'
        ? READ_CACHE_CONTROL.public
        : READ_CACHE_CONTROL.private,
    );
    return bootstrap;
  }
}
