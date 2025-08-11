import { Router } from 'express';
import authRoutes from './auth';
import taskRoutes from './tasks';

const router = Router();

// Health check endpoint
router.get('/health', (_req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'donezo-api'
  });
});

// API routes
router.use('/auth', authRoutes);
router.use('/tasks', taskRoutes);

export default router;