import type { Request, Response, NextFunction } from 'express';
import { AppError } from '@/utils/AppError';

export const notFound = (_req: Request, _res: Response, next: NextFunction): void => {
    next(new AppError(`Route ${_req.originalUrl} not found`, 404));
};