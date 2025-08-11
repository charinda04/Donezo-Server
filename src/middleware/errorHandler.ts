import { Request, Response, NextFunction } from 'express';
import { AppError, sendError } from '../utils';

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  // Log error details for debugging
  console.error(`Error on ${req.method} ${req.path}:`, {
    message: error.message,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    body: req.body,
    params: req.params,
    query: req.query,
  });

  // Handle custom app errors
  if (error instanceof AppError) {
    return sendError(res, error.message, error.statusCode, error.errors);
  }

  // Handle Prisma errors with user-friendly messages
  if (error.name === 'PrismaClientKnownRequestError') {
    const prismaError = error as any;
    
    switch (prismaError.code) {
      case 'P2002':
        // Unique constraint violation
        const field = prismaError.meta?.target?.[0] || 'field';
        const friendlyField = field === 'email' ? 'email address' : field;
        return sendError(
          res, 
          `This ${friendlyField} is already in use. Please choose a different ${friendlyField}.`, 
          409
        );
      
      case 'P2025':
        // Record not found
        return sendError(res, 'The requested resource was not found or may have been deleted.', 404);
      
      case 'P2003':
        // Foreign key constraint violation
        return sendError(res, 'The operation failed because it references data that no longer exists.', 400);
      
      case 'P2014':
        // Required relation violation
        return sendError(res, 'This operation requires related data that is missing.', 400);
      
      case 'P2021':
        // Table does not exist
        return sendError(res, 'Service temporarily unavailable. Please try again later.', 503);
        
      case 'P2024':
        // Connection timeout
        return sendError(res, 'Database connection timeout. Please try again.', 503);
        
      default:
        console.error('Unhandled Prisma error:', prismaError);
        return sendError(res, 'A database error occurred. Please try again later.', 500);
    }
  }

  // Handle Prisma connection errors
  if (error.name === 'PrismaClientInitializationError') {
    console.error('Database connection error:', error);
    return sendError(res, 'Unable to connect to database. Please try again later.', 503);
  }

  // Handle JWT errors with user-friendly messages
  if (error.name === 'JsonWebTokenError') {
    return sendError(res, 'Your session is invalid. Please log in again.', 401);
  }

  if (error.name === 'TokenExpiredError') {
    return sendError(res, 'Your session has expired. Please log in again.', 401);
  }

  // Handle validation errors (should be caught by Zod middleware, but just in case)
  if (error.name === 'ZodError') {
    return sendError(res, 'The provided data is invalid. Please check your input and try again.', 400);
  }

  // Handle JSON parsing errors
  if (error.name === 'SyntaxError' && error.message.includes('JSON')) {
    return sendError(res, 'Invalid request format. Please check your data and try again.', 400);
  }

  // Handle request payload too large
  if (error.name === 'PayloadTooLargeError' || error.message?.includes('payload too large')) {
    return sendError(res, 'Request data is too large. Please reduce the size and try again.', 413);
  }

  // Handle CORS errors
  if (error.message?.includes('CORS')) {
    return sendError(res, 'Cross-origin request not allowed from this domain.', 403);
  }

  // Handle rate limiting errors
  if (error.message?.includes('Too many requests')) {
    return sendError(res, 'Too many requests. Please wait a moment before trying again.', 429);
  }

  // Handle authentication errors
  if (error.message?.includes('not authenticated')) {
    return sendError(res, 'Authentication required. Please log in to continue.', 401);
  }

  // Log unexpected errors with more details
  console.error('Unexpected error:', {
    name: error.name,
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    userAgent: req.headers['user-agent'],
    timestamp: new Date().toISOString(),
  });

  // Default error response
  const message = process.env.NODE_ENV === 'production' 
    ? 'An unexpected error occurred. Please try again later.' 
    : `Server Error: ${error.message}`;
    
  return sendError(res, message, 500);
};

// 404 handler for unmatched routes
export const notFoundHandler = (req: Request, res: Response): Response => {
  const message = `The endpoint ${req.method} ${req.path} was not found. Please check the URL and try again.`;
  
  // Log 404s for monitoring
  console.warn(`404 - Route not found: ${req.method} ${req.path}`, {
    userAgent: req.headers['user-agent'],
    ip: req.ip,
    timestamp: new Date().toISOString(),
  });
  
  return sendError(res, message, 404, [
    'Check the URL for typos',
    'Ensure you are using the correct HTTP method',
    'Refer to the API documentation for available endpoints'
  ]);
};