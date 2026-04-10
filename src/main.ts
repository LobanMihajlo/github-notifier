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
      title: 'GitHub Notifier API',
      description: 'Service for subscribing to email notifications about new GitHub repository releases',
      version: '1.0.0'
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Local development server'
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
    }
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

await fastify.register(subscriptionRoutes, { prefix: '/api' });

const start = async () => {
  try {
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