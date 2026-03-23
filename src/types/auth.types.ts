import type { User } from '@prisma/client';

export interface TokenPayload {
    userId: string;
    email: string;
    role: string;
}

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface AuthenticatedUser {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    avatarUrl: string | null;
    isEmailVerified: boolean;
    createdAt: Date;
}

export interface LoginResponse {
    user: AuthenticatedUser;
    tokens: AuthTokens;
}

// Strip sensitive fields before sending user in response
// export const sanitizeUser = (user: User): AuthenticatedUser => ({
//     id: user.id,
//     email: user.email,
//     firstName: user.firstName,
//     lastName: user.lastName,
//     role: user.role,
//     avatarUrl: user.avatarUrl,
//     isEmailVerified: user.isEmailVerified,
//     createdAt: user.createdAt,
// }); 