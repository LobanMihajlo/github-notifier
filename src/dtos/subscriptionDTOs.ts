export interface SubscribeDTO {
  Body: {
    email: string;
    repo: string;
  };
}

export interface ConfirmDTO {
  Params: {
    token: string;
  };
}

export interface GetSubscriptionsDTO {
  Querystring: {
    email: string;
  };
}

export interface UnsubscribeDTO {
  Params: {
    token: string;
  };
}
