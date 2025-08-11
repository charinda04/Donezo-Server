import { Request, Response, NextFunction } from 'express';
import { AppError, sendError } from '../utils';

export const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  // Handle custom app errors
  if (error instanceof AppError) {
    return sendError(res, error.message, error.statusCode, error.errors);
  }

  // Handle Prisma errors
  if (error.name === 'PrismaClientKnownRequestError') {
    const prismaError = error as any;
    
    switch (prismaError.code) {
      case 'P2002':
        // Unique constraint violation
        const field = prismaError.meta?.target?.[0] || 'field';
        return sendError(res, `${field} already exists`, 409);
      
      case 'P2025':
        // Record not found
        return sendError(res, 'Resource not found', 404);
      
      case 'P2003':
        // Foreign key constraint violation
        return sendError(res, 'Invalid reference to related resource', 400);
      
      case 'P2014':
        // Required relation violation
        return sendError(res, 'Required relation missing', 400);
      
      default:
        console.error('Prisma error:', error);
        return sendError(res, 'Database error occurred', 500);
    }
  }

  // Handle JWT errors
  if (error.name === 'JsonWebTokenError') {
    return sendError(res, 'Invalid token', 401);
  }

  if (error.name === 'TokenExpiredError') {
    return sendError(res, 'Token expired', 401);
  }

  // Handle validation errors (should be caught by Zod middleware, but just in case)
  if (error.name === 'ZodError') {
    return sendError(res, 'Validation error', 400);
  }

  // Handle other known error types
  if (error.name === 'SyntaxError') {
    return sendError(res, 'Invalid JSON in request body', 400);
  }

  // Log unexpected errors
  console.error('Unexpected error:', error);

  // Default error response
  return sendError(
    res,
    process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : error.message,
    500
  );
};

// 404 handler for unmatched routes
export const notFoundHandler = (_req: Request, res: Response): Response => {
  return sendError(res, 'Route not found', 404);
};