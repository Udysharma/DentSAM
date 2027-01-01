import { Response } from 'express';
import { IDentist } from '../models/dentist';
import { generateToken } from './generateToken';
import { generateRefreshToken } from './generateRefreshToken';

/**
 * Sets the HttpOnly refresh_token cookie.
 * - HttpOnly: inaccessible to JavaScript (mitigates XSS theft)
 * - Secure: HTTPS-only in production; plain HTTP allowed on localhost
 * - SameSite: Strict mitigates CSRF on cross-site requests
 */
export function setRefreshCookie(res: Response, rawToken: string): void {
    res.cookie('refresh_token', rawToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: '/',
    });
}

export function clearRefreshCookie(res: Response): void {
    res.clearCookie('refresh_token', { httpOnly: true, sameSite: 'strict', path: '/' });
}

/**
 * Issues the exact same doctor session as password sign-in:
 * - Short-lived 15-min JWT access token (returned in JSON + auth-token header)
 * - 7-day random refresh token (SHA-256 hash saved in DB, raw token in HttpOnly cookie)
 */
export async function issueAuthSession(
    res: Response,
    dentist: IDentist
): Promise<{
    token: string;
    user: {
        id: string;
        email: string;
        userName: string;
        isVerified: boolean;
    };
}> {
    const dentistName =
        `${dentist.firstName || ''} ${dentist.lastName || ''}`.trim() || dentist.userName;
    const token = generateToken(dentist._id.toString(), dentistName, dentist.email);

    const { rawToken, hashedToken, expiry } = generateRefreshToken();
    dentist.refreshToken = hashedToken;
    dentist.refreshTokenExpiry = expiry;
    await dentist.save();
    setRefreshCookie(res, rawToken);

    res.header('auth-token', `Bearer ${token}`);

    return {
        token,
        user: {
            id: dentist._id.toString(),
            email: dentist.email,
            userName: dentist.userName,
            isVerified: dentist.isVerified,
        },
    };
}
