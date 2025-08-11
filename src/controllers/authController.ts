import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
import { AuthService } from '../services/authService';
import { sendSuccess, sendError, AuthenticationError, ValidationError } from '../utils';

export class AuthController {
  static async register(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { email, password, name, timezone } = req.body;
      
      // Additional validation
      if (!email?.trim()) {
        return sendError(res, 'Email is required', 400);
      }
      
      if (!password || password.length < 6) {
        return sendError(res, 'Password must be at least 6 characters long', 400);
      }

      const result = await AuthService.register(req.body);
      sendSuccess(res, result, 'Account created successfully! Welcome to Donezo.', 201);
    } catch (error: any) {
      // Handle specific errors
      if (error.message?.includes('already exists')) {
        return sendError(res, 'An account with this email already exists. Please try logging in instead.', 409);
      }
      
      if (error.message?.includes('invalid email')) {
        return sendError(res, 'Please enter a valid email address.', 400);
      }
      
      next(error);
    }
  }

  static async login(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      
      // Additional validation
      if (!email?.trim()) {
        return sendError(res, 'Email is required to log in', 400);
      }
      
      if (!password?.trim()) {
        return sendError(res, 'Password is required to log in', 400);
      }

      const result = await AuthService.login(req.body);
      sendSuccess(res, result, `Welcome back! You're now logged in.`);
    } catch (error: any) {
      // Handle authentication errors with user-friendly messages
      if (error instanceof AuthenticationError || error.message?.includes('Invalid')) {
        return sendError(res, 'Invalid email or password. Please check your credentials and try again.', 401);
      }
      
      if (error.message?.includes('not found')) {
        return sendError(res, 'No account found with this email. Please register first or check your email address.', 404);
      }
      
      next(error);
    }
  }

  static async logout(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      sendSuccess(res, null, 'You have been logged out successfully');
    } catch (error) {
      next(error);
    }
  }

  static async getCurrentUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to access your profile.', 401);
      }
      
      const user = await AuthService.getCurrentUser(req.user.id);
      sendSuccess(res, user, 'Profile retrieved successfully');
    } catch (error: any) {
      if (error.message?.includes('not found')) {
        return sendError(res, 'User account not found. Please log in again.', 404);
      }
      
      next(error);
    }
  }

  static async updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to update your profile.', 401);
      }

      // Validate update data
      const { name, timezone, preferences } = req.body;
      
      if (name !== undefined && (!name || !name.trim())) {
        return sendError(res, 'Name cannot be empty if provided', 400);
      }
      
      if (timezone !== undefined && !timezone.trim()) {
        return sendError(res, 'Timezone cannot be empty if provided', 400);
      }

      const user = await AuthService.updateUser(req.user.id, req.body);
      sendSuccess(res, user, 'Your profile has been updated successfully');
    } catch (error: any) {
      if (error.message?.includes('not found')) {
        return sendError(res, 'User account not found. Please log in again.', 404);
      }
      
      if (error.message?.includes('validation')) {
        return sendError(res, 'Invalid profile data provided. Please check your information.', 400);
      }
      
      next(error);
    }
  }

  static async changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to change your password.', 401);
      }

      const { currentPassword, newPassword } = req.body;
      
      // Additional validation
      if (!currentPassword?.trim()) {
        return sendError(res, 'Current password is required', 400);
      }
      
      if (!newPassword || newPassword.length < 6) {
        return sendError(res, 'New password must be at least 6 characters long', 400);
      }
      
      if (currentPassword === newPassword) {
        return sendError(res, 'New password must be different from your current password', 400);
      }

      await AuthService.changePassword(req.user.id, currentPassword, newPassword);
      sendSuccess(res, null, 'Your password has been changed successfully. Please use your new password for future logins.');
    } catch (error: any) {
      if (error instanceof AuthenticationError || error.message?.includes('incorrect')) {
        return sendError(res, 'Current password is incorrect. Please try again.', 400);
      }
      
      if (error.message?.includes('not found')) {
        return sendError(res, 'User account not found. Please log in again.', 404);
      }
      
      next(error);
    }
  }
}