import type { Response } from 'express';
import type { ApiResponse, PaginationMeta } from '@/types/api.types';

export const sendSuccess = <T>(
    res: Response,
    data: T,
    message = 'Success',
    statusCode = 200,
    meta?: PaginationMeta,
): Response => {
    const response: ApiResponse<T> = { success: true, message, data, meta };
    return res.status(statusCode).json(response);
};

export const sendCreated = <T>(res: Response, data: T, message = 'Created'): Response =>
    sendSuccess(res, data, message, 201);

export const sendNoContent = (res: Response): Response => res.status(204).send();