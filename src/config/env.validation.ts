import * as Joi from 'joi';
import { AI_DEVELOPMENT_DEFAULTS, AI_RUNTIME_SETTINGS } from './ai.config';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),
  CORS_ALLOWED_ORIGINS: Joi.string().optional(),

  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().default(5432),
  DB_USERNAME: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_NAME: Joi.string().required(),

  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRATION: Joi.string().default('24h'),
  JWT_ISSUER: Joi.string().default('muvia-api'),
  JWT_AUDIENCE: Joi.string().default('muvia-client'),
  PUBLIC_REGISTRATION_ENABLED: Joi.boolean().default(false),

  GOOGLE_STORAGE_BUCKET: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  GOOGLE_AI_STORAGE_BUCKET: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),

  // Google Cloud Platform - Vertex AI
  GCP_PROJECT_ID: Joi.string()
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.optional(),
    })
    .when('EMBEDDING_TASKS_ENABLED', { is: true, then: Joi.required() }),
  GCP_LOCATION: Joi.string()
    .trim()
    .min(1)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.string().default(AI_DEVELOPMENT_DEFAULTS.visionLocation),
    }),
  ROOM_DESIGN_DAILY_LIMIT: Joi.number().integer().min(1).max(1000).default(10),
  ROOM_DESIGN_MODEL: Joi.string().trim().optional(),
  GCP_GEMINI_MODEL: Joi.string()
    .trim()
    .min(1)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.string().default(AI_DEVELOPMENT_DEFAULTS.visionModel),
    }),
  GCP_IMAGEN_LOCATION: Joi.string()
    .trim()
    .min(1)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.string().default(AI_DEVELOPMENT_DEFAULTS.imageLocation),
    }),
  GCP_IMAGEN_MODEL: Joi.string()
    .trim()
    .min(1)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.string().default(AI_DEVELOPMENT_DEFAULTS.imageModel),
    }),
  GCP_EMBEDDING_LOCATION: Joi.string()
    .trim()
    .min(1)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.string().default(
        AI_DEVELOPMENT_DEFAULTS.embeddingLocation,
      ),
    }),
  GCP_EMBEDDING_MODEL: Joi.string()
    .trim()
    .min(1)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.string().default(AI_DEVELOPMENT_DEFAULTS.embeddingModel),
    }),
  GCP_SEARCH_INTENT_LOCATION: Joi.string()
    .trim()
    .min(1)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.string().default(
        AI_DEVELOPMENT_DEFAULTS.searchIntentLocation,
      ),
    }),
  GCP_SEARCH_INTENT_MODEL: Joi.string()
    .trim()
    .min(1)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.required(),
      otherwise: Joi.string().default(
        AI_DEVELOPMENT_DEFAULTS.searchIntentModel,
      ),
    }),
  SEARCH_INTENT_AI_ENABLED: Joi.boolean().default(true),
  SEARCH_INTENT_TIMEOUT_MS: Joi.number()
    .integer()
    .min(500)
    .max(10_000)
    .default(AI_RUNTIME_SETTINGS.searchIntentTimeoutMs),
  GCP_3D_LOCATION: Joi.string().default('us-central1'),
  GCP_3D_WORKER_IMAGE_URI: Joi.string().optional(),
  EMBEDDING_TASKS_ENABLED: Joi.boolean().default(false),
  EMBEDDING_TASKS_LOCATION: Joi.string().trim().min(1).default('us-central1'),
  EMBEDDING_TASKS_QUEUE: Joi.string()
    .trim()
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .when('EMBEDDING_TASKS_ENABLED', {
      is: true,
      then: Joi.required(),
      otherwise: Joi.optional().allow(''),
    }),
  EMBEDDING_TASKS_TARGET_URL: Joi.string()
    .uri({ scheme: ['https'] })
    .pattern(/^https:\/\/[^/?#]+$/)
    .when('EMBEDDING_TASKS_ENABLED', {
      is: true,
      then: Joi.required(),
      otherwise: Joi.optional().allow(''),
    }),
  EMBEDDING_TASKS_SERVICE_ACCOUNT: Joi.string()
    .email()
    .pattern(/^[^@\s]+@[^@\s]+\.iam\.gserviceaccount\.com$/)
    .when('EMBEDDING_TASKS_ENABLED', {
      is: true,
      then: Joi.required(),
      otherwise: Joi.optional().allow(''),
    }),
});
