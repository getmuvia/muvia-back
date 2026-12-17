import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
  IsDefined,
  IsObject,
} from 'class-validator';

class Opening {
  @IsIn(['door', 'window']) kind: string;
  @IsIn(['left', 'right', 'front', 'back']) wall: string;
  @IsNumber() @Min(0) offset: number;
  @IsNumber() @Min(0) sill: number;
  @IsNumber() @Min(0.01) width: number;
  @IsNumber() @Min(0.01) height: number;
}
class Size {
  @IsNumber() @Min(0.001) @Max(100) width: number;
  @IsNumber() @Min(0.001) @Max(100) depth: number;
  @IsNumber() @Min(0.001) @Max(100) height: number;
}
class Room extends Size {
  @IsArray()
  @ArrayMaxSize(50)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => Opening)
  openings: Opening[];
}
class Transform {
  @IsUUID() productId: string;
  @IsNumber() @Min(-50) @Max(50) x: number;
  @IsNumber() @Min(-50) @Max(50) z: number;
  @IsNumber() @Min(-360) @Max(360) rotation: number;
}
class Existing extends Transform {
  @IsString() @Length(1, 100) instanceId: string;
  @IsBoolean() locked: boolean;
  @IsNumber() @Min(0) @Max(100) y: number;
  @IsDefined() @IsObject() @ValidateNested() @Type(() => Size) size: Size;
}
class Placement extends Transform {
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @Length(1, 100)
  instanceId: string | null;
}
class Budget {
  @ValidateIf((_, value) => value !== null)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  budget: number | null;
}
export class DesignRequest extends Budget {
  @Matches(/^[A-Z]{2}$/) marketCode: string;
  @IsString() @Length(1, 1500) @Matches(/\S/) instruction: string;
  @IsDefined() @IsObject() @ValidateNested() @Type(() => Room) room: Room;
  @IsArray()
  @ArrayMaxSize(30)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => Existing)
  existing: Existing[];
}
export class Proposal extends Budget {
  @IsString() @Length(1, 2000) explanation: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => Placement)
  placements: Placement[];
}
