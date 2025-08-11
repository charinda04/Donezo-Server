import { ActionType, EntityType } from '../generated/prisma';

export interface ActivityWithDetails {
  id: string;
  userId: string;
  action: ActionType;
  entityType: EntityType;
  entityId: string;
  metadata: any;
  createdAt: Date;
  user: {
    id: string;
    email: string;
    name: string | null;
    avatar: string | null;
  };
}