import { prisma } from "@/config/database";
import { CreateApplicationInput, UpdateApplicationInput } from "@/types/application.types";
import { AppError } from "@/utils/AppError";

async function findUserApplication(userId: string, applicationId: string) {
    const application = await prisma.application.findFirst({
        where: {
            id: applicationId,
            userId,
        },
    });

    if (!application) {
        throw new AppError("Application not found", 404);
    }

    return application;
}

export const applicationService = {
    async create(userId: string, input: CreateApplicationInput) {
        // 1. Check if company exists
        let company = await prisma.company.findUnique({
            where: { name: input.companyName },
        });

        // 2. If not, create it
        if (!company) {
            company = await prisma.company.create({
                data: {
                    name: input.companyName,
                },
            });
        }

        // 3. Create application
        const application = await prisma.application.create({
            data: {
                userId,
                companyId: company.id,
                jobTitle: input.jobTitle,
                jobUrl: input.jobUrl,
                location: input.location,
            },
            include: {
                company: true,
            },
        });

        return application;
    },

    async getAll(userId: string) {
        return prisma.application.findMany({
            where: { userId },
            include: {
                company: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        });
    },
    async update(
        userId: string,
        applicationId: string,
        input: UpdateApplicationInput
    ) {
        //  Check ownership
        await findUserApplication(userId, applicationId);

        // Update
        const updated = await prisma.application.update({
            where: { id: applicationId },
            data: input,
            include: {
                company: true,
            },
        });

        return updated;
    },

    async delete(userId: string, applicationId: string) {
        // 1. Check ownership
        await findUserApplication(userId, applicationId);

        // 2. Delete
        await prisma.application.delete({
            where: { id: applicationId },
        });
    }
};
