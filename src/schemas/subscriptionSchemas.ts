export const SubscribeSchema = {
  body: {
    type: 'object',
    required: ['email', 'repo'],
    properties: {
      email: { type: 'string', format: 'email' },
      repo: { type: 'string' }
    }
  }
};

export const ConfirmSchema = {
  params: {
    type: 'object',
    required: ['token'],
    properties: {
      token: { type: 'string' }
    }
  }
};