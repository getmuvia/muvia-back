import {
  Controller,
  Get,
  Header,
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
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductFilterDto } from './dto/product-filter.dto';
import { CreateProductAssetDto } from './dto/create-product-asset.dto';
import { UpdateProductAssetDto } from './dto/update-product-asset.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import {
  READ_CACHE_CONTROL,
  setReadCacheControl,
} from '../../common/utils/public-read-cache';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  create(
    @CurrentUser('id') sellerId: string,
    @Body() createProductDto: CreateProductDto,
  ) {
    return this.productsService.create(sellerId, createProductDto);
  }

  @Get()
  async findAll(
    @Query() filterDto: ProductFilterDto,
    @Headers() headers: IncomingHttpHeaders,
    @Res({ passthrough: true }) response: Response,
  ) {
    const products = await this.productsService.findAll(filterDto);
    setReadCacheControl(response, headers);
    return products;
  }

  @Get('publication-market')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  getPublicationMarket(@CurrentUser('id') sellerId: string) {
    return this.productsService.getPublicationMarket(sellerId);
  }

  @Get('my-products')
  @Header('Cache-Control', READ_CACHE_CONTROL.private)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  findMyProducts(@CurrentUser('id') sellerId: string) {
    return this.productsService.findBySeller(sellerId);
  }

  @Get('search')
  findByKeywords(@Query('keywords') keywords: string) {
    const keywordArray = keywords.split(',').map((k) => k.trim());
    return this.productsService.findByKeywords(keywordArray);
  }

  @Get('category/:categoryId')
  findByCategory(@Param('categoryId', ParseUUIDPipe) categoryId: string) {
    return this.productsService.findByCategory(categoryId);
  }

  @Get('seller/:sellerId')
  findBySeller(@Param('sellerId', ParseUUIDPipe) sellerId: string) {
    return this.productsService.findBySeller(sellerId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') sellerId: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productsService.update(id, sellerId, updateProductDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') sellerId: string,
  ) {
    return this.productsService.remove(id, sellerId);
  }

  @Post(':id/assets')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  addAsset(
    @Param('id', ParseUUIDPipe) productId: string,
    @CurrentUser('id') sellerId: string,
    @Body() assetDto: CreateProductAssetDto,
  ) {
    return this.productsService.addAsset(productId, sellerId, assetDto);
  }

  @Delete(':id/assets/:assetId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  removeAsset(
    @Param('id', ParseUUIDPipe) productId: string,
    @Param('assetId', ParseUUIDPipe) assetId: string,
    @CurrentUser('id') sellerId: string,
  ) {
    return this.productsService.removeAsset(productId, assetId, sellerId);
  }

  @Patch(':id/assets/:assetId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  updateAsset(
    @Param('id', ParseUUIDPipe) productId: string,
    @Param('assetId', ParseUUIDPipe) assetId: string,
    @CurrentUser('id') sellerId: string,
    @Body() updateAssetDto: UpdateProductAssetDto,
  ) {
    return this.productsService.updateAsset(productId, assetId, sellerId, updateAssetDto);
  }

  @Patch(':id/assets/:assetId/primary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VENDOR)
  setPrimaryAsset(
    @Param('id', ParseUUIDPipe) productId: string,
    @Param('assetId', ParseUUIDPipe) assetId: string,
    @CurrentUser('id') sellerId: string,
  ) {
    return this.productsService.setPrimaryAsset(productId, assetId, sellerId);
  }
}
