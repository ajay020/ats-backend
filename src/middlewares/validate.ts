import type { Request, Response, NextFunction } from 'express';
import type { AnyZodObject, ZodEffects } from 'zod';

type Schema = AnyZodObject | ZodEffects<AnyZodObject>;

export const validate =
    (schema: Schema) =>
        (req: Request, _res: Response, next: NextFunction): void => {
            const result = schema.safeParse({
                body: req.body,
                query: req.query,
                params: req.params,
            });

            if (!result.success) {
                next(result.error); // passes ZodError to errorHandler
                return;
            }

            // Merge validated/coerced values back into request
            Object.assign(req, result.data);
            next();
        };