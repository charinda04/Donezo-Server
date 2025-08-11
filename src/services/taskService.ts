import { Prisma, ActionType, EntityType } from '../generated/prisma';
import {
  CreateTaskData,
  UpdateTaskData,
  TaskFilters,
  CreateTaskCommentData
} from '../types';
import { NotFoundError, AuthorizationError, PaginationOptions } from '../utils';
import prisma from '../prisma';

export class TaskService {
  static async createTask(userId: string, data: CreateTaskData) {
    // Validate project access if projectId is provided
    if (data.projectId) {
      await this.validateProjectAccess(userId, data.projectId);
    }

    // Validate parent task exists and belongs to user if parentId provided
    if (data.parentId) {
      const parentTask = await prisma.task.findUnique({
        where: { id: data.parentId },
        select: { userId: true, projectId: true },
      });

      if (!parentTask) {
        throw new NotFoundError('Parent task not found');
      }

      if (parentTask.userId !== userId) {
        throw new AuthorizationError('Cannot create subtask under another user\'s task');
      }
    }

    // Create task
    const task = await prisma.task.create({
      data: {
        content: data.content,
        description: data.description,
        priority: data.priority || 'NONE',
        dueDate: data.dueDate,
        projectId: data.projectId,
        userId,
        assigneeId: data.assigneeId,
        parentId: data.parentId,
        sectionId: data.sectionId,
        order: await this.getNextTaskOrder(userId, data.projectId, data.sectionId),
      },
    });

    // Add labels if provided
    if (data.labelIds && data.labelIds.length > 0) {
      await prisma.taskLabel.createMany({
        data: data.labelIds.map(labelId => ({
          taskId: task.id,
          labelId,
        })),
      });
    }

    // Log activity
    await this.logActivity(userId, ActionType.CREATED, task.id);

    return await this.getTaskById(task.id, userId);
  }

  static async getTasks(
    userId: string,
    filters: TaskFilters,
    pagination: PaginationOptions
  ) {
    const where = this.buildTaskWhereClause(userId, filters);

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          project: {
            select: { id: true, name: true, color: true },
          },
          assignee: {
            select: { id: true, email: true, name: true },
          },
          section: {
            select: { id: true, name: true },
          },
          parent: {
            select: { id: true, content: true },
          },
          labels: {
            select: {
              label: {
                select: { id: true, name: true, color: true },
              },
            },
          },
          _count: {
            select: { subtasks: true, comments: true },
          },
        },
        orderBy: this.buildTaskOrderBy(pagination.sortBy, pagination.sortOrder),
        skip: pagination.skip,
        take: pagination.limit,
      }),
      prisma.task.count({ where }),
    ]);

    return { tasks, total };
  }

  static async getTaskById(taskId: string, userId: string) {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          select: { id: true, name: true, color: true },
        },
        assignee: {
          select: { id: true, email: true, name: true },
        },
        section: {
          select: { id: true, name: true },
        },
        parent: {
          select: { id: true, content: true },
        },
        subtasks: {
          include: {
            labels: {
              select: {
                label: {
                  select: { id: true, name: true, color: true },
                },
              },
            },
          },
        },
        labels: {
          select: {
            label: {
              select: { id: true, name: true, color: true },
            },
          },
        },
        _count: {
          select: { subtasks: true, comments: true },
        },
      },
    });

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    // Check access permissions
    await this.validateTaskAccess(userId, task);

    return task;
  }

  static async updateTask(taskId: string, userId: string, data: UpdateTaskData) {
    const existingTask = await prisma.task.findUnique({
      where: { id: taskId },
      select: { userId: true, projectId: true },
    });

    if (!existingTask) {
      throw new NotFoundError('Task not found');
    }

    // Validate access
    if (existingTask.userId !== userId) {
      if (existingTask.projectId) {
        await this.validateProjectAccess(userId, existingTask.projectId);
      } else {
        throw new AuthorizationError('Access denied to this task');
      }
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        content: data.content,
        description: data.description,
        priority: data.priority,
        dueDate: data.dueDate,
        projectId: data.projectId,
        parentId: data.parentId,
        sectionId: data.sectionId,
        assigneeId: data.assigneeId,
        order: data.order,
      },
      include: {
        project: {
          select: { id: true, name: true, color: true },
        },
        assignee: {
          select: { id: true, email: true, name: true },
        },
        section: {
          select: { id: true, name: true },
        },
        labels: {
          select: {
            label: {
              select: { id: true, name: true, color: true },
            },
          },
        },
      },
    });

    await this.logActivity(userId, ActionType.UPDATED, taskId);
    return updatedTask;
  }

  static async deleteTask(taskId: string, userId: string): Promise<void> {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: { userId: true, projectId: true },
    });

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    if (task.userId !== userId) {
      if (task.projectId) {
        await this.validateProjectAccess(userId, task.projectId);
      } else {
        throw new AuthorizationError('Access denied to this task');
      }
    }

    await prisma.task.delete({ where: { id: taskId } });
    await this.logActivity(userId, ActionType.DELETED, taskId);
  }

  static async toggleTaskCompletion(taskId: string, userId: string) {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: { userId: true, projectId: true, completed: true },
    });

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    if (task.userId !== userId) {
      if (task.projectId) {
        await this.validateProjectAccess(userId, task.projectId);
      } else {
        throw new AuthorizationError('Access denied to this task');
      }
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        completed: !task.completed,
        completedAt: !task.completed ? new Date() : null,
      },
    });

    await this.logActivity(userId, ActionType.COMPLETED, taskId);
    return updatedTask;
  }

  static async addComment(taskId: string, userId: string, data: CreateTaskCommentData) {
    await this.getTaskById(taskId, userId);

    const comment = await prisma.taskComment.create({
      data: {
        taskId,
        userId,
        content: data.content,
      },
      include: {
        user: {
          select: { id: true, email: true, name: true, avatar: true },
        },
      },
    });

    await this.logActivity(userId, ActionType.COMMENTED, taskId);
    return comment;
  }

  static async getTaskComments(taskId: string, userId: string) {
    await this.getTaskById(taskId, userId);

    return await prisma.taskComment.findMany({
      where: { taskId },
      include: {
        user: {
          select: { id: true, email: true, name: true, avatar: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  static async addLabelToTask(taskId: string, labelId: string, userId: string) {
    await this.getTaskById(taskId, userId);

    const label = await prisma.label.findUnique({
      where: { id: labelId },
      select: { userId: true },
    });

    if (!label) {
      throw new NotFoundError('Label not found');
    }

    if (label.userId !== userId) {
      throw new AuthorizationError('Access denied to this label');
    }

    await prisma.taskLabel.create({
      data: { taskId, labelId },
    });
  }

  static async removeLabelFromTask(taskId: string, labelId: string, userId: string) {
    await this.getTaskById(taskId, userId);
    
    await prisma.taskLabel.delete({
      where: { taskId_labelId: { taskId, labelId } },
    });
  }

  // Helper methods
  private static async validateProjectAccess(userId: string, projectId: string): Promise<void> {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { userId: true },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    if (project.userId === userId) {
      return;
    }

    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId, userId },
      },
    });

    if (!membership) {
      throw new AuthorizationError('Access denied to this project');
    }
  }

  private static async validateTaskAccess(userId: string, task: any): Promise<void> {
    if (task.userId === userId) {
      return;
    }

    if (task.projectId) {
      await this.validateProjectAccess(userId, task.projectId);
    } else {
      throw new AuthorizationError('Access denied to this task');
    }
  }

  private static async getNextTaskOrder(
    userId: string,
    projectId?: string,
    sectionId?: string
  ): Promise<number> {
    const lastTask = await prisma.task.findFirst({
      where: {
        userId,
        projectId: projectId || null,
        sectionId: sectionId || null,
      },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    return (lastTask?.order || 0) + 1;
  }

  private static buildTaskWhereClause(userId: string, filters: TaskFilters): Prisma.TaskWhereInput {
    const where: Prisma.TaskWhereInput = {
      OR: [
        { userId },
        {
          project: {
            OR: [
              { userId },
              { members: { some: { userId } } },
            ],
          },
        },
      ],
    };

    if (filters.projectId) {
      where.projectId = filters.projectId;
    }

    if (filters.sectionId) {
      where.sectionId = filters.sectionId;
    }

    if (filters.assigneeId) {
      where.assigneeId = filters.assigneeId;
    }

    if (filters.parentId !== undefined) {
      where.parentId = filters.parentId;
    }

    if (filters.completed !== undefined) {
      where.completed = filters.completed;
    }

    if (filters.priority) {
      where.priority = filters.priority;
    }

    if (filters.dueBefore) {
      where.dueDate = { ...(where.dueDate as any || {}), lte: filters.dueBefore };
    }

    if (filters.dueAfter) {
      where.dueDate = { ...(where.dueDate as any || {}), gte: filters.dueAfter };
    }

    if (filters.search) {
      where.content = { contains: filters.search, mode: 'insensitive' };
    }

    if (filters.labelIds && filters.labelIds.length > 0) {
      where.labels = {
        some: {
          labelId: { in: filters.labelIds },
        },
      };
    }

    return where;
  }

  private static buildTaskOrderBy(
    sortBy?: string,
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Prisma.TaskOrderByWithRelationInput {
    switch (sortBy) {
      case 'dueDate':
        return { dueDate: sortOrder };
      case 'priority':
        return { priority: sortOrder };
      case 'content':
        return { content: sortOrder };
      case 'order':
        return { order: sortOrder };
      default:
        return { createdAt: sortOrder };
    }
  }

  private static async logActivity(
    userId: string,
    action: ActionType,
    taskId: string,
    metadata: any = {}
  ): Promise<void> {
    await prisma.activity.create({
      data: {
        userId,
        action,
        entityType: EntityType.TASK,
        entityId: taskId,
        metadata,
      },
    });
  }
}