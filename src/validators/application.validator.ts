import { z } from 'zod';
import { ApplicationStatus, WorkMode, JobType } from '@prisma/client';

const salaryRangeSchema = z.object({
    min: z.number().int().positive().optional(),
    max: z.number().int().positive().optional(),
    currency: z.string().length(3).default('USD'),
}).refine(
    (data) => {
        if (data.min !== undefined && data.max !== undefined) {
            return data.max >= data.min;
        }
        return true;
    },
    { message: 'Salary max must be greater than or equal to min', path: ['max'] },
);

export const createApplicationSchema = z.object({
    body: z.object({
        jobTitle: z.string().min(1, 'Job title is required').max(150).trim(),
        jobUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
        jobDescription: z.string().max(10000).optional(),
        status: z.nativeEnum(ApplicationStatus).default(ApplicationStatus.WISHLIST),
        workMode: z.nativeEnum(WorkMode).optional(),
        jobType: z.nativeEnum(JobType).optional(),
        location: z.string().max(150).optional(),
        priority: z.number().int().min(0).max(2).default(0),
        isFavorite: z.boolean().default(false),
        appliedAt: z.string().datetime().optional(),
        interviewAt: z.string().datetime().optional(),
        offerDeadline: z.string().datetime().optional(),
        salary: salaryRangeSchema.optional(),
        // Company — either link existing or create new inline
        companyId: z.string().uuid().optional(),
        company: z
            .object({
                name: z.string().min(1).max(150).trim(),
                website: z.string().url().optional().or(z.literal('')),
                industry: z.string().max(100).optional(),
                location: z.string().max(150).optional(),
            })
            .optional(),
    }).refine(
        (data) => data.companyId !== undefined || data.company !== undefined,
        { message: 'Either companyId or company details must be provided' },
    ),
});

export const updateApplicationSchema = z.object({
    params: z.object({ id: z.string().uuid('Invalid application ID') }),
    body: z.object({
        jobTitle: z.string().min(1).max(150).trim().optional(),
        jobUrl: z.string().url().optional().or(z.literal('')),
        jobDescription: z.string().max(10000).optional(),
        workMode: z.nativeEnum(WorkMode).optional(),
        jobType: z.nativeEnum(JobType).optional(),
        location: z.string().max(150).optional(),
        priority: z.number().int().min(0).max(2).optional(),
        isFavorite: z.boolean().optional(),
        appliedAt: z.string().datetime().optional(),
        interviewAt: z.string().datetime().optional(),
        offerDeadline: z.string().datetime().optional(),
        salary: salaryRangeSchema.optional(),
    }),
});

export const updateStatusSchema = z.object({
    params: z.object({ id: z.string().uuid('Invalid application ID') }),
    body: z.object({
        status: z.nativeEnum(ApplicationStatus, {
            errorMap: () => ({ message: 'Invalid application status' }),
        }),
        note: z.string().max(500).optional(),
    }),
});

export const getApplicationsSchema = z.object({
    query: z.object({
        page: z.coerce.number().int().positive().default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        status: z.nativeEnum(ApplicationStatus).optional(),
        workMode: z.nativeEnum(WorkMode).optional(),
        jobType: z.nativeEnum(JobType).optional(),
        priority: z.coerce.number().int().min(0).max(2).optional(),
        isFavorite: z
            .string()
            .optional()
            .transform((v) => (v === 'true' ? true : v === 'false' ? false : undefined)),
        search: z.string().max(100).optional(),
        sortBy: z
            .enum(['createdAt', 'updatedAt', 'appliedAt', 'jobTitle', 'priority'])
            .default('createdAt'),
        sortOrder: z.enum(['asc', 'desc']).default('desc'),
    }),
});

export const applicationIdSchema = z.object({
    params: z.object({ id: z.string().uuid('Invalid application ID') }),
});

export const createNoteSchema = z.object({
    params: z.object({ id: z.string().uuid('Invalid application ID') }),
    body: z.object({
        content: z.string().min(1, 'Note content is required').max(5000),
        type: z.nativeEnum({ GENERAL: 'GENERAL', INTERVIEW_PREP: 'INTERVIEW_PREP', FOLLOW_UP: 'FOLLOW_UP', FEEDBACK: 'FEEDBACK' } as const).default('GENERAL'),
        isPrivate: z.boolean().default(false),
    }),
});

export const createContactSchema = z.object({
    params: z.object({ id: z.string().uuid('Invalid application ID') }),
    body: z.object({
        name: z.string().min(1, 'Contact name is required').max(100).trim(),
        role: z.string().max(100).optional(),
        email: z.string().email().optional().or(z.literal('')),
        linkedinUrl: z.string().url().optional().or(z.literal('')),
        phone: z.string().max(30).optional(),
    }),
});

// Inferred types
export type CreateApplicationInput = z.infer<typeof createApplicationSchema>['body'];
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>['body'];
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>['body'];
export type GetApplicationsQuery = z.infer<typeof getApplicationsSchema>['query'];
export type CreateNoteInput = z.infer<typeof createNoteSchema>['body'];
export type CreateContactInput = z.infer<typeof createContactSchema>['body'];