import { User } from '../generated/prisma';

export interface JwtPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  timezone: string;
  karma: number;
  preferences: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name?: string;
  timezone?: string;
}

export interface AuthResponse {
  user: AuthenticatedUser;
  token: string;
}

export interface UpdateUserData {
  name?: string;
  timezone?: string;
  preferences?: any;
}