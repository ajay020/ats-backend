import jwt from 'jsonwebtoken';
import { env } from '@/config/env';
import type { TokenPayload, AuthTokens } from '@/types/auth.types';
import { AppError } from '@/utils/AppError';

export const generateAccessToken = (payload: TokenPayload): string => {
    return jwt.sign(payload, env.JWT_SECRET, {
        expiresIn: env.JWT_EXPIRES_IN,
        issuer: 'ats-api',
        audience: 'ats-client',
    });
};

export const generateRefreshToken = (payload: TokenPayload): string => {
    return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
        expiresIn: env.JWT_REFRESH_EXPIRES_IN,
        issuer: 'ats-api',
        audience: 'ats-client',
    });
};

export const generateTokenPair = (payload: TokenPayload): AuthTokens => ({
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
});

export const verifyAccessToken = (token: string): TokenPayload => {
    try {
        return jwt.verify(token, env.JWT_SECRET, {
            issuer: 'ats-api',
            audience: 'ats-client',
        }) as TokenPayload;
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new AppError('Access token expired', 401);
        }
        throw new AppError('Invalid access token', 401);
    }
};

export const verifyRefreshToken = (token: string): TokenPayload => {
    try {
        return jwt.verify(token, env.JWT_REFRESH_SECRET, {
            issuer: 'ats-api',
            audience: 'ats-client',
        }) as TokenPayload;
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new AppError('Refresh token expired — please log in again', 401);
        }
        throw new AppError('Invalid refresh token', 401);
    }
};

// Extract expiry date from token string (no verification — used for DB storage)
export const getTokenExpiryDate = (expiresIn: string): Date => {
    const units: Record<string, number> = {
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000,
    };
    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) throw new Error(`Invalid expiresIn format: ${expiresIn}`);
    const [, amount, unit] = match;
    return new Date(Date.now() + parseInt(amount) * units[unit]);
};