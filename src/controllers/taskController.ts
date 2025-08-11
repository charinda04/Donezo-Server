import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
import { TaskService } from '../services/taskService';
import { sendSuccess, sendPaginatedResponse, parsePaginationParams } from '../utils';

export class TaskController {
  static async createTask(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      const task = await TaskService.createTask(req.user.id, req.body);
      sendSuccess(res, task, 'Task created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async getTasks(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      const pagination = parsePaginationParams(req.query);
      const filters = req.query;
      
      const { tasks, total } = await TaskService.getTasks(req.user.id, filters, pagination);
      
      sendPaginatedResponse(
        res,
        tasks,
        total,
        pagination.page,
        pagination.limit,
        'Tasks retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  static async getTaskById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      const task = await TaskService.getTaskById(req.params.id, req.user.id);
      sendSuccess(res, task, 'Task retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  static async updateTask(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      const task = await TaskService.updateTask(req.params.id, req.user.id, req.body);
      sendSuccess(res, task, 'Task updated successfully');
    } catch (error) {
      next(error);
    }
  }

  static async deleteTask(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      await TaskService.deleteTask(req.params.id, req.user.id);
      sendSuccess(res, null, 'Task deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  static async toggleCompletion(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      const task = await TaskService.toggleTaskCompletion(req.params.id, req.user.id);
      sendSuccess(
        res, 
        task, 
        `Task marked as ${task.completed ? 'completed' : 'incomplete'}`
      );
    } catch (error) {
      next(error);
    }
  }

  static async addComment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      const comment = await TaskService.addComment(req.params.id, req.user.id, req.body);
      sendSuccess(res, comment, 'Comment added successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async getComments(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      const comments = await TaskService.getTaskComments(req.params.id, req.user.id);
      sendSuccess(res, comments, 'Comments retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  static async addLabel(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      const { taskId, labelId } = req.params;
      await TaskService.addLabelToTask(taskId, labelId, req.user.id);
      sendSuccess(res, null, 'Label added to task');
    } catch (error) {
      next(error);
    }
  }

  static async removeLabel(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return next(new Error('User not authenticated'));
      }

      const { taskId, labelId } = req.params;
      await TaskService.removeLabelFromTask(taskId, labelId, req.user.id);
      sendSuccess(res, null, 'Label removed from task');
    } catch (error) {
      next(error);
    }
  }
}