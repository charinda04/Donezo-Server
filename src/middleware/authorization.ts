import { Response, NextFunction } from 'express';
import { ProjectRole } from '../generated/prisma';
import { AuthenticatedRequest } from '../types';
import { AuthorizationError, NotFoundError } from '../utils';
import prisma from '../prisma';

// Check if user owns the project or is a member with required role
export const requireProjectAccess = (
  requiredRole: ProjectRole = 'VIEWER',
  allowOwner: boolean = true
) => {
  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const projectId = req.params.projectId || req.params.id;
      const userId = req.user?.id;

      if (!userId || !projectId) {
        throw new AuthorizationError('Access denied');
      }

      // Check if user is the project owner
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { userId: true },
      });

      if (!project) {
        throw new NotFoundError('Project not found');
      }

      // Owner has full access
      if (allowOwner && project.userId === userId) {
        next();
        return;
      }

      // Check project membership and role
      const membership = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId,
          },
        },
      });

      if (!membership) {
        throw new AuthorizationError('Access denied to this project');
      }

      // Check if user has required role level
      const roleHierarchy: Record<ProjectRole, number> = {
        VIEWER: 1,
        MEMBER: 2,
        ADMIN: 3,
        OWNER: 4,
      };

      if (roleHierarchy[membership.role] < roleHierarchy[requiredRole]) {
        throw new AuthorizationError(`Requires ${requiredRole} role or higher`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

// Check if user owns a resource (task, label, etc.)
export const requireResourceOwnership = (resourceType: 'task' | 'label' | 'goal') => {
  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const resourceId = req.params.id;
      const userId = req.user?.id;

      if (!userId || !resourceId) {
        throw new AuthorizationError('Access denied');
      }

      let resource: { userId: string } | null;
      switch (resourceType) {
        case 'task':
          resource = await prisma.task.findUnique({
            where: { id: resourceId },
            select: { userId: true },
          });
          break;
        case 'label':
          resource = await prisma.label.findUnique({
            where: { id: resourceId },
            select: { userId: true },
          });
          break;
        case 'goal':
          resource = await prisma.goal.findUnique({
            where: { id: resourceId },
            select: { userId: true },
          });
          break;
        default:
          throw new AuthorizationError('Invalid resource type');
      }

      if (!resource) {
        throw new NotFoundError(`${resourceType} not found`);
      }

      if (resource.userId !== userId) {
        throw new AuthorizationError(`Access denied to this ${resourceType}`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

// For task access, check both ownership and project membership
export const requireTaskAccess = (requiredRole: ProjectRole = 'VIEWER') => {
  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const taskId = req.params.id || req.params.taskId;
      const userId = req.user?.id;

      if (!userId || !taskId) {
        throw new AuthorizationError('Access denied');
      }

      const task = await prisma.task.findUnique({
        where: { id: taskId },
        select: {
          userId: true,
          projectId: true,
        },
      });

      if (!task) {
        throw new NotFoundError('Task not found');
      }

      // User owns the task
      if (task.userId === userId) {
        next();
        return;
      }

      // Task is not in a project, only owner can access
      if (!task.projectId) {
        throw new AuthorizationError('Access denied to this task');
      }

      // Check project access
      const project = await prisma.project.findUnique({
        where: { id: task.projectId },
        select: { userId: true },
      });

      if (!project) {
        throw new NotFoundError('Project not found');
      }

      // Project owner has access
      if (project.userId === userId) {
        next();
        return;
      }

      // Check project membership
      const membership = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId: task.projectId,
            userId,
          },
        },
      });

      if (!membership) {
        throw new AuthorizationError('Access denied to this task');
      }

      const roleHierarchy: Record<ProjectRole, number> = {
        VIEWER: 1,
        MEMBER: 2,
        ADMIN: 3,
        OWNER: 4,
      };

      if (roleHierarchy[membership.role] < roleHierarchy[requiredRole]) {
        throw new AuthorizationError(`Requires ${requiredRole} role or higher`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};