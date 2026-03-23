import { Router } from 'express';
import { authController } from '@/controllers/auth.controller';
import { validate } from '@/middlewares/validate';
import { authenticate } from '@/middlewares/authenticate';
import {
    registerSchema,
    loginSchema,
    refreshTokenSchema,
    changePasswordSchema,
} from '@/validators/auth.validator';

const router = Router();

// Public routes — no auth required
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/refresh', validate(refreshTokenSchema), authController.refresh);
router.post('/logout', validate(refreshTokenSchema), authController.logout);

// Protected routes — must be logged in
router.use(authenticate); // apply to all routes below this line

router.get('/me', authController.getMe);
router.post('/logout-all', authController.logoutAll);
router.patch('/change-password', validate(changePasswordSchema), authController.changePassword);

export { router as authRoutes };