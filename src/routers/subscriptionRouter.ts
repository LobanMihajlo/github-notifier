import type { FastifyInstance } from 'fastify';
import { SubscriptionService } from '../services/subscriptionService.js';
import {
  SubscribeSchema,
  ConfirmSchema,
  UnsubscribeSchema,
  GetSubscriptionsSchema,
} from '../schemas/subscriptionSchemas.js';
import type {
  SubscribeDTO,
  ConfirmDTO,
  UnsubscribeDTO,
  GetSubscriptionsDTO,
} from '../dtos/subscriptionDTOs.js';

const ERROR_MAP = {
  NOT_FOUND: { status: 404, message: 'Repository not found' },
  RATE_LIMIT: { status: 429, message: 'GitHub rate limit exceeded' },
  ALREADY_SUBSCRIBED: { status: 409, message: 'Email already subscribed' },
  INVALID_TOKEN: { status: 404, message: 'Token not found' },
};

const handleResult = (result: any, reply: any) => {
  if (result.success) {
    return reply.status(200).send(result.data);
  }

  const reason = result.reason as keyof typeof ERROR_MAP;

  const { status, message } = ERROR_MAP[reason] || {
    status: 500,
    message: 'Internal Error',
  };
  return reply.status(status).send({ error: message });
};

export async function subscriptionRoutes(fastify: FastifyInstance) {
  fastify.post<SubscribeDTO>(
    '/subscribe',
    { schema: SubscribeSchema },
    async (request, reply) => {
      const { email, repo } = request.body;

      const result = await SubscriptionService.createSubscription(email, repo);

      return handleResult(result, reply);
    },
  );

  fastify.get<ConfirmDTO>(
    '/confirm/:token',
    { schema: ConfirmSchema },
    async (request, reply) => {
      const { token } = request.params;

      const result = await SubscriptionService.confirmSubscription(token);

      return handleResult(result, reply);
    },
  );

  fastify.get<UnsubscribeDTO>(
    '/unsubscribe/:token',
    { schema: UnsubscribeSchema },
    async (request, reply) => {
      const result = await SubscriptionService.unsubscribe(
        request.params.token,
      );
      return handleResult(result, reply);
    },
  );

  fastify.get<GetSubscriptionsDTO>(
    '/subscriptions',
    { schema: GetSubscriptionsSchema },
    async (request, reply) => {
      const subscriptions = await SubscriptionService.getSubscriptionsByEmail(
        request.query.email,
      );
      return handleResult({ success: true, data: subscriptions }, reply);
    },
  );
}
