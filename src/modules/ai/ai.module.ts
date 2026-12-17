import { Module } from '@nestjs/common';
import { ROOM_DESIGNER } from './interfaces/room-designer.interface';
import { GeminiRoomDesigner } from './providers/google/gemini-room-designer.provider';
import { RoomDesignService } from './services/room-design/room-design.service';
import { RoomDesignController } from './controllers/room-design.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '../products/entities/product.entity';
import { User } from '../users/entities/user.entity';

// Core utilities
import { RetryService } from './core/retry';
import { ImageResolverService } from './core/image';

// Repository
import { ProductEmbeddingRepository } from './repositories/product-embedding.repository';
import { ProductEmbeddingJob } from './entities/product-embedding-job.entity';
import { EmbeddingJobsController } from './controllers/embedding-jobs.controller';
import { EmbeddingTaskAuthGuard } from './guards/embedding-task-auth.guard';
import { CloudTasksEmbeddingQueue } from './providers/google/cloud-tasks-embedding.queue';
import { EMBEDDING_TASK_QUEUE } from './interfaces/embedding-task-queue.interface';

// Services
import { VectorService } from './services/vector/vector.service';
import { EmbeddingService } from './services/embedding/embedding.service';
import { VirtualStagingService } from './services/virtual-staging/virtual-staging.service';
import { VirtualStagingStorageService } from './services/virtual-staging/virtual-staging-storage.service';

// Controllers
import { EmbeddingController } from './controllers/embedding.controller';
import { VirtualStagingController } from './controllers/virtual-staging.controller';

// Ports (Interfaces)
import { VISION_PROVIDER } from './interfaces/vision-provider.interface';
import { IMAGE_GENERATOR } from './interfaces/image-generator.interface';
import { SCAN_3D_PROVIDER } from './interfaces/scan-3d-provider.interface';
import { EMBEDDING_PROVIDER } from './interfaces/embedding-provider.interface';

import { Vertex3DProvider } from './providers/google/vertex-3d.provider';
import { Scan3dService } from './services/scan-3d/scan-3d.service';
import { Scan3dController } from './controllers/scan-3d.controller';
import {
  GeminiVisionProvider,
  GeminiImageProvider,
  VertexEmbeddingProvider,
} from './providers/google';

/**
 * AI Module - Semantic search, embeddings, and virtual staging.
 *
 * Architecture:
 * - Ports & Adapters pattern for AI providers (Vision, Image Generation)
 * - VectorService: Vertex AI embeddings
 * - ProductEmbeddingRepository: embedding persistence
 * - EmbeddingService: Embedding orchestration
 * - VirtualStagingService: Room staging orchestration (provider-agnostic)
 *
 * To change AI providers, modify the useClass in the providers array.
 */
@Module({
  imports: [TypeOrmModule.forFeature([Product, User, ProductEmbeddingJob])],

  controllers: [
    RoomDesignController,
    EmbeddingController,
    EmbeddingJobsController,
    VirtualStagingController,
    Scan3dController,
  ],

  providers: [
    RoomDesignService,
    { provide: ROOM_DESIGNER, useClass: GeminiRoomDesigner },
    RetryService,
    ImageResolverService,

    ProductEmbeddingRepository,

    VectorService,
    EmbeddingService,
    EmbeddingTaskAuthGuard,
    { provide: EMBEDDING_TASK_QUEUE, useClass: CloudTasksEmbeddingQueue },
    Scan3dService,

    {
      provide: VISION_PROVIDER,
      useClass: GeminiVisionProvider,
    },
    {
      provide: IMAGE_GENERATOR,
      useClass: GeminiImageProvider,
    },
    {
      provide: SCAN_3D_PROVIDER,
      useClass: Vertex3DProvider,
    },
    {
      provide: EMBEDDING_PROVIDER,
      useClass: VertexEmbeddingProvider,
    },

    VirtualStagingService,
    VirtualStagingStorageService,
  ],

  exports: [EmbeddingService, VectorService],
})
export class AiModule {}
