export interface CreateApplicationInput {
    companyName: string;
    jobTitle: string;
    jobUrl?: string;
    location?: string;
}

export interface UpdateApplicationInput {
    jobTitle?: string;
    status?: "WISHLIST" | "APPLIED" | "INTERVIEW" | "OFFER" | "REJECTED";
    jobUrl?: string;
    location?: string;
}

export interface GetApplicationsQuery {
    status?: "WISHLIST" | "APPLIED" | "INTERVIEW" | "OFFER" | "REJECTED";
    search?: string;

    page?: string;
    limit?: string;
    sortBy?: "createdAt" | "jobTitle";
    order?: "asc" | "desc";
}

export interface DashboardResponse {
    total: number;
    statusCounts: Record<string, number>;
    recent: any[];
}