import { AddMarketExchangeRates1792281600000 } from './migrations/1792281600000-add-market-exchange-rates';
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Category } from '../modules/categories/entities/category.entity';
import { ProductAsset } from '../modules/products/entities/product-asset.entity';
import { Product } from '../modules/products/entities/product.entity';
import { User } from '../modules/users/entities/user.entity';
import { VendorProfile } from '../modules/users/entities/vendor-profile.entity';
import { VendorLocation } from '../modules/users/entities/vendor-location.entity';
import { Market } from '../modules/markets/entities/market.entity';
import { ProductListing } from '../modules/products/entities/product-listing.entity';
import { CategoryTranslation } from '../modules/categories/entities/category-translation.entity';
import { CategoryAlias } from '../modules/categories/entities/category-alias.entity';
import { CategoryRelation } from '../modules/categories/entities/category-relation.entity';
import { InitialSchema1787070000000 } from './migrations/1787070000000-initial-schema';
import { AddVirtualStagingQuota1788321600000 } from './migrations/1788321600000-add-virtual-staging-quota';
import { AddMarketsListingsAndTaxonomy1788880000000 } from './migrations/1788880000000-add-markets-listings-and-taxonomy';
import { AddProductEmbeddingModel1789747200000 } from './migrations/1789747200000-add-product-embedding-model';
import { AddProductEmbeddingContentVersion1790380800000 } from './migrations/1790380800000-add-product-embedding-content-version';
import { ProductEmbeddingJob } from '../modules/ai/entities/product-embedding-job.entity';
import { AddDurableEmbeddingJobs1790726400000 } from './migrations/1790726400000-add-durable-embedding-jobs';
import { AddProductSearchText1790726401000 } from './migrations/1790726401000-add-product-search-text';
import { AddProductCondition1791676800000 } from './migrations/1791676800000-add-product-condition';
import { AddVendorRepairs1791763200000 } from './migrations/1791763200000-add-vendor-repairs';
import { AddProductAvailability1794873600000 } from './migrations/1794873600000-add-product-availability';
import { Quotation } from '../modules/quotations/entities/quotation.entity';
import { AddProductQuotations1794956400000 } from './migrations/1794956400000-add-product-quotations';
import { RoomDesignQuota1795042800000 } from './migrations/1795042800000-room-design-quota';
import { RoomProject } from '../modules/room-projects/entities/room-project.entity';
import { RoomProjects1795129200000 } from './migrations/1795129200000-room-projects';

const host = process.env.DB_HOST;
const usesCloudSqlSocket = host?.startsWith('/');

export default new DataSource({
  type: 'postgres',
  host,
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl:
    process.env.NODE_ENV === 'production' && !usesCloudSqlSocket
      ? { rejectUnauthorized: false }
      : false,
  extra: usesCloudSqlSocket ? { socketPath: host } : undefined,
  entities: [
    User,
    VendorProfile,
    VendorLocation,
    Market,
    Category,
    CategoryTranslation,
    CategoryAlias,
    CategoryRelation,
    Product,
    ProductAsset,
    ProductListing,
    ProductEmbeddingJob,
    Quotation,
    RoomProject,
  ],
  migrations: [
    InitialSchema1787070000000,
    AddVirtualStagingQuota1788321600000,
    AddMarketsListingsAndTaxonomy1788880000000,
    AddProductEmbeddingModel1789747200000,
    AddProductEmbeddingContentVersion1790380800000,
    AddDurableEmbeddingJobs1790726400000,
    AddProductSearchText1790726401000,
    AddProductCondition1791676800000,
    AddVendorRepairs1791763200000,
    AddMarketExchangeRates1792281600000,
    AddProductAvailability1794873600000,
    AddProductQuotations1794956400000,
    RoomDesignQuota1795042800000,
    RoomProjects1795129200000,
  ],
  migrationsTableName: 'typeorm_migrations',
  synchronize: false,
});
