import { PartialType } from '@nestjs/mapped-types';
import { CreateVendorProfileDto } from './create-vendor-profile.dto';
import {
  ArrayUnique,
  IsString,
  IsOptional,
  IsUUID,
  IsUrl,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SocialLinkDto {
  @IsOptional()
  @IsUUID('4')
  id?: string;

  @IsString()
  name: string;

  @IsUrl()
  url: string;

  @IsString()
  icon: string;
}

export class UpdateVendorProfileDto extends PartialType(
  CreateVendorProfileDto,
  {
    skipNullProperties: false,
  },
) {
  @IsUrl({}, { message: 'Cover image must be a valid URL' })
  @IsOptional()
  coverImage?: string;

  @IsString()
  @MaxLength(150, { message: 'About me must be at most 150 characters' })
  @IsOptional()
  aboutMe?: string;

  @IsOptional()
  @ArrayUnique((link: SocialLinkDto | null) => link?.id ?? link)
  @ValidateNested({ each: true })
  @Type(() => SocialLinkDto)
  socialLinks?: SocialLinkDto[];
}
