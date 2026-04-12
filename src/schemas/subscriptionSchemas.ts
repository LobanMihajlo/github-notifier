export const SubscribeSchema = {
  tags: ['subscription'],
  summary: 'Subscribe to release notifications',
  description:
    'Subscribe an email to receive notifications about new releases of a GitHub repository. The repository is validated via GitHub API.',
  operationId: 'subscribe',
  body: {
    type: 'object',
    required: ['email', 'repo'],
    properties: {
      email: {
        type: 'string',
        format: 'email',
        description: 'Email address to subscribe',
        examples: ['developer@example.com'],
      },
      repo: {
        type: 'string',
        pattern: '^[a-zA-Z0-9-._]+/[a-zA-Z0-9-._]+$',
        description: 'GitHub repository in owner/repo format (e.g., golang/go)',
        examples: ['fastify/fastify'],
      },
    },
  },
  response: {
    200: {
      type: 'object',
      description: 'Subscription successful. Confirmation email sent.',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        repo: { type: 'string' },
        token: { type: 'string' },
        confirmed: { type: 'boolean' },
        last_seen_tag: { type: ['string', 'null'] },
      },
    },
    400: {
      type: 'object',
      description: 'Invalid input (e.g., invalid email/body)',
      properties: {
        error: { type: 'string', example: 'Bad Request' },
      },
    },
    404: {
      type: 'object',
      description: 'Repository not found on GitHub',
      properties: {
        error: { type: 'string', example: 'Repository not found' },
      },
    },
    409: {
      type: 'object',
      description: 'Email already subscribed to this repository',
      properties: {
        error: { type: 'string', example: 'Email already subscribed' },
      },
    },
    401: {
      type: 'object',
      description: 'Unauthorized',
      properties: {
        error: { type: 'string', example: 'Unauthorized' },
      },
    },
  },
};

export const ConfirmSchema = {
  tags: ['subscription'],
  summary: 'Confirm email subscription',
  description:
    'Confirms a subscription using the token sent in the confirmation email.',
  operationId: 'confirmSubscription',
  params: {
    type: 'object',
    required: ['token'],
    properties: {
      token: {
        type: 'string',
        description: 'Confirmation token',
        examples: ['575225d7-be47-4acd-9f68-fc143461b02d'],
      },
    },
  },
  response: {
    200: {
      type: 'object',
      description: 'Subscription confirmed successfully',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
    400: {
      type: 'object',
      description: 'Invalid token format',
      properties: {
        error: { type: 'string', example: 'Bad Request' },
      },
    },
    404: {
      type: 'object',
      description: 'Token not found',
      properties: {
        error: { type: 'string', example: 'Token not found' },
      },
    },
  },
};

export const UnsubscribeSchema = {
  tags: ['subscription'],
  summary: 'Unsubscribe from release notifications',
  description:
    'Unsubscribes an email from release notifications using the token sent in emails.',
  operationId: 'unsubscribe',
  params: {
    type: 'object',
    required: ['token'],
    properties: {
      token: {
        type: 'string',
        description: 'Unsubscribe token',
        examples: ['575225d7-be47-4acd-9f68-fc143461b02d'],
      },
    },
  },
  response: {
    200: {
      type: 'object',
      description: 'Unsubscribed successfully',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
    400: {
      type: 'object',
      description: 'Invalid token format',
      properties: {
        error: { type: 'string', example: 'Bad Request' },
      },
    },
    404: {
      type: 'object',
      description: 'Token not found',
      properties: {
        error: { type: 'string', example: 'Token not found' },
      },
    },
  },
};

export const GetSubscriptionsSchema = {
  tags: ['subscription'],
  summary: 'Get subscriptions for an email',
  description: 'Returns all active subscriptions for the given email address.',
  operationId: 'getSubscriptions',
  querystring: {
    type: 'object',
    required: ['email'],
    properties: {
      email: {
        type: 'string',
        format: 'email',
        description: 'Email address to look up subscriptions for',
        examples: ['developer@example.com'],
      },
    },
  },
  response: {
    200: {
      type: 'array',
      description: 'Successful operation - list of subscriptions returned',
      items: {
        type: 'object',
        properties: {
          email: {
            type: 'string',
            description: 'Email address',
          },
          repo: {
            type: 'string',
            description: 'GitHub repository in owner/repo format',
          },
          confirmed: {
            type: 'boolean',
            description: 'Whether the subscription is confirmed',
          },
          last_seen_tag: {
            type: ['string', 'null'],
            description: 'Last seen release tag for this repository',
          },
        },
      },
    },
    400: {
      type: 'object',
      description: 'Invalid email',
      properties: {
        error: { type: 'string', example: 'Bad Request' },
      },
    },
    401: {
      type: 'object',
      description: 'Unauthorized',
      properties: {
        error: { type: 'string', example: 'Unauthorized' },
      },
    },
  },
};
