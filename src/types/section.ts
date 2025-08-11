export interface CreateSectionData {
  name: string;
  order?: number;
}

export interface UpdateSectionData {
  name?: string;
  order?: number;
}

export interface SectionWithTaskCount {
  id: string;
  name: string;
  projectId: string;
  order: number;
  createdAt: Date;
  _count?: {
    tasks: number;
  };
}