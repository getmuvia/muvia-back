import {
  Controller,
  Get,
  Headers,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseUUIDPipe,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { IncomingHttpHeaders } from 'node:http';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import {
  READ_CACHE_CONTROL,
  setReadCacheControl,
} from '../../common/utils/public-read-cache';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoriesService.create(createCategoryDto);
  }

  @Get()
  findAll() {
    return this.categoriesService.findAll();
  }

  @Get('roots')
  findRootCategories() {
    return this.categoriesService.findRootCategories();
  }

  @Get('selectable')
  async findSelectable(
    @Headers() headers: IncomingHttpHeaders,
    @Res({ passthrough: true }) response: Response,
    @Query('locale') locale?: string,
  ) {
    const categories = await this.categoriesService.findSelectable(locale);
    setReadCacheControl(
      response,
      headers,
      READ_CACHE_CONTROL.revalidateInBackground,
    );
    return categories;
  }

  @Get('level/:level')
  findByLevel(@Param('level') level: string) {
    return this.categoriesService.findByLevel(parseInt(level, 10));
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoriesService.findOne(id);
  }

  @Get(':id/tree')
  findWithSubcategories(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoriesService.findWithSubcategories(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, updateCategoryDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoriesService.remove(id);
  }
}
