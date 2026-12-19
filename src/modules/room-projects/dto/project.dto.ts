import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  Equals,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const revisionPattern = /^[0-9a-f]{32}$/;
const finishes = ['canvas', 'line', 'link', 'graphite'];
const present = (_: unknown, value: unknown) => value !== undefined;
const notNull = (_: unknown, value: unknown) => value !== null;

function Numeric(min = -500, max = 500) {
  return applyDecorators(IsNumber(), Min(min), Max(max));
}

function Nested(type: () => new () => object, limit?: number) {
  return applyDecorators(
    Type(type),
    ...(limit === undefined
      ? [IsObject()]
      : [IsArray(), ArrayMaxSize(limit), IsObject({ each: true })]),
    ValidateNested({ each: limit !== undefined }),
  );
}

class Point {
  @Numeric() x: number;
  @Numeric() z: number;
}

class MeasuredWall {
  @Nested(() => Point) a: Point;
  @Nested(() => Point) b: Point;
  @Numeric(0.001, 100) height: number;
  @ValidateIf(present) @IsBoolean() frameOnly?: boolean;
}

class Opening {
  @IsIn(['window', 'door']) kind: string;
  @IsIn(['left', 'right', 'front', 'back']) wall: string;
  @ValidateIf(present) @IsInt() @Min(0) @Max(255) edge?: number;
  @Numeric(0) offset: number;
  @Numeric(0) sill: number;
  @Numeric(0.1) width: number;
  @Numeric(0.1) height: number;
}

class ScanObject extends Point {
  @Numeric() y: number;
  @Numeric(-1000, 1000) yaw: number;
  @Numeric(Number.MIN_VALUE) width: number;
  @Numeric(Number.MIN_VALUE) height: number;
  @Numeric(Number.MIN_VALUE) depth: number;
  @Matches(/^[a-zA-Z]{1,40}$/) category: string;
  @IsBoolean() hidden: boolean;
}

class Room {
  @Numeric(1, 100) width: number;
  @Numeric(1, 100) height: number;
  @Numeric(1, 100) depth: number;
  @IsIn(finishes) floorColor: string;
  @IsIn(finishes) wallColor: string;
  @IsIn(['tile', 'plank', 'smooth']) floorType: string;
  @Nested(() => Opening, 100) openings: Opening[];
  @ValidateIf(present) @Nested(() => Point, 256) outline?: Point[];
  @ValidateIf(present)
  @Nested(() => MeasuredWall, 192)
  measuredWalls?: MeasuredWall[];
  @ValidateIf(present) @Nested(() => ScanObject, 256) scanned?: ScanObject[];
  @ValidateIf(present) @IsInt() @Min(0) @Max(320) omittedScanItems?: number;
}

class Product {
  @Matches(/^[a-zA-Z0-9_-]{1,128}$/) id: string;
  @Matches(/^[A-Z]{3}$/) currencyCode: string;
  @IsString() @MaxLength(500) title: string;
  @Numeric(0, Number.MAX_SAFE_INTEGER) price: number;
}

class Piece {
  @Nested(() => Product) product: Product;
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(3)
  @IsNumber({}, { each: true })
  @Min(-500, { each: true })
  @Max(500, { each: true })
  position: number[];
  @Numeric(-3600, 3600) rotation: number;
  @Numeric(0.001, 100) scale: number;
  @IsBoolean() locked: boolean;
}

export class ProjectDto {
  @Equals('muvia.project.v1') format: string;
  @IsString() @MaxLength(80) name: string;
  @Nested(() => Room) room: Room;
  @Nested(() => Room) original: Room;
  @Nested(() => Piece, 200) items: Piece[];
  @ValidateIf(notNull) @Numeric(0, Number.MAX_SAFE_INTEGER) budget:
    | number
    | null;
}

export class MarketQuery {
  @Matches(/^[A-Z]{2}$/) market: string;
}

export class ProjectRevision {
  @Matches(revisionPattern) revision: string;
}

export class SaveProjectDto extends ProjectRevision {
  @ValidateIf(notNull) @Matches(revisionPattern) base: string | null;
  @Nested(() => ProjectDto) project: ProjectDto;
}
