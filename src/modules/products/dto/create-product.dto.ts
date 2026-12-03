import {
  IsString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsNumber,
  IsInt,
  IsPositive,
  IsArray,
  IsObject,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateProductAssetDto } from './create-product-asset.dto';
import { ProductCondition } from '../enums/product-condition.enum';
import { ProductAvailabilityDto } from './product-availability.dto';

export class CreateProductDto extends ProductAvailabilityDto {
  @IsEnum(ProductCondition, {
    message: 'Product condition must be NEW or USED',
  })
  condition: ProductCondition = ProductCondition.NEW;

  @IsString()
  @IsNotEmpty({ message: 'Product title is required' })
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive({ message: 'Price must be a positive number' })
  price: number;

  @IsOptional()
  @Matches(/^[A-Z]{3}$/)
  currencyCode?: string;

  @IsInt()
  @Min(0, { message: 'Stock cannot be negative' })
  @IsOptional()
  stock?: number;

  @IsUUID('4', { message: 'Category ID must be a valid UUID' })
  @IsOptional()
  categoryId?: string;

  @IsObject()
  @IsOptional()
  specifications?: Record<string, unknown>;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  keywords?: string[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductAssetDto)
  @IsOptional()
  assets?: CreateProductAssetDto[];
}
