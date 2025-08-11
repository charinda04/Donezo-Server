import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';
import { ValidationError } from '../utils';

// Generic validation middleware
export const validate = (schema: {
  body?: z.ZodSchema;
  params?: z.ZodSchema;
  query?: z.ZodSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (schema.body) {
        req.body = schema.body.parse(req.body);
      }
      
      if (schema.params) {
        const parsedParams = schema.params.parse(req.params);
        Object.assign(req.params, parsedParams);
      }
      
      if (schema.query) {
        const parsedQuery = schema.query.parse(req.query);
        Object.assign(req.query, parsedQuery);
      }
      
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.issues.map(err => `${err.path.join('.')}: ${err.message}`);
        next(new ValidationError('Validation failed', errors));
      } else {
        next(error);
      }
    }
  };
};

// Common validation schemas
export const commonSchemas = {
  // Pagination query parameters
  pagination: z.object({
    page: z.string().optional().transform(val => val ? parseInt(val, 10) : undefined),
    limit: z.string().optional().transform(val => val ? parseInt(val, 10) : undefined),
    sortBy: z.string().optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  }),

  // ID parameter validation
  idParam: z.object({
    id: z.string().cuid('Invalid ID format'),
  }),

  // Project ID parameter
  projectIdParam: z.object({
    projectId: z.string().cuid('Invalid project ID format'),
  }),

  // Task ID parameter
  taskIdParam: z.object({
    taskId: z.string().cuid('Invalid task ID format'),
  }),
};

// Auth validation schemas
export const authSchemas = {
  register: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    name: z.string().optional(),
    timezone: z.string().optional(),
  }),

  login: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(1, 'Password is required'),
  }),

  updateProfile: z.object({
    name: z.string().optional(),
    timezone: z.string().optional(),
    preferences: z.any().optional(),
  }),
};

// Project validation schemas  
export const projectSchemas = {
  create: z.object({
    name: z.string().min(1, 'Project name is required').max(100, 'Project name too long'),
    description: z.string().optional(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format').optional(),
    icon: z.string().optional(),
    parentId: z.string().cuid('Invalid parent ID').optional(),
    isFavorite: z.boolean().optional(),
  }),

  update: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().optional(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    icon: z.string().optional(),
    parentId: z.string().cuid().optional(),
    isFavorite: z.boolean().optional(),
    isArchived: z.boolean().optional(),
  }),

  addMember: z.object({
    email: z.string().email('Invalid email format'),
    role: z.enum(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER']).optional(),
  }),

  filters: z.object({
    parentId: z.string().cuid().optional(),
    isArchived: z.string().optional().transform(val => val === 'true'),
    isFavorite: z.string().optional().transform(val => val === 'true'),
  }),
};

// Task validation schemas
export const taskSchemas = {
  create: z.object({
    content: z.string().min(1, 'Task content is required').max(500, 'Content too long'),
    description: z.string().optional(),
    priority: z.enum(['NONE', 'LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    dueDate: z.string().datetime().optional().transform(val => val ? new Date(val) : undefined),
    projectId: z.string().cuid().optional(),
    parentId: z.string().cuid().optional(),
    sectionId: z.string().cuid().optional(),
    assigneeId: z.string().cuid().optional(),
    labelIds: z.array(z.string().cuid()).optional(),
  }),

  update: z.object({
    content: z.string().min(1).max(500).optional(),
    description: z.string().optional(),
    priority: z.enum(['NONE', 'LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    dueDate: z.string().datetime().optional().transform(val => val ? new Date(val) : undefined),
    projectId: z.string().cuid().optional(),
    parentId: z.string().cuid().optional(),
    sectionId: z.string().cuid().optional(),
    assigneeId: z.string().cuid().optional(),
    order: z.number().int().min(0).optional(),
  }),

  filters: z.object({
    projectId: z.string().cuid().optional(),
    sectionId: z.string().cuid().optional(),
    assigneeId: z.string().cuid().optional(),
    parentId: z.string().cuid().optional(),
    completed: z.string().optional().transform(val => val === 'true'),
    priority: z.enum(['NONE', 'LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    dueBefore: z.string().datetime().optional().transform(val => val ? new Date(val) : undefined),
    dueAfter: z.string().datetime().optional().transform(val => val ? new Date(val) : undefined),
    search: z.string().optional(),
    labelIds: z.string().optional().transform(val => val?.split(',')),
  }),

  createComment: z.object({
    content: z.string().min(1, 'Comment content is required').max(1000, 'Comment too long'),
  }),
};

// Label validation schemas
export const labelSchemas = {
  create: z.object({
    name: z.string().min(1, 'Label name is required').max(50, 'Label name too long'),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format').optional(),
  }),

  update: z.object({
    name: z.string().min(1).max(50).optional(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  }),
};

// Section validation schemas
export const sectionSchemas = {
  create: z.object({
    name: z.string().min(1, 'Section name is required').max(100, 'Section name too long'),
    order: z.number().int().min(0).optional(),
  }),

  update: z.object({
    name: z.string().min(1).max(100).optional(),
    order: z.number().int().min(0).optional(),
  }),
};

// Goal validation schemas
export const goalSchemas = {
  create: z.object({
    title: z.string().min(1, 'Goal title is required').max(100, 'Title too long'),
    description: z.string().optional(),
    target: z.number().int().min(1, 'Target must be at least 1'),
    type: z.enum(['TASKS_COMPLETED', 'KARMA_EARNED', 'PROJECTS_COMPLETED', 'STREAK_DAYS']).optional(),
    period: z.string().min(1, 'Period is required'),
  }),

  update: z.object({
    title: z.string().min(1).max(100).optional(),
    description: z.string().optional(),
    target: z.number().int().min(1).optional(),
    type: z.enum(['TASKS_COMPLETED', 'KARMA_EARNED', 'PROJECTS_COMPLETED', 'STREAK_DAYS']).optional(),
    period: z.string().optional(),
    current: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
};