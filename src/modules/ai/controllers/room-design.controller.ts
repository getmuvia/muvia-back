import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { RoomDesignService } from '../services/room-design/room-design.service';
import { DesignRequest } from '../services/room-design/design.dto';

@Controller('ai/room-design')
@UseGuards(JwtAuthGuard)
export class RoomDesignController {
  constructor(private readonly designs: RoomDesignService) {}
  @Post()
  generate(@CurrentUser('id') userId: string, @Body() request: DesignRequest) {
    return this.designs.generate(userId, request);
  }
}
