import type {
    Application,
    Company,
    SalaryRange,
    Note,
    Contact,
    StatusHistory,
    ApplicationStatus,
} from '@prisma/client';

// What the list endpoint returns — lean, no heavy fields
export type ApplicationSummary = Application & {
    company: Pick<Company, 'id' | 'name' | 'logoUrl' | 'industry'>;
    salary: SalaryRange | null;
    _count: { notes: number; contacts: number };
};

// What the detail endpoint returns — everything
export type ApplicationDetail = Application & {
    company: Company;
    salary: SalaryRange | null;
    notes: Note[];
    contacts: Contact[];
    statusHistory: StatusHistory[];
};

// Dashboard stats shape
export interface ApplicationStats {
    total: number;
    byStatus: Record<ApplicationStatus, number>;
    recentActivity: Array<{
        id: string;
        jobTitle: string;
        companyName: string;
        status: ApplicationStatus;
        updatedAt: Date;
    }>;
    upcomingInterviews: Array<{
        id: string;
        jobTitle: string;
        companyName: string;
        interviewAt: Date;
    }>;
    responseRate: number; // % of APPLIED that moved past APPLIED
}