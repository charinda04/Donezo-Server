import { ProjectRole } from '../generated/prisma';

export interface CreateProjectData {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  parentId?: string;
  isFavorite?: boolean;
}

export interface UpdateProjectData {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
  parentId?: string;
  isFavorite?: boolean;
  isArchived?: boolean;
}

export interface ProjectWithDetails {
  id: string;
  name: string;
  description: string | null;
  color: string;
  icon: string | null;
  userId: string;
  parentId: string | null;
  order: number;
  isArchived: boolean;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
  children?: ProjectWithDetails[];
  taskCount?: number;
  memberCount?: number;
  role?: ProjectRole;
}

export interface AddProjectMemberData {
  email: string;
  role?: ProjectRole;
}

export interface ProjectMemberWithUser {
  id: string;
  projectId: string;
  userId: string;
  role: ProjectRole;
  joinedAt: Date;
  user: {
    id: string;
    email: string;
    name: string | null;
    avatar: string | null;
  };
}

export interface ProjectFilters {
  parentId?: string | null;
  isArchived?: boolean;
  isFavorite?: boolean;
}