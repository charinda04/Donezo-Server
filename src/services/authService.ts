import { User } from '../generated/prisma';
import { 
  LoginCredentials, 
  RegisterData, 
  AuthResponse, 
  UpdateUserData,
  AuthenticatedUser 
} from '../types';
import { 
  hashPassword, 
  comparePassword, 
  generateToken, 
  ConflictError, 
  AuthenticationError, 
  NotFoundError 
} from '../utils';
import prisma from '../prisma';

export class AuthService {
  static async register(data: RegisterData): Promise<AuthResponse> {
    const { email, password, name, timezone } = data;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictError('An account with this email address already exists');
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        timezone: timezone || 'UTC',
      },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        timezone: true,
        karma: true,
        preferences: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
    });

    return {
      user,
      token,
    };
  }

  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { email, password } = credentials;

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        timezone: true,
        karma: true,
        preferences: true,
        password: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Check password
    const isPasswordValid = await comparePassword(password, user.password!);
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Remove password from user object
    const { password: _, ...userWithoutPassword } = user;

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
    });

    return {
      user: userWithoutPassword,
      token,
    };
  }

  static async getCurrentUser(userId: string): Promise<AuthenticatedUser> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        timezone: true,
        karma: true,
        preferences: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }

  static async updateUser(userId: string, data: UpdateUserData): Promise<AuthenticatedUser> {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        name: data.name,
        timezone: data.timezone,
        preferences: data.preferences,
      },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        timezone: true,
        karma: true,
        preferences: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }

  static async changePassword(
    userId: string, 
    currentPassword: string, 
    newPassword: string
  ): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });

    if (!user?.password) {
      throw new NotFoundError('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await comparePassword(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new AuthenticationError('Current password is incorrect');
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedNewPassword },
    });
  }
}