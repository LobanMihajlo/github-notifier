import type { FastifyInstance } from "fastify";
import { SubscriptionService } from "../services/subscriptionService.js";
import { SubscribeSchema } from "../dto/subscribeRequest.js";

const ERROR_MAP = {
  NOT_FOUND: { status: 404, message: 'Repository not found' },
  RATE_LIMIT: { status: 429, message: 'GitHub rate limit exceeded' },
  ALREADY_SUBSCRIBED: { status: 409, message: 'You are already subscribed' },
};

export async function subscriptionRoutes(fastify: FastifyInstance) {
  
  fastify.post('/subscribe', { schema: SubscribeSchema }, async (request, reply) => {
    const { email, repo } = request.body as any;
    
    const result = await SubscriptionService.createSubscription(email, repo);

    if (!result.success) {
      const reason = result.reason as keyof typeof ERROR_MAP;
      const error = ERROR_MAP[reason] ?? { status: 500, message: 'Internal server error' };
      return reply.status(error.status).send({ error: error.message });
    }

    return reply.status(201).send({ 
      message: 'Success! Please confirm your subscription via email.' 
    });
  });
}