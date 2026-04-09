export const SubscribeSchema = {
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
        pattern: '^[a-zA-Z0-9-._]+\\/[a-zA-Z0-9-._]+$',
        description: 'GitHub repository in owner/repo format',
        examples: ['owner/repo']
      }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        message: { type: 'string' }
      }
    },
    '4xx': {
      type: 'object',
      properties: { error: { type: 'string' } }
    },
    '5xx': {
      type: 'object',
      properties: { error: { type: 'string' } }
    }
  }
};