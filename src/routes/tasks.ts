import { Router } from 'express';
import { z } from 'zod';
import { TaskController } from '../controllers/taskController';
import {
  authenticate,
  validate,
  taskSchemas,
  commonSchemas,
  requireTaskAccess
} from '../middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /tasks - List user's tasks with filters and pagination
router.get('/',
  validate({ 
    query: taskSchemas.filters.merge(commonSchemas.pagination)
  }),
  TaskController.getTasks
);

// POST /tasks - Create new task
router.post('/',
  validate({ body: taskSchemas.create }),
  TaskController.createTask
);

// GET /tasks/:id - Get specific task with details
router.get('/:id',
  validate({ params: commonSchemas.idParam }),
  requireTaskAccess('VIEWER'),
  TaskController.getTaskById
);

// PUT /tasks/:id - Update task
router.put('/:id',
  validate({ 
    params: commonSchemas.idParam,
    body: taskSchemas.update
  }),
  requireTaskAccess('MEMBER'),
  TaskController.updateTask
);

// DELETE /tasks/:id - Delete task
router.delete('/:id',
  validate({ params: commonSchemas.idParam }),
  requireTaskAccess('MEMBER'),
  TaskController.deleteTask
);

// POST /tasks/:id/complete - Toggle task completion
router.post('/:id/complete',
  validate({ params: commonSchemas.idParam }),
  requireTaskAccess('MEMBER'),
  TaskController.toggleCompletion
);

// Task Comments Routes
// GET /tasks/:id/comments - Get task comments
router.get('/:id/comments',
  validate({ params: commonSchemas.idParam }),
  requireTaskAccess('VIEWER'),
  TaskController.getComments
);

// POST /tasks/:id/comments - Add comment to task
router.post('/:id/comments',
  validate({ 
    params: commonSchemas.idParam,
    body: taskSchemas.createComment
  }),
  requireTaskAccess('MEMBER'),
  TaskController.addComment
);

// Task Labels Routes
// POST /tasks/:taskId/labels/:labelId - Add label to task
router.post('/:taskId/labels/:labelId',
  validate({ 
    params: z.object({
      taskId: z.string().cuid('Invalid task ID format'),
      labelId: z.string().cuid('Invalid label ID format')
    })
  }),
  requireTaskAccess('MEMBER'),
  TaskController.addLabel
);

// DELETE /tasks/:taskId/labels/:labelId - Remove label from task
router.delete('/:taskId/labels/:labelId',
  validate({ 
    params: z.object({
      taskId: z.string().cuid('Invalid task ID format'),
      labelId: z.string().cuid('Invalid label ID format')
    })
  }),
  requireTaskAccess('MEMBER'),
  TaskController.removeLabel
);

export default router;