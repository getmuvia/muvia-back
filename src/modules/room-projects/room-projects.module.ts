import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MarketsModule } from '../markets/markets.module';
import { RoomProject } from './entities/room-project.entity';
import { RoomProjectsController } from './room-projects.controller';
import { RoomProjectsService } from './room-projects.service';

@Module({
  imports: [TypeOrmModule.forFeature([RoomProject]), MarketsModule],
  controllers: [RoomProjectsController],
  providers: [RoomProjectsService],
})
export class RoomProjectsModule {}
