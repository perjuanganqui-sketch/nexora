export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
  roleNames: string[];
  permissions: string[];
}

export interface AuthenticatedApiKey {
  id: string;
  userId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      apiKey?: AuthenticatedApiKey;
    }
  }
}
