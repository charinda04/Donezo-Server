import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
import { TaskService } from '../services/taskService';
import { 
  sendSuccess, 
  sendPaginatedResponse, 
  parsePaginationParams, 
  sendError,
  NotFoundError,
  AuthorizationError,
  ValidationError 
} from '../utils';

export class TaskController {
  static async createTask(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to create tasks.', 401);
      }

      const { content, description, priority, dueDate, projectId } = req.body;
      
      // Additional validation
      if (!content?.trim()) {
        return sendError(res, 'Task content is required and cannot be empty.', 400);
      }
      
      if (content.length > 500) {
        return sendError(res, 'Task content cannot exceed 500 characters.', 400);
      }
      
      if (dueDate && new Date(dueDate) < new Date()) {
        return sendError(res, 'Due date cannot be in the past.', 400);
      }

      const task = await TaskService.createTask(req.user.id, req.body);
      sendSuccess(res, task, 'Task created successfully! You can now track your progress.', 201);
    } catch (error: any) {
      if (error instanceof AuthorizationError) {
        return sendError(res, 'You do not have permission to create tasks in this project.', 403);
      }
      
      if (error instanceof NotFoundError) {
        if (error.message.includes('Project')) {
          return sendError(res, 'The selected project was not found or you do not have access to it.', 404);
        }
        if (error.message.includes('Parent task')) {
          return sendError(res, 'The parent task you selected was not found.', 404);
        }
      }
      
      if (error.message?.includes('Section does not belong')) {
        return sendError(res, 'The selected section does not belong to the specified project.', 400);
      }
      
      next(error);
    }
  }

  static async getTasks(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to view your tasks.', 401);
      }

      const pagination = parsePaginationParams(req.query);
      const filters = req.query;
      
      const { tasks, total } = await TaskService.getTasks(req.user.id, filters, pagination);
      
      const message = total === 0 
        ? 'No tasks found matching your criteria.' 
        : `Found ${total} task${total === 1 ? '' : 's'} matching your criteria.`;
      
      sendPaginatedResponse(
        res,
        tasks,
        total,
        pagination.page,
        pagination.limit,
        message
      );
    } catch (error) {
      next(error);
    }
  }

  static async getTaskById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to view task details.', 401);
      }

      if (!req.params.id) {
        return sendError(res, 'Task ID is required.', 400);
      }

      const task = await TaskService.getTaskById(req.params.id, req.user.id);
      sendSuccess(res, task, 'Task details retrieved successfully');
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return sendError(res, 'Task not found. It may have been deleted or you do not have access to it.', 404);
      }
      
      if (error instanceof AuthorizationError) {
        return sendError(res, 'You do not have permission to view this task.', 403);
      }
      
      next(error);
    }
  }

  static async updateTask(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to update tasks.', 401);
      }

      if (!req.params.id) {
        return sendError(res, 'Task ID is required.', 400);
      }

      const { content, dueDate } = req.body;
      
      // Validation
      if (content !== undefined && (!content?.trim())) {
        return sendError(res, 'Task content cannot be empty.', 400);
      }
      
      if (content && content.length > 500) {
        return sendError(res, 'Task content cannot exceed 500 characters.', 400);
      }
      
      if (dueDate && new Date(dueDate) < new Date()) {
        return sendError(res, 'Due date cannot be in the past.', 400);
      }

      const task = await TaskService.updateTask(req.params.id, req.user.id, req.body);
      sendSuccess(res, task, 'Task updated successfully');
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return sendError(res, 'Task not found. It may have been deleted or you do not have access to it.', 404);
      }
      
      if (error instanceof AuthorizationError) {
        return sendError(res, 'You do not have permission to update this task.', 403);
      }
      
      if (error.message?.includes('Section does not belong')) {
        return sendError(res, 'The selected section does not belong to the specified project.', 400);
      }
      
      next(error);
    }
  }

  static async deleteTask(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to delete tasks.', 401);
      }

      if (!req.params.id) {
        return sendError(res, 'Task ID is required.', 400);
      }

      await TaskService.deleteTask(req.params.id, req.user.id);
      sendSuccess(res, null, 'Task deleted successfully. This action cannot be undone.');
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return sendError(res, 'Task not found. It may have already been deleted.', 404);
      }
      
      if (error instanceof AuthorizationError) {
        return sendError(res, 'You do not have permission to delete this task.', 403);
      }
      
      next(error);
    }
  }

  static async toggleCompletion(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to update tasks.', 401);
      }

      if (!req.params.id) {
        return sendError(res, 'Task ID is required.', 400);
      }

      const task = await TaskService.toggleTaskCompletion(req.params.id, req.user.id);
      const message = task.completed 
        ? 'Great job! Task marked as completed 🎉' 
        : 'Task marked as incomplete';
        
      sendSuccess(res, task, message);
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return sendError(res, 'Task not found. It may have been deleted.', 404);
      }
      
      if (error instanceof AuthorizationError) {
        return sendError(res, 'You do not have permission to update this task.', 403);
      }
      
      next(error);
    }
  }

  static async addComment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to add comments.', 401);
      }

      if (!req.params.id) {
        return sendError(res, 'Task ID is required.', 400);
      }

      const { content } = req.body;
      
      if (!content?.trim()) {
        return sendError(res, 'Comment content is required and cannot be empty.', 400);
      }
      
      if (content.length > 1000) {
        return sendError(res, 'Comment cannot exceed 1000 characters.', 400);
      }

      const comment = await TaskService.addComment(req.params.id, req.user.id, req.body);
      sendSuccess(res, comment, 'Comment added successfully', 201);
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return sendError(res, 'Task not found. Cannot add comment to a non-existent task.', 404);
      }
      
      if (error instanceof AuthorizationError) {
        return sendError(res, 'You do not have permission to comment on this task.', 403);
      }
      
      next(error);
    }
  }

  static async getComments(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to view comments.', 401);
      }

      if (!req.params.id) {
        return sendError(res, 'Task ID is required.', 400);
      }

      const comments = await TaskService.getTaskComments(req.params.id, req.user.id);
      const message = comments.length === 0 
        ? 'No comments found for this task.' 
        : `Found ${comments.length} comment${comments.length === 1 ? '' : 's'} for this task.`;
        
      sendSuccess(res, comments, message);
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return sendError(res, 'Task not found. Cannot retrieve comments for a non-existent task.', 404);
      }
      
      if (error instanceof AuthorizationError) {
        return sendError(res, 'You do not have permission to view comments for this task.', 403);
      }
      
      next(error);
    }
  }

  static async addLabel(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to manage labels.', 401);
      }

      const { taskId, labelId } = req.params;
      
      if (!taskId || !labelId) {
        return sendError(res, 'Both task ID and label ID are required.', 400);
      }

      await TaskService.addLabelToTask(taskId, labelId, req.user.id);
      sendSuccess(res, null, 'Label added to task successfully');
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        if (error.message.includes('Task')) {
          return sendError(res, 'Task not found. Cannot add label to a non-existent task.', 404);
        }
        if (error.message.includes('Label')) {
          return sendError(res, 'Label not found. Please select a valid label.', 404);
        }
      }
      
      if (error instanceof AuthorizationError) {
        return sendError(res, 'You do not have permission to manage labels for this task.', 403);
      }
      
      if (error.message?.includes('already exists')) {
        return sendError(res, 'This label is already attached to the task.', 400);
      }
      
      next(error);
    }
  }

  static async removeLabel(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return sendError(res, 'Authentication required. Please log in to manage labels.', 401);
      }

      const { taskId, labelId } = req.params;
      
      if (!taskId || !labelId) {
        return sendError(res, 'Both task ID and label ID are required.', 400);
      }

      await TaskService.removeLabelFromTask(taskId, labelId, req.user.id);
      sendSuccess(res, null, 'Label removed from task successfully');
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        return sendError(res, 'Task or label not found, or label was not attached to this task.', 404);
      }
      
      if (error instanceof AuthorizationError) {
        return sendError(res, 'You do not have permission to manage labels for this task.', 403);
      }
      
      next(error);
    }
  }
}