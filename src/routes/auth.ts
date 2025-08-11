import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { authenticate, validate, authSchemas } from '../middleware';
import { z } from 'zod';

const router = Router();

// POST /auth/register - User registration
router.post('/register', 
  validate({ body: authSchemas.register }),
  AuthController.register
);

// POST /auth/login - User login
router.post('/login',
  validate({ body: authSchemas.login }),
  AuthController.login
);

// POST /auth/logout - User logout (token invalidation handled client-side)
router.post('/logout',
  authenticate,
  AuthController.logout
);

// GET /auth/me - Get current user profile
router.get('/me',
  authenticate,
  AuthController.getCurrentUser
);

// PUT /auth/me - Update user profile
router.put('/me',
  authenticate,
  validate({ body: authSchemas.updateProfile }),
  AuthController.updateProfile
);

// POST /auth/change-password - Change user password
router.post('/change-password',
  authenticate,
  validate({ 
    body: z.object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: z.string().min(6, 'New password must be at least 6 characters'),
    })
  }),
  AuthController.changePassword
);

export default router;