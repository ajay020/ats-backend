import bcrypt from 'bcryptjs';
import { prisma } from '@/config/database';
import { generateTokenPair, verifyRefreshToken, getTokenExpiryDate } from '@/utils/jwt';
import { AppError } from '@/utils/AppError';
import { sanitizeUser } from '@/types/auth.types';
import { env } from '@/config/env';
import type {
    RegisterInput,
    LoginInput,
    ChangePasswordInput
} from '@/validators/auth.validator';
import type { LoginResponse, AuthTokens, AuthenticatedUser } from '@/types/auth.types';

const BCRYPT_ROUNDS = 12;

export const authService = {
    // Register 
    async register(input: RegisterInput): Promise<LoginResponse> {
        const existing = await prisma.user.findUnique({
            where: { email: input.email },
        });

        if (existing) {
            throw new AppError('An account with this email already exists', 409);
        }

        const hashedPassword = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

        const user = await prisma.user.create({
            data: {
                email: input.email,
                password: hashedPassword,
                firstName: input.firstName,
                lastName: input.lastName,
            },
        });

        const tokenPayload = { userId: user.id, email: user.email, role: user.role };
        const tokens = generateTokenPair(tokenPayload);

        // Persist refresh token so we can invalidate it on logout
        await prisma.refreshToken.create({
            data: {
                token: tokens.refreshToken,
                userId: user.id,
                expiresAt: getTokenExpiryDate(env.JWT_REFRESH_EXPIRES_IN),
            },
        });

        return { user: sanitizeUser(user), tokens };
    },

    // ─── Login ─────────────────────────────────────────────────────────────────
    async login(input: LoginInput): Promise<LoginResponse> {
        const user = await prisma.user.findUnique({
            where: { email: input.email },
        });

        // Deliberately vague error — don't confirm whether email exists
        if (!user) {
            throw new AppError('Invalid email or password', 401);
        }

        const isPasswordValid = await bcrypt.compare(input.password, user.password);
        if (!isPasswordValid) {
            throw new AppError('Invalid email or password', 401);
        }

        const tokenPayload = { userId: user.id, email: user.email, role: user.role };
        const tokens = generateTokenPair(tokenPayload);

        await prisma.refreshToken.create({
            data: {
                token: tokens.refreshToken,
                userId: user.id,
                expiresAt: getTokenExpiryDate(env.JWT_REFRESH_EXPIRES_IN),
            },
        });

        return { user: sanitizeUser(user), tokens };
    },

    // ─── Refresh tokens ────────────────────────────────────────────────────────
    async refreshTokens(token: string): Promise<AuthTokens> {
        // 1. Verify signature + expiry
        const payload = verifyRefreshToken(token);

        // 2. Check it exists in DB (not revoked)
        const storedToken = await prisma.refreshToken.findUnique({
            where: { token },
        });

        if (!storedToken || storedToken.expiresAt < new Date()) {
            throw new AppError('Refresh token is invalid or expired — please log in again', 401);
        }

        // 3. Rotate — delete old, issue new (token rotation prevents reuse attacks)
        await prisma.refreshToken.delete({ where: { token } });

        const newTokens = generateTokenPair({
            userId: payload.userId,
            email: payload.email,
            role: payload.role,
        });

        await prisma.refreshToken.create({
            data: {
                token: newTokens.refreshToken,
                userId: storedToken.userId,
                expiresAt: getTokenExpiryDate(env.JWT_REFRESH_EXPIRES_IN),
            },
        });

        return newTokens;
    },

    // ─── Logout ────────────────────────────────────────────────────────────────
    async logout(refreshToken: string): Promise<void> {
        // Silently succeed even if token not found — idempotent logout
        await prisma.refreshToken.deleteMany({
            where: { token: refreshToken },
        });
    },

    // ─── Logout from all devices ───────────────────────────────────────────────
    async logoutAll(userId: string): Promise<void> {
        await prisma.refreshToken.deleteMany({
            where: { userId },
        });
    },

    // ─── Get current user ──────────────────────────────────────────────────────
    async getMe(userId: string): Promise<AuthenticatedUser> {
        const user = await prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            throw new AppError('User not found', 404);
        }

        return sanitizeUser(user);
    },

    // ─── Change password ───────────────────────────────────────────────────────
    async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
        const user = await prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            throw new AppError('User not found', 404);
        }

        const isCurrentPasswordValid = await bcrypt.compare(input.currentPassword, user.password);
        if (!isCurrentPasswordValid) {
            throw new AppError('Current password is incorrect', 400);
        }

        const newHashedPassword = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);

        // Update password + invalidate all sessions — force re-login on all devices
        await prisma.$transaction([
            prisma.user.update({
                where: { id: userId },
                data: { password: newHashedPassword },
            }),
            prisma.refreshToken.deleteMany({
                where: { userId },
            }),
        ]);
    },
};