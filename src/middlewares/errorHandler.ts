import type { Request, Response, NextFunction } from 'express';
import { AppError } from '@/utils/AppError';
import { ZodError } from 'zod';
import { env } from '@/config/env';
import type { ApiResponse } from '@/types/api.types';

export const errorHandler = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction,
): void => {
    // Zod validation errors
    if (err instanceof ZodError) {
        const response: ApiResponse = {
            success: false,
            message: 'Validation failed',
            errors: err.flatten().fieldErrors as Record<string, string[]>,
        };
        res.status(422).json(response);
        return;
    }

    // Our own operational errors
    if (err instanceof AppError) {
        const response: ApiResponse = {
            success: false,
            message: err.message,
        };
        res.status(err.statusCode).json(response);
        return;
    }

    // Unknown / programming errors — don't leak details in production
    console.error('Unexpected error:', err);
    const response: ApiResponse = {
        success: false,
        message: env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    };
    res.status(500).json(response);
};