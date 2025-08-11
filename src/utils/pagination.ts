import { PaginationParams } from '../types';

export interface PaginationOptions {
  page: number;
  limit: number;
  skip: number;
  sortBy?: string;
  sortOrder: 'asc' | 'desc';
}

export const parsePaginationParams = (params: PaginationParams): PaginationOptions => {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(100, Math.max(1, params.limit || 10));
  const skip = (page - 1) * limit;
  const sortOrder = params.sortOrder === 'desc' ? 'desc' : 'asc';

  return {
    page,
    limit,
    skip,
    sortBy: params.sortBy,
    sortOrder,
  };
};