import { RouteGenericInterface } from 'fastify';

export interface CookiePolicyBody {
  acceptance_datetime: Date;
  cookie_id: string;
}

export interface CookiePolicyParams {
  userId: string;
}

export interface CookiePolicyRoute extends RouteGenericInterface {
  Body: CookiePolicyBody[];
  Params: CookiePolicyParams;
}
