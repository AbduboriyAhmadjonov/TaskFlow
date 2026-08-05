import { Request } from 'express';

/** Shape of the JWT body this API issues and verifies. */
export interface JwtPayload {
  sub: string;
  email: string;
  iat?: number;
  exp?: number;
}

/** What JwtStrategy.validate() attaches to the request. */
export interface AuthUser {
  sub: string;
  email: string;
}

export type AuthenticatedRequest = Request & { user: AuthUser };
