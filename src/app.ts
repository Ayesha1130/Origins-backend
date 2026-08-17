import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { requestLogger } from './common/middleware/requestLogger';
import { errorHandler } from './common/middleware/errorHandler';
import { notFoundHandler } from './common/middleware/notFound';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import { checkoutController } from './modules/checkout/checkout.controller';
import { adminController } from './modules/admin/admin.controller';
import { uploadProductImageSchema } from './modules/admin/admin.dto';
import { requireAuth } from './common/middleware/authGuard';
import { requireAdmin } from './common/middleware/rolesGuard';
import { validate } from './common/middleware/validate';
import apiRoutes from './routes';

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin: env.corsAllowedOrigins,
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(requestLogger);

  // ---------------------------------------------------------------------
  // Stripe webhook: MUST receive the raw request body for signature
  // verification, so it is mounted BEFORE the global express.json() parser
  // and given its own express.raw() body parser.
  // ---------------------------------------------------------------------
  app.post(
    `${env.API_BASE_PATH}/checkout/webhook`,
    express.raw({ type: 'application/json' }),
    checkoutController.webhook,
  );

  // ---------------------------------------------------------------------
  // Admin product image upload: base64-encoded image bodies exceed the
  // global 1mb JSON limit below, so this route gets its own higher-limit
  // parser and is mounted before the global one — same reasoning as the
  // Stripe webhook above. requireAuth/requireAdmin only read the
  // Authorization header (see common/middleware/authGuard.ts), so running
  // before cookieParser() is fine.
  // ---------------------------------------------------------------------
  app.post(
    `${env.API_BASE_PATH}/admin/uploads/product-image`,
    express.json({ limit: '11mb' }),
    requireAuth,
    requireAdmin,
    validate({ body: uploadProductImageSchema }),
    adminController.uploadProductImage,
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.get('/health', (_req, res) => res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() }));

  app.use(env.API_BASE_PATH, apiRoutes);

  if (!env.isProduction) {
    try {
      const openapiDoc = YAML.load(path.join(__dirname, '..', 'docs', 'openapi.yaml'));
      app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDoc));
    } catch {
      // docs are optional — never let a missing/invalid spec crash the app
    }
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
