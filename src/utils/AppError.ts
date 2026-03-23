export class AppError extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean; // operational = expected error (404, 401)

    constructor(message: string, statusCode: number, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;

        // Maintains proper stack trace in V8
        Error.captureStackTrace(this, this.constructor);
        Object.setPrototypeOf(this, AppError.prototype);
    }
}

// Factory helpers — clean call sites
export const createNotFoundError = (resource: string): AppError =>
    new AppError(`${resource} not found`, 404);

export const createUnauthorizedError = (message = 'Unauthorized'): AppError =>
    new AppError(message, 401);

export const createForbiddenError = (message = 'Forbidden'): AppError =>
    new AppError(message, 403);

export const createValidationError = (message: string): AppError =>
    new AppError(message, 422);

export const createConflictError = (message: string): AppError =>
    new AppError(message, 409);