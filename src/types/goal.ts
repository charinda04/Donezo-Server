import { GoalType } from '../generated/prisma';

export interface CreateGoalData {
  title: string;
  description?: string;
  target: number;
  type?: GoalType;
  period: string;
}

export interface UpdateGoalData {
  title?: string;
  description?: string;
  target?: number;
  type?: GoalType;
  period?: string;
  current?: number;
  isActive?: boolean;
}

export interface GoalWithProgress {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  target: number;
  current: number;
  type: GoalType;
  period: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  progress: number; // calculated percentage
  isCompleted: boolean; // calculated based on current >= target
}