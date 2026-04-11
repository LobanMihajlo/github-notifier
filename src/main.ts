import Fastify from 'fastify';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUI from '@fastify/swagger-ui';
import 'dotenv/config';
import { subscriptionRoutes } from './routers/subscriptionRouter.js';
import { ScannerService } from './services/scannerService.js';

const fastify = Fastify({
    logger: true
});

await fastify.register(fastifySwagger, {
  openapi: {
    openapi: '3.0.0',
    info: {
      title: 'GitHub Release Notification API',
      description:
        'GitHub Release Notification API that allows users to subscribe to email notifications about new releases of a chosen GitHub repository.',
      version: '1.0.0'
    },
    servers: [
      {
        url: 'http://localhost:3000/api',
        description: 'Local development server'
      }
    ],
    tags: [
      {
        name: 'subscription',
        description: 'Subscription management operations'
      }
    ],
    components: {
      securitySchemes: {
        apiKey: {
          type: 'apiKey',
          name: 'X-API-KEY',
          in: 'header'
        }
      }
    },
    security: [
      { apiKey: [] }
    ]
  }
});

await fastify.register(fastifySwaggerUI, {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: false
  },
  staticCSP: true,
  transformStaticCSP: (header) => header
});

fastify.addHook('onRequest', async (request, reply) => {
  const path = request.url;
  const isDocsRoute =
    path === '/docs' ||
    path === '/docs/' ||
    path.startsWith('/docs/');
  const isPublicTokenRoute =
    path.startsWith('/api/confirm/') ||
    path.startsWith('/api/unsubscribe/');

  if (isDocsRoute || isPublicTokenRoute) {
    return;
  }

  const incoming = request.headers['x-api-key'];
  const providedKey = Array.isArray(incoming) ? incoming[0] : incoming;

  if (!providedKey || providedKey !== process.env.API_KEY) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }
});

await fastify.register(subscriptionRoutes, { prefix: '/api' });

const start = async () => {
  try {
    if (!process.env.API_KEY) {
      throw new Error('API_KEY is not configured');
    }

    await fastify.ready();

    ScannerService.init();
    
    const port = Number(process.env.PORT) || 3000;
    await fastify.listen({ port, host: '0.0.0.0' });
    
    console.log(`
    API: http://localhost:${port}
    Swagger: http://localhost:${port}/docs
    `);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();