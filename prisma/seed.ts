import { PrismaClient, ApplicationStatus, WorkMode, JobType, NoteType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
    console.info('🌱 Seeding database...');

    // ─── Clean slate ──────────────────────────────────────────────────────────
    // Order matters — delete children before parents
    await prisma.statusHistory.deleteMany();
    await prisma.note.deleteMany();
    await prisma.contact.deleteMany();
    await prisma.salaryRange.deleteMany();
    await prisma.application.deleteMany();
    await prisma.company.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();

    // ─── User ─────────────────────────────────────────────────────────────────
    const hashedPassword = await bcrypt.hash('Password123!', 12);

    const user = await prisma.user.create({
        data: {
            email: 'dev@example.com',
            password: hashedPassword,
            firstName: 'Alex',
            lastName: 'Dev',
            isEmailVerified: true,
        },
    });
    console.info(`✅ Created user: ${user.email}`);

    // ─── Companies ────────────────────────────────────────────────────────────
    const companies = await Promise.all([
        prisma.company.create({
            data: {
                name: 'Stripe',
                website: 'https://stripe.com',
                industry: 'Fintech',
                location: 'San Francisco, CA',
            },
        }),
        prisma.company.create({
            data: {
                name: 'Vercel',
                website: 'https://vercel.com',
                industry: 'Developer Tools',
                location: 'Remote',
            },
        }),
        prisma.company.create({
            data: {
                name: 'Linear',
                website: 'https://linear.app',
                industry: 'SaaS / Productivity',
                location: 'Remote',
            },
        }),
        prisma.company.create({
            data: {
                name: 'Shopify',
                website: 'https://shopify.com',
                industry: 'E-commerce',
                location: 'Ottawa, Canada',
            },
        }),
        prisma.company.create({
            data: {
                name: 'Figma',
                website: 'https://figma.com',
                industry: 'Design Tools',
                location: 'San Francisco, CA',
            },
        }),
    ]);
    console.info(`✅ Created ${companies.length} companies`);

    // ─── Applications ─────────────────────────────────────────────────────────
    const applicationData: Array<{
        companyIndex: number;
        jobTitle: string;
        status: ApplicationStatus;
        workMode: WorkMode;
        jobType: JobType;
        priority: number;
        appliedAt: Date | null;
        salaryMin: number;
        salaryMax: number;
    }> = [
            {
                companyIndex: 0, // Stripe
                jobTitle: 'Senior Frontend Engineer',
                status: ApplicationStatus.INTERVIEW,
                workMode: WorkMode.HYBRID,
                jobType: JobType.FULL_TIME,
                priority: 2,
                appliedAt: new Date('2024-11-15'),
                salaryMin: 160000,
                salaryMax: 210000,
            },
            {
                companyIndex: 1, // Vercel
                jobTitle: 'Software Engineer — Platform',
                status: ApplicationStatus.APPLIED,
                workMode: WorkMode.REMOTE,
                jobType: JobType.FULL_TIME,
                priority: 2,
                appliedAt: new Date('2024-11-20'),
                salaryMin: 140000,
                salaryMax: 180000,
            },
            {
                companyIndex: 2, // Linear
                jobTitle: 'Full Stack Engineer',
                status: ApplicationStatus.PHONE_SCREEN,
                workMode: WorkMode.REMOTE,
                jobType: JobType.FULL_TIME,
                priority: 2,
                appliedAt: new Date('2024-11-10'),
                salaryMin: 130000,
                salaryMax: 170000,
            },
            {
                companyIndex: 3, // Shopify
                jobTitle: 'Frontend Developer',
                status: ApplicationStatus.REJECTED,
                workMode: WorkMode.REMOTE,
                jobType: JobType.FULL_TIME,
                priority: 1,
                appliedAt: new Date('2024-10-28'),
                salaryMin: 120000,
                salaryMax: 160000,
            },
            {
                companyIndex: 4, // Figma
                jobTitle: 'React Engineer',
                status: ApplicationStatus.WISHLIST,
                workMode: WorkMode.HYBRID,
                jobType: JobType.FULL_TIME,
                priority: 1,
                appliedAt: null,
                salaryMin: 150000,
                salaryMax: 200000,
            },
        ];

    for (const appData of applicationData) {
        const company = companies[appData.companyIndex];

        const application = await prisma.application.create({
            data: {
                userId: user.id,
                companyId: company.id,
                jobTitle: appData.jobTitle,
                status: appData.status,
                workMode: appData.workMode,
                jobType: appData.jobType,
                priority: appData.priority,
                appliedAt: appData.appliedAt,
                salary: {
                    create: {
                        min: appData.salaryMin,
                        max: appData.salaryMax,
                        currency: 'USD',
                    },
                },
                // Seed initial status history entry
                statusHistory: {
                    create: {
                        fromStatus: null,
                        toStatus: appData.status,
                        note: 'Initial status set during seeding',
                    },
                },
            },
        });

        // Add notes to the Stripe application (most active one)
        if (appData.companyIndex === 0) {
            await prisma.note.createMany({
                data: [
                    {
                        applicationId: application.id,
                        type: NoteType.INTERVIEW_PREP,
                        content:
                            '## Round 1 — System Design\n\nFocus areas:\n- Design a payment processing system\n- Talk about idempotency keys\n- Rate limiting strategies',
                    },
                    {
                        applicationId: application.id,
                        type: NoteType.FOLLOW_UP,
                        content: 'Sent thank you email to recruiter Sarah on Nov 18. She said next steps within 5 business days.',
                    },
                ],
            });

            await prisma.contact.create({
                data: {
                    applicationId: application.id,
                    name: 'Sarah Mitchell',
                    role: 'Technical Recruiter',
                    email: 'sarah.m@stripe.com',
                    linkedinUrl: 'https://linkedin.com/in/sarah-mitchell',
                },
            });
        }
    }

    console.info(`✅ Created ${applicationData.length} applications with notes and contacts`);
    console.info('\n🎉 Seed complete!');
    console.info('   Login: dev@example.com / Password123!');
}

main()
    .catch((e) => {
        console.error('Seed failed:', e);
        process.exit(1);
    })
    .finally(() => {
        void prisma.$disconnect();
    });