import { z } from "zod";

export const createApplicationSchema = z.object({
    body: z.object({
        companyName: z.string().min(1),
        jobTitle: z.string().min(1),
        jobUrl: z.string().url().optional(),
        location: z.string().optional(),
    }),
});

export const updateApplicationSchema = z.object({
    body: z.object({
        jobTitle: z.string().optional(),
        status: z
            .enum(["WISHLIST", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"])
            .optional(),
        jobUrl: z.string().url().optional(),
        location: z.string().optional(),
    }),
});

export const getApplicationsSchema = z.object({
    query: z.object({
        status: z
            .enum(["WISHLIST", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"])
            .optional(),
        search: z.string().optional(),
    }),
});