import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '@/utils/jwt';
import { AppError } from '@/utils/AppError';

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError('Authorization header missing or malformed', 401);
        }

        const token = authHeader.split(' ')[1];

        if (!token) {
            throw new AppError('Access token missing', 401);
        }

        const payload = verifyAccessToken(token);

        // Attach user info to request — available in all downstream handlers
        req.user = {
            id: payload.userId,
            email: payload.email,
            role: payload.role as 'USER' | 'ADMIN',
        };

        next();
    } catch (error) {
        next(error);
    }
};

// Role-based access control — use after authenticate
export const requireRole = (...roles: string[]) =>
    (req: Request, _res: Response, next: NextFunction): void => {
        if (!req.user) {
            next(new AppError('Unauthorized', 401));
            return;
        }

        if (!roles.includes(req.user.role)) {
            next(new AppError('You do not have permission to perform this action', 403));
            return;
        }

        next();
    };