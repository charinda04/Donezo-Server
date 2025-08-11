import { Priority } from '../generated/prisma';

export interface CreateTaskData {
  content: string;
  description?: string;
  priority?: Priority;
  dueDate?: Date;
  projectId?: string;
  parentId?: string;
  sectionId?: string;
  assigneeId?: string;
  labelIds?: string[];
}

export interface UpdateTaskData {
  content?: string;
  description?: string;
  priority?: Priority;
  dueDate?: Date | null;
  projectId?: string | null;
  parentId?: string | null;
  sectionId?: string | null;
  assigneeId?: string | null;
  order?: number;
}

export interface TaskWithDetails {
  id: string;
  content: string;
  description: string | null;
  priority: Priority;
  dueDate: Date | null;
  completed: boolean;
  completedAt: Date | null;
  projectId: string | null;
  userId: string;
  assigneeId: string | null;
  parentId: string | null;
  sectionId: string | null;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  project?: {
    id: string;
    name: string;
    color: string;
  } | null;
  assignee?: {
    id: string;
    email: string;
    name: string | null;
  } | null;
  section?: {
    id: string;
    name: string;
  } | null;
  parent?: {
    id: string;
    content: string;
  } | null;
  subtasks?: TaskWithDetails[];
  labels?: {
    id: string;
    name: string;
    color: string;
  }[];
  comments?: TaskCommentWithUser[];
  _count?: {
    subtasks: number;
    comments: number;
  };
}

export interface TaskCommentWithUser {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    email: string;
    name: string | null;
    avatar: string | null;
  };
}

export interface CreateTaskCommentData {
  content: string;
}

export interface TaskFilters {
  projectId?: string;
  sectionId?: string;
  assigneeId?: string;
  parentId?: string | null;
  completed?: boolean;
  priority?: Priority;
  dueBefore?: Date;
  dueAfter?: Date;
  search?: string;
  labelIds?: string[];
}