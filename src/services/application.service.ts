import type { Prisma, ApplicationStatus } from '@prisma/client';
import { prisma, getPaginationParams, getOrderBy } from '@/config/database';
import { AppError } from '@/utils/AppError';
import type {
    CreateApplicationInput,
    UpdateApplicationInput,
    UpdateStatusInput,
    GetApplicationsQuery,
    CreateNoteInput,
    CreateContactInput,
} from '@/validators/application.validator';
import type {
    ApplicationSummary,
    ApplicationDetail,
    ApplicationStats,
} from '@/types/application.types';
import type { PaginationMeta } from '@/types/api.types';

// ─── Shared Prisma select shapes ──────────────────────────────────────────────

const summarySelect = {
    id: true,
    jobTitle: true,
    jobUrl: true,
    status: true,
    workMode: true,
    jobType: true,
    location: true,
    priority: true,
    isFavorite: true,
    appliedAt: true,
    interviewAt: true,
    offerDeadline: true,
    createdAt: true,
    updatedAt: true,
    company: {
        select: { id: true, name: true, logoUrl: true, industry: true },
    },
    salary: true,
    _count: { select: { notes: true, contacts: true } },
} satisfies Prisma.ApplicationSelect;

const detailInclude = {
    company: true,
    salary: true,
    notes: { orderBy: { createdAt: 'desc' as const } },
    contacts: { orderBy: { createdAt: 'asc' as const } },
    statusHistory: { orderBy: { changedAt: 'desc' as const } },
} satisfies Prisma.ApplicationInclude;

// ─── Helper — verify ownership ────────────────────────────────────────────────
const assertOwnership = async (applicationId: string, userId: string): Promise<void> => {
    const app = await prisma.application.findUnique({
        where: { id: applicationId },
        select: { userId: true },
    });
    if (!app) throw new AppError('Application not found', 404);
    if (app.userId !== userId) throw new AppError('Forbidden', 403);
};

// ─── Helper — resolve company ─────────────────────────────────────────────────
// Either use existing company or create a new one (upsert by name)
const resolveCompany = async (
    input: CreateApplicationInput,
): Promise<string> => {
    if (input.companyId) {
        const exists = await prisma.company.findUnique({ where: { id: input.companyId } });
        if (!exists) throw new AppError('Company not found', 404);
        return input.companyId;
    }

    if (input.company) {
        const company = await prisma.company.upsert({
            where: { name: input.company.name },
            update: {},  // don't overwrite existing data
            create: {
                name: input.company.name,
                website: input.company.website || null,
                industry: input.company.industry || null,
                location: input.company.location || null,
            },
        });
        return company.id;
    }

    throw new AppError('Company information is required', 400);
};

// ─── Service ──────────────────────────────────────────────────────────────────

export const applicationService = {

    // ── Create ─────────────────────────────────────────────────────────────────
    async create(
        userId: string,
        input: CreateApplicationInput,
    ): Promise<ApplicationDetail> {
        const companyId = await resolveCompany(input);

        const application = await prisma.application.create({
            data: {
                userId,
                companyId,
                jobTitle: input.jobTitle,
                jobUrl: input.jobUrl || null,
                jobDescription: input.jobDescription || null,
                status: input.status,
                workMode: input.workMode || null,
                jobType: input.jobType || null,
                location: input.location || null,
                priority: input.priority,
                isFavorite: input.isFavorite,
                appliedAt: input.appliedAt ? new Date(input.appliedAt) : null,
                interviewAt: input.interviewAt ? new Date(input.interviewAt) : null,
                offerDeadline: input.offerDeadline ? new Date(input.offerDeadline) : null,
                // Create salary and initial status history atomically
                salary: input.salary
                    ? { create: { ...input.salary } }
                    : undefined,
                statusHistory: {
                    create: { fromStatus: null, toStatus: input.status },
                },
            },
            include: detailInclude,
        });

        return application as ApplicationDetail;
    },

    // ── List with filters + pagination ─────────────────────────────────────────
    async findMany(
        userId: string,
        query: GetApplicationsQuery,
    ): Promise<{ data: ApplicationSummary[]; meta: PaginationMeta }> {
        const { skip, take, page, limit } = getPaginationParams(query.page, query.limit);

        // Build where clause dynamically — only add filters that were provided
        const where: Prisma.ApplicationWhereInput = {
            userId,
            ...(query.status && { status: query.status }),
            ...(query.workMode && { workMode: query.workMode }),
            ...(query.jobType && { jobType: query.jobType }),
            ...(query.priority !== undefined && { priority: query.priority }),
            ...(query.isFavorite !== undefined && { isFavorite: query.isFavorite }),
            ...(query.search && {
                OR: [
                    { jobTitle: { contains: query.search, mode: 'insensitive' } },
                    { company: { name: { contains: query.search, mode: 'insensitive' } } },
                    { location: { contains: query.search, mode: 'insensitive' } },
                ],
            }),
        };

        const allowedSortFields = ['createdAt', 'updatedAt', 'appliedAt', 'jobTitle', 'priority'];
        const orderBy = getOrderBy(query.sortBy, query.sortOrder, allowedSortFields);

        const [applications, total] = await prisma.$transaction([
            prisma.application.findMany({
                where,
                select: summarySelect,
                orderBy,
                skip,
                take,
            }),
            prisma.application.count({ where }),
        ]);

        return {
            data: applications as ApplicationSummary[],
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    },

    // ── Get one ────────────────────────────────────────────────────────────────
    async findById(id: string, userId: string): Promise<ApplicationDetail> {
        const application = await prisma.application.findUnique({
            where: { id },
            include: detailInclude,
        });

        if (!application) throw new AppError('Application not found', 404);
        if (application.userId !== userId) throw new AppError('Forbidden', 403);

        return application as ApplicationDetail;
    },

    // ── Update fields ──────────────────────────────────────────────────────────
    async update(
        id: string,
        userId: string,
        input: UpdateApplicationInput,
    ): Promise<ApplicationDetail> {
        await assertOwnership(id, userId);

        const application = await prisma.application.update({
            where: { id },
            data: {
                ...(input.jobTitle && { jobTitle: input.jobTitle }),
                ...(input.jobUrl !== undefined && { jobUrl: input.jobUrl || null }),
                ...(input.jobDescription !== undefined && { jobDescription: input.jobDescription }),
                ...(input.workMode && { workMode: input.workMode }),
                ...(input.jobType && { jobType: input.jobType }),
                ...(input.location !== undefined && { location: input.location || null }),
                ...(input.priority !== undefined && { priority: input.priority }),
                ...(input.isFavorite !== undefined && { isFavorite: input.isFavorite }),
                ...(input.appliedAt && { appliedAt: new Date(input.appliedAt) }),
                ...(input.interviewAt && { interviewAt: new Date(input.interviewAt) }),
                ...(input.offerDeadline && { offerDeadline: new Date(input.offerDeadline) }),
                // Upsert salary — update if exists, create if not
                ...(input.salary && {
                    salary: {
                        upsert: {
                            create: { ...input.salary },
                            update: { ...input.salary },
                        },
                    },
                }),
            },
            include: detailInclude,
        });

        return application as ApplicationDetail;
    },

    // ── Update status — records history automatically ──────────────────────────
    async updateStatus(
        id: string,
        userId: string,
        input: UpdateStatusInput,
    ): Promise<ApplicationDetail> {
        await assertOwnership(id, userId);

        const current = await prisma.application.findUnique({
            where: { id },
            select: { status: true },
        });

        if (!current) throw new AppError('Application not found', 404);

        // No-op if status hasn't changed
        if (current.status === input.status) {
            return this.findById(id, userId);
        }

        // Update status + append to audit log atomically
        const [application] = await prisma.$transaction([
            prisma.application.update({
                where: { id },
                data: {
                    status: input.status,
                    // Auto-set appliedAt when moving to APPLIED
                    ...(input.status === 'APPLIED' && { appliedAt: new Date() }),
                },
                include: detailInclude,
            }),
            prisma.statusHistory.create({
                data: {
                    applicationId: id,
                    fromStatus: current.status,
                    toStatus: input.status,
                    note: input.note || null,
                },
            }),
        ]);

        return application as ApplicationDetail;
    },

    // ── Toggle favorite ────────────────────────────────────────────────────────
    async toggleFavorite(id: string, userId: string): Promise<{ isFavorite: boolean }> {
        await assertOwnership(id, userId);

        const current = await prisma.application.findUnique({
            where: { id },
            select: { isFavorite: true },
        });

        const updated = await prisma.application.update({
            where: { id },
            data: { isFavorite: !current!.isFavorite },
            select: { isFavorite: true },
        });

        return updated;
    },

    // ── Delete ─────────────────────────────────────────────────────────────────
    async delete(id: string, userId: string): Promise<void> {
        await assertOwnership(id, userId);
        // Cascade deletes: notes, contacts, salary, statusHistory all removed
        await prisma.application.delete({ where: { id } });
    },

    // ── Dashboard stats ────────────────────────────────────────────────────────
    async getStats(userId: string): Promise<ApplicationStats> {
        const [allApplications, upcomingInterviews] = await prisma.$transaction([
            prisma.application.findMany({
                where: { userId },
                select: {
                    id: true,
                    jobTitle: true,
                    status: true,
                    appliedAt: true,
                    updatedAt: true,
                    company: { select: { name: true } },
                },
                orderBy: { updatedAt: 'desc' },
            }),
            prisma.application.findMany({
                where: {
                    userId,
                    interviewAt: { gte: new Date() },
                    status: 'INTERVIEW',
                },
                select: {
                    id: true,
                    jobTitle: true,
                    interviewAt: true,
                    company: { select: { name: true } },
                },
                orderBy: { interviewAt: 'asc' },
                take: 5,
            }),
        ]);

        // Count by status
        const byStatus = {} as Record<ApplicationStatus, number>;
        for (const app of allApplications) {
            byStatus[app.status] = (byStatus[app.status] ?? 0) + 1;
        }

        // Response rate: how many APPLIED moved beyond APPLIED stage
        const totalApplied = allApplications.filter((a) =>
            ['APPLIED', 'PHONE_SCREEN', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN'].includes(a.status),
        ).length;
        const movedPastApplied = allApplications.filter((a) =>
            ['PHONE_SCREEN', 'INTERVIEW', 'OFFER'].includes(a.status),
        ).length;
        const responseRate =
            totalApplied > 0 ? Math.round((movedPastApplied / totalApplied) * 100) : 0;

        return {
            total: allApplications.length,
            byStatus,
            recentActivity: allApplications.slice(0, 10).map((a) => ({
                id: a.id,
                jobTitle: a.jobTitle,
                companyName: a.company.name,
                status: a.status,
                updatedAt: a.updatedAt,
            })),
            upcomingInterviews: upcomingInterviews.map((a) => ({
                id: a.id,
                jobTitle: a.jobTitle,
                companyName: a.company.name,
                interviewAt: a.interviewAt!,
            })),
            responseRate,
        };
    },

    // ── Notes ──────────────────────────────────────────────────────────────────
    async addNote(
        applicationId: string,
        userId: string,
        input: CreateNoteInput,
    ) {
        await assertOwnership(applicationId, userId);

        return prisma.note.create({
            data: {
                applicationId,
                content: input.content,
                type: input.type as never,
                isPrivate: input.isPrivate,
            },
        });
    },

    async deleteNote(noteId: string, userId: string): Promise<void> {
        const note = await prisma.note.findUnique({
            where: { id: noteId },
            include: { application: { select: { userId: true } } },
        });
        if (!note) throw new AppError('Note not found', 404);
        if (note.application.userId !== userId) throw new AppError('Forbidden', 403);
        await prisma.note.delete({ where: { id: noteId } });
    },

    // ── Contacts ───────────────────────────────────────────────────────────────
    async addContact(
        applicationId: string,
        userId: string,
        input: CreateContactInput,
    ) {
        await assertOwnership(applicationId, userId);

        return prisma.contact.create({
            data: {
                applicationId,
                name: input.name,
                role: input.role || null,
                email: input.email || null,
                linkedinUrl: input.linkedinUrl || null,
                phone: input.phone || null,
            },
        });
    },

    async deleteContact(contactId: string, userId: string): Promise<void> {
        const contact = await prisma.contact.findUnique({
            where: { id: contactId },
            include: { application: { select: { userId: true } } },
        });
        if (!contact) throw new AppError('Contact not found', 404);
        if (contact.application.userId !== userId) throw new AppError('Forbidden', 403);
        await prisma.contact.delete({ where: { id: contactId } });
    },
};