export interface CreateLabelData {
  name: string;
  color?: string;
}

export interface UpdateLabelData {
  name?: string;
  color?: string;
}

export interface LabelWithTaskCount {
  id: string;
  name: string;
  color: string;
  userId: string;
  _count?: {
    tasks: number;
  };
}