export const SubscribeSchema = {
  description: 'Subscribe to GitHub repository release notifications',
  body: {
    type: 'object',
    required: ['email', 'repo'],
    properties: {
      email: { 
        type: 'string', 
        format: 'email', 
        examples: ['developer@example.com'] 
      },
      repo: { 
        type: 'string', 
        pattern: '^[a-zA-Z0-9-._]+/[a-zA-Z0-9-._]+$',
        description: 'GitHub repository in format "owner/repo"',
        examples: ['fastify/fastify']
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Confirmation email sent' }
      }
    }
  }
};

export const ConfirmSchema = {
  description: 'Confirm subscription using the token from email',
  params: {
    type: 'object',
    required: ['token'],
    properties: {
      token: { 
        type: 'string', 
        examples: ['575225d7-be47-4acd-9f68-fc143461b02d'] 
      }
    }
  }
};

export const UnsubscribeSchema = {
  description: 'Unsubscribe from notifications for a specific repository',
  params: {
    type: 'object',
    required: ['token'],
    properties: {
      token: { 
        type: 'string', 
        examples: ['575225d7-be47-4acd-9f68-fc143461b02d'] 
      }
    }
  }
};

export const GetSubscriptionsSchema = {
  description: 'Retrieve all subscriptions associated with an email',
  querystring: {
    type: 'object',
    required: ['email'],
    properties: {
      email: { 
        type: 'string', 
        format: 'email', 
        examples: ['developer@example.com'] 
      }
    }
  }
};