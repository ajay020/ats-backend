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