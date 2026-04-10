import type { FastifyInstance } from "fastify";
import { SubscriptionService } from "../services/subscriptionService.js";
import { 
  SubscribeSchema, 
  ConfirmSchema, 
} from "../schemas/subscriptionSchemas.js";
import type { SubscribeDTO, ConfirmDTO } from "../dtos/subscriptionDTOs.js";

const ERROR_MAP = {
  NOT_FOUND: { status: 404, message: "Repository not found" },
  RATE_LIMIT: { status: 429, message: "GitHub rate limit exceeded" },
  ALREADY_SUBSCRIBED: { status: 409, message: "Email already subscribed" },
  INVALID_TOKEN: { status: 404, message: "Token not found" },
};

export async function subscriptionRoutes(fastify: FastifyInstance) {
  
  fastify.post<SubscribeDTO>(
    "/subscribe",
    { schema: SubscribeSchema },
    async (request, reply) => {
      const { email, repo } = request.body;

      const result = await SubscriptionService.createSubscription(email, repo);

      if (!result.success) {
        const error = ERROR_MAP[result.reason as keyof typeof ERROR_MAP] || { status: 500, message: "Internal error" };
        return reply.status(error.status).send({ error: error.message });
      }

      return reply.status(200).send();
    }
  );

  fastify.get<ConfirmDTO>(
    "/confirm/:token",
    { schema: ConfirmSchema },
    async (request, reply) => {
      const { token } = request.params;

      const result = await SubscriptionService.confirmSubscription(token);

      if (!result.success) {
        return reply.status(404).send({ error: "Token not found" });
      }

      return reply.status(200).send();
    }
  );
}