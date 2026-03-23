import type { Request, Response, NextFunction } from 'express';
import { authService } from '@/services/auth.service';
import { sendSuccess, sendCreated, sendNoContent } from '@/utils/response';
import type {
    RegisterInput,
    LoginInput,
    RefreshTokenInput,
    ChangePasswordInput,
} from '@/validators/auth.validator';

export const authController = {
    async register(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await authService.register(req.body as RegisterInput);
            sendCreated(res, result, 'Account created successfully');
        } catch (error) {
            next(error);
        }
    },

    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await authService.login(req.body as LoginInput);
            sendSuccess(res, result, 'Login successful');
        } catch (error) {
            next(error);
        }
    },

    async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { refreshToken } = req.body as RefreshTokenInput;
            const tokens = await authService.refreshTokens(refreshToken);
            sendSuccess(res, tokens, 'Tokens refreshed');
        } catch (error) {
            next(error);
        }
    },

    async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { refreshToken } = req.body as RefreshTokenInput;
            await authService.logout(refreshToken);
            sendNoContent(res);
        } catch (error) {
            next(error);
        }
    },

    async logoutAll(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            // req.user is set by the authenticate middleware
            await authService.logoutAll(req.user!.id);
            sendNoContent(res);
        } catch (error) {
            next(error);
        }
    },

    async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const user = await authService.getMe(req.user!.id);
            sendSuccess(res, user, 'User fetched');
        } catch (error) {
            next(error);
        }
    },

    async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            await authService.changePassword(req.user!.id, req.body as ChangePasswordInput);
            sendNoContent(res);
        } catch (error) {
            next(error);
        }
    },
};